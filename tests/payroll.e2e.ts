import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';
import { openActionMenu,
    confirmPassword,
    loginAs,
    pickDateRange,
 } from './support/ui';

async function openOnlyPayroll(app, screen, browser) {
    await app.open('/payroll');
    await openActionMenu(browser, screen, /^Aksi payroll /);
    await screen.getByRole('menuitem', { name: /^Detail payroll/ }).tap();
}

test('admin and direksi run the full payroll lifecycle', { session: 'admin' }, async ({ app, screen, browser }) => {
    await app.open('/payroll');
    await expect(screen.getByRole('heading', { name: 'Payroll' })).toBeVisible();

    await screen.getByRole('button', { name: 'Hitung Draf' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Hitung Draf Payroll' });
    await pickDateRange(
        screen,
        'Rentang periode penggajian',
        '01/12/2026',
        '20/12/2026',
    );
    await dialog.getByRole('button', { name: 'Hitung Draf' }).tap();
    await expect(screen.getByText('Draf payroll berhasil dihitung.')).toBeVisible();
    await expect(screen.getByRole('button', { name: 'Ajukan ke Direksi' })).toBeVisible();

    await openActionMenu(browser, screen, 'Aksi gaji Budi Santoso');
    await screen.getByRole('menuitem', { name: /^Sesuaikan/ }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Penyesuaian Gaji' });
    await dialog.getByLabel(/^Nominal penyesuaian/).fill('50000');
    await dialog.getByLabel(/^Alasan penyesuaian/).fill('Bonus audit E2E');
    await dialog.getByRole('button', { name: 'Simpan Penyesuaian' }).tap();
    await expect(screen.getByText('Penyesuaian gaji disimpan.')).toBeVisible();

    await screen.getByRole('button', { name: 'Ajukan ke Direksi' }).tap();
    await screen
        .getByRole('dialog', { name: 'Ajukan payroll ke Direksi?' })
        .getByRole('button', { name: 'Ajukan ke Direksi' })
        .tap();
    await expect(screen.getByText('Draf diajukan ke Direksi.')).toBeVisible();

    await loginAs(app, screen, browser, 'direksi');
    await openOnlyPayroll(app, screen, browser);
    await screen.getByRole('button', { name: 'Tolak' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Tolak Payroll' });
    await dialog.getByLabel(/^Alasan penolakan/).fill('Nominal bonus perlu dicek');
    await dialog.getByRole('button', { name: 'Kirim Penolakan' }).tap();

    await confirmPassword(screen, credentials.user('direksi').password);
    await expect(screen.getByRole('button', { name: 'Tolak' })).toBeVisible();
    await screen.getByRole('button', { name: 'Tolak' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Tolak Payroll' });
    await dialog.getByLabel(/^Alasan penolakan/).fill('Nominal bonus perlu dicek');
    await dialog.getByRole('button', { name: 'Kirim Penolakan' }).tap();
    await expect(screen.getByText('Draf dikembalikan ke Admin.')).toBeVisible();

    await loginAs(app, screen, browser, 'admin');
    await openOnlyPayroll(app, screen, browser);
    await screen.getByRole('button', { name: 'Ajukan ke Direksi' }).tap();
    await screen
        .getByRole('dialog', { name: 'Ajukan payroll ke Direksi?' })
        .getByRole('button', { name: 'Ajukan ke Direksi' })
        .tap();
    await expect(screen.getByText('Draf diajukan ke Direksi.')).toBeVisible();

    await loginAs(app, screen, browser, 'direksi');
    await openOnlyPayroll(app, screen, browser);
    await screen.getByRole('button', { name: 'Setujui & Kunci' }).tap();
    await screen
        .getByRole('dialog', { name: 'Setujui & kunci payroll?' })
        .getByRole('button', { name: 'Setujui & Kunci' })
        .tap();

    await confirmPassword(screen, credentials.user('direksi').password);
    await expect(screen.getByRole('button', { name: 'Setujui & Kunci' })).toBeVisible();
    await screen.getByRole('button', { name: 'Setujui & Kunci' }).tap();
    await screen
        .getByRole('dialog', { name: 'Setujui & kunci payroll?' })
        .getByRole('button', { name: 'Setujui & Kunci' })
        .tap();
    await expect(screen.getByText('Payroll disetujui dan dikunci.')).toBeVisible();
    await browser.reload();

    await screen
        .getByLabel(/Bukti bayar|Ganti bukti/)
        .setInputFiles('tests/fixtures/payment-proof.png');
    await screen.getByRole('button', { name: 'Tandai Dibayar' }).tap();
    await screen
        .getByRole('dialog', { name: 'Tandai payroll dibayar?' })
        .getByRole('button', { name: 'Tandai Dibayar' })
        .tap();
    await expect(screen.getByText('Payroll ditandai sudah dibayar.')).toBeVisible();
});
