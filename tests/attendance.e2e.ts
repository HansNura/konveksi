import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, pickDate, uniqueName  } from './support/ui';

test('admin records and deletes manual attendance', { session: 'admin' }, async ({ app, screen, browser }) => {
    await app.open('/attendance');
    await expect(screen.getByRole('heading', { name: 'Presensi' })).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Manual' }).tap();
    const dialog = screen.getByRole('dialog', {
        name: 'Form Presensi & Penyesuaian Kehadiran',
    });

    await dialog
        .getByRole('button', { name: /Pilih [Pp]egawai|Ganti Pegawai/ })
        .first()
        .tap();
    const picker = screen.getByRole('dialog', { name: 'Pilih Data Pegawai' });
    await picker
        .getByPlaceholder('Cari nama pegawai atau NIP…')
        .fill('Budi Santoso');
    await picker
        .getByRole('button')
        .filter({ hasText: 'Budi Santoso' })
        .first()
        .tap();
    await picker.getByRole('button', { name: 'Pilih Pegawai' }).tap();

    await pickDate(screen, 'Tanggal Presensi', '20/12/2026');
    await dialog.getByRole('button', { name: 'Simpan Presensi' }).tap();
    await expect(screen.getByText('Kehadiran berhasil disimpan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi presensi Budi Santoso');
    await screen.getByRole('menuitem', { name: /^Hapus/ }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus baris presensi?' })
        .getByRole('button', { name: 'Hapus' })
        .tap();
    await expect(screen.getByText('Baris kehadiran dihapus.')).toBeVisible();
});

test('admin saves machine profile, previews and imports attendance CSV', { session: 'admin' }, async ({ app, screen, browser }) => {
    const profileName = uniqueName('Preset E2E');

    await app.open('/attendance/import');
    await expect(
        screen.getByRole('heading', { name: 'Impor Presensi' }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Simpan preset' }).tap();
    const profileDialog = screen.getByRole('dialog', { name: 'Simpan Profil Mesin' });
    await profileDialog.getByLabel(/^Nama Profil/).fill(profileName);
    await profileDialog.getByRole('button', { name: 'Simpan Profil' }).tap();
    await expect(screen.getByText('Profil mesin disimpan.')).toBeVisible();
    await browser.reload();

    await screen
        .getByLabel(/Letakkan berkas di sini|Klik untuk mengganti berkas/)
        .setInputFiles('tests/fixtures/attendance.csv');
    await screen.getByLabel(/^Kolom PIN/).fill('PIN');
    await screen.getByLabel(/^Kolom Datetime/).fill('Datetime');
    await screen.getByLabel(/^Kolom Status/).fill('Status');
    await screen.getByLabel(/^Format Tanggal/).selectOption({ value: 'auto' });

    await screen.getByRole('button', { name: 'Preview 3 Baris' }).tap();
    await expect(screen.getByText('Pratinjau 3 baris')).toBeVisible();
    await expect(screen.getByText(/2026-12-20T08:00:00/).first()).toBeVisible();

    await screen.getByRole('button', { name: 'Impor' }).tap();
    await expect(screen.getByText(/Impor selesai:/)).toBeVisible();
});
