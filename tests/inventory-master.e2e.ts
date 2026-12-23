import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, selectSearchable, uniqueName  } from './support/ui';

test('admin manages inventory categories and warehouses', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36).toUpperCase();
    const categoryCode = `E${stamp}`.slice(0, 12);
    const categoryName = uniqueName('Aaa Kategori E2E');
    const categoryNameEdit = uniqueName('Aaa Kategori Revisi');
    const warehouseCode = `W${stamp}`.slice(0, 12);
    const warehouseName = uniqueName('Aaa Gudang E2E');
    const warehouseNameEdit = uniqueName('Aaa Gudang Revisi');

    await app.open('/inventory/master/barang');
    await expect(screen.getByRole('heading', { level: 1 })).toBeVisible();

    await screen.getByRole('tab', { name: 'Kategori' }).tap();
    await screen.getByRole('button', { name: 'Tambah Kategori' }).tap();
    let dialog = screen.getByRole('dialog');
    await dialog.getByLabel(/^Kode kategori/).fill(categoryCode);
    await dialog.getByLabel(/^Nama kategori/).fill(categoryName);
    await dialog.getByLabel(/^Kategori utama/).selectOption({ value: 'BARANG_JADI' });
    await dialog.getByRole('button', { name: 'Tambah Kategori' }).tap();
    await expect(screen.getByText('Kategori ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi kategori ${categoryName}`);
    await screen.getByRole('menuitem', { name: 'Ubah kategori' }).tap();
    dialog = screen.getByRole('dialog');
    await dialog.getByLabel(/^Nama kategori/).fill(categoryNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Kategori diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi kategori ${categoryNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus kategori' }).tap();
    await screen.getByRole('dialog').getByRole('button', { name: 'Hapus Data' }).tap();
    await expect(screen.getByText('Kategori dihapus.')).toBeVisible();

    await screen.getByRole('tab', { name: 'Gudang' }).tap();
    await screen.getByRole('button', { name: 'Tambah Gudang' }).tap();
    dialog = screen.getByRole('dialog');
    await dialog.getByLabel(/^Kode gudang/).fill(warehouseCode);
    await dialog.getByLabel(/^Nama gudang/).fill(warehouseName);
    await dialog.getByLabel(/^Jenis gudang/).selectOption({ value: 'AKSESORIS' });
    await dialog.getByRole('button', { name: 'Tambah Gudang' }).tap();
    await expect(screen.getByText('Gudang ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi gudang ${warehouseName}`);
    await screen.getByRole('menuitem', { name: 'Ubah gudang' }).tap();
    dialog = screen.getByRole('dialog');
    await dialog.getByLabel(/^Nama gudang/).fill(warehouseNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Gudang diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi gudang ${warehouseNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus gudang' }).tap();
    await screen.getByRole('dialog').getByRole('button', { name: 'Hapus Data' }).tap();
    await expect(screen.getByText('Gudang dihapus.')).toBeVisible();
});

test('admin creates, updates and deletes an inventory item', { session: 'admin' }, async ({ app, screen, browser }) => {
    const name = uniqueName('Aaa Barang E2E');
    const nameEdit = uniqueName('Aaa Barang Revisi');

    await app.open('/inventory/master/barang/bahan-baku');
    await screen.getByRole('button', { name: 'Tambah Barang' }).tap();
    let dialog = screen.getByRole('dialog');
    await dialog.getByLabel(/^Nama barang/).fill(name);
    await selectSearchable(dialog, /^Kategori/, 'Kain');
    await dialog.getByLabel(/^Satuan dasar/).selectOption({ value: 'METER' });
    await dialog.getByLabel(/^Reorder point/).fill('5');
    await dialog.getByRole('button', { name: 'Simpan Barang' }).tap();
    await expect(screen.getByText('Barang berhasil ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi barang ${name}`);
    await screen.getByRole('menuitem', { name: 'Ubah barang' }).tap();
    dialog = screen.getByRole('dialog');
    await dialog.getByLabel(/^Nama barang/).fill(nameEdit);
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Barang diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi barang ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus barang' }).tap();
    await screen.getByRole('dialog').getByRole('button', { name: 'Hapus Data' }).tap();
    await expect(screen.getByText('Barang dihapus.')).toBeVisible();
});

test('admin manages product variants with BOM', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36).toUpperCase();
    const sku = `E2E-${stamp}-L`;

    await app.open('/inventory/master/barang/barang-jadi');
    await openActionMenu(browser, screen, 'Aksi barang Kemeja Oxford Slim');
    await screen.getByRole('menuitem', { name: 'Varian & bahan' }).tap();
    await expect(
        screen.getByRole('heading', { name: 'Kemeja Oxford Slim' }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Varian' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Tambah Varian Produk' });
    await dialog.getByLabel(/^SKU varian/).fill(sku);
    await dialog.getByLabel(/^Warna/).fill('Hitam');
    await dialog.getByLabel(/^Ukuran/).fill('L');
    await dialog.getByLabel(/^Harga jual/).fill('300000');

    await dialog.getByRole('button', { name: 'Tambah baris bahan' }).tap();
    const material = dialog.getByRole('searchbox');
    await material.fill('KAIN-001');
    await material.press('Enter');
    await dialog.getByPlaceholder('cth. 1.5').fill('1.2');

    await dialog.getByRole('button', { name: 'Tambah Varian' }).tap();
    await expect(screen.getByText(`Varian ${sku} ditambahkan.`)).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi varian ${sku}`);
    await screen.getByRole('menuitem', { name: 'Ubah varian & bahan' }).tap();
    dialog = screen.getByRole('dialog', { name: `Ubah Varian ${sku}` });
    await dialog.getByLabel(/^Harga jual/).fill('325000');
    await dialog.getByRole('button', { name: 'Simpan Varian' }).tap();
    await expect(screen.getByText(`Varian ${sku} diperbarui.`)).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi varian ${sku}`);
    await screen.getByRole('menuitem', { name: 'Hapus varian' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus varian ini?' })
        .getByRole('button', { name: 'Hapus' })
        .tap();
    await expect(screen.getByText('Varian dihapus.')).toBeVisible();
});
