# Product Requirements Document (PRD)
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

| Metadata Proyek | Keterangan |
| :--- | :--- |
| **Nama Proyek** | Sistem Operasional & ERP Ringan Konveksi |
| **Versi Dokumen** | 1.4 (Production-Ready — Ratifikasi Basis Data PostgreSQL 16+ & Docker Coolify) |
| **Status** | Approved for Execution / Ready for Development |
| **Target Pengguna** | Admin Operasional, Staf Gudang, Direksi / Owner |
| **Penyusun** | Senior Product Manager & System Analyst |
| **Tanggal Efektif**| 30 November 2026 |
| **Changelog v1.4** | Menambahkan: (1) Migrasi dan ratifikasi resmi basis data ke PostgreSQL 16+ (ACID, MVCC, JSONB, GIN indexing, dan Check Constraints), (2) Tumpukan teknologi terpadu Laravel 11 + Inertia.js v2 + React 18/19 (TypeScript) + Shadcn UI (MIT), (3) Panduan kesiapan server dan deployment kontainer produksi ke `sidewa-vps` via Coolify Git-Ops. |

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
  - Autentikasi terpusat, pengamanan akun (lockout, rate limiting), dan RBAC 3 peran (Admin, Gudang, Direksi).
  - Master Jadwal Kerja (jam masuk/pulang standar, toleransi keterlambatan) yang dapat disetel per divisi.
  - Ingestion data presensi via upload file CSV/Excel dengan fitur **Column Mapping fleksibel & Template Profil Mesin**.
  - Koreksi manual status kehadiran (Izin, Sakit, Alpa, Dinas Luar) dan input jam lembur terverifikasi.
  - Penggajian dinamis berbasis master standar gaji role (dengan riwayat tanggal efektif / *salary history*), master poin potongan, dan master komponen tunjangan/potongan.
  - Validasi periode penggajian anti-duplikasi dan alur persetujuan (*approval*) draf gaji oleh Direksi.
  - Master barang dengan **konversi multi-satuan (*Unit Conversion*)**, master vendor, dan master pelanggan/klien.
  - Alur pengadaan bahan baku berbasis Purchase Order (PO) dan penerimaan fisik (*Goods Receipt*) dengan dukungan penerimaan parsial (*partial fulfillment*).
  - Mutasi keluar bahan baku (berdasarkan SPK Jahit) dan masuk barang jadi dengan **validasi stok negatif (*hard block*)**.
  - Pencatatan pengiriman barang jadi ke pelanggan dengan penerbitan Surat Jalan.
  - Mekanisme pembatalan transaksi (*Void*) dalam batas waktu 24 jam dengan pencatatan jurnal balik (*reverse entry*).
  - Penyesuaian stok (*Stock Opname*) dengan alur persetujuan Direksi sebelum saldo stok sistem terkoreksi.
  - Audit Trail Viewer (`US-AUDIT-01`) dan Notifikasi In-App (`US-NOTIF-01`).
  - Generator PDF resmi: PO Vendor, Surat Jalan, SPK Potong/Jahit, dan Slip Gaji Karyawan.
  - Dashboard analitik untuk Direksi & Admin.

- **Out-of-Scope (Fase 1 — Ditangguhkan ke Fase 2 atau Sistem Eksternal):**
  - Integrasi soket/API langsung secara *real-time* ke perangkat keras mesin fingerprint (menggunakan metode CSV pada MVP).
  - Modul akuntansi buku besar (*General Ledger*) dan integrasi perpajakan otomatis (PPh 21).
  - Modul otomatisasi *Bill of Materials* (BOM) dengan perhitungan persentase susut kain (*wastage percentage*).
  - Dukungan multi-cabang / multi-gudang (arsitektur dirancang khusus untuk 1 lokasi sentral pabrik konveksi).
  - Transaksi mata uang asing (hanya mendukung mata uang Rupiah / IDR).
  - Aplikasi mobile native (iOS / Android); aplikasi beroperasi sebagai responsive web application.
  - Modul retur barang jadi dari pelanggan (penanganan retur dilakukan via penyesuaian manual Stock Opname pada MVP).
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

### 3.2 Matriks Hak Akses Definitif (*Definitive RBAC Matrix*)

| Modul & Hak Fungsional | Admin | Staf Gudang | Direksi | Keterangan Aturan Kontrol |
| :--- | :---: | :---: | :---: | :--- |
| **Autentikasi & Profil Sendiri** | Full Access | Full Access | Full Access | Seluruh user terdaftar |
| **Manajemen Akun User & Reset Password** | **CRUD** | No Access | Read Only | Admin mengelola akun & reset password |
| **Master Pegawai, Role & Jadwal Kerja** | **CRUD** | No Access | Read Only | Admin mengelola data kepegawaian |
| **Master Komponen Gaji & Aturan Poin** | **CRUD** | No Access | Read Only | Admin mengonfigurasi skema denda |
| **Upload Log CSV Presensi & Mapping** | **Create, Read, Update**| No Access | Read Only | Admin mengunggah & memetakan kolom |
| **Koreksi Kehadiran (Izin/Sakit/Lembur)** | **Create, Read, Update**| No Access | Read Only | Sebelum draf disubmit ke Direksi |
| **Kalkulasi & Submit Draf Penggajian** | **Create, Read, Update**| No Access | Read Only | Admin menyusun draf (Maker) |
| **Otorisasi / Approval Gaji Bulanan** | No Access | No Access | **Approve / Reject** | Kewenangan mutlak Direksi (Checker) |
| **Cetak & Download Slip Gaji (PDF)** | Read, Export PDF | No Access | Read, Export PDF | Terbuka setelah status `APPROVED` |
| **Master Barang, Satuan & Konversi** | **CRUD** | Read Only | Read Only | Staf gudang hanya melihat katalog |
| **Master Vendor & Master Pelanggan** | **CRUD** | Read Only | Read Only | Admin mengelola relasi mitra |
| **Pembuatan Purchase Order (PO)** | **Create, Read, Update**| Read Only | Read Only | Admin membuat pesanan bahan |
| **Penerimaan Barang (Goods Receipt)** | Read Only | **Create, Read, Update**| Read Only | Staf gudang memvalidasi fisik barang |
| **Mutasi Keluar Bahan (SPK Potong/Jahit)** | Read Only | **Create, Read** | Read Only | Staf gudang mendistribusikan kain |
| **Mutasi Masuk Barang Jadi (Kemeja)** | Read Only | **Create, Read** | Read Only | Staf gudang menerima hasil jahit |
| **Pengiriman Barang Jadi (Surat Jalan)** | **Create, Read, Export**| **Create, Read, Export**| Read Only | Gudang (lapangan) atau Admin (kantor) |
| **Eksekusi Pembatalan Transaksi (Void)** | **Execute (≤24 Jam)** | No Access | **Execute / Audit** | Wajib input alasan; auto jurnal balik |
| **Input Draf Stock Opname Fisik** | Read Only | **Create, Read** | Read Only | Staf gudang input hasil cacah fisik |
| **Otorisasi / Approval Stock Opname** | No Access | No Access | **Approve / Reject** | Stok resmi hanya berubah via Direksi |
| **Audit Trail Log Viewer** | **Read, Export** | No Access | **Read, Export** | Memantau seluruh perubahan data |
| **Dashboard Eksekutif (Valuasi & Gaji)**| Limited (Stok & PO) | No Access | **Full Access** | Widget finansial eksklusif Direksi |

---

## 4. Analisis Kebutuhan Fungsional Perangkat Lunak

Bagian ini menjelaskan secara rinci dan terstruktur **apa yang harus dilakukan oleh perangkat lunak dalam rangka menyelesaikan masalah pekerjaan operasional konveksi**. Analisis ini memetakan setiap tantangan operasional riil ke dalam kapabilitas fungsional spesifik sistem—mencakup deskripsi fungsi teknis, masukan (*input*), proses komputasi dan validasi, luaran (*output*), serta tingkat kepentingan implementasi (*Must Have* untuk MVP dan *Should Have* untuk pelengkap).

### 4.1 Katalog & Matriks Kebutuhan Fungsional (Functional Requirements Catalog)

| Kode KF | Nama Kebutuhan Fungsional | Masalah Pekerjaan yang Diselesaikan | Apa yang Harus Dilakukan Perangkat Lunak | Masukan (Input) | Proses Sistem (Validasi & Komputasi) | Luaran (Output) | Prioritas |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **KF-AUTH-01** | Otentikasi & Pengelolaan Sesi | Akses tidak sah ke data penggajian dan persediaan konveksi | Memverifikasi identitas pengguna, mengenkripsi sandi, dan membatasi sesi login berdasarkan peran. | Username, Password | Verifikasi hash Bcrypt; evaluasi counter gagal (kunci akun 15 menit jika 5x gagal); buat HttpOnly cookie sesi. | Token sesi aktif, halaman dashboard sesuai peran. | **Must Have** |
| **KF-AUTH-02** | Manajemen Pengguna & Reset Sandi | Kesulitan mengatur wewenang staf dan mereset akun karyawan | Menyediakan antarmuka bagi Admin untuk menambah, menonaktifkan pengguna, dan mereset password sementara. | Profil user (Nama, Username, Role, Password) | Validasi keunikan username; penegakan aturan sandi min 8 karakter (huruf besar, kecil, angka); flag `must_change_password`. | Akun pengguna baru tersimpan; notifikasi status berhasil. | **Must Have** |
| **KF-AUTH-03** | Penampil Jejak Audit (Audit Trail) | Sulit membuktikan pelaku perubahan data saat terjadi selisih stok atau gaji | Mencatat setiap aksi `CREATE`, `UPDATE`, `DELETE`, `APPROVE`, `REJECT`, dan `VOID` ke tabel permanen yang tidak dapat dimanipulasi (*append-only*). | Filter (rentang tanggal, modul, username) | Eksekusi query filter log; format perbandingan JSON *old value* vs *new value*; cegah aksi UPDATE/DELETE pada tabel log audit. | Tampilan tabel log kronologis, berkas unduhan `.xlsx`. | **Must Have** |
| **KF-PAY-01** | Manajemen Pegawai & Riwayat Gaji | Standar upah berubah seiring waktu tanpa histori yang jelas | Mendaftarkan pegawai, menautkan PIN mesin fingerprint, dan menyimpan riwayat gaji pokok per role berdasarkan tanggal efektif. | NIP, Nama, Role, Jadwal, PIN Finger, Standar Gaji | Cek keunikan NIP & PIN; simpan perubahan gaji ke tabel `role_salary_histories` dengan kolom `effective_date`. | Profil pegawai aktif, riwayat gaji pokok tersimpan. | **Must Have** |
| **KF-PAY-02** | Pengaturan Jadwal Kerja & Shift | Ketidakjelasan batas keterlambatan dan jam kerja harian penjahit | Mengonfigurasi jam masuk, jam pulang, toleransi keterlambatan (*grace period*), dan hari kerja aktif per departemen. | Nama Jadwal, Jam Masuk, Jam Pulang, Toleransi (menit), Hari Aktif | Validasi: Jam Pulang > Jam Masuk; pemetaan jadwal ke divisi/pegawai. | Profil jadwal kerja aktif tersimpan di database. | **Must Have** |
| **KF-PAY-03** | Konfigurasi Aturan Denda Poin & Komponen | Skema denda kedisiplinan dan tunjangan masih dicatat di kertas manual | Mengelola bobot denda poin pelanggaran, tarif konversi Rupiah/poin, serta komponen tunjangan hadir dan lembur. | Bobot poin pelanggaran, Tarif Rp/Poin, Tarif Tunjangan, Tarif Lembur | Validasi seluruh angka tarif $\ge 0$; pembaruan parameter formula gaji dinamis. | Parameter kalkulasi payroll tersimpan di sistem. | **Must Have** |
| **KF-PAY-04** | Ingestion & Mapping Log CSV Presensi | Pencocokan manual ratusan log scan fingerprint memakan waktu 3-5 hari | Mengunggah file CSV log mesin fingerprint, memetakan kolom secara fleksibel, dan memfilter scan ganda $\le 5$ menit. | Berkas `.csv`/`.xlsx` (maks 10 MB), pemetaan kolom PIN & Datetime | Validasi format file; deduplikasi scan dalam jendela 5 menit; pencocokan PIN ke master pegawai; pengalihan PIN tak dikenal ke tabel unmapped. | Rekap kehadiran mentah (Check-In & Check-Out) terkomputasi. | **Must Have** |
| **KF-PAY-05** | Koreksi Kehadiran & Input Lembur | Mesin fingerprint tidak mencatat alasan izin, sakit, atau tugas lembur mandor | Menyediakan antarmuka koreksi status kehadiran (Alpa $\rightarrow$ Izin/Sakit) dan pencatatan jam lembur terverifikasi. | Tanggal, ID Pegawai, Status Baru (Izin/Sakit), Jam Lembur, No. SPK | Validasi bahwa periode belum `APPROVED`; hitung ulang akumulasi poin denda pegawai; catat alasan ke audit trail. | Status kehadiran terkoreksi, jam lembur tersimpan. | **Must Have** |
| **KF-PAY-06** | Kalkulasi Otomatis Draf Payroll | Kesalahan hitung manual gaji borongan/harian dan risiko duplikasi periode | Menghitung otomatis gaji bersih seluruh pegawai berdasarkan formula dinamis dan memvalidasi tidak ada overlap periode. | Pilihan rentang tanggal periode penggajian | Pengecekan overlap periode terhadap status `APPROVED`; kalkulasi komponen: Pokok + Tunjangan + Lembur - Denda Poin - Kasbon; penanganan gaji $\le 0$. | Lembar draf penggajian bulanan (`DRAFT` / `SUBMITTED`). | **Must Have** |
| **KF-PAY-07** | Otorisasi / Approval Gaji Direksi | Direksi menandatangani pembayaran tanpa rincian audit yang transparan | Memberikan hak otorisasi tunggal bagi Direksi untuk menyetujui (*Approve*) atau menolak (*Reject*) draf gaji disertai penguncian data. | Keputusan (Approve/Reject), Catatan Alasan (jika Reject), Idempotency Key | Validasi Idempotency Key; update status `APPROVED` (kunci data permanen/immutable) atau status `DRAFT` (jika reject). | Status draf terkunci, aktivasi cetak slip gaji, notifikasi. | **Must Have** |
| **KF-PAY-08** | Generator Slip Gaji Resmi (PDF) | Pembuatan slip gaji satu per satu via Word/Excel lambat dan tidak standar | Men-generate dokumen slip gaji individual atau massal berformat PDF siap cetak dengan kop surat konveksi resmi. | ID Periode Payroll, ID Pegawai (opsional untuk single) | Ekstraksi rincian gaji; kompilasi template HTML/CSS ke PDF via engine headless; pembuatan Signed Temporary URL 60 menit. | Berkas dokumen PDF Slip Gaji terunduh. | **Must Have** |
| **KF-INV-01** | Master Barang & Konversi Multi-Satuan | Kerancuan stok saat membeli kain dalam Roll tetapi dipotong dalam Meter | Mengelola katalog barang dengan definisi Satuan Dasar (Meter/Pcs) dan Satuan Pembelian (Roll/Lusin) beserta rasio pengali. | SKU, Nama, Kategori, Warna, Ukuran, HPP, Satuan Beli, Satuan Dasar, Rasio | Validasi keunikan SKU; penyimpanan saldo selalu dalam Satuan Dasar; penyajian UI format ganda (*X Roll + Y Meter*). | Master barang aktif tersimpan; soft delete jika dihapus. | **Must Have** |
| **KF-INV-02** | Master Mitra (Vendor & Pelanggan) | Kontak penyuplai kain dan pembeli pakaian sering tercecer | Mengelola data direktori vendor pemasok bahan baku dan pelanggan pemesan kemeja. | Nama Usaha, Kontak, PIC, Alamat, Term of Payment | Validasi form wajib; soft delete (`is_active = false`) untuk menjaga integritas transaksi lampau. | Data mitra tersedia di dropdown formulir PO & Surat Jalan. | **Must Have** |
| **KF-INV-03** | Penerbitan Purchase Order (PO) | Pemesanan kain ke vendor via chat tidak terdokumentasi dan rawan salah harga | Menerbitkan dokumen PO resmi dengan nomor urut otomatis, rincian kuantitas Roll/Meter, dan harga kesepakatan. | Vendor, Tanggal Kirim, Daftar SKU Bahan, Kuantitas, Harga | Generate nomor PO otomatis (`PO/BULAN/TAHUN/URUT`); hitung total biaya; set status awal `ORDERED`. | Dokumen PO tersimpan, berkas PDF PO siap cetak. | **Must Have** |
| **KF-INV-04** | Penerimaan Barang Fisik (Goods Receipt) | Barang datang tidak dicocokkan dengan pesanan, rawan kekurangan kirim | Mencocokkan fisik kain yang tiba dengan dokumen PO, mendukung penerimaan bertahap (*partial*), dan auto-tambah stok. | Nomor PO, Kuantitas Diterima (Roll/Meter) | Validasi kuantitas $\le$ sisa pesanan PO; konversi Roll $\rightarrow$ Meter; tambah `current_stock`; update status PO (`PARTIALLY_RECEIVED` / `COMPLETED`). | Saldo stok bahan bertambah, riwayat ledger tercatat. | **Must Have** |
| **KF-INV-05** | Mutasi Keluar Bahan (SPK Potong) | Kain keluar ke penjahit tidak terkontrol, memicu selisih stok belasan juta | Mencatat pengeluaran bahan kain berdasarkan nomor SPK potong/jahit dengan proteksi stok negatif (*pessimistic lock*). | Nomor SPK Jahit, SKU Kain, Kuantitas (Meter), Nama Penjahit | Begin ACID Transaction; `SELECT ... FOR UPDATE`; validasi stok $\ge$ kuantitas minta (tolak jika kurang); kurangi `current_stock`. | Saldo stok kain terpotong, SPK Pengeluaran Bahan PDF. | **Must Have** |
| **KF-INV-06** | Mutasi Masuk Pakaian Jadi | Kemeja hasil jahit tidak terdata detail per ukuran dan warna | Mencatat masuknya kemeja jadi hasil produksi ke gudang berdasarkan nomor referensi SPK Jahit terkait. | Nomor SPK, SKU Kemeja, Warna, Rincian Ukuran (S, M, L, XL), Kuantitas Pcs | Konversi ke Satuan Dasar (Pcs); penambahan saldo stok barang jadi per varian ukuran; pencatatan transaksi ledger. | Saldo stok kemeja bertambah pada database. | **Must Have** |
| **KF-INV-07** | Pengiriman Barang Jadi & Surat Jalan | Pengiriman barang ke klien rawan salah kirim kuantitas dan tidak ada bukti | Memotong stok kemeja jadi, menerbitkan dokumen Surat Jalan resmi, dan memperbarui status logistik pengiriman. | Pelanggan, SKU Kemeja, Ukuran, Kuantitas Kirim, Ekspedisi, No. Polisi | Validasi stok kemeja $\ge$ kuantitas kirim; potong stok kemeja; generate nomor Surat Jalan (`SJ/...`); status `PREPARED` $\rightarrow$ `IN_TRANSIT` $\rightarrow$ `DELIVERED`. | Saldo kemeja terpotong, berkas Surat Jalan PDF terbit. | **Must Have** |
| **KF-INV-08** | Input Fisik Stock Opname (Maker) | Staf gudang bisa memanipulasi angka stok di sistem untuk menutupi kehilangan | Memfasilitasi staf gudang menginput hasil hitung fisik dan alasan selisih tanpa mengubah saldo stok sistem secara langsung. | Sesi Opname, Kuantitas Fisik Aktual, Alasan Selisih | Komputasi selisih otomatis; validasi kewajiban mengisi alasan pada item berselisih; set status `WAITING_APPROVAL` (stok sistem belum berubah). | Dokumen opname tersimpan, notifikasi terkirim ke Direksi. | **Must Have** |
| **KF-INV-09** | Otorisasi Stock Opname Direksi (Checker) | Selisih stok tidak pernah diaudit dampaknya terhadap kerugian finansial | Menyajikan lembar evaluasi selisih beserta valuasi kerugian (IDR) kepada Direksi untuk disetujui atau ditolak. | Keputusan Direksi (Approve/Reject), Catatan | Jika Approve: Eksekusi transaksi penyesuaian otomatis (`current_stock` = stok fisik); update status `APPROVED`. Jika Reject: kembalikan ke status `REJECTED`. | Stok sistem resmi tersinkronisasi dengan fisik riil. | **Must Have** |
| **KF-INV-10** | Pembatalan Transaksi (Void <= 24 Jam) | Salah ketik kuantitas barang masuk/keluar merusak catatan stok seterusnya | Mengizinkan pembatalan transaksi mutasi yang salah input dalam kurun waktu $\le 24$ jam dengan mekanisme jurnal balik. | ID Transaksi, Alasan Pembatalan Wajib | Validasi usia transaksi $\le 24$ jam; buat baris mutasi pembalik bertipe `VOID_REVERSAL`; kembalikan saldo stok; tandai record asli `VOIDED`. | Saldo stok kembali ke posisi semula, audit trail tercatat. | **Must Have** |
| **KF-DASH-01** | Dasbor Valuasi Stok & Low-Stock Alert | Direksi dan Admin tidak mengetahui total aset mengendap dan bahan yang habis | Menyajikan kartu KPI total nilai rupiah persediaan gudang serta daftar material yang menembus batas *reorder point*. | Filter Kategori (Bahan Baku vs Barang Jadi) | Agregasi kuantitas $\times$ HPP; query item dengan `current_stock <= reorder_point`; hitung jumlah PO pending. | Kartu KPI valuasi total, daftar peringatan stok menipis. | **Must Have** |
| **KF-DASH-02** | Dasbor Analitik Payroll & Keuangan | Biaya lembur dan fluktuasi gaji per divisi tidak terpantau secara historis | Menyajikan visualisasi perbandingan beban gaji bulanan, akumulasi denda poin, dan tren biaya lembur (eksklusif Direksi). | Filter Periode (Bulanan, Triwulan, Tahunan) | Pemeriksaan hak akses Direksi (HTTP 403 jika selain Direksi); agregasi payroll bulanan dan pengelompokan biaya per departemen. | Grafik batang komparasi payroll dan tren denda. | **Should Have** |
| **KF-DASH-03** | Ekspor Laporan Operasional ke Excel | Rekapitulasi untuk audit eksternal memakan waktu jika di-copy manual | Mengekspor tabel mutasi inventori, rekapitulasi gaji, dan transaksi pengadaan ke berkas spreadsheet terformat rapi. | Parameter filter aktif (rentang tanggal, divisi/kategori) | Ekstraksi dataset sesuai filter; formatting kolom mata uang, tanggal, dan formula Excel; streaming unduhan file `.xlsx`. | Berkas file spreadsheet `.xlsx` terunduh. | **Must Have** |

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
  - Admin dapat membuat akun baru dengan mengisi: Nama Lengkap, Username (unik, alfanumerik tanpa spasi), Role (Admin / Staf Gudang / Direksi), dan Password Sementara.
  - **Standar Kompleksitas Sandi:** Minimal 8 karakter, wajib mengandung kombinasi huruf besar, huruf kecil, dan angka.
  - Admin dapat menonaktifkan akun (`is_active = false`). Pengguna nonaktif ditolak saat otentikasi login.
  - Admin dapat mereset sandi pengguna lain; sistem menghasilkan sandi sementara acak yang wajib diganti pengguna pada saat login pertama kali.
  - Seluruh manipulasi akun tercatat dalam Audit Trail.

#### US-AUTH-02: Keamanan Sesi & Perlindungan Brute-Force
- **Kriteria Penerimaan:**
  - **Account Lockout:** Jika terjadi kegagalan login sebanyak 5 kali berturut-turut pada username yang sama, akun dikunci sementara selama **15 menit**.
  - **Rate Limiting:** Endpoint `/api/v1/auth/login` dibatasi maksimal 10 permintaan per menit per alamat IP.
  - **Masa Aktif Sesi (Session Timeout):** Sesi login tidak aktif (*idle*) berlaku selama 8 jam untuk Staf Gudang (1 shift kerja) dan 2 jam untuk Admin serta Direksi.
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

#### US-PAY-02: Master Role, Standar Gaji Pokok & Riwayat Efektif (*Salary History*)
- **Kriteria Penerimaan:**
  - Form Master Role mencakup: Nama Role, Departemen, dan Nominal Gaji Pokok Standar (IDR).
  - Setiap perubahan nominal gaji pokok pada suatu Role tidak menimpa record lama, melainkan membentuk baris riwayat baru dengan atribut `effective_date`.
  - Kalkulasi draf gaji pada periode tertentu selalu mengambil standar gaji pokok yang tanggal efektifnya berlaku pada tanggal akhir periode cut-off tersebut.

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
  - Admin dapat membuka antarmuka *Koreksi Kehadiran* untuk mengubah status Alpa menjadi: **Izin**, **Sakit (Surat Dokter)**, **Sakit (Tanpa Surat)**, atau **Dinas Luar**.
  - Admin dapat menginput jumlah jam lembur (desimal, misal: 2.5 jam) per pegawai per tanggal kerja disertai catatan referensi penugasan mandor.
  - Pengubahan status kehadiran dan jam lembur wajib menyertakan alasan tertulis dan terkunci permanen begitu draf gaji berstatus `SUBMITTED_FOR_APPROVAL`.

#### US-PAY-05: Kalkulasi Draf Gaji & Validasi Periode Anti-Duplikasi
- **Kriteria Penerimaan (BDD Scenarios):**
  - **Skenario Pencegahan Periode Duplikat:**
    ```gherkin
    Scenario: Pengajuan draf gaji ditolak karena periode tumpang tindih
      Given periode penggajian "2026-11-01" s/d "2026-11-30" telah berstatus "APPROVED"
      When Admin membuat draf gaji baru dengan rentang tanggal "2026-11-15" s/d "2026-12-15"
      Then sistem menolak kalkulasi dan menampilkan pesan error:
        "Rentang periode bertabrakan dengan periode penggajian yang sudah disetujui sebelumnya."
      And draf gaji tidak disimpan ke database
    ```
  - **Formula Kalkulasi Payroll Bersih:**
    $$\text{Gaji Bersih} = \text{Gaji Pokok Role} + \text{Tunjangan Hadir} + \text{Upah Lembur} - \text{Total Denda Poin} - \text{Potongan Kasbon}$$
    - Di mana: $\text{Tunjangan Hadir} = \text{Jumlah Hari Masuk Kerja} \times \text{Tarif Harian}$.
    - Di mana: $\text{Upah Lembur} = \text{Total Jam Lembur} \times \text{Tarif Per Jam}$.
    - Di mana: $\text{Total Denda Poin} = \sum (\text{Frekuensi Pelanggaran} \times \text{Bobot Poin}) \times \text{Tarif Rp/Poin}$.
  - **Penanganan Gaji Bersih Bernilai Nol atau Negatif:**
    - Jika hasil kalkulasi $\text{Gaji Bersih} \le 0$ akibat akumulasi denda poin dan kasbon yang melebihi hak pendapatan:
      1. Sistem menampilkan peringatan tegas (*warning badge*) pada baris pegawai terkait: *"Gaji Bersih bernilai minus (Rp -XXX). Evaluasi plafon kasbon atau penyesuaian denda."*
      2. Draf gaji tetap dapat disimpan, namun baris tersebut disorot merah (*red highlight*) pada tabel verifikasi Direksi.
      3. Pada dokumen cetak Slip Gaji resmi, nilai Take Home Pay ditampilkan minimal **Rp 0** (sisa saldo minus dicatat sebagai saldo hutang berjalan pada komponen kasbon periode berikutnya).

#### US-PAY-06: Otorisasi Penggajian oleh Direksi & Cetak Slip Gaji (PDF)
- **Kriteria Penerimaan:**
  - Status Draf Penggajian: `DRAFT` $\rightarrow$ `SUBMITTED_FOR_APPROVAL` $\rightarrow$ `APPROVED` atau `REJECTED`.
  - Direksi menerima notifikasi in-app pada antarmuka dashboard eksekutif saat draf disubmit oleh Admin.
  - Direksi dapat menginspeksi rincian per departemen dan per individu pegawai.
  - Jika Direksi memilih **Reject**, sistem mewajibkan pengisian catatan alasan penolakan, dan status draf dikembalikan menjadi `DRAFT` agar Admin dapat melakukan perbaikan.
  - Jika Direksi memilih **Approve**, status berubah menjadi `APPROVED`, seluruh angka dikunci permanen (*immutable*), dan tombol aksi **Cetak Slip Gaji (PDF)** aktif untuk Admin dan Direksi.

---

#### 4.3.3 Modul Manajemen Inventori & Gudang

#### US-INV-01: Master Barang, Atribut & Konversi Multi-Satuan (*Unit Conversion*)
- **Kriteria Penerimaan:**
  - Atribut Master Barang: Kode SKU unik, Nama Barang, Kategori (`Bahan Baku Kain` / `Aksesoris` / `Barang Jadi Kemeja`), Variasi Warna/Motif, Ukuran (khusus pakaian jadi: S, M, L, XL, XXL, All-Size), Harga Pokok Pembelian (HPP), Batas Minimum Stok (*Reorder Point*), dan Status Aktif (`is_active`).
  - **Konfigurasi Satuan:**
    - *Satuan Dasar (Base Unit):* Satuan terkecil yang digunakan pada saldo database (contoh: `Meter` untuk kain, `Pcs` untuk pakaian jadi, `Buah` untuk kancing).
    - *Satuan Sekunder (Purchase Unit):* Satuan kemasan partai besar saat transaksi pembelian/penerimaan (contoh: `Roll`, `Lusin`, `Gross`).
    - *Rasio Pengali Konversi:* Nilai pengali antara Satuan Sekunder terhadap Satuan Dasar (contoh: $1\text{ Roll} = 100\text{ Meter}$, $1\text{ Lusin} = 12\text{ Pcs}$).
  - Database **selalu menyimpan kuantitas stok mutlak dalam Satuan Dasar**. Antarmuka menampilkan penyajian ganda yang mudah dipahami staf gudang (contoh: *"Tersedia: 450 Meter [4 Roll + 50 Meter]"*).
  - Kebijakan Penghapusan: Master barang menggunakan mekanisme **Soft Delete** (`is_active = false`). Data yang dinonaktifkan tidak dapat dipilih pada transaksi baru namun tetap terpelihara pada riwayat transaksi historis.

#### US-INV-02: Pengadaan Bahan Baku Berbasis PO & Penerimaan Barang (*Goods Receipt*)
- **Kriteria Penerimaan:**
  - Admin membuat Purchase Order (PO): Memilih Vendor terdaftar, estimasi tanggal pengiriman, daftar item bahan baku, kuantitas order (dalam satuan Roll atau Meter), dan harga kesepakatan. Status awal PO: `ORDERED`.
  - Saat vendor mengirimkan barang fisik ke pabrik, Staf Gudang membuka dokumen PO terkait di sistem dan mencatat penerimaan fisik barang (*Goods Receipt*).
  - **Dukungan Penerimaan Parsial (*Partial Receipt*):**
    - Jika kuantitas fisik yang diterima < kuantitas pada PO: Status PO diperbarui menjadi `PARTIALLY_RECEIVED`.
    - Sisa kuantitas yang belum terkirim tetap terbuka pada sistem hingga pengiriman susulan tiba.
    - Begitu seluruh akumulasi penerimaan fisik telah memenuhi kuantitas order, status PO otomatis berubah menjadi `COMPLETED`.
  - Penambahan saldo stok bahan baku pada database dieksekusi secara instan saat Staf Gudang menekan tombol simpan penerimaan.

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
  - Staf Gudang mencatat mutasi keluar dengan mengisi: Tanggal, SKU Kain, Kuantitas Keluar (Meter/Roll), Divisi/Penjahit Tujuan, dan wajib menyertakan **Nomor Surat Perintah Kerja (SPK)**.
  - Setiap mutasi keluar mencatat saldo akhir stok terkini pada tabel riwayat ledger persediaan (`inventory_ledger`).

#### US-INV-04: Pengiriman Barang Jadi ke Pelanggan & Surat Jalan
- **Kriteria Penerimaan:**
  - Staf Gudang atau Admin mencatat pengiriman pakaian jadi dengan memilih Pelanggan dari Master Pelanggan, memilih kemeja jadi (SKU, Warna, Ukuran), memasukkan kuantitas kirim (Pcs/Lusin), ekspedisi/kurir pengantar, dan nomor polisi kendaraan.
  - Transaksi dikenakan validasi stok negatif yang sama: kuantitas kirim tidak boleh melebihi stok kemeja tersedia.
  - Saldo stok kemeja jadi berkurang secara otomatis seketika transaksi disimpan.
  - **Siklus Status Pengiriman:** Status tercatat sebagai `PREPARED` $\rightarrow$ `IN_TRANSIT` $\rightarrow$ `DELIVERED` (diperbarui saat konfirmasi kirim kembali dari sopir).
  - Sistem menyediakan tombol cetak instan **Surat Jalan (PDF)** resmi.

#### US-INV-05: Penyesuaian Stok Fisik (*Stock Opname*) & Kontrol Persetujuan Direksi
- **Kriteria Penerimaan:**
  - Staf Gudang memulai sesi opname fisik: Sistem menyajikan daftar barang, kuantitas stok sistem berjalan, kolom input `Stok Fisik Aktual`, dan pilihan alasan selisih (Kain Susut / Cacat Bahan / Rusak Jahit / Hilang / Koreksi Hitung).
  - Sistem mengkalkulasi selisih otomatis: $\text{Selisih} = \text{Stok Fisik} - \text{Stok Sistem}$. Dokumen berstatus `WAITING_APPROVAL`.
  - **Integritas Saldo:** Selama dokumen berstatus `WAITING_APPROVAL`, saldo stok resmi pada sistem **SAMA SEKALI TIDAK BERUBAH**.
  - Direksi meninjau lembar opname yang memuat kuantitas selisih serta estimasi valuasi kerugian finansial (IDR).
  - Jika Direksi memilih **Approve**, sistem secara otomatis membentuk baris transaksi penyesuaian (*adjustment transaction*) dan memperbarui saldo stok sistem agar selaras dengan hasil fisik.

#### US-INV-06: Pembatalan Transaksi (*Void*) dengan Mekanisme Jurnal Balik
- **Kriteria Penerimaan:**
  - Admin memiliki wewenang untuk membatalkan transaksi mutasi inventori (Goods Receipt, Mutasi Keluar Bahan, Pengiriman Barang Jadi) dalam kurun waktu maksimal **24 jam** sejak transaksi pertama kali dibuat.
  - **Mekanisme Jurnal Balik (*Reverse Entry*):**
    - Sistem **TIDAK PERNAH menghapus** baris data transaksi yang salah dari database.
    - Sistem membentuk baris mutasi pembalik baru berjenis `VOID_REVERSAL` yang mengembalikan saldo stok ke posisi semula secara matematis.
    - Transaksi awal ditandai dengan status `VOIDED`, mencatat ID Admin pelaku pembatalan, waktu pembatalan, dan alasan pembatalan wajib.
  - Transaksi yang telah berusia > 24 jam dikunci dari fitur Void; koreksi kuantitas wajib diselesaikan melalui prosedur Stock Opname resmi (US-INV-05).
  - Setiap tindakan Void memicu pencatatan audit tingkat tinggi dan memunculkan badge notifikasi pada dasbor Direksi.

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
  - Mengklik item notifikasi langsung mengarahkan (*deep linking*) pengguna ke halaman transaksi terkait.
  - Tombol *"Tandai Semua Sudah Dibaca"* untuk membersihkan badge angka.

---

## 5. Arsitektur Alur Bisnis & Rekayasa Sistem (*System Engineering & Concurrency*)

### 5.1 Diagram Logika Penggajian End-to-End

```mermaid
flowchart TD
    A[Mesin Fingerprint Fisik] -->|Ekspor Berkas| B[File CSV / Excel Log]
    B -->|Upload Admin| C[Column Mapping Engine]
    C --> D[Deduplikasi Scan Rentang 5 Menit]
    D --> E[Matching PIN ke Master Pegawai]
    E -->|PIN Dikenal| F[Rekap Kehadiran Harian Pegawai]
    E -->|PIN Tidak Dikenal| G[Log Unmapped PIN + Alert Admin]
    G -.->|Admin Petakan PIN| F
    F --> H[Evaluasi Keterlambatan via Master Jadwal Kerja]
    H --> I[Admin Input Koreksi Kehadiran: Izin/Sakit & Lembur]
    I --> J[Kalkulasi Denda Poin Pelanggaran]
    J --> K[Tarik Standar Gaji Pokok via Salary History Lookup]
    K --> L[Kalkulasi Komponen Gaji: Pokok + Tunjangan + Lembur - Denda - Kasbon]
    L --> M{Evaluasi Take Home Pay}
    M -->|Gaji Bersih < 0| N[Beri Warning Badge Merah & Plafon Rp 0]
    M -->|Gaji Bersih >= 0| O[Draf Payroll Siap]
    N --> O
    O --> P{Validasi Periode Anti-Duplikasi}
    P -->|Periode Overlap| Q[Blokir Pengajuan & Munculkan Error]
    P -->|Periode Valid| R[Submit Draf ke Direksi]
    R --> S{Keputusan Direksi}
    S -->|Reject + Alasan| T[Kembalikan ke Status DRAFT untuk Revisi]
    S -->|Approve| U[Kunci Data Permanen & Slip Gaji PDF Terbit]
```

### 5.2 Spesifikasi Penanganan Persaingan Data (*Concurrency & Race Condition Handling*)

Untuk mencegah anomali data persediaan dan transaksi ganda pada lingkungan multi-pengguna:

#### 1. Penguncian Mutasi Persediaan (*Pessimistic Locking on Stock Mutations*)
- **Skenario Masalah:** Dua staf gudang secara simultan membuka form dan memproses pengeluaran kain yang sama di mana stok tersedia = 50 Meter. Staf A meminta 35 Meter dan Staf B meminta 25 Meter secara bersamaan (total 60 Meter).
- **Implementasi Teknis:**
  - Seluruh operasi mutasi stok yang mengubah saldo wajib dibungkus dalam blok transaksi database ACID dengan penguncian baris eksplisit:
    ```sql
    BEGIN TRANSACTION;
    -- Mengunci baris item persediaan hingga transaksi selesai
    SELECT current_stock FROM inventory_items WHERE id = :item_id FOR UPDATE;
    
    -- Evaluasi stok dalam kondisi terkunci
    IF current_stock < :requested_qty THEN
        ROLLBACK;
        RAISE EXCEPTION 'Stok tidak mencukupi';
    ELSE
        UPDATE inventory_items 
        SET current_stock = current_stock - :requested_qty 
        WHERE id = :item_id;
        
        INSERT INTO inventory_ledger (...);
        COMMIT;
    END IF;
    ```
  - Permintaan transaksi kedua akan menunggu (*wait queue*) hingga transaksi pertama selesai di-commit, kemudian mengevaluasi sisa saldo aktual (15 Meter) dan secara konsisten melempar validasi stok tidak mencukupi.

#### 2. Pencegahan Double-Submit pada Tombol Persetujuan (*Idempotency Key on Approvals*)
- Tombol aksi kritis pada sisi frontend (tombol *"Approve Gaji"*, *"Approve Opname"*, dan *"Simpan Transaksi"*) otomatis dinonaktifkan (*disabled + loading spinner*) seketika setelah klik pertama.
- Permintaan API ke backend menyertakan *Client-Generated Idempotency Key* (UUID v4) pada header `X-Idempotency-Key`.
- Backend memvalidasi status dokumen pada database: Jika status telah berubah menjadi `APPROVED`, permintaan duplikat seketika diabaikan tanpa memproses ulang jurnal.

### 5.3 Arsitektur & Spesifikasi Tumpukan Teknologi (*Technology Stack Specification*)

Untuk memenuhi seluruh kebutuhan fungsional (24 use cases), keandalan konkurensi data, dan kecepatan pengembangan internal konveksi, sistem menggunakan arsitektur **Modern Monolith** terintegrasi:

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
|  Laravel 11.x (PHP 8.4+)                                                              |
|  - Routing, Middleware & Form Request Validation                                      |
|  - Eloquent ORM + Pessimistic Row Locking (`SELECT ... FOR UPDATE`)                   |
|  - Spatie Laravel-Permission (RBAC 3 Peran: Admin, Gudang, Direksi)                   |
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
| **Backend Framework** | **Laravel 11.x (PHP 8.4+)** | Ekosistem enterprise paling matang untuk aplikasi ERP. Menyediakan transaksi database ACID, abstraksi Queue latar belakang, sistem otentikasi sesi bawaan, serta manajemen event/audit trail yang tangguh. |
| **Frontend Library** | **React 18 / 19 (TypeScript)** | Menangani antarmuka tabel dinamis berkepadatan tinggi (koreksi presensi massal, matriks komponen gaji, kalkulasi otomatis baris PO/Surat Jalan) dengan performa render optimal. |
| **Pola Integrasi (Glue)** | **Inertia.js v2** | Menghubungkan Laravel dan React sebagai *Single-Page Application (SPA)* tanpa perlu membangun REST API terpisah. Memberikan kecepatan delivery 2x lipat, navigasi tanpa reload halaman, dan eliminasi kompleksitas sinkronisasi state/token. |
| **Sistem Desain & UI** | **Tailwind CSS + Shadcn UI** | Komponen UI modular berbasis **Radix UI Primitives** (100% Free & Open-Source berlisensi MIT). Komponen disalin langsung ke codebase proyek (`resources/js/components/ui/`), memberikan kendali penuh terhadap penyesuaian gaya tabel operasional, modal dialog, dan kartu KPI. |
| **Ikonografi** | **Lucide React** | Pustaka ikon SVG modern, ringan, dan konsisten di seluruh modul. |
| **Basis Data Relasional** | **PostgreSQL 16+** | Standar basis data enterprise dengan dukungan penuh transaksi ACID, MVCC concurrency, tipe data JSONB terindeks GIN untuk audit trail, check constraints fisik (stok $\ge 0$), dan penguncian baris pesimis (*pessimistic row locking*). |
| **Tabel Data Kompleks** | **TanStack Table v8** | Menangani paginasi, pengurutan (*sorting*), dan pemfilteran multi-kolom secara mulus pada data ribuan log scan fingerprint dan mutasi stok. |
| **Visualisasi Dasbor** | **Recharts** | Pustaka grafik deklaratif berbasis SVG untuk menyajikan tren pengeluaran gaji bulanan, denda keterlambatan, dan komposisi aset gudang bagi Direksi. |
| **Otorisasi & Keamanan** | **Spatie Laravel-Permission** | Mengisolasi akses menu dan aksi operasional secara ketat sesuai 3 persona (Admin, Staf Gudang, Direksi) dengan *Gate* dan *Policies*. |
| **Pengolahan Dokumen** | **Laravel-DomPDF / Browsershot** | Kompilasi template HTML/CSS berstandar cetak presisi ke format PDF untuk Slip Gaji, PO Vendor, Surat Jalan, dan SPK Bahan. |
| **Pemrosesan CSV & Excel** | **Laravel Excel (Maatwebsite) / OpenSpout** | Memproses ingestion file CSV presensi puluhan ribu baris secara *memory-efficient* (streaming chunk) dan ekspor laporan keuangan. |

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
+-------------------------------------------------------------------------------+
| Preview 3 Baris Data Teratas dari File:                                       |
| [ Baris 1:  101  |  2026-11-01 07:55:12  |  Check-In  |  Terminal 1 ]          |
| [ Baris 2:  102  |  2026-11-01 08:04:11  |  Check-In  |  Terminal 1 ]          |
+-------------------------------------------------------------------------------+
| Petakan Kolom CSV ke Sistem:                                                  |
| 1. PIN / ID Fingerprint : [ Dropdown Kolom: Col 1 (101)                V ]    |
| 2. Tanggal & Jam        : [ Dropdown Kolom: Col 2 (2026-11-01 07:55:12) V ]   |
| 3. Status Presensi      : [ Dropdown Kolom: Col 3 (Check-In)           V ]    |
+-------------------------------------------------------------------------------+
|                                       [ Batal ]  [ Proses & Validasi Data > ] |
+-------------------------------------------------------------------------------+

[Layout B: Halaman Review & Approval Penggajian Bulanan (Tampilan Direksi)]
+-------------------------------------------------------------------------------+
| Draf Penggajian Periode: 01 Nov 2026 s/d 30 Nov 2026           Status: REVIEW |
| Ringkasan: Total Pegawai: 42 Orang | Total Net Payroll: Rp 78.450.000         |
+-------------------------------------------------------------------------------+
| Filter Divisi: [ Semua Divisi V ]            Pencarian: [ Cari Nama/NIP... ]  |
+----+---------------+-----------+------------+----------+----------+-----------+
|NIP | Nama Pegawai  | Role      | Gaji Pokok | Lembur   | Denda    | Gaji Net  |
+----+---------------+-----------+------------+----------+----------+-----------+
|004 | Budi Santoso  | Penjahit  | 1.500.000  | +120.000 | -40.000  | 1.580.000 |
|012 | Siti Aminah   | Pemotong  | 1.400.000  |        0 | -80.000  | 1.320.000 |
|!09 | Joko Warsito  | Helper    | 1.000.000  |        0 |-1.100.000| Rp 0 [!]  | <- Highlight Merah
+----+---------------+-----------+------------+----------+----------+-----------+
| Tombol Aksi:                [ Tolak Draf & Beri Catatan ]  [ Setujui & Kunci Gaji ] |
+-------------------------------------------------------------------------------+

[Layout C: Halaman Input Stock Opname Fisik (Tampilan Staf Gudang)]
+-------------------------------------------------------------------------------+
| Sesi Opname Fisik Gudang — Tanggal: 30 Nov 2026               Status: DRAFT   |
+-------------------------------------------------------------------------------+
| Kategori: [ Bahan Baku Kain V ]                                               |
+----+-----------------------+-----------+------------+---------+---------------+
|SKU | Nama Barang / Varian  | Satuan    | Stok Sistem|Fisik Real| Selisih Fisik|
+----+-----------------------+-----------+------------+---------+---------------+
|K01 | Katun Toyobo Putih    | Meter     | 450        | [ 430 ] | -20 Meter     |
|    | Alasan Selisih: [ Pilihan: Potongan Ujung Cacat/Susut V ]                |
+----+-----------------------+-----------+------------+---------+---------------+
|K02 | Drill Nagata Biru     | Meter     | 200        | [ 200 ] |   0 Pas       |
+----+-----------------------+-----------+------------+---------+---------------+
|                                     [ Simpan Draf ]  [ Ajukan ke Direksi > ]  |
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
| **NFR-PERF-03** | **Performa** | Kecepatan Kalkulasi Payroll Massal | Perangkat lunak diharapkan mampu mengkalkulasi seluruh komponen gaji dinamis (pokok, lembur, denda poin, kasbon) untuk ratusan pegawai secara serentak dalam hitungan detik. | Kalkulasi draf gaji untuk 200 pegawai aktif selesai dalam waktu $\le 8.0$ detik. |
| **NFR-PERF-04** | **Performa** | Kecepatan Rendering Dokumen PDF | Perangkat lunak diharapkan mampu menghasilkan berkas cetak resmi (PO, Surat Jalan, SPK, Slip Gaji) secara instan saat tombol cetak ditekan oleh staf lapangan. | Single PDF generation $\le 2.0$ detik; Bulk 100 slip gaji via queue background $\le 45.0$ detik. |
| **NFR-PERF-05** | **Performa** | Konkurensi Pengguna Aktif (*Concurrency*) | Perangkat lunak diharapkan mampu melayani akses simultan dari seluruh divisi (Admin, Gudang, Direksi) tanpa penurunan performa sistem yang signifikan. | Mendukung minimal 15 pengguna simultan secara bersamaan tanpa lonjakan latensi. |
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
| **NFR-SEC-04** | **Keamanan** | Anti-Manipulasi Data (*Immutability & Audit*) | Perangkat lunak diharapkan menjaga integritas histori transaksi masa lalu dan merekam seluruh rekam jejak aktivitas tanpa celah pengubahan secara sepihak. | Tabel log audit bersifat *append-only* (dilarang ada query UPDATE/DELETE); master data menggunakan mekanisme *Soft Delete*. |
| **NFR-SEC-05** | **Keamanan** | Proteksi Tautan Dokumen Privat (*Document Security*) | Perangkat lunak diharapkan melindungi berkas PDF berisi data sensitif (seperti slip gaji pegawai) agar tidak bisa diakses sembarang orang tanpa login. | Tautan unduh PDF menggunakan *Signed Temporary URL* dengan masa kedaluwarsa maksimal 60 menit. |
| **NFR-ENV-01** | **Dukungan Lingkungan** | Kompatibilitas Runtime & Database | Perangkat lunak diharapkan kompatibel dan dapat dijalankan secara optimal pada lingkungan server yang telah tersedia di infrastruktur lokal. | Beroperasi optimal pada runtime PHP 8.4+ / Node.js 22+, Composer 2.x, dan Database PostgreSQL 16+ (PostgreSQL Client & `pdo_pgsql`). |
| **NFR-ENV-02** | **Dukungan Lingkungan** | Dukungan Multi-Peramban (*Browser Support*) | Perangkat lunak diharapkan dapat diakses dengan tata letak visual yang presisi di seluruh peramban web modern tanpa memerlukan instalasi plugin tambahan. | Kompatibel penuh dengan Google Chrome 95+, Mozilla Firefox 95+, Microsoft Edge 95+, dan Apple Safari 15+. |
| **NFR-ENV-03** | **Dukungan Lingkungan** | Ketahanan Jaringan Lemah (*Network Resilience*) | Perangkat lunak diharapkan toleran terhadap fluktuasi koneksi internet lokal di area pabrik/workshop konveksi tanpa merusak konsistensi data. | Dilengkapi mekanisme SOP *offline fallback* formulir fisik; waktu pemulihan koneksi tidak memicu duplikasi data saat sync ulang. |

---

### 7.2 Keandalan, Ketersediaan & Pemeliharaan (*SLA & Reliability*)
- **Service Level Agreement (SLA) Ketersediaan:** Menjamin minimal **99.5% uptime** pada jam operasional kerja aktif konveksi (Senin–Sabtu, pukul 07:00–18:00 WIB).
- **Jadwal Pemeliharaan Terjadwal (Maintenance Window):** Pemeliharaan server dan pembaruan rilis dilakukan eksklusif di luar jam kerja (Hari Minggu, pukul 22:00–02:00 WIB).
- **Prosedur Cadangan Operasional (*Offline Fallback*):** Jika terjadi pemadaman koneksi internet lokal atau server mengalami downtime tak terduga, Staf Gudang mencatat mutasi fisik pada formulir fisik standar; data tersebut wajib diinput ke sistem maksimal 2 jam setelah konektivitas kembali normal.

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
- **Responsivitas Perangkat:** Mendukung resolusi layar Tablet Landscape ($1024 \times 768\text{ px}$) untuk operasional meja gudang serta Desktop Monitor Standar ($1280 \times 800\text{ px}$ hingga $1920 \times 1080\text{ px}$).
- **Matriks Kompatibilitas Browser:**
  - *Didukung Penuh:* Google Chrome versi 95+, Mozilla Firefox versi 95+, Microsoft Edge versi 95+, dan Apple Safari versi 15+.
  - *Ditolak / Diblokir:* Internet Explorer (seluruh versi); sistem menampilkan halaman blokir ramah pengguna untuk menyarankan pembaruan browser.

### 7.5 Strategi Pencadangan & Pemulihan Bencana (*Backup & Disaster Recovery*)
- **Frekuensi Pencadangan:** Pencadangan snapshot database otomatis dijalankan **setiap hari pada pukul 01:00 WIB**.
- **Retensi Berkas Cadangan:** Berkas cadangan diarsipkan dengan kebijakan retensi *rolling 30 hari*.
- **Target RPO (Recovery Point Objective):** Maksimal 24 jam (potensi kehilangan data terburuk terbatas pada transaksi 1 hari terakhir).
- **Target RTO (Recovery Time Objective):** Maksimal 4 jam pemulihan penuh sistem hingga siap digunakan kembali oleh pengguna.
- **Penyimpanan Dokumen PDF:** Dokumen PDF disimpan pada direktori terproteksi di local disk / Object Storage; tautan unduh diakses melalui enkripsi *Signed Temporary URL* dengan masa kedaluwarsa 60 menit.

### 7.6 Matriks Ketergantungan Awal & Prasyarat (*Dependencies & Prerequisites*)

| Komponen Dependensi | Penanggung Jawab (*Owner*) | Target Penyelesaian | Dampak Kritis / Blocker |
| :--- | :--- | :--- | :--- |
| Berkas Logo Usaha Hi-Res (PNG/SVG) | Direksi / Owner Konveksi | Sebelum Sprint 3 | Blocker generator kop surat PDF |
| Sampel Berkas Ekspor CSV Fingerprint | Admin Konveksi | Sebelum Sprint 3 | Blocker parser column mapping |
| Data Master Awal Pegawai & Role | Bagian HR / Admin | Sebelum Sprint 1 | Blocker data seeding master data |
| Data Master Awal Bahan Kain & Vendor | Staf Gudang | Sebelum Sprint 2 | Blocker pengujian modul inventori |
| Penyediaan Server VPS & Domain Web | Tim IT / Infrastruktur | **TERSEDIA (Ready di sidewa-vps)** | Server aktif (Ubuntu 24.04, 4 vCPU, 4GB RAM, Docker + Coolify v4 + Traefik Auto-SSL). Rujukan teknis: `docs/DEPLOYMENT_GUIDE.md` |

### 7.7 Panduan Inisialisasi & Data Seeding Sistem (*Initial Setup Sequence*)
1. Eksekusi database migration awal otomatis membuat 1 akun bawaan: `Super Admin` (username: `admin_konveksi`, password wajib diganti saat login perdana).
2. Urutan penginputan data master (*Seed Sequence*) yang disyaratkan agar relasi data konsisten:
   $$\text{Jadwal Kerja} \rightarrow \text{Role & Gaji} \rightarrow \text{Master Pegawai} \rightarrow \text{Satuan Barang} \rightarrow \text{Master Barang} \rightarrow \text{Vendor \& Pelanggan}$$
3. Saldo awal persediaan gudang diinput pertama kali menggunakan formulir khusus: *Inisialisasi Saldo Awal Stok* (tanpa memicu approval Direksi, khusus untuk go-live perdana).

---

## 8. Jadwal Rilis & Pembagian Sprint (*Implementation Roadmap*)

```
[Sprint 1: Fondasi, Autentikasi & Master Data] (Durasi: 3 Minggu | Target: Akhir Minggu ke-3)
├── Inisialisasi Repositori, Arsitektur Database (ACID, Soft Delete, Indexing)
├── Modul US-AUTH-01 & US-AUTH-02 (Login, Lockout, Rate Limiting, Manajemen Akun User)
├── Master Data: Pegawai, Role, Salary History (US-PAY-02), & Jadwal Kerja (US-PAY-01)
├── Master Data: Barang, Konversi Multi-Satuan (US-INV-01), Vendor, & Pelanggan
└── Standar UI Komponen: Empty State, Paginasi 25/50/100, & Search Bar Debounce

[Sprint 2: Pengadaan, Gudang, Pengiriman & Void Engine] (Durasi: 3 Minggu | Target: Akhir Minggu ke-6)
├── Modul Purchase Order & Penerimaan Barang Parsial / Goods Receipt (US-INV-02)
├── Mutasi Bahan Keluar (SPK) & Barang Jadi Masuk dengan Pessimistic Locking (US-INV-03)
├── Modul Pengiriman Barang Jadi ke Pelanggan & Surat Jalan (US-INV-04)
├── Mesin Jurnal Balik / Pembatalan Transaksi Void ≤ 24 Jam (US-INV-06)
├── Modul Stock Opname Fisik & Alur Otorisasi Selisih oleh Direksi (US-INV-05)
└── Implementasi Audit Trail Logger Otomatis untuk Seluruh Mutasi Inventori

[Sprint 3: Presensi, Penggajian Dinamis & Generator Persuratan] (Durasi: 4 Minggu | Target: Akhir Minggu ke-10)
├── Ingestion Log CSV Presensi, Column Mapping fleksibel & Template Profil Mesin (US-PAY-03)
├── Antarmuka Koreksi Status Kehadiran (Alpa/Izin/Sakit) & Input Lembur Manual (US-PAY-04)
├── Mesin Kalkulator Gaji Dinamis, Aturan Denda Poin & Validasi Periode Anti-Duplikasi (US-PAY-05)
├── Penanganan Khusus Gaji Nol/Negatif & Idempotency Key pada Approval Direksi (US-PAY-06)
├── Mesin PDF Generator Berstandar Cetak: PO Vendor, Surat Jalan, SPK, & Slip Gaji
└── Notifikasi Operasional In-App (US-NOTIF-01) & Audit Trail Viewer (US-AUDIT-01)

[Sprint 4: Dasbor Eksekutif, Pengujian Menyeluruh & Go-Live] (Durasi: 3 Minggu | Target: Akhir Minggu ke-13)
├── Dashboard Valuasi Aset Gudang, Analitik Payroll, & Low-Stock Alert untuk Direksi
├── Fitur Ekspor Seluruh Laporan Operasional ke Format Excel (.xlsx)
├── Konfigurasi Skrip Pencadangan Database Harian (RPO 24 Jam, RTO 4 Jam)
├── Pengujian Konkurensi Mutasi Stok Simultan & Beban Latensi P95
├── Pelaksanaan User Acceptance Testing (UAT) bersama Admin, Staf Gudang, dan Direksi
└── Deployment ke Server Production & Go-Live Resmi Sistem

[Fase 2: Peta Jalan Masa Depan / Future Enhancements]
├── Integrasi Otomatisasi Perangkat Mesin Fingerprint (ADMS Push API / Local Bridge Daemon)
├── Perhitungan Lembur Semi-Otomatis dari Analisis Selisih Waktu Log Fingerprint
├── Modul Bill of Materials (BOM) Produksi dengan Kalkulasi Otomatis Susut Kain
├── Integrasi WhatsApp Business API untuk Distribusi Otomatis Slip Gaji ke Smartphone Pegawai
└── Modul Akuntansi Lanjutan (Buku Kas & Pelaporan Pajak PPh 21 Otomatis)
```
