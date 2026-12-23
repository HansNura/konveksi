import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, selectSearchable, uniqueName  } from './support/ui';

test('admin creates, updates, resets and toggles a user', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36);
    const initialName = uniqueName('Aaa E2E User');
    const nameEdit = uniqueName('Aaa E2E User Revisi');
    const username = `e2e.user.${stamp}`;
    const email = `${username}@konveksi.local`;

    await app.open('/users');
    await expect(screen.getByRole('heading', { name: 'Pengguna' })).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Pengguna' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Pengguna Baru' });
    await dialog.getByLabel(/^Nama lengkap/).fill(initialName);
    await dialog.getByLabel(/^Username/).fill(username);
    await dialog.getByLabel(/^Email/).fill(email);
    await selectSearchable(dialog, /^Peran/, 'MANDOR');
    await dialog.getByLabel(/^Sandi awal/).fill('SandiAwal123');
    await dialog.getByLabel(/^Ulangi sandi awal/).fill('SandiAwal123');
    await dialog.getByRole('button', { name: 'Buat Akun Pengguna' }).tap();
    await expect(screen.getByText('Akun pengguna dibuat.')).toBeVisible();

    await openActionMenu(browser, screen, `Aksi pengguna ${initialName}`);
    await screen.getByRole('menuitem', { name: 'Ubah akun' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Ubah Akun Pengguna' });
    await dialog.getByLabel(/^Nama lengkap/).fill(nameEdit);
    await selectSearchable(dialog, /^Peran/, 'GUDANG');
    await dialog.getByRole('button', { name: 'Simpan Perubahan Akun' }).tap();
    await expect(screen.getByText('Akun pengguna diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pengguna ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Reset sandi' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Reset Sandi Pengguna' });
    await dialog.getByLabel(/^Sandi baru/).fill('SandiReset123');
    await dialog.getByLabel(/^Ulangi sandi baru/).fill('SandiReset123');
    await dialog.getByRole('button', { name: 'Reset Sandi' }).tap();
    await expect(
        screen.getByText('Sandi direset. Pengguna wajib mengganti sandi saat login.'),
    ).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pengguna ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Nonaktifkan' }).tap();
    await screen
        .getByRole('dialog', { name: 'Nonaktifkan pengguna?' })
        .getByRole('button', { name: 'Nonaktifkan Akun' })
        .tap();
    await expect(screen.getByText('Akun pengguna dinonaktifkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pengguna ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Aktifkan akun' }).tap();
    await expect(screen.getByText('Akun pengguna diaktifkan.')).toBeVisible();
});

test('new user must change password before opening dashboard', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36);
    const name = uniqueName('Aaa E2E Force User');
    const username = `e2e.force.${stamp}`;
    const initialPassword = 'SandiAwal123';
    const newPassword = 'SandiBaru123';

    await app.open('/users');
    await screen.getByRole('button', { name: 'Tambah Pengguna' }).tap();
    const dialog = screen.getByRole('dialog', { name: 'Form Pengguna Baru' });
    await dialog.getByLabel(/^Nama lengkap/).fill(name);
    await dialog.getByLabel(/^Username/).fill(username);
    await dialog.getByLabel(/^Email/).fill(`${username}@konveksi.local`);
    await selectSearchable(dialog, /^Peran/, 'MANDOR');
    await dialog.getByLabel(/^Sandi awal/).fill(initialPassword);
    await dialog.getByLabel(/^Ulangi sandi awal/).fill(initialPassword);
    await dialog.getByRole('button', { name: 'Buat Akun Pengguna' }).tap();
    await expect(screen.getByText('Akun pengguna dibuat.')).toBeVisible();

    await browser.clearCookies();
    await app.open('/login');
    await screen.getByLabel(/Nama pengguna/).fill(username);
    await screen.getByLabel(/Kata sandi/).fill(initialPassword);
    await screen.getByRole('button', { name: 'Masuk' }).tap();

    await expect(browser).toHaveURL('/profile');
    await expect(
        screen.getByRole('heading', { name: 'Profil & pengaturan' }),
    ).toBeVisible();

    await browser.goto('/dashboard');
    await expect(browser).toHaveURL('/profile');

    await screen.getByLabel(/Kata sandi saat ini/).fill(initialPassword);
    await screen.getByLabel(/^Kata sandi baru/).fill(newPassword);
    await screen.getByLabel(/Ulangi kata sandi baru/).fill(newPassword);
    await screen.getByRole('button', { name: 'Simpan kata sandi' }).tap();
    await expect(screen.getByText('Kata sandi diperbarui')).toBeVisible();

    await browser.goto('/dashboard');
    await expect(browser).toHaveURL('/dashboard');
    await expect(
        screen.getByRole('heading', { name: 'Ringkasan Operasional' }),
    ).toBeVisible();
});

test('admin cannot manage direksi account', { session: 'admin' }, async ({ app, screen, browser }) => {
    await app.open('/users');
    await openActionMenu(browser, screen, 'Aksi pengguna Direksi Owner');

    await expect(screen.getByRole('menuitem', { name: 'Detail' })).toBeVisible();
    await expect(screen.getByRole('menuitem', { name: 'Ubah akun' })).toBeHidden();
    await expect(screen.getByRole('menuitem', { name: 'Nonaktifkan' })).toBeHidden();
});
