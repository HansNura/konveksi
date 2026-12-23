import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

const MENU_MATRIX = [
    {
        role: 'admin',
        visible: ['Dashboard', 'SDM', 'Inventori', 'Pengadaan', 'Pengiriman', 'Sistem'],
        hidden: [],
    },
    {
        role: 'direksi',
        visible: ['Dashboard', 'SDM', 'Inventori', 'Pengadaan', 'Sistem'],
        hidden: ['Pengiriman'],
    },
    {
        role: 'admin_gudang',
        visible: ['Dashboard', 'SDM', 'Inventori', 'Pengadaan', 'Pengiriman'],
        hidden: ['Sistem'],
    },
    {
        role: 'admin_absensi',
        visible: ['Dashboard', 'SDM'],
        hidden: ['Inventori', 'Pengadaan', 'Pengiriman', 'Sistem'],
    },
    {
        role: 'gudang',
        visible: ['Dashboard', 'Inventori', 'Pengadaan', 'Pengiriman'],
        hidden: ['SDM', 'Sistem'],
    },
    {
        role: 'mandor',
        visible: ['Dashboard', 'SDM'],
        hidden: ['Inventori', 'Pengadaan', 'Pengiriman', 'Sistem'],
    },
] as const;

for (const row of MENU_MATRIX) {
    test(
        `menu visibility for ${row.role}`,
        { session: row.role },
        async ({ app, screen }) => {
            await app.open('/dashboard');

            for (const menu of row.visible) {
                await expect(
                    screen.getByRole('button', { name: menu }),
                ).toBeVisible();
            }

            for (const menu of row.hidden) {
                await expect(
                    screen.getByRole('button', { name: menu }),
                ).toBeHidden();
            }
        },
    );
}

test(
    'mandor is blocked from admin-only users page',
    { session: 'mandor' },
    async ({ app, screen, browser }) => {
        await app.open('/dashboard');
        await browser.goto('/users');

        await expect(browser).toHaveURL('/users');
        await expect(
            screen.getByRole('heading', { name: 'Pengguna' }),
        ).toBeHidden();
        await expect(screen.getByText(/403|Forbidden|AccessDenied/i).first()).toBeVisible();
    },
);

test(
    'dashboard is usable on a phone viewport',
    { session: 'admin' },
    async ({ app, screen, browser }) => {
        await browser.setViewport({ width: 390, height: 844 });
        await app.open('/dashboard');

        await expect(
            screen.getByRole('heading', { name: 'Ringkasan Operasional' }),
        ).toBeVisible();

        const overflow = await browser.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(1);
    },
);
