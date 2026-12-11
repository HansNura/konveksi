# Implementasi Fase 2

| Item | Keterangan |
| :--- | :--- |
| Tanggal | 2026-12-11 |
| Basis | Plan Fase 2 + Audit 2026-12-10 |
| Hasil gate | 50 test, 157 assertions; Pint, ESLint, build, browser mobile 360 px |

## Yang Ditutup

| Gap | Implementasi | Bukti |
| :--- | :--- | :--- |
| Manajemen user | `UserController`, `UserPolicy`, halaman Pengguna, reset sandi wajib ganti | Test Admin≠Direksi, create user |
| Session timeout | `EnforceSessionTimeout` 120/480 menit | Route group auth |
| Idempotency | `EnsureIdempotency` + payload hash/UUID, 409/422 | Test transfer ganda |
| Kasbon | CRUD, plafon 1× gaji, cicilan 25%, LUNAS | Test plafon |
| Tarif borongan | CRUD + output operasi POTONG/JAHIT/FINISHING/QC | Payroll per operasi |
| Konsumsi kain | `standard_consumption_meter` default 2,5 + override SPK | Rekonsiliasi SPK |
| PO approval | Ambang Rp5.000.000 → `PENDING_APPROVAL` | Test threshold |
| GR parsial/defect | Baris qty/defect, toleransi 5%, status parsial | Test parsial |
| Void | `VoidService`, jurnal balik, 24 jam, notifikasi | Test void |
| PDF | Slip/PO/SPK/Surat Jalan DomPDF | Test slip PDF |
| CSV/XLSX presensi | `AttendanceImportService` + mapping kolom | Test impor PIN |
| Ekspor | Payroll CSV + audit CSV | Route export |
| Notifikasi | `NotificationService`, badge, mark read | Test submit payroll |
| Vendor/pelanggan | `PartnerController` + halaman Mitra | CRUD |
| Read-only pegawai | Route baca 5 peran, form hanya Admin | UI gate |
| CI | `.github/workflows/ci.yml` + `phpunit.pgsql.xml` | Belum dieksekusi di GitHub |

## Catatan

- PostgreSQL 16 + Redis CI sudah disiapkan, tetapi belum dijalankan di GitHub/ mesin ini.
- `SPK` output non-JAHIT tidak menambah stok barang jadi; hanya upah/rekonsiliasi.
- Notifikasi dibuat untuk approval payroll/PO/opname, void, dan pengajuan.
- Audit `old_values` baru dipakai eksplisit pada void; aksi lain memakai `new_values` dari middleware.

## Sisa Pekerjaan Kecil

1. Jalankan CI PostgreSQL pertama kali dan perbaiki kegagalan environment bila ada.
2. Uji beban/concurrency nyata (transfer, GR, approval) di PostgreSQL.
3. Lengkapi `old_values` untuk semua aksi kritis.
4. Tambah read-only jenjang/gaji dan tarif borongan untuk Direksi/Mandor.
5. Bulk PDF >50 slip via queue dan ekspor ledger/PO.
6. Ganti tombol PDF/void berbasis `prompt` menjadi modal aksesibel.
7. Audit retensi data dan CSP enforce (saat ini Report-Only).
