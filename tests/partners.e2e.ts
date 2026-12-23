import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, uniqueName } from './support/ui';

test('admin manages vendors and customers', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36);
    const vendorCode = `VND-E2E-${stamp}`;
    const vendorName = uniqueName('Aaa Vendor E2E');
    const vendorNameEdit = uniqueName('Aaa Vendor Revisi');
    const customerCode = `PLG-E2E-${stamp}`;
    const customerName = uniqueName('Aaa Pelanggan E2E');
    const customerNameEdit = uniqueName('Aaa Pelanggan Revisi');

    await app.open('/partners');
    await expect(
        screen.getByRole('heading', { name: 'Vendor & Pelanggan' }),
    ).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Vendor' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Vendor Baru' });
    await dialog.getByLabel(/^Kode vendor/).fill('VND-001');
    await dialog.getByLabel(/^Nama vendor/).fill(vendorName);
    await dialog.getByRole('button', { name: 'Simpan Vendor' }).tap();
    await expect(screen.getByRole('alert').first()).toBeVisible();

    await dialog.getByLabel(/^Kode vendor/).fill(vendorCode);
    await dialog.getByLabel(/^Nama PIC/).fill('PIC E2E');
    await dialog.getByLabel(/^Telepon/).fill('081200001111');
    await dialog.getByRole('button', { name: 'Simpan Vendor' }).tap();
    await expect(screen.getByText('Vendor ditambahkan.')).toBeVisible();

    await openActionMenu(browser, screen, `Aksi vendor ${vendorName}`);
    await screen.getByRole('menuitem', { name: 'Ubah vendor' }).tap();
    dialog = screen.getByRole('dialog', { name: `Ubah Vendor ${vendorCode}` });
    await dialog.getByLabel(/^Nama vendor/).fill(vendorNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Vendor diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi vendor ${vendorNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus vendor' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus vendor?' })
        .getByRole('button', { name: 'Hapus Vendor' })
        .tap();
    await expect(screen.getByText('Vendor dihapus.')).toBeVisible();
    await expect(
        screen.getByRole('button', { name: `Aksi vendor ${vendorNameEdit}` }),
    ).toBeHidden();

    await screen.getByRole('tab', { name: 'Pelanggan' }).tap();
    await screen.getByRole('button', { name: 'Tambah Pelanggan' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Pelanggan Baru' });
    await dialog.getByLabel(/^Kode pelanggan/).fill(customerCode);
    await dialog.getByLabel(/^Nama pelanggan/).fill(customerName);
    await dialog.getByLabel(/^Nama PIC/).fill('PIC Pelanggan');
    await dialog.getByLabel(/^Email/).fill(`pelanggan.${stamp}@contoh.id`);
    await dialog.getByRole('button', { name: 'Simpan Pelanggan' }).tap();
    await expect(screen.getByText('Pelanggan ditambahkan.')).toBeVisible();

    await openActionMenu(browser, screen, `Aksi pelanggan ${customerName}`);
    await screen.getByRole('menuitem', { name: 'Ubah pelanggan' }).tap();
    dialog = screen.getByRole('dialog', {
        name: `Ubah Pelanggan ${customerCode}`,
    });
    await dialog.getByLabel(/^Nama pelanggan/).fill(customerNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Pelanggan diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pelanggan ${customerNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus pelanggan' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus pelanggan?' })
        .getByRole('button', { name: 'Hapus Pelanggan' })
        .tap();
    await expect(screen.getByText('Pelanggan dihapus.')).toBeVisible();
    await expect(
        screen.getByRole('button', {
            name: `Aksi pelanggan ${customerNameEdit}`,
        }),
    ).toBeHidden();
});
