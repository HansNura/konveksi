# Dokumen Spesifikasi Use Case (Use Case Specifications)
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

Dokumen ini memuat uraian deskriptif terstruktur dari setiap use case pada sistem operasional konveksi mengacu pada **PRD v1.6** dan **Use Case Diagram**. Dokumen ini dirancang sebagai acuan formal dalam penyusunan Activity Diagram, Sequence Diagram, dan skenario pengujian (Test Cases).

---

## Daftar Isi Use Case

1. [Modul 1: Autentikasi & Pengelolaan Akun](#1-modul-autentikasi--pengelolaan-akun)
   - [UC-AUTH-01: Login & Kelola Sesi](#uc-auth-01-login--kelola-sesi)
   - [UC-AUTH-02: Kelola Akun Pengguna & Reset Password](#uc-auth-02-kelola-akun-pengguna--reset-password)
   - [UC-AUTH-03: Lihat Log Jejak Audit (Audit Trail Viewer)](#uc-auth-03-lihat-log-jejak-audit-audit-trail-viewer)
2. [Modul 2: Presensi & Penggajian Dinamis (Payroll)](#2-modul-presensi--penggajian-dinamis-payroll)
   - [UC-PAY-01: Kelola Master Pegawai & Role Jabatan](#uc-pay-01-kelola-master-pegawai--role-jabatan)
   - [UC-PAY-02: Kelola Master Jadwal Kerja & Toleransi](#uc-pay-02-kelola-master-jadwal-kerja--toleransi)
   - [UC-PAY-03: Kelola Aturan Poin Potongan & Komponen Gaji](#uc-pay-03-kelola-aturan-poin-potongan--komponen-gaji)
   - [UC-PAY-04: Upload & Mapping Log CSV Presensi Fingerprint](#uc-pay-04-upload--mapping-log-csv-presensi-fingerprint)
   - [UC-PAY-05: Koreksi Status Kehadiran & Input Jam Lembur Manual](#uc-pay-05-koreksi-status-kehadiran--input-jam-lembur-manual)
   - [UC-PAY-06: Kalkulasi Draf Penggajian Bulanan](#uc-pay-06-kalkulasi-draf-penggajian-bulanan)
   - [UC-PAY-07: Otorisasi / Approval Gaji Bulanan oleh Direksi](#uc-pay-07-otorisasi--approval-gaji-bulanan-oleh-direksi)
   - [UC-PAY-08: Cetak & Download Slip Gaji Karyawan (PDF)](#uc-pay-08-cetak--download-slip-gaji-karyawan-pdf)
   - [UC-PAY-09: Kelola Upah Borongan (Piece-Rate) & Modul Kasbon](#uc-pay-09-kelola-upah-borongan-piece-rate--modul-kasbon)
   - [UC-PAY-10: Kelola Jenjang, Grade & Tunjangan Jabatan](#uc-pay-10-kelola-jenjang-grade--tunjangan-jabatan)
3. [Modul 3: Manajemen Inventori & Pengadaan Gudang](#3-modul-manajemen-inventori--pengadaan-gudang)
   - [UC-INV-01: Kelola Master Barang & Konversi Multi-Satuan](#uc-inv-01-kelola-master-barang--konversi-multi-satuan)
   - [UC-INV-02: Kelola Master Vendor & Pelanggan](#uc-inv-02-kelola-master-vendor--pelanggan)
   - [UC-INV-03: Buat Purchase Order (PO) Bahan Baku](#uc-inv-03-buat-purchase-order-po-bahan-baku)
   - [UC-INV-04: Penerimaan Barang Fisik dari Vendor (Goods Receipt)](#uc-inv-04-penerimaan-barang-fisik-dari-vendor-goods-receipt)
   - [UC-INV-05: Mutasi Keluar Bahan Baku untuk Penjahit (SPK)](#uc-inv-05-mutasi-keluar-bahan-baku-untuk-penjahit-spk)
   - [UC-INV-06: Mutasi Masuk Pakaian Jadi (Kemeja)](#uc-inv-06-mutasi-masuk-pakaian-jadi-kemeja)
   - [UC-INV-07: Pengiriman Barang Jadi ke Pelanggan & Surat Jalan](#uc-inv-07-pengiriman-barang-jadi-ke-pelanggan--surat-jalan)
   - [UC-INV-08: Input Hasil Cek Fisik Stock Opname](#uc-inv-08-input-hasil-cek-fisik-stock-opname)
   - [UC-INV-09: Otorisasi / Approval Stock Opname oleh Direksi](#uc-inv-09-otorisasi--approval-stock-opname-oleh-direksi)
   - [UC-INV-10: Pembatalan Transaksi (Void <= 24 Jam dengan Jurnal Balik)](#uc-inv-10-pembatalan-transaksi-void--24-jam-dengan-jurnal-balik)
   - [UC-INV-11: Kelola SPK Produksi & Rekonsiliasi Kain](#uc-inv-11-kelola-spk-produksi--rekonsiliasi-kain)
   - [UC-INV-12: Transfer Stok Antar Gudang](#uc-inv-12-transfer-stok-antar-gudang)
4. [Modul 4: Dashboard & Pelaporan Eksekutif](#4-modul-dashboard--pelaporan-eksekutif)
   - [UC-DASH-01: Pantau Dasbor Valuasi Stok & Low-Stock Alert](#uc-dash-01-pantau-dasbor-valuasi-stok--low-stock-alert)
   - [UC-DASH-02: Pantau Dasbor Analitik Payroll & Keuangan](#uc-dash-02-pantau-dasbor-analitik-payroll--keuangan)
   - [UC-DASH-03: Ekspor Laporan Operasional ke Excel](#uc-dash-03-ekspor-laporan-operasional-ke-excel)

---

## 1. Modul Autentikasi & Pengelolaan Akun

### UC-AUTH-01: Login & Kelola Sesi

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Login & Kelola Sesi |
| **Deskripsi** | Pengguna memasukkan kredensial (username dan password) untuk mendapatkan token autentikasi dan hak akses ke antarmuka aplikasi sesuai peran yang dimiliki (Admin, Admin Gudang, Admin Absensi, Staf Gudang, Mandor, Direksi). |
| **Aktor yang Terlibat** | Admin, Admin Gudang, Admin Absensi, Staf Gudang, Mandor, Direksi |
| **Pre-condition** | Pengguna telah memiliki akun aktif di sistem dan berada pada halaman login (`/login`). |
| **Post-condition** | Pengguna berhasil masuk ke antarmuka dashboard sesuai hak akses dan sesi login aktif tercatat di sistem. |
| **Basic Path (Alur Utama)**| 1. Pengguna membuka halaman login aplikasi.<br>2. Sistem menyajikan formulir input username dan password.<br>3. Pengguna memasukkan username dan password yang valid, lalu menekan tombol "Login".<br>4. Sistem memverifikasi kredensial terhadap database (hash Bcrypt).<br>5. Sistem mencatat log event `auth_login_success`.<br>6. Sistem membuat sesi terenkripsi (HttpOnly cookie) dengan durasi sesuai peran (8 jam Gudang/Mandor, 2 jam Admin/Admin Gudang/Admin Absensi/Direksi).<br>7. Sistem mengarahkan pengguna ke halaman dashboard utama sesuai perannya. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Kredensial Salah:**<br>&nbsp;&nbsp;a1. Sistem menampilkan pesan error: *"Username atau password salah."*<br>&nbsp;&nbsp;a2. Sistem mencatat log event `auth_login_failed`.<br>&nbsp;&nbsp;a3. Pengguna diminta menginput ulang.<br>**4b. Akun Terkunci (Brute-Force Lockout):**<br>&nbsp;&nbsp;b1. Jika terjadi 5 kali kegagalan berturut-turut pada username yang sama, sistem mengunci akun selama 15 menit.<br>&nbsp;&nbsp;b2. Sistem menampilkan pesan error: *"Akun Anda dikunci sementara selama 15 menit karena 5 kali percobaan gagal."*<br>**4c. Akun Dinonaktifkan:**<br>&nbsp;&nbsp;c1. Sistem mendeteksi `is_active = false`.<br>&nbsp;&nbsp;c2. Sistem menampilkan pesan error: *"Akun Anda telah dinonaktifkan. Silakan hubungi Administrator."* |

---

### UC-AUTH-02: Kelola Akun Pengguna & Reset Password

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Akun Pengguna & Reset Password |
| **Deskripsi** | Admin membuat akun baru, memperbarui peran pengguna, menonaktifkan akun, atau mereset password pengguna yang lupa sandi. |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Admin telah terautentikasi dan memiliki hak akses manajemen akun. |
| **Post-condition** | Akun pengguna baru tersimpan di database, atau status/sandi pengguna berhasil diperbarui, dan aktivitas tercatat di Audit Trail. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Manajemen Akun".<br>2. Sistem menampilkan daftar akun pengguna terdaftar beserta peran dan status aktif.<br>3. Admin memilih aksi: "Tambah Pengguna Baru".<br>4. Admin mengisi form: Nama Lengkap, Username, Role (Admin/Admin Gudang/Admin Absensi/Gudang/Mandor), dan Sandi Awal.<br>5. Admin menekan tombol "Simpan".<br>6. Sistem memvalidasi keunikan username dan kekuatan sandi (min 8 karakter kombinasi huruf besar, kecil, angka).<br>7. Sistem menyimpan akun baru ke database dan mencatat transaksi ke tabel `audit_trail_logs`.<br>8. Sistem menampilkan notifikasi sukses. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **3a. Target Akun Ber-peran Direksi:**<br>&nbsp;&nbsp;a1. Sistem menolak aksi dengan HTTP 403 Forbidden (Policy `manageUser`).<br>&nbsp;&nbsp;a2. Akun Direksi hanya dibuat sendiri oleh Direksi; Admin tidak boleh membuat, menonaktifkan, atau mereset sandinya.<br>**4a. Reset Password Pengguna Lain:**<br>&nbsp;&nbsp;a1. Admin memilih akun pada tabel dan menekan tombol "Reset Password".<br>&nbsp;&nbsp;a2. Sistem meminta konfirmasi dan mengizinkan input sandi sementara baru.<br>&nbsp;&nbsp;a3. Sistem menandai akun dengan flag `must_change_password = true` agar pengguna mengganti sandi saat login berikutnya.<br>**6a. Username Sudah Digunakan:**<br>&nbsp;&nbsp;a1. Sistem menampilkan error: *"Username [nama] sudah terdaftar. Gunakan username lain."*<br>&nbsp;&nbsp;a2. Admin merevisi username.<br>**6b. Sandi Tidak Memenuhi Syarat Kompleksitas:**<br>&nbsp;&nbsp;b1. Sistem menampilkan error: *"Sandi minimal 8 karakter dengan kombinasi huruf besar, kecil, dan angka."* |

---

### UC-AUTH-03: Lihat Log Jejak Audit (Audit Trail Viewer)

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Lihat Log Jejak Audit (Audit Trail Viewer) |
| **Deskripsi** | Admin atau Direksi meninjau rekam jejak aktivitas kritis pengguna (siapa mengubah apa, kapan, dari IP mana, nilai sebelum dan sesudah) untuk keperluan investigasi dan akuntabilitas. |
| **Aktor yang Terlibat** | Admin, Direksi |
| **Pre-condition** | Pengguna telah login sebagai Admin atau Direksi. |
| **Post-condition** | Data riwayat log tersaji pada layar secara kronologis (append-only) dan dapat diekspor ke Excel. |
| **Basic Path (Alur Utama)**| 1. Pengguna membuka menu "Audit Trail".<br>2. Sistem menampilkan tabel daftar aktivitas pengguna (default sort: terbaru di atas).<br>3. Kolom tabel memuat: Waktu, Pelaku (Username), Peran, Alamat IP, Modul, Jenis Aksi (CREATE/UPDATE/DELETE/APPROVE/REJECT/VOID), dan Rincian Data.<br>4. Pengguna dapat menerapkan filter berdasarkan Rentang Tanggal, Pilihan Modul, atau Nama Pengguna.<br>5. Sistem menyajikan hasil penyaringan data secara instan.<br>6. Pengguna dapat menekan baris log untuk melihat rincian modal JSON: `Nilai Lama` vs `Nilai Baru`. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Filter Tidak Menemukan Data:**<br>&nbsp;&nbsp;a1. Sistem menampilkan Empty State standar: *"Belum ada riwayat aktivitas yang sesuai dengan kriteria filter."*<br>&nbsp;&nbsp;a2. Pengguna menekan tombol "Reset Filter".<br>**6a. Ekspor Data Audit:**<br>&nbsp;&nbsp;a1. Pengguna menekan tombol "Ekspor Excel".<br>&nbsp;&nbsp;a2. Sistem men-generate dan mengunduh berkas `.xlsx` berisi seluruh baris hasil filter aktif. |

---

## 2. Modul Presensi & Penggajian Dinamis (Payroll)

### UC-PAY-01: Kelola Master Pegawai & Role Jabatan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Master Pegawai & Role Jabatan |
| **Deskripsi** | Admin mendaftarkan profil pegawai, menautkan PIN fingerprint, menetapkan divisi/jabatan, **jenjang/grade gaji**, dan status kepegawaian dengan riwayat efektif. |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Admin login ke sistem. |
| **Post-condition** | Data pegawai tersimpan dengan relasi ke divisi/jabatan, jenjang/grade, jadwal, dan PIN fingerprint unik. |
| **Basic Path (Alur Utama)**| 1. Admin mengakses menu "Data Pegawai".<br>2. Sistem menyajikan tabel pegawai aktif.<br>3. Admin menekan tombol "Tambah Pegawai".<br>4. Admin mengisi form: NIP, Nama Lengkap, No. Telepon, Tanggal Masuk, Divisi/Jabatan, **Jenjang/Grade**, **Status Kepegawaian**, Profil Jadwal Kerja, dan **PIN Mesin Fingerprint**.<br>5. Admin menekan tombol "Simpan".<br>6. Sistem memvalidasi keunikan NIP dan PIN Fingerprint serta keberadaan jenjang/grade.<br>7. Sistem menyimpan record pegawai + `employee_salary_histories` dan mencatat audit trail.<br>8. Sistem menampilkan pesan sukses. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Pembaruan Jenjang/Grade:**<br>&nbsp;&nbsp;a1. Admin membuka menu "Master Jenjang/Grade".<br>&nbsp;&nbsp;a2. Admin mengedit nominal atau menambah level baru.<br>&nbsp;&nbsp;a3. Sistem menyimpan baris baru pada `salary_level_histories` dengan `effective_date` (data historis tidak tertimpa).<br>**6a. PIN Fingerprint Duplikat:**<br>&nbsp;&nbsp;a1. Sistem menampilkan error: *"PIN Fingerprint [nomor] sudah terdaftar atas nama pegawai [Nama Lain]."*<br>&nbsp;&nbsp;a2. Admin mengoreksi nomor PIN.<br>**6b. Penghapusan Pegawai:**<br>&nbsp;&nbsp;b1. Admin memilih aksi "Hapus" pada data pegawai.<br>&nbsp;&nbsp;b2. Sistem mengeksekusi Soft Delete (`is_active = false`), data historis penggajian masa lalu tetap utuh. |

---

### UC-PAY-02: Kelola Master Jadwal Kerja & Toleransi

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Master Jadwal Kerja & Toleransi |
| **Deskripsi** | Admin mengonfigurasi jam kerja reguler, jam masuk, jam pulang, toleransi keterlambatan (*grace period*), dan hari kerja aktif per shift atau departemen. |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Admin login ke sistem. |
| **Post-condition** | Aturan jadwal kerja tersimpan sebagai acuan komparasi otomatis log presensi. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Master Jadwal Kerja".<br>2. Admin menekan tombol "Tambah Jadwal Baru" atau memilih jadwal yang ingin diedit.<br>3. Admin menginput: Nama Profil (misal: "Reguler Jahit"), Jam Masuk (08:00), Jam Pulang (17:00), Toleransi Keterlambatan (10 Menit), dan Hari Kerja (Senin–Sabtu).<br>4. Admin menekan tombol "Simpan".<br>5. Sistem memvalidasi format waktu dan menyimpan data ke database.<br>6. Sistem mencatat aktivitas ke audit trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **5a. Format Waktu Tidak Valid:**<br>&nbsp;&nbsp;a1. Sistem menampilkan error: *"Jam Pulang harus lebih besar dari Jam Masuk."*<br>&nbsp;&nbsp;a2. Admin memperbaiki input waktu. |

---

### UC-PAY-03: Kelola Aturan Poin Potongan & Komponen Gaji

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Aturan Poin Potongan & Komponen Gaji |
| **Deskripsi** | Admin menyetel bobot denda poin untuk setiap jenis pelanggaran (Terlambat, Alpa, Pulang Cepat), nilai konversi Rupiah per poin, serta daftar komponen penambah/pengurang gaji (uang makan, lembur, kasbon). |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Admin login ke sistem. |
| **Post-condition** | Parameter formula perhitungan gaji dinamis tersimpan di database. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Konfigurasi Payroll".<br>2. Admin mengatur bobot poin: Terlambat Tk. 1 (1 poin), Terlambat Tk. 2 (2 poin), Izin Tanpa Surat (2 poin), Alpa (5 poin).<br>3. Admin menetapkan **Tarif Konversi Rupiah per Poin** (misal: Rp10.000 / poin).<br>4. Admin menambah komponen penambah gaji: Tunjangan Kehadiran (tipe: harian $\times$ hari masuk kerja) dan Tarif Lembur per Jam.<br>5. Admin menekan tombol "Simpan Konfigurasi".<br>6. Sistem memvalidasi nominal angka positif dan menyimpan konfigurasi. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **6a. Nilai Angka Negatif:**<br>&nbsp;&nbsp;a1. Sistem menolak nilai minus pada tarif poin atau tarif lembur.<br>&nbsp;&nbsp;a2. Sistem menampilkan pesan: *"Tarif dan bobot poin harus bernilai $\ge 0$."* |

---

### UC-PAY-04: Upload & Mapping Log CSV Presensi Fingerprint

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Upload & Mapping Log CSV Presensi Fingerprint |
| **Deskripsi** | Admin mengunggah berkas log kehadiran dari mesin fingerprint (.csv/.xlsx), memetakan kolom menggunakan template profil mesin, dan sistem memproses deduplikasi serta pencocokan ke NIP pegawai. |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Admin telah mengunduh berkas log dari mesin fingerprint fisik dan login ke sistem. |
| **Post-condition** | Data presensi mentah tersimpan di database, scan terdeduplikasi, dan baris kehadiran harian terkomputasi. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Presensi" $\rightarrow$ "Upload Berkas Log".<br>2. Admin mengunggah berkas `.csv` atau `.xlsx`.<br>3. Sistem membaca berkas dan menyajikan preview 3 baris pertama data.<br>4. Admin memilih Template Preset Profil Mesin (misal: "ZKTeco Pabrik") atau memetakan kolom manual: Kolom PIN, Kolom Datetime, Kolom Status.<br>5. Admin menekan tombol "Proses & Validasi Data".<br>6. Sistem memfilter duplikasi scan dalam rentang $\le 5$ menit.<br>7. Sistem mencocokkan PIN dengan master pegawai.<br>8. Sistem menghasilkan rekap presensi masuk/pulang per tanggal.<br>9. Sistem menampilkan ringkasan: [X] Baris Sukses, [Y] Gagal. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **2a. Berkas Melebihi 10 MB atau Format Tidak Sesuai:**<br>&nbsp;&nbsp;a1. Sistem menolak berkas sebelum upload.<br>&nbsp;&nbsp;a2. Sistem memunculkan pesan error penolakan.<br>**7a. Terdapat PIN yang Tidak Terdaftar:**<br>&nbsp;&nbsp;a1. Sistem menyimpan baris data tersebut ke tabel `unmapped_attendance_logs`.<br>&nbsp;&nbsp;a2. Sistem memunculkan badge notifikasi merah: *"[N] Baris PIN Memerlukan Pemetaan ke Pegawai."*<br>&nbsp;&nbsp;a3. Admin dapat mengklik badge untuk menautkan PIN tersebut ke nama pegawai yang sesuai.<br>**8a. Berkas Identik Diunggah Ulang:**<br>&nbsp;&nbsp;a1. Sistem mendeteksi hash berkas duplikat.<br>&nbsp;&nbsp;a2. Sistem menampilkan konfirmasi: *"Berkas ini sudah pernah diproses pada [Waktu]. Lewati data yang sudah ada?"* |

---

### UC-PAY-05: Koreksi Status Kehadiran & Input Jam Lembur Manual

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Koreksi Status Kehadiran & Input Jam Lembur Manual |
| **Deskripsi** | Admin Absensi mengubah klasifikasi ketidakhadiran pegawai (dari default Alpa menjadi Izin/Sakit/Dinas Luar), mengisi override custom point, dan memasukkan durasi jam lembur berdasarkan usulan mandor. |
| **Aktor yang Terlibat** | Admin Absensi (verifikasi), Mandor (usulan tim sendiri) |
| **Pre-condition** | Data presensi periode terkait telah diunggah dan draf gaji belum disetujui Direksi. |
| **Post-condition** | Status presensi terkoreksi, jam lembur tercatat, dan hari absen efektif/custom point disesuaikan. |
| **Basic Path (Alur Utama)**| 1. Admin Absensi membuka menu "Rekapitulasi Presensi".<br>2. Admin Absensi memfilter periode dan divisi.<br>3. Admin Absensi memilih baris pegawai yang berstatus "Alpa" dan memiliki surat izin/keterangan dokter.<br>4. Admin Absensi mengubah status menjadi "Izin" atau "Sakit" dan menginput nomor/keterangan surat; dapat mengisi **custom point** dengan catatan.<br>5. Pada kolom lembur, Admin Absensi menginput durasi jam lembur (misal: 2.5 jam) disertai catatan nomor order SPK.<br>6. Admin Absensi menekan tombol "Simpan Perubahan".<br>7. Sistem menghitung ulang hari absen efektif (Sakit 3→1) dan poin denda pegawai.<br>8. Seluruh riwayat pengubahan dicatat ke Audit Trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **6a. Draf Gaji Periode Tersebut Sudah Berstatus APPROVED:**<br>&nbsp;&nbsp;a1. Sistem mengunci formulir (*read-only*).<br>&nbsp;&nbsp;a2. Sistem menampilkan error: *"Data kehadiran terkunci karena penggajian periode ini sudah disetujui Direksi."* |

---

### UC-PAY-06: Kalkulasi Draf Penggajian Bulanan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kalkulasi Draf Penggajian Bulanan |
| **Deskripsi** | Admin menjalankan kalkulasi otomatis seluruh komponen gaji pegawai pada rentang periode kerja tertentu setelah memastikan validasi periode bebas tumpang tindih. |
| **Aktor yang Terlibat** | Admin |
| **Include** | `UC_VAL_PERIODE` (Validasi Periode Anti-Duplikasi) |
| **Pre-condition** | Presensi telah direkap dan data koreksi/lembur telah lengkap. |
| **Post-condition** | Draf penggajian tersimpan dengan status `DRAFT` atau `SUBMITTED_FOR_APPROVAL`. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Penggajian" $\rightarrow$ "Buat Draf Payroll".<br>2. Admin memilih rentang tanggal periode penggajian (misal: 01 Nov 2026 s/d 30 Nov 2026).<br>3. **[Include: UC_VAL_PERIODE]** Sistem memvalidasi rentang tanggal tidak tumpang tindih (*overlap*) dengan periode berstatus `SUBMITTED_FOR_APPROVAL`, `APPROVED`, atau `PAID` (exclusion constraint pada `binding_period`).<br>4. Admin menekan tombol "Kalkulasi Otomatis".<br>5. Sistem mengambil tarif jenjang/grade dari `salary_level_histories`, tarif tunjangan dari `division_allowance_rates`, dan tarif borongan bila skema `CAMPURAN`.<br>6. Sistem mengkalkulasi tunjangan hadir (Rp10.000/hari), lembur (Rp10.000/jam), tunjangan jabatan pro-rata, potongan absen `(gaji/26)+Rp10.000` (Sakit 3→1), denda poin telat, dan kasbon (`CICIL`/`LUNAS`).<br>7. Sistem menampilkan ringkasan draf gaji dalam tabel verifikasi.<br>8. Admin meninjau data dan menekan tombol "Kirim ke Direksi untuk Approval".<br>9. Status draf berubah menjadi `SUBMITTED_FOR_APPROVAL` dan notifikasi in-app terkirim ke Direksi. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **3a. Rentang Periode Tumpang Tindih:**<br>&nbsp;&nbsp;a1. Sistem memblokir proses.<br>&nbsp;&nbsp;a2. Sistem menampilkan pesan error: *"Periode [Tgl Mulai] s/d [Tgl Selesai] tumpang tindih dengan periode yang telah disetujui sebelumnya."*<br>**7a. Nilai Gaji Bersih Pegawai Bernilai $\le 0$:**<br>&nbsp;&nbsp;a1. Sistem memberi highlight baris merah dan badge peringatan pada pegawai terkait.<br>&nbsp;&nbsp;a2. Sistem membatasi nilai Take Home Pay minimal Rp 0.<br>&nbsp;&nbsp;a3. Admin mengevaluasi pemotongan kasbon sebelum mengirim draf ke Direksi. |

---

### UC-PAY-07: Otorisasi / Approval Gaji Bulanan oleh Direksi

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Otorisasi / Approval Gaji Bulanan oleh Direksi |
| **Deskripsi** | Direksi menelaah draf rekapitulasi gaji bulanan dan memberikan otorisasi persetujuan akhir (*Approve*) atau menolak draf (*Reject*) dengan catatan instruksi revisi. |
| **Aktor yang Terlibat** | Direksi |
| **Pre-condition** | Draf penggajian telah diajukan oleh Admin dengan status `SUBMITTED_FOR_APPROVAL`. |
| **Post-condition** | Status draf berubah menjadi `APPROVED` (terkunci permanen) atau kembali menjadi `DRAFT` (jika ditolak). |
| **Basic Path (Alur Utama)**| 1. Direksi membuka menu "Persetujuan Gaji".<br>2. Sistem menyajikan draf gaji yang berstatus `SUBMITTED_FOR_APPROVAL` memuat total anggaran, jumlah pegawai, dan rincian per divisi.<br>3. Direksi memeriksa rincian pegawai, jam lembur, tunjangan jabatan, potongan absen, dan denda poin.<br>4. Direksi menekan tombol "Setujui & Kunci Gaji".<br>5. Sistem menyertakan *Idempotency Key* untuk mencegah klik ganda.<br>6. Sistem memperbarui status draf menjadi `APPROVED`.<br>7. Sistem mengunci seluruh data terkait presensi dan komponen gaji periode tersebut (*immutable*).<br>8. Sistem mengaktifkan tombol cetak slip gaji dan mencatat event `payroll_reviewed` ke audit trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Direksi Menolak Draf (Reject):**<br>&nbsp;&nbsp;a1. Direksi menekan tombol "Tolak Draf".<br>&nbsp;&nbsp;a2. Sistem memunculkan jendela dialog yang mewajibkan input alasan penolakan.<br>&nbsp;&nbsp;a3. Direksi mengisi catatan revisi (misal: "Periksa kembali lembur divisi pemotong") dan menekan "Kirim Penolakan".<br>&nbsp;&nbsp;a4. Status draf berubah kembali menjadi `DRAFT`.<br>&nbsp;&nbsp;a5. Notifikasi in-app terkirim ke Admin untuk segera dikoreksi. |

---

### UC-PAY-08: Cetak & Download Slip Gaji Karyawan (PDF)

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Cetak & Download Slip Gaji Karyawan (PDF) |
| **Deskripsi** | Admin atau Direksi mencetak slip gaji individual pegawai atau mencetak seluruh slip gaji secara massal dalam format PDF siap cetak berstandar resmi. |
| **Aktor yang Terlibat** | Admin, Direksi |
| **Pre-condition** | Periode penggajian terkait telah berstatus `APPROVED`. |
| **Post-condition** | Berkas dokumen PDF slip gaji berhasil di-generate dan terunduh ke perangkat pengguna. |
| **Basic Path (Alur Utama)**| 1. Pengguna membuka menu "Laporan Penggajian" pada periode yang sudah `APPROVED`.<br>2. Pengguna memilih opsi: "Cetak Slip Gaji Pegawai" (individual) atau "Cetak Semua Slip Gaji" (bulk).<br>3. Sistem memanggil PDF Rendering Engine.<br>4. Sistem menyusun dokumen PDF berstandar kop surat konveksi memuat: Nama, NIP, Role, Periode, Rincian Pendapatan (Pokok, Tunjangan Hadir, Tunjangan Jabatan, Lembur), Rincian Potongan (Denda Keterlambatan, Potongan Absen, Kasbon), dan Take Home Pay.<br>5. Dokumen PDF terunduh otomatis ke browser pengguna.<br>6. Sistem mencatat event `pdf_document_exported`. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **2a. Periode Belum Disetujui (Status DRAFT / SUBMITTED):**<br>&nbsp;&nbsp;a1. Tombol cetak berstatus *disabled*.<br>&nbsp;&nbsp;a2. Sistem menampilkan tooltip: *"Slip gaji hanya dapat dicetak setelah draf disetujui Direksi."* |

---

### UC-PAY-09: Kelola Upah Borongan (Piece-Rate) & Modul Kasbon

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Upah Borongan (Piece-Rate) & Modul Kasbon |
| **Deskripsi** | Admin mengelola master tarif borongan per operasi × model × ukuran, skema bayar pegawai, serta kasbon berplafon dengan metode **cicil**, **lunas**, atau **manual (di luar payroll)**. Koreksi dan pembayaran kasbon dicatat sebagai mutasi append-only, bukan menimpa data lama. |
| **Aktor yang Terlibat** | Admin (CRUD), Mandor (Read tarif tim), Direksi (Read) |
| **Pre-condition** | Master barang (SKU/model) dan master pegawai tersedia. |
| **Post-condition** | Upah borongan pada `payroll_items` terhitung dari `spk_outputs`; saldo kasbon mutakhir. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Tarif Borongan" dan menambah tarif: operasi (`POTONG`/`JAHIT`/`FINISHING`/`QC`), SKU/model, ukuran, `rate_per_pcs`, dan potongan reject.<br>2. Admin menyimpan dengan `effective_date` (riwayat tarif tidak ditimpa).<br>3. Saat kalkulasi payroll, sistem mengambil tarif dengan `effective_date` terbaru $\le$ akhir periode.<br>4. Sistem menghitung $\text{Upah} = \sum(\text{qty\_good} \times \text{tarif}) - \sum(\text{qty\_reject} \times \text{tarif\_reject})$ dari `spk_outputs`.<br>5. Admin mengelola kasbon: plafon, pokok pinjaman, **metode `CICIL`/`LUNAS`/`MANUAL`**, cicilan, dan `outstanding_balance`.<br>6. `CICIL` memotong cicilan; `LUNAS` memotong seluruh saldo pada payroll berikutnya; `MANUAL` tidak pernah dipotong payroll. Potongan dibatasi `deduction_ceiling_percent`; sisa menjadi `carry_forward_debt`.<br>7. Koreksi pokok (tambah/kurang), ubah cicilan, pembatalan, dan pembayaran di luar payroll (tunai/transfer, sebagian atau penuh) dicatat sebagai baris mutasi baru di `cash_advance_mutations`; `outstanding_balance` diperbarui dalam transaksi yang sama. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Tarif Tidak Ditemukan:**<br>&nbsp;&nbsp;a1. Sistem menolak kalkulasi baris pegawai tersebut.<br>&nbsp;&nbsp;a2. Pesan: *"Tarif borongan untuk [operasi/model/ukuran] pada periode ini belum ditetapkan."*<br>**5a. Plafon Kasbon Terlampaui:**<br>&nbsp;&nbsp;a1. Pengajuan kasbon ditolak; wajib persetujuan Direksi.<br>**5b. Pembayaran Melebihi Sisa / Koreksi Membuat Sisa Negatif:**<br>&nbsp;&nbsp;a1. Sistem menolak dan menampilkan pesan validasi.<br>**5c. Payroll Pegawai Sedang Menunggu Approval:**<br>&nbsp;&nbsp;a1. Mutasi/koreksi kasbon ditolak agar angka draf payroll tidak basi. |

---

### UC-PAY-10: Kelola Jenjang, Grade & Tunjangan Jabatan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Jenjang, Grade & Tunjangan Jabatan |
| **Deskripsi** | Admin mengelola master jenjang (Training/Ujicoba), grade (D–A), nominal bertanggal efektif, serta tarif tunjangan jabatan per divisi × level. |
| **Aktor yang Terlibat** | Admin (CRUD), Mandor/Direksi (Read) |
| **Pre-condition** | Admin login dan master divisi tersedia. |
| **Post-condition** | Master jenjang/grade & tunjangan tersimpan dengan riwayat; kalkulasi payroll berikutnya memakai tarif terbaru. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Jenjang & Grade".<br>2. Admin menambah/mengubah level: `TRAINING` Rp450.000, `UJICOBA` Rp750.000, `GRADE_D` Rp1.250.000, `GRADE_C` Rp1.350.000, `GRADE_B` Rp1.450.000, `GRADE_A` Rp1.550.000.<br>3. Admin mengisi `effective_date`; sistem menyimpan baris baru di `salary_level_histories` (riwayat lama utuh).<br>4. Admin mengatur tunjangan divisi × level: `PJ_SPV` Rp100.000, `STAFF` Rp50.000.<br>5. Sistem menyimpan ke `division_allowance_rates` dengan tanggal efektif.<br>6. Sistem mencatat audit trail dan menampilkan daftar tarif aktif. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **3a. Tanggal Efektif Duplikat:**<br>&nbsp;&nbsp;a1. Sistem menolak penyimpanan karena UNIQUE(`salary_level_id`,`effective_date`).<br>&nbsp;&nbsp;a2. Admin memilih tanggal lain atau mengedit baris yang ada.<br>**4a. Nominal Negatif:**<br>&nbsp;&nbsp;a1. Sistem menolak dan menampilkan *"Nominal tidak boleh negatif."* |

---

## 3. Modul Manajemen Inventori & Pengadaan Gudang

### UC-INV-01: Kelola Master Barang & Konversi Multi-Satuan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Master Barang & Konversi Multi-Satuan |
| **Deskripsi** | Admin/Admin Gudang mendaftarkan katalog bahan baku dan barang jadi, menetapkan SKU unik, variasi warna/ukuran, gudang default, batas minimum stok per gudang, serta konversi satuan (Roll/Pack/Pcs; Meter tetap dasar kain). |
| **Aktor yang Terlibat** | Admin, Admin Gudang (Staf Gudang/Mandor hanya Read) |
| **Pre-condition** | Admin/Admin Gudang login ke sistem. |
| **Post-condition** | Master barang tersimpan; saldo per gudang dibuat di `inventory_stocks` dengan kuantitas dasar. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Master Barang".<br>2. Admin menekan tombol "Tambah Barang Baru".<br>3. Admin mengisi: SKU, Nama Barang, Kategori, Warna, Ukuran, **Gudang Default**, Harga Satuan, dan Data Supplier.<br>4. Admin mengatur satuan: Satuan Dasar (Meter untuk kain, Pcs untuk barang jadi/aksesoris) dan Satuan Pembelian (Roll/Pack/Lusin).<br>5. Admin menginput rasio konversi per item: `1 Roll = 100 Meter`, `1 Pack = 12 Pcs`.<br>6. Admin menetapkan ambang batas minimum stok (*reorder point*).<br>7. Admin menekan tombol "Simpan".<br>8. Sistem memvalidasi keunikan SKU dan membuat baris `inventory_stocks` awal per gudang. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **7a. SKU Sudah Terdaftar:**<br>&nbsp;&nbsp;a1. Sistem menampilkan error: *"Kode SKU [kode] sudah digunakan oleh item lain."*<br>&nbsp;&nbsp;a2. Admin memperbarui kode SKU.<br>**7b. Penghapusan Barang:**<br>&nbsp;&nbsp;b1. Admin memilih aksi hapus.<br>&nbsp;&nbsp;b2. Sistem menerapkan Soft Delete (`is_active = false`), riwayat mutasi stok lama tetap terjaga. |

---

### UC-INV-02: Kelola Master Vendor & Pelanggan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola Master Vendor & Pelanggan |
| **Deskripsi** | Admin mengelola data mitra usaha: Vendor penyuplai bahan kain dan Pelanggan/Klien pemesan pakaian jadi. |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Admin login ke sistem. |
| **Post-condition** | Profil vendor dan pelanggan tersimpan untuk dijadikan rujukan PO dan Surat Jalan. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Master Mitra Bisnis" (tab Vendor atau Pelanggan).<br>2. Admin menekan tombol "Tambah Mitra".<br>3. Admin mengisi form: Nama Usaha/Perorangan, No. Telepon, PIC, Alamat Pengiriman, dan Term of Payment.<br>4. Admin menekan tombol "Simpan".<br>5. Sistem memvalidasi kelengkapan data wajib dan menyimpan record baru.<br>6. Data langsung tersedia pada dropdown formulir PO dan Surat Jalan. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Soft Delete Mitra:**<br>&nbsp;&nbsp;a1. Mitra yang tidak lagi bekerja sama dinonaktifkan (`is_active = false`).<br>&nbsp;&nbsp;a2. Nama mitra tidak lagi muncul pada transaksi baru, namun dokumen lama tetap utuh. |

---

### UC-INV-03: Buat Purchase Order (PO) Bahan Baku

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Buat Purchase Order (PO) Bahan Baku |
| **Deskripsi** | Admin menerbitkan dokumen pesanan pengadaan bahan baku kain ke vendor resmi, menetapkan kuantitas dalam satuan Roll/Meter dan harga kesepakatan. |
| **Aktor yang Terlibat** | Admin |
| **Pre-condition** | Master vendor dan master barang bahan baku telah tersedia di sistem. |
| **Post-condition** | Dokumen PO tersimpan dengan status `ORDERED` dan siap dicetak/dikirimkan ke vendor. |
| **Basic Path (Alur Utama)**| 1. Admin membuka menu "Pengadaan (PO)" $\rightarrow$ "Buat PO Baru".<br>2. Sistem men-generate Nomor PO otomatis (pola: `PO/BULAN/TAHUN/URUT`).<br>3. Admin memilih Vendor dari dropdown.<br>4. Admin menambahkan daftar item kain: SKU, Kuantitas Order, Satuan Beli (Roll/Meter), dan Harga Satuan.<br>5. Sistem menghitung subtotal dan total biaya pengadaan otomatis.<br>6. Admin menetapkan estimasi tanggal barang tiba.<br>7. Admin menekan tombol "Simpan & Terbitkan PO".<br>8. Dokumen PO tersimpan berstatus `ORDERED` dan tombol cetak PDF aktif. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **7a. Daftar Item Kosong:**<br>&nbsp;&nbsp;a1. Sistem memblokir penyimpanan: *"PO wajib memiliki minimal 1 item barang."*<br>**8a. Cetak PDF PO:**<br>&nbsp;&nbsp;a1. Admin mengklik "Cetak Dokumen PO (PDF)".<br>&nbsp;&nbsp;a2. Sistem menyusun dokumen resmi bertanda tangan Admin & Direktur. |

---

### UC-INV-04: Penerimaan Barang Fisik dari Vendor (Goods Receipt)

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Penerimaan Barang Fisik dari Vendor (Goods Receipt) |
| **Deskripsi** | Staf Gudang/Admin Gudang mencocokkan kiriman fisik vendor dengan PO, **memilih gudang tujuan**, menginput kuantitas riil, dan sistem menambah saldo gudang tersebut. |
| **Aktor yang Terlibat** | Staf Gudang, Admin Gudang |
| **Pre-condition** | Dokumen PO terkait berstatus `ORDERED` atau `PARTIALLY_RECEIVED`. |
| **Post-condition** | Kuantitas stok bahan baku bertambah pada database dalam satuan dasar (Meter), dan status PO diperbarui. |
| **Basic Path (Alur Utama)**| 1. Staf Gudang membuka menu "Penerimaan Barang".<br>2. Staf Gudang mencari dokumen berdasarkan Nomor PO.<br>3. Sistem menampilkan rincian barang yang dipesan pada PO tersebut beserta sisa kuantitas yang belum diterima.<br>4. Staf Gudang **memilih gudang tujuan**, menghitung fisik barang, dan menginput kuantitas riil yang diterima (*Received Qty*) dalam satuan Roll/Pack/Meter.<br>5. Staf Gudang menekan tombol "Simpan Penerimaan".<br>6. Sistem mengonversi kuantitas ke Satuan Dasar (misal: $5\text{ Roll} \times 100 = 500\text{ Meter}$).<br>7. Sistem menambah saldo `inventory_stocks` gudang tujuan pada tabel database.<br>8. Jika seluruh kuantitas PO telah terpenuhi, status PO berubah menjadi `COMPLETED`.<br>9. Sistem mencatat riwayat transaksi ke ledger inventori dan audit trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **8a. Penerimaan Parsial (Sebagian):**<br>&nbsp;&nbsp;a1. Kuantitas fisik yang diterima lebih sedikit dari sisa pesanan PO.<br>&nbsp;&nbsp;a2. Sistem mencatat penerimaan parsial dan mengubah status PO menjadi `PARTIALLY_RECEIVED`.<br>&nbsp;&nbsp;a3. PO tetap terbuka untuk penerimaan susulan berikutnya.<br>**4a. Kuantitas Fisik Melebihi PO:**<br>&nbsp;&nbsp;a1. Sistem menampilkan peringatan: *"Kuantitas melebihi pesanan PO. Hubungi Admin untuk revisi PO atau input sesuai PO."* |

---

### UC-INV-05: Mutasi Keluar Bahan Baku untuk Penjahit (SPK)

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Mutasi Keluar Bahan Baku untuk Penjahit (SPK) |
| **Deskripsi** | Staf Gudang mendistribusikan kain dari gudang ke tim pemotong/penjahit berdasarkan Surat Perintah Kerja (SPK) potong/jahit dengan proteksi stok negatif. |
| **Aktor yang Terlibat** | Staf Gudang |
| **Include** | `UC_VAL_STOK` (Validasi Stok Negatif) |
| **Pre-condition** | Bahan baku kain tersedia di gudang. |
| **Post-condition** | Saldo stok kain berkurang dan Bukti Pengeluaran Bahan (SPK) siap dicetak. |
| **Basic Path (Alur Utama)**| 1. Staf Gudang membuka menu "Mutasi Keluar Bahan".<br>2. Staf Gudang menginput nomor referensi SPK Jahit (misal: `SPK/XI/2026/088`).<br>3. Staf Gudang memilih **gudang asal**, nama kain, kuantitas meter yang dikeluarkan, dan nama penjahit penerima.<br>4. Staf Gudang menekan tombol "Simpan Mutasi Keluar".<br>5. **[Include: UC_VAL_STOK]** Sistem mengeksekusi *pessimistic locking* pada `inventory_stocks` gudang asal dan memastikan saldo $\ge$ permintaan.<br>6. Sistem memotong saldo gudang asal pada database seketika.<br>7. Sistem mencatat baris mutasi keluar ke tabel ledger inventori.<br>8. Tombol "Cetak SPK Pengeluaran Bahan (PDF)" aktif. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **5a. Stok Kain Tidak Mencukupi (Validasi Gagal):**<br>&nbsp;&nbsp;a1. Sistem membatalkan transaksi (*rollback*).<br>&nbsp;&nbsp;a2. Sistem memunculkan modal error: *"Stok tidak mencukupi. Stok saat ini: [A] Meter, Permintaan: [B] Meter."*<br>&nbsp;&nbsp;a3. Saldo stok pada database tidak berkurang. |

---

### UC-INV-06: Mutasi Masuk Pakaian Jadi (Kemeja)

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Mutasi Masuk Pakaian Jadi (Kemeja) |
| **Deskripsi** | Staf Gudang menerima kemeja yang telah selesai dijahit dan difinishing dari bagian produksi, mencatat kuantitas fisik per ukuran/warna, dan menambah stok barang jadi. |
| **Aktor yang Terlibat** | Staf Gudang |
| **Pre-condition** | Master barang jadi (kemeja) terdaftar di sistem. |
| **Post-condition** | Saldo stok barang jadi kemeja bertambah pada database. |
| **Basic Path (Alur Utama)**| 1. Staf Gudang membuka menu "Penerimaan Barang Jadi (Produksi)".<br>2. Staf Gudang **memilih SPK terdaftar** (bukan mengetik nomor bebas) berstatus `RELEASED`/`IN_PROGRESS`.<br>3. Staf Gudang memilih SKU kemeja, varian warna, dan rincian ukuran (S, M, L, XL) beserta **qty good dan qty reject** per ukuran dalam Pcs/Lusin.<br>4. Staf Gudang menekan tombol "Simpan Penerimaan Barang Jadi".<br>5. Sistem mengonversi satuan ke Satuan Dasar (Pcs).<br>6. Sistem menambah saldo `inventory_stocks` **gudang barang jadi** secara real-time dan mencatat baris `spk_outputs` (good vs reject).<br>7. Sistem mencatat transaksi ke ledger inventori dan audit trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **2a. SPK Tidak Ditemukan / Status Tidak Valid:**<br>&nbsp;&nbsp;a1. Sistem menolak penyimpanan: *"SPK tidak terdaftar atau belum berstatus RELEASED/IN_PROGRESS. Terbitkan SPK terlebih dahulu."*<br>&nbsp;&nbsp;a2. Staf Gudang memilih SPK yang valid atau menghubungi Admin. |

---

### UC-INV-07: Pengiriman Barang Jadi ke Pelanggan & Surat Jalan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Pengiriman Barang Jadi ke Pelanggan & Surat Jalan |
| **Deskripsi** | Staf Gudang atau Admin mencatat pengiriman pakaian jadi yang dipesan pelanggan, memotong stok kemeja jadi, dan menerbitkan dokumen resmi Surat Jalan. |
| **Aktor yang Terlibat** | Staf Gudang, Admin Gudang, Admin |
| **Include** | `UC_VAL_STOK` (Validasi Stok Negatif) |
| **Pre-condition** | Stok kemeja jadi tersedia di gudang dan pelanggan terdaftar di sistem. |
| **Post-condition** | Saldo stok kemeja jadi berkurang dan dokumen Surat Jalan PDF terbit. |
| **Basic Path (Alur Utama)**| 1. Pengguna membuka menu "Pengiriman Barang".<br>2. Sistem men-generate Nomor Surat Jalan otomatis (pola: `SJ/BULAN/TAHUN/URUT`).<br>3. Pengguna memilih Pelanggan dari Master Pelanggan.<br>4. Pengguna menambahkan daftar kemeja yang dikirim: SKU, Ukuran, Warna, dan Kuantitas (Pcs/Lusin).<br>5. Pengguna menginput data ekspedisi/sopir dan nomor polisi kendaraan.<br>6. Pengguna menekan tombol "Simpan & Cetak Surat Jalan".<br>7. **[Include: UC_VAL_STOK]** Sistem memvalidasi ketersediaan stok kemeja jadi.<br>8. Sistem memotong stok `inventory_stocks` **gudang barang jadi** pada database.<br>9. Sistem mencatat transaksi pengiriman dengan status `PREPARED`.<br>10. Sistem langsung men-generate dokumen resmi **Surat Jalan (PDF)** siap cetak. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **7a. Stok Kemeja Tidak Mencukupi:**<br>&nbsp;&nbsp;a1. Sistem menolak transaksi.<br>&nbsp;&nbsp;a2. Sistem menampilkan error: *"Stok kemeja [Nama Varian] tidak mencukupi untuk dikirim."*<br>**9a. Pembaruan Status Kirim:**<br>&nbsp;&nbsp;a1. Saat barang berangkat, status diubah menjadi `IN_TRANSIT`.<br>&nbsp;&nbsp;a2. Saat barang tiba di pemesan, status diperbarui menjadi `DELIVERED`. |

---

### UC-INV-08: Input Hasil Cek Fisik Stock Opname

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Input Hasil Cek Fisik Stock Opname |
| **Deskripsi** | Staf Gudang/Admin Gudang menginput hasil pencacahan fisik inventori **per gudang** beserta alasan selisih untuk diajukan ke Direksi tanpa mengubah saldo secara langsung. |
| **Aktor yang Terlibat** | Staf Gudang, Admin Gudang |
| **Pre-condition** | Staf Gudang telah menyelesaikan penghitungan fisik di gudang. |
| **Post-condition** | Dokumen sesi opname per gudang terbentuk dengan status `WAITING_APPROVAL` (saldo belum berubah). |
| **Basic Path (Alur Utama)**| 1. Staf Gudang membuka menu "Stock Opname" $\rightarrow$ "Buat Sesi Opname" dan **memilih gudang**.<br>2. Sistem menyajikan daftar barang **tanpa menampilkan stok sistem (blind count)** dan mengambil snapshot `inventory_stocks.qty` gudang tersebut (`system_stock_qty`, `snapshot_at`).<br>3. Staf Gudang menginput angka hasil fisik aktual pada kolom `Stok Fisik Real`.<br>4. Sistem menghitung selisih terhadap snapshot: $\text{Selisih} = \text{Stok Fisik} - \text{Stok Sistem (snapshot)}$ — nilai sistem tidak ditampilkan ke Staf Gudang.<br>5. Staf Gudang wajib memilih alasan selisih pada baris yang berbeda (Kain Susut / Cacat / Rusak / Hilang / Koreksi Hitung).<br>6. Staf Gudang menekan tombol "Ajukan Sesi Opname ke Direksi".<br>7. Dokumen tersimpan dengan status `WAITING_APPROVAL`.<br>8. Sistem mengirimkan notifikasi in-app ke Direksi. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **5a. Selisih Tanpa Alasan:**<br>&nbsp;&nbsp;a1. Sistem memblokir pengajuan jika ada item berselisih yang belum diisi alasannya.<br>&nbsp;&nbsp;a2. Sistem memunculkan pesan: *"Baris dengan selisih stok wajib mencantumkan alasan."* |

---

### UC-INV-09: Otorisasi / Approval Stock Opname oleh Direksi

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Otorisasi / Approval Stock Opname oleh Direksi |
| **Deskripsi** | Direksi menelaah laporan selisih hasil opname fisik beserta nilai kerugian finansialnya, dan memberikan persetujuan yang secara otomatis menyesuaikan saldo stok buku sistem. |
| **Aktor yang Terlibat** | Direksi |
| **Include** | `UC_AUTO_ADJUST` (Penyesuaian Saldo Stok Otomatis) |
| **Pre-condition** | Terdapat dokumen stock opname yang berstatus `WAITING_APPROVAL`. |
| **Post-condition** | Dokumen opname berstatus `APPROVED` dan saldo stok sistem tersinkronisasi melalui **delta** selisih terhadap snapshot, bukan penimpaan angka fisik. |
| **Basic Path (Alur Utama)**| 1. Direksi membuka menu "Persetujuan Stock Opname".<br>2. Sistem menyajikan daftar dokumen opname yang menunggu approval.<br>3. Direksi membuka rincian: Sistem menampilkan daftar item berselisih, kuantitas selisih, alasan staf gudang, dan estimasi total valuasi kerugian material (IDR).<br>4. Direksi menekan tombol "Setujui Penyesuaian Stok".<br>5. **[Include: UC_AUTO_ADJUST]** Sistem membentuk jurnal penyesuaian dan menerapkan **delta** pada gudang sesi: `inventory_stocks.qty = qty + (physical_stock_qty − system_stock_qty)` — bukan menimpa dengan angka fisik.<br>6. Status dokumen berubah menjadi `APPROVED` (terkunci permanen).<br>7. Sistem mencatat event `stock_opname_approved` ke audit trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Direksi Menolak Pengajuan (Reject):**<br>&nbsp;&nbsp;a1. Direksi menekan tombol "Tolak & Minta Hitung Ulang".<br>&nbsp;&nbsp;a2. Direksi memasukkan catatan instruksi.<br>&nbsp;&nbsp;a3. Status dokumen berubah menjadi `REJECTED`.<br>&nbsp;&nbsp;a4. Staf Gudang wajib melakukan penghitungan fisik ulang. |

---

### UC-INV-10: Pembatalan Transaksi (Void <= 24 Jam dengan Jurnal Balik)

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Pembatalan Transaksi (Void <= 24 Jam dengan Jurnal Balik) |
| **Deskripsi** | Admin membatalkan transaksi mutasi inventori yang salah catat dalam kurun waktu $\le 24$ jam dengan sistem membentuk jurnal balik pembalik otomatis tanpa menghapus data historis. |
| **Aktor yang Terlibat** | Admin |
| **Include** | `UC_JURNAL_BALIK` (Pencatatan Jurnal Balik / Reverse Entry) |
| **Pre-condition** | Transaksi yang akan dibatalkan berusia $\le 24$ jam sejak dibuat. |
| **Post-condition** | Transaksi asli ditandai `VOIDED`, saldo stok kembali ke posisi semula via jurnal balik, dan notifikasi terkirim ke Direksi. |
| **Basic Path (Alur Utama)**| 1. Admin membuka riwayat transaksi inventori (Penerimaan, Mutasi Keluar, atau Pengiriman).<br>2. Admin memilih transaksi yang salah dan menekan tombol "Void Transaksi".<br>3. Sistem memeriksa usia transaksi: waktu saat ini $-$ waktu transaksi $\le 24$ jam.<br>4. Sistem menampilkan modal konfirmasi pembatalan.<br>5. Admin wajib menginput alasan pembatalan secara detail.<br>6. Admin menekan tombol "Konfirmasi Void".<br>7. **[Include: UC_JURNAL_BALIK]** Sistem membuat baris mutasi pembalik bertipe `VOID_REVERSAL` yang mengembalikan kuantitas stok ke saldo semula.<br>8. Status transaksi asli diperbarui menjadi `VOIDED`.<br>9. Sistem mencatat event `transaction_voided` ke audit trail dan memunculkan badge pemberitahuan pada dashboard Direksi. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **3a. Usia Transaksi Melebihi 24 Jam:**<br>&nbsp;&nbsp;a1. Tombol Void dinonaktifkan.<br>&nbsp;&nbsp;a2. Sistem menampilkan pesan: *"Transaksi yang berusia lebih dari 24 jam tidak dapat di-void. Gunakan prosedur Stock Opname resmi untuk koreksi stok."* |

---

### UC-INV-11: Kelola SPK Produksi & Rekonsiliasi Kain

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Kelola SPK Produksi & Rekonsiliasi Kain |
| **Deskripsi** | Admin menerbitkan SPK yang mengikat kain keluar, hasil jahit, dan sisa kain dalam satu dokumen sehingga kebocoran material terdeteksi per order, bukan di akhir tahun. |
| **Aktor yang Terlibat** | Admin (CRUD SPK), Staf Gudang (mutasi kain), Mandor (hasil jahit & retur), Direksi (Read + bendera varians) |
| **Pre-condition** | Master barang (SKU/model) dan master pegawai tersedia. |
| **Post-condition** | Dokumen SPK berstatus sesuai siklus; `reconciliation_variance` terisi dan terlihat di dasbor Direksi. |
| **Basic Path (Alur Utama)**| 1. Admin menerbitkan SPK: nomor atomik, model, target pcs per ukuran (`spk_items`), penjahit/mandor, tanggal terbit, dan tenggat; status `DRAFT` $\rightarrow$ `RELEASED`.<br>2. Staf Gudang mencatat mutasi keluar bahan terikat SPK (`spk_materials`) dengan *pessimistic locking*.<br>3. Mandor mencatat hasil jahit good/reject (`spk_outputs`) dan retur sisa kain (`spk_returns`).<br>4. Sistem menghitung $\text{Varians} = \sum\text{Kain Keluar} - \sum\text{Sisa Kembali} - [(\text{Good} + \text{Reject}) \times \text{Konsumsi Standar}]$; varians $\neq 0$ menandai SPK merah di dasbor Direksi.<br>5. SPK hanya dapat `CLOSED` bila seluruh output dan retur telah tercatat.<br>6. Retur sisa kain menambah stok kembali via baris `PRODUCTION_RETURN` pada `inventory_ledger`. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **2a. Stok Tidak Cukup:**<br>&nbsp;&nbsp;a1. Transaksi ditolak (*hard block*).<br>&nbsp;&nbsp;a2. Tersedia jalur darurat "Penerimaan Segera" atau override Admin yang tercatat + notifikasi Direksi.<br>**5a. Penutupan SPK Ditolak:**<br>&nbsp;&nbsp;a1. Sistem menolak `CLOSED` dan menampilkan daftar material keluar yang belum memiliki hasil/retur. |

---

### UC-INV-12: Transfer Stok Antar Gudang

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Transfer Stok Antar Gudang |
| **Deskripsi** | Admin Gudang memindahkan stok antar gudang dengan jurnal keluar-masuk atomik dan idempoten. |
| **Aktor yang Terlibat** | Admin Gudang (Create/Read), Admin (Create/Read), Staf Gudang/Direksi (Read) |
| **Pre-condition** | Master gudang, barang, dan saldo asal tersedia. |
| **Post-condition** | Saldo gudang asal & tujuan mutakhir; baris `TRANSFER_OUT`/`TRANSFER_IN` tercatat. |
| **Basic Path (Alur Utama)**| 1. Admin Gudang membuka menu "Transfer Stok".<br>2. Memilih gudang asal dan tujuan (wajib berbeda).<br>3. Menambahkan item, lot (opsional), dan kuantitas dalam satuan dasar.<br>4. Menekan "Simpan Transfer".<br>5. Sistem mengunci `inventory_stocks` kedua gudang berurutan menaik.<br>6. Sistem memvalidasi saldo asal, menulis `TRANSFER_OUT` dan `TRANSFER_IN`, serta menyimpan nomor `TRF/YYYYMM/URUT` + idempotency key.<br>7. Sistem mencatat audit trail dan menampilkan saldo terbaru. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **2a. Gudang Sama:**<br>&nbsp;&nbsp;a1. Sistem menolak via `chk_transfer_diff_warehouse`.<br>**6a. Saldo Asal Tidak Cukup:**<br>&nbsp;&nbsp;a1. Transaksi di-rollback dan ditolak.<br>**6b. Klik Ganda:**<br>&nbsp;&nbsp;b1. Idempotency key yang sama mengembalikan respons lama tanpa transfer kedua. |

---

## 4. Modul Dashboard & Pelaporan Eksekutif

### UC-DASH-01: Pantau Dasbor Valuasi Stok & Low-Stock Alert

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Pantau Dasbor Valuasi Stok & Low-Stock Alert |
| **Deskripsi** | Direksi dan Admin memantau nilai finansial persediaan **per gudang dan total** serta daftar material yang melewati *reorder point*. |
| **Aktor yang Terlibat** | Direksi, Admin |
| **Pre-condition** | Pengguna terautentikasi dan berada pada halaman dashboard utama. |
| **Post-condition** | Metrik valuasi stok dan peringatan barang kritis tersaji secara visual. |
| **Basic Path (Alur Utama)**| 1. Pengguna membuka halaman Dashboard.<br>2. Sistem memuat widget **Valuasi Gudang**: Menghitung $\sum (\text{Stok Tersedia} \times \text{avg\_cost})$ **per gudang dan total**, terpilah Bahan Baku Kain vs Pakaian Jadi Kemeja, serta menampilkan **nilai kain di tangan penjahit (WIP)** secara terpisah.<br>3. Sistem memuat widget **Low-Stock Alert**: Menampilkan daftar kain/aksesoris dengan saldo $\le$ Reorder Point **per gudang**.<br>4. Sistem memuat widget **Status Pengadaan**: Menampilkan jumlah PO berstatus `ORDERED` yang sedang menunggu kiriman vendor.<br>5. Pengguna dapat mengklik kartu peringatan stok rendah untuk langsung menuju ke halaman pembuatan PO bahan. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **2a. Data Master Masih Kosong:**<br>&nbsp;&nbsp;a1. Sistem menampilkan Empty State standar: Valuasi Rp 0 dan tombol "Tambah Master Barang". |

---

### UC-DASH-02: Pantau Dasbor Analitik Payroll & Keuangan

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Pantau Dasbor Analitik Payroll & Keuangan |
| **Deskripsi** | Direksi secara eksklusif memantau tren beban penggajian bulanan, perbandingan biaya lembur, dan total denda poin ketidakhadiran karyawan. |
| **Aktor yang Terlibat** | Direksi (Eksklusif) |
| **Pre-condition** | Pengguna terautentikasi sebagai Direksi. |
| **Post-condition** | Grafik analitik tren biaya tenaga kerja tersaji interaktif. |
| **Basic Path (Alur Utama)**| 1. Direksi membuka menu "Analitik Finansial & Payroll".<br>2. Sistem menyajikan kartu ringkasan: Total Payroll Bulan Berjalan, Persentase Kenaikan/Penurunan vs Bulan Sebelumnya, Total Jam Lembur, dan Total Denda Poin yang Terkumpul.<br>3. Sistem menyajikan grafik batang perbandingan biaya gaji per divisi (Jahit, Potong, Finishing, Gudang, Admin).<br>4. Direksi dapat mengubah filter rentang triwulan atau tahunan. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **1a. Diakses oleh Peran Selain Direksi:**<br>&nbsp;&nbsp;a1. Sistem memblokir akses dan mengembalikan error HTTP 403 Forbidden. |

---

### UC-DASH-03: Ekspor Laporan Operasional ke Excel

| Item Spesifikasi | Uraian Deskripsi |
| :--- | :--- |
| **Nama Use Case** | Ekspor Laporan Operasional ke Excel |
| **Deskripsi** | Admin atau Direksi mengekspor laporan mutasi inventori, rekapitulasi penggajian bulanan, atau daftar transaksi pengadaan ke berkas spreadsheet (.xlsx). |
| **Aktor yang Terlibat** | Admin, Direksi |
| **Pre-condition** | Pengguna berada pada halaman laporan terkait. |
| **Post-condition** | Berkas spreadsheet `.xlsx` berhasil di-generate dan terunduh ke komputer pengguna. |
| **Basic Path (Alur Utama)**| 1. Pengguna membuka halaman laporan (misal: "Laporan Mutasi Persediaan").<br>2. Pengguna mengatur filter periode tanggal dan kategori barang.<br>3. Pengguna menekan tombol "Ekspor ke Excel (.xlsx)".<br>4. Sistem mengumpulkan data sesuai filter aktif dan menyusun file spreadsheet berformat tabel rapi.<br>5. File `.xlsx` terunduh otomatis ke browser pengguna.<br>6. Sistem mencatat event ekspor ke audit trail. |
| **Alternative Path (Alur Alternatif & Pengecualian)** | **4a. Data Hasil Filter Kosong:**<br>&nbsp;&nbsp;a1. Sistem menampilkan pemberitahuan: *"Tidak ada data pada periode yang dipilih untuk diekspor."*<br>&nbsp;&nbsp;a2. Unduhan tidak dijalankan. |
