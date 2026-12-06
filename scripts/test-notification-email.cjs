const { PGlite } = require('@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const database = new PGlite();
const member = '00000000-0000-4000-8000-000000000001';
const sender = '00000000-0000-4000-8000-000000000002';
const duplicate = '00000000-0000-4000-8000-000000000003';
const postId = '00000000-0000-4000-8000-000000000101';

async function asRole(role, work, user = '') {
    await database.exec(`begin; set local role ${role}`);
    try {
        await database.query("select set_config('request.jwt.claim.sub', $1, true)", [user]);
        const result = await work();
        await database.exec('commit');
        return result;
    } catch (error) {
        await database.exec('rollback');
        throw error;
    }
}

(async () => {
    await database.exec(`
        create role anon; create role authenticated; create role service_role;
        create schema auth;
        create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
        create function auth.uid() returns uuid language sql stable as
          $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
        grant usage on schema auth to authenticated;
        create table public.alumni_profiles(user_id uuid, full_name text, directory_visible boolean, status text);
        create table public.alumni_feed_posts(id uuid primary key, author_user_id uuid, body text, tags text[]);
        create table public.alumni_feed_comments(id uuid primary key default gen_random_uuid(), post_id uuid, author_user_id uuid, body text);
        create table public.alumni_weekly_tasks(id uuid primary key default gen_random_uuid(), priority text, status text, due_date date);
    `);
    const migration = fs.readFileSync('docs/notification-email.sql', 'utf8');
    await database.exec(migration);
    await database.exec(migration);
    await database.query("insert into auth.users values ($1,'member@example.test',now()),($2,'sender@example.test',now()),($3,'duplicate@example.test',null)", [member, sender, duplicate]);
    await database.query("insert into alumni_profiles values ($1,'Test Member',true,'current'),($2,'Test Sender',true,'current')", [member, sender]);

    await asRole('authenticated', () => database.query('insert into alumni_email_preferences values ($1,true,true,true)', [member]), member);
    await assert.rejects(asRole('authenticated', () => database.query('insert into alumni_email_preferences values ($1,true,true,true)', [sender]), member));
    await assert.rejects(asRole('authenticated', () => database.query('select * from claim_alumni_emails()'), member));
    await assert.rejects(asRole('authenticated', () => database.query('select * from alumni_email_outbox'), member));
    assert.equal((await asRole('authenticated', () => database.query('select * from alumni_email_preferences'), sender)).rows.length, 0);

    await database.query("insert into alumni_feed_posts values ($1,$2,'Welcome', '{}')", [postId, member]);
    await database.query("insert into alumni_feed_comments(post_id,author_user_id,body) values ($1,$2,'Reply to @test-member')", [postId, sender]);
    await database.query("insert into alumni_feed_comments(post_id,author_user_id,body) values ($1,$2,'Another reply')", [postId, sender]);
    await database.query("insert into alumni_feed_comments(post_id,author_user_id,body) values ($1,$2,'My own reply')", [postId, member]);
    await database.query("insert into alumni_profiles values ($1,'Test Member',true,'current')", [duplicate]);
    await database.query("insert into alumni_feed_posts values (gen_random_uuid(),$1,'Ambiguous @testmember','{}')", [sender]);
    await database.exec("insert into alumni_weekly_tasks(priority,status,due_date) values ('high','open',(now() at time zone 'America/New_York')::date + 1),('low','open',current_date),('high','done',current_date)");
    await database.query("update alumni_email_preferences set replies=false where user_id=$1", [member]);
    const claim = () => asRole('service_role', () => database.query('select * from claim_alumni_emails()'));
    const claimed = (await claim()).rows;
    assert.deepEqual(claimed.map(item => item.kind).sort(), ['deadline', 'mention']);
    assert(claimed.every(item => item.email === 'member@example.test'));
    assert.equal((await claim()).rows.length, 0);
    const mention = claimed.find(item => item.kind === 'mention');
    assert.equal(mention.post_id, postId);
    await asRole('service_role', () => database.query('select finish_alumni_email($1,$2,true)', [mention.id, mention.lease_id]));
    assert.equal((await database.query('select delivered_at is not null as sent from alumni_email_outbox where id=$1', [mention.id])).rows[0].sent, true);
    await database.query('update alumni_email_preferences set mentions=false, deadlines=false where user_id=$1', [member]);
    await database.exec("update alumni_email_outbox set next_attempt_at=now() - interval '1 minute' where delivered_at is null");
    assert.equal((await claim()).rows.length, 0);

    const { deliverNotifications } = await import('../supabase/functions/notification-email/delivery.mjs');
    const sends = [];
    const outcomes = [];
    const result = await deliverNotifications({
        origin: 'https://ujlawandpolitics.org',
        rpc: async (name, args) => {
            if (name === 'claim_alumni_emails') return claimed;
            outcomes.push(args);
        },
        send: async email => {
            sends.push(email);
            if (email.subject.includes('deadline')) throw new Error('Simulated retry');
        },
        pause: async () => {}
    });
    assert.deepEqual(result, { processed: 2, sent: 1 });
    assert(sends.some(email => email.text.includes(`/alumni?post=${postId}`)));
    assert(sends.some(email => email.text.includes('/alumni?view=tasks')));
    assert(sends.every(email => email.text.includes('/alumni?view=notifications')));
    assert.deepEqual(outcomes.map(item => item.sent).sort(), [false, true]);
    assert(sends.every(email => email.idempotencyKey.startsWith('ujlp-notification-')));
    console.log('PASS: opt-in policies, mention and reply routing, deadline scheduling, leases, and simulated delivery.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => database.close());
