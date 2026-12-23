import { fileURLToPath } from 'node:url';
import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';

const e2eDatabase = fileURLToPath(new URL('./database/e2e.sqlite', import.meta.url));
const laravelServer = fileURLToPath(
    new URL(
        './vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
        import.meta.url,
    ),
);

export default {
    projectId: 'konveksi-web',
    timeout: 60_000,
    actionTimeout: 10_000,
    workers: 1,
    targets: [
        {
            name: 'desktop',
            engine: web(),
            app: {
                url: 'http://127.0.0.1:0',
                command: {
                    executable: 'php',
                    args: ['-S', '127.0.0.1:{port}', laravelServer],
                    cwd: 'public',
                    env: {
                        APP_ENV: 'local',
                        APP_DEBUG: 'true',
                        APP_URL: 'http://127.0.0.1:{port}',
                        DB_CONNECTION: 'sqlite',
                        DB_DATABASE: e2eDatabase,
                        DB_FOREIGN_KEYS: 'true',
                        SESSION_DRIVER: 'file',
                        SESSION_SECURE_COOKIE: 'false',
                        CACHE_STORE: 'file',
                        QUEUE_CONNECTION: 'sync',
                        FILESYSTEM_DISK: 'local',
                        MAIL_MAILER: 'log',
                    },
                    inheritEnv: [
                        'SystemRoot',
                        'ComSpec',
                        'PATHEXT',
                        'WINDIR',
                        'USERPROFILE',
                        'APPDATA',
                        'LOCALAPPDATA',
                    ],
                    startupTimeout: 90_000,
                    log: '.e2e/logs/app.log',
                },
            },
        },
    ],
    credentials: {
        admin: {
            username: process.env.E2E_USER_ADMIN_USERNAME ?? 'admin_konveksi',
            password: process.env.E2E_DEMO_PASSWORD ?? 'password',
        },
        direksi: {
            username: process.env.E2E_USER_DIREKSI_USERNAME ?? 'direksi',
            password: process.env.E2E_DEMO_PASSWORD ?? 'password',
        },
        admin_gudang: {
            username: process.env.E2E_USER_ADMIN_GUDANG_USERNAME ?? 'admin_gudang',
            password: process.env.E2E_DEMO_PASSWORD ?? 'password',
        },
        admin_absensi: {
            username: process.env.E2E_USER_ADMIN_ABSENSI_USERNAME ?? 'admin_absensi',
            password: process.env.E2E_DEMO_PASSWORD ?? 'password',
        },
        gudang: {
            username: process.env.E2E_USER_GUDANG_USERNAME ?? 'gudang',
            password: process.env.E2E_DEMO_PASSWORD ?? 'password',
        },
        mandor: {
            username: process.env.E2E_USER_MANDOR_USERNAME ?? 'mandor',
            password: process.env.E2E_DEMO_PASSWORD ?? 'password',
        },
    },
} satisfies E2EConfig;
