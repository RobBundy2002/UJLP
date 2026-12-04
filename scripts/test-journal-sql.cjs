const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const db = new PGlite();
const owner = '00000000-0000-4000-8000-000000000001';
const stranger = '00000000-0000-4000-8000-000000000002';
async function asUser(id, sql, params = [], role = 'authenticated') {
    await db.exec(`begin; set local role ${role};`);
    try {
        await db.query("select set_config('request.jwt.claim.sub', $1, true)", [id || '']);
        return await db.query(sql, params);
    } finally { await db.exec('rollback'); }
}
(async () => {
    await db.exec(`create role anon; create role authenticated; create schema auth;
        create table auth.users(id uuid primary key);
        create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
        grant usage on schema auth to anon, authenticated;
        grant execute on function auth.uid() to anon, authenticated;
        create function public.is_alumni_directory_admin() returns boolean language sql stable as $$ select false $$;
        insert into auth.users values ('${owner}'), ('${stranger}');`);
    await db.exec(fs.readFileSync('docs/journal-community.sql', 'utf8'));
    await db.query('insert into journal_follows(user_id,author) values ($1,$2)', [owner, 'Derek Tsai']);
    await db.query('insert into journal_discussion(user_id,article,display_name,body) values ($1,$2,$3,$4)', [owner, '/unequalopportunity', 'Reader', 'A public question']);
    assert.equal((await asUser(owner, 'select * from journal_follows')).rows.length, 1);
    assert.equal((await asUser(stranger, 'select * from journal_follows')).rows.length, 0);
    assert.equal((await asUser(null, 'select * from journal_discussion', [], 'anon')).rows.length, 1);
    const attached = await asUser(owner, 'insert into journal_discussion(user_id,article,display_name,body,passage) values ($1,$2,$3,$4,$5) returning passage',
        [owner, '/unequalopportunity', 'Reader', 'Attached comment', 'unequalopportunity-section-1-0']);
    assert.equal(attached.rows[0].passage, 'unequalopportunity-section-1-0');
    await assert.rejects(asUser(owner, 'insert into journal_discussion(user_id,article,display_name,body,passage) values ($1,$2,$3,$4,$5)',
        [owner, '/unequalopportunity', 'Reader', 'Wrong article', 'schoolhousesecrets-section-1-0']));

    await assert.rejects(asUser(stranger, 'insert into journal_follows(user_id,author) values ($1,$2)', [owner, 'Shelby Eliasek']));
    await assert.rejects(asUser(stranger, 'insert into journal_discussion(user_id,article,display_name,body) values ($1,$2,$3,$4)', [owner, '/unequalopportunity', 'Spoof', 'Not mine']));
    assert.equal((await asUser(stranger, 'delete from journal_discussion returning id')).rows.length, 0);
    assert.equal((await asUser(owner, 'delete from journal_discussion returning id')).rows.length, 1);
    await assert.rejects(asUser(owner, "update journal_discussion set user_id=$1", [stranger]));
    await assert.rejects(asUser(owner, 'insert into journal_discussion(user_id,article,display_name,body) values ($1,$2,$3,$4)', [owner, '/fake', 'Reader', 'Bad target']));
    console.log('PASS: private follows, public comments, owner-only writes/deletes, immutable ownership and valid article targets. No production database was contacted.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => db.close());
