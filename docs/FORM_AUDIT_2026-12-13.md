# Audit Form & Modal — 2026-12-13

Lingkup: seluruh halaman `resources/js/Pages/**`, route write di `routes/web.php`,
controller terkait, dan standar `.commandcode/skills/form-standard/SKILL.md`.
Status: **analisis saja**, belum ada perubahan kode.

## 1. Ringkasan

- Hampir semua modul sudah punya form create, tetapi banyak form lama belum
  mengikuti standar `form-standard`.
- Gap paling berbahaya bukan sekadar tampilan: ada endpoint write tanpa UI,
  field bisnis yang tidak bisa diisi, dan aksi destruktif tanpa konfirmasi.
- Empat endpoint write tidak punya jalur UI sama sekali:
  `cash-advances.update`, `attendance.destroy`,
  `attendance.import.profiles.update`, `attendance.import.profiles.destroy`.
- Form baru yang paling mendesak: penyesuaian payroll, edit kasbon, detail +
  approval PO, edit SPK, edit profil mesin presensi, dan konfirmasi retur SJ.
- Standardisasi picker belum merata: banyak `<input type="date">` dan
  `<select>` panjang masih dipakai di Inventori, Pengadaan, Opname, Delivery,
  Produksi, Payroll, SalaryLevels, dan CashAdvances.

## 2. P0 — integritas data dan alur bisnis

| # | Halaman / file | Masalah | Perbaikan |
|---|---|---|---|
| 1 | `Employees/Index.tsx` + `EmployeeController` | `destroy()` menonaktifkan lalu **hard delete**; model tanpa `SoftDeletes`; relasi FK bisa 500 / data hilang permanen | Jangan delete; set `is_active=false` + `termination_date`; tambah aksi Aktifkan |
| 2 | `Employees/Index.tsx` | Saat edit, `work_schedule_id` diisi jadwal pertama dan `phone` diisi `''` → jadwal tertimpa, telepon terhapus | Kirim `work_schedule_id` + `phone` per baris dan petakan apa adanya |
| 3 | `AttendanceController::store` | `overtime_hours` manual tidak pernah menyetel `overtime_status`; payroll hanya menjumlah `APPROVED` → lembur tidak dibayar | Set `PROPOSED`/`APPROVED` sesuai aktor saat lembur > 0 |
| 4 | `Payroll/Show.tsx` + route payroll | Tidak ada form penyesuaian item; kolom `adjustment_amount`/`adjustment_note` tidak pernah diisi | Form penyesuaian per pegawai + route `payroll.items.adjust`, hanya status DRAFT |
| 5 | `Employees/Master.tsx` | `CUTI_BERSAMA` tidak bisa dipilih, padahal dipakai kalkulator payroll | Tambah opsi + validasi `CUTI_BERSAMA` |
| 6 | `Employees/Master.tsx` | Edit jabatan mengisi `description=''` → deskripsi terhapus | Tambah textarea dan prefill dari baris |
| 7 | `CashAdvances/Index.tsx` | `cash-advances.update` tidak punya UI; cicilan kasbon tidak bisa dikoreksi | Form edit kasbon: cicilan, catatan, plafon read-only, `DatePicker` |
| 8 | `Attendance/Index.tsx` | `attendance.destroy` tidak punya UI; baris presensi salah tidak bisa dihapus | Aksi Hapus + ConfirmDialog; sembunyikan saat `is_locked` |
| 9 | `Inventory/Index.tsx` + controller | `initial_qty` di-cast `(int)` → saldo awal 0.5 m menjadi 0 | Kirim numerik dan cast `(float)` |
| 10 | `Inventory/Master.tsx` | `is_active` Barang/Gudang divalidasi tetapi tidak ada kontrol; SKU/gudang mati tidak bisa dipensiunkan | Toggle Aktif/Nonaktif; tampilkan status di tabel |
| 11 | `Inventory/Transfers.tsx` | Controller mendukung multi-baris, UI hanya 1 baris; gudang asal = tujuan bisa dipilih | Form multi-baris + validasi client + reset lot |
| 12 | `Purchasing/Index.tsx` | Approval PO hanya menampilkan nomor/vendor/total; Direksi menyetujui tanpa detail item/ETA/catatan | Modal Detail PO + approval bercatatan |
| 13 | `Purchasing/Receipts.tsx` | `receipt_date` hardcoded `today()`, `override_reason` hardcoded | DatePicker + alasan override wajib dari input |
| 14 | `Opname/Index.tsx` | Item tidak difilter per gudang; alasan selisih tidak divalidasi per baris; error server tidak tampil | Filter item per gudang, validasi baris, render `errors`, `useForm`/processing |
| 15 | `Delivery/Index.tsx` | Retur langsung `router.post`, membalik stok tanpa konfirmasi/alasan; `driver_name` tidak punya input | ConfirmDialog + alasan retur; input pengemudi |
| 16 | `Production/Index.tsx` | `standard_consumption_meter` tidak ada di form; SPK tidak punya form edit | Tambah field + form edit SPK DRAFT |
| 17 | `Production/Show.tsx` | Error close/cancel/release tidak tampil; tombol Rilis tanpa konfirmasi | Tampilkan error aksi + ConfirmDialog |
| 18 | `Users/Index.tsx` | Default role form Tambah = `SUPER_ADMIN`; reset sandi tanpa `useForm`/error | Default `ADMIN`; reset sandi pakai form + error |
| 19 | `Profile/Partials/DeleteUserForm.tsx` | Hapus akun hard delete, berisiko FK restrict | Nonaktifkan akun atau blokir bila punya transaksi |

## 3. Form baru yang perlu ditambahkan

| Form baru | Halaman | Isi minimal | Prioritas |
|---|---|---|---|
| Penyesuaian payroll per pegawai | `Payroll/Show.tsx` | nominal, tipe tambah/kurang, alasan; hanya DRAFT | P0 |
| Edit kasbon | `CashAdvances/Index.tsx` | pegawai read-only, cicilan, catatan, sisa plafon | P0 |
| Detail + approval PO | `Purchasing/Index.tsx` | vendor, gudang, tanggal, ETA, catatan, item, total, setujui/tolak | P0 |
| Hapus baris presensi | `Attendance/Index.tsx` | ringkasan baris + alasan + ConfirmDialog | P0 |
| Konfirmasi retur SJ | `Delivery/Index.tsx` | ringkasan item, alasan retur, konfirmasi stok kembali | P0 |
| Edit SPK | `Production/Index.tsx` | model, penjahit, customer, tanggal, item, konsumsi standar | P0 |
| Edit identitas jenjang | `SalaryLevels/Index.tsx` | code, name, level_type, sort_order, aktif | P1 |
| Edit Profil Mesin Presensi | `Attendance/Import.tsx` | name, pin, datetime, status column, format tanggal | P1 |
| Hapus Profil Mesin Presensi | `Attendance/Import.tsx` | ConfirmDialog | P1 |
| Ubah master item/gudang/kategori/satuan | `Inventory/Master.tsx` | toggle aktif, deskripsi, satuan beli, varians panjang | P1 |
| Edit Surat Jalan | `Delivery/Index.tsx` | alamat, ekspedisi, pengemudi, catatan, item | P1 |
| Detail Goods Receipt | `Purchasing/Receipts.tsx` | qty diterima/defect, lot, harga aktual, dokumen vendor | P1 |
| Void ledger dengan ringkasan | `Inventory/Movements.tsx` | ringkasan transaksi + alasan + nomor referensi | P1 |
| Batalkan sesi opname | `Opname/Index.tsx` | konfirmasi + status CANCELLED sebelum approve | P1 |
| Nonaktifkan vendor/customer | `Partners/Index.tsx` | toggle `is_active` + aksi nonaktif | P1 |
| Edit Work Calendar | `Employees/Master.tsx` | route update + tanggal, nama, tipe, catatan | P0 backend |
| Reset/tambah logo default | `Settings/Index.tsx` | hapus logo/favicon, preview file | P2 |
| Arsip/hapus notifikasi | `Notifications/Index.tsx` | ConfirmDialog | P2 |

## 4. Form lama yang perlu disesuaikan

### SDM dan Presensi

- `Employees/Index.tsx`: `size="form"`, section, `DatePicker`, field payroll/kontrak,
  `effective_date`, `notes`; employee picker bila relasi membesar.
- `Employees/Master.tsx`: TimeRangePicker untuk jadwal, DatePicker kalender,
  toggle `is_active`, input `grace_period_minutes`, `late_tier1_minutes`,
  hari aktif sebagai chip.
- `Attendance/Index.tsx`: tambah `correction_reason`; opsi `SAKIT_SURAT` dan
  `SAKIT_TANPA_SURAT`; disable baris `is_locked`.
- `Attendance/Overtime.tsx`: tampilkan konteks pegawai/tanggal; alasan penolakan.
- `Attendance/Import.tsx`: ganti select pegawai panjang dengan employee picker;
  profil mesin bisa edit/hapus; `status_column` nullable atau wajib di UI.

### Payroll dan SDM finansial

- `Payroll/Index.tsx`: `MonthPicker`/`DatePicker`; notice hitung ulang draf.
- `Payroll/Show.tsx`: form penolakan pakai `FormDialog`; `payment_proof` wajib.
- `Payroll/Config.tsx`: dropdown `config_key` yang dikenal; toggle
  `affects_attendance_allowance`; `applies_to` terstruktur; edit/hapus parameter.
- `SalaryLevels/Index.tsx`: DatePicker; edit identitas; panel riwayat nominal.
- `CashAdvances/Index.tsx`: employee picker; DatePicker; tampilkan plafon.
- `PieceRates/Index.tsx`: toggle `is_active`; item picker; DatePicker.
- `Users/Index.tsx`: default `ADMIN`, role `DIREKSI`, multi-role, reset sandi
  dengan `useForm` dan field konfirmasi.

### Inventori dan pengadaan

- `Inventory/Index.tsx`: `size="form"`, section, parent item picker,
  `initial_qty` float, callout saldo awal permanen.
- `Inventory/Master.tsx`: tambah form create barang; toggle aktif; deskripsi;
  satuan beli; varians panjang; render error hapus.
- `Inventory/Transfers.tsx`: multi-baris, DatePicker, gudang asal/tujuan
  tidak sama, reset lot, stok tersedia.
- `Inventory/Movements.tsx`: modal void berisi ringkasan; filter gudang.
- `Purchasing/Index.tsx`: catatan, ETA tampil, total live, threshold approval,
  item picker, satuan beli dari master.
- `Purchasing/Receipts.tsx`: pindah form parsial ke `FormDialog size="form"`;
  DatePicker; alasan override; no surat jalan vendor; catatan; sisa realtime.
- `Opname/Index.tsx`: `useForm` + processing; error; DatePicker; item per gudang.
- `Delivery/Index.tsx`: DatePicker; driver + notes; status `CANCELLED`; stok.
- `Production/Index.tsx`: section, DatePicker, employee picker, default kosong,
  dedupe item+size, konsumsi standar, notes.
- `Production/Show.tsx`: sisa target, sisa kain retur, error aksi, konfirmasi rilis.
- `Partners/Index.tsx`: `is_active`, `address`, termin sebagai select, aksi nonaktif.
- `Audit/Index.tsx`: DatePicker; hilangkan filter ganda client/server.
- `Settings/Index.tsx`: hapus logo/favicon + preview.
- `Profile/Edit.tsx`: standarkan FormDialog, jangan hard delete.

## 5. Endpoint write tanpa UI

| Route | Controller | Dampak |
|---|---|---|
| `cash-advances.update` | `CashAdvanceController@update` | Cicilan kasbon tidak bisa dikoreksi |
| `attendance.destroy` | `AttendanceController@destroy` | Baris presensi salah tidak bisa dihapus |
| `attendance.import.profiles.update` | `AttendanceMachineProfileController@update` | Profil mesin tidak bisa diedit |
| `attendance.import.profiles.destroy` | `AttendanceMachineProfileController@destroy` | Profil usang menumpuk |

## 6. Endpoint write belum ada / perlu dibuat

- `payroll.items.adjust` — penyesuaian item payroll.
- `spk.update` — edit SPK DRAFT.
- `delivery.update` — edit surat jalan saat PREPARED.
- `employees.master.work-calendars.update` — edit kalender kerja.
- `inventory.units`/lot adjustment bila ingin koreksi lot tanpa ledger.
- `partners.vendors.destroy`, `partners.customers.destroy` — nonaktifkan.
- `opname.update`/`destroy` untuk draft/batal sesi.
- `purchasing.update` — edit PO sebelum diterima.
- `goods-receipts.show/pdf`, `delivery.show`, `opname.pdf`, `transfer.pdf`.

## 7. Urutan eksekusi yang disarankan

### Batch 1 — integritas & aksi destruktif

1. Fix hard delete pegawai + edit pegawai yang menghapus jadwal/telepon.
2. Set `overtime_status`; tambah penyesuaian payroll; kasbon edit.
3. Filter opname per gudang + tampilkan error hitung fisik.
4. Konfirmasi retur SJ + driver_name; approval PO dengan detail.
5. Inventory `initial_qty` float + toggle aktif barang/gudang.

### Batch 2 — form baru yang memblokir pekerjaan

1. Detail + approval PO.
2. Transfer stok multi-baris.
3. Receipts sebagai FormDialog (tanggal + override reason).
4. Edit SPK + konsumsi standar.
5. Hapus presensi + edit/hapus profil mesin.
6. Edit kasbon, edit jenjang, nonaktif vendor/customer.

### Batch 3 — standardisasi UI

1. Semua `<input type="date">` → `DatePicker`.
2. Semua relasi panjang → picker modal.
3. Semua form multi-field → `size="form"` + `FormSection`.
4. Semua form → render `form.errors` termasuk `idempotency`, `processing`.
5. Semua aksi status/destruktif → ConfirmDialog/FormDialog.

## 8. Gate yang harus dijalankan setelah implementasi

```powershell
vendor/bin/pint --test
php artisan test --compact
npx eslint resources/js
npx tsc --noEmit
npm run build
```

Uji browser per batch: create, edit, aksi destruktif, error server, desktop,
mobile 390px, dan buka ulang record untuk memastikan field tersimpan.
