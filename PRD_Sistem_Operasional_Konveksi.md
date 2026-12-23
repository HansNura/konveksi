# Product Requirements Document (PRD)
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

| Metadata Proyek | Keterangan |
| :--- | :--- |
| **Nama Proyek** | Sistem Operasional & ERP Ringan Konveksi |
| **Versi Dokumen** | **1.8** (Fase 2 — User, Idempotency, Kasbon, PO/GR, Void, PDF, CSV, Notifikasi) |
| **Status** | **Conditionally Approved** — boleh masuk development setelah keputusan di §7.8 dipenuhi |
| **Target Pengguna** | Admin, **Admin Gudang**, **Admin Absensi**, Staf Gudang, **Mandor / Kepala Produksi**, Direksi / Owner |
| **Penyusun** | Senior Product Manager & System Analyst |
| **Tanggal Efektif**| 4 Desember 2026 |
| **Changelog v1.4** | Menambahkan: (1) Migrasi dan ratifikasi resmi basis data ke PostgreSQL 16+ (ACID, MVCC, JSONB, GIN indexing, dan Check Constraints), (2) Tumpukan teknologi terpadu Laravel 11 + Inertia.js v2 + React 18/19 (TypeScript) + Shadcn UI (MIT), (3) Panduan kesiapan server dan deployment kontainer produksi ke `sidewa-vps` via Coolify Git-Ops. |
| **Changelog v1.5** | Merespons review PM (lihat `docs/REVIEW_PRD_Inventory_dan_Penggajian.md`) dan audit baliknya (`docs/REVIEW_BALIK_ATAS_REVIEW_PM.md`). **(1) Upah borongan masuk MVP** — tipe pegawai, tarif per operasi/ukuran, dan rekonsiliasi SPK (`KF-PAY-09`, `KF-INV-11`). **(2) Entitas SPK didefinisikan penuh** sebagai pengendali kebocoran kain. **(3) Celah kontrol ditutup** — Admin dilarang mengelola akun Direksi; `Super Admin` dihapus. **(4) Opname berbasis delta + blind count.** **(5) Metode valuasi persediaan (rata-rata bergerak) + lot/celup + panjang roll aktual.** **(6) Idempotency key wajib di seluruh mutasi.** **(7) Status kehadiran dipisah** dari ketepatan waktu. **(8) Persona Mandor ditambahkan.** **(9) Roadmap disusun ulang** — PDF & notifikasi lebih awal, spike parser CSV, UAT per sprint. **(10) §7.8 baru:** daftar keputusan bisnis yang wajib diputuskan sebelum Sprint 3. Rujukan silang ke dokumen ERD v1.1 dan spesifikasi use case diperbaiki. |
| **Changelog v1.6** | Penyesuaian PM (Des 2026). **(1) Gaji berbasis jenjang & grade dinamis:** Training Rp450rb, Ujicoba Rp750rb, Grade D–A Rp1.250rb–Rp1.550rb, nominal dapat diedit/ditambah dengan tanggal efektif. **(2) Tunjangan hadir Rp10.000/hari dan lembur Rp10.000/jam flat.** **(3) Tunjangan jabatan** PJ/SPV Rp100rb dan staf Rp50rb pada divisi Lane, Cutting, Persiapan, Maklun, Finishing (pro-rata). **(4) Potongan tidak masuk** `(gaji/26) + uang harian`; Sakit 3 hari berturut dihitung 1 hari. **(5) Kasbon dua metode:** cicil dan lunas. **(6) RBAC 6 peran:** tambah `ADMIN_GUDANG` dan `ADMIN_ABSENSI`. **(7) Tiga gudang** (kain, aksesoris, barang jadi) dengan saldo per gudang dan transfer tercatat. **(8) Satuan Pack/Rol/Pcs**, Meter tetap satuan dasar kain. **(9) Maklun** ditegaskan sebagai divisi internal jasa produksi (toll manufacturing). Upah borongan tetap berlaku untuk produksi (skema `CAMPURAN`). |
| **Changelog v1.7** | Implementasi awal aplikasi (Des 2026). Stack final memakai **Laravel 13.x / PHP 8.4 / Inertia v2 / React 18 TS / Tailwind 3**, karena Laravel 11–12 diblokir Composer akibat security advisory. Modul yang sudah berjalan: autentikasi username + RBAC 6 peran, dashboard, pegawai, jenjang/grade & tunjangan dinamis, presensi, payroll (draf → submit → approval Direksi), inventori tiga gudang + transfer, PO → penerimaan barang, SPK + hasil jahit + retur + rekonsiliasi, stock opname delta, pengiriman, dan audit trail otomatis. Database lokal SQLite; produksi tetap PostgreSQL 16+. |
| **Changelog v1.8** | Fase 2 menutup gap audit. **(1) Manajemen user** dengan Policy Admin≠Direksi, reset sandi wajib ganti, session timeout per peran. **(2) Idempotency** mutasi dokumen (payload/key) + 409/422. **(3) Kasbon CRUD** plafon 1× gaji pokok, cicilan maks 25%. **(4) Master tarif borongan** + output per operasi `POTONG/JAHIT/FINISHING/QC`. **(5) Konsumsi kain** default 2,5 m/pcs + override per SPK. **(6) PO approval** ambang Rp5.000.000. **(7) GR parsial + defect** dengan toleransi 5%. **(8) Void ≤24 jam** + jurnal balik. **(9) PDF** slip/PO/SPK/Surat Jalan. **(10) Impor CSV/XLSX presensi** + ekspor payroll/audit. **(11) Notifikasi in-app.** **(12) Read-only master** untuk peran berhak dan CRUD vendor/pelanggan. **(13) CI PostgreSQL 16** disiapkan. |

---

## 📑 Daftar Isi

- [1. Ringkasan Eksekutif & Penyelarasan Bisnis](#1-ringkasan-eksekutif--penyelarasan-bisnis)
  - [1.1 Latar Belakang & Data Titik Masalah (*Pain Points*)](#11-latar-belakang--data-titik-masalah-pain-points)
  - [1.2 Tujuan Sistem](#12-tujuan-sistem)
  - [1.3 Penyelarasan Sasaran Bisnis (*Business Objectives Alignment / OKR*)](#13-penyelarasan-sasaran-bisnis-business-objectives-alignment--okr)
  - [1.4 Batasan Ruang Lingkup (*Scope Boundaries*)](#14-batasan-ruang-lingkup-scope-boundaries)
- [2. Metrik Keberhasilan & Rencana Analitik (*Success Metrics & Analytics*)](#2-metrik-keberhasilan--rencana-analitik-success-metrics--analytics)
  - [2.1 Kerangka Metrik Keberhasilan (*Metrics Framework*)](#21-kerangka-metrik-keberhasilan-metrics-framework)
  - [2.2 Skema Pelacakan Event (*Event Tracking Plan*)](#22-skema-pelacakan-event-event-tracking-plan)
- [3. Profil Pengguna & Matriks Hak Akses (RBAC)](#3-profil-pengguna--matriks-hak-akses-rbac)
  - [3.1 Profil Pengguna Mendalam (*Enriched User Personas*)](#31-profil-pengguna-mendalam-enriched-user-personas)
  - [3.2 Matriks Hak Akses Definitif (*Definitive RBAC Matrix*)](#32-matriks-hak-akses-definitif-definitive-rbac-matrix)
- [4. Analisis Kebutuhan Fungsional Perangkat Lunak](#4-analisis-kebutuhan-fungsional-perangkat-lunak)
  - [4.1 Katalog & Matriks Kebutuhan Fungsional (*Functional Requirements Catalog*)](#41-katalog--matriks-kebutuhan-fungsional-functional-requirements-catalog)
  - [4.2 Analisis Penyelesaian Masalah Pekerjaan Riil Melalui Perangkat Lunak](#42-analisis-penyelesaian-masalah-pekerjaan-riil-melalui-perangkat-lunak)
  - [4.3 Spesifikasi Fungsional & Kriteria Penerimaan (*User Stories & BDD Acceptance Criteria*)](#43-spesifikasi-fungsional--kriteria-penerimaan-user-stories--bdd-acceptance-criteria)
    - [4.3.1 Modul Autentikasi, Keamanan & Akun](#431-modul-autentikasi-keamanan--akun)
    - [4.3.2 Modul Presensi & Penggajian Dinamis (Payroll)](#432-modul-presensi--penggajian-dinamis-payroll)
    - [4.3.3 Modul Manajemen Inventori & Gudang](#433-modul-manajemen-inventori--gudang)
    - [4.3.4 Modul Jejak Audit, Notifikasi & Laporan](#434-modul-jejak-audit-notifikasi--laporan)
- [5. Arsitektur Alur Bisnis & Rekayasa Sistem (*System Engineering & Concurrency*)](#5-arsitektur-alur-bisnis--rekayasa-sistem-system-engineering--concurrency)
  - [5.1 Diagram Logika Penggajian End-to-End](#51-diagram-logika-penggajian-end-to-end)
  - [5.2 Spesifikasi Penanganan Persaingan Data (*Concurrency & Race Condition Handling*)](#52-spesifikasi-penanganan-persaingan-data-concurrency--race-condition-handling)
  - [5.3 Arsitektur & Spesifikasi Tumpukan Teknologi (*Technology Stack Specification*)](#53-arsitektur--spesifikasi-tumpukan-teknologi-technology-stack-specification)
- [6. Standar Desain Antarmuka Global (*Global UI Standards*)](#6-standar-desain-antarmuka-global-global-ui-standards)
  - [6.1 Pedoman Tampilan Data Kosong (*Standard Empty States*)](#61-pedoman-tampilan-data-kosong-standard-empty-states)
  - [6.2 Standar Navigasi Tabel, Pencarian & Paginasi](#62-standar-navigasi-tabel-pencarian--paginasi)
  - [6.3 Panduan Tata Letak Antarmuka Kritis (*Wireframe Architecture Specifications*)](#63-panduan-tata-letak-antarmuka-kritis-wireframe-architecture-specifications)
- [7. Analisis Kebutuhan Non-Fungsional Perangkat Lunak (*Non-Functional Requirements Analysis*)](#7-analisis-kebutuhan-non-fungsional-perangkat-lunak-non-functional-requirements-analysis)
  - [7.1 Matriks Kalimat Harapan Kebutuhan Non-Fungsional (*Expectation Statements*)](#71-matriks-kalimat-harapan-kebutuhan-non-fungsional-expectation-statements)
  - [7.2 Keandalan, Ketersediaan & Pemeliharaan (*SLA & Reliability*)](#72-keandalan-ketersediaan--pemeliharaan-sla--reliability)
  - [7.3 Tolok Ukur Kinerja Sistem (*Performance Latency Benchmarks*)](#73-tolok-ukur-kinerja-sistem-performance-latency-benchmarks)
  - [7.4 Aksesibilitas & Kompatibilitas Peramban (*Accessibility & Browser Matrix*)](#74-aksesibilitas--kompatibilitas-peramban-accessibility--browser-matrix)
  - [7.5 Strategi Pencadangan & Pemulihan Bencana (*Backup & Disaster Recovery*)](#75-strategi-pencadangan--pemulihan-bencana-backup--disaster-recovery)
  - [7.6 Matriks Ketergantungan Awal & Prasyarat (*Dependencies & Prerequisites*)](#76-matriks-ketergantungan-awal--prasyarat-dependencies--prerequisites)
  - [7.7 Panduan Inisialisasi & Data Seeding Sistem (*Initial Setup Sequence*)](#77-panduan-inisialisasi--data-seeding-sistem-initial-setup-sequence)
- [8. Jadwal Rilis & Pembagian Sprint (*Implementation Roadmap*)](#8-jadwal-rilis--pembagian-sprint-implementation-roadmap)

---

## 1. Ringkasan Eksekutif & Penyelarasan Bisnis

### 1.1 Latar Belakang & Data Titik Masalah (*Pain Points*)
Operasional industri konveksi dan garmen skala menengah memiliki kompleksitas tinggi pada dua pilar inti: tenaga kerja dan rantai pasok material. Berdasarkan observasi lapangan dan studi kasus operasional:
1. **Rekonsiliasi Penggajian yang Tidak Efisien:** Rekonsiliasi kehadiran dan penghitungan gaji bulanan memakan waktu **3 hingga 5 hari kerja per siklus**, akibat pencocokan manual antara log mesin fingerprint mentah, form izin kertas, buku catatan jam lembur, dan formula denda poin kedisiplinan. Human error dalam kalkulasi lembur dan potongan denda mencapai ±4% dari total transaksi payroll bulanan.
2. **Kebocoran & Ketidakjelasan Valuasi Inventori:** Dalam 6 bulan terakhir operasional konveksi konvensional, tercatat rata-rata **10–15 kasus selisih stok bahan kain** dengan estimasi kerugian material mencapai Rp15.000.000–Rp25.000.000 yang baru teridentifikasi di akhir tahun karena pencatatan mutasi bahan baku dan hasil jahit dilakukan di buku terpisah tanpa mekanisme *Maker-Checker*.
3. **Keterlambatan Administrasi Dokumen:** Pembuatan Purchase Order (PO), Surat Perintah Kerja (SPK) potong/jahit, dan Surat Jalan dilakukan via template spreadsheet mandiri yang memakan waktu 20–30 menit per dokumen serta rentan terhadap kesalahan penomoran ganda.

### 1.2 Tujuan Sistem
- Membangun aplikasi web operasional terpusat untuk otomatisasi kalkulasi gaji dinamis, manajemen inventori bahan baku kain dan barang jadi kemeja, serta penerbitan dokumen operasional resmi.
- Menghilangkan celah kecurangan (*fraud*) inventori melalui penerapan kontrol verifikasi berjenjang (*Maker-Checker*) pada proses *stock opname* dan otorisasi gaji.
- Menyediakan visibilitas eksekutif *real-time* kepada Direksi mengenai valuasi aset gudang yang mengendap dan tren beban pengeluaran gaji.

### 1.3 Penyelarasan Sasaran Bisnis (*Business Objectives Alignment / OKR*)

| Sasaran Strategis Bisnis | Inisiatif Fitur Sistem | Target Kuantitatif (3 Bulan Pasca Go-Live) |
| :--- | :--- | :--- |
| **Efisiensi Siklus Payroll** | Ingestion CSV log presensi, kalkulasi denda poin dinamis, dan approval digital satu pintu | Memangkas durasi penggajian dari 3–5 hari menjadi **≤ 2 jam** |
| **Akurasi & Integritas Inventori** | Validasi stok negatif (*hard block*), konversi multi-satuan, dan persetujuan selisih opname Direksi | Menekan tingkat selisih stok fisik vs sistem menjadi **≤ 1% per siklus opname** |
| **Kecepatan Layanan Logistik** | Generator PDF otomatis berstandar cetak untuk PO, SPK, dan Surat Jalan pengiriman | Memangkas waktu penerbitan dokumen resmi dari ~25 menit menjadi **≤ 3 menit** |
| **Mitigasi Kecurangan & Human Error** | Audit Trail Log permanen, validasi periode anti-duplikasi, dan mekanisme jurnal balik *Void* | 0 kasus duplikasi pembayaran gaji dan 100% riwayat mutasi dapat diaudit |

### 1.4 Batasan Ruang Lingkup (Scope Boundaries)
- **In-Scope (Fase 1 / MVP):**
  - Autentikasi terpusat, pengamanan akun (lockout, rate limiting), dan RBAC 6 peran (Admin, Admin Gudang, Admin Absensi, Staf Gudang, **Mandor**, Direksi).
  - Master Jadwal Kerja (jam masuk/pulang standar, toleransi keterlambatan, batas Terlambat Tk-1) yang dapat disetel per divisi, **beserta Kalender Kerja** (libur nasional, cuti bersama, Minggu lembur).
  - Ingestion data presensi via upload file CSV/Excel dengan fitur **Column Mapping fleksibel & Template Profil Mesin**, termasuk pilihan format tanggal (dd/mm vs mm/dd).
  - Koreksi manual status kehadiran (Izin, Sakit, Alpa, Dinas Luar) dan input jam lembur terverifikasi, dengan **pemisahan status kehadiran dan status ketepatan waktu**.
  - **Upah borongan (piece-rate)**: tipe skema bayar per pegawai (Bulanan/Harian/Borongan/Campuran), master tarif per operasi × model × ukuran, dan konversi hasil SPK menjadi upah.
  - Penggajian dinamis berbasis **master jenjang & grade** (Training/Ujicoba/Lanjutan, Grade A–D) yang nominalnya dapat diedit/ditambah dengan riwayat tanggal efektif, master poin potongan, tunjangan jabatan, dan komponen tunjangan/potongan.
  - **Modul kasbon**: plafon pinjaman, metode pelunasan **cicil** (potong payroll bertahap), **lunas** (potong payroll sekaligus), dan **manual** (di luar payroll); pembayaran di luar payroll (tunai/transfer, sebagian atau lunas) dapat dicatat untuk semua kasbon aktif; koreksi pokok/cicilan dan pembatalan tercatat sebagai mutasi append-only, bukan menimpa data; saldo berjalan dan pembawaan sisa hutang antar periode.
  - **Tunjangan hadir Rp10.000/hari**, **lembur Rp10.000/jam flat**, dan **tunjangan jabatan** PJ/SPV Rp100.000 serta staf Rp50.000 per bulan (pro-rata) untuk divisi Lane, Cutting, Persiapan, Maklun, dan Finishing.
  - **Potongan ketidakhadiran**: `(gaji pokok / 26) + uang harian` per hari; Alpa & Izin dipotong penuh, Sakit 3 hari berturut-turut dihitung 1 hari, dengan opsi override custom point bercatatan audit.
  - Validasi periode penggajian anti-duplikasi (termasuk antar draf) dan alur persetujuan (*approval*) draf gaji oleh Direksi, dengan **ringkasan varians perubahan dibanding periode sebelumnya**.
  - Master barang dengan **konversi multi-satuan (*Unit Conversion*)** — satuan Pack/Rol/Pcs, Meter tetap satuan dasar kain — **pelacakan lot/celup dan panjang roll aktual**, serta **metode valuasi persediaan (rata-rata bergerak)**.
  - **Tiga gudang terpisah** (kain, aksesoris, barang jadi) dengan saldo per gudang, **transfer stok antar gudang** yang tercatat di ledger, dan opname per gudang.
  - Master vendor dan master pelanggan/klien; **Surat Jalan terhubung ke Master Pelanggan**.
  - **Entitas Surat Perintah Kerja (SPK)**: model, target pcs per ukuran, kain teralokasi, penjahit, tenggat, status, serta alur retur sisa kain dan **rekonsiliasi selisih kain vs hasil jahit**.
  - Alur pengadaan bahan baku berbasis Purchase Order (PO) dengan **ambang persetujuan Direksi** dan penerimaan fisik (*Goods Receipt*) dengan dukungan penerimaan parsial (*partial fulfillment*) serta **toleransi kelebihan/kekurangan kirim**.
  - Mutasi keluar bahan baku (berdasarkan SPK) dan masuk barang jadi (good vs reject) dengan **validasi stok negatif (*hard block*)** serta **jalur darurat penerimaan segera** yang tercatat.
  - Pencatatan pengiriman barang jadi ke pelanggan dengan penerbitan Surat Jalan.
  - Mekanisme pembatalan transaksi (*Void*) dalam batas waktu 24 jam dengan pencatatan jurnal balik (*reverse entry*), termasuk aturan void untuk penerimaan dan pengiriman.
  - Penyesuaian stok (*Stock Opname*) dengan **posting delta berbasis snapshot** dan **blind count**, serta alur persetujuan Direksi.
  - Audit Trail Viewer (`US-AUDIT-01`) dan Notifikasi In-App (`US-NOTIF-01`), termasuk pencatatan **ekspor data dan pembacaan data gaji**.
  - Generator PDF resmi: PO Vendor, Surat Jalan, SPK Potong/Jahit, dan Slip Gaji Karyawan.
  - Dashboard analitik untuk Direksi & Admin.

- **Out-of-Scope (Fase 1 — Ditangguhkan ke Fase 2 atau Sistem Eksternal):**
  - Integrasi soket/API langsung secara *real-time* ke perangkat keras mesin fingerprint (menggunakan metode CSV pada MVP).
  - Modul akuntansi buku besar (*General Ledger*) dan integrasi perpajakan otomatis (PPh 21).
  - **Pesanan pelanggan (Sales Order)** dan manajemen piutang/invoice — pada MVP, Surat Jalan merujuk langsung ke Master Pelanggan tanpa dokumen pesanan. *(Keputusan: FK pelanggan saja.)*
  - Modul otomatisasi *Bill of Materials* (BOM) dengan perhitungan persentase susut kain (*wastage percentage*) — MVP memakai **konsumsi standar per SPK**, bukan BOM penuh.
  - Dukungan multi-cabang (arsitektur tetap untuk **1 lokasi pabrik dengan 3 gudang internal**; bukan multi-cabang/multi-perusahaan).
  - Transaksi mata uang asing (hanya mendukung mata uang Rupiah / IDR).
  - Aplikasi mobile native (iOS / Android); aplikasi beroperasi sebagai responsive web application **yang tetap wajib nyaman dipakai di ponsel** untuk modul gudang.
  - Pengiriman otomatis notifikasi slip gaji via WhatsApp Gateway / SMS API.
  - Dukungan multi-bahasa / i18n (antarmuka beroperasi eksklusif dalam Bahasa Indonesia).

---

## 2. Metrik Keberhasilan & Rencana Analitik (*Success Metrics & Analytics*)

### 2.1 Kerangka Metrik Keberhasilan (Metrics Framework)

```
[North Star Metric]
Waktu Siklus Penggajian Bulanan: Upload Log CSV s/d Slip Gaji Disetujui & Terbit
Baseline Manual: 3–5 Hari Kerja | Target MVP: ≤ 4 Jam | Target 3 Bulan: ≤ 2 Jam
```

#### A. Primary Metrics (Lagging Indicators)
1. **Waktu Rekonsiliasi Payroll Bulanan:** Timestamp status `DRAFT` dibuat hingga status `APPROVED` oleh Direksi. Target: ≤ 2 jam.
2. **Tingkat Selisih Fisik Inventori (Discrepancy Rate):** $\frac{\sum |\text{Stok Fisik} - \text{Stok Sistem}|}{\sum \text{Total Kuantitas Item}} \times 100\%$. Target: ≤ 1.0% per sesi opname bulanan.
3. **Durasi Pembuatan Dokumen Operasional:** Waktu dari membuka form hingga file PDF berhasil di-generate. Target: ≤ 3 menit per dokumen.
4. **Tingkat Kesalahan Transaksi Inventori (Void Rate):** Rasio transaksi yang dibatalkan (*voided*) terhadap total transaksi mutasi. Target: ≤ 2% per bulan.

#### B. Leading Indicators (Weekly Operational Tracking)
1. **Tingkat Adopsi Pengguna (DAU Rate):** $\ge 85\%$ dari total staf terdaftar aktif login pada hari kerja aktif.
2. **Tingkat Keberhasilan Import CSV Presensi:** $\ge 95\%$ baris data berhasil di-parse tanpa kesalahan format pada percobaan pertama.
3. **Rasio PIN Tidak Terpetakan (Unmapped PIN Rate):** $\le 2\%$ dari total baris presensi bulanan yang memerlukan intervensi pemetaan manual.
4. **Task Completion Rate Gudang:** $\ge 98\%$ mutasi barang masuk/keluar berhasil disimpan tanpa mengalami *validation error* berulang.

#### C. Guardrail Metrics (Batas Keamanan Sistem)
1. **Latensi Respon Halaman (P95 Latency):** Tidak boleh melebihi 2.0 detik pada kondisi beban kerja operasional normal.
2. **Frekuensi Transaksi Void:** Maksimal 5 transaksi void per minggu. Jika melebihi batas ini, sistem memicu peringatan untuk evaluasi SOP gudang.
3. **Integritas Saldo Stok:** 0 toleransi terhadap nilai stok negatif di seluruh tabel database.

### 2.2 Skema Pelacakan Event (*Event Tracking Plan*)

Sistem mengimplementasikan event logger internal untuk mengukur kinerja alur kerja:

| Nama Event | Pemicu (Trigger) | Properti Payload Event |
| :--- | :--- | :--- |
| `auth_login_success` | Pengguna berhasil login | `user_id`, `role`, `ip_address`, `client_agent` |
| `auth_login_failed` | Gagal login (sandi/user salah) | `attempted_username`, `ip_address`, `failure_count` |
| `attendance_csv_uploaded` | File log presensi diupload | `file_name`, `file_size_kb`, `total_rows`, `template_id` |
| `attendance_import_processed` | Selesai memproses parsing log | `success_rows`, `failed_rows`, `unmapped_pins`, `duration_ms` |
| `attendance_status_corrected` | Admin mengoreksi kehadiran | `employee_id`, `date`, `previous_status`, `new_status`, `reason` |
| `payroll_draft_generated` | Kalkulasi draf gaji selesai | `period_start`, `period_end`, `employee_count`, `total_net_payroll` |
| `payroll_approval_submitted` | Draf gaji dikirim ke Direksi | `payroll_id`, `submitted_by`, `total_employees`, `total_amount` |
| `payroll_reviewed` | Direksi Approve / Reject | `payroll_id`, `decision` (APPROVED/REJECTED), `turnaround_time_mins` |
| `stock_mutation_saved` | Mutasi bahan/barang disimpan | `mutation_type` (IN/OUT), `sku`, `qty_base_unit`, `reference_no` |
| `goods_receipt_completed` | Penerimaan barang dari PO disimpan | `po_id`, `vendor_id`, `is_partial` (true/false), `received_items_count` |
| `goods_dispatch_shipped` | Barang jadi dikirim ke pelanggan | `dispatch_id`, `customer_id`, `total_pcs`, `courier_name` |
| `transaction_voided` | Transaksi inventori dibatalkan | `transaction_id`, `transaction_type`, `elapsed_hours`, `reason` |
| `stock_opname_approved` | Penyesuaian stok disetujui | `opname_id`, `total_discrepancy_qty`, `discrepancy_valuation_idr` |
| `pdf_document_exported` | Dokumen resmi di-generate | `document_type` (PO/SJ/SPK/SLIP), `generation_time_ms` |

---

## 3. Profil Pengguna & Matriks Hak Akses (RBAC)

### 3.1 Profil Pengguna Mendalam (*Enriched User Personas*)

#### 1. Maya — Admin Operasional & HR-Purchasing
- **Profil Demografis:** Usia 28 tahun, Sarjana Manajemen, fasih menggunakan komputer, terbiasa bekerja dengan spreadsheet dan aplikasi web.
- **Tanggung Jawab:** Mengelola master data pegawai, memvalidasi kehadiran harian, menghitung payroll bulanan, menerbitkan PO bahan ke vendor, dan menyiapkan slip gaji.
- **Titik Frustrasi:** Menghabiskan waktu 4 hari setiap akhir bulan untuk mencocokkan kartu lembur kertas dengan data fingerprint; sering diprotes penjahit jika potongan denda keterlambatan salah hitung.
- **Implikasi UX/UI:** Butuh alur kerja ringkas dengan antarmuka tabel interaktif, filter multi-kolom yang cepat, shortcut keyboard untuk koreksi kehadiran massal (*bulk edit*), serta validasi otomatis saat membuat draf gaji.

#### 2. Pak Joko — Koordinator Staf Gudang Lapangan
- **Profil Demografis:** Usia 46 tahun, lulusan SMA, masa kerja 12 tahun di konveksi. Menggunakan smartphone Android standar, mengoperasikan komputer gudang atau tablet dengan pencahayaan ruangan gudang yang dinamis.
- **Tanggung Jawab:** Menghitung fisik gulungan kain dari vendor yang datang, mengeluarkan bahan kain ke tim pemotong/penjahit berdasarkan nomor SPK, mencatat masuknya kemeja jadi, dan melakukan opname fisik berkala.
- **Titik Frustrasi:** Sering disalahkan ketika terjadi selisih stok kain; kesulitan jika sistem mengharuskan input form yang terlalu panjang dan rumit dengan teks kecil.
- **Implikasi UX/UI:** Antarmuka modul gudang harus berorientasi operasional taktis: font ukuran minimal 14px, kontras tinggi, tombol aksi besar (*touch-friendly* min 44x44px), konversi otomatis Roll ke Meter di layar, serta pesan kesalahan yang jelas dan tidak teknis.

#### 3. Pak Hendra — Direksi / Pemilik Bisnis Konveksi
- **Profil Demografis:** Usia 52 tahun, pengusaha konveksi, mobilitas tinggi, mengakses aplikasi melalui laptop tipis atau tablet browser saat berada di luar workshop.
- **Tanggung Jawab:** Menyetujui pengeluaran modal kerja (anggaran gaji bulanan dan pembelian bahan kain partai besar), memastikan tidak ada kebocoran inventori, dan memantau kesehatan margin operasional.
- **Titik Frustrasi:** Tidak mengetahui nilai pasti aset kain yang mengendap di gudang; lambat mendapatkan laporan rekapitulasi gaji bulanan; khawatir menandatangani cek pembayaran gaji jika rincian lembur dan denda tidak transparan.
- **Implikasi UX/UI:** Tampilan dashboard eksekutif berbasis kartu KPI visual, perbandingan persentase bulanan instan, daftar persetujuan (*Pending Approval Queue*) satu klik lengkap dengan lembar rincian audit sebelum tombol "Approve" ditekan.

#### 4. Bu Rina — Mandor / Kepala Produksi *(baru di v1.5)*
- **Profil Demografis:** Usia 38 tahun, lulusan SMK Tata Busana, 9 tahun menjadi penjahit senior sebelum diangkat menjadi mandor. Terbiasa memegang tablet gudang dan mencatat produksi di papan tulis.
- **Tanggung Jawab:** Menerima SPK dari Admin, membagi pekerjaan ke penjahit, mencatat hasil jahit per ukuran (lolos QC vs reject), mengusulkan jam lembur anggota timnya, dan mengembalikan sisa kain ke gudang.
- **Titik Frustrasi:** Harus mencatat lembur anak buahnya di kertas lalu diserahkan ke Admin, sehingga sering hilang atau salah ketik; tidak tahu sisa kain dari SPK sebelumnya masih ada atau tidak; dituduh kehilangan kain padahal sisa potongan menumpuk di meja jahit.
- **Implikasi UX/UI:** Form SPK dengan input matriks ukuran (size run) dalam satu layar; tombol besar untuk mencatat hasil jahit; riwayat sisa kain per SPK terlihat jelas; input usulan lembur per anggota tim dengan satu kali simpan. Modul ini **wajib dapat dioperasikan dari ponsel**.

### 3.2 Matriks Hak Akses Definitif (*Definitive RBAC Matrix*)

> **Implementasi RBAC (v1.6):** peran disimpan lewat `spatie/laravel-permission` (tabel `roles`,
> `model_has_roles`), **bukan** kolom `users.role`. Enam peran: `ADMIN`, `ADMIN_GUDANG`,
> `ADMIN_ABSENSI`, `GUDANG`, `MANDOR`, `DIREKSI`. Jabatan kerja (Penjahit, Pemotong, Finisher)
> berada di tabel terpisah `job_roles` dan **tidak** memberi hak akses sistem.

| Modul & Hak Fungsional | ADMIN | ADMIN_GUDANG | ADMIN_ABSENSI | GUDANG | MANDOR | DIREKSI | Keterangan Aturan Kontrol |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Autentikasi & Profil Sendiri** | Full | Full | Full | Full | Full | Full | Seluruh user terdaftar |
| **Manajemen Akun User** | **CRUD (kecuali Direksi)** | No | No | No | No | Self-service | Admin dilarang membuat, menonaktifkan, atau mereset sandi akun Direksi |
| **Master Pegawai, Jabatan, Divisi & Jadwal** | **CRUD** | Read | Read | No | Read | Read | Admin mengelola data kepegawaian |
| **Master Jenjang, Grade & Riwayat Gaji** | **CRUD** | No | No | No | No | Read | Nominal dapat diedit/ditambah dengan `effective_date` |
| **Master Tunjangan Jabatan** | **CRUD** | No | No | No | Read | Read | PJ/SPV Rp100rb; staf Rp50rb per divisi |
| **Master Komponen Gaji & Aturan Poin** | **CRUD** | No | No | No | No | Read | Admin mengonfigurasi skema denda |
| **Kelola Tarif Borongan (Piece-Rate)** | **CRUD** | No | No | No | Read | Read | Mandor melihat tarif timnya |
| **Kalender Kerja (Libur/Cuti Bersama)** | **CRUD** | No | Read | No | No | Read | Dasar pengecualian evaluasi Alpa |
| **Upload Log CSV Presensi & Mapping** | Create, Read, Update | No | **Create, Read, Update** | No | No | Read | Admin Absensi mengunggah & memetakan kolom |
| **Koreksi Kehadiran (Izin/Sakit/Alpa)** | Create, Read, Update | No | **Create, Read, Update** | No | No | Read | Sebelum draf disubmit ke Direksi |
| **Override Custom Point Kehadiran** | Create, Read, Update | No | **Create, Read, Update** | No | No | Read | Wajib catatan + audit trail |
| **Usulan Jam Lembur Tim** | Read, **Verify** | No | **Read, Verify** | No | **Create, Read (tim sendiri)** | Read | Mandor mengusulkan, Admin Absensi memverifikasi |
| **Kelola Kasbon (Pinjaman)** | **CRUD (plafon & cicilan)** | No | No | No | Read (tim) | Read | Metode `CICIL`/`LUNAS`; sisa hutang dibawa ke periode depan |
| **Kalkulasi & Submit Draf Penggajian** | **Create, Read, Update** | No | No | No | No | Read | Admin menyusun draf (Maker) |
| **Otorisasi / Approval Gaji** | No | No | No | No | No | **Approve / Reject** | Kewenangan mutlak Direksi (Checker) |
| **Cetak & Download Slip Gaji (PDF)** | Read, Export | No | No | No | No | Read, Export | Terbuka setelah status `APPROVED` |
| **Master Barang, Satuan, Konversi & Gudang** | **CRUD** | **CRUD** | No | Read | Read | Read | Admin Gudang mengelola katalog & gudang |
| **Master Vendor & Master Pelanggan** | **CRUD** | **CRUD** | No | Read | No | Read | Admin Gudang mengelola relasi mitra |
| **Pembuatan Purchase Order (PO)** | Create, Read, Update | **Create, Read, Update** | No | Read | No | Read | Dua admin dapat membuat PO |
| **Persetujuan PO di Atas Ambang** | No | No | No | No | No | **Approve / Reject** | Ambang nilai ditetapkan Direksi (§7.8) |
| **Penerimaan Barang (Goods Receipt)** | Read | **Create, Read, Update** | No | **Create, Read, Update** | Read | Read | Wajib memilih gudang tujuan |
| **Transfer Stok Antar Gudang** | Create, Read | **Create, Read** | No | Read | No | Read | Ledger `TRANSFER_OUT`/`TRANSFER_IN`; idempoten |
| **Penerbitan SPK Produksi** | **CRUD** | Read | No | Read | Read | Read | Admin menerbitkan perintah kerja |
| **Pencatatan Hasil Jahit (SPK Output)** | Read | Read | No | **Create, Read** | **Create, Read (tim sendiri)** | Read | Good vs reject per ukuran |
| **Mutasi Keluar Bahan (Berdasarkan SPK)** | Read | **Create, Read** | No | **Create, Read** | Read | Read | Dari gudang kain; stok per gudang |
| **Retur Sisa Kain dari SPK** | Read | **Create, Read** | No | **Create, Read** | **Create, Read (tim sendiri)** | Read | Dasar rekonsiliasi selisih kain |
| **Pengiriman Barang Jadi (Surat Jalan)** | Create, Read, Export | **Create, Read, Export** | No | **Create, Read, Export** | No | Read | Dari gudang barang jadi |
| **Eksekusi Pembatalan Transaksi (Void)** | **Execute (≤24 Jam)** | No | No | No | No | **Execute / Audit** | Wajib alasan; auto jurnal balik; notifikasi Direksi |
| **Input Draf Stock Opname Fisik** | Read | **Create, Read** | No | **Create, Read** | No | Read | Per gudang; blind count |
| **Otorisasi Stock Opname** | No | No | No | No | No | **Approve / Reject** | Stok resmi hanya berubah via Direksi |
| **Audit Trail Log Viewer** | Read, Export | No | No | No | No | Read, Export | Memantau seluruh perubahan data |
| **Dashboard Eksekutif (Valuasi & Gaji)** | Limited (Stok & PO) | Limited (Stok & PO) | Limited (Absensi) | No | Limited (Produksi) | **Full** | Widget finansial eksklusif Direksi |

**Aturan tambahan penegakan (v1.6):**
1. Admin **tidak boleh** mengelola akun ber-peran Direksi — dicek via `Policy`, bukan hanya menu.
2. Approval gaji & opname oleh Direksi mewajibkan **konfirmasi ulang sandi** pada sesi yang sama.
3. Setiap pembacaan massal data gaji (`payroll_items`) dan setiap ekspor (Excel/PDF) dicatat ke
   `audit_trail_logs` dengan aksi `VIEW_SALARY` / `EXPORT`.
4. `ADMIN_ABSENSI` **tidak memiliki akses** ke `payroll_items`, slip gaji, jenjang/grade, atau
   nominal upah; `ADMIN_GUDANG` tidak memiliki akses gaji sama sekali.

---

## 4. Analisis Kebutuhan Fungsional Perangkat Lunak

Bagian ini menjelaskan secara rinci dan terstruktur **apa yang harus dilakukan oleh perangkat lunak dalam rangka menyelesaikan masalah pekerjaan operasional konveksi**. Analisis ini memetakan setiap tantangan operasional riil ke dalam kapabilitas fungsional spesifik sistem—mencakup deskripsi fungsi teknis, masukan (*input*), proses komputasi dan validasi, luaran (*output*), serta tingkat kepentingan implementasi (*Must Have* untuk MVP dan *Should Have* untuk pelengkap).

### 4.1 Katalog & Matriks Kebutuhan Fungsional (Functional Requirements Catalog)

| Kode KF | Nama Kebutuhan Fungsional | Masalah Pekerjaan yang Diselesaikan | Apa yang Harus Dilakukan Perangkat Lunak | Masukan (Input) | Proses Sistem (Validasi & Komputasi) | Luaran (Output) | Prioritas |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **KF-AUTH-01** | Otentikasi & Pengelolaan Sesi | Akses tidak sah ke data penggajian dan persediaan konveksi | Memverifikasi identitas pengguna, mengenkripsi sandi, dan membatasi sesi login berdasarkan peran. | Username, Password | Verifikasi hash Bcrypt; evaluasi counter gagal (kunci akun 15 menit jika 5x gagal); buat HttpOnly cookie sesi. | Token sesi aktif, halaman dashboard sesuai peran. | **Must Have** |
| **KF-AUTH-02** | Manajemen Pengguna & Reset Sandi | Kesulitan mengatur wewenang staf dan mereset akun karyawan | Menyediakan antarmuka bagi Admin untuk menambah, menonaktifkan pengguna, dan mereset password sementara — **dengan larangan tegas atas akun ber-peran Direksi**. | Profil user (Nama, Username, Peran, Password) | Validasi keunikan username; aturan sandi min 8 karakter (huruf besar, kecil, angka); flag `must_change_password`; **Policy `manageUser` menolak target ber-peran `DIREKSI` (HTTP 403)**; perubahan peran dicatat ke audit trail. | Akun pengguna baru tersimpan; notifikasi status berhasil. | **Must Have** |
| **KF-AUTH-03** | Penampil Jejak Audit (Audit Trail) | Sulit membuktikan pelaku perubahan data saat terjadi selisih stok atau gaji | Mencatat setiap aksi `CREATE`, `UPDATE`, `DELETE`, `APPROVE`, `REJECT`, `VOID`, **`EXPORT`**, dan **`VIEW_SALARY`** ke tabel permanen yang tidak dapat dimanipulasi (*append-only*). | Filter (rentang tanggal, modul, username, aksi) | Eksekusi query filter log; format JSON *old value* vs *new value*; **immutability ditegakkan trigger PostgreSQL** (deny UPDATE/DELETE). | Tampilan tabel log kronologis, berkas unduhan `.xlsx`. | **Must Have** |
| **KF-PAY-01** | Manajemen Pegawai, Jenjang & Grade Gaji | Standar upah berubah seiring waktu tanpa histori yang jelas, dan tidak ada penanda tahap kepegawaian | Mendaftarkan pegawai beserta **skema bayar (Bulanan/Harian/Borongan/Campuran)**, **status kepegawaian (Training/Ujicoba/Lanjutan)**, **jenjang/grade gaji dinamis**, PIN fingerprint, dan riwayat gaji efektif. | NIP, Nama, Divisi/Jabatan, Jadwal, PIN Finger, Skema Bayar, Jenjang/Grade, Tanggal Masuk/Keluar | Cek keunikan NIP & PIN; resolusi gaji dari `salary_levels` + `salary_level_histories` (nominal dapat diedit/ditambah); simpan perubahan ke `employee_salary_histories` dengan `effective_date`; status hanya label, nominal tetap dari master; `termination_date` menjadi dasar pro-rata. | Profil pegawai aktif, riwayat jenjang/grade & gaji tersimpan. | **Must Have** |
| **KF-PAY-02** | Pengaturan Jadwal Kerja, Shift & Kalender | Ketidakjelasan batas keterlambatan, jam kerja harian, dan hari libur sehingga pegawai yang libur dihitung Alpa | Mengonfigurasi jam masuk, jam pulang, toleransi (*grace period*), batas Terlambat Tk-1, hari kerja aktif per departemen, **serta kalender libur nasional/cuti bersama**. | Nama Jadwal, Jam Masuk, Jam Pulang, Toleransi, Batas Tk-1, Hari Aktif, Tanggal Libur | Validasi Jam Pulang > Jam Masuk; pemetaan jadwal ke pegawai; tanggal `day_type = LIBUR` dikecualikan dari evaluasi Alpa. | Profil jadwal & kalender kerja aktif tersimpan. | **Must Have** |
| **KF-PAY-03** | Konfigurasi Aturan Denda Poin & Komponen | Skema denda kedisiplinan dan tunjangan masih dicatat di kertas manual tanpa tabel keputusan | Mengelola **tabel keputusan** pelanggaran keterlambatan: kode, jenis, bobot poin, apakah membatalkan tunjangan hadir, dan tanggal efektif — beserta tarif Rp/poin, tunjangan hadir harian, tarif lembur flat, pembagi hari absen, dan rasio sakit. | Kode & jenis pelanggaran, Bobot poin, Flag pembatal tunjangan, Tarif Rp/Poin, Tunjangan Hadir (Rp/hari), Tarif Lembur (Rp/jam), Pembagi Absen (26), Rasio Sakit (3) | Validasi seluruh angka $\ge 0$; simpan bertanggal efektif; pembaruan parameter formula gaji dinamis; tarif lembur flat menggantikan pengali 1,5×/2,0×. | Parameter kalkulasi payroll tersimpan & dapat diaudit per periode. | **Must Have** |
| **KF-PAY-04** | Ingestion & Mapping Log CSV Presensi | Pencocokan manual ratusan log scan fingerprint memakan waktu 3-5 hari | Mengunggah file CSV log mesin fingerprint, memetakan kolom secara fleksibel, dan memfilter scan ganda $\le 5$ menit. | Berkas `.csv`/`.xlsx` (maks 10 MB), pemetaan kolom PIN & Datetime | Validasi format file; deduplikasi scan dalam jendela 5 menit; pencocokan PIN ke master pegawai; pengalihan PIN tak dikenal ke tabel unmapped. | Rekap kehadiran mentah (Check-In & Check-Out) terkomputasi. | **Must Have** |
| **KF-PAY-05** | Koreksi Kehadiran & Input Lembur | Mesin fingerprint tidak mencatat alasan izin, sakit, atau tugas lembur mandor | Menyediakan antarmuka koreksi **status kehadiran** (Alpa $\rightarrow$ Izin/Sakit/Dinas Luar) terpisah dari **status ketepatan waktu**, pencatatan jam lembur terverifikasi berjenjang (usulan Mandor → verifikasi Admin Absensi), serta **override custom point**. | Tanggal, ID Pegawai, Status Kehadiran Baru, Jam Lembur, No. SPK, Pengusul, Custom Point, Catatan Override | Validasi bahwa periode belum `APPROVED`; hitung ulang poin denda & hari absen efektif; **Alpa & Izin dipotong penuh, Sakit 3 hari berturut dihitung 1 hari**; override custom point wajib bercatatan dan tercatat audit; status telat tetap memakai poin dan tidak membatalkan hak hadir kecuali `penalty_rules.affects_attendance_allowance = TRUE`. | Status kehadiran terkoreksi, jam lembur & hari absen efektif tersimpan. | **Must Have** |
| **KF-PAY-06** | Kalkulasi Otomatis Draf Payroll | Kesalahan hitung manual gaji borongan/harian dan risiko duplikasi periode | Menghitung otomatis gaji bersih seluruh pegawai berdasarkan formula dinamis **per skema bayar**, dan memvalidasi tidak ada overlap periode. | Pilihan rentang tanggal periode penggajian | Pengecekan overlap periode terhadap seluruh draf/submitted/approved/paid; resolusi gaji dari jenjang/grade + riwayat efektif; `tunjangan_hadir = hari HADIR × Rp10.000`; `lembur = jam terverifikasi × Rp10.000`; `tunjangan_jabatan = rate divisi/level × hari aktif / hari kerja`; `potongan_absen = hari_absen_efektif × ((gaji/26) + Rp10.000)`; `denda_telat = poin × tarif`; `kasbon` sesuai metode `CICIL`/`LUNAS`; `BORONGAN = Σ(pcs × tarif)`; `CAMPURAN = pokok grade + borongan`. Gaji bersih boleh negatif; `take_home_pay = GREATEST(0)`, sisa menjadi `carry_forward_debt`. | Lembar draf penggajian (`DRAFT` / `SUBMITTED_FOR_APPROVAL`). | **Must Have** |
| **KF-PAY-07** | Otorisasi / Approval Gaji Direksi | Direksi menandatangani pembayaran tanpa rincian audit yang transparan | Memberikan hak otorisasi tunggal bagi Direksi untuk menyetujui (*Approve*) atau menolak (*Reject*) draf gaji, disertai penguncian data dan **ringkasan varians dibanding periode sebelumnya**. | Keputusan (Approve/Reject), Catatan Alasan (jika Reject), Idempotency Key, Konfirmasi Sandi Ulang | Validasi Idempotency Key **di tabel `idempotency_keys`** (bukan hanya cek status); tampilkan varians: pegawai baru/keluar, perubahan jenjang/grade, selisih tunjangan jabatan, potongan absen, dan gaji per pegawai vs periode lalu; update `APPROVED` (immutable) atau `DRAFT` (jika reject). | Status draf terkunci, aktivasi cetak slip gaji, notifikasi. | **Must Have** |
| **KF-PAY-08** | Generator Slip Gaji Resmi (PDF) | Pembuatan slip gaji satu per satu via Word/Excel lambat dan tidak standar | Men-generate dokumen slip gaji individual atau massal berformat PDF siap cetak dengan kop surat konveksi resmi. | ID Periode Payroll, ID Pegawai (opsional untuk single) | Ekstraksi rincian gaji; kompilasi template HTML/CSS ke PDF; pembuatan Signed Temporary URL 60 menit; **bulk > 50 slip diproses via Queue**. | Berkas dokumen PDF Slip Gaji terunduh. | **Must Have** |
| **KF-PAY-09** | **Upah Borongan (Piece-Rate), Tunjangan Jabatan & Kasbon** *(diperluas v1.6)* | Penjahit dan pemotong dibayar per pcs; tunjangan jabatan dan kasbon belum punya model data | Menyediakan master tarif borongan per operasi × model × ukuran, tunjangan jabatan per divisi/level, serta modul kasbon berplafon dengan metode **cicil** dan **lunas**. | Operasi (Potong/Jahit/Finishing/QC), SKU/Model, Ukuran, Tarif/pcs, Tarif Potongan Reject; Divisi, Level (PJ/SPV/Staf); Pokok Pinjaman, Metode Pembayaran, Cicilan, Plafon | Ambil tarif dengan `effective_date` terbaru ≤ akhir periode; `upah = Σ(qty_good × tarif) − Σ(qty_reject × tarif_reject)`; `tunjangan_jabatan` = rate divisi/level × pro-rata hari aktif; `CICIL` memotong cicilan, `LUNAS` memotong seluruh `outstanding_balance` pada payroll berikutnya; sisa hutang gaji negatif dibawa ke periode berikutnya. | Baris upah borongan, tunjangan jabatan, dan saldo kasbon pada `payroll_items`. | **Must Have** |
| **KF-INV-01** | Master Barang, Konversi Multi-Satuan, Gudang, Lot & Valuasi | Kerancuan stok saat membeli kain dalam Roll tetapi dipotong dalam Meter; nilai aset tidak akurat saat harga berubah; stok kain dan aksesoris tercampur | Mengelola katalog barang dengan Satuan Dasar dan Satuan Pembelian (**Pack/Roll/Pcs**, Meter tetap dasar kain), **tiga gudang**, **pelacakan lot/celup & panjang roll aktual**, serta **metode valuasi persediaan**. | SKU, Nama, Kategori, Varian Induk, Warna, Ukuran, Satuan Beli, Satuan Dasar, Rasio, Panjang Roll Aktual, Lot/Celup, Metode Valuasi, Gudang | Validasi keunikan SKU; saldo selalu Satuan Dasar dan disimpan per gudang pada `inventory_stocks`; `avg_cost` diperbarui saat penerimaan; `item_lots.actual_length` mencatat panjang nyata per roll; seed gudang KAIN, AKSESORIS, BARANG_JADI. | Master barang aktif, saldo per gudang, lot tercatat, nilai persediaan akurat. | **Must Have** |
| **KF-INV-02** | Master Mitra (Vendor & Pelanggan) | Kontak penyuplai kain dan pembeli pakaian sering tercecer | Mengelola data direktori vendor pemasok bahan baku dan pelanggan pemesan kemeja. | Nama Usaha, Kontak, PIC, Alamat, Term of Payment | Validasi form wajib; soft delete (`is_active = false`) untuk menjaga integritas transaksi lampau. | Data mitra tersedia di dropdown formulir PO & Surat Jalan. | **Must Have** |
| **KF-INV-03** | Penerbitan & Persetujuan Purchase Order (PO) | Pemesanan kain via chat tidak terdokumentasi, rawan salah harga, dan pembelian besar tanpa persetujuan | Menerbitkan PO resmi dengan nomor urut atomik, rincian kuantitas Roll/Meter, **gudang tujuan**, harga kesepakatan, **serta ambang persetujuan Direksi untuk nilai besar**. | Vendor, Tanggal Kirim, Daftar SKU Bahan, Kuantitas, Harga, Gudang Tujuan | Nomor PO diambil dari `document_sequences` dengan `SELECT ... FOR UPDATE` (cegah nomor ganda); bila `total_amount` melewati ambang maka `requires_approval = TRUE` dan status menunggu Direksi sebelum `APPROVED`; status `CANCELLED` hanya untuk PO belum ada penerimaan. | Dokumen PO tersimpan, berkas PDF PO siap cetak. | **Must Have** |
| **KF-INV-04** | Penerimaan Barang Fisik (Goods Receipt) | Barang datang tidak dicocokkan dengan pesanan; vendor sering lebih/kurang kirim; klik ganda menambah stok dua kali | Mencocokkan fisik kain dengan PO, mendukung penerimaan bertahap, **mencatat harga aktual & cacat kain**, dan **mencegah double-submit**. | Nomor PO, **Gudang Tujuan**, Kuantitas Diterima (Roll/Meter), Panjang Roll Aktual, Lot/Celup, Kuantitas Cacat | Validasi terhadap sisa PO dengan toleransi (kekurangan → `PARTIALLY_RECEIVED`; kelebihan ≤5% diterima, >5% butuh persetujuan); **idempotency key wajib**; tambah saldo `inventory_stocks` gudang tujuan; update `avg_cost` dan `last_purchase_price`; bentuk baris `item_lots` dengan `warehouse_id`. | Saldo stok gudang bertambah, lot tercatat, riwayat ledger & harga tercatat. | **Must Have** |
| **KF-INV-05** | Mutasi Keluar Bahan Berdasarkan SPK | Kain keluar ke penjahit tidak terkontrol, memicu selisih stok belasan juta | Mencatat pengeluaran bahan kain **yang terikat pada satu SPK**, dengan proteksi stok negatif (*pessimistic lock*) per gudang dan **jalur darurat penerimaan segera**. | ID SPK, **Gudang Asal**, SKU Kain, Lot, Kuantitas (Meter/Roll), Penjahit | Begin ACID Transaction; `SELECT ... FOR UPDATE` pada `inventory_stocks` gudang asal; validasi stok ≥ permintaan; **penguncian baris diurutkan menaik berdasarkan `item_id`** (cegah deadlock multi-SKU); kurangi saldo gudang asal; bila fisik ada tapi sistem belum mencatat penerimaan, tersedia alur "Penerimaan Segera" atau override Admin yang tercatat + notifikasi Direksi. | Saldo kain gudang berkurang, baris `spk_materials` tercatat. | **Must Have** |
| **KF-INV-06** | Pencatatan Hasil Jahit (SPK Output) & Retur Sisa Kain | Kemeja hasil jahit tidak terdata per ukuran; **sisa kain di penjahit tidak pernah direkonsiliasi** | Mencatat hasil jahit **good vs reject** per ukuran serta **retur sisa kain** ke gudang. | ID SPK, SKU Kemeja, Ukuran, Qty Good, Qty Reject, Sisa Kain Kembali, Kondisi | Konversi ke Satuan Dasar; penambahan stok barang jadi per varian; penambahan stok kain dari retur; **evaluasi rekonsiliasi SPK**: `kain keluar − sisa kembali − kemeja jadi − reject` (dalam ekuivalen kain) harus ≈ 0; selisih ≠ 0 menandai SPK bermasalah. | Saldo kemeja & kain mutakhir, `reconciliation_variance` terisi. | **Must Have** |
| **KF-INV-07** | Pengiriman Barang Jadi & Surat Jalan | Pengiriman ke klien rawan salah kirim kuantitas dan tidak ada bukti | Memotong stok kemeja jadi, menerbitkan Surat Jalan resmi **yang merujuk Master Pelanggan**, dan memperbarui status logistik. | **Pelanggan (dari Master)**, SKU Kemeja, Ukuran, Kuantitas Kirim, Ekspedisi, No. Polisi | Validasi stok ≥ kuantitas kirim; potong stok; nomor Surat Jalan dari `document_sequences`; **idempotency key wajib**; `customer_id` FK (bukan teks bebas); status `PREPARED` → `IN_TRANSIT` → `DELIVERED` → `RETURNED`. | Saldo kemeja terpotong, Surat Jalan PDF terbit. | **Must Have** |
| **KF-INV-08** | Input Fisik Stock Opname (Maker, Blind Count) | Staf gudang bisa memanipulasi angka stok; menghitung sambil melihat stok sistem membuat hasil bias | Memfasilitasi staf gudang menginput hasil hitung fisik **per gudang, tanpa melihat stok sistem** dan tanpa mengubah saldo secara langsung. | **Gudang**, Sesi Opname, Kuantitas Fisik Aktual, Alasan Selisih | **Blind count**: `inventory_stocks.qty` tidak ditampilkan ke peran Gudang; snapshot sistem per gudang diambil saat sesi dimulai (`snapshot_at`); komputasi selisih; alasan wajib pada item berselisih; status `WAITING_APPROVAL` (stok belum berubah). | Dokumen opname gudang tersimpan, notifikasi ke Direksi. | **Must Have** |
| **KF-INV-09** | Otorisasi Stock Opname Direksi (Checker) | Penimpaan saldo absolut merusak stok karena transaksi tetap berjalan selama menunggu persetujuan | Menyajikan lembar evaluasi selisih + valuasi kerugian kepada Direksi, lalu **menerapkan selisih (delta) pada gudang terkait** saat disetujui. | Keputusan Direksi (Approve/Reject), Catatan | Jika Approve: **`inventory_stocks.qty = qty_terkini + (physical_stock_qty − system_stock_qty)`** untuk gudang sesi — bukan `= physical`; tulis baris `OPNAME_ADJUSTMENT` ke ledger dengan `warehouse_id`; simpan `posted_ledger_id`; update status `APPROVED`. Jika Reject: status `REJECTED`. | Saldo gudang tersinkron dengan delta yang teraudit. | **Must Have** |
| **KF-INV-10** | Pembatalan Transaksi (Void ≤ 24 Jam) | Salah ketik kuantitas merusak catatan stok; void penerimaan yang sudah terpakai bisa membuat stok negatif | Mengizinkan pembatalan transaksi ≤ 24 jam dengan jurnal balik, **beserta penjagaan agar saldo tidak menjadi negatif**. | ID Transaksi, Alasan Pembatalan Wajib | Validasi usia ≤ 24 jam; **tolak void bila saldo hasil pembalikan akan < 0** (mis. GR yang kainnya sudah keluar ke SPK) → arahkan ke Stock Opname; satu transaksi hanya boleh di-void sekali (UNIQUE `original_ledger_id`); buat baris `VOID_REVERSAL`; tandai asal; notifikasi Direksi. | Saldo kembali ke posisi semula, jejak audit lengkap. | **Must Have** |
| **KF-INV-11** | **Manajemen SPK Produksi & Rekonsiliasi Kain** *(baru v1.5)* | Tidak ada entitas yang menghubungkan kain keluar, hasil jahit, dan sisa kain — sumber utama kebocoran material | Menerbitkan SPK berisi model, target pcs per ukuran, penjahit, tenggat, serta mengelola siklus status dan rekonsiliasi material per SPK. | Model, Target pcs per Ukuran, Penjahit, Tenggat, Kain Teralokasi | Status `DRAFT` → `RELEASED` → `IN_PROGRESS` → `COMPLETED` → `CLOSED`; penutupan hanya boleh bila seluruh output & retur tercatat; rekonsiliasi: kain keluar − retur − (good + reject) × konsumsi standar; selisih ≠ 0 memicu bendera merah di dasbor Direksi. | Dokumen SPK & PDF, `reconciliation_variance` per SPK. | **Must Have** |
| **KF-INV-12** | **Transfer Stok Antar Gudang** *(baru v1.6)* | Kain/aksesoris berpindah gudang tanpa catatan sehingga saldo per gudang tidak akurat | Memindahkan stok antar gudang dengan jurnal keluar-masuk yang atomik dan idempoten. | Gudang Asal, Gudang Tujuan, SKU, Lot (opsional), Kuantitas | Validasi gudang asal ≠ tujuan; lock `inventory_stocks` kedua gudang **urut `warehouse_id` menaik**; validasi saldo asal; tulis `TRANSFER_OUT` dan `TRANSFER_IN` pada `inventory_ledger`; nomor `TRF/YYYYMM/URUT`; **idempotency key wajib**. | Saldo kedua gudang mutakhir, jejak transfer tercatat. | **Must Have** |
| **KF-DASH-01** | Dasbor Valuasi Stok & Low-Stock Alert | Direksi dan Admin tidak mengetahui total aset mengendap dan bahan yang habis | Menyajikan kartu KPI total nilai rupiah persediaan **per gudang dan total**, serta daftar material yang menembus batas *reorder point*. | Filter Kategori (Bahan Baku vs Barang Jadi) & Gudang | Agregasi `inventory_stocks.qty` × **`avg_cost` (biaya rata-rata bergerak)** — bukan HPP statis; query item dengan `qty <= reorder_point` per gudang; hitung jumlah PO pending; **tampilkan nilai kain di tangan penjahit (WIP) terpisah**. | Kartu KPI valuasi per gudang & total, daftar peringatan stok menipis. | **Must Have** |
| **KF-DASH-02** | Dasbor Analitik Payroll & Keuangan | Biaya lembur dan fluktuasi gaji per divisi tidak terpantau secara historis | Menyajikan visualisasi perbandingan beban gaji bulanan, akumulasi denda poin, dan tren biaya lembur (eksklusif Direksi). | Filter Periode (Bulanan, Triwulan, Tahunan) | Pemeriksaan hak akses Direksi (HTTP 403 jika selain Direksi); agregasi payroll bulanan dan pengelompokan biaya per departemen; **daftar SPK dengan `reconciliation_variance ≠ 0`**. | Grafik batang komparasi payroll dan tren denda. | **Should Have** |
| **KF-DASH-03** | Ekspor Laporan Operasional ke Excel | Rekapitulasi untuk audit eksternal memakan waktu jika di-copy manual | Mengekspor tabel mutasi inventori, rekapitulasi gaji, dan transaksi pengadaan ke berkas spreadsheet terformat rapi. | Parameter filter aktif (rentang tanggal, divisi/kategori) | Ekstraksi dataset sesuai filter; formatting kolom mata uang, tanggal, dan formula Excel; streaming unduhan file `.xlsx`; **setiap ekspor dicatat ke audit trail sebagai aksi `EXPORT`** (ekspor adalah jalur kebocoran data utama). | Berkas file spreadsheet `.xlsx` terunduh & tercatat di audit. | **Must Have** |

---

### 4.2 Analisis Penyelesaian Masalah Pekerjaan Riil Melalui Perangkat Lunak

Secara operasional di lapangan, sistem konveksi ini dirancang khusus untuk memecahkan **4 pilar masalah pekerjaan utama**:

#### 1. Masalah Rekonsiliasi Presensi & Penggajian (Terselesaikan oleh KF-PAY-01 s/d KF-PAY-08)
- **Kondisi Pekerjaan Lama:** Admin HR harus mengumpulkan kartu catatan jam lembur kertas dari mandor, mencocokkan jam scan pada software fingerprint lama, mencatat izin/sakit di buku agenda, lalu menghitung denda keterlambatan secara manual di Excel. Proses ini memakan waktu **3 hingga 5 hari kerja** setiap akhir bulan dan kerap memicu perselisihan upah dengan penjahit.
- **Cara Kerja Sistem Menyelesaikan Masalah:**
  1. Admin cukup mengunggah file CSV hasil ekspor mesin fingerprint melalui fitur *Column Mapping* (`KF-PAY-04`). Sistem otomatis menduplikasi scan ganda dan memvalidasi keterlambatan berdasarkan toleransi menit pada *Master Jadwal Kerja* (`KF-PAY-02`).
  2. Status Alpa secara cepat dapat dikoreksi menjadi Izin/Sakit pada antarmuka tabel (`KF-PAY-05`).
  3. Sistem mengkalkulasi seluruh komponen gaji pokok, lembur, dan potongan denda poin secara instan (`KF-PAY-06`).
  4. Direksi memverifikasi draf dan memberikan persetujuan satu klik (`KF-PAY-07`), memotong waktu siklus penggajian menjadi **$\le 2$ jam**.

#### 2. Masalah Kebocoran Inventori & Kerancuan Multi-Satuan (Terselesaikan oleh KF-INV-01 s/d KF-INV-10)
- **Kondisi Pekerjaan Lama:** Pembelian kain dilakukan dalam satuan **Roll** dari toko/vendor di Pasar Tekstil, namun pemakaian bahan untuk pembuatan kemeja dihitung dalam satuan **Meter**. Staf gudang sering salah mengonversi yard/meter, kain keluar ke penjahit tidak dicatat nomor ordernya, dan selisih kain hilang baru terdeteksi di akhir tahun (mencapai kerugian Rp15.000.000–Rp25.000.000).
- **Cara Kerja Sistem Menyelesaikan Masalah:**
  1. Fitur *Unit Conversion* (`KF-INV-01`) mengunci kuantitas dalam satuan dasar terkecil di database, namun staf gudang tetap bisa menginput dalam satuan Roll saat penerimaan barang dari vendor (`KF-INV-04`).
  2. Pengeluaran kain wajib menyertakan nomor SPK Jahit dan dilindungi oleh *Pessimistic Locking* (`KF-INV-05`), sehingga stok kain tidak akan pernah bernilai negatif meskipun ada staf yang menginput bersamaan.
  3. Staf gudang tidak dapat memanipulasi angka stok; selisih opname fisik wajib melalui penelaahan valuasi kerugian oleh Direksi sebelum stok resmi disesuaikan (`KF-INV-08` & `KF-INV-09`).

#### 3. Masalah Administrasi Persuratan & Logistik Pengiriman (Terselesaikan oleh KF-INV-03, KF-INV-07, KF-PAY-08)
- **Kondisi Pekerjaan Lama:** Staf kantor mengetik Purchase Order, Surat Perintah Kerja potong, Surat Jalan, dan Slip Gaji satu per satu menggunakan template Microsoft Word atau Excel. Pembuatan 1 dokumen memakan waktu 20–30 menit, sering terjadi nomor surat ganda, dan dokumen tidak tersimpan rapi dalam database terpusat.
- **Cara Kerja Sistem Menyelesaikan Masalah:**
  1. Sistem mengotomatiskan penomoran surat resmi dengan pola terstruktur (`PO/...`, `SJ/...`).
  2. Dokumen resmi berstandar cetak (dilengkapi kop surat, detail barang, kolom tanda tangan, dan verifikasi) dapat diterbitkan secara instan dalam format PDF dalam waktu **$\le 3$ detik** langsung dari data transaksi terkait.

#### 4. Masalah Ketiadaan Visibilitas Finansial & Akuntabilitas (Terselesaikan oleh KF-DASH-01 s/d KF-DASH-03, KF-AUTH-03)
- **Kondisi Pekerjaan Lama:** Direksi tidak mengetahui berapa nilai rupiah kain yang sedang mengendap di gudang, bahan apa saja yang stoknya menipis, dan apakah pengeluaran lembur bulan ini membengkak dibanding bulan lalu.
- **Cara Kerja Sistem Menyelesaikan Masalah:**
  1. Dasbor eksekutif (`KF-DASH-01` & `KF-DASH-02`) menyajikan angka valuasi aset gudang berjalan secara *real-time* dan tren biaya penggajian per divisi.
  2. Setiap manipulasi data atau pembatalan transaksi terekam permanen dalam *Audit Trail Viewer* (`KF-AUTH-03`), sehingga tidak ada pihak yang bisa mengubah data transaksi tanpa meninggalkan jejak digital.

---

### 4.3 Spesifikasi Fungsional & Kriteria Penerimaan (*User Stories & BDD Acceptance Criteria*)

#### 4.3.1 Modul Autentikasi, Keamanan & Akun

#### US-AUTH-01: Manajemen Akun Pengguna & Kebijakan Sandi
- **User Story:** Sebagai Admin, saya ingin mengelola data akun pengguna sistem dengan standar keamanan ketat agar akses data operasional terisolasi sesuai wewenang.
- **Kriteria Penerimaan (Acceptance Criteria):**
  - Admin dapat membuat akun baru dengan mengisi: Nama Lengkap, Username (unik, alfanumerik tanpa spasi), Role (Admin / Staf Gudang / Mandor), dan Password Sementara. **Akun ber-peran Direksi tidak dibuat lewat Admin** (lihat `KF-AUTH-02`).
  - **Standar Kompleksitas Sandi:** Minimal 8 karakter, wajib mengandung kombinasi huruf besar, huruf kecil, dan angka.
  - Admin dapat menonaktifkan akun (`is_active = false`). Pengguna nonaktif ditolak saat otentikasi login.
  - Admin dapat mereset sandi pengguna lain; sistem menghasilkan sandi sementara acak yang wajib diganti pengguna pada saat login pertama kali.
  - Seluruh manipulasi akun tercatat dalam Audit Trail.

#### US-AUTH-02: Keamanan Sesi & Perlindungan Brute-Force
- **Kriteria Penerimaan:**
  - **Account Lockout:** Jika terjadi kegagalan login sebanyak 5 kali berturut-turut pada username yang sama, akun dikunci sementara selama **15 menit**.
  - **Rate Limiting:** Endpoint `/api/v1/auth/login` dibatasi maksimal 10 permintaan per menit per alamat IP.
  - **Masa Aktif Sesi (Session Timeout):** Sesi login tidak aktif (*idle*) berlaku selama 8 jam untuk Staf Gudang & Mandor (1 shift lapangan) dan 2 jam untuk Admin serta Direksi.
  - Peringatan masa sesi habis dimunculkan via modal dialog interaktif 15 menit sebelum sesi berakhir dengan tombol *"Perpanjang Sesi"*.

---

#### 4.3.2 Modul Presensi & Penggajian Dinamis (Payroll)

#### US-PAY-01: Master Jadwal Kerja & Toleransi Keterlambatan
- **User Story:** Sebagai Admin, saya ingin menetapkan konfigurasi jam kerja standar agar sistem dapat menghitung status keterlambatan dan pulang cepat secara otomatis dari log presensi.
- **Kriteria Penerimaan:**
  - Admin dapat membuat profil jadwal kerja: Nama Jadwal, Jam Masuk Standar (HH:mm), Jam Pulang Standar (HH:mm), Hari Kerja Aktif (pilihan multi-hari, misal: Senin–Sabtu), dan **Grace Period Toleransi Keterlambatan** (dalam menit, default: 10 menit).
  - Setiap pegawai atau departemen dapat ditautkan ke satu profil jadwal kerja aktif.
  - Aturan Evaluasi Otomatis:
    - *Tepat Waktu:* Jam Scan Masuk $\le$ (Jam Masuk Standar + Grace Period).
    - *Terlambat Tingkat 1:* (Jam Masuk Standar + Grace Period) < Jam Scan Masuk $\le$ (Jam Masuk Standar + 30 Menit).
    - *Terlambat Tingkat 2:* Jam Scan Masuk > (Jam Masuk Standar + 30 Menit).
    - *Pulang Cepat:* Jam Scan Pulang < Jam Pulang Standar.

#### US-PAY-02: Master Jenjang, Grade Gaji & Riwayat Efektif
- **User Story:** Sebagai Admin, saya ingin mengelola jenjang dan grade gaji secara dinamis agar struktur upah dapat berubah tanpa mengubah kode dan tanpa kehilangan riwayat.
- **Kriteria Penerimaan:**
  - Master jenjang: **Training Rp450.000**, **Ujicoba Rp750.000**. Master grade: **D Rp1.250.000**, **C Rp1.350.000**, **B Rp1.450.000**, **A Rp1.550.000**.
  - Nominal jenjang/grade **dapat diedit dan ditambah** (mis. grade baru atau jenjang baru); setiap perubahan membentuk baris riwayat baru dengan `effective_date`, bukan menimpa record lama.
  - Status kepegawaian (`TRAINING`/`UJICOBA`/`LANJUTAN`) hanya **label**; nominal gaji selalu diambil dari master jenjang/grade yang ditautkan ke pegawai.
  - Perubahan jenjang/grade pegawai dicatat di `employee_salary_histories` dengan tanggal efektif.
  - Kalkulasi draf gaji selalu mengambil tarif dengan `effective_date` terbesar yang $\le$ tanggal akhir periode cut-off.

#### US-PAY-03: Ingestion Log Presensi CSV dengan Column Mapping & Profil Mesin
- **User Story:** Sebagai Admin, saya ingin mengunggah file ekspor log presensi dari mesin fingerprint dengan pemetaan kolom yang fleksibel agar kompatibel dengan berbagai merek perangkat.
- **Kriteria Penerimaan:**
  - Sistem menyediakan form upload file berekstensi `.csv` atau `.xlsx` (maksimal 10 MB).
  - Sistem menampilkan antarmuka *Column Mapping*: preview 3 baris data pertama dan dropdown pemilihan kolom untuk: (1) `PIN / User ID Mesin`, (2) `Datetime / Tanggal & Jam`, (3) `Status Scan` (Opsional).
  - Admin dapat menyimpan konfigurasi pemetaan sebagai **Template Profil Mesin** (contoh: *"Preset ZKTeco X100"*, *"Preset Fingerspot"*).
  - **Deduplikasi Scan:** Jika terdapat scan ganda untuk PIN yang sama dalam rentang $\le 5$ menit, sistem hanya menyimpan scan pertama untuk sesi Masuk atau scan terakhir untuk sesi Pulang.
  - **Matriks Penanganan Error Parsing CSV:**

| Kondisi File / Baris | Perilaku Sistem | Tindakan & Pesan Antarmuka |
| :--- | :--- | :--- |
| Format file bukan `.csv`/`.xlsx` | Upload dibatalkan seketika | Tampilkan pesan: *"Format file tidak didukung. Harap unggah file .csv atau .xlsx."* |
| Ukuran file > 10 MB | Upload ditolak sebelum dikirim | Tampilkan pesan: *"Ukuran file melebihi batas maksimum 10 MB."* |
| File kosong (0 baris data) | Parsing dibatalkan | Tampilkan pesan: *"File tidak memuat data presensi."* |
| Format Datetime tidak valid | Baris bermasalah dilewati | Masukkan ke ringkasan error: *"Baris [N]: Format tanggal/waktu '[isi]' tidak valid."* |
| PIN Mesin tidak terdaftar di sistem | Baris disimpan ke tabel sementara | Catat ke tabel `unmapped_attendance_logs` dan tampilkan badge: *"[X] Baris Memerlukan Pemetaan Pegawai"* |
| Upload file duplikat (identik) | Sistem mendeteksi hash file | Peringatan: *"File log ini sudah pernah diunggah pada [Waktu]. Lanjutkan import data baru saja?"* |

#### US-PAY-04: Koreksi Kehadiran & Input Jam Lembur Manual
- **Kriteria Penerimaan:**
  - Pegawai aktif yang tidak memiliki data scan pada hari kerja otomatis diklasifikasikan sebagai **Alpa** (default).
  - **Admin Absensi** dapat membuka antarmuka *Koreksi Kehadiran* untuk mengubah status Alpa menjadi: **Izin**, **Sakit (Surat Dokter)**, **Sakit (Tanpa Surat)**, atau **Dinas Luar**.
  - Admin Absensi dapat menginput jumlah jam lembur (desimal, misal: 2.5 jam) per pegawai per tanggal kerja disertai catatan referensi penugasan mandor.
  - Setiap baris dapat diberi **override custom point** (angka hari efektif/potongan) dengan catatan wajib; override menggantikan formula default untuk baris tersebut dan tercatat di audit trail.
  - Pengubahan status kehadiran dan jam lembur wajib menyertakan alasan tertulis dan terkunci permanen begitu draf gaji berstatus `APPROVED`.

#### US-PAY-05: Kalkulasi Draf Gaji & Validasi Periode Anti-Duplikasi
- **Kriteria Penerimaan (BDD Scenarios):**
  - **Skenario Pencegahan Periode Duplikat:**
    ```gherkin
    Scenario: Pengajuan draf gaji ditolak karena periode tumpang tindih
      Given periode penggajian "2026-11-01" s/d "2026-11-30" berstatus "SUBMITTED_FOR_APPROVAL", "APPROVED", atau "PAID"
      When Admin membuat draf gaji baru dengan rentang tanggal "2026-11-15" s/d "2026-12-15"
      Then sistem menolak kalkulasi dan menampilkan pesan error:
        "Rentang periode bertabrakan dengan periode penggajian yang sudah diajukan atau disetujui."
      And draf gaji tidak disimpan ke database
    ```
  - **Formula Kalkulasi Payroll Bersih (per skema bayar):**
    - Komponen umum:
      - $\text{Tunjangan Hadir} = \text{Jumlah Hari HADIR} \times Rp10.000$
      - $\text{Upah Lembur} = \text{Jam Lembur Terverifikasi} \times Rp10.000$ (**flat**, bukan pengali)
      - $\text{Tunjangan Jabatan} = \text{Rate Divisi/Level} \times \frac{\text{Hari Kerja Aktif}}{\text{Hari Kerja Periode}}$ (pro-rata)
      - $\text{Hari Absen Efektif} = \text{ALPA} + \text{IZIN} + \sum \lceil \text{Sakit Berturut} / 3 \rceil$
      - $\text{Potongan Absen} = \text{Hari Absen Efektif} \times \left(\frac{\text{Gaji Pokok}}{26} + Rp10.000\right)$
      - $\text{Denda Telat} = \sum(\text{Frekuensi} \times \text{Bobot Poin}) \times \text{Tarif Rp/Poin}$
      - $\text{Kasbon} =$ cicilan (`CICIL`) atau seluruh `outstanding_balance` (`LUNAS`)
    - **`BULANAN`** (staf kantor):
      $$\text{Gaji Bersih} = \text{Gaji Pokok} + \text{Tunjangan Hadir} + \text{Upah Lembur} + \text{Tunjangan Jabatan} - \text{Potongan Absen} - \text{Denda Telat} - \text{Kasbon}$$
    - **`HARIAN`**:
      $$\text{Gaji Bersih} = (\text{Jumlah Hari Hadir} \times \text{Tarif Harian}) + \text{Upah Lembur} + \text{Tunjangan Jabatan} - \text{Potongan Absen} - \text{Denda Telat} - \text{Kasbon}$$
    - **`BORONGAN`** (penjahit/pemotong):
      $$\text{Gaji Bersih} = \sum (\text{Pcs Lolos QC} \times \text{Tarif Borongan}) - \sum (\text{Pcs Reject} \times \text{Tarif Potongan Reject}) + \text{Tunjangan Jabatan} - \text{Potongan Absen} - \text{Kasbon}$$
    - **`CAMPURAN`** (produksi dengan gaji pokok grade + borongan):
      $$\text{Gaji Bersih} = \text{Gaji Pokok Grade} + \text{Tunjangan Hadir} + \text{Upah Lembur} + \text{Tunjangan Jabatan} + \text{Borongan} - \text{Potongan Absen} - \text{Denda Telat} - \text{Kasbon}$$
    - **Catatan penting:** pegawai berstatus `TERLAMBAT_1`/`TERLAMBAT_2` **tetap dihitung HADIR** untuk tunjangan hadir. Tunjangan hanya gugur bila `penalty_rules.affects_attendance_allowance = TRUE` untuk pelanggaran tersebut.
    - **Override custom point:** bila diisi Admin Absensi, nilai hari absen efektif/potongan baris tersebut memakai nilai override, bukan formula; catatan wajib disimpan.
  - **Penanganan Gaji Bersih Bernilai Nol atau Negatif:**
    - Jika hasil kalkulasi $\text{Gaji Bersih} < 0$ akibat akumulasi denda poin dan kasbon yang melebihi hak pendapatan:
      1. Sistem menampilkan peringatan tegas (*warning badge*) pada baris pegawai: *"Gaji Bersih bernilai minus (Rp -XXX). Evaluasi plafon kasbon atau penyesuaian denda."*
      2. Draf gaji tetap disimpan — **nilai `net_salary` negatif tersimpan apa adanya** (tidak dibulatkan ke nol di database).
      3. `take_home_pay` yang dibayarkan = $\max(\text{net\_salary}, 0)$, tampil minimal **Rp 0** pada slip gaji.
      4. Sisa minus dicatat sebagai `carry_forward_debt` pada baris tersebut dan **dibawa sebagai pengurang pada periode penggajian berikutnya**.
      5. Potongan denda & kasbon dibatasi `deduction_ceiling_percent` dari hak kotor (mis. 50%), agar tidak melampaui batas legal pemotongan upah. Bila plafon terlampaui, sisa potongan juga dibawa ke periode berikutnya.

#### US-PAY-06: Otorisasi Penggajian oleh Direksi & Cetak Slip Gaji (PDF)
- **Kriteria Penerimaan:**
  - Status Draf Penggajian: `DRAFT` $\rightarrow$ `SUBMITTED_FOR_APPROVAL` $\rightarrow$ `APPROVED` / `REJECTED` $\rightarrow$ `PAID`.
  - Direksi menerima notifikasi in-app pada antarmuka dashboard eksekutif saat draf disubmit oleh Admin.
  - Direksi dapat menginspeksi rincian per divisi dan per individu pegawai, termasuk **kolom Tunjangan Jabatan, Potongan Absen, dan Kasbon** (bukan hanya Pokok/Lembur/Denda).
  - **Ringkasan varians wajib ditampilkan** sebelum tombol Approve: pegawai baru, pegawai keluar, perubahan jenjang/grade, selisih tunjangan jabatan, selisih potongan absen, dan selisih gaji per pegawai dibanding periode sebelumnya.
  - **Admin tidak dapat mereset sandi akun Direksi** (`KF-AUTH-02`); tombol Approve mewajibkan **konfirmasi ulang sandi** pada sesi yang sama.
  - Jika Direksi memilih **Reject**, sistem mewajibkan catatan alasan, dan status kembali `DRAFT` agar Admin memperbaiki. Angka tetap dapat diubah pada status ini — bertentangan dengan US-PAY-04 yang menyebut "terkunci permanen saat SUBMITTED"; **aturan yang berlaku v1.6: penguncian terjadi saat `APPROVED`, bukan saat `SUBMITTED`**.
  - Jika Direksi memilih **Approve**, status berubah `APPROVED`, seluruh angka dikunci permanen (*immutable*), dan tombol **Cetak Slip Gaji (PDF)** aktif untuk Admin dan Direksi.
  - Setelah pembayaran dilakukan, Admin menandai status menjadi `PAID` dan mengunggah bukti transfer (`payment_proof_path`). Koreksi setelah `PAID` hanya melalui `adjustment_amount` pada periode berikutnya, dengan catatan wajib.

#### US-PAY-07: Tunjangan Jabatan per Divisi & Level
- **User Story:** Sebagai Admin, saya ingin mengatur tunjangan jabatan per divisi dan level agar PJ/SPV dan staf menerima nominal yang benar secara pro-rata.
- **Kriteria Penerimaan:**
  - Divisi yang mendapat tunjangan: **Lane, Cutting, Persiapan, Maklun, Finishing**.
  - Rate: **PJ/SPV Rp100.000/bulan**, **Staf Rp50.000/bulan**; nominal dapat diubah di master dengan `effective_date`.
  - Tunjangan dibayar **pro-rata**: `rate × (hari kerja aktif / hari kerja periode)`.
  - Pegawai di luar lima divisi atau nonaktif pada periode tidak menerima tunjangan.
  - Perubahan rate tercatat di audit trail dan tercermin pada draf payroll periode berikutnya.

#### US-PAY-08: Kasbon dengan Metode Cicil & Lunas
- **User Story:** Sebagai Admin, saya ingin mencatat kasbon dengan dua metode pembayaran agar pemotongan gaji sesuai kesepakatan.
- **Kriteria Penerimaan:**
  - Setiap kasbon memiliki `payment_method`: **`CICIL`** atau **`LUNAS`**, plafon, pokok pinjaman, dan saldo berjalan.
  - **`CICIL`**: potongan per periode sebesar `installment_amount` sampai saldo lunas.
  - **`LUNAS`**: seluruh `outstanding_balance` dipotong pada payroll periode berikutnya setelah pengajuan.
  - Potongan dibatasi `deduction_ceiling_percent`; sisa yang tidak tertampung menjadi `carry_forward_debt`.
  - Status kasbon berubah `ACTIVE` → `PAID` saat saldo nol; perubahan dan pemotongan tercatat di audit trail.

---

#### 4.3.3 Modul Manajemen Inventori & Gudang

#### US-INV-01: Master Barang, Atribut, Konversi Multi-Satuan, Gudang, Lot & Valuasi
- **Kriteria Penerimaan:**
  - Atribut Master Barang: Kode SKU unik, Nama Barang, Kategori (`Bahan Baku Kain` / `Aksesoris` / `Barang Jadi Kemeja`), **Induk Varian** (untuk struktur induk-varian), Variasi Warna/Motif, Ukuran (khusus pakaian jadi: S, M, L, XL, XXL, All-Size), **Gudang Default**, Harga Satuan, Data Supplier, Batas Minimum Stok (*Reorder Point*), dan Status Aktif (`is_active`).
  - **Konfigurasi Satuan:**
    - *Satuan Dasar (Base Unit):* satuan terkecil pada saldo database (`Meter` untuk kain, `Pcs` untuk pakaian jadi/aksesoris, `Buah` untuk kancing).
    - *Satuan Sekunder (Purchase Unit):* satuan kemasan partai besar (`Roll`, `Pack`, `Lusin`, `Gross`).
    - *Rasio Pengali Konversi:* `1 Roll = 100 Meter`, `1 Pack = 12 Pcs`, `1 Lusin = 12 Pcs` — **sebagai nilai default per item, bukan asumsi kaku**.
  - **Gudang:** tersedia tiga gudang — **Kain**, **Aksesoris**, dan **Barang Jadi**. Saldo disimpan per gudang pada `inventory_stocks`; barang memiliki gudang default.
  - **Panjang Roll Aktual:** setiap penerimaan dapat mencatat panjang nyata per gulungan (`item_lots.actual_length`, `roll_serial`). Perhitungan stok memakai nilai aktual ini bila tersedia, bukan rasio 100 M.
  - **Lot & Celup:** setiap penerimaan mencatat `lot_number` dan `color_lot` karena warna kain beda celup dapat berbeda meski SKU sama; lot terikat pada gudang.
  - **Metode Valuasi:** ditetapkan per barang — **rata-rata bergerak (default)** atau FIFO. `avg_cost` diperbarui otomatis saat penerimaan barang berdasarkan harga aktual pembelian.
  - Database **selalu menyimpan kuantitas stok mutlak dalam Satuan Dasar per gudang**. Antarmuka menampilkan penyajian ganda (contoh: *"Tersedia: 450 Meter [4 Roll + 50 Meter]"*).
  - Kebijakan Penghapusan: **Soft Delete** (`is_active = false`). Data nonaktif tidak dapat dipilih pada transaksi baru namun tetap terpelihara pada riwayat.
  - **Struktur induk-varian:** SKU kemeja dapat didefinisikan sebagai induk (`parent_item_id = NULL`) dengan varian ukuran sebagai anak, untuk menghindari ledakan jumlah SKU dan memungkinkan input matriks ukuran (*size run*).

#### US-INV-02: Pengadaan Bahan Baku Berbasis PO & Penerimaan Barang (*Goods Receipt*)
- **Kriteria Penerimaan:**
  - Admin membuat Purchase Order (PO): memilih Vendor terdaftar, estimasi tanggal pengiriman, daftar item bahan baku, kuantitas order (dalam Roll atau Meter), dan harga kesepakatan. Status awal PO: `ORDERED`.
  - **Persetujuan PO:** bila `total_amount` melewati **ambang nilai** yang ditetapkan Direksi, PO berstatus `requires_approval = TRUE` dan tidak boleh diproses sampai Direksi menyetujui (`APPROVED`).
  - **Pembatalan PO:** status `CANCELLED` hanya tersedia untuk PO yang belum memiliki penerimaan fisik sama sekali.
  - Saat vendor mengirimkan barang, Staf Gudang/Admin Gudang mencatat penerimaan fisik (*Goods Receipt*) dengan **memilih gudang tujuan** dan **idempotency key wajib** (klik ganda tidak menambah stok dua kali).
  - **Dukungan Penerimaan Parsial (*Partial Receipt*):**
    - Kuantitas diterima < pesanan → status `PARTIALLY_RECEIVED`; sisa tetap terbuka.
    - Begitu akumulasi penerimaan memenuhi kuantitas order → `COMPLETED` otomatis.
    - **Toleransi selisih kirim:** kekurangan selalu diterima; **kelebihan ≤ 5%** diterima dengan catatan; **kelebihan > 5%** butuh persetujuan Admin sebelum disimpan.
  - **Pencatatan cacat kain:** `defect_qty` dicatat per baris penerimaan; kain cacat tidak menambah stok layak pakai.
  - **Harga aktual** pada penerimaan (`unit_price`) menjadi dasar pembaruan `avg_cost`, `last_purchase_price`, dan baris `item_vendor_histories`.
  - Setiap penerimaan membentuk baris `item_lots` bila pelacakan lot aktif untuk barang tersebut.

> **Catatan retur ke vendor:** pada MVP, retur kain cacat ke vendor dicatat sebagai **Void penerimaan** (bila ≤ 24 jam) atau **Stock Opname** dengan alasan `CACAT`. Modul retur vendor tersendiri masuk Fase 2.

#### US-INV-03: Mutasi Pengeluaran Bahan & Validasi Stok Negatif (*Hard Block*)
- **Kriteria Penerimaan (BDD Scenarios):**
  - **Skenario Validasi Blokir Stok Negatif:**
    ```gherkin
    Scenario: Pengeluaran bahan baku ditolak karena kuantitas melebihi stok tersedia
      Given stok kain "Katun Toyobo Hitam" pada database adalah 25 Meter
      When Staf Gudang menginput mutasi keluar untuk SPK Jahit sebanyak 40 Meter
      Then sistem menolak penyimpanan transaksi
      And menampilkan pesan error modal:
        "Kuantitas pengeluaran melebihi stok tersedia. Stok saat ini: 25 Meter, Permintaan: 40 Meter."
      And saldo stok pada database tetap bernilai 25 Meter
    ```
  - Staf Gudang mencatat mutasi keluar dengan mengisi: Tanggal, **ID SPK (dipilih, bukan diketik bebas)**, **Gudang Asal**, SKU Kain, Lot, Kuantitas Keluar (Meter/Roll), Penjahit Tujuan.
  - Setiap mutasi keluar mencatat saldo akhir stok gudang pada `inventory_ledger` (`warehouse_id`) dan membentuk baris `spk_materials`.
  - **Jalur darurat (*escape hatch*):** bila kain fisik sudah ada di gudang tetapi penerimaan belum diinput, tersedia aksi **"Penerimaan Segera"** (membuat Goods Receipt ringkas lebih dulu) atau **override Admin** yang tercatat di audit trail dan memicu notifikasi ke Direksi. Tanpa ini, staf akan mencatat ke SKU lain atau menunda pencatatan sehingga kontrol justru bocor.
  - **Pencegahan deadlock:** penguncian baris `inventory_stocks` selalu diurutkan menaik berdasarkan `item_id` (dan `warehouse_id`) saat satu SPK memuat banyak SKU.

#### US-INV-04: Pengiriman Barang Jadi ke Pelanggan & Surat Jalan
- **Kriteria Penerimaan:**
  - Staf Gudang atau Admin mencatat pengiriman pakaian jadi dengan **memilih Pelanggan dari Master Pelanggan** (`customer_id` FK — bukan mengetik nama bebas), memilih kemeja jadi (SKU, Ukuran), memasukkan kuantitas kirim (Pcs/Lusin), ekspedisi/kurir pengantar, dan nomor polisi kendaraan.
  - Transaksi dikenakan validasi stok negatif yang sama: kuantitas kirim tidak boleh melebihi stok kemeja tersedia.
  - Saldo stok kemeja jadi pada **gudang barang jadi** berkurang secara otomatis seketika transaksi disimpan; **idempotency key wajib** mencegah pengiriman tercatat dua kali.
  - **Siklus Status Pengiriman:** `PREPARED` $\rightarrow$ `IN_TRANSIT` $\rightarrow$ `DELIVERED`, atau `RETURNED` bila barang dikembalikan pelanggan.
  - Sistem menyediakan tombol cetak instan **Surat Jalan (PDF)** resmi.
  - Retur pelanggan dicatat dengan status `RETURNED` dan **menambah kembali stok** melalui baris `DISPATCH_RETURN`; tidak lagi dipaksa lewat Stock Opname.

#### US-INV-05: Penyesuaian Stok Fisik (*Stock Opname*) & Kontrol Persetujuan Direksi
- **Kriteria Penerimaan:**
  - Staf Gudang memulai sesi opname fisik **untuk satu gudang**. **Blind count aktif secara default:** kolom *Stok Sistem* **tidak ditampilkan** kepada peran Gudang, hanya kolom input `Stok Fisik Aktual` dan pilihan alasan selisih (Kain Susut / Cacat Bahan / Rusak Jahit / Hilang / Koreksi Hitung).
  - Saat sesi dimulai, sistem mengambil **snapshot** stok sistem per item pada gudang tersebut (`system_stock_qty`, `snapshot_at`).
  - Sistem mengkalkulasi selisih: $\text{Selisih} = \text{Fisik} - \text{Snapshot Sistem}$. Dokumen berstatus `WAITING_APPROVAL`.
  - **Integritas Saldo:** selama berstatus `WAITING_APPROVAL`, saldo stok gudang **TIDAK BERUBAH**.
  - Direksi meninjau lembar opname yang memuat kuantitas selisih serta estimasi valuasi kerugian (IDR).
  - Jika Direksi memilih **Approve**, sistem **menerapkan delta**, bukan menimpa:
    $$\text{Stok Baru} = \text{Stok Terkini} + (\text{Fisik} - \text{Snapshot Sistem})$$
    Alasannya: antara cacah dan persetujuan bisa berlangsung berhari-hari, dan transaksi lain tetap berjalan. Penimpaan absolut (`qty = fisik`) akan menghapus mutasi yang sah di periode tersebut.
  - Baris `OPNAME_ADJUSTMENT` ditulis ke `inventory_ledger` dengan `warehouse_id`, dan `posted_ledger_id` disimpan pada baris opname agar dapat diaudit.

#### US-INV-06: Pembatalan Transaksi (*Void*) dengan Mekanisme Jurnal Balik
- **Kriteria Penerimaan:**
  - Admin memiliki wewenang membatalkan transaksi mutasi inventori (Goods Receipt, Mutasi Keluar Bahan, Pengiriman Barang Jadi) dalam kurun waktu maksimal **24 jam** sejak transaksi dibuat.
  - **Mekanisme Jurnal Balik (*Reverse Entry*):**
    - Sistem **TIDAK PERNAH menghapus** baris data transaksi yang salah.
    - Sistem membentuk baris mutasi pembalik baru berjenis `VOID_REVERSAL` yang mengembalikan saldo secara matematis.
    - Transaksi awal ditandai `VOIDED`, mencatat ID Admin pelaku, waktu, dan alasan wajib.
    - **Satu transaksi hanya boleh di-void satu kali** (constraint UNIQUE pada `original_ledger_id`).
  - **Penjagaan saldo negatif:** void **ditolak** bila hasil pembalikan akan membuat `inventory_stocks.qty < 0` pada gudang asal — misalnya void penerimaan barang yang kainnya sudah dikeluarkan ke SPK. Untuk kasus ini, koreksi diarahkan ke prosedur Stock Opname.
  - **Void pengiriman** yang sudah berstatus `IN_TRANSIT`/`DELIVERED` hanya boleh dilakukan Direksi, dan status pengiriman dikembalikan ke `RETURNED`.
  - Transaksi berusia > 24 jam dikunci dari Void; koreksi wajib melalui Stock Opname (US-INV-05).
  - Setiap Void memicu audit tingkat tinggi dan notifikasi ke Direksi.

#### US-INV-07: Surat Perintah Kerja (SPK) & Rekonsiliasi Kain *(baru v1.5)*
- **User Story:** Sebagai Admin, saya ingin menerbitkan SPK yang mengikat kain keluar, hasil jahit, dan sisa kain dalam satu dokumen agar kebocoran material dapat dideteksi per order, bukan baru ketahuan di akhir tahun.
- **Kriteria Penerimaan:**
  - Admin menerbitkan SPK berisi: Nomor SPK (otomatis, atomik), Nama Model, Penjahit/Mandor penanggung jawab, Tanggal Terbit, Tenggat, dan **target pcs per ukuran** (`spk_items`).
  - **Siklus Status:** `DRAFT` $\rightarrow$ `RELEASED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `COMPLETED` $\rightarrow$ `CLOSED`; atau `CANCELLED` selama belum ada material keluar.
  - Mandor/Staf Gudang mencatat **hasil jahit** (`spk_outputs`) per ukuran dengan pemisahan **qty good** dan **qty reject**, serta **retur sisa kain** (`spk_returns`).
  - **Rekonsiliasi otomatis per SPK:**
    $$\text{Varians} = \sum\text{Kain Keluar} - \sum\text{Sisa Kembali} - \left[(\text{Good} + \text{Reject}) \times \text{Konsumsi Standar}\right]$$
    - Varians $\approx 0$ → SPK sehat.
    - Varians $\neq 0$ → `reconciliation_variance` terisi dan SPK ditandai merah pada dasbor Direksi.
  - **Penutupan SPK (`CLOSED`) hanya diizinkan** bila seluruh output dan retur telah tercatat; sistem menolak penutupan SPK yang masih memiliki material keluar tanpa hasil.
  - Hasil SPK (`spk_outputs`) menjadi **dasar perhitungan upah borongan** pegawai (lihat `KF-PAY-09`).
  - SPK dapat dicetak sebagai PDF resmi (Surat Perintah Kerja).
  - **Retur sisa kain** menambah stok kembali melalui baris `PRODUCTION_RETURN` pada `inventory_ledger` dengan `warehouse_id`.

#### US-INV-08: Transfer Stok Antar Gudang
- **User Story:** Sebagai Admin Gudang, saya ingin memindahkan stok antar gudang agar saldo kain, aksesoris, dan barang jadi tetap akurat.
- **Kriteria Penerimaan:**
  - Admin Gudang membuat transfer dengan memilih **gudang asal** dan **gudang tujuan** (wajib berbeda), lalu menambahkan item, lot (opsional), dan kuantitas dalam satuan dasar.
  - Transaksi berjalan atomik: kunci `inventory_stocks` kedua gudang **berurutan menaik berdasarkan `warehouse_id`**, validasi saldo asal, lalu tulis baris `TRANSFER_OUT` (asal) dan `TRANSFER_IN` (tujuan) pada `inventory_ledger`.
  - Nomor transfer `TRF/YYYYMM/URUT` diambil dari `document_sequences`; **idempotency key wajib** mencegah transfer ganda.
  - Transfer tidak memerlukan approval Direksi, tetapi tercatat di audit trail dan tidak boleh membuat saldo gudang asal negatif.
  - Transfer yang sudah tersimpan tidak dapat diedit; koreksi memakai Void ≤ 24 jam atau Stock Opname sesuai kebijakan.

---

#### 4.3.4 Modul Jejak Audit, Notifikasi & Laporan

#### US-AUDIT-01: Penampil Jejak Audit (*Audit Trail Viewer*)
- **User Story:** Sebagai Admin atau Direksi, saya ingin memeriksa log riwayat seluruh perubahan data kritis agar dapat melakukan investigasi forensik jika terjadi perbedaan data atau dugaan manipulasi.
- **Kriteria Penerimaan:**
  - Sistem merekam secara otomatis setiap aksi: `CREATE`, `UPDATE`, `DELETE`, `APPROVE`, `REJECT`, `VOID`, `LOGIN_FAILED`.
  - Setiap baris log audit memuat: Timestamp transaksi, Username pelaku, Alamat IP klien, Modul terkait, Aksi yang dilakukan, Nilai Data Lama (`old_value` dalam format JSON), dan Nilai Data Baru (`new_value` dalam format JSON).
  - Antarmuka Audit Trail Viewer menyediakan filter: Rentang Tanggal, Pilihan Modul (Payroll, Inventori, Autentikasi), Nama Pengguna, dan Jenis Aksi.
  - **Integritas Log:** Tabel audit log bersifat *append-only*. Tidak ada pengguna (termasuk Admin) yang memiliki hak akses untuk mengubah (`UPDATE`) atau menghapus (`DELETE`) baris audit log.
  - Masa retensi data audit trail disimpan minimal selama **2 (dua) tahun**.
  - Tersedia tombol ekspor data audit ke format file Excel (`.xlsx`) khusus untuk peran Admin dan Direksi.

#### US-NOTIF-01: Notifikasi Operasional Dalam Aplikasi (*In-App Operational Notification*)
- **Kriteria Penerimaan:**
  - Ikon lonceng notifikasi interaktif disematkan pada sudut kanan atas bilah navigasi antarmuka (header).
  - Menampilkan lencana angka merah (*badge count*) yang mengindikasikan jumlah item yang memerlukan tindakan.
  - Pemicu Notifikasi Otomatis:
    - *Untuk Direksi:* Saat draf penggajian bulanan berstatus `SUBMITTED_FOR_APPROVAL`, saat pengajuan Stock Opname baru disubmit, atau saat terjadi transaksi berstatus `VOIDED`.
    - *Untuk Admin:* Saat hasil upload CSV menyisakan PIN presensi yang belum terpetakan, atau saat PO bahan mendekati batas estimasi kedatangan namun belum diterima.
    - *Untuk Staf Gudang:* Saat PO baru berstatus `ORDERED` diterbitkan oleh Admin untuk persiapan alokasi ruang gudang.
    - *Untuk Mandor:* Saat SPK baru berstatus `RELEASED` untuk divisinya, dan saat SPK mendekati tenggat.
  - Mengklik item notifikasi langsung mengarahkan (*deep linking*) pengguna ke halaman transaksi terkait.
  - Tombol *"Tandai Semua Sudah Dibaca"* untuk membersihkan badge angka.

---

## 5. Arsitektur Alur Bisnis & Rekayasa Sistem (*System Engineering & Concurrency*)

### 5.1 Diagram Logika Penggajian End-to-End

> **Perbaikan v1.6:** validasi overlap periode dipindah **sebelum** kalkulasi, alur jenjang/grade,
> tunjangan jabatan, potongan absen, dan kasbon dua metode ditambahkan.

```mermaid
flowchart TD
    A[Mesin Fingerprint Fisik] -->|Ekspor Berkas| B[File CSV / Excel Log]
    B -->|Upload Admin Absensi| C[Column Mapping Engine]
    C --> D[Deduplikasi Scan Rentang 5 Menit]
    D --> E[Matching PIN ke Master Pegawai]
    E -->|PIN Dikenal| F[Rekap Kehadiran Harian Pegawai]
    E -->|PIN Tidak Dikenal| G[Log Unmapped PIN + Alert Admin]
    G -.->|Admin Petakan PIN| F
    F --> H[Evaluasi via Master Jadwal Kerja + Kalender Libur]
    H --> H2[Status Kehadiran terpisah dari Status Ketepatan Waktu]
    H2 --> I[Koreksi Kehadiran: Izin/Sakit/Dinas + Lembur Terverifikasi + Custom Point]
    I --> P{Validasi Periode Anti-Duplikasi - SEBELUM Kalkulasi}
    P -->|Periode Overlap| Q[Blokir & Tampilkan Error]
    P -->|Periode Valid| J[Resolusi Jenjang/Grade via Salary Level + Riwayat Efektif]
    J --> J2[Hitung Tunjangan Jabatan Divisi/Level - Pro-rata]
    J2 --> K[Hitung Denda Telat via Poin + Tarif Rp/Poin]
    K --> L[Kalkulasi: Hadir 10rb/hari, Lembur 10rb/jam, Absen (Gaji/26)+10rb, Sakit 3→1, Borongan]
    L --> L2[Kasbon: CICIL atau LUNAS]
    L2 --> M{Evaluasi Gaji Bersih}
    M -->|Net < 0| N[Simpan Negatif, Take Home = 0, Carry Forward Debt]
    M -->|Net >= 0| O[Draf Payroll Siap]
    N --> O
    O --> R[Submit Draf ke Direksi + Ringkasan Varians]
    R --> S{Keputusan Direksi - Konfirmasi Sandi Ulang}
    S -->|Reject + Alasan| T[Kembalikan ke DRAFT untuk Revisi]
    S -->|Approve| U[Kunci Data Permanen & Slip Gaji PDF Terbit]
    U --> V[Tandai PAID + Unggah Bukti Transfer]
```

### 5.2 Spesifikasi Penanganan Persaingan Data (*Concurrency & Race Condition Handling*)

Untuk mencegah anomali data persediaan dan transaksi ganda pada lingkungan multi-pengguna:

#### 1. Penguncian Mutasi Persediaan (*Pessimistic Locking on Stock Mutations*)
- **Skenario Masalah:** Dua staf gudang secara simultan membuka form dan memproses pengeluaran kain yang sama di mana stok tersedia = 50 Meter. Staf A meminta 35 Meter dan Staf B meminta 25 Meter secara bersamaan (total 60 Meter).
- **Implementasi Teknis:**
  - Seluruh operasi mutasi stok yang mengubah saldo wajib dibungkus dalam blok transaksi database ACID dengan penguncian baris eksplisit:
    ```sql
    BEGIN TRANSACTION;
    -- Mengunci saldo item pada gudang terkait hingga transaksi selesai
    SELECT qty FROM inventory_stocks
     WHERE warehouse_id = :warehouse_id AND item_id = :item_id
     FOR UPDATE;
    
    -- Evaluasi stok dalam kondisi terkunci
    IF qty < :requested_qty THEN
        ROLLBACK;
        RAISE EXCEPTION 'Stok tidak mencukupi';
    ELSE
        UPDATE inventory_stocks
        SET qty = qty - :requested_qty
        WHERE warehouse_id = :warehouse_id AND item_id = :item_id;
        
        INSERT INTO inventory_ledger (...);
        COMMIT;
    END IF;
    ```
  - Permintaan transaksi kedua akan menunggu (*wait queue*) hingga transaksi pertama selesai di-commit, kemudian mengevaluasi sisa saldo aktual (15 Meter) dan secara konsisten melempar validasi stok tidak mencukupi.
  - **Urutan penguncian multi-SKU:** bila satu SPK memuat banyak SKU, baris `inventory_stocks` **selalu dikunci berurutan menaik berdasarkan `item_id`** (dan `warehouse_id`), bukan urutan input. Transfer antar gudang mengunci **dua gudang berurutan menaik berdasarkan `warehouse_id`**. Tanpa ini, dua transaksi yang menyentuh SKU/gudang sama dengan urutan berbeda dapat saling mengunci (*deadlock*).
  - **Pagar terakhir di database:** `CONSTRAINT chk_stock_non_negative CHECK (qty >= 0)` pada `inventory_stocks`. Penguncian aplikasi mencegah balapan; constraint ini menjamin tidak ada jalur kode yang lolos.

#### 2. Pencegahan Double-Submit (*Idempotency Key*)
- Tombol aksi kritis pada frontend (*"Approve Gaji"*, *"Approve Opname"*, *"Simpan Penerimaan"*, *"Simpan Pengiriman"*) dinonaktifkan (*disabled + loading spinner*) seketika setelah klik pertama.
- Permintaan ke backend menyertakan *Client-Generated Idempotency Key* (UUID v4) pada header `X-Idempotency-Key`.
- Backend **menyimpan key ke tabel `idempotency_keys`** dengan constraint UNIQUE (`key`, `scope`), dan memeriksanya **sebelum** membuka transaksi database:
  - Key baru → proses normal, simpan key + referensi hasil.
  - Key sudah ada + `request_hash` sama → **kembalikan respons lama** tanpa efek samping.
  - Key sudah ada + `request_hash` berbeda → tolak `409 Conflict`.
- Kolom `idempotency_key` pada dokumen (`payrolls`, `goods_receipts`, `delivery_orders`, `stock_opnames`) memberi jejak audit tambahan, tetapi **bukan** pengganti validasi tabel.
- **Catatan penting:** memeriksa status dokumen saja **tidak cukup** untuk transaksi seperti penerimaan barang, karena penerimaan parsial berikutnya tetap legal dan tidak punya status tunggal yang bisa dijadikan patokan. Karena itu tabel `idempotency_keys` wajib.

#### 3. Anti-Overlap Periode Payroll (level database)
- `payrolls` memiliki kolom turunan `binding_period` (`daterange`) yang hanya terisi untuk status `SUBMITTED_FOR_APPROVAL`, `APPROVED`, dan `PAID`.
- Constraint `EXCLUDE USING gist (binding_period WITH &&)` menolak dua periode yang tumpang tindih pada status mengikat.
- Efeknya: dua Admin tidak dapat menghitung periode yang sama secara bersamaan, **tetapi** periode yang di-reject tetap bebas diperbaiki menjadi `DRAFT` lalu dihitung ulang. Ini menyelesaikan konflik spesifikasi antara "draf terkunci saat SUBMITTED" dan "reject kembali ke DRAFT".

#### 4. Penomoran Dokumen Atomik
- Tabel `document_sequences` menyimpan (`doc_type`, `period_key`) → `last_number`.
- Pengambilan nomor wajib di dalam transaksi: `SELECT ... FOR UPDATE` pada baris sequence, lalu increment.
- Mencegah nomor ganda yang menjadi pain point awal (`PO/BULAN/TAHUN/URUT`).

#### 5. Idempotensi Void
- `void_transactions.original_ledger_id` bersifat UNIQUE — satu transaksi tidak dapat di-void dua kali meski dua Admin menekan bersamaan; yang kedua menerima error constraint.

### 5.3 Arsitektur & Spesifikasi Tumpukan Teknologi (*Technology Stack Specification*)

Untuk memenuhi seluruh kebutuhan fungsional (28 use cases), keandalan konkurensi data, dan kecepatan pengembangan internal konveksi, sistem menggunakan arsitektur **Modern Monolith** terintegrasi:

```
+---------------------------------------------------------------------------------------+
|                                FRONTEND LAYER (CLIENT)                                |
|  React 18/19 (TypeScript) + Inertia.js v2 Client + Tailwind CSS + Shadcn UI (Radix)   |
|  - TanStack Table v8 (Data Table Presensi & Mutasi)                                   |
|  - Recharts (Visualisasi Dasbor Eksekutif Direksi)                                    |
|  - Lucide React (Sistem Ikonografi Standar)                                           |
+-------------------------------------------+-------------------------------------------+
                                            |
                                            | (Inertia HTTP Protocol / JSON Protocol)
                                            v
+---------------------------------------------------------------------------------------+
|                                BACKEND LAYER (SERVER)                                 |
|  Laravel 13.x (PHP 8.4+)                                                              |
|  - Routing, Middleware & Form Request Validation                                      |
|  - Eloquent ORM + Pessimistic Row Locking (`SELECT ... FOR UPDATE`)                   |
|  - Spatie Laravel-Permission (RBAC 6 Peran: Admin, Admin Gudang, Admin Absensi, Gudang, Mandor, Direksi) |
|  - Laravel Queue & Worker (Background Ingestion CSV & Bulk PDF)                       |
|  - Laravel Excel / OpenSpout (Streaming Parser CSV Fingerprint & Excel Exporter)      |
|  - Barryvdh DomPDF / Spatie Browsershot (Generator Slip Gaji, PO, SPK, Surat Jalan)   |
|  - HttpOnly Cookie Session Guard (Proteksi Token XSS & Brute Force Lockout)           |
+-------------------------------------------+-------------------------------------------+
                                            |
                                            | (ACID Transactions & MVCC Concurrency Engine)
                                            v
+---------------------------------------------------------------------------------------+
|                                 DATABASE & STORAGE                                    |
|  - Database: PostgreSQL 16+ (ACID, MVCC, JSONB, GIN & B-Tree Indexes)                 |
|  - Cache & Queue Driver: Redis / Database Driver                                      |
|  - Dokumen Storage: Local Encrypted Storage / Object Storage (Signed Temporary URL)  |
+---------------------------------------------------------------------------------------+
```

#### 1. Rincian Komponen Arsitektur Utama

| Layer / Domain | Teknologi Terpilih | Justifikasi Teknis & Keselarasan Sistem |
| :--- | :--- | :--- |
| **Backend Framework** | **Laravel 13.x (PHP 8.4+)** | Ekosistem enterprise paling matang untuk aplikasi ERP. Menyediakan transaksi database ACID, abstraksi Queue latar belakang, sistem otentikasi sesi bawaan, serta manajemen event/audit trail yang tangguh. |
| **Frontend Library** | **React 18 / 19 (TypeScript)** | Menangani antarmuka tabel dinamis berkepadatan tinggi (koreksi presensi massal, matriks komponen gaji, kalkulasi otomatis baris PO/Surat Jalan) dengan performa render optimal. |
| **Pola Integrasi (Glue)** | **Inertia.js v2** | Menghubungkan Laravel dan React sebagai *Single-Page Application (SPA)* tanpa perlu membangun REST API terpisah. Memberikan kecepatan delivery 2x lipat, navigasi tanpa reload halaman, dan eliminasi kompleksitas sinkronisasi state/token. |
| **Sistem Desain & UI** | **Tailwind CSS + komponen internal (target Shadcn UI)** | Implementasi awal memakai komponen internal berbasis Tailwind. Shadcn/Radix tetap target saat tabel dan dialog operasional diperluas. |
| **Ikonografi** | **SVG inline (target Lucide React)** | Implementasi awal memakai SVG inline; Lucide React belum dipasang. |
| **Basis Data Relasional** | **PostgreSQL 16+** | Standar basis data enterprise dengan dukungan penuh transaksi ACID, MVCC concurrency, tipe data JSONB terindeks GIN untuk audit trail, check constraints fisik (stok $\ge 0$), dan penguncian baris pesimis (*pessimistic row locking*). |
| **Tabel Data Kompleks** | **HTML table + Tailwind (target TanStack Table v8)** | Implementasi awal memakai tabel native; TanStack Table belum dipasang. |
| **Visualisasi Dasbor** | **Kartu KPI (target Recharts)** | Recharts belum dipasang; dasbor awal memakai kartu KPI. |
| **Otorisasi & Keamanan** | **Spatie Laravel-Permission** | Mengisolasi akses menu dan aksi operasional secara ketat sesuai **6 peran** (Admin, Admin Gudang, Admin Absensi, Staf Gudang, Mandor, Direksi) dengan *Gate* dan *middleware role*. |
| **Pengolahan Dokumen** | **Backlog: DomPDF / Browsershot** | Generator PDF belum diimplementasikan. |
| **Pemrosesan CSV & Excel** | **Backlog: Laravel Excel / OpenSpout** | Impor CSV dan ekspor Excel belum diimplementasikan. |

---

## 6. Standar Desain Antarmuka Global (*Global UI Standards*)

### 6.1 Pedoman Tampilan Data Kosong (*Standard Empty States*)
Setiap halaman daftar, tabel, atau kartu ringkasan yang belum memuat baris data wajib mengikuti format visual standar:
1. Menampilkan ilustrasi grafis atau ikon SVG monokrom berukuran $64 \times 64\text{ px}$.
2. Menampilkan judul status tegas dan deskripsi panduan yang kontekstual.
3. Menyediakan tombol aksi utama (*Call-to-Action / CTA*) jika peran pengguna memiliki wewenang membuat data baru.

| Halaman / Komponen | Teks Judul & Deskripsi Empty State | Tombol Aksi (CTA) |
| :--- | :--- | :--- |
| **Daftar Purchase Order** | *"Belum Ada Purchase Order. Buat dokumen PO untuk memesan bahan baku ke vendor."* | `+ Buat PO Baru` (Admin) |
| **Penerimaan Barang Gudang** | *"Tidak Ada Penerimaan Tertunda. Seluruh barang dari vendor telah diterima lengkap."* | `Lihat Riwayat Penerimaan` |
| **Antrean Approval Direksi** | *"Semua Beres! Tidak ada draf penggajian atau stock opname yang menunggu persetujuan Anda."* | — |
| **Rekapitulasi Kehadiran** | *"Data Presensi Masih Kosong. Silakan unggah berkas log CSV mesin fingerprint untuk memulai."* | `Upload Berkas CSV` (Admin) |
| **Log Audit Trail** | *"Belum ada riwayat aktivitas yang sesuai dengan kriteria filter yang Anda terapkan."* | `Reset Filter` |

### 6.2 Standar Navigasi Tabel, Pencarian & Paginasi
- **Paginasi Default:** 25 baris per halaman, dengan pilihan opsi dropdown: 25, 50, dan 100 baris.
- **Bilah Pencarian Global (*Global Search Bar*):** Diletakkan di atas kanan setiap tabel dengan mekanisme *debounce input* 400ms untuk meminimalisasi beban query database.
- **Filter Standar per Modul:**
  - *Tabel PO:* Filter Status (`ORDERED`, `PARTIALLY_RECEIVED`, `COMPLETED`, `CANCELLED`), Dropdown Vendor, dan Rentang Tanggal.
  - *Tabel Mutasi Stok:* Filter Kategori Barang, Jenis Mutasi (`IN`, `OUT`, `VOID`), dan Rentang Tanggal.
  - *Tabel Karyawan:* Filter Departemen, Role Jabatan, dan Status Aktif.

### 6.3 Panduan Tata Letak Antarmuka Kritis (*Wireframe Architecture Specifications*)

```
[Layout A: Halaman Column Mapping CSV Presensi]
+-------------------------------------------------------------------------------+
| Upload File Log Presensi (Drag & Drop / Browse .csv, .xlsx)                  |
+-------------------------------------------------------------------------------+
| Pilihan Profil Template: [ Dropdown: Mesin ZKTeco Pabrik V ] [ Simpan Preset ]|
| Format Tanggal         : [ Dropdown: dd/mm/yyyy  |  mm/dd/yyyy         V ]   |
+-------------------------------------------------------------------------------+
| Preview 3 Baris Data Teratas dari File:                                       |
| [ Baris 1:  101  |  2026-11-01 07:55:12  |  Check-In  |  Terminal 1 ]          |
| [ Baris 2:  102  |  2026-11-01 08:04:11  |  Check-In  |  Terminal 1 ]          |
+-------------------------------------------------------------------------------+
| Petakan Kolom CSV ke Sistem:                                                  |
| 1. PIN / ID Fingerprint : [ Dropdown Kolom: Col 1 (101)                V ]    |
| 2. Tanggal & Jam        : [ Dropdown Kolom: Col 2 (2026-11-01 07:55:12) V ]   |
| 3. Status Presensi      : [ Dropdown Kolom: Col 3 (Check-In)           V ]    |
|    (Kosong = sistem menebak: scan pertama = masuk, terakhir = pulang)         |
+-------------------------------------------------------------------------------+
|                                       [ Batal ]  [ Proses & Validasi Data > ] |
+-------------------------------------------------------------------------------+

[Layout B: Halaman Review & Approval Penggajian Bulanan (Tampilan Direksi)]
+-------------------------------------------------------------------------------+
| Draf Penggajian Periode: 01 Nov 2026 s/d 30 Nov 2026           Status: REVIEW |
| Ringkasan: Total Pegawai: 42 Orang | Total Net Payroll: Rp 78.450.000         |
+-------------------------------------------------------------------------------+
| RINGKASAN VARIANS vs PERIODE LALU:                                            |
|  Pegawai baru: 2  |  Pegawai keluar: 1  |  Perubahan gaji: 3  |  Net: +4,2%  |
+-------------------------------------------------------------------------------+
| Filter Divisi: [ Semua Divisi V ]            Pencarian: [ Cari Nama/NIP... ]  |
+----+--------------+-----------+----------+----------+---------+--------+-------------+
|NIP | Nama         | Jabatan   | Pokok    | Tunjangan| Lembur  | Denda  | Kasbon| Net |
+----+--------------+-----------+----------+----------+---------+--------+-------------+
|004 | Budi Santoso | Penjahit  | 1.500.000|  200.000 | 120.000 | -40.000| -0     |1.780.000|
|012 | Siti Aminah  | Pemotong  | 1.400.000|  180.000 |   0     | -80.000| -200.000|1.300.000|
|!09 | Joko Warsito | Helper    | 1.000.000|    0     |   0     |-1.100.000| -0    | Rp 0 [!] |
|    |              |           |          |          |         |        | Hutang bawa: Rp 100.000 |
+----+--------------+-----------+----------+----------+---------+--------+-------------+
| Tombol Aksi: [ Tolak Draf & Beri Catatan ]   [ Setujui & Kunci Gaji ]         |
|              (mewajibkan konfirmasi ulang sandi)                              |
+-------------------------------------------------------------------------------+

[Layout C: Halaman Input Stock Opname Fisik — BLIND COUNT (Tampilan Staf Gudang)]
+-------------------------------------------------------------------------------+
| Sesi Opname Fisik Gudang — Tanggal: 30 Nov 2026               Status: DRAFT   |
+-------------------------------------------------------------------------------+
| Kategori: [ Bahan Baku Kain V ]                                               |
| CATATAN: Kolom "Stok Sistem" SENGAJA disembunyikan (blind count).            |
|          Hitung fisik apa adanya, jangan menyesuaikan ke sistem.             |
+----+-----------------------+-----------+---------------+-----------------------+
|SKU | Nama Barang / Varian  | Satuan    | Fisik Real    | Alasan Selisih        |
+----+-----------------------+-----------+---------------+-----------------------+
|K01 | Katun Toyobo Putih    | Meter     | [ 430 ]       | [ Susut Ujung      V ]|
|K02 | Drill Nagata Biru     | Meter     | [ 200 ]       | [ — (tidak berubah) ] |
+----+-----------------------+-----------+---------------+-----------------------+
|                                     [ Simpan Draf ]  [ Ajukan ke Direksi > ]  |
+-------------------------------------------------------------------------------+

[Layout D: Papan SPK Produksi (Tampilan Mandor — Responsif Ponsel)]
+-------------------------------------------------------------------------------+
| SPK/202612/0007  |  Kemeja Oxford Slim  |  Penjahit: Budi  |  Tenggat: 12 Des |
| Status: IN_PROGRESS                                    Varians Rekonsiliasi: 0  |
+-------------------------------------------------------------------------------+
| Target vs Hasil per Ukuran:                                                   |
|  Ukuran  | Target | Good | Reject |  Aksi                                     |
|  S       |   50   |  40  |   2    |  [ + Catat Hasil ]                        |
|  M       |   80   |  60  |   1    |  [ + Catat Hasil ]                        |
|  L       |   80   |  55  |   0    |  [ + Catat Hasil ]                        |
+-------------------------------------------------------------------------------+
| Kain Keluar: 380 m  |  Sisa Kembali: 12 m  |  Kain Terpakai: 360 m            |
|  [ Catat Retur Sisa Kain ]                    [ Tutup SPK (bila lengkap) ]   |
+-------------------------------------------------------------------------------+
```

---

## 7. Analisis Kebutuhan Non-Fungsional Perangkat Lunak (*Non-Functional Requirements Analysis*)

Bagian ini menjelaskan **kebutuhan perilaku (*behavioral & performance requirements*)** yang wajib dimiliki oleh perangkat lunak. Kebutuhan ini dirumuskan sebagai **kalimat pernyataan harapan (*expectation statements*) yang mengikat dan harus dipenuhi oleh tim implementasi / engineering** dalam membangun sistem operasional konveksi, mencakup aspek performa, efektivitas sumber daya, kemudahan penggunaan (*usability*), keamanan (*security*), serta dukungan lingkungan (*environment support*).

---

### 7.1 Matriks Kalimat Harapan Kebutuhan Non-Fungsional (Expectation Statements)

| ID NFR | Kategori Kebutuhan | Parameter Perilaku Sistem | Kalimat Harapan untuk Tim Implementasi | Metrik Pengujian & Ambang Batas |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-PERF-01** | **Performa** | Latensi Pemuatan Halaman (*Page Load*) | Perangkat lunak diharapkan mampu memuat halaman antarmuka tabel master dan daftar transaksi dengan cepat agar alur kerja operasional staf tidak terhambat. | Latensi respons (P95) $\le 1.5$ detik pada pagination 25 baris data. |
| **NFR-PERF-02** | **Performa** | Kecepatan Parsing Batch CSV Presensi | Perangkat lunak diharapkan mampu memproses pengunggahan dan pemetaan berkas log presensi berukuran besar tanpa menyebabkan antarmuka mengalami *freeze* atau *timeout*. | Parsing 1.000 baris log $\le 3.0$ detik; parsing 10.000 baris log $\le 12.0$ detik. |
| **NFR-PERF-03** | **Performa** | Kecepatan Kalkulasi Payroll Massal | Perangkat lunak diharapkan mampu mengkalkulasi seluruh komponen gaji dinamis (pokok, lembur, denda poin, kasbon, **upah borongan**) untuk ratusan pegawai secara serentak dalam hitungan detik. | Kalkulasi draf gaji untuk 200 pegawai aktif selesai dalam waktu $\le 8.0$ detik. |
| **NFR-PERF-04** | **Performa** | Kecepatan Rendering Dokumen PDF | Perangkat lunak diharapkan mampu menghasilkan berkas cetak resmi (PO, Surat Jalan, SPK, Slip Gaji) secara instan saat tombol cetak ditekan oleh staf lapangan. | Single PDF generation $\le 2.0$ detik; Bulk 100 slip gaji via queue background $\le 45.0$ detik. |
| **NFR-PERF-05** | **Performa** | Konkurensi Pengguna Aktif (*Concurrency*) | Perangkat lunak diharapkan mampu melayani akses simultan dari seluruh divisi (Admin, Gudang, **Mandor**, Direksi) tanpa penurunan performa sistem yang signifikan. | Mendukung minimal 15 pengguna simultan secara bersamaan tanpa lonjakan latensi. |
| **NFR-RES-01** | **Efektivitas Sumber Daya** | Efisiensi Memori & Beban Server | Tim implementasi diharapkan mengoptimasi alokasi RAM dan penggunaan CPU server, terutama saat menangani proses berat seperti parsing berkas atau ekspor data. | Konsumsi memori server $\le 512$ MB per proses worker; CPU utilization rata-rata $\le 60\%$. |
| **NFR-RES-02** | **Efektivitas Sumber Daya** | Optimasi Query Database (*Query Efficiency*) | Perangkat lunak diharapkan menerapkan teknik *eager loading*, indeks database pada kolom pencarian/relasi asing, serta menghindari masalah *N+1 query*. | Tidak ada query N+1; eksekusi query transaksi database rata-rata $\le 50$ milidetik. |
| **NFR-RES-03** | **Efektivitas Sumber Daya** | Efisiensi Penyimpanan Berkas (*Storage*) | Perangkat lunak diharapkan membatasi ukuran berkas upload dan mengompresi PDF arsip agar media penyimpanan server tidak cepat penuh. | Ukuran berkas PDF slip gaji rata-rata $\le 150$ KB; batas upload file log presensi dibatasi maksimal 10 MB. |
| **NFR-USE-01** | **Kemudahan Penggunaan** | Kurva Pembelajaran Cepat (*Learnability*) | Perangkat lunak diharapkan memiliki alur navigasi yang intuitif sehingga staf gudang dan admin dapat mengoperasikan sistem tanpa memerlukan pelatihan teknis lebih dari 1 jam. | Pengguna baru dapat menyelesaikan 1 transaksi penerimaan barang mandiri dalam waktu $\le 3$ menit. |
| **NFR-USE-02** | **Kemudahan Penggunaan** | Aksesibilitas Lapangan (*Field Usability*) | Antarmuka modul gudang diharapkan ramah sentuhan (*touch-friendly*) dan nyaman digunakan pada perangkat tablet dengan kondisi pencahayaan gudang konveksi yang dinamis. | Elemen tombol aksi minimal $44 \times 44\text{ px}$; ukuran font body minimal 14px; kontras rasio warna minimal 4.5:1 (WCAG AA). |
| **NFR-USE-03** | **Kemudahan Penggunaan** | Kejelasan Pesan Kesalahan (*Error Clarity*) | Perangkat lunak diharapkan menyajikan pesan kesalahan (*error message*) dalam bahasa Indonesia yang manusiawi, solutif, dan bebas dari istilah teknis koding mentah. | Setiap pesan validasi wajib menyertakan: (1) letak kesalahan dan (2) tindakan perbaikan yang harus dilakukan. |
| **NFR-USE-04** | **Kemudahan Penggunaan** | Penyajian Satuan Ganda (*Human-Readable*) | Perangkat lunak diharapkan menampilkan stok persediaan secara otomatis dalam format konversi gabungan yang lazim digunakan di konveksi (Roll + Meter). | Tampilan antarmuka menyajikan informasi format ganda: *"450 Meter [4 Roll + 50 Meter]"*. |
| **NFR-SEC-01** | **Keamanan** | Proteksi Kredensial & Kriptografi Sandi | Perangkat lunak diharapkan mengamankan kata sandi pengguna menggunakan algoritma *hashing* yang teruji secara industri dan kebal terhadap serangan kamus (*dictionary attack*). | Sandi dienkripsi dengan algoritma Bcrypt (cost factor min 10) atau Argon2id; tidak ada sandi disimpan dalam teks biasa. |
| **NFR-SEC-02** | **Keamanan** | Pencegahan Serangan Brute-Force & Bot | Perangkat lunak diharapkan mampu mendeteksi dan menangkal upaya pembobolan akun secara paksa pada antarmuka login. | Akun dikunci otomatis 15 menit setelah 5x gagal login berturut-turut; rate limiting 10 request/menit per IP. |
| **NFR-SEC-03** | **Keamanan** | Integritas Transaksi (*Anti-Race Condition*) | Perangkat lunak diharapkan menjamin keakuratan saldo stok persediaan dan mencegah terjadinya angka stok negatif pada kondisi transaksi keluar bersamaan. | Operasi mutasi stok wajib dibungkus dalam blok ACID Transaction dengan *pessimistic locking* (`SELECT ... FOR UPDATE`). |
| **NFR-SEC-04** | **Keamanan** | Anti-Manipulasi Data (*Immutability & Audit*) | Perangkat lunak diharapkan menjaga integritas histori transaksi masa lalu dan merekam seluruh rekam jejak aktivitas tanpa celah pengubahan secara sepihak. | Tabel log audit bersifat *append-only* **ditegakkan trigger PostgreSQL** (deny UPDATE/DELETE) — bukan hanya konvensi aplikasi; master data menggunakan *Soft Delete*. |
| **NFR-SEC-05** | **Keamanan** | Proteksi Tautan Dokumen Privat (*Document Security*) | Perangkat lunak diharapkan melindungi berkas PDF berisi data sensitif (seperti slip gaji pegawai) agar tidak bisa diakses sembarang orang tanpa login. | Tautan unduh PDF menggunakan *Signed Temporary URL* dengan masa kedaluwarsa maksimal 60 menit. |
| **NFR-SEC-06** | **Keamanan** | Pemisahan Wewenang Maker-Checker *(baru v1.5)* | Perangkat lunak diharapkan menjamin bahwa penyusun draf gaji tidak dapat mengotorisasi drafnya sendiri melalui jalur mana pun, termasuk pengambilalihan akun. | Admin **ditolak (HTTP 403)** saat mengelola/reset akun Direksi; Approval Direksi mewajibkan konfirmasi ulang sandi; aksi tercatat `APPROVE` di audit trail. |
| **NFR-SEC-07** | **Keamanan** | Perlindungan Data Pribadi *(baru v1.5)* | Perangkat lunak diharapkan melindungi data upah pegawai sesuai UU PDP dan mencatat setiap akses massal terhadapnya. | Setiap pembacaan massal data gaji dan setiap ekspor dicatat sebagai `VIEW_SALARY` / `EXPORT`; akses dibatasi peran; retensi data upah ditetapkan pada §7.8. |
| **NFR-ENV-01** | **Dukungan Lingkungan** | Kompatibilitas Runtime & Database | Perangkat lunak diharapkan kompatibel dan dapat dijalankan secara optimal pada lingkungan server yang telah tersedia di infrastruktur lokal. | Beroperasi optimal pada runtime PHP 8.4+ / Node.js 22+, Composer 2.x, dan Database PostgreSQL 16+ (PostgreSQL Client & `pdo_pgsql`). |
| **NFR-ENV-02** | **Dukungan Lingkungan** | Dukungan Multi-Peramban (*Browser Support*) | Perangkat lunak diharapkan dapat diakses dengan tata letak visual yang presisi di seluruh peramban web modern tanpa memerlukan instalasi plugin tambahan. | Kompatibel penuh dengan Google Chrome 95+, Mozilla Firefox 95+, Microsoft Edge 95+, dan Apple Safari 15+. |
| **NFR-ENV-03** | **Dukungan Lingkungan** | Ketahanan Jaringan Lemah (*Network Resilience*) | Perangkat lunak diharapkan toleran terhadap fluktuasi koneksi internet lokal di area pabrik/workshop konveksi tanpa merusak konsistensi data. | Dilengkapi SOP *offline fallback* formulir fisik. **Sistem TIDAK memiliki fitur sync offline** — data diinput ulang manual setelah koneksi pulih. Karena itu setiap transaksi menyimpan **tanggal transaksi aktual** terpisah dari `created_at`, dan batas 24 jam Void dihitung dari tanggal transaksi aktual tersebut, bukan dari waktu input. |

---

### 7.2 Keandalan, Ketersediaan & Pemeliharaan (*SLA & Reliability*)
- **Service Level Agreement (SLA) Ketersediaan:** **Target** ketersediaan 99.5% pada jam operasional (Senin–Sabtu, 07:00–18:00 WIB). Karena sistem berjalan pada satu VPS tanpa redundansi, angka ini adalah target operasional, **bukan jaminan kontraktual**.
- **Jadwal Pemeliharaan Terjadwal (Maintenance Window):** Pemeliharaan dilakukan di luar jam kerja (Hari Minggu, 22:00–02:00 WIB).
- **Prosedur Cadangan Operasional (*Offline Fallback*):** Jika koneksi internet lokal padam atau server down, Staf Gudang mencatat mutasi pada formulir fisik standar; data wajib diinput maksimal 2 jam setelah konektivitas pulih, dengan **tanggal transaksi aktual** (bukan tanggal input).

### 7.3 Tolok Ukur Kinerja Sistem (*Performance Latency Benchmarks*)

| Jenis Operasi / Permintaan Sistem | Target Latensi Maksimum (P95) | Kondisi Pengujian Beban |
| :--- | :--- | :--- |
| Pemuatan Halaman Utama / Tabel Master | $\le 1.5$ detik | Pagination 25 baris data |
| Upload & Parsing Log CSV (1.000 Baris) | $\le 3.0$ detik | Ukuran file normal (~150 KB) |
| Upload & Parsing Log CSV (10.000 Baris)| $\le 12.0$ detik | Ukuran file besar (~1.5 MB) |
| Kalkulasi Batch Draf Gaji (200 Pegawai) | $\le 8.0$ detik | Menghitung seluruh komponen dinamis |
| Pembuatan Single PDF (Slip Gaji / SPK) | $\le 2.0$ detik | Engine DomPDF / Chromium |
| Pembuatan Bulk PDF Slip Gaji (100 Slip) | $\le 45.0$ detik | Diproses melalui antrean latar belakang (*background job*)|
| Pengguna Bersamaan (*Concurrent Users*) | Mendukung $\ge 15$ user simultan | 3 Admin + 8 Gudang + 2 Direksi + 2 Cadangan |

### 7.4 Aksesibilitas & Kompatibilitas Peramban (*Accessibility & Browser Matrix*)
- **Aksesibilitas Visual:** Kontras rasio warna minimal 4.5:1 untuk teks biasa dan 3:1 untuk teks besar/elemen UI grafis mengacu pada standar WCAG 2.1 Level AA. Ukuran font body text minimal 14px dan label formulir minimal 12px.
- **Responsivitas Perangkat:**
  - **Ponsel (wajib untuk modul Gudang & Mandor):** $360 \times 640\text{ px}$ ke atas. Persona Pak Joko memakai smartphone Android standar dan Bu Rina (Mandor) bekerja dari ponsel. Modul **penerimaan barang, mutasi keluar, input hasil jahit, retur sisa kain, dan opname** wajib dapat diselesaikan dari ponsel tanpa scroll horizontal.
  - **Tablet Landscape:** $1024 \times 768\text{ px}$ untuk meja gudang.
  - **Desktop:** $1280 \times 800\text{ px}$ hingga $1920 \times 1080\text{ px}$ untuk Admin & Direksi.
- **Matriks Kompatibilitas Browser:**
  - *Didukung Penuh:* Google Chrome versi 95+, Mozilla Firefox versi 95+, Microsoft Edge versi 95+, dan Apple Safari versi 15+.
  - *Ditolak / Diblokir:* Internet Explorer (seluruh versi); sistem menampilkan halaman blokir ramah pengguna.

### 7.5 Strategi Pencadangan & Pemulihan Bencana (*Backup & Disaster Recovery*)
- **Frekuensi Pencadangan:** Snapshot database otomatis **setiap hari pukul 01:00 WIB**, ditambah **arsip WAL (Write-Ahead Log)** berkelanjutan agar RPO dapat ditekan jauh di bawah 24 jam.
- **Retensi Berkas Cadangan:** *rolling 30 hari*.
- **Target RPO (Recovery Point Objective):** **≤ 15 menit** dengan WAL archiving (bukan lagi 24 jam). Tanpa WAL, kehilangan sehari transaksi stok dan persetujuan tidak dapat diterima.
- **Target RTO (Recovery Time Objective):** Maksimal 4 jam.
- **Lokasi Cadangan:** **wajib di luar VPS aplikasi** (object storage / server terpisah). Cadangan yang tersimpan di server yang sama tidak melindungi dari kegagalan disk.
- **Uji Pemulihan:** simulasi restore wajib dilakukan minimal sekali sebelum go-live dan setiap kuartal.
- **Penyimpanan Dokumen PDF:** direktori terproteksi / Object Storage; tautan unduh via *Signed Temporary URL* 60 menit.

### 7.6 Matriks Ketergantungan Awal & Prasyarat (*Dependencies & Prerequisites*)

| Komponen Dependensi | Penanggung Jawab (*Owner*) | Target Penyelesaian | Dampak Kritis / Blocker |
| :--- | :--- | :--- | :--- |
| **Keputusan bisnis §7.8 yang masih terbuka** | Direksi / Owner Konveksi | **Sebelum Sprint 1** untuk item yang memblokir master data; sisanya sebelum Sprint 3 | **Blocker tertinggi** — tanpa ini kalkulasi payroll & SPK tidak bisa diimplementasikan |
| Berkas Logo Usaha Hi-Res (PNG/SVG) | Direksi / Owner | Sebelum Sprint 2 (mesin PDF dimajukan) | Blocker generator kop surat PDF |
| **Sampel Berkas Ekspor CSV Fingerprint (≥ 3 merek berbeda)** | Admin Absensi | **Sebelum Sprint 1 berakhir** (spike parser) | Blocker parser column mapping; komponen paling berisiko |
| Data Master Awal Pegawai, Jabatan, **Divisi & Skema Bayar** | Bagian HR / Admin | Sebelum Sprint 1 | Blocker data seeding master data & uji kalkulasi gaji |
| **Master Jenjang/ Grade & Tunjangan Jabatan** | Admin / Direksi | Sebelum Sprint 1 | Blocker kalkulasi gaji; nominal harus disepakati |
| **Daftar Gudang, Satuan & Saldo Awal per Gudang** | Admin Gudang | Sebelum Sprint 2 | Blocker pengujian inventori per gudang |
| Data Master Awal Bahan Kain, **Lot/Celup** & Vendor | Staf Gudang | Sebelum Sprint 2 | Blocker pengujian modul inventori |
| **Perangkat gudang (tablet/ponsel, WiFi, printer label/barcode)** | Tim IT / Staf Gudang | Sebelum Sprint 2 | Blocker UAT lapangan; NFR-USE-02 tidak bisa diuji tanpa perangkat nyata |
| **Data 2–3 periode payroll lama (Excel) untuk parallel run** | Admin Konveksi | Sebelum Sprint 3 | Blocker validasi kalkulasi & migrasi saldo |
| Penyediaan Server VPS & Domain Web | Tim IT / Infrastruktur | **TERSEDIA (Ready di sidewa-vps)** | Server aktif (Ubuntu 24.04, 4 vCPU, 4GB RAM, Docker + Coolify v4 + Traefik Auto-SSL). Rujukan teknis: `docs/DEPLOYMENT_GUIDE.md` |
| **Keputusan engine PDF: DomPDF vs Chromium/Browsershot** | Tim Engineering | Sebelum Sprint 2 | Chromium menambah ~300 MB RAM; VPS hanya punya 1.3 GiB bebas. **Rekomendasi: DomPDF** |

### 7.7 Panduan Inisialisasi & Data Seeding Sistem (*Initial Setup Sequence*)
1. Eksekusi migration awal membuat **satu akun Admin pertama** (username: `admin_konveksi`, password sementara wajib diganti saat login perdana).
   > **Perbaikan v1.6:** akun pertama ber-peran `ADMIN`; **akun Direksi harus dibuat terpisah oleh Direksi sendiri** (bukan oleh Admin). Peran yang di-seed ada 6: `ADMIN`, `ADMIN_GUDANG`, `ADMIN_ABSENSI`, `GUDANG`, `MANDOR`, `DIREKSI`.
2. Urutan penginputan data master (*Seed Sequence*) yang disyaratkan:
   $$\text{Kalender Kerja} \rightarrow \text{Jadwal Kerja} \rightarrow \text{Divisi} \rightarrow \text{Jabatan} \rightarrow \text{Jenjang/ Grade} \rightarrow \text{Tunjangan Jabatan} \rightarrow \text{Master Pegawai} \rightarrow \text{Payroll Config} \rightarrow \text{Tarif Borongan} \rightarrow \text{Gudang} \rightarrow \text{Satuan Barang} \rightarrow \text{Master Barang} \rightarrow \text{Vendor \& Pelanggan}$$
3. Seeder wajib mengisi `payroll_configs` (`attendance_allowance_daily=10000`, `overtime_rate_per_hour=10000`, `absence_divisor_days=26`, `sick_days_per_penalty=3`, tarif Rp/poin, plafon potongan), `salary_levels`, `division_allowance_rates`, `warehouses`, dan `work_calendars` (libur nasional tahun berjalan) — **tidak boleh kosong**.
4. Saldo awal persediaan diinput **per gudang** melalui formulir khusus *Inisialisasi Saldo Awal Stok*, dengan aturan:
   - Hanya dapat dijalankan **satu kali** dan **dikunci setelah go-live**.
   - Wajib diverifikasi melalui **satu sesi Stock Opname per gudang yang disetujui Direksi** setelah go-live, untuk membuktikan saldo awal benar.
   - Menghasilkan baris `INITIAL_BALANCE` pada `inventory_ledger` dengan `warehouse_id` agar dapat diaudit.

### 7.8 Keputusan Bisnis Terbuka *(diperbarui v1.6)*

> Bagian ini merangkum pertanyaan yang **harus dijawab pemilik usaha**. Tanpa jawaban
> ini, tim engineering akan menebak dan menghasilkan kalkulasi yang salah.

| # | Status | Pertanyaan | Mengapa Memblokir | Target |
| :---: | :---: | :--- | :--- | :--- |
| 1 | ✅ Selesai | Penjahit/pemotong dibayar **borongan, harian, atau campuran**? | Diputuskan: gaji pokok dari jenjang/grade + borongan produksi (`CAMPURAN`), periode bulanan | — |
| 2 | ✅ Selesai | Apakah ada **penjahit luar (makloon)**? | Diputuskan: Maklun adalah **divisi internal** yang mengerjakan jasa produksi (toll manufacturing), bukan mitra luar | — |
| 3 | ◑ Sebagian | **Matriks pelanggaran & bobot poin** keterlambatan | Denda telat tetap memakai poin; bobot per jenis keterlambatan masih perlu diisi | Sprint 3 |
| 4 | ✅ Selesai | **Tarif/pengali lembur** | Diputuskan: **Rp10.000/jam flat** untuk semua pegawai | — |
| 5 | ◑ Sebagian | **Plafon denda dan plafon potongan upah** per periode | `deduction_ceiling_percent` sudah ada; angka plafon belum ditetapkan | Sprint 3 |
| 6 | ◑ Sebagian | **Aturan kasbon**: plafon, maksimal cicilan, siapa yang menyetujui? | Metode `CICIL`/`LUNAS` sudah tetap; plafon & approver belum | Sprint 3 |
| 7 | ⏳ Terbuka | **Ambang nilai PO** yang mewajibkan persetujuan Direksi? | Mengisi `purchase_orders.requires_approval` | Sprint 2 |
| 8 | ⏳ Terbuka | **Konsumsi standar kain per pcs kemeja** (per ukuran)? | Dasar rumus varians SPK | Sprint 2 |
| 9 | ⏳ Terbuka | Saldo awal tiap SKU **per gudang**, dan siapa yang menyetujui? | Blocker go-live | Sebelum go-live |
| 10 | ⏳ Terbuka | Kebijakan **retensi data upah** (UU PDP) dan siapa yang berhak mengaksesnya? | Mengisi NFR-SEC-07 & kebijakan arsip | Sprint 4 |

---

## 8. Jadwal Rilis & Pembagian Sprint (*Implementation Roadmap*)

> **Disusun ulang v1.6.** Perubahan utama: master jenjang/grade, divisi, tunjangan, dan gudang
> masuk Sprint 1; stok per gudang + transfer masuk Sprint 2; formula payroll baru dan kasbon
> dua metode masuk Sprint 3.
>
> **Rencana eksekusi teknis rinci:** lihat [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md)
> untuk work breakdown per modul, urutan migrasi 53 tabel, strategi testing/CI, deployment,
> risiko, dan go-live checklist.

```
[Sprint 0: Sprint Nol — Keputusan & Bukti Teknis] (Durasi: 1 Minggu)
├── Konfirmasi keputusan §7.8 yang masih terbuka (poin 3, 5, 6 sebelum Sprint 3; 7–8 sebelum Sprint 2)
├── Spike parser CSV: uji 3 merek mesin fingerprint, ukur 10.000 baris
├── Keputusan engine PDF: DomPDF vs Browsershot (uji beban di VPS 4GB)
├── Siapkan akun Coolify + repo GitHub + pipeline Git-Ops
└── Bukti: dokumen keputusan + laporan spike

[Sprint 1: Fondasi, Autentikasi, RBAC & Master Data] (Durasi: 3 Minggu)
├── Inisialisasi Repositori, Arsitektur Database (PostgreSQL 16, trigger, constraint)
├── **RBAC Spatie**: 6 peran (ADMIN/ADMIN_GUDANG/ADMIN_ABSENSI/GUDANG/MANDOR/DIREKSI) + Policy
├── Modul US-AUTH-01 & US-AUTH-02 (Login, Lockout, Rate Limiting, Manajemen Akun)
├── Master Data: Kalender, Jadwal, **Divisi**, Jabatan, **Jenjang/Grade**, **Tunjangan Jabatan**, Pegawai + Skema Bayar (US-PAY-01, 02, 07)
├── Master Data: **3 Gudang**, Barang, Konversi Multi-Satuan (**Pack/Roll/Pcs**, Meter dasar), Lot, Valuasi (US-INV-01), Vendor, Pelanggan
├── Standar UI: Empty State, Paginasi 25/50/100, Search Debounce, **layout responsif dasar**
└── **UAT-1**: login & master data oleh Admin, Admin Gudang, Admin Absensi

[Sprint 2: Pengadaan, SPK, Gudang, Pengiriman & Mesin Dokumen] (Durasi: 4 Minggu)
├── Purchase Order + **ambang persetujuan** + Penerimaan Barang Parsial **per gudang** (US-INV-02)
├── **Entitas SPK penuh**: penerbitan, hasil jahit good/reject, retur sisa kain, rekonsiliasi (US-INV-07)
├── Mutasi Keluar Bahan terikat SPK + Pessimistic Locking **stok per gudang** + jalur darurat (US-INV-03)
├── **Transfer Stok Antar Gudang** + ledger `TRANSFER_OUT`/`TRANSFER_IN` (US-INV-08)
├── Pengiriman Barang Jadi dari **gudang barang jadi**, Surat Jalan (FK Pelanggan), retur pelanggan (US-INV-04)
├── Mesin Jurnal Balik / Void ≤ 24 Jam + penjagaan saldo negatif (US-INV-06)
├── Stock Opname **delta + blind count per gudang** + otorisasi Direksi (US-INV-05)
├── **Mesin PDF & Notifikasi In-App**
├── Idempotency key untuk seluruh mutasi
└── **UAT-2**: alur PO → GR → SPK → hasil jahit → transfer → Surat Jalan oleh Gudang & Mandor

[Sprint 3: Presensi, Penggajian Dinamis & Persuratan Gaji] (Durasi: 4 Minggu)
├── Ingestion Log CSV Presensi, Column Mapping, format tanggal, dedup (US-PAY-03)
├── Koreksi Kehadiran oleh **Admin Absensi** (status kehadiran ≠ ketepatan waktu), Lembur berjenjang, **custom point** (US-PAY-04)
├── **Kalkulator Gaji baru**: jenjang/grade, tunjangan hadir 10rb/hari, lembur 10rb/jam, potongan absen (gaji/26)+10rb, sakit 3→1, tunjangan jabatan pro-rata (US-PAY-05)
├── **Upah Borongan** dari hasil SPK + **Kasbon CICIL/LUNAS** (KF-PAY-09, US-PAY-08)
├── Approval Direksi + ringkasan varians + konfirmasi sandi + gaji negatif/carry-forward (US-PAY-06)
├── Slip Gaji PDF, Audit Trail Viewer, Notifikasi lengkap (US-AUDIT-01, US-NOTIF-01)
└── **UAT-3 + Parallel run payroll 1 periode** melawan Excel lama (selisih harus dijelaskan)

[Sprint 4: Dasbor, Pengujian Menyeluruh & Go-Live] (Durasi: 3 Minggu)
├── Dashboard Valuasi **per gudang + total** (avg_cost + WIP) & Low-Stock Alert (KF-DASH-01)
├── Analitik Payroll, daftar SPK dengan varians ≠ 0 (KF-DASH-02)
├── Ekspor Excel seluruh laporan + pencatatan audit `EXPORT` (KF-DASH-03)
├── Konfigurasi Backup harian + WAL archiving + uji restore (RPO ≤ 15 menit, RTO 4 jam)
├── Uji konkurensi mutasi stok simultan + transfer + uji beban P95
├── **UAT-4 & parallel run payroll periode ke-2** (syarat go-live)
├── Pelatihan pengguna (Admin, Admin Gudang, Admin Absensi, Gudang, Mandor, Direksi) + buku panduan singkat
└── Deployment production & Go-Live

[Fase 2: Peta Jalan Masa Depan / Future Enhancements]
├── Integrasi Otomatisasi Mesin Fingerprint (ADMS Push API / Local Bridge Daemon)
├── Perhitungan Lembur Semi-Otomatis dari Selisih Waktu Log Fingerprint
├── Modul Bill of Materials (BOM) dengan Kalkulasi Otomatis Susut Kain
├── Sales Order, Invoice, dan Manajemen Piutang Pelanggan
├── Modul Retur ke Vendor & Karantina Barang Cacat
├── Integrasi WhatsApp Business API untuk Distribusi Slip Gaji
└── Modul Akuntansi Lanjutan (Buku Kas & Pelaporan Pajak PPh 21 Otomatis)
```
