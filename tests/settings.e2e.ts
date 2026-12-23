import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

test(
    'admin can save brand settings',
    { session: 'admin' },
    async ({ app, screen, browser }) => {
        await app.open('/settings');

        await expect(
            screen.getByRole('heading', { name: 'Pengaturan Brand' }),
        ).toBeVisible();

        await screen.getByLabel(/Nama situs \/ aplikasi/).fill('WildShell E2E');
        await screen.getByRole('button', { name: 'Simpan' }).tap();

        await expect(browser).toHaveURL('/settings');

        await browser.reload();

        await expect(screen.getByLabel(/Nama situs \/ aplikasi/)).toHaveValue(
            'WildShell E2E',
        );
    },
);

test(
    'admin can upload logo and favicon',
    { session: 'admin' },
    async ({ app, screen, browser }) => {
        await app.open('/settings');

        await expect(
            screen.getByRole('heading', { name: 'Pengaturan Brand' }),
        ).toBeVisible();

        await screen
            .getByLabel(/^Logo/)
            .setInputFiles('tests/fixtures/logo.png');
        await screen
            .getByLabel(/^Favicon/)
            .setInputFiles('tests/fixtures/favicon.png');

        await expect(screen.getByText('logo.png').first()).toBeVisible();
        await expect(screen.getByText('favicon.png').first()).toBeVisible();

        await screen.getByRole('button', { name: 'Simpan' }).tap();
        await expect(browser).toHaveURL('/settings');

        await browser.reload();
        await expect(screen.getByRole('img', { name: 'Pratinjau logo' })).toBeVisible();
        await expect(screen.getByRole('img', { name: 'Pratinjau favicon' }).first()).toBeVisible();
    },
);
