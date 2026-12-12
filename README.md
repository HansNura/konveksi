# Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen (ERP Ringan)

Aplikasi web terpusat untuk mengelola operasional pabrik konveksi dan garmen skala menengah, mencakup presensi dan penggajian dinamis berbasis **jenjang/grade**, tunjangan, poin kedisiplinan, **dan upah borongan per pcs**, manajemen inventori tiga gudang dengan konversi multi-satuan, pengadaan bahan berbasis Purchase Order (PO), **Surat Perintah Kerja (SPK) dengan rekonsiliasi kain**, transfer antar gudang, alur persetujuan stock opname berjenjang, dan penerbitan persuratan operasional otomatis.

---

## 📌 Ringkasan Fitur Utama

- **Presensi & Penggajian Dinamis (Payroll):**
  - Ingestion log presensi via import file CSV/Excel dengan *Column Mapping* fleksibel, pilihan format tanggal, dan profil template mesin fingerprint.
  - **Status kehadiran dipisah dari status ketepatan waktu** — pegawai terlambat tetap berhak tunjangan hadir.
  - Perhitungan denda keterlambatan dan ketidakhadiran berbasis **Sistem Poin Dinamis** dengan tabel keputusan pelanggaran bertanggal efektif.
  - **Kalender kerja** (libur nasional, cuti bersama, Minggu lembur) sehingga pegawai yang libur tidak dihitung Alpa.
  - **Jenjang & grade gaji dinamis**: Training Rp450rb, Ujicoba Rp750rb, Grade D–A Rp1.250rb–Rp1.550rb; nominal dapat diedit/ditambah dengan tanggal efektif.
  - **Tunjangan hadir Rp10.000/hari**, **lembur Rp10.000/jam flat**, dan **tunjangan jabatan** PJ/SPV Rp100rb / staf Rp50rb per bulan (pro-rata) untuk Lane, Cutting, Persiapan, Maklun, Finishing.
  - **Potongan ketidakhadiran** `(gaji/26) + uang harian`; Alpa & Izin penuh, Sakit 3 hari berturut dihitung 1 hari, dengan override custom point.
  - **Upah borongan (piece-rate)**: tarif per operasi × model × ukuran, dihitung dari hasil jahit SPK (good vs reject).
  - **Modul kasbon** berplafon dengan dua metode: **cicil** dan **lunas**, saldo berjalan, dan pembawaan sisa hutang antar periode.
  - Master komponen gaji penambah dan pengurang fleksibel (tunjangan hadir, tunjangan jabatan, lembur flat, denda poin telat, kasbon).
  - Alur persetujuan (*approval*) draf gaji oleh Direksi disertai **ringkasan varians** dibanding periode lalu.
  - Validasi periode penggajian anti-duplikasi **di level database** (exclusion constraint).

- **Produksi & Manajemen Inventori:**
  - **Surat Perintah Kerja (SPK)**: model, target pcs per ukuran, penjahit, tenggat, status, hasil jahit good/reject, retur sisa kain, dan **rekonsiliasi otomatis selisih kain**.
  - **Konversi Multi-Satuan (*Unit Conversion*):** satuan partai (Roll, Pack, Lusin) ke satuan dasar (Meter untuk kain, Pcs untuk aksesoris/barang jadi), dengan **panjang roll aktual** dan pelacakan **lot/celup**.
  - **Tiga gudang terpisah** (Kain, Aksesoris, Barang Jadi) dengan saldo per gudang dan **transfer stok antar gudang** yang tercatat di ledger.
  - **Valuasi persediaan** dengan metode rata-rata bergerak (atau FIFO) sehingga nilai aset akurat saat harga kain berubah.
  - **Validasi Stok Negatif (*Hard Block*)** dengan *pessimistic locking*, penguncian terurut anti-deadlock, dan **jalur darurat** tercatat.
  - Pengadaan bahan baku berbasis Purchase Order (PO) dengan **ambang persetujuan Direksi** dan penerimaan bertahap (*Partial Receipt*) dengan toleransi selisih kirim.
  - **Stock Opname berbasis delta + blind count** — penyesuaian tidak menimpa mutasi sah selama menunggu persetujuan.
  - **Mekanisme Void Transaksi:** pembatalan dalam batas 24 jam dengan jurnal balik otomatis dan penjagaan agar saldo tidak menjadi negatif.
  - Pengiriman barang jadi ke pelanggan disertai Surat Jalan yang **terhubung ke Master Pelanggan**.

- **Persuratan & Dokumen Resmi (PDF Generator):**
  - Purchase Order (PO) ke Vendor.
  - Surat Jalan (Delivery Note) ke Pelanggan.
  - Surat Perintah Kerja (SPK) Potong/Jahit.
  - Slip Gaji Karyawan terperinci.

- **Dasbor Eksekutif & Keamanan:**
  - Valuasi total aset gudang berjalan (Bahan Baku vs Barang Jadi, termasuk kain di tangan penjahit).
  - Analitik pengeluaran gaji, tren keterlambatan, dan **daftar SPK dengan selisih rekonsiliasi**.
  - Peringatan stok menipis (*Low Stock Alert*).
  - **Audit Trail Viewer:** pelacakan permanen (*append-only*) ditegakkan **trigger database**.
  - **Idempotency key** untuk seluruh transaksi mutasi (klik ganda tidak menggandakan stok).
  - Keamanan akun: *account lockout* setelah 5x gagal login, *rate limiting*, dan **larangan Admin mengelola akun Direksi**.
  - Setiap ekspor data dan pembacaan massal data gaji tercatat di audit trail.

---

## 🚀 Menjalankan Aplikasi

**Prasyarat:** PHP 8.4+, Composer 2.x, Node.js 22+, SQLite (lokal) atau PostgreSQL 16+ (produksi).

```bash
composer install
cp .env.example .env
php artisan key:generate
npm install
npm run build
php artisan migrate --seed
php artisan serve
```

Buka `http://localhost:8000`.

**Akun demo** (password semua: `password`):

| Username | Peran |
| :--- | :--- |
| `admin_konveksi` | ADMIN |
| `admin_gudang` | ADMIN_GUDANG |
| `admin_absensi` | ADMIN_ABSENSI |
| `gudang` | GUDANG |
| `mandor` | MANDOR |
| `direksi` | DIREKSI |

> Lokal memakai SQLite agar cepat jalan. Produksi memakai PostgreSQL 16+ sesuai
> `docs/DEPLOYMENT_GUIDE.md`. Jalankan `php artisan migrate:fresh --seed` untuk reset data demo.

---

## 📚 Dokumentasi Lengkap Proyek

Dokumentasi spesifikasi produk, analisis rekayasa sistem, diagram permodelan, dan perancangan basis data telah disusun secara komprehensif:

| Dokumen | Format / Lokasi | Deskripsi Singkat |
| :--- | :--- | :--- |
| **Product Requirements Document (PRD v1.7)** | [PRD_Sistem_Operasional_Konveksi.md](PRD_Sistem_Operasional_Konveksi.md) | Dokumen induk spesifikasi produk, OKR bisnis, metrik sukses, **27 kebutuhan fungsional** & non-fungsional, matriks RBAC **6 peran**, basis data PostgreSQL 16+, tumpukan teknologi resmi, **§7.8 keputusan bisnis terbuka**, dan roadmap 4 sprint + Sprint 0. |
| **Perancangan Data & ERD (v1.2)** | [docs/DATABASE_DESIGN_ERD.md](docs/DATABASE_DESIGN_ERD.md) | CDM, ERD Mermaid, kamus data, dan DDL PostgreSQL 16+ untuk **48 tabel proyek + 5 tabel RBAC Spatie = 53 tabel** di 5 domain. Termasuk **jenjang/grade**, **tunjangan jabatan**, **SPK**, **upah borongan**, **kasbon**, **lot/celup**, **kalender kerja**, **tiga gudang**, dan **transfer stok**. |
| **Use Case Diagram** | [docs/USE_CASE_DIAGRAM.md](docs/USE_CASE_DIAGRAM.md) | Pemetaan visual use case diagram berbasis Mermaid per batasan aktor (Admin, **Admin Gudang**, **Admin Absensi**, Staf Gudang, **Mandor**, Direksi) beserta relasi *include* & *extend*. |
| **Use Case Specifications** | [docs/USE_CASE_SPECIFICATIONS.md](docs/USE_CASE_SPECIFICATIONS.md) | Uraian spesifikasi tabel untuk seluruh use case (Aktor, Pre-condition, Post-condition, Basic Path, dan Alternative Path). |
| **Activity Diagrams** | [docs/ACTIVITY_DIAGRAMS.md](docs/ACTIVITY_DIAGRAMS.md) | Diagram aktivitas visual swimlane Mermaid menggambarkan alur interaksi Aktor vs Sistem, percabangan logika, validasi, dan locking data. |
| **Rencana Development** | [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) | Peta eksekusi teknis: work breakdown per modul, urutan migrasi 53 tabel, seeder, strategi testing & CI, deployment, risiko, keputusan §7.8, dan go-live checklist. |
| **Audit Implementasi & Keamanan** | [docs/AUDIT_IMPLEMENTASI_2026-12-10.md](docs/AUDIT_IMPLEMENTASI_2026-12-10.md) | Hasil audit kode, RBAC, payroll, inventori, UI browser, dependency, dan daftar gap yang belum boleh diklaim selesai. |
| **Implementasi Fase 2** | [docs/PHASE_2_IMPLEMENTATION.md](docs/PHASE_2_IMPLEMENTATION.md) | Status penutupan gap: user, idempotency, kasbon, tarif borongan, PO/GR, void, PDF, CSV, notifikasi, dan CI PostgreSQL. |
| **Implementasi Fase 3** | [docs/PHASE_3_IMPLEMENTATION.md](docs/PHASE_3_IMPLEMENTATION.md) | Container, backup, master HR, presensi dedup, lembur, payroll PAID, saldo awal, lot GR, SPK DRAFT, pengiriman ketat, audit filter. |
| **Audit Fase 2** | [docs/AUDIT_FASE_2_2026-12-11.md](docs/AUDIT_FASE_2_2026-12-11.md) | Audit ulang kode/UI Fase 2: gate test, browser per peran, temuan yang diperbaiki, sisa risiko, dan review Ponytail. |
| **Audit Final** | [docs/AUDIT_FINAL_2026-12-11.md](docs/AUDIT_FINAL_2026-12-11.md) | Audit akhir fitur/UI/keamanan: 58 test, browser per peran, mobile, temuan yang diperbaiki, dan sisa gap. |
| **Alert Uji** | [docs/ALERT_UJI.md](docs/ALERT_UJI.md) | Daftar alert yang wajib diuji sebelum go-live: PostgreSQL, concurrency, parallel run, deployment, backup, RBAC, presensi, PDF, audit, dan keamanan. |
| **Panduan Deployment & Kesiapan VPS** | [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Panduan deployment kontainer produksi ke server `sidewa-vps` (Docker Multi-Stage, Coolify Git-Ops, Traefik Auto-SSL, Environment Variables, & Backup/Restore). |
| **Review PRD oleh PM** | [docs/REVIEW_PRD_Inventory_dan_Penggajian.md](docs/REVIEW_PRD_Inventory_dan_Penggajian.md) | Review eksternal (@Sams): 18 temuan pada model domain payroll & inventori, celah kontrol Maker-Checker, konsistensi metrik, dan urutan sprint. |
| **Audit Balik atas Review PM** | [docs/REVIEW_BALIK_ATAS_REVIEW_PM.md](docs/REVIEW_BALIK_ATAS_REVIEW_PM.md) | Verifikasi silang setiap klaim review ke PRD & DDL: 13 klaim terbukti, 2 meleset, 6 temuan kritis yang terlewat (skema ganda, constraint vs requirement, dialek MySQL). |
| **Traceability Revisi** | [docs/TRACEABILITY_REVISI_PM.md](docs/TRACEABILITY_REVISI_PM.md) | Matriks pelacakan: setiap temuan review → keputusan → lokasi perubahan di PRD v1.6 / ERD v1.2. |

---

## 👥 Matriks Hak Akses Pengguna (RBAC)

Implementasi: **`spatie/laravel-permission`** dengan 6 peran sistem. Jabatan kerja (Penjahit, Pemotong,
Finisher) disimpan terpisah di tabel `job_roles` dan **tidak** memberi hak akses.

| Peran | Tanggung Jawab Operasional |
| :--- | :--- |
| **Admin** | Pengelola master pegawai, jenjang/grade, tunjangan, penyusun draf payroll, kasbon, dan eksekutor pembatalan transaksi (void). **Tidak berwenang mengelola akun Direksi.** |
| **Admin Gudang** | Pengelola master barang/satuan/gudang, pembuat PO, penerimaan barang, transfer stok, dan draf opname. **Tanpa akses gaji.** |
| **Admin Absensi** | Mengunggah log presensi, mengoreksi kehadiran, dan memverifikasi lembur. **Tidak menyusun payroll dan tidak melihat nominal gaji.** |
| **Staf Gudang** | Penerima barang masuk dari vendor berdasarkan PO, pencatat mutasi bahan keluar (terikat SPK) & kemeja masuk, pelaksana pengiriman barang jadi, dan penginput fisik stock opname (blind count). |
| **Mandor / Kepala Produksi** | Menerima & menjalankan SPK, mencatat hasil jahit (good vs reject) per ukuran, mencatat retur sisa kain, dan mengusulkan jam lembur tim untuk diverifikasi Admin Absensi. |
| **Direksi / Owner** | Pemantau dasbor eksekutif, pihak berwenang tunggal untuk *Approval Penggajian*, *Approval Stock Opname*, dan *persetujuan PO di atas ambang nilai*. |

---

## 🛠️ Tumpukan Teknologi Resmi (*Official Tech Stack*)

Sistem dibangun menggunakan pendekatan arsitektur **Modern Monolith Terintegrasi** yang mengombinasikan keandalan transaksi backend dengan reaktivitas tinggi antarmuka pengguna:

- **Arsitektur Utama:** Modern Integrated Monolith via **Laravel 13 + Inertia.js v2 + React**
- **Backend Framework:** PHP 8.4+ / **Laravel 13.x**
  - **ORM & Locking:** Eloquent ORM dengan *Pessimistic Row Locking* (`SELECT ... FOR UPDATE`) & Database Transactions
  - **Otorisasi & Keamanan:** **`spatie/laravel-permission` v6** (RBAC 6 peran), HttpOnly Session Guard, Rate Limiting, Brute-Force Lockout, Policy larangan Admin↔Direksi
  - **Idempotensi:** tabel `idempotency_keys` & kolom `idempotency_key` tersedia; enforcement client-key masih backlog.
  - **Background Worker:** Queue Laravel tersedia; impor CSV besar & bulk PDF belum diimplementasikan.
- **Frontend SPA & UI:** **React 18 / 19 (TypeScript)**
  - **Client-Side Adapter:** `@inertiajs/react` v2 (navigasi SPA tanpa full page reload)
  - **Styling:** Tailwind CSS v3 + PostCSS
  - **Sistem Komponen:** komponen internal berbasis Tailwind (belum migrasi ke Shadcn UI)
  - **Ikonografi:** SVG inline
  - **Tabel Kompleks:** tabel HTML native + utilitas Tailwind
  - **Visualisasi Dasbor:** kartu KPI (Recharts belum dipakai)
  - **Responsif:** modul Gudang & Mandor wajib nyaman di ponsel (≥360 px), bukan hanya tablet
- **Basis Data (Database):** **PostgreSQL 16+** (ACID Transactions, MVCC Concurrency, JSONB GIN Indexing, Check Constraints, **Exclusion Constraint** untuk anti-overlap periode payroll, **trigger immutability** untuk audit trail)
- **Pengolahan Dokumen & Data:**
  - **PDF:** `barryvdh/laravel-dompdf` untuk slip gaji, PO, SPK, dan Surat Jalan.
  - **CSV/XLSX:** `openspout/openspout` untuk impor presensi dan ekspor payroll/audit.

---

## 📅 Rencana Tahapan Rilis (Roadmap)

- **Sprint 0 (Minggu 1):** Keputusan bisnis (§7.8), spike parser CSV, penetapan engine PDF, setup Coolify.
- **Sprint 1 (Minggu 2–4):** Fondasi Sistem, Autentikasi, RBAC 6 peran, Divisi, Jenjang/Grade & Tunjangan, Tiga Gudang, Kalender & Jadwal Kerja, Master Data.
- **Sprint 2 (Minggu 5–8):** Pengadaan (PO + ambang approval), SPK & rekonsiliasi kain, Goods Receipt per gudang, Mutasi Stok, **Transfer Antar Gudang**, Surat Jalan, Stock Opname per gudang, **mesin PDF & notifikasi**.
- **Sprint 3 (Minggu 9–12):** Parser Log Presensi CSV, Upah Borongan, Kasbon Cicil/Lunas, Payroll Dinamis (jenjang/grade, tunjangan, potongan absen, lembur flat), Persetujuan Gaji, Slip Gaji PDF, parallel run payroll.
- **Sprint 4 (Minggu 13–15):** Dasbor Eksekutif, Ekspor Laporan, Audit Trail Viewer, backup + WAL, uji beban, UAT & Go-Live MVP.
- **Fase 2 (Future):** Integrasi langsung perangkat mesin fingerprint (ADMS/Local Bridge), modul BOM, Sales Order & piutang, retur vendor, notifikasi WhatsApp.

> **Catatan penting:** status dokumen adalah **Conditionally Approved**. Development boleh dimulai, tetapi
> keputusan pada PRD §7.8 yang masih terbuka wajib diputuskan sebelum sprint terkait. Lihat
> [docs/TRACEABILITY_REVISI_PM.md](docs/TRACEABILITY_REVISI_PM.md) untuk daftar lengkap.

---

## 📝 Lisensi

Proyek ini dikembangkan secara internal untuk operasional manufaktur konveksi & garmen.
