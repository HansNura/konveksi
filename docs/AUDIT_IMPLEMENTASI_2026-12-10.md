# Audit Implementasi & Keamanan — Sistem Operasional Konveksi

| Item | Keterangan |
| :--- | :--- |
| Tanggal | 2026-12-10 |
| Cakupan | Kode Laravel 13, React/Inertia, RBAC, payroll, inventori, produksi, opname, pengiriman, audit trail, UI browser |
| Metode | Baca kode, grep pola berisiko, route/RBAC matrix, test suite, lint/build, audit dependency, browser automation per peran |
| Kesimpulan | **Layak untuk demo/internal UAT.** Sebagian besar gap §4 sudah ditutup pada Fase 2; lihat `docs/PHASE_2_IMPLEMENTATION.md`. Sisa utama: eksekusi CI PostgreSQL, uji beban/concurrency, dan polish UI. |

---

## 1. Gate Verifikasi

| Gate | Hasil |
| :--- | :--- |
| `php artisan test --compact` | **42 passed, 126 assertions** |
| `php vendor/bin/pint --test` | **PASS, 122 files** |
| `npx eslint resources/js --ext .js,.jsx,.ts,.tsx` | **PASS, 0 error** |
| `npm run build` | **PASS** |
| `composer audit --locked` | **0 advisory** |
| `npm audit --omit=dev --audit-level=high` | **0 vulnerability** |
| Browser `agent-browser` | Login 5 peran; halaman utama 200; halaman terlarang 403; **0 page error** |
| HTTP smoke | Login/dashboard/payroll/PO/SPK/opname/delivery/admin pages 200 |
| PostgreSQL 16 runtime | **Belum diuji** — `psql`/Docker tidak tersedia di mesin ini |
| Browser Chrome | Chrome agent-browser 149 tertinggal dari stable 159; risiko lingkungan audit, bukan aplikasi |

---

## 2. Temuan yang Sudah Diperbaiki

### Kritis / Tinggi

1. **Direksi tidak bisa membuka payroll.**
   - Sebelum: route `payroll.index`/`payroll.show` hanya `ADMIN`; menu Payroll disembunyikan dari Direksi.
   - Perbaikan: route GET payroll dibuka untuk `ADMIN|DIREKSI`; nav Direksi menampilkan Payroll.
   - File: `routes/web.php`, `resources/js/Layouts/AuthenticatedLayout.tsx`.

2. **Total gaji & valuasi persediaan bocor ke peran non-finansial.**
   - Sebelum: dashboard mengirim `latest_payroll.net` dan `stock_value` ke semua user.
   - Perbaikan: `can_view_payroll` dan `can_view_financials` dihitung server-side; props finansial di-nol-kan/dihilangkan untuk peran yang tidak berhak.
   - File: `app/Http/Controllers/DashboardController.php`, `resources/js/Pages/Dashboard.tsx`.

3. **Skema `HARIAN` dan `BORONGAN` dihitung seperti `BULANAN`.**
   - Sebelum: semua pegawai mendapat gaji pokok bulanan + tunjangan hadir + lembur.
   - Perbaikan: `BULANAN`/`CAMPURAN` memakai gaji pokok grade; `HARIAN` memakai `daily_rate × hari hadir`; `BORONGAN` hanya borongan + tunjangan jabatan. Tunjangan hadir hanya untuk `BULANAN`/`CAMPURAN`; lembur tidak diberikan ke `BORONGAN`.
   - File: `app/Services/PayrollCalculator.php`.

4. **Override custom point diabaikan payroll.**
   - Sebelum: field disimpan tetapi kalkulasi tetap memakai formula default.
   - Perbaikan: `absenceDays()` memakai `custom_point_override` per baris; sakit berurutan memakai override grup bila ada.
   - File: `app/Services/PayrollCalculator.php`.

5. **Draf payroll ganda untuk periode yang sama.**
   - Sebelum: setiap klik generate membuat payroll baru.
   - Perbaikan: draf overlap yang sudah ada dihapus item-nya lalu dihitung ulang; periode yang sudah `SUBMITTED/APPROVED/PAID` tetap diblokir.
   - File: `app/Services/PayrollCalculator.php`.

6. **Presensi terkunci masih bisa diubah/dihapus.**
   - Perbaikan: `is_locked` dicek pada store dan destroy; error ditampilkan.
   - File: `app/Http/Controllers/AttendanceController.php`.

7. **Retur Surat Jalan bisa menambah stok berulang.**
   - Perbaikan: status `RETURNED` tidak bisa diubah lagi; retur hanya dari `IN_TRANSIT`/`DELIVERED`.
   - File: `app/Http/Controllers/DeliveryController.php`.

8. **SPK yang sudah `CLOSED` masih bisa dimutasi.**
   - Perbaikan: material, output, retur, dan close menolak SPK `CLOSED`.
   - File: `app/Http/Controllers/SpkController.php`.

9. **Penerimaan PO bisa dobel saat request bersamaan.**
   - Perbaikan: PO dikunci `lockForUpdate()` di dalam transaksi; item yang sudah diterima semua ditolak.
   - File: `app/Http/Controllers/PurchaseOrderController.php`.

10. **Approval Direksi belum meminta konfirmasi sandi.**
    - Perbaikan: route approve/reject payroll & opname memakai middleware `password.confirm`; redirect setelah konfirmasi kembali ke halaman detail, lalu aksi diulang.
    - File: `routes/web.php`, `app/Http/Controllers/Auth/ConfirmablePasswordController.php`.

11. **Route RBAC tidak sesuai matriks PRD.**
    - `GUDANG`/`MANDOR` tidak lagi bisa menerbitkan SPK.
    - `GUDANG` tidak bisa membuat item/transfer stok.
    - `GUDANG` bisa menerima barang (GR), tetapi tidak membuat PO.
    - Output jahit hanya `GUDANG|MANDOR`; material/retur sesuai matriks.
    - Opname create hanya `ADMIN_GUDANG|GUDANG`; approve/reject hanya `DIREKSI`.
    - File: `routes/web.php`, controller terkait.

12. **Validasi tipe gudang & kategori barang belum ada.**
    - Material/retur SPK wajib Gudang Kain + item kategori `KAI`.
    - Output SPK wajib Gudang Barang Jadi.
    - Surat Jalan wajib Gudang Barang Jadi + item kategori `JDI`.
    - SPK hanya boleh memakai barang jadi `JDI`.
    - File: `SpkController.php`, `DeliveryController.php`.

13. **`DINAS_LUAR` tidak dihitung hadir.**
    - Perbaikan: `HADIR` + `DINAS_LUAR` dihitung untuk tunjangan harian dan skema harian.
    - File: `app/Services/PayrollCalculator.php`.

14. **Tanggal default form bergeser satu hari (Asia/Jakarta).**
    - Sebelum: `toISOString()` mengubah tengah malam lokal ke UTC.
    - Perbaikan: helper `localDate/today/firstOfMonth`; semua form memakai helper.
    - File: `resources/js/lib/date.ts` + seluruh halaman form.

15. **Password default seeder bisa terbawa ke produksi.**
    - Perbaikan: seeder menolak berjalan di `production` tanpa `SEED_DEMO_PASSWORD`.
    - File: `database/seeders/InitialSetupSeeder.php`, `.env.example`, `docs/DEPLOYMENT_GUIDE.md`.

16. **Nomor dokumen berpotensi duplikat/ganda.**
    - Sebelum: tiga implementasi penomoran berbeda.
    - Perbaikan: satu `DocumentNumberService` dengan transaksi + `lockForUpdate`; `PayrollCalculator` dan `InventoryController` memakainya.
    - File: `app/Services/DocumentNumberService.php`.

17. **Header keamanan dasar belum ada.**
    - Perbaikan: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS saat HTTPS.
    - File: `app/Http/Middleware/SecurityHeaders.php`.

18. **Pembacaan data gaji belum diaudit.**
    - Perbaikan: `VIEW_SALARY` dicatat saat Admin/Direksi membuka daftar/detail payroll.
    - File: `app/Http/Controllers/PayrollController.php`.

19. **Lint/format tidak bersih.**
    - Perbaikan: 653 error Prettier di-auto-fix, Pint 122 file bersih.

---

## 3. Audit Ponytail (Kesederhanaan)

Yang sudah sesuai:
- Tidak menambah framework/abstraksi baru untuk fitur yang belum perlu.
- Penomoran dokumen yang tadinya terduplikasi di 3 tempat sudah disatukan.
- Form dan tabel memakai pola yang sama; tidak ada state library tambahan.
- Tidak ada dependensi baru untuk tanggal; helper 10 baris cukup.
- Tidak ada `dangerouslySetInnerHTML`, `eval`, atau raw SQL dari input user.

Yang masih bisa dipangkas (bukan blocker):
- 47 model Eloquent hasil generator memiliki beberapa relasi yang belum dipakai (`transfersFrom`, `receipts`, `lots`, dll).
- `laravel/sanctum` terpasang dari Breeze tetapi belum dipakai (tidak ada API).
- Dokumen PRD masih memuat target lama (Lucide/TanStack/Recharts/Shadcn); README dan tabel stack sudah dikoreksi, PRD diberi label target/backlog.
- Controller besar (`PayrollCalculator`, `SpkController`) masih wajar untuk domainnya; jangan dipecah sebelum ada kebutuhan nyata.

---

## 4. Gap yang Belum Ditutup (Jangan Diklaim Selesai)

### Tinggi — wajib sebelum produksi

1. **Manajemen akun user belum ada.** Admin belum bisa membuat/menonaktifkan user atau reset sandi; aturan “Admin dilarang mengelola akun Direksi” belum bisa diuji karena fiturnya belum ada.
2. **Idempotency belum ditegakkan.** Tabel/kolom ada, tetapi key dibuat server-side dan tidak dicek ulang; double-submit transfer/PO/delivery masih mungkin.
3. **PDF, Excel export, dan CSV fingerprint import belum ada.**
4. **Kasbon UI & master tarif borongan UI belum ada.** Tabel dan kalkulasi ada; CRUD belum.
5. **PO approval threshold belum ada.** PO langsung `ORDERED`; kolom approval tersedia tetapi tidak dipakai.
6. **GR parsial/defect belum ada.** Tombol “Terima Semua” selalu menerima seluruh sisa.
7. **Void transaksi ≤24 jam + jurnal balik belum ada.**
8. **Notifikasi in-app belum ada.**
9. **Audit trail belum menyimpan old_values/new_values lengkap** dan belum ada export audit.

### Medium

10. Direksi/Admin Gudang/Mandor belum punya halaman read-only master pegawai/jenjang.
11. Master vendor/customer belum punya CRUD UI.
12. Belum ada CSP; header dasar sudah ada.
13. Belum ada uji beban/concurrency nyata di PostgreSQL; `EXCLUDE`/trigger hanya ada di migration pgsql.
14. Uji mobile nyata (360 px, touch target 44 px) belum dilakukan; hanya layout responsif dasar.
15. Dashboard masih menampilkan panel “Payroll Terakhir” bertuliskan “khusus Admin/Direksi” untuk peran lain; bukan kebocoran data, tetapi bisa dirapikan.

### Rendah

16. Chrome agent-browser di mesin audit tertinggal (149 vs 159).
17. `laravel/sanctum` dan beberapa relasi model belum dipakai.
18. Label form di beberapa form inventori/pengadaan masih mengandalkan placeholder (aksesibilitas belum ideal).

---

## 5. Matriks Status Modul

| Modul | Status | Catatan |
| :--- | :--- | :--- |
| Login, sesi, lockout, RBAC 6 peran | ✅ | Username login, lockout 5x, rate limit, 403 teruji |
| Master pegawai | ✅ | CRUD Admin; read-only peran lain belum |
| Jenjang/grade & riwayat nominal | ✅ | Effective-dated; read-only Direksi belum |
| Tunjangan jabatan | ✅ | Dinamis per divisi/level |
| Presensi | ⚠️ | Manual + koreksi + custom point; CSV import belum |
| Payroll | ✅ | Draf, submit, approval, lock, kasbon, skema 4 tipe; PDF/slip belum |
| Inventori 3 gudang | ✅ | Saldo per gudang, transfer, ledger |
| PO / Goods Receipt | ⚠️ | PO + receive semua; approval threshold & partial/defect belum |
| SPK produksi | ✅ | Material, output good/reject, retur, rekonsiliasi, close |
| Stock Opname | ✅ | Blind count, delta, approval Direksi |
| Pengiriman | ✅ | Surat Jalan, status, retur sekali |
| Audit Trail | ⚠️ | Viewer + VIEW_SALARY; old/new values & export belum |
| Dashboard | ✅ | Role-gated finansial/payroll |
| Notifikasi | ✘ | Belum ada |
| Void transaksi | ✘ | Belum ada |

---

## 6. Rekomendasi Urutan Perbaikan Berikutnya

1. Manajemen user + guard Direksi (Policy).
2. Idempotency middleware/keys untuk semua mutasi.
3. Kasbon CRUD + piece-rate master.
4. PDF slip/PO/SPK/Surat Jalan + export Excel.
5. PO approval threshold + GR parsial/defect.
6. Void + jurnal balik + notifikasi.
7. Uji PostgreSQL 16 nyata + concurrency test.
8. Audit old/new values lengkap + export.
