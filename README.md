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

## 📄 Dokumentasi Proyek

Dokumentasi spesifikasi lengkap produk telah disusun dan disahkan pada dokumen PRD:

- **Product Requirements Document (PRD v1.2):** [PRD_Sistem_Operasional_Konveksi.md](PRD_Sistem_Operasional_Konveksi.md)
- **Format Dokumen Microsoft Word (.docx):** [PRD_Sistem_Operasional_Konveksi.docx](PRD_Sistem_Operasional_Konveksi.docx)

---

## 👥 Matriks Hak Akses Pengguna (RBAC)

| Peran | Tanggung Jawab Operasional |
| :--- | :--- |
| **Admin** | Pengelola master data, pembuat PO vendor, operator upload log presensi & koreksi kehadiran, penyusun draf payroll, dan eksekutor pembatalan transaksi (void). |
| **Staf Gudang** | Penerima barang masuk dari vendor berdasarkan PO, pencatat mutasi bahan keluar (SPK) & kemeja masuk, pelaksana pengiriman barang jadi, dan penginput fisik stock opname. |
| **Direksi / Owner** | Pemantau dasbor eksekutif, pihak berwenang tunggal untuk *Approval Penggajian* dan *Approval Penyesuaian Stok (Stock Opname)*. |

---

## 🛠️ Rekomendasi Tech Stack

- **Backend:** Node.js (NestJS / Express) atau PHP (Laravel 11)
- **Database:** PostgreSQL atau MySQL 8.0 (ACID Compliant)
- **Frontend:** React.js / Next.js atau Vue 3 / Inertia.js dengan Tailwind CSS
- **PDF Engine:** Puppeteer / Chromium Headless atau DomPDF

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
