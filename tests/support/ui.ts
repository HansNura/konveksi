import { credentials, expect } from 'e2e';

export async function selectSearchable(scope, label, optionText) {
    const input = scope.getByLabel(label);
    await input.fill(optionText);
    await input.press('Enter');
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function pickDate(screen, label, date) {
    await screen
        .getByRole('button', { name: new RegExp(`^${escapeRegExp(label)}:`) })
        .tap();
    const dialog = screen.getByRole('dialog', { name: label });
    await dialog.getByLabel('Tanggal DD/MM/YYYY').fill(date);
    await dialog.getByRole('button', { name: 'Terapkan' }).tap();
}

export async function pickDateRange(screen, label, start, end) {
    await screen
        .getByRole('button', { name: new RegExp(`^${escapeRegExp(label)}:`) })
        .tap();
    const dialog = screen.getByRole('dialog', { name: label });
    await dialog.getByLabel('Tanggal mulai').fill(start);
    await dialog.getByLabel('Tanggal akhir').fill(end);
    await dialog.getByRole('button', { name: 'Terapkan' }).tap();
}

export async function confirmPassword(screen, password) {
    await expect(
        screen.getByRole('heading', { name: 'Konfirmasi kata sandi' }),
    ).toBeVisible();
    await screen.getByLabel(/^Kata sandi/).fill(password);
    await screen.getByRole('button', { name: 'Konfirmasi' }).tap();
}

export async function openActionMenu(browser, screen, name) {
    const button = screen.getByRole('button', { name }).first();
    await button.focus();
    await button.press('Enter');
    await expect(screen.getByRole('menu').first()).toBeVisible();
}

export function uniqueName(prefix) {
    return `${prefix} ${Date.now().toString(36)}`;
}

export async function loginAs(app, screen, browser, role) {
    await browser.clearCookies();
    const user = credentials.user(role);

    await app.open('/login');
    await expect(
        screen.getByRole('heading', { name: 'Masuk ke akun' }),
    ).toBeVisible();
    await screen.getByLabel(/Nama pengguna/).fill(user.username);
    await screen.getByLabel(/Kata sandi/).fill(user.password);
    await screen.getByRole('button', { name: 'Masuk' }).tap();
    await expect(browser).toHaveURL('/dashboard');
}
