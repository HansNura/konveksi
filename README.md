# Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen (ERP Ringan)

Aplikasi web terpusat untuk mengelola operasional pabrik konveksi dan garmen skala menengah, mencakup presensi dan penggajian dinamis berbasis poin kedisiplinan, manajemen inventori bahan baku kain dan barang jadi kemeja dengan konversi multi-satuan, pengadaan bahan berbasis Purchase Order (PO), alur persetujuan stock opname berjenjang, dan penerbitan persuratan operasional otomatis.

---

## 📌 Ringkasan Fitur Utama

- **Presensi & Penggajian Dinamis (Payroll):**
  - Ingestion log presensi via import file CSV/Excel dengan *Column Mapping* fleksibel dan profil template mesin fingerprint.
  - Perhitungan denda keterlambatan dan ketidakhadiran berbasis **Sistem Poin Dinamis**.
  - Master komponen gaji penambah dan pengurang fleksibel (tunjangan kehadiran harian, jam lembur, bonus, kasbon).
  - Alur persetujuan (*approval*) draf gaji oleh Direksi sebelum slip gaji terkunci dan terbit.
  - Validasi periode penggajian anti-duplikasi.

- **Manajemen Inventori & Gudang:**
  - **Konversi Multi-Satuan (*Unit Conversion*):** Mendukung satuan partai (Roll, Lusin) ke satuan dasar sistem (Meter, Pcs).
  - **Validasi Stok Negatif (*Hard Block*):** Menolak mutasi keluar jika saldo stok tidak mencukupi untuk mencegah anomali data.
  - Pengadaan bahan baku berbasis Purchase Order (PO) ke Vendor dengan dukungan penerimaan bertahap (*Partial Receipt*).
  - Mutasi pengeluaran bahan baku (SPK Potong/Jahit) dan penerimaan barang jadi independen.
  - Pengiriman barang jadi ke pelanggan disertai pembuatan Surat Jalan.
  - **Mekanisme Void Transaksi:** Pembatalan transaksi salah input dalam batas waktu 24 jam dengan jurnal balik (*reverse entry*) otomatis.
  - **Stock Opname Berjenjang:** Perubahan saldo stok sistem wajib melalui otorisasi Direksi.

- **Persuratan & Dokumen Resmi (PDF Generator):**
  - Purchase Order (PO) ke Vendor.
  - Surat Jalan (Delivery Note) ke Pelanggan.
  - Bukti Pengeluaran Bahan (Surat Perintah Kerja Potong/Jahit).
  - Slip Gaji Karyawan terperinci.

- **Dasbor Eksekutif & Keamanan:**
  - Valuasi total aset gudang berjalan (Bahan Baku vs Barang Jadi).
  - Analitik pengeluaran gaji dan tren keterlambatan.
  - Peringatan stok menipis (*Low Stock Alert*).
  - **Audit Trail Viewer:** Pelacakan permanen (*append-only*) untuk setiap manipulasi data kritis.
  - Keamanan akun: Penguncian otomatis (*account lockout*) setelah 5x gagal login dan *rate limiting*.

---

## 📚 Dokumentasi Lengkap Proyek

Dokumentasi spesifikasi produk, analisis rekayasa sistem, diagram permodelan, dan perancangan basis data telah disusun secara komprehensif:

| Dokumen | Format / Lokasi | Deskripsi Singkat |
| :--- | :--- | :--- |
| **Product Requirements Document (PRD v1.4)** | [PRD_Sistem_Operasional_Konveksi.md](PRD_Sistem_Operasional_Konveksi.md) | Dokumen induk spesifikasi produk, OKR bisnis, metrik sukses, 24 kebutuhan fungsional & non-fungsional, matriks RBAC, basis data PostgreSQL 16+, tumpukan teknologi resmi, dan roadmap. |
| **Use Case Diagram** | [docs/USE_CASE_DIAGRAM.md](docs/USE_CASE_DIAGRAM.md) | Pemetaan visual use case diagram berbasis Mermaid per batasan aktor (Admin, Staf Gudang, Direksi) beserta relasi *include* & *extend*. |
| **Use Case Specifications** | [docs/USE_CASE_SPECIFICATIONS.md](docs/USE_CASE_SPECIFICATIONS.md) | Uraian spesifikasi tabel standar untuk seluruh 24 use case (Aktor, Pre-condition, Post-condition, Basic Path, dan Alternative Path). |
| **Activity Diagrams** | [docs/ACTIVITY_DIAGRAMS.md](docs/ACTIVITY_DIAGRAMS.md) | 24 diagram aktivitas visual swimlane Mermaid menggambarkan alur interaksi Aktor vs Sistem, percabangan logika, validasi, dan locking data. |
| **Perancangan Data & ERD** | [docs/DATABASE_DESIGN_ERD.md](docs/DATABASE_DESIGN_ERD.md) | Desain basis data konseptual & fisikal, Entity Relationship Diagram (ERD), kamus data komprehensif 16 tabel relasional, serta skrip DDL SQL resmi PostgreSQL 16+. |
| **Panduan Deployment & Kesiapan VPS** | [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Panduan deployment kontainer produksi ke server `sidewa-vps` (Docker Multi-Stage, Coolify Git-Ops, Traefik Auto-SSL, Environment Variables, & Backup/Restore). |

---

## 👥 Matriks Hak Akses Pengguna (RBAC)

| Peran | Tanggung Jawab Operasional |
| :--- | :--- |
| **Admin** | Pengelola master data, pembuat PO vendor, operator upload log presensi & koreksi kehadiran, penyusun draf payroll, dan eksekutor pembatalan transaksi (void). |
| **Staf Gudang** | Penerima barang masuk dari vendor berdasarkan PO, pencatat mutasi bahan keluar (SPK) & kemeja masuk, pelaksana pengiriman barang jadi, dan penginput fisik stock opname. |
| **Direksi / Owner** | Pemantau dasbor eksekutif, pihak berwenang tunggal untuk *Approval Penggajian* dan *Approval Penyesuaian Stok (Stock Opname)*. |

---

## 🛠️ Tumpukan Teknologi Resmi (*Official Tech Stack*)

Sistem dibangun menggunakan pendekatan arsitektur **Modern Monolith Terintegrasi** yang mengombinasikan keandalan transaksi backend dengan reaktivitas tinggi antarmuka pengguna:

- **Arsitektur Utama:** Modern Integrated Monolith via **Laravel 11 + Inertia.js v2 + React**
- **Backend Framework:** PHP 8.4+ / **Laravel 11.x**
  - **ORM & Locking:** Eloquent ORM dengan *Pessimistic Row Locking* (`SELECT ... FOR UPDATE`) & Database Transactions
  - **Otorisasi & Keamanan:** `spatie/laravel-permission` (RBAC), HttpOnly Session Guard, Rate Limiting, Brute-Force Lockout
  - **Background Worker:** Laravel Queue & Jobs (Database / Redis Driver) untuk pemrosesan file CSV besar dan bulk PDF
- **Frontend SPA & UI:** **React 18 / 19 (TypeScript)**
  - **Client-Side Adapter:** `@inertiajs/react` v2 (navigasi SPA secepat kilat tanpa full page reload)
  - **Styling:** Tailwind CSS v3/v4 + PostCSS
  - **Sistem Komponen:** **Shadcn UI** (berbasis *Radix UI Primitives*, 100% Free & Open-Source berlisensi MIT)
  - **Ikonografi:** Lucide React
  - **Tabel Kompleks:** TanStack Table v8 (Data Table log presensi, mutasi persediaan, dan approval payroll)
  - **Visualisasi Dasbor:** Recharts (Grafik analitik penggajian dan valuasi aset gudang Direksi)
- **Basis Data (Database):** **PostgreSQL 16+** (ACID Transactions, MVCC Concurrency, JSONB GIN Indexing, Check Constraints)
- **Pengolahan Dokumen & Data:**
  - **Generator Dokumen PDF:** `barryvdh/laravel-dompdf` / `spatie/browsershot` (Puppeteer)
  - **Ingestion & Export Excel/CSV:** `maatwebsite/excel` (Laravel Excel) / `openspout/openspout` (Streaming CSV parsing)

---

## 📅 Rencana Tahapan Rilis (Roadmap)

- **Sprint 1 (Minggu 1–3):** Fondasi Sistem, Autentikasi, RBAC, dan Master Data.
- **Sprint 2 (Minggu 4–6):** Pengadaan Bahan (PO), Penerimaan Barang, Mutasi Stok, Surat Jalan, dan Stock Opname.
- **Sprint 3 (Minggu 7–10):** Parser Log Presensi CSV, Mesin Payroll Dinamis, Persetujuan Gaji, dan Generator PDF.
- **Sprint 4 (Minggu 11–13):** Dasbor Eksekutif, Ekspor Laporan, Audit Trail Viewer, UAT, dan Go-Live MVP.
- **Fase 2 (Future):** Integrasi langsung perangkat mesin fingerprint (ADMS/Local Bridge), modul otomatisasi BOM, dan notifikasi WhatsApp.

---

## 📝 Lisensi

Proyek ini dikembangkan secara internal untuk operasional manufaktur konveksi & garmen.
