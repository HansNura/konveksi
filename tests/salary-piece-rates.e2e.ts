import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, pickDate, selectSearchable, uniqueName  } from './support/ui';

test('admin manages salary levels and allowances', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36).toUpperCase();
    const code = `E${stamp}`.slice(0, 10);
    const name = uniqueName('Aaa Grade E2E');
    const nameEdit = uniqueName('Aaa Grade Revisi');

    await app.open('/salary-levels/levels');
    await expect(
        screen.getByRole('heading', { name: 'Jenjang & Grade' }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Jenjang' }).tap();
    let dialog = screen.getByRole('dialog', {
        name: 'Form Jenjang / Grade Baru',
    });
    await dialog.getByLabel(/^Kode jenjang/).fill(code);
    await dialog.getByLabel(/^Nama tampilan/).fill(name);
    await dialog.getByLabel(/^Tipe/).selectOption({ value: 'GRADE' });
    await dialog.getByLabel(/^Nominal bulanan \(Rp\)/).fill('1200000');
    await dialog.getByLabel(/^Urutan tampil/).fill('99');
    await pickDate(screen, 'Tanggal efektif nominal', '01/01/2028');
    await dialog.getByRole('button', { name: 'Tambah Jenjang' }).tap();
    await expect(
        screen.getByText('Jenjang/grade berhasil ditambahkan.'),
    ).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jenjang ${name}`);
    await screen.getByRole('menuitem', { name: 'Ubah nominal' }).tap();
    dialog = screen.getByRole('dialog', {
        name: `Form Koreksi Nominal ${name}`,
    });
    await dialog.getByLabel(/^Nominal bulanan baru \(Rp\)/).fill('1350000');
    await pickDate(screen, 'Tanggal efektif nominal baru', '01/02/2028');
    await dialog.getByLabel(/^Catatan perubahan/).fill('Kenaikan audit E2E');
    await dialog.getByRole('button', { name: 'Simpan Nominal Baru' }).tap();
    await expect(
        screen.getByText('Nominal jenjang/grade diperbarui.'),
    ).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jenjang ${name}`);
    await screen.getByRole('menuitem', { name: 'Ubah data' }).tap();
    dialog = screen.getByRole('dialog', { name: `Form Ubah Data ${name}` });
    await dialog.getByLabel(/^Nama tampilan/).fill(nameEdit);
    await dialog.getByRole('button', { name: 'Simpan Data' }).tap();
    await expect(
        screen.getByText('Data jenjang/grade diperbarui.'),
    ).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jenjang ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus jenjang?' })
        .getByRole('button', { name: 'Hapus Jenjang' })
        .tap();
    await expect(screen.getByText('Jenjang berhasil dihapus.')).toBeVisible();

    await app.open('/salary-levels/allowances');
    await expect(
        screen.getByRole('heading', { name: 'Tunjangan Divisi' }),
    ).toBeVisible();
    await screen.getByRole('button', { name: 'Atur Tarif' }).tap();
    dialog = screen.getByRole('dialog', {
        name: 'Form Tarif Tunjangan Jabatan',
    });
    await selectSearchable(dialog, /^Divisi/, 'Lane');
    await dialog.getByLabel(/^Tingkat jabatan/).selectOption({ value: 'STAFF' });
    await dialog.getByLabel(/^Nominal bulanan \(Rp\)/).fill('75000');
    await pickDate(screen, 'Tanggal efektif tarif', '01/01/2028');
    await dialog.getByRole('button', { name: 'Simpan Tarif Tunjangan' }).tap();
    await expect(screen.getByText('Tunjangan jabatan diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi tunjangan divisi Lane');
    await screen.getByRole('menuitem', { name: 'Ubah tarif Staf' }).tap();
    dialog = screen.getByRole('dialog', {
        name: 'Form Ubah Tarif Tunjangan',
    });
    await dialog.getByLabel(/^Nominal bulanan \(Rp\)/).fill('80000');
    await dialog.getByRole('button', { name: 'Simpan Perubahan Tarif' }).tap();
    await expect(screen.getByText('Tarif tunjangan diperbarui.')).toBeVisible();
});

test('admin manages piece rates', { session: 'admin' }, async ({ app, screen, browser }) => {
    const name = uniqueName('Aaa Tarif E2E');
    const nameEdit = uniqueName('Aaa Tarif Revisi');

    await app.open('/piece-rates');
    await expect(
        screen.getByRole('heading', { name: 'Tarif Borongan' }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Tarif' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Tarif Borongan Baru' });
    await dialog.getByLabel(/^Nama tarif/).fill(name);
    await dialog.getByLabel(/^Operasi/).selectOption({ value: 'JAHIT' });
    await dialog.getByLabel(/^Tarif per pcs \(Rp\)/).fill('2500');
    await dialog.getByLabel(/^Potongan reject \(Rp\)/).fill('500');
    await pickDate(screen, 'Tanggal efektif tarif', '01/01/2028');
    await dialog.getByRole('button', { name: 'Simpan Tarif' }).tap();
    await expect(screen.getByText('Tarif borongan ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi tarif ${name}`);
    await screen.getByRole('menuitem', { name: 'Ubah' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Ubah Tarif Borongan' });
    await dialog.getByLabel(/^Tarif per pcs \(Rp\)/).fill('3000');
    await dialog.getByRole('button', { name: 'Simpan Perubahan Tarif' }).tap();
    await expect(screen.getByText('Tarif borongan diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi tarif ${name}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus tarif borongan?' })
        .getByRole('button', { name: 'Hapus Tarif' })
        .tap();
    await expect(screen.getByText('Tarif borongan dihapus.')).toBeVisible();
});
