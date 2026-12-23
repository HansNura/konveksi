import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';
import { openActionMenu, confirmPassword, loginAs, pickDate, selectSearchable  } from './support/ui';

test('gudang submits opname and direksi approves and rejects', { session: 'gudang' }, async ({ app, screen, browser }) => {
    await app.open('/opname');
    await expect(screen.getByRole('heading', { name: 'Stock Opname' })).toBeVisible();

    await screen.getByRole('button', { name: 'Buat Opname' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Hitung Fisik Opname' });
    await selectSearchable(dialog, /^Gudang/, 'Gudang Kain');
    await pickDate(screen, 'Tanggal Opname', '01/01/2027');
    await dialog.getByLabel('Stok fisik KAIN-001').fill('449');
    await dialog
        .getByLabel('Alasan penyesuaian KAIN-001')
        .selectOption({ value: 'SUSUT' });
    await dialog.getByRole('button', { name: 'Ajukan Opname' }).tap();
    await expect(screen.getByText('Sesi opname diajukan ke Direksi.')).toBeVisible();
    await browser.reload();

    await screen.getByRole('button', { name: 'Buat Opname' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Hitung Fisik Opname' });
    await selectSearchable(dialog, /^Gudang/, 'Gudang Kain');
    await pickDate(screen, 'Tanggal Opname', '01/02/2027');
    await dialog.getByLabel('Stok fisik KAIN-001').fill('450');
    await dialog
        .getByLabel('Alasan penyesuaian KAIN-001')
        .selectOption({ value: 'KOREKSI' });
    await dialog.getByRole('button', { name: 'Ajukan Opname' }).tap();
    await expect(screen.getByText('Sesi opname diajukan ke Direksi.')).toBeVisible();

    await loginAs(app, screen, browser, 'direksi');
    await app.open('/opname');

    await openActionMenu(browser, screen, 'Aksi opname OPN/202701/0001');
    await screen.getByRole('menuitem', { name: 'Setujui opname' }).tap();
    await screen
        .getByRole('dialog', { name: 'Setujui opname?' })
        .getByRole('button', { name: 'Setujui & Sesuaikan Stok' })
        .tap();

    await confirmPassword(screen, credentials.user('direksi').password);
    await expect(browser).toHaveURL('/opname');

    await openActionMenu(browser, screen, 'Aksi opname OPN/202701/0001');
    await screen.getByRole('menuitem', { name: 'Setujui opname' }).tap();
    await screen
        .getByRole('dialog', { name: 'Setujui opname?' })
        .getByRole('button', { name: 'Setujui & Sesuaikan Stok' })
        .tap();
    await expect(
        screen.getByText('Opname disetujui dan stok disesuaikan.'),
    ).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi opname OPN/202702/0001');
    await screen.getByRole('menuitem', { name: 'Tolak opname' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Tolak opname?' });
    await dialog.getByLabel(/^Alasan penolakan/).fill('Perlu hitung ulang');
    await dialog.getByRole('button', { name: 'Tolak opname' }).tap();
    await expect(
        screen.getByText('Opname ditolak dan dikembalikan ke gudang.'),
    ).toBeVisible();
});
