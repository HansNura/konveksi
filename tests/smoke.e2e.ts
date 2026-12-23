import { test } from '@e2e-dev/web';
import { expect } from 'e2e';

const PAGES = [
    '/dashboard',
    '/employees',
    '/salary-levels/levels',
    '/piece-rates',
    '/payroll',
    '/cash-advances',
    '/users',
    '/attendance',
    '/inventory',
    '/inventory/master/barang',
    '/inventory/master/kategori',
    '/inventory/master/gudang',
    '/opname',
    '/partners',
    '/purchasing',
    '/delivery',
    '/settings',
];

test(
    'admin can open main application pages',
    { session: 'admin' },
    async ({ app, screen, browser }) => {
        await app.open('/dashboard');

        for (const path of PAGES) {
            await browser.goto(path);
            await expect(browser).toHaveURL(path);
            await expect(
                screen.getByRole('heading', { level: 1 }).first(),
            ).toBeVisible();
        }
    },
);
