#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
process.chdir(path.join(__dirname, '..'));

function run(command, args, environment = {}) {
    const result = spawnSync(command, args, { stdio: 'inherit', env: { ...process.env, ...environment } });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
}

const [command, ...arguments_] = process.argv.slice(2);

function buildLocalSchema() {
    const setup = fs.readFileSync('docs/alumni-database-setup.md', 'utf8');
    const sql = [...setup.matchAll(/^```sql\n([\s\S]*?)^```/gm)].map(([, block]) => block.replaceAll('your-email@example.com', 'admin@example.test'));
    for (const file of ['community-features.sql', 'community-storage.sql', 'journal-community.sql', 'notification-email.sql']) {
        sql.push(fs.readFileSync(path.join('docs', file), 'utf8'));
    }
    fs.mkdirSync('supabase/migrations', { recursive: true });
    fs.writeFileSync('supabase/migrations/20261206000000_local_bootstrap.sql', sql.join('\n\n'));
}

function develop(mode, environment) {
    run('npm', ['exec', '--', 'vite', '--mode', mode, '--host', '127.0.0.1', '--strictPort', ...arguments_], environment);
}

const localNetwork = 'ujlp-local-loopback';
const bindOption = 'com.docker.network.bridge.host_binding_ipv4';

function ensureLocalNetwork() {
    const result = spawnSync('docker', ['network', 'inspect', localNetwork], { encoding: 'utf8' });
    if (result.error) throw result.error;
    if (result.status !== 0) {
        run('docker', ['network', 'create', '--driver', 'bridge', '--opt', `${bindOption}=127.0.0.1`, localNetwork]);
        return;
    }
    if (JSON.parse(result.stdout)[0]?.Options?.[bindOption] !== '127.0.0.1') {
        throw new Error(`Docker network ${localNetwork} must bind its ports to 127.0.0.1.`);
    }
}

function localDatabaseEnvironment() {
    const result = spawnSync('npm', ['exec', '--', 'supabase', 'status', '-o', 'json'], { encoding: 'utf8' });
    if (result.error || result.status !== 0) throw new Error('Start the local database with npm run ujlp -- db:start first.');
    const { API_URL, ANON_KEY } = JSON.parse(result.stdout);
    if (!API_URL || !ANON_KEY) throw new Error('The local Supabase API URL or anon key is missing.');
    return { REACT_APP_SUPABASE_URL: API_URL, REACT_APP_SUPABASE_ANON_KEY: ANON_KEY, REACT_APP_ALUMNI_ADMIN_EMAILS: 'admin@example.test' };
}

switch (command) {
    case 'setup':
        run('npm', ['ci']);
        develop('fixture');
        break;
    case 'dev':
        develop('fixture');
        break;
    case 'test':
        run('npm', ['run', 'validate']);
        run('npm', ['test']);
        run('npm', ['run', 'docs:check']);
        break;
    case 'preview':
        run('npm', ['run', 'build'], { REACT_APP_SUPABASE_URL: '', REACT_APP_SUPABASE_ANON_KEY: '', REACT_APP_ALUMNI_ADMIN_EMAILS: '' });
        run('npm', ['exec', '--', 'vite', 'preview', '--host', '127.0.0.1', '--strictPort', ...arguments_]);
        break;
    case 'db:start':
        ensureLocalNetwork();
        buildLocalSchema();
        run('npm', ['exec', '--', 'supabase', 'start', '--network-id', localNetwork]);
        break;
    case 'db:stop':
        run('npm', ['exec', '--', 'supabase', 'stop']);
        break;
    case 'db:status':
        run('npm', ['exec', '--', 'supabase', 'status']);
        break;
    case 'db:dev':
        develop('localdb', localDatabaseEnvironment());
        break;
    default:
        console.log('npm run ujlp -- <setup | dev | test | preview | db:start | db:stop | db:status | db:dev> [--port PORT]');
        if (command && command !== '--help') process.exitCode = 1;
}
