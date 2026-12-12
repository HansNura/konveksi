# Implementasi Fase 3

| Item | Keterangan |
| :--- | :--- |
| Tanggal | 2026-12-11 |
| Basis | `docs/ALERT_UJI.md`, rencana penyelesaian sisa fitur |
| Gate | 60 test lulus, 1 skipped (PostgreSQL), 201 assertions; build + ESLint + Pint |
| Catatan | Docker/CI PostgreSQL belum dieksekusi di mesin ini |

## Sudah Ada Kodenya

| Area | Perubahan | File |
| :--- | :--- | :--- |
| Container | Dockerfile multi-stage, Apache, compose app/queue/scheduler/db/redis, entrypoint | `Dockerfile`, `docker-compose.prod.yml`, `docker/*` |
| Backup | Backup `pg_dump -Fc`, restore terproteksi | `scripts/backup-db.sh`, `scripts/restore-db.sh` |
| PostgreSQL | Test constraint/trigger | `tests/Feature/PostgresConstraintTest.php` |
| Master HR | Tambah/edit divisi, jabatan, jadwal; tambah/hapus kalender; halaman Master HR | `EmployeeMasterController`, `Employees/Master.tsx` |
| Riwayat gaji | Riwayat 5 terakhir tampil di daftar pegawai | `EmployeeController`, `Employees/Index.tsx` |
| Gaji read-only | Jenjang/gaji dapat dibaca Direksi/Mandor; form hanya Admin | `SalaryLevelController`, `SalaryLevels/Index.tsx` |
| Presensi | Hash file unik, dedup scan 5 menit, telat dari jadwal, preview 3 baris | `AttendanceImportService`, `AttendanceImportController`, `Attendance/Import.tsx` |
| Lembur | Usulan Mandor → approval Admin Absensi; payroll hanya hitung `APPROVED` | `AttendanceController`, `PayrollCalculator` |
| Payroll | Konfigurasi + aturan poin; aksi `PAID`; slip PDF signed 60 menit | `PayrollConfigController`, `Payroll/Config.tsx`, `PayrollController` |
| Inventori | Saldo awal ledger; edit/hapus barang; halaman Master Inventori (kategori/gudang/satuan) | `InventoryController`, `Inventory/Master.tsx` |
| PO/GR | Batal PO; override toleransi Admin; lot + vendor history; UI terima parsial/defect | `PurchaseOrderController`, `Purchasing/Index.tsx` |
| SPK | `DRAFT` → release → produksi; cancel; tombol UI; pemilihan lot | `SpkController`, `Production/Show.tsx` |
| Pengiriman | Transisi ketat; cancel `PREPARED` mengembalikan stok; tombol UI | `DeliveryController`, `Delivery/Index.tsx` |
| Lembur | Halaman usulan/approval `/attendance/overtime` | `AttendanceController`, `Attendance/Overtime.tsx` |
| PDF | Signed URL slip/PO/SPK/SJ 60 menit; ZIP semua slip | `PdfController`, routes |
| Ekspor | XLSX ledger/PO/audit; analitik payroll di dasbor | `XlsxExportService`, `ReportExportController`, `DashboardController` |
| Audit | Filter tanggal/user; old/new JSON; middleware menangkap old values model | `AuditController`, `Audit/Index.tsx`, `LogMutation` |
| Notifikasi | Command PO jatuh tempo, SPK tenggat, PIN unmapped; `sendToUser` | `NotificationService`, `app/Console/Commands/*` |

## Test Baru

`tests/Feature/PhaseThreeTest.php`:

- Master divisi.
- Jenjang/gaji read-only Direksi/Mandor.
- Usulan + approval lembur.
- Payroll `PAID`.
- Saldo awal ledger + batal PO.
- SPK `DRAFT` → `RELEASED`.

`tests/Feature/PostgresConstraintTest.php` skipped di SQLite; harus jalan di CI PostgreSQL.

## Belum Selesai / Belum Teruji

1. **Docker build & deploy** — file ada, belum dibangun karena Docker tidak tersedia.
2. **CI PostgreSQL** — workflow belum dieksekusi.
3. **Backup/restore/PITR** — skrip ada, belum diuji ke DB nyata.
4. **Concurrency & parallel run payroll** — belum.
5. **PDF bulk >50** — ZIP berjalan sinkron, belum lewat queue; aman untuk volume kecil.
6. **Master kategori/gudang/satuan** — sudah bisa tambah; edit/hapus belum ada.
7. **Lot GR** — UI baru mengisi `lot_number`; color/roll/actual length belum.
8. **Override toleransi GR >5%** — API mendukung, checkbox UI belum.
9. **Mitra** — edit/nonaktif UI belum.
10. **UAT 6 peran, 3 merek mesin, aksesibilitas** — belum.
11. **CSP enforce** — masih Report-Only.

## Verifikasi yang Sudah Dijalankan

```text
php artisan migrate --force        DONE
php artisan test --compact         60 passed, 1 skipped, 201 assertions
php vendor/bin/pint --test         PASS
npm run build                      PASS
npx eslint resources/js            PASS
```
