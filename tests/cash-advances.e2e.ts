import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, pickDate  } from './support/ui';

async function pickEmployee(dialog, screen, name) {
    await dialog
        .getByRole('button')
        .filter({ hasText: /Pilih pegawai/i })
        .first()
        .tap();
    const picker = screen.getByRole('dialog', { name: 'Pilih Data Pegawai' });
    await picker.getByLabel('Cari pegawai').fill(name);
    await picker
        .getByRole('button')
        .filter({ hasText: name })
        .first()
        .tap();
    await picker.getByRole('button', { name: 'Pilih Pegawai' }).tap();
}

async function createAdvance(app, screen, browser, { employee, principal, method, installment, date }) {
    await app.open('/cash-advances');
    await expect(screen.getByRole('heading', { name: 'Kasbon' })).toBeVisible();
    await screen.getByRole('button', { name: 'Tambah Kasbon' }).tap();
    const dialog = screen.getByRole('dialog', { name: 'Form Kasbon Pegawai' });
    await pickEmployee(dialog, screen, employee);
    await dialog.getByLabel(/^Pokok pinjaman \(Rp\)/).fill(String(principal));
    await dialog.getByLabel(/^Metode pelunasan/).selectOption({ value: method });
    if (installment !== null) {
        await dialog
            .getByLabel(/^Cicilan per periode \(Rp\)/)
            .fill(String(installment));
    }
    await pickDate(screen, 'Tanggal mulai kasbon', date);
    await dialog.getByLabel(/^Catatan/).fill('Kasbon audit E2E');
    await dialog.getByRole('button', { name: 'Simpan Kasbon' }).tap();
    await expect(screen.getByText('Kasbon dicatat.')).toBeVisible();
    await browser.reload();
}

test('admin records cash advance payment, correction and settlement', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createAdvance(app, screen, browser, {
        employee: 'Budi Santoso',
        principal: 300000,
        method: 'CICIL',
        installment: 100000,
        date: '01/01/2027',
    });

    await openActionMenu(browser, screen, 'Aksi kasbon Budi Santoso');
    await screen.getByRole('menuitem', { name: 'Pembayaran' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Catat Pembayaran Kasbon' });
    await dialog.getByLabel(/^Nominal pembayaran \(Rp\)/).fill('100000');
    await dialog.getByLabel(/^Metode pembayaran/).selectOption({ value: 'CASH' });
    await pickDate(screen, 'Tanggal bayar', '02/01/2027');
    await dialog.getByRole('button', { name: 'Simpan Pembayaran' }).tap();
    await expect(screen.getByText('Pembayaran kasbon dicatat.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi kasbon Budi Santoso');
    await screen.getByRole('menuitem', { name: 'Koreksi' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Koreksi Kasbon' });
    await dialog.getByLabel(/^Jenis koreksi/).selectOption({ value: 'ADD' });
    await dialog.getByLabel(/^Nominal koreksi \(Rp\)/).fill('50000');
    await pickDate(screen, 'Tanggal koreksi', '03/01/2027');
    await dialog.getByLabel(/^Catatan koreksi/).fill('Tambah kekurangan pencairan');
    await dialog.getByRole('button', { name: 'Simpan Koreksi' }).tap();
    await expect(screen.getByText('Koreksi kasbon dicatat.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, 'Aksi kasbon Budi Santoso');
    await screen.getByRole('menuitem', { name: 'Pembayaran' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Catat Pembayaran Kasbon' });
    await dialog.getByRole('button', { name: 'Bayar Lunas' }).tap();
    await dialog.getByLabel(/^Metode pembayaran/).selectOption({ value: 'TRANSFER' });
    await pickDate(screen, 'Tanggal bayar', '04/01/2027');
    await dialog.getByRole('button', { name: 'Simpan Pembayaran' }).tap();
    await expect(screen.getByText('Pembayaran kasbon dicatat.')).toBeVisible();
    await browser.reload();
    await expect(screen.getByText('Lunas').first()).toBeVisible();
});

test('admin cancels an active cash advance', { session: 'admin' }, async ({ app, screen, browser }) => {
    await createAdvance(app, screen, browser, {
        employee: 'Siti Aminah',
        principal: 200000,
        method: 'LUNAS',
        installment: null,
        date: '01/01/2027',
    });

    await openActionMenu(browser, screen, 'Aksi kasbon Siti Aminah');
    await screen.getByRole('menuitem', { name: 'Batalkan' }).tap();
    const dialog = screen.getByRole('dialog', { name: 'Batalkan kasbon ini?' });
    await dialog.getByLabel(/^Alasan pembatalan/).fill('Salah input pegawai');
    await dialog.getByRole('button', { name: 'Batalkan Kasbon' }).tap();
    await expect(screen.getByText('Kasbon dibatalkan.')).toBeVisible();
});
