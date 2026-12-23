import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, pickDate, selectSearchable  } from './support/ui';

async function createDelivery(app, screen, browser, date) {
    await app.open('/delivery');
    await expect(
        screen.getByRole('heading', { name: 'Pengiriman Barang Jadi' }),
    ).toBeVisible();
    await screen.getByRole('button', { name: 'Buat Surat Jalan' }).tap();

    const dialog = screen.getByRole('dialog', { name: 'Form Surat Jalan' });
    await selectSearchable(dialog, /^Pelanggan/, 'PT Seragam Nusantara');
    await selectSearchable(dialog, /^Gudang asal/, 'Gudang Barang Jadi');
    await pickDate(screen, 'Tanggal kirim', date);
    await dialog.getByLabel(/^Alamat tujuan/).fill('Jl. E2E No. 1, Bandung');
    await dialog.getByLabel(/^Ekspedisi/).fill('Armada E2E');
    await selectSearchable(dialog, /^Barang/, 'Kemeja Oxford Slim');
    await dialog.getByLabel(/^Qty/).fill('1');

    await dialog.getByRole('button', { name: 'Terbitkan Surat Jalan' }).tap();
    await expect(
        screen.getByText('Surat Jalan berhasil diterbitkan.'),
    ).toBeVisible();
    await browser.reload();
}

test('admin runs delivery status through return', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createDelivery(app, screen, browser, '01/01/2027');

    await openActionMenu(browser, screen, 'Aksi SJ/202701/0001');
    await screen.getByRole('menuitem', { name: /^Kirim Barang/ }).tap();
    await screen
        .getByRole('dialog', { name: 'Kirim Barang?' })
        .getByRole('button', { name: 'Kirim Barang' })
        .tap();
    await expect(screen.getByText('Status pengiriman diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi SJ/202701/0001');
    await screen.getByRole('menuitem', { name: /^Tandai Terkirim/ }).tap();
    await screen
        .getByRole('dialog', { name: 'Tandai Terkirim?' })
        .getByRole('button', { name: 'Tandai Terkirim' })
        .tap();
    await expect(screen.getByText('Status pengiriman diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi SJ/202701/0001');
    await screen.getByRole('menuitem', { name: /^Retur Pelanggan/ }).tap();
    const dialog = screen.getByRole('dialog', { name: 'Retur pelanggan?' });
    await dialog.getByLabel(/^Alasan retur/).fill('Ukuran tidak sesuai');
    await dialog.getByRole('button', { name: 'Retur & kembalikan stok' }).tap();
    await expect(
        screen.getByText('Retur pelanggan dicatat dan stok dikembalikan.'),
    ).toBeVisible();
});

test('admin cancels a prepared delivery order', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createDelivery(app, screen, browser, '01/02/2027');

    await openActionMenu(browser, screen, 'Aksi SJ/202702/0001');
    await screen.getByRole('menuitem', { name: 'Batalkan Surat Jalan' }).tap();
    await screen
        .getByRole('dialog', { name: 'Batalkan surat jalan?' })
        .getByRole('button', { name: 'Batalkan Surat Jalan' })
        .tap();
    await expect(
        screen.getByText('Surat jalan dibatalkan dan stok dikembalikan.'),
    ).toBeVisible();
});
