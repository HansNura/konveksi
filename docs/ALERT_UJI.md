# Alert Uji — Wajib Diuji Sebelum Go-Live

| Item | Keterangan |
| :--- | :--- |
| Status | **OPEN** — sebagian kode sudah diimplementasikan; lihat `PHASE_3_IMPLEMENTATION.md` |
| Tanggal | 2026-12-11 |
| Basis | Audit Fase 2 + `DEVELOPMENT_PLAN.md` §9 |
| Aturan | Setiap alert ditutup hanya dengan bukti eksekusi, bukan asumsi |

Kode saat ini lulus `50 test / 157 assertions`, Pint, ESLint, build, dan audit dependency. Itu **belum** membuktikan perilaku produksi. Alert di bawah adalah hal yang belum diuji atau belum ada bukti ujinya.

## 1. Alert P0 — Blocker Go-Live

| ID | Alert | Kenapa berisiko | Cara uji | Lulus bila |
| :--- | :--- | :--- | :--- | :--- |
| A-01 | PostgreSQL 16 belum pernah menjalankan migrasi penuh | SQLite test tidak menguji `EXCLUDE USING gist`, trigger append-only, check stok, dan `FOR UPDATE` | Jalankan CI `.github/workflows/ci.yml` atau `php artisan migrate:fresh --seed --env=testing` dengan `phpunit.pgsql.xml` | Semua migrasi, seeder, dan 50 test lulus di PostgreSQL; tidak ada error constraint |
| A-02 | Concurrency transfer/GR/void/opname belum diuji | Dua staf bisa menyebabkan saldo ganda/negatif bila lock salah | Dua request paralel: transfer item sama, GR PO sama, void ledger sama, opname saat transfer berjalan | Satu transaksi sukses, lainnya ditolak/antre; saldo akhir benar; tidak ada negatif |
| A-03 | Parallel run payroll 1 periode belum dilakukan | Selisih gaji tidak terlihat dari unit test | Hitung payroll periode nyata, bandingkan per pegawai dengan rekap manual | Selisih 0, atau setiap selisih punya penjelasan tertulis |
| A-04 | Docker/Coolify deploy belum nyata | Repo belum punya `Dockerfile`/`docker-compose.prod.yml`; hanya panduan | Bangun image produksi, deploy ke Coolify, jalankan migrasi + queue + scheduler | Aplikasi hidup di `konveksi.sidewa.id`, login, PDF, dan worker jalan |
| A-05 | Backup/restore + WAL PITR belum diuji | Backup yang tidak pernah direstore bukan backup | Restore dump ke DB bersih, uji PITR ke titik waktu, cek RPO ≤15 menit | Data kembali utuh; waktu restore tercatat; prosedur terbukti |
| A-06 | UAT RBAC 6 peran belum lengkap | Route sudah 403, tetapi alur kerja tiap peran belum diuji end-to-end | UAT Admin, Admin Gudang, Admin Absensi, Gudang, Mandor, Direksi | Setiap peran hanya melihat/melakukan aksi sesuai matriks PRD §3.2 |

## 2. Alert P1 — Harus Diuji Sebelum Produksi

| ID | Alert | Kenapa berisiko | Cara uji | Lulus bila |
| :--- | :--- | :--- | :--- | :--- |
| A-07 | Impor presensi 3 merek mesin | Parser baru diuji satu format | File CSV/XLSX dari 3 mesin + baris invalid + PIN tak dikenal | Baris valid masuk, invalid dilewati, PIN asing masuk `unmapped_attendance_logs` |
| A-08 | Dedup file/scan presensi | File sama bisa diimpor dua kali | Impor file sama 2×; scan sama dalam ≤5 menit | Impor kedua ditolak/dilewati; tidak ada duplikat |
| A-09 | Idempotency semua mutasi | Baru transfer yang diuji | Double-click POST: PO, GR, SPK, opname, kirim, kasbon, void | Hanya satu transaksi; retry mengembalikan hasil sama/409 |
| A-10 | PDF slip/PO/SPK/SJ | Baru slip yang diuji | Buka semua PDF, cek angka, tanda tangan, dan akses per peran | PDF benar; slip hanya setelah payroll `APPROVED`; akses ditolak untuk peran salah |
| A-11 | Bulk PDF >50 + signed URL | Belum ada | Generate 51 slip; akses URL tanpa login setelah 60 menit | Queue selesai; URL kedaluwarsa; tidak ada kebocoran dokumen |
| A-12 | Audit append-only + `old_values` | Trigger hanya ada di PostgreSQL; old values baru void | UPDATE/DELETE audit di PostgreSQL; lihat audit aksi kritis | UPDATE/DELETE ditolak trigger; old/new tampil untuk aksi kritis |
| A-13 | GR parsial/defect lewat UI | Backend ada, tombol UI masih “Terima Semua” | Terima 1 baris sebagian + defect, lalu lanjutkan sisa | Stok masuk hanya qty good; status `PARTIALLY_RECEIVED`/`COMPLETED` benar |
| A-14 | Rekonsiliasi SPK + lot kain | Lot belum diisi otomatis | SPK keluar kain, retur, output good/reject; tutup SPK | Varians muncul; lot/`remaining_qty` konsisten; close ditolak bila output belum lengkap |
| A-15 | Retur pengiriman | Baru alur normal | Kirim → retur; cek stok dan status | Stok barang jadi bertambah `DISPATCH_RETURN`; status `RETURNED` final |
| A-16 | CSP/XSS/CSRF | CSP masih Report-Only | Uji form berisi script, CSRF token hilang, header response | Script tidak dieksekusi; POST tanpa CSRF 419; CSP siap enforce |
| A-17 | Mobile/keyboard/a11y | Baru cek overflow 360 px | Uji 360 px, keyboard-only, screen reader dasar pada form kritis | Tidak overflow; fokus terlihat; label/error terbaca |
| A-18 | Notifikasi per peran | Broadcast role, belum per user | Submit payroll/PO/opname/void; cek penerima | Penerima tepat; badge dan mark-read benar; tidak ada notifikasi finansial ke peran salah |

## 3. Alert P2 — Sebelum Skala Penuh

| ID | Alert | Kenapa berisiko | Cara uji | Lulus bila |
| :--- | :--- | :--- | :--- | :--- |
| A-19 | Ekspor Excel/streaming | Baru CSV payroll/audit | Ekspor payroll besar, ledger, PO, audit | File terbuka benar; memori stabil; aksi `EXPORT` tercatat |
| A-20 | Analitik payroll Direksi | Dasbor baru ringkasan | Bandingkan tren/lembur/denda dengan payroll | Angka sama dengan sumber; tidak ada akses peran lain |
| A-21 | Scheduler & queue worker | Belum ada bukti proses latar | Jalankan worker + scheduler di container | Notifikasi/PDF bulk/cleanup berjalan; retry tidak menggandakan |
| A-22 | Audit retensi & arsip | Belum ada kebijakan uji | Simulasi retensi 12/24 bulan | Data lama terarsip, audit tetap terbaca |

## 4. Fitur Belum Selesai Menurut Development Plan

| Modul | Status | Gap yang tersisa |
| :--- | :--- | :--- |
| 6.1 Auth/RBAC | **Selesai fungsional** | Policy/Gate formal belum semua; UAT per peran belum |
| 6.2 Master Kepegawaian | **Sebagian** | CRUD divisi/jabatan belum ada; CRUD jadwal kerja & kalender libur belum ada; viewer riwayat gaji per pegawai belum ada |
| 6.3 Presensi | **Sebagian** | Preview 3 baris belum ada; dedup file/scan ≤5 menit belum ada; evaluasi telat dari jadwal masih manual; alur usulan→verifikasi lembur belum ada |
| 6.4 Payroll & Kasbon | **Sebagian** | UI konfigurasi payroll/`penalty_rules` belum ada; aksi `PAID` belum ada; bulk PDF >50 + signed URL belum ada; parallel run belum |
| 6.5 Master Inventori | **Sebagian** | Edit/hapus barang belum ada; CRUD kategori/satuan/gudang belum ada; `item_lots` belum dibuat dari GR/saldo awal; saldo awal belum dikunci + ledger `INITIAL_BALANCE` |
| 6.6 Pengadaan & GR | **Sebagian** | Batal PO belum ada; kelebihan >5% ditolak, belum “butuh persetujuan Admin”; lot/vendor history belum lengkap; UI GR parsial/defect belum |
| 6.7 Stok/Transfer/Opname/Void | **Sebagian** | Jalur darurat “Penerimaan Segera”/override Admin belum ada; concurrency belum diuji |
| 6.8 Produksi/SPK | **Sebagian** | Status `DRAFT`/`CANCELLED` belum ada (langsung `RELEASED`); override konsumsi kain belum ada di UI; output non-JAHIT tidak menambah stok (sesuai catatan) |
| 6.9 Pengiriman | **Sebagian** | Transisi status belum ketat (`PREPARED` bisa langsung `DELIVERED`); pembatalan belum ada; retur belum diuji |
| 6.10 Dasbor/Audit/Notif/Ekspor | **Sebagian** | Analitik payroll (tren/lembur/denda) belum; filter audit tanggal/user belum; ekspor baru CSV; notifikasi belum per-user; ekspor ledger/PO belum |
| Deployment | **Belum** | `Dockerfile`, `docker-compose.prod.yml`, worker/scheduler container belum ada; backup/PITR belum diuji |
| CI | **Belum terbukti** | Workflow ada, belum pernah dieksekusi di GitHub |

## 5. Urutan Menutup Alert

1. A-01 PostgreSQL → A-02 concurrency → A-03 parallel run.
2. A-04 Docker/Coolify → A-05 backup/restore.
3. A-06 UAT RBAC → A-09 idempotency → A-13 GR UI.
4. A-07/A-08 presensi → A-14 SPK/lot → A-15 retur.
5. A-10/A-11 PDF → A-12 audit → A-16 keamanan.
6. A-17 a11y → A-18 notifikasi → A-19/A-20 laporan → A-21 worker.
