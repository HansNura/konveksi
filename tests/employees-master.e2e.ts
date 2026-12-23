import { test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { openActionMenu, pickDate, selectSearchable, uniqueName  } from './support/ui';

test('admin manages employees', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36);
    const nip = `E2E-${stamp}`;
    const pin = `9${Date.now().toString().slice(-8)}`;
    const name = uniqueName('Aaa Pegawai E2E');
    const nameEdit = uniqueName('Aaa Pegawai Revisi');

    await app.open('/employees');
    await expect(screen.getByRole('heading', { name: 'Pegawai' })).toBeVisible();

    await screen.getByRole('button', { name: 'Tambah Pegawai' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Tambah Pegawai' });
    await dialog.getByLabel(/^NIP/).fill(nip);
    await dialog.getByLabel(/^Nama Lengkap/).fill(name);
    await dialog.getByLabel(/^PIN Fingerprint/).fill(pin);
    await dialog.getByLabel(/^Nomor Telepon/).fill('081200002222');
    await selectSearchable(dialog, /^Jabatan/, 'Staf Lane');
    await selectSearchable(dialog, /^Jenjang \/ Grade/, 'Grade C');
    await selectSearchable(dialog, /^Jadwal Kerja/, 'Reguler Pabrik');
    await dialog.getByLabel(/^Status Kerja/).selectOption({ value: 'UJICOBA' });
    await dialog.getByLabel(/^Skema Bayar/).selectOption({ value: 'BULANAN' });
    await dialog.getByLabel(/^Gaji Pokok Individu/).fill('1500000');
    await pickDate(screen, 'Tanggal Masuk', '01/12/2026');
    await dialog.getByRole('button', { name: 'Simpan Pegawai' }).tap();
    await expect(screen.getByText('Pegawai berhasil ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pegawai ${name}`);
    await screen.getByRole('menuitem', { name: 'Ubah' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Ubah Data Pegawai' });
    await dialog.getByLabel(/^Nama Lengkap/).fill(nameEdit);
    await dialog.getByRole('button', { name: 'Simpan Perubahan' }).tap();
    await expect(screen.getByText('Data pegawai diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pegawai ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Nonaktifkan' }).tap();
    await screen
        .getByRole('dialog', { name: 'Nonaktifkan pegawai?' })
        .getByRole('button', { name: 'Nonaktifkan' })
        .tap();
    await expect(screen.getByText('Pegawai dinonaktifkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi pegawai ${nameEdit}`);
    await screen.getByRole('menuitem', { name: 'Aktifkan' }).tap();
    await expect(screen.getByText('Pegawai diaktifkan kembali.')).toBeVisible();
});

test('admin manages HR master data', { session: 'admin' }, async ({ app, screen, browser }) => {
    const stamp = Date.now().toString(36).toUpperCase();
    const divisionCode = `E${stamp}`.slice(0, 10);
    const divisionName = uniqueName('Aaa Divisi E2E');
    const divisionNameEdit = uniqueName('Aaa Divisi Revisi');
    const roleName = uniqueName('Aaa Jabatan E2E');
    const roleNameEdit = uniqueName('Aaa Jabatan Revisi');
    const scheduleName = uniqueName('Aaa Jadwal E2E');
    const scheduleNameEdit = uniqueName('Aaa Jadwal Revisi');
    const calendarName = uniqueName('Aaa Libur E2E');
    const calendarNameEdit = uniqueName('Aaa Libur Revisi');

    await app.open('/employees/divisions');
    await expect(screen.getByRole('heading', { name: 'Divisi' })).toBeVisible();
    await screen.getByRole('button', { name: 'Tambah Divisi' }).tap();
    let dialog = screen.getByRole('dialog', { name: 'Form Tambah Divisi' });
    await dialog.getByLabel(/^Kode divisi/).fill(divisionCode);
    await dialog.getByLabel(/^Nama divisi/).fill(divisionName);
    await dialog.getByRole('button', { name: 'Tambah Divisi' }).tap();
    await expect(screen.getByText('Divisi ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi divisi ${divisionName}`);
    await screen.getByRole('menuitem', { name: 'Ubah' }).tap();
    dialog = screen.getByRole('dialog', {
        name: `Form Ubah Divisi ${divisionCode}`,
    });
    await dialog.getByLabel(/^Nama divisi/).fill(divisionNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Divisi' }).tap();
    await expect(screen.getByText('Divisi diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi divisi ${divisionNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus divisi?' })
        .getByRole('button', { name: 'Hapus Data' })
        .tap();
    await expect(screen.getByText('Divisi dihapus.')).toBeVisible();

    await app.open('/employees/job-roles');
    await expect(screen.getByRole('heading', { name: 'Jabatan' })).toBeVisible();
    await screen.getByRole('button', { name: 'Tambah Jabatan' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Tambah Jabatan' });
    await dialog.getByLabel(/^Nama jabatan/).fill(roleName);
    await selectSearchable(dialog, /^Divisi/, 'Lane');
    await dialog.getByLabel(/^Tingkat jabatan/).selectOption({ value: 'STAFF' });
    await dialog.getByRole('button', { name: 'Tambah Jabatan' }).tap();
    await expect(screen.getByText('Jabatan ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jabatan ${roleName}`);
    await screen.getByRole('menuitem', { name: 'Ubah' }).tap();
    dialog = screen.getByRole('dialog', {
        name: `Form Ubah Jabatan ${roleName}`,
    });
    await dialog.getByLabel(/^Nama jabatan/).fill(roleNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Jabatan' }).tap();
    await expect(screen.getByText('Jabatan diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jabatan ${roleNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus jabatan?' })
        .getByRole('button', { name: 'Hapus Jabatan' })
        .tap();
    await expect(screen.getByText('Jabatan dihapus.')).toBeVisible();

    await app.open('/employees/work-schedules');
    await expect(
        screen.getByRole('heading', { name: 'Jadwal Kerja' }),
    ).toBeVisible();
    await screen.getByRole('button', { name: 'Tambah Jadwal' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Tambah Jadwal Kerja' });
    await dialog.getByLabel(/^Nama jadwal/).fill(scheduleName);
    await dialog.getByLabel(/^Hari aktif/).fill('1,2,3,4,5');
    await dialog.getByRole('button', { name: 'Tambah Jadwal' }).tap();
    await expect(screen.getByText('Jadwal kerja ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jadwal ${scheduleName}`);
    await screen.getByRole('menuitem', { name: 'Ubah' }).tap();
    dialog = screen.getByRole('dialog', {
        name: `Form Ubah Jadwal ${scheduleName}`,
    });
    await dialog.getByLabel(/^Nama jadwal/).fill(scheduleNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Jadwal' }).tap();
    await expect(screen.getByText('Jadwal kerja diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi jadwal ${scheduleNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus jadwal kerja ini?' })
        .getByRole('button', { name: 'Hapus Jadwal' })
        .tap();
    await expect(screen.getByText('Jadwal kerja dihapus.')).toBeVisible();

    await app.open('/employees/work-calendars');
    await expect(
        screen.getByRole('heading', { name: 'Kalender Libur' }),
    ).toBeVisible();
    await screen.getByRole('button', { name: 'Tambah Kalender' }).tap();
    dialog = screen.getByRole('dialog', { name: 'Form Tambah Kalender Libur' });
    await pickDate(screen, 'Tanggal kalender', '02/01/2030');
    await dialog.getByLabel(/^Jenis hari/).selectOption({ value: 'LIBUR' });
    await dialog.getByLabel(/^Nama hari/).fill(calendarName);
    await dialog.getByRole('button', { name: 'Tambah Kalender' }).tap();
    await expect(screen.getByText('Kalender ditambahkan.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi kalender ${calendarName}`);
    await screen.getByRole('menuitem', { name: 'Ubah' }).tap();
    dialog = screen.getByRole('dialog', {
        name: `Form Ubah Kalender ${calendarName}`,
    });
    await dialog.getByLabel(/^Nama hari/).fill(calendarNameEdit);
    await dialog.getByRole('button', { name: 'Simpan Kalender' }).tap();
    await expect(screen.getByText('Kalender diperbarui.')).toBeVisible();
    await browser.reload();

    await openActionMenu(browser, screen, `Aksi kalender ${calendarNameEdit}`);
    await screen.getByRole('menuitem', { name: 'Hapus' }).tap();
    await screen
        .getByRole('dialog', { name: 'Hapus kalender ini?' })
        .getByRole('button', { name: 'Hapus Kalender' })
        .tap();
    await expect(screen.getByText('Kalender dihapus.')).toBeVisible();
});
