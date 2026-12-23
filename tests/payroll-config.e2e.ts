import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, pickDate  } from './support/ui';

test('admin manages payroll parameters', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36);
    const key = `e2e_param_${stamp}`;

    await app.open('/payroll/config');
    await expect(
        screen.getByRole('heading', { name: 'Parameter Payroll', level: 1 }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Parameter' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Parameter Payroll' });
    await dialog.getByRole('button', { name: 'Kosongkan pilihan' }).tap();
    await dialog.getByLabel('Kunci parameter baru (tulis manual)').fill(key);
    await dialog.getByLabel(/^Tipe nilai/).selectOption({ value: 'MONEY' });
    await dialog.getByLabel(/^Nilai parameter/).fill('15000');
    await pickDate(screen, 'Tanggal efektif parameter', '01/01/2028');
    await dialog.getByLabel(/^Deskripsi/).fill('Parameter audit E2E');
    await dialog.getByRole('button', { name: 'Simpan Parameter' }).tap();
    await expect(screen.getByText('Konfigurasi payroll disimpan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi parameter ${key}`);
    await screen.getByRole('menuitem', { name: 'Ubah parameter' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Ubah Parameter Payroll' });
    await dialog.getByLabel(/^Nilai parameter/).fill('17500');
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Parameter payroll diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi parameter ${key}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus versi parameter ini?' })
        .getByRole('button', { name: 'Hapus Parameter' })
        .tap();
    await expect(screen.getByText('Versi parameter payroll dihapus.')).toBeVisible();
});

test('admin manages penalty rules', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36);
    const code = `E2E${stamp}`.toUpperCase().slice(0, 12);

    await app.open('/payroll/config/penalties');
    await expect(
        screen.getByRole('heading', { name: 'Aturan Poin', level: 1 }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Aturan' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Aturan Poin' });
    await dialog.getByLabel(/^Kode pelanggaran/).fill(code);
    await dialog.getByLabel(/^Nama aturan/).fill('Aturan Audit E2E');
    await dialog.getByLabel(/^Berlaku untuk/).selectOption({ value: 'KETERLAMBATAN' });
    await dialog.getByLabel(/^Poin pelanggaran/).fill('3');
    await dialog
        .getByRole('checkbox', { name: /Memengaruhi tunjangan kehadiran/ })
        .check();
    await pickDate(screen, 'Tanggal efektif aturan poin', '01/01/2028');
    await dialog.getByRole('button', { name: 'Simpan Aturan' }).tap();
    await expect(screen.getByText('Aturan poin disimpan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi aturan poin ${code}`);
    await screen.getByRole('menuitem', { name: 'Ubah aturan' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Ubah Aturan Poin' });
    await dialog.getByLabel(/^Poin pelanggaran/).fill('4');
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Aturan poin diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi aturan poin ${code}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus aturan poin ini?' })
        .getByRole('button', { name: 'Hapus Aturan' })
        .tap();
    await expect(screen.getByText('Aturan poin dihapus.')).toBeVisible();
});
