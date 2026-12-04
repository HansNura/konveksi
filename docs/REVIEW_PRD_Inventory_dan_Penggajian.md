# Review PRD Sistem Operasional Konveksi (Inventory dan Penggajian)

> Sumber: https://github.com/aangsams/Konveksi---Inventory/blob/main/Review%20PRD%20Sistem%20Operasional%20Konveksi%20(Inventory%20dan%20Penggajian).md
> Penulis: @Sams · Dec 4, 2026
> Disclaimer penulis: rujukan aturan ketenagakerjaan (PP 35/2021, PP 36/2021, UU PDP) disebut dari ingatan sebagai arah pemeriksaan; pastikan ke HR atau konsultan hukum sebelum dijadikan syarat. Review ini berdasarkan teks PRD v1.4 (tanggal efektif 30 November 2026); diagram Mermaid dan wireframe tidak diperiksa tampilannya.

---

PRD ini kuat di bentuk dokumen, tetapi model domain konveksinya masih tipis, sehingga status "Approved for Execution" sebaiknya ditahan sampai poin **\[Kritis\]** di bawah ditutup.

**Yang sudah baik:** RBAC jelas, skenario BDD, penanganan konkurensi, NFR terukur, scope in/out eksplisit, dan metrik yang dikaitkan ke pain point. Prinsip kontrolnya juga tepat: Maker-Checker pada opname dan gaji, log audit append-only, void lewat jurnal balik, dan stok disimpan dalam satuan dasar.

**Yang kurang:**

- Penggajian dirancang seperti gaji bulanan kantor, padahal konveksi umumnya borongan per pcs.
- Inventori berhenti di "kain masuk, kain keluar, kemeja masuk" tanpa entitas SPK yang menghubungkan ketiganya, padahal itu sumber kebocoran yang ingin ditutup.
- Ada celah kontrol yang membuat Maker-Checker bisa dilewati.

## A. Kebutuhan penggajian yang belum tertutup

Dua poin kritis: tidak ada upah borongan, dan aturan hitung (denda, izin, lembur) belum didefinisikan.

1. **\[Kritis\] Tidak ada upah borongan (piece-rate).** KF-PAY-06 menyebut "gaji borongan/harian", tetapi rumusnya hanya `Pokok + Tunjangan Hadir + Lembur − Denda − Kasbon`. Penjahit dan pemotong biasanya dibayar per pcs berdasarkan SPK. Perlu tarif per model/ukuran/operasi, penghubung hasil SPK ke upah, dan potongan reject/perbaikan. Master pegawai juga belum punya tipe pegawai (tetap, harian, borongan) dan gaji individual.
2. **\[Kritis\] Aturan hitung belum didefinisikan.** Tidak ada tabel keputusan untuk jenis pelanggaran dan bobot poin (KF-PAY-03 tidak punya user story), efek Izin/Sakit/Dinas Luar/Alpa terhadap gaji pokok dan tunjangan hadir, apakah hari terlambat dihitung "masuk", dan pengali lembur. Rumus `jam × tarif per jam` datar, padahal PP 35/2021 mengatur pengali lembur (mis. 1,5× jam pertama, 2× berikutnya). Cek ke HR/legal.
3. **\[Tinggi\] Kalender kerja tidak ada.** "Tidak ada scan di hari kerja = Alpa" tanpa kalender libur nasional, cuti, atau Minggu lembur akan menghukum pegawai yang memang libur. Belum ada aturan untuk lupa scan pulang, scan tunggal, atau shift lintas tengah malam. Aturan "scan pertama = masuk, terakhir = pulang" perlu ditulis eksplisit saat kolom status tidak dipetakan. Opsi format tanggal (dd/mm vs mm/dd) di Column Mapping juga belum ada.
4. **\[Tinggi\] Kasbon hanya angka di rumus.** Tidak ada modul pinjaman, cicilan, dan saldo. Aturan gaji ≤ 0 ("sisa minus jadi hutang periode berikutnya") bergantung pada ledger yang tidak ada. Contoh Layout B menampilkan denda Rp1,1 juta terhadap gaji pokok Rp1,0 juta, yang menunjukkan perlunya **plafon denda dan potongan**. Periksa batas potongan upah (PP 36/2021) dengan HR/legal.
5. **\[Tinggi\] Alur lembur masih di atas kertas.** Mandor bukan pengguna sistem, sehingga Admin mengetik lembur dari kartu kertas tanpa verifikasi. Pertimbangkan peran Mandor (mengusulkan lembur dan konfirmasi hasil SPK) dan Admin sebagai verifikator.
6. **\[Tinggi\] Tidak ada koreksi atau status pembayaran setelah APPROVED.** Tidak ada mekanisme penyesuaian di periode berikutnya dan tidak ada status `PAID` atau bukti transfer.
7. **\[Sedang\] Perlu diputuskan:** periode gaji (konveksi sering mingguan), pro-rata pegawai masuk/keluar di tengah periode, BPJS dan THR (PPh 21 ditunda, tetapi komponen potongan harus tetap bisa dikonfigurasi), pembulatan rupiah, dan tipe data uang (decimal, bukan float).
8. **\[Sedang\] Konflik di spesifikasi.** US-PAY-04 menyatakan data "terkunci permanen" saat `SUBMITTED`, tetapi Reject mengembalikan ke `DRAFT` agar bisa diperbaiki. Validasi overlap hanya terhadap `APPROVED`, bukan sesama draf/submitted atau celah periode, sehingga dua Admin yang menghitung periode sama bersamaan bisa lolos. Alur 5.1 juga menaruh cek overlap setelah kalkulasi, sedangkan BDD menolak saat kalkulasi.

## B. Kebutuhan inventori yang belum tertutup

Dua poin kritis: SPK tidak ada sebagai entitas, dan opname menimpa saldo stok.

1. **\[Kritis\] SPK tidak ada sebagai entitas.** Nomor SPK hanya input teks pada mutasi keluar kain dan masuk kemeja. Inti pengendalian kebocoran konveksi adalah rekonsiliasi per SPK: kain keluar − sisa kain kembali − kemeja jadi − reject/potongan = selisih. Tanpa SPK master (model, target pcs per ukuran, kain dialokasikan, penjahit, tenggat, status) dan alur retur sisa kain, sistem tidak mendeteksi kain yang hilang di tangan penjahit. BOM/susut otomatis boleh ditunda, rekonsiliasi SPK sederhana tidak. Ini juga dasar upah borongan (poin A1). Kain di tangan penjahit tetap aset (WIP), tetapi dasbor valuasi hanya menghitung stok gudang.
2. **\[Kritis\] Opname menimpa saldo.** KF-INV-09: saat Approve, `current_stock = stok fisik`. Antara cacah dan persetujuan (bisa berhari-hari) transaksi tetap berjalan, sehingga penimpaan mutlak merusak saldo. Posting selisih (delta) dari snapshot saat cacah, atau bekukan item selama sesi. Layout C juga menampilkan "Stok Sistem" kepada penghitung; gunakan **blind count** agar fisik tidak disesuaikan dengan sistem.
3. **\[Tinggi\] Valuasi tanpa metode biaya.** Master barang hanya punya satu HPP statis, sehingga "total nilai aset" dan "kerugian selisih (IDR)" tidak akurat saat harga kain berubah per PO. Tetapkan metode (rata-rata bergerak atau FIFO per lot) yang diperbarui saat Goods Receipt.
4. **\[Tinggi\] Rasio 1 Roll = 100 Meter terlalu kaku.** Panjang roll nyata bervariasi, dan PRD sendiri menyebut salah konversi yard/meter sebagai masalah. Catat panjang aktual per roll, nomor lot/celup (warna beda lot), dan idealnya ID/barcode per roll. Tetapkan juga ketelitian desimal meter.
5. **\[Tinggi\] Hard block stok negatif tanpa jalur darurat.** Jika kain fisik sudah ada tetapi penerimaan belum diinput, gudang tidak bisa mengeluarkan. Staf akan mencatat ke SKU lain atau menunda catatan, sehingga kontrol justru bocor. Sediakan alur "penerimaan segera" atau override Admin yang tercatat dan dinotifikasi.
6. **\[Sedang\] Void bisa menciptakan stok negatif.** Void penerimaan setelah kainnya terpakai menjadikan saldo minus dan bertabrakan dengan hard block. Void pengiriman berstatus `IN_TRANSIT/DELIVERED` serta efek void pada PO parsial belum diatur.
7. **\[Sedang\] Pengadaan dan penjualan setengah jalan.**
   - Tidak ada persetujuan PO, padahal persona Direksi menyetujui "pembelian partai besar".
   - Status PO `CANCELLED` ada di filter tetapi tanpa story.
   - Penerimaan di atas sisa PO diblokir total; vendor sering lebih/kurang kirim, perlu toleransi atau persetujuan.
   - Tidak ada retur ke vendor atau pencatatan cacat kain saat terima.
   - Tidak ada pesanan pelanggan (Sales Order), sehingga Surat Jalan tidak terkait pesanan dan pengiriman parsial atau berlebih tak terdeteksi.
   - Barang jadi reject/grade B dan retur pelanggan (dipaksa lewat opname) tidak punya status.
8. **\[Sedang\] Varian ukuran × warna.** SKU per varian bisa meledak. Perlu struktur induk-varian dan input matriks ukuran (size run).
9. **\[Sedang\] Saldo awal tanpa persetujuan.** "Inisialisasi Saldo Awal Stok" melewati Maker-Checker. Batasi satu kali, kunci setelah go-live, dan verifikasi dengan opname yang disetujui Direksi.

## C. Kontrol dan keamanan

Maker-Checker bisa dilewati: yang paling serius, Admin dapat mereset sandi Direksi lalu menyetujui gajinya sendiri.

1. **\[Kritis\] Admin bisa mereset sandi akun Direksi** (RBAC: Admin CRUD akun). Admin mengetahui sandi sementara, bisa login sebagai Direksi, lalu menyetujui gaji yang ia susun sendiri. Larang Admin mengelola akun Direksi dan pertimbangkan konfirmasi ulang sandi saat Approve. Peran "Super Admin" pada seed (7.7) juga tidak ada di matriks RBAC.
2. **\[Tinggi\] Perubahan master tanpa persetujuan.** Admin membuat pegawai, mengubah gaji, dan menghitung gaji, sehingga ada risiko pegawai fiktif. Tambahkan ringkasan "perubahan dari periode lalu" (pegawai baru/keluar, perubahan gaji, varians per pegawai) di lembar persetujuan Direksi. Layout B juga belum menampilkan kolom Tunjangan dan Kasbon yang ada di rumus.
3. **\[Tinggi\] Idempotency key tidak dipakai.** Spesifikasi hanya mengecek status `APPROVED`, tidak memvalidasi key. Untuk "Simpan Transaksi" (mis. penerimaan barang) cek status tidak berlaku, sehingga klik ganda tetap menambah stok dua kali. Simpan key dengan unique constraint.
4. **\[Sedang\] Lockout dan sesi.** Lockout 5× gagal per username memudahkan DoS terhadap akun yang namanya sudah diketahui (`admin_konveksi` tertulis di PRD); pertimbangkan kunci per username+IP. Timeout sesi Gudang 8 jam paling longgar padahal perangkatnya paling mungkin dipakai bersama.
5. **\[Sedang\] Integritas log hanya di level aplikasi.** Tegakkan di database (cabut `UPDATE/DELETE` atau trigger). Ekspor Excel dan lihat data gaji tidak tercatat, padahal ekspor adalah jalur kebocoran utama. Void Admin (dalam 24 jam) atas transaksi Gudang perlu penerima notifikasi dan ambang peringatan yang jelas untuk "5 void per minggu".
6. **\[Sedang\] Data pribadi.** Data upah pegawai perlu kebijakan retensi dan perlindungan sesuai UU PDP. Audit hanya disimpan 2 tahun.

## D. Konsistensi dan kualitas spesifikasi

Banyak angka dan istilah saling bertabrakan, dan beberapa story yang dijadwalkan belum punya kriteria penerimaan.

- **Metrik selisih opname** menjumlahkan Meter, Pcs, dan Buah. Hitung per kategori atau berbasis nilai.
- **Metrik utama ganda.** North Star diukur dari upload CSV ke slip terbit, Primary Metric dari status DRAFT ke APPROVED. Waktu ini sebagian besar ditentukan ketersediaan Direksi (persona "mobilitas tinggi"). Pisahkan waktu proses dan waktu tunggu persetujuan. Target "≤ 2 jam" juga belum memasukkan koreksi manual yang menjadi penyebab 3–5 hari.
- **Waktu dokumen:** OKR menulis "≤ 3 menit", 4.2 menulis "≤ 3 detik", NFR "≤ 2 detik". Bedakan waktu isi form dan waktu render.
- **DAU 85%** untuk semua staf kurang cocok (Admin memakai payroll bulanan, Direksi jarang). Ukur persentase transaksi yang tercatat di sistem vs kertas.
- **Cakupan user story:** Master Mitra, seluruh Dasbor (KF-DASH), ekspor Excel, dan konfigurasi denda poin tidak punya story dan kriteria penerimaan, padahal masuk sprint.
- **API vs Inertia:** `/api/v1/auth/login` dan header `X-Idempotency-Key` terdengar REST, sedangkan 5.3 menyatakan tanpa REST API terpisah.
- **Persona:** Pak Joko memakai smartphone Android, tetapi layar yang didukung hanya tablet landscape 1024×768 ke atas. Opname dan penerimaan di gudang butuh tampilan ponsel. Tidak ada persona Mandor/Kepala Produksi.
- **Penomoran dokumen** `PO/BULAN/TAHUN/URUT` perlu aturan atomik (tabel sequence dengan lock), karena nomor ganda adalah pain point awal.
- **Konkurensi** hanya menyebut pengurangan stok. Tambahkan penerimaan, void, dan urutan kunci saat satu SPK memuat banyak SKU (cegah deadlock). Jadikan `CHECK (stock >= 0)` pagar terakhir.
- **Offline:** NFR-ENV-03 menjanjikan "tidak duplikasi saat sync ulang", padahal tidak ada fitur sync. Fallback kertas dan input ulang 2 jam menuntut field tanggal transaksi aktual yang terpisah dari waktu input (void 24 jam dihitung dari yang mana?).
- **Data awal:** "10–15 kasus, Rp15–25 juta" dan "±4% error" tidak jelas berasal dari konveksi ini atau gambaran umum. Jika bukan data klien, target OKR tidak berpijak.

## E. Teknis, NFR, dan roadmap

Roadmap 13 minggu menaruh komponen paling berisiko di tengah dan UAT di akhir, sementara beberapa dependensi urutan terbalik.

- **Sumber daya server.** Satu VPS 4 vCPU/4 GB menjalankan Coolify, Traefik, Laravel, PostgreSQL, Redis, worker antrean, dan (jika Browsershot) Chromium. Bandingkan dengan NFR 512 MB per worker. Pilih DomPDF kecuali Chromium benar-benar perlu, dan uji beban.
- **Pencadangan.** RPO 24 jam berarti kehilangan seharian transaksi stok dan persetujuan; WAL archiving memungkinkan RPO jauh lebih kecil. Lokasi cadangan (di luar VPS?) dan uji pemulihan belum disebut. SLA 99,5% pada satu server tanpa redundansi lebih tepat disebut target, bukan jaminan.
- **Urutan sprint terbalik.**
  - PDF (Surat Jalan, PO, SPK) dipakai di Sprint 2, tetapi mesinnya baru di Sprint 3.
  - Notifikasi (Sprint 3) dibutuhkan story Sprint 2 (opname dan void).
  - CSV fingerprint dan payroll, komponen paling bernilai dan berisiko, ada di Sprint 3, dengan sampel CSV baru wajib sebelum Sprint 3. Lakukan spike parser lebih awal.
  - UAT baru di Sprint 4 (minggu 11–13). Tidak ada parallel run payroll 1–2 siklus melawan Excel lama, migrasi data, atau rencana pelatihan.
- **Dependensi yang hilang.** Keputusan kebijakan dari Direksi (matriks pelanggaran dan bobot poin, tarif lembur, aturan kasbon, plafon denda, kebijakan lembur) tidak ada di tabel 7.6, padahal menjadi blocker Sprint 3. Perangkat gudang (tablet, WiFi, barcode/label) juga belum.
- **Estimasi.** Tidak ada ukuran tim atau estimasi usaha, sehingga "13 minggu" tidak bisa dinilai.
- **Strategi uji.** Tidak ada kasus uji berangka untuk kalkulasi payroll.

## F. Pertanyaan untuk pemilik usaha

Tujuh jawaban berikut menentukan desain payroll dan inventori sebelum PRD dikunci.

1. Apakah penjahit/pemotong dibayar borongan, harian, atau campuran, dan berapa periodenya (mingguan/bulanan)?
2. Apakah penjahit internal saja, atau ada penjahit luar (makloon)? Jika ada, bagaimana pembayarannya?
3. Siapa yang mengusulkan dan menyetujui lembur, dan bagaimana alur kasbon (plafon, cicilan)?
4. Seperti apa alur potong, jahit, QC, gudang, dan siapa yang memegang kain di setiap tahap?
5. Apakah kain dibeli per roll dengan panjang bervariasi, per yard, atau per kg? Apakah lot warna dilacak?
6. Apakah usaha bekerja berdasarkan pesanan pelanggan, dan perlu invoice/piutang atau cukup Surat Jalan?
7. Siapa yang menyetujui PO bernilai besar?

## G. Prioritas perbaikan

1. Tambahkan entitas **SPK** dengan rekonsiliasi kain keluar, sisa, jadi, dan reject, lalu hubungkan ke upah borongan.
2. Tambahkan **upah borongan**, tabel keputusan denda/izin/sakit/lembur, dan kalender kerja.
3. Perbaiki **opname** (delta, blind count), tambahkan metode **valuasi** dan panjang roll aktual.
4. Tutup celah **Admin reset sandi Direksi** dan tambahkan ringkasan varians untuk persetujuan gaji.
5. Pastikan **idempotency key** benar-benar dipakai dan selesaikan konflik lock/reject payroll.
6. Lengkapi user story yang hilang (denda poin, kasbon, dasbor, master mitra) beserta kasus uji hitung.
7. Susun ulang sprint (PDF dan notifikasi lebih awal, spike CSV, parallel run payroll, UAT per sprint) dan tambahkan dependensi kebijakan bisnis.
8. Jadikan UI gudang responsif untuk ponsel dan sediakan jalur darurat untuk hard block.
