# Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen (ERP Ringan)

Aplikasi web terpusat untuk mengelola operasional pabrik konveksi dan garmen skala menengah, mencakup presensi dan penggajian dinamis berbasis poin kedisiplinan **dan upah borongan per pcs**, manajemen inventori bahan baku kain dan barang jadi kemeja dengan konversi multi-satuan, pengadaan bahan berbasis Purchase Order (PO), **Surat Perintah Kerja (SPK) dengan rekonsiliasi kain**, alur persetujuan stock opname berjenjang, dan penerbitan persuratan operasional otomatis.

---

## 📌 Ringkasan Fitur Utama

- **Presensi & Penggajian Dinamis (Payroll):**
  - Ingestion log presensi via import file CSV/Excel dengan *Column Mapping* fleksibel, pilihan format tanggal, dan profil template mesin fingerprint.
  - **Status kehadiran dipisah dari status ketepatan waktu** — pegawai terlambat tetap berhak tunjangan hadir.
  - Perhitungan denda keterlambatan dan ketidakhadiran berbasis **Sistem Poin Dinamis** dengan tabel keputusan pelanggaran bertanggal efektif.
  - **Kalender kerja** (libur nasional, cuti bersama, Minggu lembur) sehingga pegawai yang libur tidak dihitung Alpa.
  - **Upah borongan (piece-rate)**: tarif per operasi × model × ukuran, dihitung dari hasil jahit SPK (good vs reject).
  - **Modul kasbon** berplafon dengan cicilan, saldo berjalan, dan pembawaan sisa hutang antar periode.
  - Master komponen gaji penambah dan pengurang fleksibel (tunjangan kehadiran harian, jam lembur berpengali, bonus, kasbon).
  - Alur persetujuan (*approval*) draf gaji oleh Direksi disertai **ringkasan varians** dibanding periode lalu.
  - Validasi periode penggajian anti-duplikasi **di level database** (exclusion constraint).

- **Produksi & Manajemen Inventori:**
  - **Surat Perintah Kerja (SPK)**: model, target pcs per ukuran, penjahit, tenggat, status, hasil jahit good/reject, retur sisa kain, dan **rekonsiliasi otomatis selisih kain**.
  - **Konversi Multi-Satuan (*Unit Conversion*):** satuan partai (Roll, Lusin) ke satuan dasar (Meter, Pcs), dengan **panjang roll aktual** dan pelacakan **lot/celup**.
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

## 📚 Dokumentasi Lengkap Proyek

Dokumentasi spesifikasi produk, analisis rekayasa sistem, diagram permodelan, dan perancangan basis data telah disusun secara komprehensif:

| Dokumen | Format / Lokasi | Deskripsi Singkat |
| :--- | :--- | :--- |
| **Product Requirements Document (PRD v1.5)** | [PRD_Sistem_Operasional_Konveksi.md](PRD_Sistem_Operasional_Konveksi.md) | Dokumen induk spesifikasi produk, OKR bisnis, metrik sukses, **26 kebutuhan fungsional** & non-fungsional, matriks RBAC **4 peran**, basis data PostgreSQL 16+, tumpukan teknologi resmi, **§7.8 keputusan bisnis terbuka**, dan roadmap 4 sprint + Sprint 0. |
| **Perancangan Data & ERD (v1.1)** | [docs/DATABASE_DESIGN_ERD.md](docs/DATABASE_DESIGN_ERD.md) | CDM, ERD Mermaid, kamus data, dan DDL PostgreSQL 16+ untuk **40 tabel proyek + 5 tabel RBAC Spatie = 45 tabel** di 5 domain. Termasuk entitas **SPK**, **upah borongan**, **lot/celup**, **kasbon**, **kalender kerja**, dan **RBAC Spatie**. |
| **Use Case Diagram** | [docs/USE_CASE_DIAGRAM.md](docs/USE_CASE_DIAGRAM.md) | Pemetaan visual use case diagram berbasis Mermaid per batasan aktor (Admin, Staf Gudang, **Mandor**, Direksi) beserta relasi *include* & *extend*. |
| **Use Case Specifications** | [docs/USE_CASE_SPECIFICATIONS.md](docs/USE_CASE_SPECIFICATIONS.md) | Uraian spesifikasi tabel untuk seluruh use case (Aktor, Pre-condition, Post-condition, Basic Path, dan Alternative Path). |
| **Activity Diagrams** | [docs/ACTIVITY_DIAGRAMS.md](docs/ACTIVITY_DIAGRAMS.md) | Diagram aktivitas visual swimlane Mermaid menggambarkan alur interaksi Aktor vs Sistem, percabangan logika, validasi, dan locking data. |
| **Panduan Deployment & Kesiapan VPS** | [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Panduan deployment kontainer produksi ke server `sidewa-vps` (Docker Multi-Stage, Coolify Git-Ops, Traefik Auto-SSL, Environment Variables, & Backup/Restore). |
| **Review PRD oleh PM** | [docs/REVIEW_PRD_Inventory_dan_Penggajian.md](docs/REVIEW_PRD_Inventory_dan_Penggajian.md) | Review eksternal (@Sams): 18 temuan pada model domain payroll & inventori, celah kontrol Maker-Checker, konsistensi metrik, dan urutan sprint. |
| **Audit Balik atas Review PM** | [docs/REVIEW_BALIK_ATAS_REVIEW_PM.md](docs/REVIEW_BALIK_ATAS_REVIEW_PM.md) | Verifikasi silang setiap klaim review ke PRD & DDL: 13 klaim terbukti, 2 meleset, 6 temuan kritis yang terlewat (skema ganda, constraint vs requirement, dialek MySQL). |
| **Traceability Revisi** | [docs/TRACEABILITY_REVISI_PM.md](docs/TRACEABILITY_REVISI_PM.md) | Matriks pelacakan: setiap temuan review → keputusan → lokasi perubahan di PRD v1.5 / ERD v1.1. |

---

## 👥 Matriks Hak Akses Pengguna (RBAC)

Implementasi: **`spatie/laravel-permission`** dengan 4 peran sistem. Jabatan kerja (Penjahit, Pemotong,
Finisher) disimpan terpisah di tabel `job_roles` dan **tidak** memberi hak akses.

| Peran | Tanggung Jawab Operasional |
| :--- | :--- |
| **Admin** | Pengelola master data, pembuat PO vendor, operator upload log presensi & koreksi kehadiran, penyusun draf payroll, dan eksekutor pembatalan transaksi (void). **Tidak berwenang mengelola akun Direksi.** |
| **Staf Gudang** | Penerima barang masuk dari vendor berdasarkan PO, pencatat mutasi bahan keluar (terikat SPK) & kemeja masuk, pelaksana pengiriman barang jadi, dan penginput fisik stock opname (blind count). |
| **Mandor / Kepala Produksi** | Menerima & menjalankan SPK, mencatat hasil jahit (good vs reject) per ukuran, mencatat retur sisa kain, dan mengusulkan jam lembur tim untuk diverifikasi Admin. |
| **Direksi / Owner** | Pemantau dasbor eksekutif, pihak berwenang tunggal untuk *Approval Penggajian*, *Approval Stock Opname*, dan *persetujuan PO di atas ambang nilai*. |

---

## 🛠️ Tumpukan Teknologi Resmi (*Official Tech Stack*)

Sistem dibangun menggunakan pendekatan arsitektur **Modern Monolith Terintegrasi** yang mengombinasikan keandalan transaksi backend dengan reaktivitas tinggi antarmuka pengguna:

- **Arsitektur Utama:** Modern Integrated Monolith via **Laravel 11 + Inertia.js v2 + React**
- **Backend Framework:** PHP 8.4+ / **Laravel 11.x**
  - **ORM & Locking:** Eloquent ORM dengan *Pessimistic Row Locking* (`SELECT ... FOR UPDATE`) & Database Transactions
  - **Otorisasi & Keamanan:** **`spatie/laravel-permission` v6** (RBAC 4 peran), HttpOnly Session Guard, Rate Limiting, Brute-Force Lockout, Policy larangan Admin↔Direksi
  - **Idempotensi:** tabel `idempotency_keys` + kolom `idempotency_key` per dokumen untuk seluruh mutasi
  - **Background Worker:** Laravel Queue & Jobs (Database / Redis Driver) untuk pemrosesan file CSV besar dan bulk PDF
- **Frontend SPA & UI:** **React 18 / 19 (TypeScript)**
  - **Client-Side Adapter:** `@inertiajs/react` v2 (navigasi SPA tanpa full page reload)
  - **Styling:** Tailwind CSS v3/v4 + PostCSS
  - **Sistem Komponen:** **Shadcn UI** (berbasis *Radix UI Primitives*, MIT)
  - **Ikonografi:** Lucide React
  - **Tabel Kompleks:** TanStack Table v8 (Data Table log presensi, mutasi persediaan, approval payroll)
  - **Visualisasi Dasbor:** Recharts (analitik penggajian dan valuasi aset gudang Direksi)
  - **Responsif:** modul Gudang & Mandor wajib nyaman di ponsel (≥360 px), bukan hanya tablet
- **Basis Data (Database):** **PostgreSQL 16+** (ACID Transactions, MVCC Concurrency, JSONB GIN Indexing, Check Constraints, **Exclusion Constraint** untuk anti-overlap periode payroll, **trigger immutability** untuk audit trail)
- **Pengolahan Dokumen & Data:**
  - **Generator Dokumen PDF:** `barryvdh/laravel-dompdf` (**rekomendasi**, hemat RAM) — `spatie/browsershot` hanya bila presisi cetak mutlak diperlukan
  - **Ingestion & Export Excel/CSV:** `maatwebsite/excel` (Laravel Excel) / `openspout/openspout` (Streaming CSV parsing)

---

## 📅 Rencana Tahapan Rilis (Roadmap)

- **Sprint 0 (Minggu 1):** Keputusan bisnis (§7.8), spike parser CSV, penetapan engine PDF, setup Coolify.
- **Sprint 1 (Minggu 2–4):** Fondasi Sistem, Autentikasi, RBAC 4 peran, Kalender & Jadwal Kerja, Master Data.
- **Sprint 2 (Minggu 5–8):** Pengadaan (PO + ambang approval), SPK & rekonsiliasi kain, Goods Receipt, Mutasi Stok, Surat Jalan, Stock Opname, **mesin PDF & notifikasi**.
- **Sprint 3 (Minggu 9–12):** Parser Log Presensi CSV, Upah Borongan, Modul Kasbon, Mesin Payroll Dinamis, Persetujuan Gaji, Slip Gaji PDF, parallel run payroll.
- **Sprint 4 (Minggu 13–15):** Dasbor Eksekutif, Ekspor Laporan, Audit Trail Viewer, backup + WAL, uji beban, UAT & Go-Live MVP.
- **Fase 2 (Future):** Integrasi langsung perangkat mesin fingerprint (ADMS/Local Bridge), modul BOM, Sales Order & piutang, retur vendor, notifikasi WhatsApp.

> **Catatan penting:** status dokumen adalah **Conditionally Approved**. Development boleh dimulai, tetapi
> **poin 1–2 dan 7–8 pada PRD §7.8 wajib diputuskan sebelum Sprint 1 berakhir**, dan poin 3–6 sebelum
> Sprint 3. Lihat [docs/TRACEABILITY_REVISI_PM.md](docs/TRACEABILITY_REVISI_PM.md) untuk daftar lengkap.

---

## 📝 Lisensi

Proyek ini dikembangkan secara internal untuk operasional manufaktur konveksi & garmen.
