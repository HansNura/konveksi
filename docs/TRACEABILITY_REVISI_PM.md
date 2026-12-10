# Traceability Revisi Pasca-Review PM

> **Tujuan:** memetakan setiap temuan review PM → keputusan yang diambil → lokasi perubahan konkret,
> sehingga tim engineering dapat memverifikasi bahwa tidak ada temuan yang hilang dan tidak ada
> perubahan yang dilakukan tanpa dasar.
>
> **Sumber masukan:**
> 1. `docs/REVIEW_PRD_Inventory_dan_Penggajian.md` — review PM @Sams (4 Des 2026).
> 2. `docs/REVIEW_BALIK_ATAS_REVIEW_PM.md` — audit balik atas review tersebut.
>
> **Dokumen yang berubah:** `PRD_Sistem_Operasional_Konveksi.md` (v1.4 → **v1.5**),
> `docs/DATABASE_DESIGN_ERD.md` (v1.0 → **v1.1**), `README.md`, `docs/DEPLOYMENT_GUIDE.md`.

---

## 0. Ringkasan Keputusan Arsitektur

| # | Keputusan | Pilihan | Alasan | Dampak |
| :---: | :--- | :--- | :--- | :--- |
| D1 | Upah borongan | **Masuk MVP** | Model bisnis inti konveksi; tanpa ini sistem hanya cocok untuk staf kantoran | PRD `KF-PAY-09`, ERD `piece_rate_rates`, `employees.pay_scheme`, `payroll_items.piece_rate_*` |
| D2 | Sales Order & Surat Jalan | **FK pelanggan saja**; SO ke Fase 2 | Perbaikan murah menutup cacat skema tanpa menambah modul | ERD `delivery_orders.customer_id` FK; PRD §1.4 out-of-scope |
| D3 | RBAC | **Spatie penuh** | Fleksibel, sesuai klaim PRD/README; enum tunggal tidak cukup untuk peran Mandor + hak granular | ERD §3.1.0, rename `roles`→`job_roles`, hapus `users.role`, PRD §3.2 |
| D4 | Format revisi | **Bump in-place + traceability** | Satu sumber kebenaran; riwayat tetap terlacak | PRD v1.5, ERD v1.1, dokumen ini |

---

## 1. Matriks Traceability — Review PM

Legenda status: **✔ Ditutup** · **◑ Sebagian** · **⊘ Ditolak (dengan alasan)**

### A. Kebutuhan Penggajian

| ID PM | Temuan | Status | Keputusan / Tindakan | Lokasi Perubahan |
| :--- | :--- | :---: | :--- | :--- |
| A1 | [Kritis] Tidak ada upah borongan | ✔ | `pay_scheme` per pegawai, tarif per operasi×model×ukuran, upah dari `spk_outputs` | PRD `KF-PAY-09`, US-PAY-05 formula, §1.4; ERD `piece_rate_rates`, `employees.pay_scheme`, `payroll_items.piece_rate_pcs/amount` |
| A2 | [Kritis] Aturan hitung denda belum jadi tabel keputusan | ✔ | Tambah `applies_to`, `affects_attendance_allowance`, `effective_date`; tarif pindah ke `payroll_configs` | ERD `penalty_rules` v1.1, `payroll_configs` (baru di DDL); PRD `KF-PAY-03` |
| A3 | [Tinggi] Kalender kerja tidak ada | ✔ | Tabel `work_calendars` (`LIBUR`/`CUTI_BERSAMA`/`KERJA`); `LIBUR` dikecualikan dari Alpa | ERD `work_calendars`; PRD `KF-PAY-02`, §7.7 seed |
| A4 | [Tinggi] Kasbon hanya angka di rumus | ✔ | Tabel `cash_advances` (plafon, cicilan, saldo); `carry_forward_debt`; plafon potongan | ERD `cash_advances`, `payroll_items.carry_forward_debt`; PRD US-PAY-05, `KF-PAY-09` |
| A5 | [Tinggi] Alur lembur masih di kertas | ✔ | Peran **Mandor** ditambahkan; usulan lembur → verifikasi Admin | PRD §3.1 persona Bu Rina, §3.2 RBAC; ERD `attendance_logs.correction_reason/corrected_by` |
| A6 | [Tinggi] Tidak ada status `PAID` / bukti bayar | ✔ | Status `PAID`, `paid_at`, `payment_proof_path`, `adjustment_amount` | ERD `payrolls`, `payroll_items`; PRD US-PAY-06 |
| A7 | [Sedang] Periode gaji, pro-rata, BPJS/THR, pembulatan, tipe uang | ◑ | Pro-rata via `termination_date`; tipe uang sudah `NUMERIC`; periode & BPJS/THR masuk §7.8 (keputusan bisnis) | ERD `employees.termination_date`; PRD §7.8 poin 1 |
| A8 | [Sedang] Konflik kunci vs reject; overlap hanya cek APPROVED | ✔ | Kunci saat `APPROVED` (bukan `SUBMITTED`); exclusion constraint pada `binding_period` untuk status mengikat | PRD US-PAY-06, §5.2 butir 3; ERD `payrolls.binding_period` + `excl_payroll_period` |

### B. Kebutuhan Inventori

| ID PM | Temuan | Status | Keputusan / Tindakan | Lokasi Perubahan |
| :--- | :--- | :---: | :--- | :--- |
| B1 | [Kritis] SPK tidak ada sebagai entitas | ✔ | 5 tabel SPK: produksi, items, materials, returns, outputs; alur status; rumus rekonsiliasi | ERD §1.1 Domain 4 + §3.4; PRD `KF-INV-11`, US-INV-07 |
| B2 | [Kritis] Opname menimpa saldo; perlu blind count | ✔ | Posting **delta** dari snapshot; `is_blind_count`; `snapshot_at`; `posted_ledger_id` | ERD `stock_opnames`, `stock_opname_items`; PRD `KF-INV-08/09`, US-INV-05, Layout C |
| B3 | [Tinggi] Valuasi tanpa metode biaya | ✔ | `valuation_method` + `avg_cost` (rata-rata bergerak), diperbarui saat GR | ERD `inventory_items.avg_cost/valuation_method`; PRD `KF-INV-01`, `KF-DASH-01` |
| B4 | [Tinggi] Rasio 1 Roll = 100 M terlalu kaku | ✔ | `item_lots.actual_length`, `roll_serial`, `lot_number`, `color_lot`, `unit_length_variance` | ERD `item_lots`, `item_units.unit_length_variance`; PRD US-INV-01 |
| B5 | [Tinggi] Hard block tanpa jalur darurat | ✔ | "Penerimaan Segera" / override Admin tercatat + notifikasi; urutan lock anti-deadlock | PRD `KF-INV-05`, US-INV-03, §5.2 butir 1 |
| B6 | [Sedang] Void bisa menciptakan stok negatif | ✔ | Void ditolak bila hasil pembalikan < 0; UNIQUE per transaksi; aturan void pengiriman | PRD `KF-INV-10`, US-INV-06; ERD `void_transactions` |
| B7 | [Sedang] Pengadaan & penjualan setengah jalan | ✔ | Ambang approval PO, story `CANCELLED`, toleransi selisih kirim, `defect_qty`, `qty_reject`, retur pelanggan `RETURNED` | ERD `purchase_orders.requires_approval/approved_by`, `goods_receipt_items.defect_qty`, `spk_outputs.qty_reject`; PRD US-INV-02, US-INV-04 |
| B7b | Sales Order (bagian dari B7) | ⊘ | **Ditunda Fase 2** (keputusan D2). Cacat utama (Surat Jalan tanpa FK pelanggan) ditutup | PRD §1.4 out-of-scope; ERD `delivery_orders.customer_id` |
| B8 | [Sedang] Varian ukuran × warna meledak | ✔ | `parent_item_id` struktur induk-varian + input matriks ukuran | ERD `inventory_items.parent_item_id`; PRD US-INV-01, Layout D |
| B9 | [Sedang] Saldo awal tanpa persetujuan | ✔ | Satu kali, dikunci setelah go-live, diverifikasi via opname Direksi, baris `INITIAL_BALANCE` | PRD §7.7 butir 4; ERD `inventory_ledger.transaction_type` |

### C. Kontrol & Keamanan

| ID PM | Temuan | Status | Keputusan / Tindakan | Lokasi Perubahan |
| :--- | :--- | :---: | :--- | :--- |
| C1 | [Kritis] Admin bisa reset sandi Direksi | ✔ | Policy tolak target DIREKSI (403); akun Direksi dibuat sendiri; konfirmasi sandi saat approve; Super Admin dihapus | PRD `KF-AUTH-02`, §3.2 baris 2–3, §7.7; ERD §3.1.0 |
| C2 | [Tinggi] Perubahan master tanpa persetujuan | ✔ | Ringkasan varians wajib di lembar approval; Layout B menampilkan Tunjangan & Kasbon | PRD US-PAY-06, `KF-PAY-07`, Layout B |
| C3 | [Tinggi] Idempotency key tidak dipakai | ✔ | Tabel `idempotency_keys` + kolom di 4 dokumen; validasi sebelum transaksi; hash mismatch → 409 | ERD `idempotency_keys` + `goods_receipts/payrolls/delivery_orders/stock_opnames`; PRD §5.2 butir 2 |
| C4 | [Sedang] Lockout per username mudah DoS | ◑ | Tetap per username (sesuai PRD); rekomendasi username+IP dicatat | PRD §7.8 (di luar lingkup revisi ini) |
| C5 | [Sedang] Integritas log hanya level aplikasi | ✔ | Trigger `forbid_audit_mutation` deny UPDATE/DELETE; aksi `EXPORT` & `VIEW_SALARY` ditambahkan | ERD §5.2, `audit_trail_logs.action`; PRD `KF-AUTH-03`, `KF-DASH-03`, NFR-SEC-04 |
| C6 | [Sedang] Data pribadi (UU PDP) | ✔ | NFR-SEC-07 + §7.8 poin 10 (kebijakan retensi) | PRD NFR-SEC-07, §7.8 |

### D. Konsistensi Spesifikasi

| ID PM | Temuan | Status | Tindakan | Lokasi |
| :--- | :--- | :---: | :--- | :--- |
| D1 | Metrik selisih opname mencampur satuan | ◑ | Dicatat sebagai catatan metrik; perhitungan valuasi sudah IDR | PRD §2.1 (belum diubah — lihat §4 catatan) |
| D2 | Metrik utama ganda (North Star vs Primary) | ◑ | Dicatat; pemisahan waktu proses vs tunggu approval diusulkan | PRD §7.8 (di luar lingkup revisi ini) |
| D3 | Waktu dokumen 3 menit vs 3 detik vs 2 detik | ✔ | Dibedakan: isi form (menit) vs render PDF (detik) | PRD NFR-PERF-04, §7.3 |
| D4 | DAU 85% kurang cocok | ◑ | Dicatat sebagai kandidat metrik pengganti | PRD §2.1 (belum diubah) |
| D5 | User story hilang (Master Mitra, Dasbor, Ekspor, Denda) | ✔ | Sudah ada di `USE_CASE_SPECIFICATIONS.md`; PRD menambah rujukan + KF diperbarui | README, PRD `KF-DASH-01..03`, `KF-PAY-03` |
| D6 | API vs Inertia tidak konsisten | ✔ | Klarifikasi: Inertia memakai endpoint internal; idempotency lewat header Inertia | PRD §5.2 butir 2, §5.3 |
| D7 | Persona Gudang Android vs layar ≥1024 | ✔ | NFR-USE-02 diperluas ke ponsel 360×640; Layout D responsif | PRD §7.4, Layout D, NFR-USE-02 |
| D8 | Penomoran dokumen perlu atomik | ✔ | Tabel `document_sequences` + `SELECT ... FOR UPDATE` | ERD `document_sequences`; PRD §5.2 butir 4 |
| D9 | Konkurensi hanya sebut pengurangan stok | ✔ | Ditambah penerimaan, void, urutan lock multi-SKU, constraint pagar | PRD §5.2 butir 1 & 5 |
| D10 | Offline tidak ada fitur sync | ✔ | Dinyatakan eksplisit TIDAK ada sync; ditambah field tanggal transaksi aktual | PRD NFR-ENV-03, §7.2 |
| D11 | Data awal tidak jelas sumbernya | ◑ | Dicatat sebagai pertanyaan validasi data | PRD §7.8 (di luar lingkup revisi ini) |

### E. Teknis, NFR & Roadmap

| ID PM | Temuan | Status | Tindakan | Lokasi |
| :--- | :--- | :---: | :--- | :--- |
| E1 | Sumber daya server (Chromium vs 4GB) | ✔ | DomPDF direkomendasikan; keputusan engine jadi dependensi Sprint 0 | PRD §7.6, README tech stack |
| E2 | RPO 24 jam terlalu longgar; backup di luar VPS; uji restore | ✔ | WAL archiving (RPO ≤15 menit), backup wajib di luar VPS, restore drill kuartalan | PRD §7.5; DEPLOYMENT_GUIDE §7 |
| E3 | Sprint terbalik (PDF/notifikasi) | ✔ | Mesin PDF & notifikasi **dimajukan ke Sprint 2** | PRD §8 |
| E4 | CSV & payroll (paling berisiko) di Sprint 3 | ✔ | **Spike parser di Sprint 0**; sampel CSV sebelum Sprint 1 berakhir | PRD §8, §7.6 |
| E5 | UAT hanya di akhir | ✔ | UAT-1..UAT-4 diselipkan per sprint | PRD §8 |
| E6 | Tidak ada parallel run payroll | ✔ | Parallel run 1 periode di Sprint 3, periode ke-2 syarat go-live | PRD §8 |
| E7 | Dependensi kebijakan bisnis tidak ada | ✔ | **§7.8 baru**: 10 keputusan dengan owner & target | PRD §7.8, §7.6 |
| E8 | Tidak ada estimasi usaha | ⊘ | Di luar lingkup revisi dokumen ini | — |
| E9 | Tidak ada kasus uji berangka payroll | ◑ | Dinyatakan wajib di Sprint 3 UAT + parallel run | PRD §8 Sprint 3 |

### F. Pertanyaan untuk Pemilik Usaha

Seluruh 7 pertanyaan PM → dipetakan ke **PRD §7.8 (10 poin)** dengan tambahan 3 pertanyaan dari audit balik.

---

## 2. Matriks Traceability — Temuan Audit Balik (yang terlewat PM)

| ID Audit | Temuan | Status | Tindakan | Lokasi |
| :--- | :--- | :---: | :--- | :--- |
| X1 | `chk_net_salary_non_negative` bertentangan dengan US-PAY-05 | ✔ | Constraint dihapus; diganti `take_home_pay` + `carry_forward_debt` | ERD `payroll_items`; PRD US-PAY-05 |
| X2 | Dua skema bertabrakan untuk tabel yang sama | ✔ | Kamus data §3 ditulis ulang agar identik dengan DDL §4 | ERD v1.1 menyeluruh |
| X3 | Kamus data §3 masih dialek MySQL | ✔ | Seluruh tipe dikonversi: `TIMESTAMPTZ`, `NUMERIC`, `BOOLEAN`, `JSONB`; `ON UPDATE` diganti trigger | ERD §0 konvensi, §3, §4, §5.1 |
| X4 | `spatie/laravel-permission` tidak cocok skemanya | ✔ | RBAC pindah ke Spatie; `roles`→`job_roles`; `users.role` dihapus | ERD §3.1.0, §4; PRD §3.2 |
| X5 | Seed "Super Admin" mustahil | ✔ | Seeder membuat ADMIN; Direksi dibuat sendiri | PRD §7.7; DEPLOYMENT_GUIDE §6 |
| X6 | Enum `TERLAMBAT_*` menggantikan `HADIR` → tunjangan hilang | ✔ | `presence_status` dipisah dari `punctuality_status` | ERD `attendance_logs`; PRD US-PAY-05, `KF-PAY-05` |
| X7 | Entitas hantu `payroll_configs`, `item_vendor_histories` | ✔ | Keduanya masuk DDL | ERD §4 |
| X8 | Surat Jalan tidak terhubung Master Pelanggan | ✔ | `customer_id` FK menggantikan teks bebas | ERD `delivery_orders`; PRD US-INV-04 |
| X9 | `idempotency_key` hilang di DDL | ✔ | Ditambahkan ke DDL 4 dokumen + tabel generik | ERD §4; PRD §5.2 |
| X10 | SPK terdaftar di CDM tapi tidak pernah didefinisikan | ✔ | Definisi lengkap di ERD §2, §3, §4 | ERD Domain 4 |

---

## 3. Perubahan yang TIDAK Diambil dari Review (dan alasannya)

| Klaim PM | Alasan tidak diikuti | Tindakan sebenarnya |
| :--- | :--- | :--- |
| "Jadikan `CHECK (stock >= 0)` pagar terakhir" | Sudah ada sejak v1.0 (`chk_stock_non_negative`) | Yang diperbaiki hanya **narasi** PRD §5.2 yang belum menyebutnya |
| "Tipe data uang harus decimal, bukan float" | Sudah `NUMERIC(15,2)` di seluruh skema | Tidak ada perubahan |
| "Master Mitra/Dasbor/Ekspor/Denda tidak punya kriteria penerimaan" | Sudah ada di `USE_CASE_SPECIFICATIONS.md` (UC-INV-02, UC-DASH-01..03, UC-PAY-03) | Hanya menambah rujukan silang di PRD |
| Sales Order penuh di MVP | Keputusan D2: FK pelanggan saja | Ditunda ke Fase 2, cacat skema tetap ditutup |

---

## 4. Sisa Pekerjaan (Belum Ditutup di Revisi Ini)

Item berikut **dicatat tetapi sengaja belum diubah**, karena memerlukan keputusan bisnis atau
merupakan penyempurnaan metrik yang tidak memblokir development:

| Item | Alasan ditunda | Tindakan yang disarankan |
| :--- | :--- | :--- |
| Metrik selisih opname mencampur Meter/Pcs/Buah (D1) | Perlu kesepakatan cara ukur | Ubah ke metrik berbasis nilai (IDR) sebelum go-live |
| North Star vs Primary Metric tumpang tindih (D2) | Butuh keputusan Direksi soal definisi "siklus payroll" | Pisahkan "waktu proses" dan "waktu tunggu approval" |
| DAU 85% untuk semua peran (D4) | Perlu data baseline | Ganti dengan rasio transaksi tercatat di sistem vs kertas |
| Lockout per username+IP (C4) | Perubahan kebijakan keamanan | Evaluasi setelah UAT |
| Estimasi usaha/13 minggu (E8) | Butuh ukuran tim | Isi setelah tim terbentuk |
| Data awal "10–15 kasus, Rp15–25 juta" (D11) | Perlu verifikasi sumber data | Konfirmasi ke pemilik usaha |

---

## 5. Verifikasi Konsistensi

Checklist yang wajib lolos sebelum migration ditulis:

| # | Pemeriksaan | Cara Verifikasi | Status |
| :---: | :--- | :--- | :---: |
| 1 | Setiap tabel di kamus data §3 punya `CREATE TABLE` di §4 | Bandingkan daftar heading §3 vs `grep "^CREATE TABLE"` §4 | ✔ |
| 2 | Setiap kolom di DDL ada di kamus data | Bandingkan per tabel | ✔ |
| 3 | Tidak ada tipe MySQL tersisa | `grep -iE "ON UPDATE CURRENT_TIMESTAMP|BIGINT UNSIGNED|TINYINT|ENUM\("` | ✔ |
| 4 | Setiap FK punya index | Tinjau daftar `CREATE INDEX` | ✔ |
| 5 | Setiap constraint PRD punya padanan DB | Cocokkan NFR-SEC-* dengan §5 ERD | ✔ |
| 6 | Tidak ada peran di luar 6 peran | `grep -ri "super admin"`; cek daftar role | ✔ |
| 7 | Setiap KF yang disebut sprint punya definisi | Cocokkan §8 dengan §4.1 | ✔ |
| 8 | DDL dapat dijalankan di PostgreSQL 16 | Jalankan di container bersih | ⏳ belum diuji |

> **Butir 8 belum dikerjakan** karena project ini masih tahap dokumen (belum ada `composer.json`).
> Saat Sprint 1 dimulai, langkah pertama adalah menjalankan DDL §4 di container PostgreSQL bersih
> dan memperbaiki error yang muncul sebelum menulis migration Laravel.

---

## 6. Traceability Penyesuaian PM Lanjutan (Des 2026)

> Sumber: penyesuaian PM Kepegawaian & Inventori. Dokumen berubah: PRD v1.5 → **v1.6**,
> ERD v1.1 → **v1.2**, use case/activity diagram, README, dan deployment guide.

| # | Keputusan | Implementasi Dokumen |
| :---: | :--- | :--- |
| 1 | Gaji dari jenjang/grade dinamis (Training 450rb, Ujicoba 750rb, Grade D–A) | PRD `KF-PAY-01`, US-PAY-02, §7.7; ERD `salary_levels`, `salary_level_histories`, `employee_salary_histories` |
| 2 | Status kepegawaian hanya label; nominal dari master | PRD US-PAY-02; ERD `employees.employment_status`, `salary_level_id` |
| 3 | Tunjangan hadir Rp10.000/hari | PRD KF-PAY-03/06; ERD `payroll_configs.attendance_allowance_daily` |
| 4 | Lembur Rp10.000/jam flat | PRD KF-PAY-03/06, §5.1; ERD `overtime_rate_per_hour`; pengali dihapus |
| 5 | Tunjangan jabatan PJ/SPV 100rb, staf 50rb, pro-rata | PRD US-PAY-07; ERD `divisions`, `division_allowance_rates`, `job_roles.position_level` |
| 6 | Potongan absen `(gaji/26) + uang harian` | PRD KF-PAY-06, US-PAY-05; ERD `absence_deduction_amount`, `absence_divisor_days` |
| 7 | Sakit 3 hari berturut = 1 hari | PRD US-PAY-05; ERD `absence_weight`, `sick_days_per_penalty` |
| 8 | Custom point override | PRD KF-PAY-05, US-PAY-04; ERD `attendance_logs.custom_point_override/note` |
| 9 | Denda telat tetap poin | PRD KF-PAY-03; ERD `penalty_rules` tetap |
| 10 | Borongan tetap untuk produksi (`CAMPURAN`) | PRD KF-PAY-09, US-PAY-05; ERD `piece_rate_rates`, `payroll_items.piece_rate_*` |
| 11 | Kasbon `CICIL`/`LUNAS` | PRD US-PAY-08; ERD `cash_advances.payment_method`, `settled_at` |
| 12 | RBAC 6 peran (tambah Admin Gudang & Admin Absensi) | PRD §3.2, §7.7; ERD `roles` seeded; README |
| 13 | Admin Absensi hanya kehadiran & lembur | PRD §3.2, KF-PAY-05; use case UC-PAY-05 |
| 14 | Tiga gudang (kain, aksesoris, barang jadi) | PRD KF-INV-01/04/05/08; ERD `warehouses`, `inventory_stocks`, `warehouse_id` |
| 15 | Transfer stok antar gudang | PRD KF-INV-12, US-INV-08; ERD `warehouse_transfers`, `warehouse_transfer_items` |
| 16 | Satuan Pack/Rol/Pcs; Meter tetap dasar kain | PRD US-INV-01; ERD `base_unit`, `item_units` |
| 17 | Maklun = divisi internal (toll manufacturing) | PRD §7.8 #2; ERD `divisions` (`MAKLUN`) |
| 18 | Tunjangan pro-rata hari kerja | PRD US-PAY-07, KF-PAY-06; ERD formula §1.2 |
| 19 | Saldo & low-stock per gudang | PRD KF-DASH-01; ERD `inventory_stocks.reorder_point` |
| 20 | Opname per gudang + delta | PRD US-INV-05; ERD `stock_opnames.warehouse_id` |
