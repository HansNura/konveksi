# Review Balik atas Review PM (Review of the Review)

> Objek: `docs/REVIEW_PRD_Inventory_dan_Penggajian.md` (review PM @Sams, Dec 4 2026)
> Metode: setiap klaim PM diuji silang ke `PRD_Sistem_Operasional_Konveksi.md` v1.4 dan
> `docs/DATABASE_DESIGN_ERD.md` (CDM §1, ERD §2, Kamus Data §3, DDL §4).

---

## 0. Penilaian Umum

Review PM **kuat pada narasi PRD** (payroll, scope, roadmap, metrik) tetapi **buta pada bagian §3–§4
(DATABASE_DESIGN_ERD)**, yang justru memuat cacat paling berat. Beberapa temuan PM sudah benar tetapi
**dinyatakan lebih ringan dari kenyataan**; dua temuan PM **sudah tidak berlaku** karena sudah ada di DDL.

| Aspek | Nilai |
| :--- | :--- |
| Ketepatan temuan naratif PRD | Tinggi — hampir semua klaim terbukti |
| Ketepatan temuan skema DB | Rendah — DDL tidak diperiksa (PM hanya mengaku tidak cek diagram Mermaid) |
| Temuan yang meleset | 2 (check constraint stok, tipe data uang) |
| Temuan yang perlu dinaikkan bobotnya | 3 (SPK, idempotency, Surat Jalan) |
| Temuan besar yang terlewat | 6 (lihat §4) |

---

## 1. Klaim PM yang TERBUKTI

| # | Klaim PM | Bukti di dokumen |
| :--- | :--- | :--- |
| A1 | Tidak ada upah borongan | `KF-PAY-06` (PRD:226) rumus hanya `Pokok + Tunjangan + Lembur − Denda − Kasbon`; `employees` tidak punya kolom tipe pegawai/gaji individual (ERD:582–597) |
| A2 | Aturan hitung denda belum ada tabel keputusan | `penalty_rules` hanya `rule_name, point_deduction, rupiah_per_point` (ERD:1242–1250) — tanpa pemetaan jenis pelanggaran & `effective_date` |
| A3 | Kalender kerja tidak ada | `work_schedules.work_days VARCHAR(50)` saja (ERD:577) — tidak ada tabel libur nasional/cuti |
| A4 | Kasbon hanya angka di rumus | Hanya `cash_advance_deduction` di `payroll_items` (ERD:1280); tidak ada tabel pinjaman/cicilan |
| A6 | Tidak ada `PAID` / bukti bayar | `payroll_status` = DRAFT/SUBMITTED/APPROVED/REJECTED (ERD:944) |
| A8 | Konflik kunci vs reject | PRD:342 "terkunci permanen saat SUBMITTED" × PRD:371 "Reject → kembali DRAFT" |
| B2 | Opname menimpa saldo | `KF-INV-09` `current_stock = stok fisik`; `STOCK_OPNAME_ITEMS` sebenarnya **sudah** menyimpan `system_stock_qty` + `discrepancy_qty` (ERD:431–433) → perbaikan delta murah |
| B5 | Hard block tanpa jalur darurat | PRD:400–409 hanya blokir, tanpa override |
| B6 | Void bisa bikin stok negatif | Tidak ada aturan void atas GR yang sudah terpakai |
| C1 | Admin reset sandi Direksi | RBAC PRD:187 "Admin CRUD akun", tanpa pengecualian akun Direksi |
| C3 | Idempotency key tidak divalidasi | **Terkonfirmasi lebih parah** — lihat §3.3 |
| D | Persona Gudang Android vs layar ≥1024×768 | PRD:171 vs PRD:716 |
| D | API vs Inertia | PRD:294 `/api/v1/auth/login` vs PRD:572 "tanpa REST API terpisah" |
| E | Sprint terbalik | PDF dipakai Sprint 2 (PRD:769) tapi mesin baru Sprint 3; notifikasi Sprint 3 melayani story Sprint 2 |
| E | Tidak ada estimasi usaha | PRD:746–778 tanpa ukuran tim |

---

## 2. Klaim PM yang MELESET / Sudah Beres

| # | Klaim PM | Koreksi |
| :--- | :--- | :--- |
| D | "Jadikan `CHECK (stock >= 0)` pagar terakhir" | **Sudah ada**: `CONSTRAINT chk_stock_non_negative CHECK (current_stock >= 0.00)` (ERD:1010). Yang benar: PRD §5.2 tidak menyebut constraint ini, jadi perlu disinkronkan narasinya — bukan dibuat baru |
| A7 | "tipe data uang harus decimal, bukan float" | **Sudah benar**: seluruh kolom uang `NUMERIC(15,2)` (ERD:1001, 1257–1281). Tidak perlu revisi |
| B1 | "SPK tidak ada sebagai entitas" | Kurang tepat. `SPK_PRODUCTIONS` **terdaftar** di CDM (ERD:49) tetapi **tidak pernah didefinisikan** — tidak ada blok ERD, tidak ada kamus data, tidak ada DDL. Statusnya entitas hantu, bukan tidak ada. Ini lebih buruk: dokumen mengklaim sesuatu yang tidak dipenuhinya |
| B2 | Opname butuh "posting delta" | Betul, tetapi datanya **sudah tersedia** (`system_stock_qty` + `physical_stock_qty` + `discrepancy_qty`). Yang salah hanya keputusan implementasi di `KF-INV-09`, bukan kekurangan skema |

---

## 3. Temuan PM yang Perlu DINAIKKAN Bobotnya

### 3.1 SPK — bukan sekadar "tidak ada", tapi inkonsistensi dokumen
- CDM mendaftar `SPK_PRODUCTIONS` (ERD:49). ERD §2 tidak punya blok entitasnya. Kamus data §3 tidak
  membahasnya. DDL §4 tidak membuatnya.
- `INVENTORY_LEDGER.reference_number` hanya `VARCHAR` berisi "SPK-088" (ERD:834) — tanpa FK.
- Akibat: rekonsiliasi kain keluar vs kemeja jadi **mustahil** secara relasional, bukan hanya belum
  difiturkan. Rujukan PM §B1 tetap berlaku, tetapi harus ditulis: "entitas diklaim di CDM, tidak
  diimplementasikan di PDM/DDL".

### 3.2 Idempotency — bukan "tidak dipakai", tapi **tidak pernah dibuat**
| Lokasi | Status |
| :--- | :--- |
| ERD §2 `PAYROLLS` (ERD:239) | `varchar idempotency_key UK` — ADA |
| Kamus data (ERD:655) | "Unique Key pencegah double submission approve" — ADA |
| **DDL `CREATE TABLE payrolls` (ERD:1252–1268)** | **TIDAK ADA kolom `idempotency_key`** |
| `goods_receipts` (ERD:1067–1077) | **tidak ada kolom idempotency sama sekali** |

Jadi jika migrasi dijalankan dari DDL §4, fitur idempotency **hilang total**. Untuk
Goods Receipt, klik ganda tetap menambah stok dua kali karena tidak ada kunci unik apa pun.

### 3.3 Surat Jalan tidak terhubung ke master pelanggan
`delivery_orders.customer_name VARCHAR(150)` + `customer_phone VARCHAR(30)` sebagai **teks bebas**
(ERD:1093–1094), bukan FK ke `customers`. Jadi bukan hanya "tidak ada Sales Order" seperti kata PM —
Surat Jalan bahkan **tidak terhubung ke Master Pelanggan** yang katanya jadi acuan PRD:415.

---

## 4. Temuan BESAR yang Terlewat PM

### 4.1 [Kritis] DDL melarang gaji negatif — bertentangan dengan PRD
```sql
CONSTRAINT chk_net_salary_non_negative CHECK (net_salary >= 0.00)   -- ERD:1284
```
PRD `US-PAY-05` (PRD:360–364) mewajibkan gaji minus **tetap disimpan** dengan warning merah dan
"saldo hutang periode berikutnya". Constraint ini membuat requirement itu **mustahil dijalankan**.
Tanpa saldo hutang yang tersimpan, aturan "sisa minus jadi kasbon periode depan" kehilangan basis data.
→ Salah satu dari keduanya harus diubah.

### 4.2 [Kritis] Dua skema bertabrakan untuk tabel yang sama
Kamus data §3 dan DDL §4 mendefinisikan `payrolls` dengan nama kolom berbeda:

| Kamus data §3 | DDL §4 |
| :--- | :--- |
| `period_start` / `period_end` | `period_start_date` / `period_end_date` |
| `total_gross_amount` | `total_gross_salary` |
| `submitted_by` / `submitted_at` | `created_by` (tanpa `submitted_at`) |
| `total_employees` | *(tidak ada)* |
| `idempotency_key` | *(tidak ada)* |

Pola sama terjadi pada: `daily_attendances` (kamus) vs `attendance_logs` (DDL); `DISPATCHES` (ERD) vs
`delivery_orders` (DDL); `CUSTOMERS` (kamus) vs `customer_name` teks (DDL).
→ Tidak bisa ditentukan mana sumber kebenaran migrasi. Ini blocker Sprint 1, bukan Sprint 4.

### 4.3 [Kritis] Kamus data §3 masih bertipe MySQL, padahal PostgreSQL 16 sudah diratifikasi
Contoh: `DATETIME ... ON UPDATE CURRENT_TIMESTAMP` (ERD:657), `BIGINT UNSIGNED`, `ENUM(...)`,
`JSON`. Semua ini **tidak valid di PostgreSQL**. DDL §4 benar (`TIMESTAMPTZ`, `BIGSERIAL`, `NUMERIC`).
→ Dokumen v1.4 mengklaim "ratifikasi PostgreSQL 16+" tetapi §3 belum dimigrasikan. Ini
kontradiksi langsung dengan changelog v1.4 (PRD:12).

### 4.4 [Tinggi] `spatie/laravel-permission` tidak cocok dengan skemanya
PRD:549,578 dan README:72 menyatakan RBAC memakai `spatie/laravel-permission`. Tetapi:
- DDL memakai kolom tunggal `users.role user_role` (ERD:955) — satu peran per user, tanpa
  `model_has_roles`/`permissions`.
- Nama tabel `roles` **sudah dipakai untuk jabatan** (Penjahit, Pemotong — ERD:540–551), sehingga
  bertabrakan konsep dengan `roles` milik Spatie.
→ Pilih satu: enum kolom (cukup untuk 3 peran) atau Spatie. Jangan dua-duanya. PM tidak menyentuh ini.

### 4.5 [Tinggi] Seed "Super Admin" mustahil dijalankan
PRD:739 mewajibkan seed akun `Super Admin`. Tetapi `user_role` ENUM hanya
`('ADMIN','GUDANG','DIREKSI')` (ERD:938) — tanpa nilai Super Admin. PM menyebut peran ini "tidak ada
di matriks RBAC" (benar), tetapi implikasi teknisnya lebih keras: **migration seeder akan gagal atau
memaksa Super Admin jadi ADMIN**, yang justru memperkuat celah C1 (Admin bisa approve gaji).

### 4.6 [Tinggi] Enum status kehadiran membuat pegawai telat kehilangan tunjangan hadir
DDL: `attendance_status = ('HADIR','TERLAMBAT_1','TERLAMBAT_2','PULANG_CEPAT','IZIN','SAKIT','ALPA','DINAS_LUAR')` (ERD:945).
Kamus data & PRD hanya: `('HADIR','IZIN','SAKIT','ALPA','DINAS')` (ERD:613, PRD:216).
Karena `TERLAMBAT_1` **menggantikan** `HADIR`, query `WHERE status='HADIR'` untuk menghitung hari hadir
akan **mengecualikan pegawai telat** → tunjangan hadir hilang. Ini mekanisme konkret dari
kekhawatiran A3 PM ("apakah hari terlambat dihitung masuk") — PM benar arahnya, tetapi tidak menemukan
sumbernya ada di ENUM, bukan cuma di prosa.

### 4.7 [Sedang] Entitas hantu lain: `payroll_configs`, `item_vendor_histories`
Keduanya ada di CDM/ERD §2 (ERD:29, 41, 108, 201) dan `payroll_configs` punya blok ERD, tetapi
**tidak ada DDL-nya**. `PAYROLL_CONFIGS` adalah tempat tarif Rp/poin, tunjangan hadir, dan tarif lembur —
tanpa tabel ini, "Master Komponen Gaji" (`KF-PAY-03`) tidak punya tempat penyimpanan di DDL.

---

## 5. Prioritas Revisi Gabungan (PM + review balik)

| Prioritas | Tindakan | Asal | Alasan |
| :---: | :--- | :--- | :--- |
| **P0** | Tetapkan **satu sumber kebenaran skema**: regen §3 dari §4 (atau sebaliknya) | 4.2, 4.3 | Tanpa ini, migration Sprint 1 tidak bisa ditulis |
| **P0** | Ubah §3 ke tipe PostgreSQL asli (`TIMESTAMPTZ`, `NUMERIC`, `BOOLEAN`, tanpa `ON UPDATE`) | 4.3 | Kontradiksi changelog v1.4 |
| **P0** | Putuskan `chk_net_salary_non_negative`: hapus, atau ubah PRD US-PAY-05 + tambah ledger kasbon | 4.1 | Requirement vs constraint saling meniadakan |
| **P0** | Definisikan entitas **SPK** sampai DDL + rekonsiliasi kain/jadi/reject | PM B1, 3.1 | Inti pengendalian kebocoran |
| **P0** | Tutup celah **Admin reset sandi Direksi**; hapus Super Admin atau tambahkan ke enum + matriks | PM C1, 4.5 | Maker-Checker bisa dilewati |
| **P1** | Tambah `idempotency_key` (unique) ke `payrolls` **dan** `goods_receipts` di DDL | PM C3, 3.2 | Klik ganda = stok dobel |
| **P1** | Tambah **upah borongan** (tipe pegawai, tarif per operasi/ukuran, hasil SPK → upah) | PM A1 | Model bisnis konveksi |
| **P1** | Pisahkan status kehadiran: `presence_status` (HADIR/IZIN/…) vs `punctuality` (TELAT/PULANG_CEPAT) | 4.6 | Bug tunjangan hadir |
| **P1** | FK `delivery_orders` → `customers`; tambah tabel Sales Order atau nyatakan eksplisit out-of-scope | PM B7, 3.3 | Surat Jalan tanpa acuan pesanan |
| **P1** | Tambah `payroll_configs` + `item_vendor_histories` ke DDL, atau hapus dari CDM | 4.7 | Entitas hantu |
| **P2** | Opname: posting **delta** + blind count | PM B2 | Data sudah mendukung |
| **P2** | Metode valuasi (moving average/FIFO) + panjang roll aktual + lot warna | PM B3, B4 | Akurasi valuasi |
| **P2** | Kalender kerja + aturan scan tunggal/lintas tengah malam + format tanggal di Column Mapping | PM A3 | Salah hitung Alpa |
| **P2** | Pilih enum `users.role` **atau** `spatie/laravel-permission`, jangan keduanya | 4.4 | Arsitektur RBAC |
| **P2** | Tetapkan owner & target untuk keputusan kebijakan Direksi (poin, tarif lembur, plafon denda) di tabel 7.6 | PM E | Blocker Sprint 3 |
| **P3** | Susun ulang sprint: PDF & notifikasi lebih awal, spike parser CSV, UAT per sprint | PM E | Urutan dependensi terbalik |

---

## 6. Catatan Metodologis untuk PM

1. Review menyatakan "diagram Mermaid dan wireframe tidak diperiksa tampilannya" — tetapi yang
   terlewat bukan **tampilan** diagram, melainkan **isi** §4 DDL. Enam temuan P0 di §4 dokumen ini
   seluruhnya berasal dari sana.
2. Beberapa temuan ditulis sebagai "tidak ada" padahal sebenarnya "dideklarasikan lalu tidak
   diimplementasikan" (SPK, idempotency). Bagi tim engineering perbedaan ini penting: yang kedua
   berarti dokumen **saling bertentangan**, bukan sekadar kurang lengkap.
3. Rekomendasi yang sudah terpenuhi (`CHECK stock >= 0`, `NUMERIC` untuk uang) sebaiknya dihapus dari
   daftar perbaikan dan dipindah ke daftar verifikasi, agar prioritas tidak terbebani.
