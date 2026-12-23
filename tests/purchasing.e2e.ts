import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, loginAs, pickDate, selectSearchable  } from './support/ui';

async function createPo(app, screen, { date, qty, price }) {
    await app.open('/purchasing');
    await expect(screen.getByRole('heading', { name: 'Purchase Order' })).toBeVisible();
    await screen.getByRole('button', { name: 'Buat PO' }).tap();

    const dialog = screen.getByRole('dialog', { name: 'Form Purchase Order' });
    await selectSearchable(dialog, /^Vendor/, 'PT Tekstil Jaya');
    await selectSearchable(dialog, /^Gudang tujuan/, 'Gudang Kain');
    await pickDate(screen, 'Tanggal PO', date);
    await pickDate(screen, 'Perkiraan Datang', date);
    await selectSearchable(dialog, /^Barang/, 'KAIN-001');
    await dialog.getByLabel(/^Qty/).fill(String(qty));
    await dialog.getByLabel(/^Harga satuan/).fill(String(price));
    await dialog.getByRole('button', { name: 'Simpan PO' }).tap();
    await expect(screen.getByText('Purchase Order berhasil dibuat.')).toBeVisible();
}

test('admin creates and cancels an ordered PO', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createPo(app, screen, { date: '01/01/2027', qty: 2, price: 100000 });
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi PO/202701/0001');
    await screen.getByRole('menuitem', { name: 'Batalkan PO' }).tap();
    await screen
        .getByRole('dialog', { name: 'Batalkan purchase order?' })
        .getByRole('button', { name: 'Batalkan PO' })
        .tap();
    await expect(screen.getByText('PO dibatalkan.')).toBeVisible();
});

test('pending PO is approved then fully received', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createPo(app, screen, { date: '01/02/2027', qty: 100, price: 100000 });
    await browser.reload();

    await loginAs(app, screen, browser, 'direksi');
    await app.open('/purchasing');
    await openActionMenu(browser, screen, 'Aksi PO/202702/0001');
    await screen.getByRole('menuitem', { name: 'Setujui PO' }).tap();
    await screen
        .getByRole('dialog', { name: 'Setujui purchase order?' })
        .getByRole('button', { name: 'Setujui PO' })
        .tap();
    await expect(screen.getByText('PO disetujui.')).toBeVisible();

    await loginAs(app, screen, browser, 'admin');
    await app.open('/purchasing');
    await openActionMenu(browser, screen, 'Aksi PO/202702/0001');
    await screen.getByRole('menuitem', { name: /^Terima Semua Sisa/ }).tap();

    const dialog = screen.getByRole('dialog', { name: 'Terima seluruh sisa PO?' });
    await selectSearchable(dialog, /^Gudang tujuan/, 'Gudang Kain');
    await pickDate(screen, 'Tanggal penerimaan', '01/02/2027');
    await dialog.getByLabel(/^No. surat jalan vendor/).fill('SJ-VENDOR-E2E');
    await dialog.getByRole('button', { name: 'Terima Semua' }).tap();
    await expect(screen.getByText('Penerimaan barang berhasil dicatat.')).toBeVisible();
    await browser.reload();
    await expect(screen.getByText('Selesai').first()).toBeVisible();
});

test('direksi rejects a pending PO with reason', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createPo(app, screen, { date: '01/03/2027', qty: 100, price: 100000 });
    await browser.reload();

    await loginAs(app, screen, browser, 'direksi');
    await app.open('/purchasing');
    await openActionMenu(browser, screen, 'Aksi PO/202703/0001');
    await screen.getByRole('menuitem', { name: 'Tolak PO' }).tap();
    const dialog = screen.getByRole('dialog', { name: 'Tolak purchase order?' });
    await dialog.getByLabel(/^Alasan penolakan/).fill('Harga belum sesuai kesepakatan');
    await dialog.getByRole('button', { name: 'Tolak PO' }).tap();
    await expect(screen.getByText('PO ditolak.')).toBeVisible();
    await browser.reload();
    await expect(screen.getByText('Ditolak').first()).toBeVisible();
});
