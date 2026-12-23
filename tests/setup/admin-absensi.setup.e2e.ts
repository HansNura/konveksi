import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';

test.setup(
    'authenticate as admin_absensi',
    { sessions: ['admin_absensi'] },
    async ({ app, screen, session, browser }) => {
        const user = credentials.user('admin_absensi');

        await app.open('/login');
        await expect(screen.getByRole('heading', { name: 'Masuk ke akun' })).toBeVisible();
        await screen.getByLabel(/Nama pengguna/).fill(user.username);
        await screen.getByLabel(/Kata sandi/).fill(user.password);
        await screen.getByRole('button', { name: 'Masuk' }).tap();
        await expect(browser).toHaveURL('/dashboard');
        await expect(screen.getByRole('heading', { name: 'Ringkasan Operasional' })).toBeVisible();
        await session.save('admin_absensi');
    },
);
