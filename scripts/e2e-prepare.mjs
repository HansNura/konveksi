import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const database = resolve(root, 'database/e2e.sqlite');

const env = {
    ...process.env,
    APP_ENV: 'local',
    DB_CONNECTION: 'sqlite',
    DB_DATABASE: database,
    DB_FOREIGN_KEYS: 'true',
    SESSION_DRIVER: 'file',
    CACHE_STORE: 'file',
    QUEUE_CONNECTION: 'sync',
    SEED_DEMO_PASSWORD:
        process.env.E2E_DEMO_PASSWORD ??
        process.env.E2E_USER_ADMIN_PASSWORD ??
        'password',
};

function run(executable, args, env) {
    const result = spawnSync(executable, args, {
        cwd: root,
        env,
        encoding: 'utf8',
    });

    if (result.status !== 0) {
        process.stderr.write(result.stdout ?? '');
        process.stderr.write(result.stderr ?? '');
        process.exit(result.status ?? 1);
    }
}

if (!existsSync(resolve(root, 'public/build/manifest.json'))) {
    run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], {
        ...env,
        NODE_ENV: 'development',
    });
}

if (!existsSync(database)) {
    writeFileSync(database, '');
}

run(process.platform === 'win32' ? 'php.exe' : 'php', ['artisan', 'config:clear'], env);
run(process.platform === 'win32' ? 'php.exe' : 'php', ['artisan', 'migrate:fresh', '--force'], env);
run(
    process.platform === 'win32' ? 'php.exe' : 'php',
    ['artisan', 'db:seed', '--class=InitialSetupSeeder', '--force'],
    env,
);

console.log(`E2E database siap: ${database}`);
