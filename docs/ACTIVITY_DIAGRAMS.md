# Dokumen Activity Diagram
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

Dokumen ini memuat perancangan **Activity Diagram** (diagram aktivitas) untuk setiap use case pada sistem operasional konveksi mengacu pada spesifikasi **PRD v1.6** dan **Use Case Specifications**.

Diagram digambarkan menggunakan format *Swimlane* (Pemisahan Jalur Aktor vs Sistem) agar alur pertukaran aksi dan keputusan sistem dapat dipahami dengan jelas oleh tim developer dan QA dalam pembuatan Sequence Diagram dan implementasi kode.

---

## Daftar Isi Activity Diagram

1. [Modul 1: Autentikasi & Akun](#1-modul-autentikasi--akun)
   - [AD-AUTH-01: Login & Kelola Sesi](#ad-auth-01-login--kelola-sesi)
   - [AD-AUTH-02: Kelola Akun Pengguna & Reset Password](#ad-auth-02-kelola-akun-pengguna--reset-password)
   - [AD-AUTH-03: Lihat Log Jejak Audit (Audit Trail Viewer)](#ad-auth-03-lihat-log-jejak-audit-audit-trail-viewer)
2. [Modul 2: Presensi & Penggajian Dinamis (Payroll)](#2-modul-presensi--penggajian-dinamis-payroll)
   - [AD-PAY-01: Kelola Master Pegawai & Role Jabatan](#ad-pay-01-kelola-master-pegawai--role-jabatan)
   - [AD-PAY-02: Kelola Master Jadwal Kerja & Toleransi](#ad-pay-02-kelola-master-jadwal-kerja--toleransi)
   - [AD-PAY-03: Kelola Aturan Poin Potongan & Komponen Gaji](#ad-pay-03-kelola-aturan-poin-potongan--komponen-gaji)
   - [AD-PAY-04: Upload & Mapping Log CSV Presensi Fingerprint](#ad-pay-04-upload--mapping-log-csv-presensi-fingerprint)
   - [AD-PAY-05: Koreksi Status Kehadiran & Input Jam Lembur Manual](#ad-pay-05-koreksi-status-kehadiran--input-jam-lembur-manual)
   - [AD-PAY-06: Kalkulasi Draf Penggajian Bulanan](#ad-pay-06-kalkulasi-draf-penggajian-bulanan)
   - [AD-PAY-07: Otorisasi / Approval Gaji Bulanan oleh Direksi](#ad-pay-07-otorisasi--approval-gaji-bulanan-oleh-direksi)
   - [AD-PAY-08: Cetak & Download Slip Gaji Karyawan (PDF)](#ad-pay-08-cetak--download-slip-gaji-karyawan-pdf)
   - [AD-PAY-09: Upah Borongan (Piece-Rate) & Modul Kasbon](#ad-pay-09-upah-borongan-piece-rate--modul-kasbon)
   - [AD-PAY-10: Kelola Jenjang, Grade & Tunjangan Jabatan](#ad-pay-10-kelola-jenjang-grade--tunjangan-jabatan)
3. [Modul 3: Manajemen Inventori & Pengadaan Gudang](#3-modul-manajemen-inventori--pengadaan-gudang)
   - [AD-INV-01: Kelola Master Barang & Konversi Multi-Satuan](#ad-inv-01-kelola-master-barang--konversi-multi-satuan)
   - [AD-INV-02: Kelola Master Vendor & Pelanggan](#ad-inv-02-kelola-master-vendor--pelanggan)
   - [AD-INV-03: Buat Purchase Order (PO) Bahan Baku](#ad-inv-03-buat-purchase-order-po-bahan-baku)
   - [AD-INV-04: Penerimaan Barang Fisik dari Vendor (Goods Receipt)](#ad-inv-04-penerimaan-barang-fisik-dari-vendor-goods-receipt)
   - [AD-INV-05: Mutasi Keluar Bahan Baku untuk Penjahit (SPK)](#ad-inv-05-mutasi-keluar-bahan-baku-untuk-penjahit-spk)
   - [AD-INV-06: Mutasi Masuk Pakaian Jadi (Kemeja)](#ad-inv-06-mutasi-masuk-pakaian-jadi-kemeja)
   - [AD-INV-07: Pengiriman Barang Jadi ke Pelanggan & Surat Jalan](#ad-inv-07-pengiriman-barang-jadi-ke-pelanggan--surat-jalan)
   - [AD-INV-08: Input Hasil Cek Fisik Stock Opname](#ad-inv-08-input-hasil-cek-fisik-stock-opname)
   - [AD-INV-09: Otorisasi / Approval Stock Opname oleh Direksi](#ad-inv-09-otorisasi--approval-stock-opname-oleh-direksi)
   - [AD-INV-10: Pembatalan Transaksi (Void <= 24 Jam dengan Jurnal Balik)](#ad-inv-10-pembatalan-transaksi-void--24-jam-dengan-jurnal-balik)
   - [AD-INV-11: Kelola SPK Produksi & Rekonsiliasi Kain](#ad-inv-11-kelola-spk-produksi--rekonsiliasi-kain)
   - [AD-INV-12: Transfer Stok Antar Gudang](#ad-inv-12-transfer-stok-antar-gudang)
4. [Modul 4: Dashboard & Pelaporan Eksekutif](#4-modul-dashboard--pelaporan-eksekutif)
   - [AD-DASH-01: Pantau Dasbor Valuasi Stok & Low-Stock Alert](#ad-dash-01-pantau-dasbor-valuasi-stok--low-stock-alert)
   - [AD-DASH-02: Pantau Dasbor Analitik Payroll & Keuangan](#ad-dash-02-pantau-dasbor-analitik-payroll--keuangan)
   - [AD-DASH-03: Ekspor Laporan Operasional ke Excel](#ad-dash-03-ekspor-laporan-operasional-ke-excel)

---

## 1. Modul Autentikasi & Akun

### AD-AUTH-01: Login & Kelola Sesi

Diagram ini memodelkan proses otentikasi pengguna, verifikasi sandi Bcrypt, penanganan gagal login berkali-kali (*account lockout* 15 menit), serta pembuatan cookie sesi terenkripsi.

```mermaid
flowchart TD
    subgraph AKTOR["Pengguna (Admin / Admin Gudang / Admin Absensi / Gudang / Mandor / Direksi)"]
        START((●)) --> A1["Buka Halaman Login (/login)"]
        A1 --> A2["Input Username & Password"]
        A2 --> A3["Klik Tombol 'Login'"]
        A4["Tampil Dashboard Sesuai Peran"] --> END_SUCCESS(((●)))
        A5["Tampil Pesan Error Kredensial"] --> A2
        A6["Tampil Pesan Akun Terkunci (15 Menit)"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem Aplikasi & Database"]
        A3 --> S1{"Cek Status Kunci Akun"}
        S1 -->|Terkunci| A6
        S1 -->|Tidak Terkunci| S2["Cari User di Database"]
        S2 --> S3{"User Ditemukan & is_active = true?"}
        S3 -->|Tidak| S4["Tambah Counter Gagal"] --> A5
        S3 -->|Ya| S5{"Verifikasi Password (Bcrypt)"}
        S5 -->|Password Salah| S6["Tambah Counter Gagal"]
        S6 --> S7{"Gagal >= 5 Kali?"}
        S7 -->|Ya| S8["Kunci Akun Selama 15 Menit"] --> A6
        S7 -->|Tidak| A5
        S5 -->|Password Benar| S9["Reset Counter Gagal = 0"]
        S9 --> S10["Buat Sesi HttpOnly Cookie"]
        S10 --> S11["Catat Event 'auth_login_success' di Audit Trail"]
        S11 --> A4
    end
```

---

### AD-AUTH-02: Kelola Akun Pengguna & Reset Password

Diagram ini memodelkan alur kerja Admin dalam membuat akun pengguna baru, memvalidasi kompleksitas sandi, atau mereset sandi pengguna lain.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> B1["Buka Menu 'Manajemen Akun'"]
        B1 --> B2{"Pilih Aksi"}
        B2 -->|Tambah Akun Baru| B3["Isi Form: Nama, Username, Role (Admin/Gudang/Mandor), Sandi"]
        B2 -->|Reset Password| B4["Pilih User & Klik 'Reset Password'"]
        B2 -->|Nonaktifkan User| B5["Klik 'Nonaktifkan Akun'"]
        B3 --> B6["Klik 'Simpan'"]
        B4 --> B7["Input Sandi Sementara & Konfirmasi"]
        B5 --> B8["Konfirmasi Penonaktifan"]
        B9["Menerima Pesan Sukses"] --> END_SUCCESS(((●)))
        B10["Menerima Pesan Error Validasi"] --> B3
        B11["Pesan: Akun Direksi tidak boleh dikelola Admin"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        B6 --> S1{"Username Unik & Sandi Valid?"}
        S1 -->|Tidak Valid| B10
        S1 -->|Valid| S2["Hash Sandi (Bcrypt)"]
        S2 --> S3["Simpan Record User Baru"]
        S3 --> S4["Catat di Audit Trail"]
        S4 --> B9

        B7 --> G1{"Target Akun Ber-peran DIREKSI?"}
        G1 -->|Ya| G2["Tolak HTTP 403 (Policy manageUser)"] --> B11
        G1 -->|Tidak| S5["Hash Sandi Sementara"]
        S5 --> S6["Set must_change_password = true"]
        S6 --> S7["Catat di Audit Trail"]
        S7 --> B9

        B8 --> S8["Update is_active = false"]
        S8 --> S9["Revoke Seluruh Sesi Aktif User Tersebut"]
        S9 --> S10["Catat di Audit Trail"]
        S10 --> B9
    end
```

---

### AD-AUTH-03: Lihat Log Jejak Audit (Audit Trail Viewer)

Diagram ini memodelkan aktivitas Admin atau Direksi dalam meninjau log perubahan data dengan filter multi-kriteria serta mengunduh rekaman ke file Excel.

```mermaid
flowchart TD
    subgraph AKTOR["Admin / Direksi"]
        START((●)) --> C1["Buka Menu 'Audit Trail'"]
        C1 --> C2["Terapkan Filter: Rentang Tanggal, Modul, User"]
        C2 --> C3["Klik 'Terapkan Filter'"]
        C4["Tabel Log Terfilter Ditampilkan"] --> C5{"Pilih Tindakan"}
        C5 -->|Inspeksi Baris| C6["Klik Baris Log"]
        C5 -->|Ekspor| C7["Klik 'Ekspor ke Excel'"]
        C8["Modal Muncul: JSON Old Value vs New Value"] --> END_VIEW(((●)))
        C9["Berkas .xlsx Terunduh"] --> END_EXPORT(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        C1 --> S1["Query Log Terbaru (Default Sort DESC)"] --> C4
        C3 --> S2["Eksekusi Query Filter pada audit_trail_logs"]
        S2 --> S3{"Ada Data Sesuai Filter?"}
        S3 -->|Tidak Ada| S4["Tampilkan Empty State: 'Data Tidak Ditemukan'"]
        S3 -->|Ada| C4
        C6 --> S5["Format JSON Nilai Lama vs Nilai Baru"] --> C8
        C7 --> S6["Generate Spreadsheet .xlsx Hasil Filter"] --> C9
    end
```

---

## 2. Modul Presensi & Penggajian Dinamis (Payroll)

### AD-PAY-01: Kelola Master Pegawai & Role Jabatan

Diagram ini memodelkan pendaftaran pegawai baru, penautan PIN fingerprint, serta pembaruan gaji pokok yang mempertahankan riwayat tanggal efektif (*salary history*).

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> D1["Buka Menu 'Data Pegawai'"]
        D1 --> D2{"Pilih Aksi"}
        D2 -->|Tambah Pegawai| D3["Isi: NIP, Nama, Role, Jadwal, PIN Finger"]
        D2 -->|Ubah Jenjang/Grade| D4["Buka 'Master Jenjang/Grade' & Ubah Nominal"]
        D3 --> D5["Klik 'Simpan Pegawai'"]
        D4 --> D6["Klik 'Simpan Perubahan Gaji'"]
        D7["Pesan Sukses Tampil"] --> END_SUCCESS(((●)))
        D8["Error: NIP atau PIN Sudah Terdaftar"] --> D3
    end

    subgraph SISTEM["Sistem & Database"]
        D5 --> S1{"Cek Keunikan NIP & PIN Finger"}
        S1 -->|Duplikat| D8
        S1 -->|Unik| S2["Simpan Record Pegawai Baru"]
        S2 --> S3["Catat di Audit Trail"]
        S3 --> D7

        D6 --> S4["Insert Baris Baru ke salary_level_histories"]
        S4 --> S5["Set effective_date = Hari Ini (Record Lama Utuh)"]
        S5 --> S6["Catat di Audit Trail"]
        S6 --> D7
    end
```

---

### AD-PAY-02: Kelola Master Jadwal Kerja & Toleransi

Diagram ini memodelkan konfigurasi jam kerja reguler dan toleransi keterlambatan (*grace period*).

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> E1["Buka Menu 'Jadwal Kerja'"]
        E1 --> E2["Klik 'Tambah Profil Jadwal'"]
        E2 --> E3["Input: Jam Masuk, Jam Pulang, Toleransi (Menit), Hari Kerja"]
        E3 --> E4["Klik 'Simpan'"]
        E5["Pesan Sukses Tampil"] --> END_SUCCESS(((●)))
        E6["Error: Jam Pulang Harus Lebih Besar dari Jam Masuk"] --> E3
    end

    subgraph SISTEM["Sistem & Database"]
        E4 --> S1{"Jam Pulang > Jam Masuk?"}
        S1 -->|Tidak Valid| E6
        S1 -->|Valid| S2["Simpan Konfigurasi work_schedules"]
        S2 --> S3["Catat di Audit Trail"]
        S3 --> E5
    end
```

---

### AD-PAY-03: Kelola Aturan Poin Potongan & Komponen Gaji

Diagram ini memodelkan penyetelan denda poin dan komponen penambah/pengurang gaji.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> F1["Buka Menu 'Konfigurasi Payroll'"]
        F1 --> F2["Atur Bobot Poin: Telat 1, Telat 2, Izin, Alpa"]
        F2 --> F3["Input Nilai Rupiah per Poin (misal: Rp10.000)"]
        F3 --> F4["Atur Komponen: Uang Makan (Harian), Lembur (Per Jam)"]
        F4 --> F5["Klik 'Simpan Konfigurasi'"]
        F6["Konfigurasi Tersimpan"] --> END_SUCCESS(((●)))
        F7["Error: Tarif & Poin Wajib >= 0"] --> F2
    end

    subgraph SISTEM["Sistem & Database"]
        F5 --> S1{"Seluruh Input Nilai >= 0?"}
        S1 -->|Ada Nilai Minus| F7
        S1 -->|Valid| S2["Update Parameter Payroll di Database"]
        S2 --> S3["Catat di Audit Trail"]
        S3 --> F6
    end
```

---

### AD-PAY-04: Upload & Mapping Log CSV Presensi Fingerprint

Diagram ini memodelkan proses upload berkas log mesin fingerprint, validasi format, *column mapping*, deduplikasi scan $\le 5$ menit, dan pencocokan ke master pegawai.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> G1["Buka Menu 'Upload Presensi'"]
        G1 --> G2["Pilih File .csv / .xlsx Log Fingerprint"]
        G2 --> G3["Upload File"]
        G4["Tampil Preview 3 Baris & Form Column Mapping"] --> G5["Pilih Template Profil / Petakan Kolom Manual"]
        G5 --> G6["Klik 'Proses & Validasi Data'"]
        G7["Tampil Ringkasan: Sukses, Gagal & Badge PIN Unmapped"] --> END_SUCCESS(((●)))
        G8["Error: File Rusak / Format Tidak Didukung / >10MB"] --> G2
    end

    subgraph SISTEM["Sistem & Database"]
        G3 --> S1{"Validasi: Ekstensi Valid & Ukuran <= 10MB?"}
        S1 -->|Gagal| G8
        S1 -->|Lolos| S2["Parse Header & 3 Baris Pertama"] --> G4

        G6 --> S3["Deduplikasi: Abaikan Scan Ganda <= 5 Menit"]
        S3 --> S4["Looping Tiap Baris Data"]
        S4 --> S5{"PIN Terdaftar di Master Pegawai?"}
        S5 -->|Ya| S6["Simpan ke attendance_logs (Masuk/Pulang)"]
        S5 -->|Tidak| S7["Simpan ke unmapped_attendance_logs"]
        S6 --> S8{"Masih Ada Baris Berikutnya?"}
        S7 --> S8
        S8 -->|Ya| S4
        S8 -->|Selesai| S9["Kalkulasi Status Keterlambatan Otomatis"]
        S9 --> S10["Buat Laporan Ringkasan Import"] --> G7
    end
```

---

### AD-PAY-05: Koreksi Status Kehadiran & Input Jam Lembur Manual

Diagram ini memodelkan koreksi status kehadiran (Alpa menjadi Izin/Sakit) dan input jam lembur sebelum draf gaji disetujui. Usulan lembur dari Mandor diverifikasi Admin.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Absensi (verifikasi) / Mandor (usulan)"]
        START((●)) --> H1["Buka 'Rekap Presensi' & Pilih Periode"]
        H1 --> H2["Pilih Baris Pegawai yang Alpa / Lembur"]
        H3{"Pilih Jenis Koreksi"}
        H2 --> H3
        H3 -->|Ubah Status| H4["Pilih Status: Izin / Sakit / Dinas Luar"]
        H3 -->|Input Lembur| H5["Input Durasi Jam Lembur (Desimal)"]
        H4 --> H6["Isi Catatan Alasan & Nomor Surat"]
        H5 --> H7["Isi Nomor Referensi SPK / Mandor"]
        H6 --> H8["Klik 'Simpan Koreksi'"]
        H7 --> H8
        H9["Data Kehadiran Terbarui & Poin Dihitung Ulang"] --> END_SUCCESS(((●)))
        H10["Error: Periode Sudah APPROVED (Data Terkunci)"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        H8 --> S1{"Cek Status Penggajian Periode Ini"}
        S1 -->|Sudah APPROVED| H10
        S1 -->|Masih DRAFT / Belum Ada| S2["Update Status Kehadiran & Jam Lembur"]
        S2 --> S3["Kalkulasi Ulang Akumulasi Poin Denda Pegawai"]
        S3 --> S4["Catat Aksi di Audit Trail (Old Value -> New Value)"]
        S4 --> H9
    end
```

---

### AD-PAY-06: Kalkulasi Draf Penggajian Bulanan

Diagram ini memodelkan kalkulasi otomatis payroll bulanan, termasuk validasi anti-duplikasi periode dan penanganan gaji bersih $\le 0$.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> I1["Buka Menu 'Buat Draf Payroll'"]
        I1 --> I2["Pilih Rentang Tanggal Cut-Off (Mulai s/d Selesai)"]
        I2 --> I3["Klik 'Kalkulasi Otomatis'"]
        I4["Tabel Draf Payroll Ditampilkan"] --> I5{"Evaluasi Draf"}
        I5 -->|Ada Highlight Merah (Gaji Minus)| I6["Sesuaikan Komponen Kasbon"] --> I3
        I5 -->|Data Sudah Sesuai| I7["Klik 'Kirim ke Direksi untuk Approval'"]
        I8["Draf Terkirim (SUBMITTED_FOR_APPROVAL)"] --> END_SUCCESS(((●)))
        I9["Error: Periode Tumpang Tindih dengan yang Sudah APPROVED"] --> I2
    end

    subgraph SISTEM["Sistem & Database"]
        I3 --> S1{"Validasi: Ada Periode Overlap pada status mengikat (SUBMITTED/APPROVED/PAID)?"}
        S1 -->|Ya, Overlap| I9
        S1 -->|Aman, Bebas Overlap| S2["Loop Seluruh Pegawai Aktif"]
        S2 --> S3["Tarik Gaji Pokok dari salary_level_histories (Effective Date)"]
        S3 --> S4["Hitung Tunjangan Hadir = Hari HADIR x Rp10.000"]
        S4 --> S4b["Hitung Tunjangan Jabatan = Rate Divisi/Level x Hari Aktif/Hari Kerja"]
        S4b --> S4c["Hitung Potongan Absen = Hari Efektif x ((Gaji/26) + Rp10.000); Sakit 3→1"]
        S4c --> S5["Hitung Upah Lembur = Jam Terverifikasi x Rp10.000 (flat)"]
        S5 --> S5b["Hitung Upah Borongan Bila Skema BORONGAN/CAMPURAN"]
        S5b --> S6["Hitung Denda Telat = Poin x Tarif Rp/Poin"]
        S6 --> S6b["Tarik Kasbon: CICIL = cicilan, LUNAS = outstanding"]
        S6b --> S7["Hitung Gaji Bersih = Pokok + Tunjangan + Lembur + Borongan - Potongan Absen - Denda - Kasbon"]
        S7 --> S8{"Gaji Bersih <= 0?"}
        S8 -->|Ya| S9["Set Highlight Merah & Nilai Take Home Pay = Rp 0"]
        S8 -->|Tidak| S10["Set Nilai Take Home Pay Riil"]
        S9 --> S11{"Masih Ada Pegawai Lain?"}
        S10 --> S11
        S11 -->|Ya| S2
        S11 -->|Selesai| S12["Simpan Record Draf Payroll"] --> I4

        I7 --> S13["Update Status = SUBMITTED_FOR_APPROVAL"]
        S13 --> S14["Kirim Notifikasi In-App ke Direksi"]
        S14 --> S15["Catat di Audit Trail"] --> I8
    end
```

---

### AD-PAY-07: Otorisasi / Approval Gaji Bulanan oleh Direksi

Diagram ini memodelkan penelaahan draf oleh Direksi, pencegahan *double-approval* via *Idempotency Key*, dan penguncian data permanen jika disetujui.

```mermaid
flowchart TD
    subgraph AKTOR["Direksi / Owner"]
        START((●)) --> J1["Buka Menu 'Persetujuan Gaji'"]
        J1 --> J2["Pilih Draf Berstatus SUBMITTED_FOR_APPROVAL"]
        J2 --> J3["Telaah Rincian Gaji Pokok, Lembur, & Denda"]
        J4{"Keputusan Direksi"}
        J3 --> J4
        J4 -->|Setuju| J5["Klik 'Setujui & Kunci Gaji'"]
        J4 -->|Tolak| J6["Klik 'Tolak Draf' & Isi Alasan Revisi"]
        J7["Gaji Resmi APPROVED & Siap Dicetak"] --> END_SUCCESS(((●)))
        J8["Draf Dikembalikan ke Admin (DRAFT)"] --> END_REVISE(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        J5 --> S1{"Verifikasi Idempotency Key (Mencegah Double Click)"}
        S1 -->|Duplikat Request| S2["Abaikan Request Tambahan"]
        S1 -->|Request Pertama| S3["Update Status Payroll = APPROVED"]
        S3 --> S4["Kunci Permanen Seluruh Log Presensi & Komponen Gaji (Immutable)"]
        S4 --> S5["Aktifkan Fitur Cetak Slip Gaji (PDF)"]
        S5 --> S6["Catat di Audit Trail & Kirim Notifikasi ke Admin"] --> J7

        J6 --> S7["Update Status Payroll = DRAFT"]
        S7 --> S8["Simpan Catatan Alasan Penolakan Direksi"]
        S8 --> S9["Buka Kunci Pengeditan Presensi"]
        S9 --> S10["Kirim Notifikasi Peringatan ke Admin"] --> J8
    end
```

---

### AD-PAY-08: Cetak & Download Slip Gaji Karyawan (PDF)

Diagram ini memodelkan proses rendering PDF dokumen slip gaji siap cetak.

```mermaid
flowchart TD
    subgraph AKTOR["Admin / Direksi"]
        START((●)) --> K1["Buka Menu 'Laporan Penggajian' (Periode APPROVED)"]
        K1 --> K2{"Pilih Format Cetak"}
        K2 -->|Individual| K3["Klik 'Cetak Slip' pada Pegawai Terpilih"]
        K2 -->|Bulk / Massal| K4["Klik 'Cetak Seluruh Slip Gaji'"]
        K5["Berkas PDF Slip Gaji Terunduh"] --> END_SUCCESS(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        K3 --> S1["Ambil Data Rincian Payroll Pegawai"]
        S1 --> S2["Render Template Kop Surat & Rincian via PDF Engine"]
        S2 --> S3["Generate Signed Temporary URL (Expiry 60 Menit)"]
        S3 --> S4["Catat Event 'pdf_document_exported'"] --> K5

        K4 --> S5["Buat Background Job Pembuatan Bulk PDF"]
        S5 --> S6["Gabungkan Seluruh Slip dalam 1 Berkas Arsip/PDF"]
        S6 --> S3
    end
```

---

### AD-PAY-09: Upah Borongan (Piece-Rate) & Modul Kasbon

Diagram ini memodelkan pengelolaan tarif borongan per operasi × model × ukuran, konversi hasil jahit (good/reject) menjadi upah, serta pengelolaan kasbon berplafon.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> P1["Buka Menu 'Tarif Borongan'"]
        P1 --> P2["Input: Operasi, SKU/Model, Ukuran, Tarif/pcs, Potongan Reject"]
        P2 --> P3["Simpan dengan Tanggal Efektif"]
        P3 --> P4["Kelola Kasbon: Plafon, Pokok, Metode CICIL/LUNAS"]
        P5["Baris Upah Borongan & Saldo Kasbon Tersimpan"] --> END_SUCCESS(((●)))
        P6["Error: Tarif Belum Ditetapkan / Plafon Terlampaui"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        P3 --> S1["Insert Baris Tarif Baru (Riwayat Lama Utuh)"]
        S1 --> S2["Catat di Audit Trail"] --> P5

        P4 --> S3{"Kalkulasi Payroll Berjalan?"}
        S3 -->|Ya| S4["Ambil Tarif effective_date Terbaru <= Akhir Periode"]
        S4 --> S5{"Tarif Ditemukan?"}
        S5 -->|Tidak| P6
        S5 -->|Ya| S6["Upah = sum(qty_good x Tarif) - sum(qty_reject x Tarif Reject)"]
        S6 --> S7["Kasbon: CICIL = cicilan, LUNAS = outstanding_balance, Batasi deduction_ceiling_percent"]
        S7 --> S8["Sisa Minus -> carry_forward_debt Periode Berikutnya"] --> P5
    end
```

---

### AD-PAY-10: Kelola Jenjang, Grade & Tunjangan Jabatan

Diagram ini memodelkan pengelolaan master jenjang/grade dinamis dan tarif tunjangan jabatan per divisi × level.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> J1["Buka Menu 'Jenjang & Grade'"]
        J1 --> J2["Tambah/Ubah Jenjang atau Grade"]
        J2 --> J3["Isi Nominal & Tanggal Efektif"]
        J3 --> J4["Atur Tunjangan Divisi x Level (PJ/SPV 100rb, Staf 50rb)"]
        J4 --> J5["Simpan"]
        J6["Master Tersimpan & Riwayat Lama Utuh"] --> END_SUCCESS(((●)))
        J7["Error: Nominal Negatif / Tanggal Tidak Valid"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        J5 --> S1{"Validasi Nominal >= 0 & Tanggal Efektif?"}
        S1 -->|Tidak| J7
        S1 -->|Ya| S2["Insert salary_level_histories / division_allowance_rates"]
        S2 --> S3["Catat di Audit Trail"]
        S3 --> S4["Kalkulasi Payroll Berikutnya Memakai Tarif Terbaru <= period_end"] --> J6
    end
```

---

## 3. Modul Manajemen Inventori & Pengadaan Gudang

### AD-INV-01: Kelola Master Barang & Konversi Multi-Satuan

Diagram ini memodelkan pengelolaan katalog barang dan rasio konversi satuan.

```mermaid
flowchart TD
    subgraph AKTOR["Admin / Admin Gudang"]
        START((●)) --> L1["Buka Menu 'Master Barang'"]
        L1 --> L2["Klik 'Tambah Barang Baru'"]
        L2 --> L3["Isi: SKU, Nama, Kategori, Warna, Ukuran, Harga Satuan, Gudang Default"]
        L3 --> L4["Tentukan Satuan Dasar (Meter/Pcs) & Satuan Beli (Roll/Pack)"]
        L4 --> L5["Input Rasio Konversi (1 Roll = 100 Meter) & Reorder Point"]
        L5 --> L6["Klik 'Simpan'"]
        L7["Barang Berhasil Ditambahkan"] --> END_SUCCESS(((●)))
        L8["Error: Kode SKU Sudah Digunakan"] --> L3
    end

    subgraph SISTEM["Sistem & Database"]
        L6 --> S1{"Validasi: SKU Unik?"}
        S1 -->|Duplikat| L8
        S1 -->|Unik| S2["Simpan Item + Saldo Awal inventory_stocks per Gudang = 0"]
        S2 --> S3["Simpan Konfigurasi Satuan & Rasio ke item_units"]
        S3 --> S4["Catat di Audit Trail"] --> L7
    end
```

---

### AD-INV-02: Kelola Master Vendor & Pelanggan

Diagram ini memodelkan pendaftaran data mitra bisnis.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> M1["Buka Menu 'Mitra Bisnis' (Tab Vendor / Pelanggan)"]
        M1 --> M2["Klik 'Tambah Mitra Baru'"]
        M2 --> M3["Isi: Nama Usaha, Telepon, PIC, Alamat, Term of Payment"]
        M3 --> M4["Klik 'Simpan'"]
        M5["Mitra Tersimpan & Tersedia pada Dropdown Transaksi"] --> END_SUCCESS(((●)))
        M6["Error: Nama & Telepon Wajib Diisi"] --> M3
    end

    subgraph SISTEM["Sistem & Database"]
        M4 --> S1{"Validasi Form Lengkap?"}
        S1 -->|Tidak Lengkap| M6
        S1 -->|Lengkap| S2["Simpan ke Tabel vendors atau customers"]
        S2 --> S3["Catat di Audit Trail"] --> M5
    end
```

---

### AD-INV-03: Buat Purchase Order (PO) Bahan Baku

Diagram ini memodelkan pembuatan dokumen resmi pemesanan bahan baku ke vendor.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> N1["Buka Menu 'Pengadaan (PO)' -> 'Buat PO Baru'"]
        N1 --> N2["Pilih Vendor & Estimasi Tanggal Kirim"]
        N2 --> N3["Tambahkan Item Kain: SKU, Kuantitas (Roll/Meter), Harga"]
        N3 --> N4["Klik 'Simpan & Terbitkan PO'"]
        N5["PO Berstatus ORDERED & Berkas PDF Terbit"] --> END_SUCCESS(((●)))
        N6["Error: Minimal 1 Item Barang Wajib Ditambahkan"] --> N3
    end

    subgraph SISTEM["Sistem & Database"]
        N4 --> S1{"Item Pesanan > 0?"}
        S1 -->|Kosong| N6
        S1 -->|Valid| S2["Generate Nomor PO Otomatis (PO/BULAN/TAHUN/URUT)"]
        S2 --> S3["Simpan Dokumen purchase_orders (Status: ORDERED)"]
        S3 --> S4["Simpan Rincian ke purchase_order_items"]
        S4 --> S5["Kirim Notifikasi In-App ke Staf Gudang"]
        S5 --> S6["Catat di Audit Trail"] --> N5
    end
```

---

### AD-INV-04: Penerimaan Barang Fisik dari Vendor (Goods Receipt)

Diagram ini memodelkan pencocokan fisik barang kiriman vendor terhadap PO, konversi Roll ke Meter, dan penambahan saldo stok.

```mermaid
flowchart TD
    subgraph AKTOR["Staf Gudang Lapangan"]
        START((●)) --> O1["Buka Menu 'Penerimaan Barang'"]
        O1 --> O2["Cari Nomor PO"]
        O2 --> O3["Cek Rincian Barang yang Dipesan"]
        O3 --> O4["Hitung Fisik Barang & Input Kuantitas Diterima (Roll/Meter)"]
        O4 --> O5["Klik 'Simpan Penerimaan'"]
        O6["Stok Bahan Bertambah & Status PO Terbarui"] --> END_SUCCESS(((●)))
        O7["Error: Kuantitas Melebihi Sisa Pesanan PO"] --> O4
    end

    subgraph SISTEM["Sistem & Database"]
        O5 --> S1{"Kuantitas Diterima <= Sisa Kuantitas PO?"}
        S1 -->|Melebihi| O7
        S1 -->|Valid| S2["Konversi Kuantitas ke Satuan Dasar (Roll x Rasio = Meter)"]
        S2 --> S3["Begin Database Transaction"]
        S3 --> S4["Update Saldo inventory_stocks Gudang Tujuan += Kuantitas Dasar"]
        S4 --> S5["Catat Riwayat ke inventory_ledger (Tipe: GOODS_RECEIPT)"]
        S5 --> S6{"Seluruh Pesanan PO Sudah Terpenuhi?"}
        S6 -->|Ya| S7["Set Status PO = COMPLETED"]
        S6 -->|Tidak| S8["Set Status PO = PARTIALLY_RECEIVED"]
        S7 --> S9["Commit Transaction"]
        S8 --> S9
        S9 --> S10["Catat di Audit Trail"] --> O6
    end
```

---

### AD-INV-05: Mutasi Keluar Bahan Baku untuk Penjahit (SPK)

Diagram ini memodelkan pengeluaran kain ke bagian penjahit dengan penguncian baris database (*pessimistic locking*) untuk mencegah stok negatif.

```mermaid
flowchart TD
    subgraph AKTOR["Staf Gudang Lapangan"]
        START((●)) --> P1["Buka Menu 'Mutasi Keluar Bahan'"]
        P1 --> P2["Input Nomor SPK Jahit (misal: SPK/XI/2026/088)"]
        P2 --> P3["Pilih Kain, Kuantitas (Meter), & Nama Penjahit"]
        P3 --> P4["Klik 'Simpan Mutasi Keluar'"]
        P5["Stok Kain Berkurang & SPK Pengeluaran Bahan PDF Terbit"] --> END_SUCCESS(((●)))
        P6["Modal Error: Stok Tidak Mencukupi (Transaksi Ditolak)"] --> P3
    end

    subgraph SISTEM["Sistem & Database"]
        P4 --> S1["Begin Database Transaction"]
        S1 --> S2["Eksekusi: SELECT qty FROM inventory_stocks WHERE warehouse_id = ? AND item_id = ? FOR UPDATE"]
        S2 --> S3{"Kuantitas Stok Terkunci >= Kuantitas Diminta?"}
        S3 -->|Tidak Mencukupi| S4["Rollback Transaction"] --> P6
        S3 -->|Mencukupi| S5["Update: qty = qty - Kuantitas Diminta (Gudang Asal)"]
        S5 --> S6["Insert ke inventory_ledger (Tipe: PRODUCTION_OUT, Ref: No SPK)"]
        S6 --> S7["Commit Transaction"]
        S7 --> S8["Generate Dokumen SPK Pengeluaran Bahan (PDF)"]
        S8 --> S9["Catat di Audit Trail"] --> P5
    end
```

---

### AD-INV-06: Mutasi Masuk Pakaian Jadi (Kemeja)

Diagram ini memodelkan penerimaan pakaian jadi hasil jahit dari bagian produksi ke gudang barang jadi.

```mermaid
flowchart TD
    subgraph AKTOR["Staf Gudang Lapangan"]
        START((●)) --> Q1["Buka Menu 'Penerimaan Pakaian Jadi'"]
        Q1 --> Q2["Input Nomor Referensi SPK Jahit"]
        Q2 --> Q3["Pilih SKU Kemeja, Warna, & Rincian Ukuran (S, M, L, XL)"]
        Q3 --> Q4["Input Kuantitas Jadi per Ukuran (Pcs/Lusin)"]
        Q4 --> Q5["Klik 'Simpan Penerimaan'"]
        Q6["Stok Kemeja Jadi Bertambah di Database"] --> END_SUCCESS(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        Q5 --> S1["Konversi Satuan ke Satuan Dasar (Pcs)"]
        S1 --> S2["Begin Database Transaction"]
        S2 --> S3["Loop Setiap Varian Ukuran: Tambah inventory_stocks Gudang Barang Jadi"]
        S3 --> S4["Insert ke inventory_ledger (Tipe: PRODUCTION_IN)"]
        S4 --> S5["Commit Transaction"]
        S5 --> S6["Catat di Audit Trail"] --> Q6
    end
```

---

### AD-INV-07: Pengiriman Barang Jadi ke Pelanggan & Surat Jalan

Diagram ini memodelkan pengeluaran kemeja jadi, validasi ketersediaan stok fisik, penerbitan Surat Jalan resmi, dan pembaruan status pengiriman.

```mermaid
flowchart TD
    subgraph AKTOR["Staf Gudang / Admin"]
        START((●)) --> R1["Buka Menu 'Pengiriman Barang Jadi'"]
        R1 --> R2["Pilih Pelanggan & Masukkan Info Sopir/Kendaraan"]
        R2 --> R3["Pilih Kemeja Jadi & Kuantitas Kirim (Pcs/Lusin)"]
        R3 --> R4["Klik 'Simpan & Terbitkan Surat Jalan'"]
        R5["Stok Terpotong & Surat Jalan (PDF) Terunduh"] --> R6{"Barang Berangkat?"}
        R6 -->|Ya| R7["Ubah Status Pengiriman = IN_TRANSIT"]
        R7 --> R8{"Tiba di Pelanggan?"}
        R8 -->|Ya| R9["Ubah Status Pengiriman = DELIVERED"] --> END_DELIVERY(((●)))
        R10["Error: Stok Kemeja Tidak Mencukupi"] --> R3
    end

    subgraph SISTEM["Sistem & Database"]
        R4 --> S1["Begin Database Transaction"]
        S1 --> S2["Lock inventory_stocks Gudang Barang Jadi: SELECT qty FOR UPDATE"]
        S2 --> S3{"Stok Cukup?"}
        S3 -->|Tidak Cukup| S4["Rollback Transaction"] --> R10
        S3 -->|Cukup| S5["Update Saldo inventory_stocks Gudang Barang Jadi -= Qty Kirim"]
        S5 --> S6["Generate Nomor Surat Jalan (SJ/BULAN/TAHUN/URUT)"]
        S6 --> S7["Simpan Record dispatches (Status: PREPARED)"]
        S7 --> S8["Insert inventory_ledger (Tipe: DISPATCH_OUT)"]
        S8 --> S9["Commit Transaction"]
        S9 --> S10["Generate Surat Jalan (PDF)"] --> R5

        R7 --> S11["Update Status = IN_TRANSIT"]
        R9 --> S12["Update Status = DELIVERED & Catat Timestamp Penerimaan"]
    end
```

---

### AD-INV-08: Input Hasil Cek Fisik Stock Opname

Diagram ini memodelkan pencatatan cacah fisik di gudang tanpa mengubah saldo sistem secara langsung (*Maker*).

```mermaid
flowchart TD
    subgraph AKTOR["Staf Gudang Lapangan"]
        START((●)) --> T1["Buka Menu 'Stock Opname' -> 'Buat Sesi Opname'"]
        T1 --> T2["Sistem Menampilkan Daftar Barang (Stok Sistem Disembunyikan / Blind Count)"]
        T2 --> T3["Hitung Fisik Barang di Gudang"]
        T3 --> T4["Input Angka 'Stok Fisik Real'"]
        T4 --> T5{"Ada Selisih Fisik vs Sistem?"}
        T5 -->|Ada Selisih| T6["Wajib Pilih Alasan: Susut / Cacat / Rusak / Hilang"]
        T5 -->|Pas / Sesuai| T7["Lanjut ke Item Berikutnya"]
        T6 --> T7
        T7 --> T8["Klik 'Ajukan Sesi Opname ke Direksi'"]
        T9["Sesi Opname Berstatus WAITING_APPROVAL (Stok Sistem Belum Berubah)"] --> END_SUBMIT(((●)))
        T10["Error: Alasan Selisih Belum Diisi"] --> T6
    end

    subgraph SISTEM["Sistem & Database"]
        T4 --> S1["Kalkulasi Otomatis: Selisih = Fisik - Sistem"]
        T8 --> S2{"Ada Item Selisih Tanpa Alasan?"}
        S2 -->|Ada| T10
        S2 -->|Lengkap| S3["Simpan Dokumen stock_opnames (Status: WAITING_APPROVAL)"]
        S3 --> S4["Kirim Notifikasi In-App ke Direksi"]
        S4 --> S5["Catat di Audit Trail"] --> T9
    end
```

---

### AD-INV-09: Otorisasi / Approval Stock Opname oleh Direksi

Diagram ini memodelkan otorisasi penyesuaian stok oleh Direksi (*Checker*) yang otomatis mengeksekusi penyesuaian saldo pada buku inventori.

```mermaid
flowchart TD
    subgraph AKTOR["Direksi / Owner"]
        START((●)) --> U1["Buka Menu 'Persetujuan Stock Opname'"]
        U1 --> U2["Buka Sesi Opname Berstatus WAITING_APPROVAL"]
        U2 --> U3["Periksa Selisih Kuantitas & Estimasi Kerugian Finansial (IDR)"]
        U4{"Keputusan Direksi"}
        U3 --> U4
        U4 -->|Setuju| U5["Klik 'Setujui Penyesuaian Stok'"]
        U4 -->|Tolak| U6["Klik 'Tolak & Minta Hitung Ulang'"]
        U7["Stok Sistem Resmi Terkoreksi Sesuai Fisik"] --> END_SUCCESS(((●)))
        U8["Sesi Opname Ditolak (REJECTED)"] --> END_REVISE(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        U5 --> S1["Begin Database Transaction"]
        S1 --> S2["Loop Seluruh Item Berselisih"]
        S2 --> S3["Update inventory_stocks.qty = qty + (Stok Fisik - Snapshot Sistem)"]
        S3 --> S4["Insert inventory_ledger (Tipe: OPNAME_ADJUSTMENT)"]
        S4 --> S5["Update Status Dokumen Opname = APPROVED"]
        S5 --> S6["Commit Transaction"]
        S6 --> S7["Catat di Audit Trail & Kirim Notifikasi ke Gudang"] --> U7

        U6 --> S8["Update Status Dokumen Opname = REJECTED"]
        S8 --> S9["Catat Alasan Penolakan Direksi"]
        S9 --> S10["Kirim Notifikasi ke Staf Gudang untuk Hitung Ulang"] --> U8
    end
```

---

### AD-INV-10: Pembatalan Transaksi (Void <= 24 Jam dengan Jurnal Balik)

Diagram ini memodelkan pembatalan transaksi salah catat dengan batas waktu 24 jam dan pembentukan jurnal balik (*reverse entry*) otomatis tanpa menghapus data asli.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Operasional"]
        START((●)) --> V1["Buka Riwayat Transaksi Inventori"]
        V1 --> V2["Pilih Transaksi yang Salah Input"]
        V2 --> V3["Klik Tombol 'Void Transaksi'"]
        V4{"Sistem Periksa Usia Transaksi"}
        V3 --> V4
        V4 -->|Usia > 24 Jam| V5["Error: Tombol Disabled (Gunakan Stock Opname)"] --> END_BLOCKED(((●)))
        V4 -->|Usia <= 24 Jam| V6["Muncul Modal: Wajib Input Alasan Pembatalan"]
        V6 --> V7["Input Alasan Pembatalan & Klik 'Konfirmasi Void'"]
        V8["Transaksi Ditandai VOIDED & Saldo Stok Dikembalikan"] --> END_SUCCESS(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        V7 --> S1["Begin Database Transaction"]
        S1 --> S2["Cari Transaksi Asli"]
        S2 --> S3["Buat Baris Baru di inventory_ledger (Tipe: VOID_REVERSAL)"]
        S3 --> S4["Kembalikan Nilai inventory_stocks.qty ke Saldo Semula"]
        S4 --> S5["Tandai Transaksi Asli: status = VOIDED"]
        S5 --> S6["Commit Transaction"]
        S6 --> S7["Catat di Audit Trail & Kirim Notifikasi Alert ke Direksi"] --> V8
    end
```

---

### AD-INV-11: Kelola SPK Produksi & Rekonsiliasi Kain

Diagram ini memodelkan siklus SPK dari penerbitan, mutasi kain, hasil jahit good/reject, retur sisa kain, hingga evaluasi varians rekonsiliasi.

```mermaid
flowchart TD
    subgraph AKTOR["Admin / Staf Gudang / Mandor"]
        START((●)) --> A1["Admin Terbitkan SPK: Model, Target pcs/Ukuran, Penjahit, Tenggat"]
        A1 --> A2["Status SPK = RELEASED"]
        A2 --> A3["Staf Gudang Catat Mutasi Keluar Bahan (spk_materials)"]
        A3 --> A4["Mandor Catat Hasil Jahit good/reject + Retur Sisa Kain"]
        A4 --> A5{"Seluruh Output & Retur Tercatat?"}
        A5 -->|Belum| A4
        A5 -->|Ya| A6["Admin Tutup SPK (CLOSED)"]
        A7["SPK Ditandai Merah di Dasbor Direksi bila Varians != 0"] --> END_SUCCESS(((●)))
        A6 --> A7
        A8["Error: SPK Belum Lengkap / Stok Tidak Cukup"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        A3 --> S1["Begin Transaction + Lock inventory_items FOR UPDATE (urut id)"]
        S1 --> S2{"Stok >= Permintaan?"}
        S2 -->|Tidak| S3["Rollback + Jalur Darurat Penerimaan Segera / Override Admin"] --> A8
        S2 -->|Ya| S4["Kurangi Stok + Ledger PRODUCTION_OUT"] --> A2

        A4 --> S5["Tambah Stok Kemeja (PRODUCTION_IN) & Retur (PRODUCTION_RETURN)"]
        S5 --> S6["Hitung Varians = Keluar - Retur - (Good + Reject) x Konsumsi Standar"] --> A5
        A6 --> S7{"Masih Ada Material Tanpa Hasil?"}
        S7 -->|Ya| A8
        S7 -->|Tidak| S8["Set Status CLOSED + Catat Audit Trail"] --> A7
    end
```

---

### AD-INV-12: Transfer Stok Antar Gudang

Diagram ini memodelkan pemindahan stok antar gudang dengan jurnal keluar-masuk atomik dan idempoten.

```mermaid
flowchart TD
    subgraph AKTOR["Admin Gudang"]
        START((●)) --> T1["Buka Menu 'Transfer Stok'"]
        T1 --> T2["Pilih Gudang Asal & Tujuan (wajib berbeda)"]
        T2 --> T3["Tambah Item, Lot (opsional) & Kuantitas"]
        T3 --> T4["Simpan Transfer"]
        T5["Saldo Kedua Gudang Mutakhir"] --> END_SUCCESS(((●)))
        T6["Error: Stok Asal Tidak Cukup / Gudang Sama"] --> END_FAIL(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        T4 --> S1{"Validasi Gudang Asal != Tujuan?"}
        S1 -->|Tidak| T6
        S1 -->|Ya| S2["Begin Transaction + Lock inventory_stocks (urut warehouse_id)"]
        S2 --> S3{"Qty Asal >= Permintaan?"}
        S3 -->|Tidak| T6
        S3 -->|Ya| S4["Tulis TRANSFER_OUT (asal) & TRANSFER_IN (tujuan)"]
        S4 --> S5["Simpan warehouse_transfers + items (idempotency key)"]
        S5 --> S6["Commit + Catat Audit Trail"] --> T5
    end
```

---

## 4. Modul Dashboard & Pelaporan Eksekutif

### AD-DASH-01: Pantau Dasbor Valuasi Stok & Low-Stock Alert

Diagram ini memodelkan kalkulasi instan metrik aset inventori dan penyajian peringatan material menipis.

```mermaid
flowchart TD
    subgraph AKTOR["Direksi / Admin"]
        START((●)) --> W1["Buka Halaman Dashboard Utama"]
        W2["Widget Valuasi Stok Terbuka: Total Nilai Bahan & Pakaian Jadi"] --> W3{"Pilih Tindakan"}
        W3 -->|Lihat Item Kritis| W4["Klik Kartu 'Low-Stock Alert'"]
        W3 -->|Selesai Memantau| END_DASH(((●)))
        W5["Diarahkan ke Daftar Pembelian Bahan (Buat PO)"] --> END_NAV(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        W1 --> S1["Query Total Stok x avg_cost per Gudang (Bahan Baku & Barang Jadi)"]
        S1 --> S2["Query inventory_stocks.qty <= reorder_point per Gudang"]
        S2 --> S3["Query Jumlah PO Berstatus ORDERED"]
        S3 --> S4["Render Seluruh Widget Dasbor"] --> W2
        W4 --> S5["Deep Linking ke Menu Pengadaan dengan Filter Low-Stock"] --> W5
    end
```

---

### AD-DASH-02: Pantau Dasbor Analitik Payroll & Keuangan

Diagram ini memodelkan visualisasi analitik tren penggajian yang dibatasi secara eksklusif untuk peran Direksi.

```mermaid
flowchart TD
    subgraph AKTOR["Direksi / Owner"]
        START((●)) --> X1["Buka Menu 'Analitik Finansial & Payroll'"]
        X2["Dasbor Analitik Ditampilkan"] --> X3{"Pilih Filter Periode"}
        X3 -->|Ubah Rentang| X4["Pilih Kuartal / Tahunan"]
        X4 --> X5["Klik 'Terapkan'"]
        X6["Grafik Tren Biaya Terbarui"] --> END_DASH(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        X1 --> S1{"Cek Role Pengguna = DIREKSI?"}
        S1 -->|Bukan Direksi| S2["Tolak Akses (HTTP 403 Forbidden)"] --> END_FAIL(((●)))
        S1 -->|Direksi| S3["Agregasi Data: Total Net Payroll, Total Lembur, Total Denda Poin"]
        S3 --> S4["Kelompokkan Beban Gaji per Divisi"]
        S4 --> S5["Render Grafik Komparasi Bulanan"] --> X2
        X5 --> S6["Query Ulang Data Sesuai Rentang Waktu"] --> X6
    end
```

---

### AD-DASH-03: Ekspor Laporan Operasional ke Excel

Diagram ini memodelkan proses pembentukan dan pengunduhan laporan spreadsheet (.xlsx).

```mermaid
flowchart TD
    subgraph AKTOR["Admin / Direksi"]
        START((●)) --> Y1["Buka Halaman Laporan (Mutasi Stok / Payroll)"]
        Y1 --> Y2["Tentukan Filter Rentang Tanggal & Kategori"]
        Y2 --> Y3["Klik Tombol 'Ekspor ke Excel (.xlsx)'"]
        Y4["Berkas Spreadsheet Terunduh ke Komputer"] --> END_SUCCESS(((●)))
        Y5["Pemberitahuan: Tidak Ada Data pada Periode Terpilih"] --> END_EMPTY(((●)))
    end

    subgraph SISTEM["Sistem & Database"]
        Y3 --> S1["Ambil Data Sesuai Parameter Filter Aktif"]
        S1 --> S2{"Jumlah Baris Data > 0?"}
        S2 -->|Kosong| Y5
        S2 -->|Ada Data| S3["Susun Berkas Spreadsheet (.xlsx)"]
        S3 --> S4["Stream File Unduhan ke Browser"]
        S4 --> S5["Catat Event Ekspor di Audit Trail"] --> Y4
    end
```
