# Dokumentasi Use Case Diagram
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

Dokumen ini memetakan seluruh interaksi fungsional antara aktor pengguna dengan subsistem operasional konveksi mengacu pada spesifikasi **PRD v1.6**.

---

## 1. Identifikasi Aktor Sistem

| Aktor | Tipe | Deskripsi Peran |
| :--- | :--- | :--- |
| **Admin** | Human Actor (Primary) | Superuser operasional: master pegawai, jenjang/grade, tunjangan, payroll, kasbon, dan pengaturan sistem. |
| **Admin Gudang** | Human Actor (Primary) | Mengelola master barang/satuan/gudang, PO, penerimaan barang, transfer stok, dan draf opname. Tidak memiliki akses gaji. |
| **Admin Absensi** | Human Actor (Primary) | Mengunggah log presensi, mengoreksi kehadiran, dan memverifikasi lembur. Tidak menyusun payroll dan tidak melihat nominal gaji. |
| **Staf Gudang** | Human Actor (Primary) | Bertanggung jawab atas operasional lapangan: penerimaan barang fisik, pengeluaran bahan untuk penjahit (SPK), penerimaan kemeja jadi, pengiriman barang ke pelanggan, dan opname fisik. |
| **Mandor / Kepala Produksi** | Human Actor (Primary) | Menerima & menjalankan SPK, mencatat hasil jahit good/reject per ukuran, mencatat retur sisa kain, dan mengusulkan jam lembur tim untuk diverifikasi Admin. |
| **Direksi / Owner** | Human Actor (Primary) | Pemegang otoritas tertinggi: memantau dasbor eksekutif (valuasi aset & finansial), serta otorisasi tunggal untuk persetujuan gaji bulanan dan penyesuaian stok opname. |
| **Mesin Fingerprint** | External Actor (Secondary) | Sumber data log scan kehadiran yang diekspor dalam format file CSV/Excel. |
| **Vendor Bahan** | External Actor (Secondary) | Pihak penerima Purchase Order (PO) dan pemasok bahan baku kain/aksesoris. |
| **Pelanggan / Klien**| External Actor (Secondary) | Pihak pemesan kemeja jadi yang menerima pengiriman barang beserta Surat Jalan resmi. |

---

## 2. Diagram Use Case Lengkap

```mermaid
flowchart LR
    %% Definisi Aktor
    Admin["fa:fa-user-tie Admin"]
    AdminGudang["fa:fa-warehouse Admin Gudang"]
    AdminAbsensi["fa:fa-calendar-check Admin Absensi"]
    Gudang["fa:fa-boxes-stacked Staf Gudang"]
    Mandor["fa:fa-clipboard-check Mandor / Kepala Produksi"]
    Direksi["fa:fa-user-shield Direksi / Owner"]

    subgraph SYSTEM["Sistem Manajemen Operasional Konveksi"]
        %% Sub-Modul 1: Autentikasi & Akun
        subgraph MOD_AUTH["1. Autentikasi & Akun"]
            UC_LOGIN(["Login & Kelola Sesi"])
            UC_MAN_USER(["Kelola Akun & Reset Password"])
            UC_AUDIT(["Lihat Log Jejak Audit (Audit Trail)"])
        end

        %% Sub-Modul 2: Presensi & Penggajian Dinamis
        subgraph MOD_PAY["2. Presensi & Penggajian Dinamis"]
            UC_M_PEGAWAI(["Kelola Master Pegawai & Role"])
            UC_M_JADWAL(["Kelola Jadwal Kerja & Toleransi"])
            UC_M_POIN(["Kelola Aturan Poin & Komponen Gaji"])
            UC_KELOLA_LEVEL(["Kelola Jenjang/ Grade & Tunjangan Jabatan"])
            UC_KASBON(["Kelola Kasbon Cicil/ Lunas"])
            UC_UP_CSV(["Upload & Mapping Log CSV Presensi"])
            UC_KOREKSI(["Koreksi Kehadiran & Input Lembur"])
            UC_USUL_LEMBUR(["Usulkan Jam Lembur Tim"])
            UC_HITUNG_GAJI(["Kalkulasi Draf Penggajian"])
            UC_VAL_PERIODE(["Validasi Periode Anti-Duplikasi"]):::includeNode
            UC_APPROVE_GAJI(["Otorisasi / Approval Gaji Bulanan"])
            UC_CETAK_SLIP(["Cetak Slip Gaji Karyawan (PDF)"])
        end

        %% Sub-Modul 3: Inventori & Pengadaan Gudang
        subgraph MOD_INV["3. Inventori & Pengadaan Gudang"]
            UC_M_BARANG(["Kelola Master Barang & Konversi Satuan"])
            UC_M_MITRA(["Kelola Master Vendor & Pelanggan"])
            UC_BUAT_PO(["Buat Purchase Order (PO)"])
            UC_KELOLA_SPK(["Kelola SPK Produksi & Rekonsiliasi Kain"])
            UC_TRANSFER(["Transfer Stok Antar Gudang"])
            UC_HASIL_JAHIT(["Catat Hasil Jahit & Retur Sisa Kain"])
            UC_RECEIVE_GR(["Penerimaan Barang Fisik (Goods Receipt)"])
            UC_OUT_BAHAN(["Mutasi Keluar Bahan Baku (SPK)"])
            UC_IN_JADI(["Mutasi Masuk Pakaian Jadi"])
            UC_KIRIM_SJ(["Pengiriman Barang Jadi (Surat Jalan)"])
            UC_VAL_STOK(["Validasi Stok Negatif (Hard Block)"]):::includeNode
            UC_OPNAME_INPUT(["Input Hasil Cek Fisik Stock Opname"])
            UC_APPROVE_OPNAME(["Otorisasi / Approval Stock Opname"])
            UC_AUTO_ADJUST(["Penyesuaian Saldo Stok Otomatis"]):::includeNode
            UC_VOID(["Pembatalan Transaksi (Void <= 24 Jam)"])
            UC_JURNAL_BALIK(["Pencatatan Jurnal Balik (Reverse Entry)"]):::includeNode
        end

        %% Sub-Modul 4: Dashboard & Pelaporan
        subgraph MOD_DASH["4. Dashboard & Pelaporan Eksekutif"]
            UC_DASH_STOK(["Pantau Valuasi Stok & Low Stock Alert"])
            UC_DASH_FIN(["Pantau Analitik Payroll & Keuangan"])
            UC_EKSPOR(["Ekspor Laporan Operasional (Excel)"])
        end
    end

    %% Relasi Aktor Admin
    Admin --> UC_LOGIN
    Admin --> UC_MAN_USER
    Admin --> UC_AUDIT
    Admin --> UC_M_PEGAWAI
    Admin --> UC_M_JADWAL
    Admin --> UC_M_POIN
    Admin --> UC_KELOLA_LEVEL
    Admin --> UC_KASBON
    Admin --> UC_UP_CSV
    Admin --> UC_KOREKSI
    Admin --> UC_HITUNG_GAJI
    Admin --> UC_CETAK_SLIP
    Admin --> UC_M_BARANG
    Admin --> UC_M_MITRA
    Admin --> UC_BUAT_PO
    Admin --> UC_KELOLA_SPK
    Admin --> UC_KIRIM_SJ
    Admin --> UC_VOID
    Admin --> UC_DASH_STOK
    Admin --> UC_EKSPOR

    %% Relasi Aktor Admin Gudang
    AdminGudang --> UC_LOGIN
    AdminGudang --> UC_M_BARANG
    AdminGudang --> UC_M_MITRA
    AdminGudang --> UC_BUAT_PO
    AdminGudang --> UC_RECEIVE_GR
    AdminGudang --> UC_TRANSFER
    AdminGudang --> UC_OPNAME_INPUT
    AdminGudang --> UC_KIRIM_SJ

    %% Relasi Aktor Admin Absensi
    AdminAbsensi --> UC_LOGIN
    AdminAbsensi --> UC_UP_CSV
    AdminAbsensi --> UC_KOREKSI
    AdminAbsensi --> UC_USUL_LEMBUR

    %% Relasi Aktor Staf Gudang
    Gudang --> UC_LOGIN
    Gudang --> UC_RECEIVE_GR
    Gudang --> UC_OUT_BAHAN
    Gudang --> UC_IN_JADI
    Gudang --> UC_KIRIM_SJ
    Gudang --> UC_OPNAME_INPUT

    %% Relasi Aktor Mandor
    Mandor --> UC_LOGIN
    Mandor --> UC_HASIL_JAHIT
    Mandor --> UC_USUL_LEMBUR

    %% Relasi Aktor Direksi
    Direksi --> UC_LOGIN
    Direksi --> UC_APPROVE_GAJI
    Direksi --> UC_CETAK_SLIP
    Direksi --> UC_APPROVE_OPNAME
    Direksi --> UC_AUDIT
    Direksi --> UC_DASH_STOK
    Direksi --> UC_DASH_FIN
    Direksi --> UC_EKSPOR

    %% Relasi Include / Extend
    UC_HITUNG_GAJI -.->|&lt;&lt;include&gt;&gt;| UC_VAL_PERIODE
    UC_OUT_BAHAN -.->|&lt;&lt;include&gt;&gt;| UC_VAL_STOK
    UC_KIRIM_SJ -.->|&lt;&lt;include&gt;&gt;| UC_VAL_STOK
    UC_APPROVE_OPNAME -.->|&lt;&lt;include&gt;&gt;| UC_AUTO_ADJUST
    UC_VOID -.->|&lt;&lt;include&gt;&gt;| UC_JURNAL_BALIK

    classDef includeNode fill:#f1f5f9,stroke:#94a3b8,stroke-dasharray: 5 5,color:#475569;
```

---

## 3. Rincian Deskripsi Use Case Utama

### 3.1 Kelompok Presensi & Penggajian Dinamis
1. **Upload & Mapping Log CSV Presensi (`UC_UP_CSV`):**
   - *Aktor:* Admin
   - *Alur:* Admin mengunggah berkas CSV log presensi fingerprint, memetakan kolom PIN, waktu, dan status menggunakan template profil mesin, kemudian sistem melakukan deduplikasi scan dalam rentang 5 menit.
2. **Koreksi Kehadiran & Input Lembur (`UC_KOREKSI` & `UC_USUL_LEMBUR`):**
   - *Aktor:* Admin (verifikasi), Mandor (usulan tim sendiri)
   - *Alur:* Mandor mengusulkan jam lembur anggota timnya; Admin memverifikasi, mengubah status ketidakhadiran pegawai (Alpa $\rightarrow$ Izin / Sakit / Dinas Luar), dan mencatat jam lembur terverifikasi sebelum draf gaji dihitung.
3. **Kalkulasi Draf Penggajian (`UC_HITUNG_GAJI`):**
   - *Aktor:* Admin
   - *Include:* Validasi Periode Anti-Duplikasi (`UC_VAL_PERIODE`).
   - *Alur:* Sistem memvalidasi rentang periode cut-off tidak overlap dengan periode `SUBMITTED_FOR_APPROVAL`, `APPROVED`, maupun `PAID` (exclusion constraint), lalu menghitung gaji pokok dari jenjang/grade, tunjangan hadir Rp10.000/hari, lembur Rp10.000/jam, tunjangan jabatan pro-rata, potongan absen `(gaji/26)+10rb` (Sakit 3→1), denda poin, dan kasbon.
4. **Kelola Jenjang/Grade & Tunjangan Jabatan (`UC_KELOLA_LEVEL`):**
   - *Aktor:* Admin
   - *Alur:* Admin mengelola master Training/Ujicoba/Grade A–D beserta nominal bertanggal efektif, serta tarif tunjangan PJ/SPV Rp100rb dan staf Rp50rb per divisi. Nominal dapat diedit/ditambah tanpa ubah kode.
5. **Kelola Kasbon Cicil/Lunas (`UC_KASBON`):**
   - *Aktor:* Admin
   - *Alur:* Admin mencatat kasbon dengan metode `CICIL` (cicilan per periode) atau `LUNAS` (dipotong penuh pada payroll berikutnya), plafon, dan saldo berjalan.
6. **Otorisasi / Approval Gaji Bulanan (`UC_APPROVE_GAJI`):**
   - *Aktor:* Direksi
   - *Alur:* Direksi memeriksa rekapitulasi gaji per divisi. Jika sesuai, Direksi menekan "Approve" (memanfaatkan *Idempotency Key* untuk mencegah double-approval). Jika tidak sesuai, draf di-reject dengan catatan revisi.

---

### 3.2 Kelompok Inventori & Pengadaan Gudang
1. **Penerimaan Barang Fisik (`UC_RECEIVE_GR`):**
   - *Aktor:* Staf Gudang, Admin Gudang
   - *Alur:* Staf Gudang mencocokkan kiriman vendor dengan dokumen PO, memilih **gudang tujuan**, menginput kuantitas fisik (mendukung penerimaan parsial), dan sistem menambah saldo `inventory_stocks` gudang tersebut dalam satuan dasar.
2. **Mutasi Keluar Bahan Baku (`UC_OUT_BAHAN`):**
   - *Aktor:* Staf Gudang, Admin Gudang
   - *Include:* Validasi Stok Negatif (`UC_VAL_STOK`).
   - *Alur:* Sistem mengeksekusi *pessimistic locking* pada saldo gudang asal, memvalidasi ketersediaan. Jika mencukupi, stok dipotong sesuai nomor SPK potong/jahit. Jika tidak, transaksi diblokir.
3. **Pengiriman Barang Jadi (`UC_KIRIM_SJ`):**
   - *Aktor:* Staf Gudang, Admin Gudang, Admin
   - *Include:* Validasi Stok Negatif (`UC_VAL_STOK`).
   - *Alur:* Memilih pelanggan dan varian kemeja, memotong stok **gudang barang jadi**, lalu mencetak **Surat Jalan (PDF)**.
4. **Kelola SPK Produksi & Rekonsiliasi Kain (`UC_KELOLA_SPK`):**
   - *Aktor:* Admin
   - *Alur:* Admin menerbitkan SPK berisi model, target pcs per ukuran, penjahit, dan tenggat. Sistem mengevaluasi rekonsiliasi `kain keluar − sisa kembali − (good + reject) × konsumsi standar`; selisih ≠ 0 menandai SPK bermasalah di dasbor Direksi.
5. **Catat Hasil Jahit & Retur Sisa Kain (`UC_HASIL_JAHIT`):**
   - *Aktor:* Mandor (tim sendiri), Staf Gudang
   - *Alur:* Mencatat hasil jahit **good vs reject** per ukuran dan retur sisa kain ke gudang; hasil ini menjadi dasar upah borongan dan rekonsiliasi SPK.
6. **Transfer Stok Antar Gudang (`UC_TRANSFER`):**
   - *Aktor:* Admin Gudang
   - *Alur:* Memindahkan stok antar gudang dengan jurnal `TRANSFER_OUT`/`TRANSFER_IN`, penguncian dua gudang berurutan, validasi saldo asal, dan idempotency key.
7. **Stock Opname & Approval Selisih (`UC_OPNAME_INPUT` & `UC_APPROVE_OPNAME`):**
   - *Aktor:* Staf Gudang/Admin Gudang (Input Cek Fisik), Direksi (Approval).
   - *Include:* Penyesuaian Saldo Otomatis (`UC_AUTO_ADJUST`).
   - *Alur:* Sesi terikat satu gudang; stok fisik diinput **tanpa melihat stok sistem (blind count)**. Saldo tidak berubah sampai Direksi menyetujui delta.
8. **Pembatalan Transaksi Void (`UC_VOID`):**
   - *Aktor:* Admin
   - *Include:* Pencatatan Jurnal Balik (`UC_JURNAL_BALIK`).
   - *Alur:* Jika transaksi berumur $\le 24$ jam dan terjadi kesalahan input, Admin menginput alasan pembatalan. Sistem membentuk transaksi jurnal balik (*reverse entry*) tanpa menghapus record historis.

---

### 3.3 Kelompok Dashboard & Pelaporan Eksekutif
1. **Pantau Valuasi Stok & Peringatan Reorder (`UC_DASH_STOK`):**
   - *Aktor:* Direksi, Admin
   - *Alur:* Menyajikan kartu KPI nilai total rupiah aset **per gudang dan total** (berbasis `avg_cost` rata-rata bergerak), nilai kain di tangan penjahit (WIP) secara terpisah, serta daftar item yang menembus *reorder point* per gudang.
2. **Pantau Analitik Payroll & Keuangan (`UC_DASH_FIN`):**
   - *Aktor:* Direksi (Eksklusif)
   - *Alur:* Menyajikan visualisasi perbandingan anggaran payroll bulanan, tren total denda poin ketidakhadiran, dan beban upah lembur operasional.
