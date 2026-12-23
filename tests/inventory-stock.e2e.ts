import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';
import { openActionMenu, pickDate, selectSearchable  } from './support/ui';

test('admin corrects warehouse stock with password confirmation', { session: 'admin' }, async ({ app, screen, browser }) => {
    await app.open('/inventory');
    await expect(
        screen.getByRole('heading', { name: 'Stok Inventori' }),
    ).toBeVisible();

    await openActionMenu(browser, screen, 'Aksi gudang Gudang Kain');
    await screen.getByRole('menuitem', { name: /^Detail gudang/ }).tap();
    await expect(
        screen.getByRole('heading', { name: 'Gudang Kain' }).first(),
    ).toBeVisible();

    await openActionMenu(browser, screen, 'Aksi barang Katun Toyobo Hitam');
    await screen.getByRole('menuitem', { name: /^Koreksi stok/ }).tap();

    let dialog = screen.getByRole('dialog', { name: 'Koreksi Stok Manual' });
    await dialog.getByLabel(/^Stok baru/).fill('449');
    await dialog.getByLabel(/^Alasan koreksi/).selectOption({ value: 'SUSUT' });
    await dialog.getByLabel(/^Catatan/).fill('Selisih hitung audit E2E');
    await dialog.getByRole('button', { name: 'Simpan Koreksi' }).tap();

    dialog = screen.getByRole('dialog', { name: 'Konfirmasi Koreksi Stok' });
    await dialog.getByLabel(/^Password akun Anda/).fill('SalahSekali123');
    await dialog.getByRole('button', { name: 'Konfirmasi & Simpan' }).tap();
    await expect(screen.getByText('Password tidak sesuai.').first()).toBeVisible();

    await dialog
        .getByLabel(/^Password akun Anda/)
        .fill(credentials.user('admin').password);
    await dialog.getByRole('button', { name: 'Konfirmasi & Simpan' }).tap();
    await expect(screen.getByText(/Stok KAIN-001 dikoreksi:/)).toBeVisible();
    await browser.reload();
});

test('admin transfers stock and voids a ledger transaction', { session: 'admin' }, async ({ app, screen, browser }) => {
    await app.open('/inventory/transfer');
    await expect(
        screen.getByRole('heading', { name: 'Transfer Stok' }).first(),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Transfer Stok' }).last().tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Transfer Stok' });
    await selectSearchable(dialog, /^Dari gudang/, 'Gudang Kain');
    await selectSearchable(dialog, /^Ke gudang/, 'Gudang Aksesoris');
    await pickDate(screen, 'Tanggal transfer', '01/12/2026');
    await selectSearchable(dialog, /^Barang/, 'KAIN-001');
    await dialog.getByLabel(/^Qty/).fill('2');
    await dialog.getByLabel(/^Catatan/).fill('Transfer audit E2E');
    await dialog.getByRole('button', { name: 'Simpan Transfer' }).tap();
    await expect(screen.getByText('Transfer stok berhasil disimpan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi transfer TRF/202612/0001');
    await screen.getByRole('menuitem', { name: /^Detail transfer/ }).tap();
    const drawer = screen.getByRole('dialog', { name: 'Detail Transfer Stok' });
    await expect(drawer).toBeVisible();
    await drawer.getByRole('button', { name: 'Tutup drawer' }).tap();

    await app.open('/inventory/mutasi');
    await expect(
        screen.getByRole('heading', { name: 'Mutasi Stok' }).first(),
    ).toBeVisible();

    await openActionMenu(browser, screen, 'Aksi mutasi TRF/202612/0001');
    await screen.getByRole('menuitem', { name: /^Void transaksi/ }).tap();
    dialog = screen.getByRole('dialog', { name: 'Void transaksi ledger?' });
    await dialog.getByLabel(/^Alasan void/).fill('Salah input transfer audit');
    await dialog.getByRole('button', { name: 'Void Transaksi' }).tap();
    await expect(
        screen.getByText(/Transaksi dibatalkan dan jurnal balik dibuat/),
    ).toBeVisible();
});
