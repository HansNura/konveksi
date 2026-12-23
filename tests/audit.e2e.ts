import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { uniqueName } from './support/ui';

test('admin filters, inspects and exports audit trail', { session: 'admin' }, async ({ app, screen, browser }) => {
    const siteName = uniqueName('WildShell Audit');

    await app.open('/settings');
    await screen.getByLabel(/Nama situs \/ aplikasi/).fill(siteName);
    await screen.getByRole('button', { name: 'Simpan' }).tap();
    await expect(browser).toHaveURL('/settings');

    await app.open('/audit');
    await expect(screen.getByRole('heading', { name: 'Jejak Audit' })).toBeVisible();
    await expect(screen.getByText('SETTINGS').first()).toBeVisible();
    await expect(screen.getByText('PUT').first()).toBeVisible();

    await screen
        .getByLabel('Cari record, IP, atau user')
        .fill('127.0.0.1');
    await screen.getByRole('button', { name: 'Terapkan' }).tap();
    await expect(screen.getByText('SETTINGS').first()).toBeVisible();

    await screen.getByText('Lihat').first().tap();
    await expect(screen.getByText(/"site_name"/).first()).toBeVisible();

    await expect(
        screen.getByRole('link', { name: 'Ekspor jejak audit ke CSV' }),
    ).toBeVisible();
    await expect(
        screen.getByRole('link', { name: 'Ekspor jejak audit ke XLSX' }),
    ).toBeVisible();
});
