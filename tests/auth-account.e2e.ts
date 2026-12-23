import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';
import { uniqueName } from './support/ui';

test('login rejects a wrong password', async ({ app, screen, browser }) => {
    const admin = credentials.user('admin');

    await app.open('/login');
    await screen.getByLabel(/Nama pengguna/).fill(admin.username);
    await screen.getByLabel(/Kata sandi/).fill('SalahSekali123');
    await screen.getByRole('button', { name: 'Masuk' }).tap();

    await expect(browser).toHaveURL('/login');
    await expect(screen.getByRole('alert').first()).toBeVisible();
});

test('admin can logout using the account menu', async ({ app, screen, browser }) => {
    const admin = credentials.user('admin');

    await app.open('/login');
    await screen.getByLabel(/Nama pengguna/).fill(admin.username);
    await screen.getByLabel(/Kata sandi/).fill(admin.password);
    await screen.getByRole('button', { name: 'Masuk' }).tap();
    await expect(browser).toHaveURL('/dashboard');

    await screen.getByRole('button', { name: /Administrator Konveksi/ }).tap();
    await screen
        .getByRole('menu', { name: 'Menu akun' })
        .getByRole('button', { name: 'Keluar' })
        .tap();

    await expect(browser).toHaveURL('/login');
    await expect(
        screen.getByRole('heading', { name: 'Masuk ke akun' }),
    ).toBeVisible();
});

test('mandor can update profile and password', { session: 'mandor' }, async ({ app, screen, browser }) => {
    const mandor = credentials.user('mandor');
    const newName = uniqueName('Mandor E2E');

    await app.open('/profile');
    await expect(
        screen.getByRole('heading', { name: 'Profil & pengaturan' }),
    ).toBeVisible();

    await screen.getByLabel(/^Nama/).fill(newName);
    await screen.getByRole('button', { name: 'Simpan profil' }).tap();
    await expect(screen.getByText('Profil tersimpan')).toBeVisible();

    await browser.reload();
    await expect(screen.getByLabel(/^Nama/)).toHaveValue(newName);

    await screen.getByLabel(/Kata sandi saat ini/).fill('SalahSekali123');
    await screen.getByLabel(/^Kata sandi baru/).fill('MandorBaru123');
    await screen.getByLabel(/Ulangi kata sandi baru/).fill('MandorBaru123');
    await screen.getByRole('button', { name: 'Simpan kata sandi' }).tap();
    await expect(screen.getByRole('alert').first()).toBeVisible();

    await screen.getByLabel(/Kata sandi saat ini/).fill(mandor.password);
    await screen.getByRole('button', { name: 'Simpan kata sandi' }).tap();
    await expect(screen.getByText('Kata sandi diperbarui')).toBeVisible();
});
