# Dokumen Perancangan Data & Entity Relationship Diagram (ERD)
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

| Metadata | Keterangan |
| :--- | :--- |
| **Versi Dokumen** | **1.3** — Fase 2: operasi output SPK & konsumsi kain |
| **Versi Sebelumnya** | 1.2 (Jenjang/Grade, Tunjangan, Kasbon, Tiga Gudang) |
| **Status** | Ready for Migration Authoring |
| **Basis Data** | PostgreSQL 16+ |
| **Tanggal Efektif** | 4 Desember 2026 |
| **Changelog v1.1** | (1) **Satu sumber kebenaran**: kamus data §3 dan DDL §4 kini identik — tidak ada lagi nama kolom ganda. (2) Seluruh tipe data dikonversi dari dialek MySQL ke PostgreSQL asli. (3) **RBAC pindah ke `spatie/laravel-permission`**; tabel `roles` lama menjadi `job_roles`. (4) **Upah borongan masuk MVP**: tipe pegawai, tarif per operasi, dan rekonsiliasi SPK. (5) **Entitas SPK didefinisikan penuh** (`spk_productions`, `spk_items`, `spk_materials`, `spk_returns`, `spk_outputs`). (6) Status kehadiran **dipisah** menjadi kehadiran dan ketepatan waktu. (7) **Opname berbasis delta** dengan blind count. (8) **Idempotency key** benar-benar ada di DDL. (9) `delivery_orders` memakai **FK ke `customers`**. (10) Constraint `net_salary >= 0` dihapus, diganti modul kasbon. (11) Tambah `payroll_configs`, `item_vendor_histories`, `item_lots`, `work_calendars`, `cash_advances`, `document_sequences`. |
| **Changelog v1.2** | Penyesuaian PM (Des 2026). **(1) Gaji dari jenjang/grade dinamis**: `salary_levels`, `salary_level_histories`, `employee_salary_histories`; `job_role_salary_histories` dihapus. **(2) Divisi & tunjangan jabatan**: `divisions`, `division_allowance_rates`. **(3) Tiga gudang + saldo per gudang**: `warehouses`, `inventory_stocks`, `warehouse_transfers`, `warehouse_transfer_items`; `current_stock` dihapus dari `inventory_items`. **(4) Kasbon dua metode** (`CICIL`/`LUNAS`). **(5) Kehadiran**: `absence_weight`, custom point override. **(6) Payroll**: snapshot jenjang/grade, tunjangan jabatan, potongan absen. **(7) Satuan Pack** dan kolom `warehouse_id` pada mutasi/GR/SPK/pengiriman/opname. |
| **Changelog v1.3** | Fase 2 (Des 2026). **(1) `spk_outputs.operation`** (`POTONG/JAHIT/FINISHING/QC`) untuk upah borongan per operasi; hanya `JAHIT` menambah stok barang jadi. **(2) `spk_productions.standard_consumption_meter`** default 2,5 m/pcs, dapat dioverride per SPK untuk rekonsiliasi. |

> **Catatan bagi pembaca:** §3 (kamus data) adalah **referensi lengkap** setiap kolom. §2 (ERD Mermaid)
> hanya menampilkan kolom kunci dan kolom bisnis utama agar diagram terbaca; ketiadaan sebuah kolom di
> §2 bukan berarti kolom tersebut tidak ada. §4 (DDL) adalah **artefak yang dieksekusi** dan wajib
> konsisten dengan §3.

---

## 0. Konvensi Penamaan & Aturan Tipe Data

| Aspek | Aturan |
| :--- | :--- |
| **Nama tabel** | `snake_case`, plural (`employees`, `purchase_orders`) |
| **Nama kolom** | `snake_case`, singular (`employee_id`, `base_salary`) |
| **Primary Key** | `id BIGSERIAL PRIMARY KEY` |
| **Foreign Key** | `<entity>_id BIGINT REFERENCES ...`; wajib berindeks |
| **Uang (nominal rupiah)** | `NUMERIC(15,2)` — **dilarang** `FLOAT`/`DOUBLE` |
| **Tarif & rasio** | `NUMERIC(12,4)` agar presisi konversi satuan terjaga |
| **Kuantitas stok** | `NUMERIC(12,2)`, selalu dalam **Satuan Dasar** |
| **Waktu** | `TIMESTAMPTZ` (bukan `DATETIME`, bukan `TIMESTAMP`) |
| **Tanggal** | `DATE` |
| **Boolean** | `BOOLEAN`, **dilarang** `TINYINT(1)` |
| **JSON** | `JSONB` + indeks GIN bila difilter |
| **Enumerasi** | `CREATE TYPE ... AS ENUM` PostgreSQL, bukan `ENUM(...)` inline MySQL |
| **Audit kolom** | `created_at`, `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| **Soft delete** | `deleted_at TIMESTAMPTZ NULL` pada tabel master |
| **Timestamp update** | Memakai **trigger** `set_updated_at()`, **bukan** `ON UPDATE CURRENT_TIMESTAMP` |

---

## 1. Perancangan Data Konseptual (*Conceptual Data Model*)

### 1.1 Identifikasi Entitas Utama per Modul

```
[Domain 1: Keamanan, RBAC, Idempotensi & Jejak Audit]
├── USERS                  (Akun login: nama, sandi, status kunci)
├── ROLES                  (Peran sistem Spatie: ADMIN, GUDANG, DIREKSI, MANDOR)
├── PERMISSIONS            (Hak akses granular Spatie)
├── MODEL_HAS_ROLES        (Pivot user ↔ peran)
├── MODEL_HAS_PERMISSIONS  (Pivot user ↔ hak akses langsung)
├── ROLE_HAS_PERMISSIONS   (Pivot peran ↔ hak akses)
├── IDEMPOTENCY_KEYS       (Kunci unik pencegah double-submit seluruh transaksi)
├── AUDIT_TRAIL_LOGS       (Log append-only setiap mutasi data)
└── NOTIFICATIONS          (Notifikasi lencana in-app)

[Domain 2: Kepegawaian, Presensi & Penggajian Dinamis]
├── DIVISIONS                    (Master divisi: Lane, Cutting, Persiapan, Maklun, Finishing)
├── JOB_ROLES                    (Master jabatan: Penjahit, Pemotong, Finisher; level PJ/SPV/Staf)
├── SALARY_LEVELS                (Master jenjang & grade: Training, Ujicoba, Grade A–D)
├── SALARY_LEVEL_HISTORIES       (Riwayat nominal jenjang/grade per tanggal efektif)
├── EMPLOYEE_SALARY_HISTORIES    (Riwayat jenjang/grade & status kepegawaian per pegawai)
├── DIVISION_ALLOWANCE_RATES     (Tarif tunjangan jabatan per divisi × level)
├── WORK_SCHEDULES               (Jam kerja, toleransi, hari aktif)
├── WORK_CALENDARS               (Kalender libur nasional & cuti bersama)
├── EMPLOYEES                    (Profil pegawai: NIP, PIN, skema bayar, jenjang/grade)
├── PENALTY_RULES                (Tabel keputusan jenis pelanggaran → bobot poin)
├── PAYROLL_CONFIGS              (Parameter tarif: Rp/poin, tunjangan harian, lembur flat, pembagi absen)
├── PIECE_RATE_RATES             (Tarif borongan per operasi × model × ukuran)
├── ATTENDANCE_LOGS              (Rekap kehadiran harian: scan, status, poin, lembur, absen)
├── UNMAPPED_ATTENDANCE_LOGS     (Scan dari PIN yang belum terpetakan)
├── CASH_ADVANCES                (Header kasbon: plafon, metode cicil/lunas/manual, saldo cache)
├── CASH_ADVANCE_MUTATIONS       (Buku mutasi append-only: koreksi, pembayaran, potongan payroll)
├── PAYROLLS                     (Header draf gaji + status otorisasi Direksi)
└── PAYROLL_ITEMS                (Rincian upah, tunjangan, denda, kasbon, piece-rate)

[Domain 3: Inventori, Multi-Satuan & Pengadaan Bahan]
├── ITEM_CATEGORIES        (Bahan Baku Kain, Aksesoris, Barang Jadi)
├── WAREHOUSES             (Gudang Kain, Aksesoris, Barang Jadi)
├── INVENTORY_ITEMS        (Katalog SKU, varian warna/ukuran, harga dasar)
├── INVENTORY_STOCKS       (Saldo & avg_cost per barang × gudang)
├── ITEM_UNITS             (Konversi multi-satuan: Roll, Pack, Lusin → Satuan Dasar)
├── ITEM_LOTS              (Lot/celup + panjang roll aktual per gudang)
├── ITEM_VENDOR_HISTORIES  (Riwayat harga beli terakhir per vendor)
├── VENDORS                (Master pemasok bahan baku)
├── CUSTOMERS              (Master pelanggan pemesan kemeja)
├── PURCHASE_ORDERS        (Header PO + status persetujuan Direksi)
├── PURCHASE_ORDER_ITEMS   (Rincian kuantitas & harga pesanan)
├── GOODS_RECEIPTS         (Header penerimaan fisik per gudang)
├── GOODS_RECEIPT_ITEMS    (Rincian kuantitas diterima + harga aktual)
└── INVENTORY_LEDGER       (Buku besar mutasi per gudang: masuk, keluar, saldo)

[Domain 4: Produksi (SPK), Logistik & Penyesuaian Stok]
├── SPK_PRODUCTIONS        (Surat Perintah Kerja: model, target, penjahit, tenggat)
├── SPK_ITEMS              (Target pcs per SKU kemeja × ukuran)
├── SPK_MATERIALS          (Kain yang dialokasikan/dikeluarkan untuk SPK)
├── SPK_RETURNS            (Sisa kain yang dikembalikan ke gudang)
├── SPK_OUTPUTS            (Hasil jahit masuk gudang: good + reject per ukuran)
├── WAREHOUSE_TRANSFERS    (Header transfer stok antar gudang)
├── WAREHOUSE_TRANSFER_ITEMS (Rincian item transfer)
├── DELIVERY_ORDERS        (Header Surat Jalan, FK ke customers)
├── DELIVERY_ORDER_ITEMS   (Rincian kemeja terkirim per SKU × ukuran)
├── STOCK_OPNAMES          (Header sesi opname per gudang + otorisasi Direksi)
├── STOCK_OPNAME_ITEMS     (Snapshot sistem vs fisik, selisih, valuasi)
└── VOID_TRANSACTIONS      (Pembatalan transaksi ≤ 24 jam dengan jurnal balik)

[Domain 5: Utilitas]
└── DOCUMENT_SEQUENCES     (Penomoran dokumen atomik: PO, GR, SJ, SPK, OPN, PR)
```

### 1.2 Aturan Bisnis & Kardinalitas Relasi

**A. Keamanan & RBAC (Spatie)**
1. 1 `USERS` memiliki banyak peran via `MODEL_HAS_ROLES` ($N : M$).
2. Peran sistem yang di-seed: `ADMIN`, `ADMIN_GUDANG`, `ADMIN_ABSENSI`, `GUDANG`, `MANDOR`, `DIREKSI`.
3. **Aturan penegakan:** akun ber-peran `DIREKSI` **tidak boleh** dibuat, dinonaktifkan, atau
   direset sandinya oleh pengguna ber-peran `ADMIN`. Penegakan lewat `Policy`, bukan tabel.
4. `JOB_ROLES` (jabatan kerja) **terpisah total** dari `ROLES` (peran sistem Spatie).

**B. Kepegawaian & Penggajian**
5. 1 `DIVISIONS` memiliki banyak `JOB_ROLES` ($1 : N$); 1 `JOB_ROLES` memiliki banyak `EMPLOYEES` ($1 : N$).
   `JOB_ROLES.position_level` = `PJ_SPV` atau `STAFF`.
5a. **Jenjang & grade** adalah master data dinamis: `SALARY_LEVELS` (`level_type` = `STAGE`/`GRADE`)
   dengan nominal di `SALARY_LEVEL_HISTORIES` bertanggal efektif. Nominal dapat diedit/ditambah tanpa ubah kode.
5b. 1 `EMPLOYEES` memiliki banyak `EMPLOYEE_SALARY_HISTORIES`; status kepegawaian
   (`TRAINING`/`UJICOBA`/`LANJUTAN`) hanya label, nominal tetap dari salary level.
5c. 1 `DIVISIONS` × `position_level` memiliki banyak `DIVISION_ALLOWANCE_RATES`
   (PJ/SPV Rp100.000; Staf Rp50.000 per bulan, pro-rata hari kerja).
6. 1 `WORK_SCHEDULES` ditautkan ke banyak `EMPLOYEES` ($1 : N$).
7. 1 `EMPLOYEES` memiliki banyak `ATTENDANCE_LOGS`, `PAYROLL_ITEMS`, dan `CASH_ADVANCES` ($1 : N$).
8. 1 `PAYROLLS` memiliki banyak `PAYROLL_ITEMS` ($1 : N$); kombinasi (`payroll_id`, `employee_id`) unik.
9. Tarif gaji yang dipakai kalkulasi = baris `SALARY_LEVEL_HISTORIES` dengan
   `effective_date` **terbesar** yang $\le$ `period_end` untuk `salary_level_id` pegawai pada periode itu.
10. `EMPLOYEES.pay_scheme` menentukan komponen mana yang dihitung: `BULANAN` (pokok + tunjangan +
    lembur), `HARIAN` (hari × tarif harian), `BORONGAN` (Σ pcs × tarif operasi), `CAMPURAN` (pokok
    grade + borongan).
11. **Aturan hari hadir:** tunjangan hadir = `HADIR × Rp10.000`. `punctuality_status` **tidak**
    memengaruhi kehadiran — pegawai terlambat tetap berhak tunjangan hadir.
11a. **Potongan absen** = `hari_absen_efektif × ((gaji_pokok / 26) + Rp10.000)`.
    `hari_absen_efektif` = ALPA + IZIN + Σ `ceil(sakit_berturut / 3)`; Alpa & Izin penuh, Sakit 3 hari
    berturut dihitung 1 hari.
11b. `ATTENDANCE_LOGS.absence_weight` menyimpan hasil hari efektif; `custom_point_override`
    menggantikan formula untuk baris tersebut dan wajib `custom_point_note`.
11c. Lembur = `jam_terverifikasi × Rp10.000` (flat); pengali 1,5×/2× tidak dipakai lagi.
11d. Tunjangan jabatan = `rate divisi/level × (hari kerja aktif / hari kerja periode)`.
12. Tanggal pada `WORK_CALENDARS` berstatus `LIBUR` **tidak** dievaluasi sebagai `ALPA`.

**C. Produksi (SPK) & Rekonsiliasi Kain**
13. 1 `SPK_PRODUCTIONS` memiliki banyak `SPK_ITEMS`, `SPK_MATERIALS`, `SPK_RETURNS`, `SPK_OUTPUTS` ($1 : N$).
14. **Persamaan rekonsiliasi SPK (wajib dievaluasi sistem):**
    $$\text{Selisih} = \sum \text{SPK\_MATERIALS} - \sum \text{SPK\_RETURNS} - \sum (\text{SPK\_OUTPUTS.good} + \text{SPK\_OUTPUTS.reject}) \times \text{konsumsi\_standar}$$
    Selisih $\neq 0$ memicu penandaan SPK bermasalah pada dasbor Direksi.
15. Penutupan SPK hanya boleh dilakukan bila seluruh output dan retur telah tercatat.
16. Upah borongan per pegawai = $\sum (\text{SPK\_OUTPUTS.good} \times \text{PIECE\_RATE\_RATES.rate})$
    dikurangi potongan reject.

**D. Multi-Satuan, Gudang & Ledger**
17. Saldo stok selalu dalam Satuan Dasar (`base_unit`) dan disimpan **per gudang** di
    `INVENTORY_STOCKS`; `ITEM_UNITS.conversion_ratio` adalah pengali ke dasar.
18. 1 `INVENTORY_ITEMS` memiliki banyak `ITEM_UNITS`, `ITEM_LOTS`, dan `INVENTORY_STOCKS` ($1 : N$).
19. Setiap mutasi **wajib** menghasilkan 1 baris `INVENTORY_LEDGER` berisi `warehouse_id` dan `balance_after` gudang.
20. `INVENTORY_LEDGER` tidak memakai FK ke tabel transaksi; relasi memakai
    `reference_type` + `reference_id` agar dapat menampung semua jenis dokumen.
21. Void **tidak menghapus** baris: dibuat baris `VOID_REVERSAL` baru, baris asal ditandai.
21a. Transfer antar gudang menulis pasangan `TRANSFER_OUT` dan `TRANSFER_IN`; saldo asal tidak boleh negatif.

**E. Pengadaan & Logistik**
22. 1 `VENDORS` → banyak `PURCHASE_ORDERS`; 1 `PURCHASE_ORDERS` → banyak `governs` `PURCHASE_ORDER_ITEMS`.
23. 1 `PURCHASE_ORDERS` dapat memiliki banyak `GOODS_RECEIPTS` (partial receipt); setiap GR menunjuk `warehouse_id`.
24. 1 `CUSTOMERS` → banyak `DELIVERY_ORDERS` ($1 : N$). **Surat Jalan wajib merujuk Master Pelanggan.**
25. 1 `DELIVERY_ORDERS` → banyak `DELIVERY_ORDER_ITEMS`; pengiriman mengambil saldo gudang barang jadi.

**F. Stock Opname**
26. 1 `STOCK_OPNAMES` → banyak `STOCK_OPNAME_ITEMS`; 1 sesi opname terikat satu `warehouse_id`.
27. Approval opname menerapkan **delta** pada gudang sesi, bukan penimpaan:
    `inventory_stocks.qty = qty + (physical_stock_qty − system_stock_qty)`.
28. `system_stock_qty` adalah **snapshot** saat cacah dimulai (`snapshot_at`), bukan stok saat approval.
29. Penghitung lapangan memakai **blind count**: `system_stock_qty` tidak ditampilkan di UI Gudang.

---

## 2. Perancangan Fisikal (*Physical Data Model / Visual ERD*)

```mermaid
erDiagram
    %% ===== DOMAIN 1: AUTH, RBAC & AUDIT =====
    USERS ||--o{ MODEL_HAS_ROLES : "memiliki"
    ROLES ||--o{ MODEL_HAS_ROLES : "diberikan ke"
    ROLES ||--o{ ROLE_HAS_PERMISSIONS : "memuat"
    PERMISSIONS ||--o{ ROLE_HAS_PERMISSIONS : "dimiliki"
    USERS ||--o{ MODEL_HAS_PERMISSIONS : "akses langsung"
    USERS ||--o{ AUDIT_TRAIL_LOGS : "mencatat"
    USERS ||--o{ NOTIFICATIONS : "menerima"

    %% ===== DOMAIN 2: PAYROLL =====
    DIVISIONS ||--o{ JOB_ROLES : "mengelompokkan"
    JOB_ROLES ||--o{ EMPLOYEES : "diisi"
    SALARY_LEVELS ||--o{ SALARY_LEVEL_HISTORIES : "riwayat nominal"
    SALARY_LEVELS ||--o{ EMPLOYEES : "gaji berlaku"
    EMPLOYEES ||--o{ EMPLOYEE_SALARY_HISTORIES : "riwayat jenjang"
    DIVISIONS ||--o{ DIVISION_ALLOWANCE_RATES : "tarif tunjangan"
    WORK_SCHEDULES ||--o{ EMPLOYEES : "dijadwalkan"
    EMPLOYEES ||--o{ ATTENDANCE_LOGS : "rekap harian"
    EMPLOYEES ||--o{ PAYROLL_ITEMS : "menerima upah"
    EMPLOYEES ||--o{ CASH_ADVANCES : "mengajukan kasbon"
    CASH_ADVANCES ||--o{ CASH_ADVANCE_MUTATIONS : "buku mutasi"
    PAYROLLS ||--o{ PAYROLL_ITEMS : "merinci"
    PIECE_RATE_RATES ||--o{ PAYROLL_ITEMS : "menghasilkan upah"

    %% ===== DOMAIN 3: INVENTORY & PURCHASING =====
    ITEM_CATEGORIES ||--o{ INVENTORY_ITEMS : "mengelompokkan"
    WAREHOUSES ||--o{ INVENTORY_STOCKS : "menyimpan saldo"
    INVENTORY_ITEMS ||--o{ INVENTORY_STOCKS : "saldo per gudang"
    INVENTORY_ITEMS ||--o{ ITEM_UNITS : "konversi satuan"
    INVENTORY_ITEMS ||--o{ ITEM_LOTS : "memiliki lot"
    WAREHOUSES ||--o{ ITEM_LOTS : "menyimpan lot"
    INVENTORY_ITEMS ||--o{ ITEM_VENDOR_HISTORIES : "histori harga"
    VENDORS ||--o{ ITEM_VENDOR_HISTORIES : "memasok"
    VENDORS ||--o{ PURCHASE_ORDERS : "menerima PO"
    PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : "berisi"
    INVENTORY_ITEMS ||--o{ PURCHASE_ORDER_ITEMS : "dipesan"
    PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : "diterima via"
    WAREHOUSES ||--o{ GOODS_RECEIPTS : "tujuan terima"
    GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : "berisi"
    GOODS_RECEIPT_ITEMS ||--o{ ITEM_LOTS : "membentuk lot"
    INVENTORY_ITEMS ||--o{ INVENTORY_LEDGER : "mutasi stok"
    WAREHOUSES ||--o{ INVENTORY_LEDGER : "mutasi gudang"

    %% ===== DOMAIN 4: PRODUKSI & LOGISTIK =====
    CUSTOMERS ||--o{ DELIVERY_ORDERS : "menerima kiriman"
    WAREHOUSES ||--o{ DELIVERY_ORDERS : "gudang kirim"
    DELIVERY_ORDERS ||--o{ DELIVERY_ORDER_ITEMS : "berisi"
    SPK_PRODUCTIONS ||--o{ SPK_ITEMS : "menargetkan"
    SPK_PRODUCTIONS ||--o{ SPK_MATERIALS : "mengeluarkan kain"
    SPK_PRODUCTIONS ||--o{ SPK_RETURNS : "menerima sisa"
    SPK_PRODUCTIONS ||--o{ SPK_OUTPUTS : "menghasilkan"
    WAREHOUSES ||--o{ SPK_MATERIALS : "asal kain"
    WAREHOUSES ||--o{ SPK_RETURNS : "terima sisa"
    WAREHOUSES ||--o{ SPK_OUTPUTS : "terima hasil"
    EMPLOYEES ||--o{ SPK_PRODUCTIONS : "mengerjakan"
    INVENTORY_ITEMS ||--o{ SPK_MATERIALS : "bahan dipakai"
    WAREHOUSES ||--o{ WAREHOUSE_TRANSFERS : "asal tujuan"
    WAREHOUSE_TRANSFERS ||--o{ WAREHOUSE_TRANSFER_ITEMS : "berisi"
    WAREHOUSES ||--o{ STOCK_OPNAMES : "opname gudang"
    STOCK_OPNAMES ||--o{ STOCK_OPNAME_ITEMS : "memuat baris"
    INVENTORY_ITEMS ||--o{ STOCK_OPNAME_ITEMS : "diperiksa"
    INVENTORY_LEDGER ||--o| VOID_TRANSACTIONS : "dibatalkan"

    USERS {
        bigint id PK
        varchar username UK
        varchar password_hash
        varchar full_name
        boolean is_active
        int failed_login_attempts
        timestamptz locked_until
        boolean must_change_password
    }

    ROLES {
        bigint id PK
        varchar name UK "ADMIN ADMIN_GUDANG ADMIN_ABSENSI GUDANG MANDOR DIREKSI"
        varchar guard_name
    }

    PERMISSIONS {
        bigint id PK
        varchar name UK
        varchar guard_name
    }

    AUDIT_TRAIL_LOGS {
        bigint id PK
        bigint user_id FK
        varchar action
        varchar module
        varchar record_id
        jsonb old_values
        jsonb new_values
        varchar ip_address
        timestamptz created_at
    }

    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        varchar title
        text message
        varchar link_url
        boolean is_read
    }

    DIVISIONS {
        bigint id PK
        varchar code UK "LANE CUTTING PERSIAPAN MAKLUN FINISHING"
        varchar name
        boolean is_active
    }

    JOB_ROLES {
        bigint id PK
        varchar name UK "Penjahit Pemotong Finisher"
        bigint division_id FK
        varchar position_level "PJ_SPV STAFF"
        boolean is_active
    }

    SALARY_LEVELS {
        bigint id PK
        varchar code UK "TRAINING UJICOBA GRADE_D GRADE_C GRADE_B GRADE_A"
        varchar name
        varchar level_type "STAGE GRADE"
        int sort_order
        boolean is_active
    }

    SALARY_LEVEL_HISTORIES {
        bigint id PK
        bigint salary_level_id FK
        numeric monthly_amount "NUMERIC(15,2)"
        date effective_date
        bigint created_by FK
    }

    EMPLOYEE_SALARY_HISTORIES {
        bigint id PK
        bigint employee_id FK
        bigint salary_level_id FK
        varchar employment_status "TRAINING UJICOBA LANJUTAN"
        date effective_date
        bigint created_by FK
    }

    DIVISION_ALLOWANCE_RATES {
        bigint id PK
        bigint division_id FK
        varchar position_level "PJ_SPV STAFF"
        numeric monthly_amount "NUMERIC(15,2)"
        date effective_date
        bigint created_by FK
    }

    WORK_SCHEDULES {
        bigint id PK
        varchar name
        time standard_in_time
        time standard_out_time
        int grace_period_minutes
        jsonb active_days
    }

    WORK_CALENDARS {
        bigint id PK
        date calendar_date UK
        varchar name
        varchar day_type "LIBUR CUTI_BERSAMA KERJA"
    }

    EMPLOYEES {
        bigint id PK
        varchar nip UK
        varchar full_name
        bigint job_role_id FK
        bigint work_schedule_id FK
        bigint salary_level_id FK
        varchar employment_status "TRAINING UJICOBA LANJUTAN"
        varchar fingerprint_pin UK
        varchar pay_scheme "BULANAN HARIAN BORONGAN CAMPURAN"
        numeric individual_base_salary
        numeric daily_rate
        date hire_date
        date termination_date
    }

    PENALTY_RULES {
        bigint id PK
        varchar violation_code UK
        varchar violation_name
        numeric point_value
        varchar applies_to "KETERLAMBATAN ALPA_IZIN"
        date effective_date
    }

    PAYROLL_CONFIGS {
        bigint id PK
        varchar config_key UK
        numeric config_value
        varchar value_type "MONEY INT PERCENT"
        date effective_date
    }

    PIECE_RATE_RATES {
        bigint id PK
        varchar name
        varchar operation "POTONG JAHIT FINISHING QC"
        bigint item_id FK
        varchar size
        numeric rate_per_pcs
        date effective_date
    }

    ATTENDANCE_LOGS {
        bigint id PK
        bigint employee_id FK
        date log_date
        timestamptz scan_in
        timestamptz scan_out
        varchar presence_status "HADIR IZIN SAKIT DINAS_LUAR ALPA"
        varchar punctuality_status "TEPAT_TERLAMBAT1_TERLAMBAT2_PULANG_CEPAT"
        int late_minutes
        numeric penalty_points
        numeric overtime_hours
        numeric absence_weight
        numeric custom_point_override
        boolean is_inferred
        boolean is_locked
    }

    CASH_ADVANCES {
        bigint id PK
        bigint employee_id FK
        numeric principal_amount
        numeric installment_amount
        numeric outstanding_balance
        varchar payment_method "CICIL LUNAS"
        varchar status "ACTIVE PAID WRITTEN_OFF"
        date started_at
        date settled_at
    }

    PAYROLLS {
        bigint id PK
        varchar payroll_number UK
        date period_start
        date period_end
        int total_employees
        numeric total_gross_amount
        numeric total_deduction_amount
        numeric total_net_amount
        varchar status "DRAFT SUBMITTED APPROVED REJECTED PAID"
        bigint submitted_by FK
        bigint approved_by FK
        varchar idempotency_key UK
    }

    PAYROLL_ITEMS {
        bigint id PK
        bigint payroll_id FK
        bigint employee_id FK
        varchar salary_level_code_snapshot
        varchar employment_status_snapshot
        int attendance_days
        numeric base_salary
        numeric daily_allowance_amount
        numeric overtime_amount
        numeric position_allowance_amount
        numeric piece_rate_pcs
        numeric piece_rate_amount
        numeric absence_days_effective
        numeric absence_deduction_amount
        numeric sick_days_raw
        numeric penalty_deduction_amount
        numeric cash_advance_deduction
        numeric net_salary
        numeric take_home_pay
        numeric carry_forward_debt
    }

    ITEM_CATEGORIES {
        bigint id PK
        varchar code UK
        varchar name
    }

    INVENTORY_ITEMS {
        bigint id PK
        varchar sku UK
        varchar name
        bigint category_id FK
        varchar color
        varchar size
        numeric last_purchase_price
        numeric avg_cost
        numeric sale_price
        varchar base_unit "METER PCS BUAH KG PACK"
        numeric reorder_point
        varchar valuation_method "MOVING_AVERAGE FIFO"
        boolean is_active
    }

    WAREHOUSES {
        bigint id PK
        varchar code UK "KAIN AKSESORIS BARANG_JADI"
        varchar name
        varchar warehouse_type "KAIN AKSESORIS BARANG_JADI"
        boolean is_active
    }

    INVENTORY_STOCKS {
        bigint id PK
        bigint warehouse_id FK
        bigint item_id FK
        numeric qty
        numeric avg_cost
        numeric reorder_point
    }

    ITEM_UNITS {
        bigint id PK
        bigint item_id FK
        varchar unit_name
        numeric conversion_ratio
        boolean is_purchase_unit
    }

    ITEM_LOTS {
        bigint id PK
        bigint item_id FK
        bigint warehouse_id FK
        bigint goods_receipt_item_id FK
        varchar lot_number
        varchar color_lot
        numeric actual_length
        numeric remaining_qty
    }

    ITEM_VENDOR_HISTORIES {
        bigint id PK
        bigint item_id FK
        bigint vendor_id FK
        bigint purchase_order_id FK
        numeric unit_price
        date price_date
    }

    VENDORS {
        bigint id PK
        varchar code UK
        varchar name
        varchar pic_name
        varchar payment_terms
        boolean is_active
    }

    CUSTOMERS {
        bigint id PK
        varchar code UK
        varchar name
        varchar pic_name
        text shipping_address
        boolean is_active
    }

    PURCHASE_ORDERS {
        bigint id PK
        varchar po_number UK
        bigint vendor_id FK
        date order_date
        date expected_delivery_date
        varchar status "ORDERED APPROVED PARTIALLY_RECEIVED COMPLETED CANCELLED"
        numeric total_amount
        bigint approved_by FK
    }

    PURCHASE_ORDER_ITEMS {
        bigint id PK
        bigint purchase_order_id FK
        bigint item_id FK
        varchar unit_name
        numeric ordered_qty
        numeric received_qty
        numeric ordered_qty_base
        numeric unit_price
    }

    GOODS_RECEIPTS {
        bigint id PK
        varchar gr_number UK
        bigint purchase_order_id FK
        bigint warehouse_id FK
        date receipt_date
        bigint received_by FK
        varchar idempotency_key UK
    }

    GOODS_RECEIPT_ITEMS {
        bigint id PK
        bigint goods_receipt_id FK
        bigint po_item_id FK
        bigint item_id FK
        numeric received_qty
        numeric conversion_ratio
        numeric base_qty
        numeric unit_price
    }

    INVENTORY_LEDGER {
        bigint id PK
        bigint item_id FK
        bigint warehouse_id FK
        varchar transaction_type
        varchar reference_type
        bigint reference_id
        varchar reference_number
        numeric qty_in
        numeric qty_out
        numeric balance_after
        numeric unit_cost
        bigint created_by FK
    }

    SPK_PRODUCTIONS {
        bigint id PK
        varchar spk_number UK
        varchar model_name
        int target_pcs_total
        bigint tailor_employee_id FK
        date issued_date
        date deadline_date
        varchar status "DRAFT RELEASED IN_PROGRESS COMPLETED CLOSED CANCELLED"
        bigint created_by FK
    }

    SPK_ITEMS {
        bigint id PK
        bigint spk_production_id FK
        bigint item_id FK
        varchar size
        int target_pcs
        int produced_good_pcs
        int reject_pcs
    }

    SPK_MATERIALS {
        bigint id PK
        bigint spk_production_id FK
        bigint item_id FK
        bigint warehouse_id FK
        numeric qty_issued_base
        timestamptz issued_at
        bigint issued_by FK
    }

    SPK_RETURNS {
        bigint id PK
        bigint spk_production_id FK
        bigint item_id FK
        bigint warehouse_id FK
        numeric qty_returned_base
        varchar condition "BAIK CACAT"
        timestamptz returned_at
        bigint received_by FK
    }

    SPK_OUTPUTS {
        bigint id PK
        bigint spk_production_id FK
        bigint spk_item_id FK
        bigint item_id FK
        bigint warehouse_id FK
        varchar size
        int qty_good
        int qty_reject
        timestamptz recorded_at
        bigint recorded_by FK
    }

    DELIVERY_ORDERS {
        bigint id PK
        varchar do_number UK
        bigint customer_id FK
        bigint warehouse_id FK
        date delivery_date
        varchar expedition_name
        varchar vehicle_plate_number
        varchar status "PREPARED IN_TRANSIT DELIVERED RETURNED"
        varchar idempotency_key UK
    }

    WAREHOUSE_TRANSFERS {
        bigint id PK
        varchar transfer_number UK
        bigint from_warehouse_id FK
        bigint to_warehouse_id FK
        date transfer_date
        varchar status "COMPLETED CANCELLED"
        varchar idempotency_key UK
        bigint created_by FK
    }

    WAREHOUSE_TRANSFER_ITEMS {
        bigint id PK
        bigint warehouse_transfer_id FK
        bigint item_id FK
        bigint lot_id FK
        numeric qty
    }

    DELIVERY_ORDER_ITEMS {
        bigint id PK
        bigint delivery_order_id FK
        bigint item_id FK
        varchar size
        numeric shipped_qty
    }

    STOCK_OPNAMES {
        bigint id PK
        varchar opname_number UK
        bigint warehouse_id FK
        date opname_date
        varchar status "DRAFT WAITING_APPROVAL APPROVED REJECTED"
        numeric total_discrepancy_valuation
        bigint conducted_by FK
        bigint approved_by FK
        varchar idempotency_key UK
    }

    STOCK_OPNAME_ITEMS {
        bigint id PK
        bigint stock_opname_id FK
        bigint item_id FK
        numeric system_stock_qty
        timestamptz snapshot_at
        numeric physical_stock_qty
        numeric discrepancy_qty
        varchar reason "SUSUT CACAT RUSAK HILANG KOREKSI"
        numeric unit_cost
        numeric discrepancy_valuation
    }

    VOID_TRANSACTIONS {
        bigint id PK
        bigint original_ledger_id FK
        bigint reversal_ledger_id FK
        text reason
        bigint voided_by FK
    }

    DOCUMENT_SEQUENCES {
        bigint id PK
        varchar doc_type UK
        varchar period_key UK
        bigint last_number
    }
```

---

## 3. Kamus Data & Spesifikasi Struktur Tabel Fisik (*Data Dictionary*)

### 3.1 Domain Keamanan, RBAC, Idempotensi & Audit

#### 3.1.0 Tabel RBAC Spatie (dibuat oleh migration paket, bukan migration proyek)

`roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions` mengikuti
skema resmi `spatie/laravel-permission` v6. Proyek **tidak** menulis ulang tabel ini; cukup menjalankan
`php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"` lalu `migrate`.

- **`roles`**: `id`, `name` (UK per `guard_name`), `guard_name`, `created_at`, `updated_at`.
  Seeded: `ADMIN`, `ADMIN_GUDANG`, `ADMIN_ABSENSI`, `GUDANG`, `MANDOR`, `DIREKSI`.
- **`permissions`**: `id`, `name` (UK per `guard_name`), `guard_name`, timestamps.
- **`model_has_roles`**: `role_id`, `model_type`, `model_id` — PK gabungan ketiganya.
- **`model_has_permissions`**: `permission_id`, `model_type`, `model_id` — PK gabungan ketiganya.
- **`role_has_permissions`**: `permission_id`, `role_id` — PK gabungan.

> **Migrasi dari v1.0:** kolom `users.role` **dihapus**. Seluruh pemeriksaan peran memakai
> `$user->hasRole('DIREKSI')`. Tabel jabatan kerja v1.0 (`roles`) diganti nama menjadi `job_roles`
> agar tidak bertabrakan dengan `roles` milik Spatie.

#### 1. Tabel `users`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `username` | VARCHAR(50) | NO | **UK**, ID login tanpa spasi |
| `password_hash` | VARCHAR(255) | NO | Hash Bcrypt cost ≥ 12 / Argon2id |
| `full_name` | VARCHAR(100) | NO | Nama lengkap |
| `email` | VARCHAR(150) | YES | Opsional, untuk reset mandiri |
| `is_active` | BOOLEAN | NO | Default `TRUE`; `FALSE` ditolak saat login |
| `failed_login_attempts` | INT | NO | Default `0` |
| `locked_until` | TIMESTAMPTZ | YES | Batas akhir lockout (15 menit) |
| `must_change_password` | BOOLEAN | NO | Default `FALSE`; `TRUE` untuk sandi sementara |
| `last_login_at` | TIMESTAMPTZ | YES | Untuk metrik DAU berbasis peran |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_users_username` (UNIQUE), `idx_users_active_locked` (`is_active`, `locked_until`).

> **Keputusan v1.1:** peran **tidak** disimpan di tabel ini. Lihat §3.1.0.

#### 2. Tabel `idempotency_keys`

Mencegah double-submit pada seluruh endpoint mutasi (`POST`). Diperiksa **sebelum** transaksi
membuka blok database; jika `key` sudah ada, respons lama dikembalikan tanpa efek samping.

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `key` | UUID | NO | Nilai header `X-Idempotency-Key` |
| `scope` | VARCHAR(60) | NO | Nama aksi, mis. `goods_receipt.store` |
| `user_id` | BIGINT | YES | FK `users(id)` ON DELETE SET NULL |
| `request_hash` | VARCHAR(64) | YES | SHA-256 body; beda hash = konflik `422` |
| `response_ref` | VARCHAR(100) | YES | ID entitas hasil, untuk replay respons |
| `created_at` | TIMESTAMPTZ | NO | Dipakai pembersihan berkala (> 24 jam) |

**Indexes:** `uk_idem_key_scope` (`key`, `scope` UNIQUE).

> Tabel ini melengkapi kolom `idempotency_key` per dokumen (`payrolls`, `goods_receipts`,
> `delivery_orders`, `stock_opnames`). Kolom per dokumen memberi jejak audit; tabel ini memberi
> perlindungan generik termasuk untuk transaksi yang tidak punya nomor dokumen.

#### 3. Tabel `audit_trail_logs`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `user_id` | BIGINT | YES | FK `users(id)` ON DELETE SET NULL |
| `action` | VARCHAR(30) | NO | `CREATE, UPDATE, DELETE, APPROVE, REJECT, VOID, LOGIN_FAILED, LOGIN_SUCCESS, EXPORT, VIEW_SALARY` |
| `module` | VARCHAR(50) | NO | `AUTH, PAYROLL, INVENTORY, PO, RECEIPT, DISPATCH, OPNAME` |
| `record_id` | VARCHAR(100) | YES | ID/nomor entitas terdampak |
| `old_values` | JSONB | YES | Snapshot sebelum perubahan |
| `new_values` | JSONB | YES | Snapshot sesudah perubahan |
| `ip_address` | VARCHAR(45) | YES | IPv4/IPv6 |
| `user_agent` | TEXT | YES | Perangkat klien |
| `created_at` | TIMESTAMPTZ | NO | Waktu pencatatan |

**Indexes:** `idx_audit_user_id`, `idx_audit_module_created` (`module`, `created_at` DESC),
`idx_audit_created_at`, `idx_audit_old_values_gin` (GIN), `idx_audit_new_values_gin` (GIN).

> **Append-only ditegakkan di database** — lihat §5.2 (revoke + trigger).

#### 4. Tabel `notifications`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `user_id` | BIGINT | NO | FK `users(id)` ON DELETE CASCADE |
| `title` | VARCHAR(150) | NO | Judul |
| `message` | TEXT | NO | Ringkasan |
| `link_url` | VARCHAR(255) | YES | Deep link |
| `is_read` | BOOLEAN | NO | Default `FALSE` |
| `read_at` | TIMESTAMPTZ | YES | Waktu dibaca |
| `created_at` | TIMESTAMPTZ | NO | Waktu dibuat |

**Indexes:** `idx_notif_user_unread` (`user_id`, `is_read`, `created_at` DESC).

#### 5. Tabel `document_sequences`

Penomoran dokumen atomik. Setiap tipe dokumen memiliki satu baris per periode; nomor diambil di
dalam transaksi dengan `SELECT ... FOR UPDATE` sehingga dua pengguna tidak dapat memperoleh nomor
yang sama. Mencegah pain point "nomor surat ganda" pada PRD §1.1.

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `doc_type` | VARCHAR(10) | NO | `PO`, `GR`, `SJ`, `SPK`, `OPN`, `PR` |
| `period_key` | VARCHAR(6) | NO | Periode penomoran, `YYYYMM` (atau `YYYYMM-W1` bila periode gaji mingguan) |
| `last_number` | BIGINT | NO | Nomor terakhir yang dipakai; default `0` |
| `updated_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `uk_docseq UNIQUE (doc_type, period_key)`.
**Format nomor yang dihasilkan:** `{doc_type}/{period_key}/{last_number:4}` — mis. `PO/202612/0007`.

> **Catatan pemakaian:** baris sequence **tidak boleh** dihapus saat dokumen di-void. Nomor yang
> sudah terpakai tidak pernah didaur ulang, agar jejak dokumen di kertas dan di sistem tetap cocok.

---

### 3.2 Domain Kepegawaian, Presensi & Penggajian Dinamis

#### 6. Tabel `job_roles`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `name` | VARCHAR(100) | NO | **UK**, nama jabatan (Penjahit, Pemotong, Finisher) |
| `division_id` | BIGINT | NO | FK `divisions(id)` ON DELETE RESTRICT |
| `position_level` | VARCHAR(10) | NO | `PJ_SPV` atau `STAFF` |
| `description` | TEXT | YES | Uraian tugas |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `idx_job_roles_division` (`division_id`), `idx_job_roles_level` (`position_level`).

> **Rename v1.0 → v1.1:** `roles` → `job_roles`. **v1.2:** kolom `department` diganti `division_id` + `position_level`.

#### 7. Tabel `salary_levels`

Master jenjang & grade gaji. Nominal tidak disimpan di sini, melainkan di `salary_level_histories`
agar dapat diubah/ditambah dengan riwayat.

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `code` | VARCHAR(30) | NO | **UK**, mis. `TRAINING`, `UJICOBA`, `GRADE_D`…`GRADE_A` |
| `name` | VARCHAR(100) | NO | Nama tampilan |
| `level_type` | VARCHAR(10) | NO | `STAGE` (Training/Ujicoba) atau `GRADE` (D/C/B/A) |
| `sort_order` | INT | NO | Urutan tampilan |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_salary_level_code` (UNIQUE), `idx_salary_level_type` (`level_type`, `sort_order`).

> **Baru v1.2** — menggantikan `job_role_salary_histories`. Nominal jenjang/grade berada di
> `salary_level_histories`; status pegawai hanya label.

#### 8. Tabel `work_schedules`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `name` | VARCHAR(100) | NO | Nama profil jadwal |
| `standard_in_time` | TIME | NO | Jam masuk standar |
| `standard_out_time` | TIME | NO | Jam pulang standar |
| `grace_period_minutes` | INT | NO | Default `10` |
| `late_tier1_minutes` | INT | NO | Default `30`; batas Terlambat Tk-1 |
| `active_days` | JSONB | NO | Mis. `["Senin","Selasa",...,"Sabtu"]` |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_schedule_time CHECK (standard_out_time > standard_in_time)`.

#### 9. Tabel `work_calendars`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `calendar_date` | DATE | NO | **UK**, tanggal yang diatur |
| `name` | VARCHAR(150) | NO | Mis. "Idul Fitri", "Cuti Bersama Natal" |
| `day_type` | VARCHAR(20) | NO | `LIBUR`, `CUTI_BERSAMA`, `KERJA` (Minggu lembur) |
| `note` | TEXT | YES | Keterangan tambahan |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_calendar_date` (UNIQUE), `idx_calendar_type`.

> **Baru di v1.1.** `day_type = 'LIBUR'` mencegah evaluasi `ALPA` pada hari libur nasional.

#### 10. Tabel `employees`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `nip` | VARCHAR(30) | NO | **UK**, Nomor Induk Pegawai |
| `fingerprint_pin` | VARCHAR(20) | NO | **UK**, PIN mesin fingerprint |
| `full_name` | VARCHAR(150) | NO | Nama lengkap |
| `phone` | VARCHAR(20) | YES | Kontak |
| `job_role_id` | BIGINT | NO | FK `job_roles(id)` ON DELETE RESTRICT |
| `work_schedule_id` | BIGINT | NO | FK `work_schedules(id)` ON DELETE RESTRICT |
| `salary_level_id` | BIGINT | NO | FK `salary_levels(id)` ON DELETE RESTRICT |
| `employment_status` | VARCHAR(15) | NO | `TRAINING`, `UJICOBA`, `LANJUTAN` (label) |
| `pay_scheme` | VARCHAR(20) | NO | `BULANAN`, `HARIAN`, `BORONGAN`, `CAMPURAN` |
| `individual_base_salary` | NUMERIC(15,2) | YES | Override opsional; `NULL` = pakai `salary_level` |
| `daily_rate` | NUMERIC(15,2) | YES | Tarif harian untuk `HARIAN` |
| `hire_date` | DATE | NO | Tanggal mulai kerja |
| `termination_date` | DATE | YES | Tanggal keluar; dasar pro-rata |
| `bank_name` | VARCHAR(50) | YES | Bank pembayaran gaji |
| `bank_account_number` | VARCHAR(50) | YES | Nomor rekening |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |
| `deleted_at` | TIMESTAMPTZ | YES | Soft delete |

**Indexes:** `uk_emp_nip` (UNIQUE), `uk_emp_pin` (UNIQUE), `idx_emp_role`, `idx_emp_schedule`,
`idx_emp_salary_level`, `idx_emp_active_scheme` (`is_active`, `pay_scheme`).

> **Baru di v1.1:** `pay_scheme`, `individual_base_salary`, `daily_rate`, `termination_date`,
> `bank_name`, `bank_account_number`. **v1.2:** `salary_level_id` + `employment_status`.

#### 11. Tabel `penalty_rules`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `violation_code` | VARCHAR(30) | NO | **UK**, mis. `TL1`, `ALPA`, `PULANG_CEPAT` |
| `violation_name` | VARCHAR(100) | NO | Nama pelanggaran |
| `applies_to` | VARCHAR(30) | NO | `KETERLAMBATAN`, `KETIDAKHADIRAN`, `PULANG_CEPAT`, `LAINNYA` |
| `point_value` | NUMERIC(4,2) | NO | Bobot poin per kejadian |
| `affects_attendance_allowance` | BOOLEAN | NO | Default `FALSE`; apakah membatalkan tunjangan hadir hari itu |
| `effective_date` | DATE | NO | Tanggal mulai berlaku |
| `description` | TEXT | YES | Penjelasan |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_penalty_code_effective` (`violation_code`, `effective_date` UNIQUE).

> **Baru di v1.1:** `applies_to`, `affects_attendance_allowance`, `effective_date`.
> Ini menjadi **tabel keputusan** yang diminta review PM poin A2. Tarif Rp/poin dipindah ke
> `payroll_configs` (`penalty_rupiah_per_point`) agar satu sumber.

#### 12. Tabel `payroll_configs`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `config_key` | VARCHAR(60) | NO | Kunci, mis. `penalty_rupiah_per_point` |
| `config_value` | NUMERIC(15,4) | NO | Nilai |
| `value_type` | VARCHAR(15) | NO | `MONEY`, `INT`, `PERCENT`, `MULTIPLIER` |
| `effective_date` | DATE | NO | Tanggal berlaku |
| `description` | VARCHAR(255) | YES | Penjelasan |
| `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_config_key_effective` (`config_key`, `effective_date` UNIQUE).

**Kunci wajib yang harus di-seed:**
`penalty_rupiah_per_point`, `attendance_allowance_daily` (10000), `overtime_rate_per_hour` (10000),
`absence_divisor_days` (26), `sick_days_per_penalty` (3), `deduction_ceiling_percent` (plafon potongan),
`rounding_step` (mis. 100). Pengali `overtime_multiplier_*` **tidak dipakai lagi**.

#### 13. Tabel `piece_rate_rates`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `name` | VARCHAR(100) | NO | Mis. "Jahit Kemeja Lengan Panjang — L" |
| `operation` | VARCHAR(20) | NO | `POTONG`, `JAHIT`, `FINISHING`, `QC` |
| `item_id` | BIGINT | YES | FK `inventory_items(id)`; `NULL` = berlaku semua model |
| `size` | VARCHAR(10) | YES | `S/M/L/XL/XXL`; `NULL` = semua ukuran |
| `rate_per_pcs` | NUMERIC(12,2) | NO | Tarif borongan per pcs (IDR) |
| `reject_deduction_rate` | NUMERIC(12,2) | NO | Potongan per pcs reject; default `0` |
| `effective_date` | DATE | NO | Tanggal berlaku |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `idx_piece_rate_lookup` (`operation`, `item_id`, `size`, `effective_date` DESC).

> **Baru di v1.1** — menutup review PM poin A1 (upah borongan masuk MVP).

#### 14. Tabel `attendance_logs`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `employee_id` | BIGINT | NO | FK `employees(id)` ON DELETE RESTRICT |
| `log_date` | DATE | NO | Tanggal kehadiran |
| `scan_in` | TIMESTAMPTZ | YES | Scan masuk aktual |
| `scan_out` | TIMESTAMPTZ | YES | Scan pulang aktual |
| `raw_scan_count` | INT | NO | Default `0`; jumlah scan mentah sebelum dedup |
| `presence_status` | VARCHAR(20) | NO | `HADIR`, `IZIN`, `SAKIT`, `DINAS_LUAR`, `ALPA` |
| `punctuality_status` | VARCHAR(20) | YES | `TEPAT_WAKTU`, `TERLAMBAT_1`, `TERLAMBAT_2`, `PULANG_CEPAT` |
| `late_minutes` | INT | NO | Default `0` |
| `penalty_points` | NUMERIC(4,2) | NO | Default `0`; akumulasi poin hari itu |
| `overtime_hours` | NUMERIC(4,2) | NO | Default `0`; disetujui mandor |
| `absence_weight` | NUMERIC(4,2) | NO | Default `0`; hari absen efektif (Sakit 3→1) |
| `custom_point_override` | NUMERIC(4,2) | YES | Override manual hari efektif/potongan |
| `custom_point_note` | TEXT | YES | Wajib bila override diisi |
| `is_inferred` | BOOLEAN | NO | `TRUE` bila sesi ditebak dari scan tunggal |
| `correction_reason` | TEXT | YES | Wajib bila status dikoreksi manual |
| `corrected_by` | BIGINT | YES | FK `users(id)` |
| `corrected_at` | TIMESTAMPTZ | YES | Waktu koreksi |
| `is_locked` | BOOLEAN | NO | `TRUE` saat payroll `APPROVED` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_att_emp_date` (`employee_id`, `log_date` UNIQUE), `idx_att_date`,
`idx_att_presence_punctuality` (`presence_status`, `punctuality_status`).

> **Perubahan kunci v1.1 (review PM A3 + temuan audit §4.6):** dulu status telat **menggantikan**
> `HADIR`, sehingga query `WHERE status = 'HADIR'` mengecualikan pegawai telat dan tunjangan hadir
> mereka hilang. Kini dipisah: `presence_status` menentukan hak hadir, `punctuality_status`
> menentukan poin denda. Nama tabel juga diseragamkan: `daily_attendances` (v1.0 kamus) ≡
> `attendance_logs` (v1.0 DDL) → **`attendance_logs`**. **v1.2:** `absence_weight` + custom point.

#### 15. Tabel `unmapped_attendance_logs`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `raw_pin` | VARCHAR(50) | NO | PIN dari CSV yang tidak cocok master |
| `scan_time` | TIMESTAMPTZ | NO | Timestamp scan mentah |
| `scan_type` | VARCHAR(20) | YES | `check_in` / `check_out` |
| `file_name` | VARCHAR(150) | NO | Berkas asal |
| `file_hash` | VARCHAR(64) | YES | SHA-256; deteksi upload file identik |
| `is_resolved` | BOOLEAN | NO | Default `FALSE` |
| `resolved_employee_id` | BIGINT | YES | FK `employees(id)` |
| `created_at` | TIMESTAMPTZ | NO | Waktu import |

**Indexes:** `idx_unmapped_unresolved` (`is_resolved`, `created_at`), `idx_unmapped_hash` (`file_hash`).

#### 16. Tabel `cash_advances`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `employee_id` | BIGINT | NO | FK `employees(id)` ON DELETE RESTRICT |
| `principal_amount` | NUMERIC(15,2) | NO | Pokok pinjaman |
| `installment_amount` | NUMERIC(15,2) | NO | Cicilan per periode payroll |
| `outstanding_balance` | NUMERIC(15,2) | NO | Sisa saldo berjalan |
| `payment_method` | VARCHAR(10) | NO | `CICIL`, `LUNAS`, atau `MANUAL` (di luar payroll) |
| `status` | VARCHAR(20) | NO | `ACTIVE`, `PAID`, `CANCELLED` |
| `started_at` | DATE | NO | Tanggal mulai cicilan |
| `settled_at` | DATE | YES | Tanggal lunas |
| `note` | TEXT | YES | Alasan pinjaman |
| `approved_by` | BIGINT | YES | FK `users(id)` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_cash_advance_balance CHECK (outstanding_balance >= 0)`.

> **Baru di v1.1** — menutup review PM A4. Gaji minus **tidak lagi dilarang**; sisa minus dicatat
> sebagai `carry_forward_debt` pada `payroll_items` dan dibawa ke periode berikutnya, konsisten
> dengan PRD US-PAY-05.

#### 16a. Tabel `cash_advance_mutations`

Buku besar mutasi kasbon bersifat **append-only** (trigger PostgreSQL menolak UPDATE/DELETE).
Koreksi, pembayaran di luar payroll, potongan payroll, dan pembatalan tidak menimpa baris lama;
`cash_advances.principal_amount` / `outstanding_balance` adalah cache yang diperbarui dalam transaksi
yang sama. `SUM(amount)` mutasi = `outstanding_balance`.

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `cash_advance_id` | BIGINT | NO | FK `cash_advances(id)` ON DELETE RESTRICT |
| `type` | VARCHAR(30) | NO | `INITIAL`, `PRINCIPAL_ADD`, `PRINCIPAL_SUB`, `PAYMENT`, `PAYROLL_DEDUCTION`, `INSTALLMENT_CHANGE`, `CANCEL`, `BACKFILL` |
| `amount` | NUMERIC(15,2) | NO | Signed: `+` menambah kewajiban, `−` mengurangi; `0` untuk ubah cicilan |
| `principal_after` | NUMERIC(15,2) | NO | Snapshot pokok setelah mutasi |
| `outstanding_after` | NUMERIC(15,2) | NO | Snapshot sisa setelah mutasi |
| `installment_before` / `installment_after` | NUMERIC(15,2) | YES | Jejak perubahan cicilan |
| `payment_channel` | VARCHAR(20) | YES | `CASH` / `TRANSFER` untuk `PAYMENT` |
| `occurred_at` | DATE | NO | Tanggal kejadian |
| `payroll_id` / `payroll_item_id` | BIGINT | YES | Tautan untuk `PAYROLL_DEDUCTION` |
| `note` | TEXT | YES | Wajib untuk koreksi & pembatalan (validasi aplikasi) |
| `created_by` | BIGINT | YES | FK `users(id)` |
| `created_at` | TIMESTAMP | NO | Waktu input |

**Indexes:** `idx_ca_mut_advance` (`cash_advance_id`, `occurred_at`), `idx_ca_mut_type` (`type`).

#### 17. Tabel `payrolls`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `payroll_number` | VARCHAR(50) | NO | **UK**, `PR/YYYYMM/URUT` |
| `period_start` | DATE | NO | Awal periode cut-off |
| `period_end` | DATE | NO | Akhir periode cut-off |
| `total_employees` | INT | NO | Default `0` |
| `total_gross_amount` | NUMERIC(15,2) | NO | Default `0.00` |
| `total_deduction_amount` | NUMERIC(15,2) | NO | Default `0.00` |
| `total_net_amount` | NUMERIC(15,2) | NO | Default `0.00` |
| `status` | VARCHAR(30) | NO | `DRAFT`, `SUBMITTED_FOR_APPROVAL`, `APPROVED`, `REJECTED`, `PAID` |
| `submitted_by` | BIGINT | YES | FK `users(id)` admin pengaju |
| `submitted_at` | TIMESTAMPTZ | YES | Waktu submit |
| `approved_by` | BIGINT | YES | FK `users(id)` Direksi |
| `approved_at` | TIMESTAMPTZ | YES | Waktu approval |
| `paid_at` | TIMESTAMPTZ | YES | Waktu pembayaran aktual |
| `payment_proof_path` | VARCHAR(255) | YES | Bukti transfer |
| `rejection_notes` | TEXT | YES | Alasan penolakan |
| `idempotency_key` | VARCHAR(64) | YES | **UK**, pencegah double-submit |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_payroll_number` (UNIQUE), `uk_payroll_idem` (UNIQUE `idempotency_key`),
`idx_payroll_period` (`period_start`, `period_end`), `idx_payroll_status`.

**Constraint:** `chk_payroll_period CHECK (period_end >= period_start)`.
**Constraint anti-overlap** (lihat §5.3): exclusion constraint `EXCLUDE USING gist` pada
`daterange(period_start, period_end, '[]')` untuk status yang mengikat.

> **Rekonsiliasi v1.0:** kamus memakai `period_start/period_end/total_gross_amount/submitted_by`;
> DDL memakai `period_start_date/period_end_date/total_gross_salary/created_by`. **v1.1 memilih
> nama kamus** dan menambahkan seluruh kolom yang sebelumnya hanya ada di salah satu sisi.

#### 18. Tabel `payroll_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `payroll_id` | BIGINT | NO | FK `payrolls(id)` ON DELETE CASCADE |
| `employee_id` | BIGINT | NO | FK `employees(id)` ON DELETE RESTRICT |
| `salary_level_code_snapshot` | VARCHAR(30) | NO | Kode jenjang/grade saat periode dihitung |
| `employment_status_snapshot` | VARCHAR(15) | NO | Status kepegawaian saat periode dihitung |
| `pay_scheme_snapshot` | VARCHAR(20) | NO | Skema kerja saat periode dihitung |
| `attendance_days` | INT | NO | Default `0`; hari `HADIR` |
| `base_salary` | NUMERIC(15,2) | NO | Gaji pokok dari salary level |
| `daily_allowance_amount` | NUMERIC(15,2) | NO | Tunjangan hadir (`hari × Rp10.000`) |
| `overtime_hours` | NUMERIC(4,2) | NO | Total jam lembur disetujui |
| `overtime_amount` | NUMERIC(15,2) | NO | Upah lembur (`jam × Rp10.000`, flat) |
| `position_allowance_amount` | NUMERIC(15,2) | NO | Tunjangan jabatan pro-rata |
| `piece_rate_pcs` | INT | NO | Default `0`; total pcs borongan |
| `piece_rate_amount` | NUMERIC(15,2) | NO | Upah borongan |
| `absence_days_effective` | NUMERIC(4,2) | NO | Hari absen efektif (Sakit 3→1) |
| `absence_deduction_amount` | NUMERIC(15,2) | NO | `hari × ((gaji/26) + Rp10.000)` |
| `sick_days_raw` | NUMERIC(4,2) | NO | Jumlah hari sakit mentah |
| `total_penalty_points` | NUMERIC(4,2) | NO | Akumulasi poin telat |
| `penalty_deduction_amount` | NUMERIC(15,2) | NO | Potongan denda |
| `cash_advance_deduction` | NUMERIC(15,2) | NO | Cicilan kasbon ditarik periode ini |
| `net_salary` | NUMERIC(15,2) | NO | **Boleh negatif** |
| `take_home_pay` | NUMERIC(15,2) | NO | `GREATEST(net_salary, 0)` |
| `carry_forward_debt` | NUMERIC(15,2) | NO | `GREATEST(-net_salary, 0)`, dibawa ke periode depan |
| `adjustment_amount` | NUMERIC(15,2) | NO | Koreksi manual pasca-APPROVED |
| `adjustment_note` | TEXT | YES | Wajib bila `adjustment_amount <> 0` |
| `notes` | TEXT | YES | Catatan slip |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_payitem_payroll_emp` (`payroll_id`, `employee_id` UNIQUE), `idx_payitem_emp`.

> **Perubahan kunci v1.1:** constraint `chk_net_salary_non_negative` **dihapus**. PRD US-PAY-05
> mewajibkan gaji minus tetap tersimpan dengan penanda merah, jadi constraint itu mustahil
> dijalankan. Ganti dengan `take_home_pay` + `carry_forward_debt`. **v1.2:** snapshot jenjang/grade,
> tunjangan jabatan, potongan absen, dan lembur flat.

---

### 3.3 Domain Inventori, Multi-Satuan & Pengadaan Bahan

#### 19. Tabel `item_categories`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `code` | VARCHAR(30) | NO | **UK**, mis. `KAI`, `AKS`, `JDI` |
| `name` | VARCHAR(100) | NO | Bahan Baku Kain / Aksesoris / Barang Jadi |
| `description` | TEXT | YES | Penjelasan |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

#### 20. Tabel `inventory_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `sku` | VARCHAR(50) | NO | **UK** |
| `name` | VARCHAR(150) | NO | Nama barang |
| `category_id` | BIGINT | NO | FK `item_categories(id)` ON DELETE RESTRICT |
| `parent_item_id` | BIGINT | YES | FK `inventory_items(id)`; induk varian |
| `color` | VARCHAR(50) | YES | Warna/motif |
| `size` | VARCHAR(10) | YES | `S/M/L/XL/XXL/ALL` |
| `last_purchase_price` | NUMERIC(15,2) | NO | Harga beli terakhir per Satuan Dasar |
| `avg_cost` | NUMERIC(15,2) | NO | Biaya rata-rata bergerak |
| `sale_price` | NUMERIC(15,2) | YES | Harga jual |
| `base_unit` | VARCHAR(15) | NO | `METER`, `PCS`, `BUAH`, `KG`, `PACK` |
| `valuation_method` | VARCHAR(20) | NO | `MOVING_AVERAGE` (default), `FIFO` |
| `reorder_point` | NUMERIC(12,2) | NO | Default `0.00` |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |
| `deleted_at` | TIMESTAMPTZ | YES | Soft delete |

**Indexes:** `uk_items_sku` (UNIQUE), `idx_items_category`, `idx_items_parent`.

> **Baru di v1.1:** `parent_item_id` (struktur induk-varian, review PM B8), `avg_cost` +
> `valuation_method` (review PM B3), `last_purchase_price` menggantikan `hpp_price` yang ambigu.
> **v1.2:** `current_stock` **dihapus**; saldo & `CHECK qty >= 0` pindah ke `inventory_stocks`.

#### 21. Tabel `item_units`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE CASCADE |
| `unit_name` | VARCHAR(30) | NO | `ROLL`, `PACK`, `LUSIN`, `YARD`, `GROSS` |
| `conversion_ratio` | NUMERIC(12,4) | NO | Default `1.0000`; pengali ke Satuan Dasar |
| `unit_length_variance` | NUMERIC(12,4) | YES | Simpangan panjang wajar (mis. ±2 m/roll) |
| `is_purchase_unit` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `uk_item_unit UNIQUE (item_id, unit_name)`, `chk_ratio_positive CHECK (conversion_ratio > 0)`.

#### 22. Tabel `item_lots`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `goods_receipt_item_id` | BIGINT | YES | FK `goods_receipt_items(id)` |
| `lot_number` | VARCHAR(50) | YES | Nomor lot pabrik |
| `color_lot` | VARCHAR(50) | YES | Kode celup; warna beda lot bisa berbeda |
| `roll_serial` | VARCHAR(50) | YES | ID/barcode gulungan |
| `actual_length` | NUMERIC(12,2) | YES | Panjang roll **aktual** (bukan rasio kaku) |
| `remaining_qty` | NUMERIC(12,2) | NO | Sisa dalam Satuan Dasar |
| `received_at` | TIMESTAMPTZ | NO | Waktu lot masuk |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `idx_lot_item` (`item_id`, `warehouse_id`, `remaining_qty`), `idx_lot_serial` (`roll_serial`).

> **Baru di v1.1** — menutup review PM B4 (panjang roll bervariasi, pelacakan lot/celup).

#### 23. Tabel `item_vendor_histories`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE CASCADE |
| `vendor_id` | BIGINT | NO | FK `vendors(id)` ON DELETE CASCADE |
| `purchase_order_id` | BIGINT | YES | FK `purchase_orders(id)` |
| `unit_price` | NUMERIC(15,2) | NO | Harga beli per Satuan Dasar |
| `price_date` | DATE | NO | Tanggal harga berlaku |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `idx_item_vendor_price` (`item_id`, `vendor_id`, `price_date` DESC).

> **Baru di v1.1 DDL** — sebelumnya hanya dideklarasikan di CDM/ERD tanpa tabel fisik.

#### 24. Tabel `vendors`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `code` | VARCHAR(30) | NO | **UK** |
| `name` | VARCHAR(150) | NO | Nama toko/vendor |
| `pic_name` | VARCHAR(100) | YES | Person in charge |
| `phone` | VARCHAR(30) | YES | Kontak |
| `address` | TEXT | YES | Alamat |
| `term_of_payment` | VARCHAR(50) | YES | `CASH`, `TEMPO 14`, `TEMPO 30` |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |
| `deleted_at` | TIMESTAMPTZ | YES | Soft delete |

#### 25. Tabel `customers`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `code` | VARCHAR(30) | NO | **UK** |
| `name` | VARCHAR(150) | NO | Nama pelanggan/pemesan |
| `pic_name` | VARCHAR(100) | YES | PIC |
| `phone` | VARCHAR(30) | YES | Kontak |
| `shipping_address` | TEXT | YES | Alamat kirim default |
| `email` | VARCHAR(150) | YES | Email |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |
| `deleted_at` | TIMESTAMPTZ | YES | Soft delete |

> **Perubahan v1.1:** wajib ada karena `delivery_orders.customer_id` sekarang FK ke tabel ini.

#### 26. Tabel `purchase_orders`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `po_number` | VARCHAR(50) | NO | **UK**, `PO/YYYYMM/URUT` |
| `vendor_id` | BIGINT | NO | FK `vendors(id)` ON DELETE RESTRICT |
| `order_date` | DATE | NO | Tanggal PO |
| `expected_delivery_date` | DATE | YES | Estimasi tiba |
| `status` | VARCHAR(30) | NO | `ORDERED`, `APPROVED`, `PARTIALLY_RECEIVED`, `COMPLETED`, `CANCELLED` |
| `total_amount` | NUMERIC(15,2) | NO | Default `0.00` |
| `requires_approval` | BOOLEAN | NO | `TRUE` jika nilai melebihi ambang |
| `approved_by` | BIGINT | YES | FK `users(id)` Direksi |
| `approved_at` | TIMESTAMPTZ | YES | Waktu approval |
| `notes` | TEXT | YES | Instruksi khusus |
| `created_by` | BIGINT | NO | FK `users(id)` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_po_number` (UNIQUE), `idx_po_vendor`, `idx_po_status`.

> **Baru di v1.1:** status `APPROVED`, `requires_approval`, `approved_by`, `approved_at` —
> menutup review PM B7 (PO bernilai besar butuh persetujuan Direksi) dan story `CANCELLED` yang hilang.

#### 27. Tabel `purchase_order_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `purchase_order_id` | BIGINT | NO | FK `purchase_orders(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `unit_name` | VARCHAR(30) | NO | Satuan beli saat PO |
| `conversion_ratio` | NUMERIC(12,4) | NO | Rasio saat PO dibuat (dibekukan) |
| `ordered_qty` | NUMERIC(12,2) | NO | Kuantitas dalam satuan beli |
| `received_qty` | NUMERIC(12,2) | NO | Default `0.00` |
| `ordered_qty_base` | NUMERIC(12,2) | NO | Kuantitas setara Satuan Dasar |
| `received_qty_base` | NUMERIC(12,2) | NO | Default `0.00` |
| `unit_price` | NUMERIC(15,2) | NO | Default `0.00` |
| `subtotal` | NUMERIC(15,2) | NO | Default `0.00` |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_received_le_ordered CHECK (received_qty <= ordered_qty + tolerance)` — lihat §5.4
untuk kebijakan toleransi lebih/kurang kirim.

#### 28. Tabel `goods_receipts`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `gr_number` | VARCHAR(50) | NO | **UK**, `GR/YYYYMM/URUT` |
| `purchase_order_id` | BIGINT | NO | FK `purchase_orders(id)` ON DELETE RESTRICT |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `receipt_date` | DATE | NO | Tanggal fisik diterima |
| `delivery_note_ref` | VARCHAR(100) | YES | Nomor surat jalan vendor |
| `received_by` | BIGINT | NO | FK `users(id)` |
| `status` | VARCHAR(20) | NO | `RECEIVED`, `VERIFIED` |
| `notes` | TEXT | YES | Kondisi fisik/cacat |
| `idempotency_key` | VARCHAR(64) | YES | **UK**, pencegah klik ganda |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_gr_number` (UNIQUE), `uk_gr_idem` (UNIQUE `idempotency_key`),
`idx_gr_po` (`purchase_order_id`).

> **Perubahan v1.1:** `idempotency_key` **ditambahkan** (di v1.0 hilang total di DDL, sehingga
> klik ganda menambah stok dua kali).

#### 29. Tabel `goods_receipt_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `goods_receipt_id` | BIGINT | NO | FK `goods_receipts(id)` ON DELETE CASCADE |
| `po_item_id` | BIGINT | NO | FK `purchase_order_items(id)` ON DELETE RESTRICT |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `unit_name` | VARCHAR(30) | NO | Satuan terima |
| `received_qty` | NUMERIC(12,2) | NO | Kuantitas dalam satuan terima |
| `conversion_ratio` | NUMERIC(12,4) | NO | Default `1.0000` |
| `base_qty` | NUMERIC(12,2) | NO | Kuantitas Satuan Dasar |
| `unit_price` | NUMERIC(15,2) | NO | Harga aktual saat terima; dasar `avg_cost` |
| `defect_qty` | NUMERIC(12,2) | NO | Default `0.00`; kain cacat |
| `created_at` | TIMESTAMPTZ | NO | Audit |

#### 30. Tabel `inventory_ledger`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `lot_id` | BIGINT | YES | FK `item_lots(id)` bila mutasi terikat lot |
| `transaction_type` | VARCHAR(30) | NO | `GOODS_RECEIPT`, `PRODUCTION_OUT`, `PRODUCTION_IN`, `PRODUCTION_RETURN`, `DISPATCH_OUT`, `DISPATCH_RETURN`, `OPNAME_ADJUSTMENT`, `VOID_REVERSAL`, `INITIAL_BALANCE`, `TRANSFER_OUT`, `TRANSFER_IN` |
| `reference_type` | VARCHAR(50) | NO | Nama entitas sumber (mis. `spk_materials`) |
| `reference_id` | BIGINT | NO | ID baris entitas sumber |
| `reference_number` | VARCHAR(50) | NO | Nomor dokumen manusiawi |
| `qty_in` | NUMERIC(12,2) | NO | Default `0.00` |
| `qty_out` | NUMERIC(12,2) | NO | Default `0.00` |
| `balance_after` | NUMERIC(12,2) | NO | Saldo berjalan |
| `unit_cost` | NUMERIC(15,2) | NO | Biaya per Satuan Dasar saat transaksi |
| `value_delta` | NUMERIC(15,2) | NO | Perubahan nilai persediaan |
| `notes` | TEXT | YES | Catatan |
| `created_by` | BIGINT | NO | FK `users(id)` |
| `created_at` | TIMESTAMPTZ | NO | Waktu pembukuan |

**Indexes:** `idx_ledger_item_time` (`item_id`, `created_at` DESC),
`idx_ledger_reference` (`reference_type`, `reference_id`), `idx_ledger_type`.

**Constraint:** `chk_ledger_qty CHECK (qty_in >= 0 AND qty_out >= 0)`.

---

### 3.4 Domain Produksi (SPK), Logistik & Penyesuaian Stok

#### 31. Tabel `spk_productions`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `spk_number` | VARCHAR(50) | NO | **UK**, `SPK/YYYYMM/URUT` |
| `model_name` | VARCHAR(150) | NO | Nama model/produk |
| `target_pcs_total` | INT | NO | Total target pcs semua ukuran |
| `tailor_employee_id` | BIGINT | YES | FK `employees(id)` penjahit/pemotong |
| `customer_id` | BIGINT | YES | FK `customers(id)` bila produksi untuk pesanan |
| `issued_date` | DATE | NO | Tanggal SPK diterbitkan |
| `deadline_date` | DATE | YES | Tenggat |
| `status` | VARCHAR(20) | NO | `DRAFT`, `RELEASED`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`, `CANCELLED` |
| `reconciliation_variance` | NUMERIC(12,2) | NO | Default `0.00`; selisih kain (rumus §1.2 butir 14) |
| `closed_at` | TIMESTAMPTZ | YES | Waktu ditutup |
| `notes` | TEXT | YES | Catatan |
| `created_by` | BIGINT | NO | FK `users(id)` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_spk_number` (UNIQUE), `idx_spk_status`, `idx_spk_tailor`, `idx_spk_deadline`.

> **Baru di v1.1** — entitas `SPK_PRODUCTIONS` v1.0 hanya terdaftar di CDM tanpa tabel fisik.
> Kini didefinisikan penuh beserta kolom rekonsiliasi.

#### 32. Tabel `spk_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `spk_production_id` | BIGINT | NO | FK `spk_productions(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` SKU kemeja jadi |
| `size` | VARCHAR(10) | NO | `S/M/L/XL/XXL` |
| `target_pcs` | INT | NO | Target pcs ukuran ini |
| `produced_good_pcs` | INT | NO | Default `0` |
| `reject_pcs` | INT | NO | Default `0` |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `uk_spk_item_size UNIQUE (spk_production_id, item_id, size)`.

#### 33. Tabel `spk_materials`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `spk_production_id` | BIGINT | NO | FK `spk_productions(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` kain |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` gudang asal |
| `lot_id` | BIGINT | YES | FK `item_lots(id)` |
| `qty_issued_base` | NUMERIC(12,2) | NO | Kain keluar dalam Satuan Dasar |
| `issued_at` | TIMESTAMPTZ | NO | Waktu keluar |
| `issued_by` | BIGINT | NO | FK `users(id)` |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_issued_positive CHECK (qty_issued_base > 0)`.

#### 34. Tabel `spk_returns`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `spk_production_id` | BIGINT | NO | FK `spk_productions(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` gudang tujuan retur |
| `qty_returned_base` | NUMERIC(12,2) | NO | Sisa kain kembali |
| `condition` | VARCHAR(20) | NO | `BAIK`, `CACAT` |
| `returned_at` | TIMESTAMPTZ | NO | Waktu kembali |
| `received_by` | BIGINT | NO | FK `users(id)` |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_returned_positive CHECK (qty_returned_base > 0)`.

#### 35. Tabel `spk_outputs`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `spk_production_id` | BIGINT | NO | FK `spk_productions(id)` ON DELETE CASCADE |
| `spk_item_id` | BIGINT | NO | FK `spk_items(id)` |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` gudang barang jadi |
| `size` | VARCHAR(10) | NO | Ukuran hasil |
| `qty_good` | INT | NO | Default `0`; lolos QC |
| `qty_reject` | INT | NO | Default `0`; reject/grade B |
| `recorded_at` | TIMESTAMPTZ | NO | Waktu dicatat |
| `recorded_by` | BIGINT | NO | FK `users(id)` |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_output_nonneg CHECK (qty_good >= 0 AND qty_reject >= 0)`.

> **Baru di v1.1** — memisahkan barang jadi good vs reject (review PM B7) dan menjadi dasar
> upah borongan per pegawai.

#### 36. Tabel `delivery_orders`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `do_number` | VARCHAR(50) | NO | **UK**, `SJ/YYYYMM/URUT` |
| `customer_id` | BIGINT | NO | **FK `customers(id)`** ON DELETE RESTRICT |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` gudang barang jadi |
| `delivery_date` | DATE | NO | Tanggal kirim |
| `destination_address` | TEXT | NO | Alamat tujuan (bisa beda dari master) |
| `expedition_name` | VARCHAR(100) | YES | Ekspedisi/armada sendiri |
| `vehicle_plate_number` | VARCHAR(20) | YES | Nomor polisi |
| `driver_name` | VARCHAR(100) | YES | Sopir |
| `status` | VARCHAR(20) | NO | `PREPARED`, `IN_TRANSIT`, `DELIVERED`, `RETURNED` |
| `notes` | TEXT | YES | Instruksi koli |
| `idempotency_key` | VARCHAR(64) | YES | **UK** |
| `created_by` | BIGINT | NO | FK `users(id)` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_do_number` (UNIQUE), `uk_do_idem` (UNIQUE `idempotency_key`),
`idx_do_customer_status` (`customer_id`, `status`).

> **Perubahan kunci v1.1:** `customer_name VARCHAR` dan `customer_phone VARCHAR` **dihapus**,
> diganti `customer_id` FK. Review PM hanya menyebut "tidak ada Sales Order"; kenyataannya Surat
> Jalan bahkan tidak terhubung ke Master Pelanggan.

#### 37. Tabel `delivery_order_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `delivery_order_id` | BIGINT | NO | FK `delivery_orders(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` |
| `size` | VARCHAR(10) | YES | Ukuran |
| `shipped_qty` | NUMERIC(12,2) | NO | Kuantitas kirim (Pcs) |
| `unit_name` | VARCHAR(15) | NO | Default `PCS` |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_shipped_positive CHECK (shipped_qty > 0)`.

#### 38. Tabel `stock_opnames`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `opname_number` | VARCHAR(50) | NO | **UK**, `OPN/YYYYMM/URUT` |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `opname_date` | DATE | NO | Tanggal pelaksanaan |
| `status` | VARCHAR(30) | NO | `DRAFT`, `WAITING_APPROVAL`, `APPROVED`, `REJECTED` |
| `is_blind_count` | BOOLEAN | NO | Default `TRUE`; stok sistem disembunyikan dari UI Gudang |
| `total_discrepancy_valuation` | NUMERIC(15,2) | NO | Default `0.00` |
| `conducted_by` | BIGINT | NO | FK `users(id)` |
| `approved_by` | BIGINT | YES | FK `users(id)` |
| `approved_at` | TIMESTAMPTZ | YES | Waktu approval |
| `rejection_notes` | TEXT | YES | Alasan ditolak |
| `idempotency_key` | VARCHAR(64) | YES | **UK** |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_opname_number` (UNIQUE), `uk_opname_idem` (UNIQUE `idempotency_key`),
`idx_opname_status`.

> **Baru di v1.1:** `is_blind_count` + `idempotency_key`.

#### 39. Tabel `stock_opname_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `stock_opname_id` | BIGINT | NO | FK `stock_opnames(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `system_stock_qty` | NUMERIC(12,2) | NO | **Snapshot** stok sistem saat cacah |
| `snapshot_at` | TIMESTAMPTZ | NO | Waktu snapshot diambil |
| `physical_stock_qty` | NUMERIC(12,2) | NO | Hasil cacah fisik |
| `discrepancy_qty` | NUMERIC(12,2) | NO | `physical − system` |
| `reason` | VARCHAR(20) | NO | `SUSUT`, `CACAT`, `RUSAK`, `HILANG`, `KOREKSI` |
| `unit_cost` | NUMERIC(15,2) | NO | Default `0.00` |
| `discrepancy_valuation` | NUMERIC(15,2) | NO | Default `0.00` |
| `posted_ledger_id` | BIGINT | YES | FK `inventory_ledger(id)` baris penyesuaian |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_discrepancy_math CHECK (discrepancy_qty = physical_stock_qty - system_stock_qty)`.

> **Perubahan kunci v1.1/v1.2:** approval menerapkan **delta** terhadap stok gudang terkini, bukan
> `qty = physical`. Rumus: `inventory_stocks.qty + (physical − system_snapshot)`.

#### 40. Tabel `void_transactions`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `original_ledger_id` | BIGINT | NO | FK `inventory_ledger(id)` |
| `reversal_ledger_id` | BIGINT | NO | FK `inventory_ledger(id)` jurnal balik |
| `reason` | TEXT | NO | Alasan wajib |
| `voided_by` | BIGINT | NO | FK `users(id)` |
| `voided_at` | TIMESTAMPTZ | NO | Default `CURRENT_TIMESTAMP` |
| `notified_direksi` | BOOLEAN | NO | Default `FALSE` |

**Indexes:** `uk_void_original` (UNIQUE), `idx_void_user`.

**Constraint:** `uk_void_original UNIQUE (original_ledger_id)` — satu transaksi hanya boleh
di-void sekali.

---

### 3.5 Tabel Tambahan Penyesuaian PM (v1.2)

#### 41. Tabel `salary_level_histories`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `salary_level_id` | BIGINT | NO | FK `salary_levels(id)` ON DELETE CASCADE |
| `monthly_amount` | NUMERIC(15,2) | NO | Nominal bulanan (Training 450rb, Ujicoba 750rb, Grade D–A) |
| `effective_date` | DATE | NO | Tanggal mulai berlaku |
| `notes` | VARCHAR(255) | YES | Alasan perubahan |
| `created_by` | BIGINT | NO | FK `users(id)` ON DELETE RESTRICT |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_salary_amount_effective` (`salary_level_id`, `effective_date` UNIQUE),
`idx_salary_amount_date` (`salary_level_id`, `effective_date` DESC).

#### 42. Tabel `employee_salary_histories`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `employee_id` | BIGINT | NO | FK `employees(id)` ON DELETE CASCADE |
| `salary_level_id` | BIGINT | NO | FK `salary_levels(id)` ON DELETE RESTRICT |
| `employment_status` | VARCHAR(15) | NO | `TRAINING`, `UJICOBA`, `LANJUTAN` |
| `effective_date` | DATE | NO | Tanggal mulai berlaku |
| `notes` | VARCHAR(255) | YES | Alasan perubahan |
| `created_by` | BIGINT | NO | FK `users(id)` ON DELETE RESTRICT |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `idx_emp_salary_hist` (`employee_id`, `effective_date` DESC).

#### 43. Tabel `divisions`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `code` | VARCHAR(20) | NO | **UK**, `LANE`, `CUTTING`, `PERSIAPAN`, `MAKLUN`, `FINISHING` |
| `name` | VARCHAR(100) | NO | Nama divisi |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

#### 44. Tabel `division_allowance_rates`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `division_id` | BIGINT | NO | FK `divisions(id)` ON DELETE CASCADE |
| `position_level` | VARCHAR(10) | NO | `PJ_SPV` (100rb) atau `STAFF` (50rb) |
| `monthly_amount` | NUMERIC(15,2) | NO | Nominal tunjangan per bulan |
| `effective_date` | DATE | NO | Tanggal mulai berlaku |
| `created_by` | BIGINT | NO | FK `users(id)` ON DELETE RESTRICT |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `uk_div_allowance UNIQUE (division_id, position_level, effective_date)`.

#### 45. Tabel `warehouses`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `code` | VARCHAR(20) | NO | **UK**, `KAIN`, `AKSESORIS`, `BARANG_JADI` |
| `name` | VARCHAR(100) | NO | Nama gudang |
| `warehouse_type` | VARCHAR(20) | NO | `KAIN`, `AKSESORIS`, `BARANG_JADI` |
| `is_active` | BOOLEAN | NO | Default `TRUE` |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

#### 46. Tabel `inventory_stocks`

Saldo **per barang × gudang**; sumber kebenaran kuantitas menggantikan `inventory_items.current_stock`.

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `qty` | NUMERIC(12,2) | NO | Default `0.00`; **≥ 0** |
| `avg_cost` | NUMERIC(15,2) | NO | Biaya rata-rata per gudang |
| `reorder_point` | NUMERIC(12,2) | YES | Override opsional; `NULL` = pakai item |
| `updated_at` | TIMESTAMPTZ | NO | Audit |

**Indexes:** `uk_stock_wh_item` UNIQUE (`warehouse_id`, `item_id`),
`idx_stock_reorder` (`qty`, `reorder_point`).
**Constraint:** `chk_stock_non_negative CHECK (qty >= 0)`.

#### 47. Tabel `warehouse_transfers`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `transfer_number` | VARCHAR(50) | NO | **UK**, `TRF/YYYYMM/URUT` |
| `from_warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `to_warehouse_id` | BIGINT | NO | FK `warehouses(id)` ON DELETE RESTRICT |
| `transfer_date` | DATE | NO | Tanggal transfer |
| `status` | VARCHAR(20) | NO | `COMPLETED`, `CANCELLED` |
| `notes` | TEXT | YES | Catatan |
| `idempotency_key` | VARCHAR(64) | YES | **UK** |
| `created_by` | BIGINT | NO | FK `users(id)` ON DELETE RESTRICT |
| `created_at` / `updated_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_transfer_diff_warehouse CHECK (from_warehouse_id <> to_warehouse_id)`.

#### 48. Tabel `warehouse_transfer_items`

| Kolom | Tipe | Null | Keterangan |
| :--- | :--- | :---: | :--- |
| `id` | BIGSERIAL | NO | Primary Key |
| `warehouse_transfer_id` | BIGINT | NO | FK `warehouse_transfers(id)` ON DELETE CASCADE |
| `item_id` | BIGINT | NO | FK `inventory_items(id)` ON DELETE RESTRICT |
| `lot_id` | BIGINT | YES | FK `item_lots(id)` |
| `qty` | NUMERIC(12,2) | NO | Kuantitas dalam Satuan Dasar |
| `created_at` | TIMESTAMPTZ | NO | Audit |

**Constraint:** `chk_transfer_qty_positive CHECK (qty > 0)`.

---

## 4. Skrip Migrasi DDL Fisik (*PostgreSQL 16+*)

> Dijalankan berurutan. Semua `TIMESTAMPTZ`, `NUMERIC`, `BOOLEAN`, dan `JSONB` — tidak ada
> dialek MySQL. Trigger `set_updated_at()` dibuat lebih dulu.

```sql
-- ============================================================================
-- 0. EKSTENSI, FUNGSI & TIPE ENUM
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS btree_gist;   -- untuk exclusion constraint payroll

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TYPE po_status          AS ENUM ('ORDERED','APPROVED','PARTIALLY_RECEIVED','COMPLETED','CANCELLED');
CREATE TYPE gr_status          AS ENUM ('RECEIVED','VERIFIED');
CREATE TYPE do_status          AS ENUM ('PREPARED','IN_TRANSIT','DELIVERED','RETURNED');
CREATE TYPE opname_status      AS ENUM ('DRAFT','WAITING_APPROVAL','APPROVED','REJECTED');
CREATE TYPE opname_reason      AS ENUM ('SUSUT','CACAT','RUSAK','HILANG','KOREKSI');
CREATE TYPE payroll_status     AS ENUM ('DRAFT','SUBMITTED_FOR_APPROVAL','APPROVED','REJECTED','PAID');
CREATE TYPE presence_status    AS ENUM ('HADIR','IZIN','SAKIT','DINAS_LUAR','ALPA');
CREATE TYPE punctuality_status AS ENUM ('TEPAT_WAKTU','TERLAMBAT_1','TERLAMBAT_2','PULANG_CEPAT');
CREATE TYPE pay_scheme         AS ENUM ('BULANAN','HARIAN','BORONGAN','CAMPURAN');
CREATE TYPE spk_status         AS ENUM ('DRAFT','RELEASED','IN_PROGRESS','COMPLETED','CLOSED','CANCELLED');
CREATE TYPE calendar_day_type  AS ENUM ('LIBUR','CUTI_BERSAMA','KERJA');
CREATE TYPE employment_status  AS ENUM ('TRAINING','UJICOBA','LANJUTAN');
CREATE TYPE position_level     AS ENUM ('PJ_SPV','STAFF');
CREATE TYPE warehouse_type     AS ENUM ('KAIN','AKSESORIS','BARANG_JADI');
CREATE TYPE cash_advance_method AS ENUM ('CICIL','LUNAS');
CREATE TYPE transfer_status    AS ENUM ('COMPLETED','CANCELLED');

-- ============================================================================
-- 1. AUTENTIKASI, RBAC, IDEMPOTENSI & AUDIT
-- ============================================================================
CREATE TABLE users (
    id                     BIGSERIAL PRIMARY KEY,
    username               VARCHAR(50)  NOT NULL UNIQUE,
    password_hash          VARCHAR(255) NOT NULL,
    full_name              VARCHAR(100) NOT NULL,
    email                  VARCHAR(150) NULL,
    is_active              BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_login_attempts  INT          NOT NULL DEFAULT 0,
    locked_until           TIMESTAMPTZ  NULL,
    must_change_password   BOOLEAN      NOT NULL DEFAULT FALSE,
    last_login_at          TIMESTAMPTZ  NULL,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_active_locked ON users(is_active, locked_until);

-- Tabel RBAC berikut dibuat oleh migration spatie/laravel-permission, ditulis di sini
-- agar urutan FK jelas. Jika memakai artisan vendor:publish, blok ini tidak perlu dijalankan.
CREATE TABLE roles (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(125) NOT NULL,
    guard_name VARCHAR(125) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_roles_name_guard UNIQUE (name, guard_name)
);

CREATE TABLE permissions (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(125) NOT NULL,
    guard_name VARCHAR(125) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_permissions_name_guard UNIQUE (name, guard_name)
);

CREATE TABLE model_has_roles (
    role_id    BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    model_type VARCHAR(255) NOT NULL,
    model_id   BIGINT NOT NULL,
    PRIMARY KEY (role_id, model_id, model_type)
);
CREATE INDEX idx_mhr_model ON model_has_roles(model_id, model_type);

CREATE TABLE model_has_permissions (
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    model_type    VARCHAR(255) NOT NULL,
    model_id      BIGINT NOT NULL,
    PRIMARY KEY (permission_id, model_id, model_type)
);
CREATE INDEX idx_mhp_model ON model_has_permissions(model_id, model_type);

CREATE TABLE role_has_permissions (
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    role_id       BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (permission_id, role_id)
);

CREATE TABLE idempotency_keys (
    id           BIGSERIAL PRIMARY KEY,
    key          UUID         NOT NULL,
    scope        VARCHAR(60)  NOT NULL,
    user_id      BIGINT       NULL REFERENCES users(id) ON DELETE SET NULL,
    request_hash VARCHAR(64)  NULL,
    response_ref VARCHAR(100) NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_idem_key_scope UNIQUE (key, scope)
);
CREATE INDEX idx_idem_created ON idempotency_keys(created_at);

CREATE TABLE audit_trail_logs (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NULL REFERENCES users(id) ON DELETE SET NULL,
    action     VARCHAR(30) NOT NULL,
    module     VARCHAR(50) NOT NULL,
    record_id  VARCHAR(100) NULL,
    old_values JSONB       NULL,
    new_values JSONB       NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT        NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_audit_user_id        ON audit_trail_logs(user_id);
CREATE INDEX idx_audit_module_created ON audit_trail_logs(module, created_at DESC);
CREATE INDEX idx_audit_created_at     ON audit_trail_logs(created_at DESC);
CREATE INDEX idx_audit_old_values_gin ON audit_trail_logs USING gin (old_values);
CREATE INDEX idx_audit_new_values_gin ON audit_trail_logs USING gin (new_values);

CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      VARCHAR(150) NOT NULL,
    message    TEXT         NOT NULL,
    link_url   VARCHAR(255) NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at    TIMESTAMPTZ  NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_notif_user_unread ON notifications(user_id, is_read, created_at DESC);

CREATE TABLE document_sequences (
    id          BIGSERIAL PRIMARY KEY,
    doc_type    VARCHAR(10) NOT NULL,
    period_key  VARCHAR(6)  NOT NULL,
    last_number BIGINT      NOT NULL DEFAULT 0,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_docseq UNIQUE (doc_type, period_key)
);

-- ============================================================================
-- 2. INVENTORI & PENGADAAN
-- ============================================================================
CREATE TABLE item_categories (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(30)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    description TEXT         NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE warehouses (
    id             BIGSERIAL PRIMARY KEY,
    code           VARCHAR(20)   NOT NULL UNIQUE,
    name           VARCHAR(100)  NOT NULL,
    warehouse_type warehouse_type NOT NULL,
    is_active      BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory_items (
    id                  BIGSERIAL PRIMARY KEY,
    sku                 VARCHAR(50)  NOT NULL UNIQUE,
    name                VARCHAR(150) NOT NULL,
    category_id         BIGINT       NOT NULL REFERENCES item_categories(id) ON DELETE RESTRICT,
    parent_item_id      BIGINT       NULL REFERENCES inventory_items(id) ON DELETE SET NULL,
    color               VARCHAR(50)  NULL,
    size                VARCHAR(10)  NULL,
    last_purchase_price NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    avg_cost            NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sale_price          NUMERIC(15,2) NULL,
    base_unit           VARCHAR(15)  NOT NULL DEFAULT 'METER',
    valuation_method    VARCHAR(20)  NOT NULL DEFAULT 'MOVING_AVERAGE',
    reorder_point       NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at          TIMESTAMPTZ  NULL
);
CREATE INDEX idx_items_category      ON inventory_items(category_id);
CREATE INDEX idx_items_parent        ON inventory_items(parent_item_id);

CREATE TABLE inventory_stocks (
    id            BIGSERIAL PRIMARY KEY,
    warehouse_id  BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    item_id       BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    qty           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    avg_cost      NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    reorder_point NUMERIC(12,2) NULL,
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_stock_wh_item UNIQUE (warehouse_id, item_id),
    CONSTRAINT chk_stock_non_negative CHECK (qty >= 0.00)
);
CREATE INDEX idx_stock_reorder ON inventory_stocks(qty, reorder_point);

CREATE TABLE item_units (
    id                   BIGSERIAL PRIMARY KEY,
    item_id              BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    unit_name            VARCHAR(30)   NOT NULL,
    conversion_ratio     NUMERIC(12,4) NOT NULL DEFAULT 1.0000,
    unit_length_variance NUMERIC(12,4) NULL,
    is_purchase_unit     BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_item_unit     UNIQUE (item_id, unit_name),
    CONSTRAINT chk_ratio_positive CHECK (conversion_ratio > 0)
);

CREATE TABLE vendors (
    id              BIGSERIAL PRIMARY KEY,
    code            VARCHAR(30)  NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    pic_name        VARCHAR(100) NULL,
    phone           VARCHAR(30)  NULL,
    address         TEXT         NULL,
    term_of_payment VARCHAR(50)  NULL DEFAULT 'CASH',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMPTZ  NULL
);

CREATE TABLE customers (
    id               BIGSERIAL PRIMARY KEY,
    code             VARCHAR(30)  NOT NULL UNIQUE,
    name             VARCHAR(150) NOT NULL,
    pic_name         VARCHAR(100) NULL,
    phone            VARCHAR(30)  NULL,
    shipping_address TEXT         NULL,
    email            VARCHAR(150) NULL,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at       TIMESTAMPTZ  NULL
);

CREATE TABLE purchase_orders (
    id                     BIGSERIAL PRIMARY KEY,
    po_number              VARCHAR(50)   NOT NULL UNIQUE,
    vendor_id              BIGINT        NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
    order_date             DATE          NOT NULL,
    expected_delivery_date DATE          NULL,
    status                 po_status     NOT NULL DEFAULT 'ORDERED',
    total_amount           NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    requires_approval      BOOLEAN       NOT NULL DEFAULT FALSE,
    approved_by            BIGINT        NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_at            TIMESTAMPTZ   NULL,
    notes                  TEXT          NULL,
    created_by             BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_po_vendor ON purchase_orders(vendor_id);
CREATE INDEX idx_po_status ON purchase_orders(status);

CREATE TABLE purchase_order_items (
    id                 BIGSERIAL PRIMARY KEY,
    purchase_order_id  BIGINT        NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    item_id            BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    unit_name          VARCHAR(30)   NOT NULL,
    conversion_ratio   NUMERIC(12,4) NOT NULL DEFAULT 1.0000,
    ordered_qty        NUMERIC(12,2) NOT NULL,
    received_qty       NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    ordered_qty_base   NUMERIC(12,2) NOT NULL,
    received_qty_base  NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    unit_price         NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    subtotal           NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_po_qty_positive CHECK (ordered_qty > 0)
);

CREATE TABLE goods_receipts (
    id                 BIGSERIAL PRIMARY KEY,
    gr_number          VARCHAR(50) NOT NULL UNIQUE,
    purchase_order_id  BIGINT      NOT NULL REFERENCES purchase_orders(id) ON DELETE RESTRICT,
    warehouse_id       BIGINT      NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    receipt_date       DATE        NOT NULL,
    delivery_note_ref  VARCHAR(100) NULL,
    received_by        BIGINT      NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status             gr_status   NOT NULL DEFAULT 'RECEIVED',
    notes              TEXT        NULL,
    idempotency_key    VARCHAR(64) NULL UNIQUE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_gr_po ON goods_receipts(purchase_order_id);
CREATE INDEX idx_gr_warehouse ON goods_receipts(warehouse_id);

CREATE TABLE goods_receipt_items (
    id                BIGSERIAL PRIMARY KEY,
    goods_receipt_id  BIGINT        NOT NULL REFERENCES goods_receipts(id) ON DELETE CASCADE,
    po_item_id        BIGINT        NOT NULL REFERENCES purchase_order_items(id) ON DELETE RESTRICT,
    item_id           BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    unit_name         VARCHAR(30)   NOT NULL,
    received_qty      NUMERIC(12,2) NOT NULL,
    conversion_ratio  NUMERIC(12,4) NOT NULL DEFAULT 1.0000,
    base_qty          NUMERIC(12,2) NOT NULL,
    unit_price        NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    defect_qty        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_gr_qty_positive CHECK (received_qty > 0)
);

CREATE TABLE item_lots (
    id                    BIGSERIAL PRIMARY KEY,
    item_id               BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    warehouse_id          BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    goods_receipt_item_id BIGINT        NULL REFERENCES goods_receipt_items(id) ON DELETE SET NULL,
    lot_number            VARCHAR(50)   NULL,
    color_lot             VARCHAR(50)   NULL,
    roll_serial           VARCHAR(50)   NULL,
    actual_length         NUMERIC(12,2) NULL,
    remaining_qty         NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    received_at           TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_lot_remaining CHECK (remaining_qty >= 0)
);
CREATE INDEX idx_lot_item   ON item_lots(item_id, warehouse_id, remaining_qty);
CREATE INDEX idx_lot_serial ON item_lots(roll_serial);

CREATE TABLE item_vendor_histories (
    id                BIGSERIAL PRIMARY KEY,
    item_id           BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    vendor_id         BIGINT        NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    purchase_order_id BIGINT        NULL REFERENCES purchase_orders(id) ON DELETE SET NULL,
    unit_price        NUMERIC(15,2) NOT NULL,
    price_date        DATE          NOT NULL,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_item_vendor_price ON item_vendor_histories(item_id, vendor_id, price_date DESC);

CREATE TABLE inventory_ledger (
    id               BIGSERIAL PRIMARY KEY,
    item_id          BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    warehouse_id     BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    lot_id           BIGINT        NULL REFERENCES item_lots(id) ON DELETE SET NULL,
    transaction_type VARCHAR(30)   NOT NULL,
    reference_type   VARCHAR(50)   NOT NULL,
    reference_id     BIGINT        NOT NULL,
    reference_number VARCHAR(50)   NOT NULL,
    qty_in           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    qty_out          NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    balance_after    NUMERIC(12,2) NOT NULL,
    unit_cost        NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    value_delta      NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    notes            TEXT          NULL,
    created_by       BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ledger_qty CHECK (qty_in >= 0 AND qty_out >= 0)
);
CREATE INDEX idx_ledger_item_time ON inventory_ledger(item_id, warehouse_id, created_at DESC);
CREATE INDEX idx_ledger_warehouse ON inventory_ledger(warehouse_id, created_at DESC);
CREATE INDEX idx_ledger_reference ON inventory_ledger(reference_type, reference_id);
CREATE INDEX idx_ledger_type      ON inventory_ledger(transaction_type);

-- ============================================================================
-- 3. KEPEGAWAIAN, PRESENSI & PENGGAJIAN
-- ============================================================================
CREATE TABLE divisions (
    id         BIGSERIAL PRIMARY KEY,
    code       VARCHAR(20)  NOT NULL UNIQUE,
    name       VARCHAR(100) NOT NULL,
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE job_roles (
    id             BIGSERIAL PRIMARY KEY,
    name           VARCHAR(100)  NOT NULL UNIQUE,
    division_id    BIGINT        NOT NULL REFERENCES divisions(id) ON DELETE RESTRICT,
    position_level position_level NOT NULL DEFAULT 'STAFF',
    description    TEXT          NULL,
    is_active      BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_job_roles_division ON job_roles(division_id);
CREATE INDEX idx_job_roles_level    ON job_roles(position_level);

CREATE TABLE salary_levels (
    id         BIGSERIAL PRIMARY KEY,
    code       VARCHAR(30)  NOT NULL UNIQUE,
    name       VARCHAR(100) NOT NULL,
    level_type VARCHAR(10)  NOT NULL,
    sort_order INT          NOT NULL DEFAULT 0,
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_level_type CHECK (level_type IN ('STAGE','GRADE'))
);
CREATE INDEX idx_salary_level_type ON salary_levels(level_type, sort_order);

CREATE TABLE salary_level_histories (
    id              BIGSERIAL PRIMARY KEY,
    salary_level_id BIGINT        NOT NULL REFERENCES salary_levels(id) ON DELETE CASCADE,
    monthly_amount  NUMERIC(15,2) NOT NULL,
    effective_date  DATE          NOT NULL,
    notes           VARCHAR(255)  NULL,
    created_by      BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_salary_amount_effective UNIQUE (salary_level_id, effective_date),
    CONSTRAINT chk_salary_amount_non_negative CHECK (monthly_amount >= 0)
);
CREATE INDEX idx_salary_amount_date ON salary_level_histories(salary_level_id, effective_date DESC);

CREATE TABLE division_allowance_rates (
    id             BIGSERIAL PRIMARY KEY,
    division_id    BIGINT        NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
    position_level position_level NOT NULL,
    monthly_amount NUMERIC(15,2) NOT NULL,
    effective_date DATE          NOT NULL,
    created_by     BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_div_allowance UNIQUE (division_id, position_level, effective_date),
    CONSTRAINT chk_allowance_non_negative CHECK (monthly_amount >= 0)
);

CREATE TABLE work_schedules (
    id                   BIGSERIAL PRIMARY KEY,
    name                 VARCHAR(100) NOT NULL,
    standard_in_time     TIME         NOT NULL,
    standard_out_time    TIME         NOT NULL,
    grace_period_minutes INT          NOT NULL DEFAULT 10,
    late_tier1_minutes   INT          NOT NULL DEFAULT 30,
    active_days          JSONB        NOT NULL DEFAULT '["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"]'::jsonb,
    is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_schedule_time CHECK (standard_out_time > standard_in_time)
);

CREATE TABLE work_calendars (
    id            BIGSERIAL PRIMARY KEY,
    calendar_date DATE              NOT NULL UNIQUE,
    name          VARCHAR(150)      NOT NULL,
    day_type      calendar_day_type NOT NULL DEFAULT 'LIBUR',
    note          TEXT              NULL,
    created_at    TIMESTAMPTZ       NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_calendar_type ON work_calendars(day_type);

CREATE TABLE employees (
    id                     BIGSERIAL PRIMARY KEY,
    nip                    VARCHAR(30)   NOT NULL UNIQUE,
    fingerprint_pin        VARCHAR(20)   NOT NULL UNIQUE,
    full_name              VARCHAR(150)  NOT NULL,
    phone                  VARCHAR(20)   NULL,
    job_role_id            BIGINT        NOT NULL REFERENCES job_roles(id) ON DELETE RESTRICT,
    work_schedule_id       BIGINT        NOT NULL REFERENCES work_schedules(id) ON DELETE RESTRICT,
    salary_level_id        BIGINT        NOT NULL REFERENCES salary_levels(id) ON DELETE RESTRICT,
    employment_status      employment_status NOT NULL DEFAULT 'TRAINING',
    pay_scheme             pay_scheme    NOT NULL DEFAULT 'BULANAN',
    individual_base_salary NUMERIC(15,2) NULL,
    daily_rate             NUMERIC(15,2) NULL,
    hire_date              DATE          NOT NULL,
    termination_date       DATE          NULL,
    bank_name              VARCHAR(50)   NULL,
    bank_account_number    VARCHAR(50)   NULL,
    is_active              BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at             TIMESTAMPTZ   NULL,
    CONSTRAINT chk_termination_after_hire CHECK (termination_date IS NULL OR termination_date >= hire_date)
);
CREATE INDEX idx_emp_role           ON employees(job_role_id);
CREATE INDEX idx_emp_schedule       ON employees(work_schedule_id);
CREATE INDEX idx_emp_salary_level   ON employees(salary_level_id);
CREATE INDEX idx_emp_active_scheme  ON employees(is_active, pay_scheme);

CREATE TABLE employee_salary_histories (
    id                BIGSERIAL PRIMARY KEY,
    employee_id       BIGINT        NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    salary_level_id   BIGINT        NOT NULL REFERENCES salary_levels(id) ON DELETE RESTRICT,
    employment_status employment_status NOT NULL,
    effective_date    DATE          NOT NULL,
    notes             VARCHAR(255)  NULL,
    created_by        BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_emp_salary_hist ON employee_salary_histories(employee_id, effective_date DESC);

CREATE TABLE penalty_rules (
    id                            BIGSERIAL PRIMARY KEY,
    violation_code                VARCHAR(30)   NOT NULL,
    violation_name                VARCHAR(100)  NOT NULL,
    applies_to                    VARCHAR(30)   NOT NULL,
    point_value                   NUMERIC(4,2)  NOT NULL DEFAULT 1.00,
    affects_attendance_allowance  BOOLEAN       NOT NULL DEFAULT FALSE,
    effective_date                DATE          NOT NULL,
    description                   TEXT          NULL,
    is_active                     BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at                    TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                    TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_penalty_code_effective UNIQUE (violation_code, effective_date),
    CONSTRAINT chk_point_non_negative    CHECK (point_value >= 0)
);

CREATE TABLE payroll_configs (
    id             BIGSERIAL PRIMARY KEY,
    config_key     VARCHAR(60)   NOT NULL,
    config_value   NUMERIC(15,4) NOT NULL,
    value_type     VARCHAR(15)   NOT NULL DEFAULT 'MONEY',
    effective_date DATE          NOT NULL,
    description    VARCHAR(255)  NULL,
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_config_key_effective UNIQUE (config_key, effective_date)
);

CREATE TABLE piece_rate_rates (
    id                    BIGSERIAL PRIMARY KEY,
    name                  VARCHAR(100)  NOT NULL,
    operation             VARCHAR(20)   NOT NULL,
    item_id               BIGINT        NULL REFERENCES inventory_items(id) ON DELETE SET NULL,
    size                  VARCHAR(10)   NULL,
    rate_per_pcs          NUMERIC(12,2) NOT NULL,
    reject_deduction_rate NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    effective_date        DATE          NOT NULL,
    is_active             BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_piece_rate_non_negative CHECK (rate_per_pcs >= 0)
);
CREATE INDEX idx_piece_rate_lookup ON piece_rate_rates(operation, item_id, size, effective_date DESC);

CREATE TABLE attendance_logs (
    id                 BIGSERIAL PRIMARY KEY,
    employee_id        BIGINT             NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    log_date           DATE               NOT NULL,
    scan_in            TIMESTAMPTZ        NULL,
    scan_out           TIMESTAMPTZ        NULL,
    raw_scan_count     INT                NOT NULL DEFAULT 0,
    presence_status    presence_status    NOT NULL DEFAULT 'ALPA',
    punctuality_status punctuality_status NULL,
    late_minutes       INT                NOT NULL DEFAULT 0,
    penalty_points     NUMERIC(4,2)       NOT NULL DEFAULT 0.00,
    overtime_hours     NUMERIC(4,2)       NOT NULL DEFAULT 0.00,
    absence_weight     NUMERIC(4,2)       NOT NULL DEFAULT 0.00,
    custom_point_override NUMERIC(4,2)    NULL,
    custom_point_note  TEXT               NULL,
    is_inferred        BOOLEAN            NOT NULL DEFAULT FALSE,
    correction_reason  TEXT               NULL,
    corrected_by       BIGINT             NULL REFERENCES users(id) ON DELETE SET NULL,
    corrected_at       TIMESTAMPTZ        NULL,
    is_locked          BOOLEAN            NOT NULL DEFAULT FALSE,
    created_at         TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_att_emp_date CHECK (log_date IS NOT NULL),
    CONSTRAINT uk_employee_log_date UNIQUE (employee_id, log_date)
);
CREATE INDEX idx_att_date               ON attendance_logs(log_date);
CREATE INDEX idx_att_presence_punctuality ON attendance_logs(presence_status, punctuality_status);

CREATE TABLE unmapped_attendance_logs (
    id                   BIGSERIAL PRIMARY KEY,
    raw_pin              VARCHAR(50) NOT NULL,
    scan_time            TIMESTAMPTZ NOT NULL,
    scan_type            VARCHAR(20) NULL,
    file_name            VARCHAR(150) NOT NULL,
    file_hash            VARCHAR(64) NULL,
    is_resolved          BOOLEAN     NOT NULL DEFAULT FALSE,
    resolved_employee_id BIGINT      NULL REFERENCES employees(id) ON DELETE SET NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_unmapped_unresolved ON unmapped_attendance_logs(is_resolved, created_at);
CREATE INDEX idx_unmapped_hash       ON unmapped_attendance_logs(file_hash);

CREATE TABLE cash_advances (
    id                  BIGSERIAL PRIMARY KEY,
    employee_id         BIGINT        NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    principal_amount    NUMERIC(15,2) NOT NULL,
    installment_amount  NUMERIC(15,2) NOT NULL,
    outstanding_balance NUMERIC(15,2) NOT NULL,
    payment_method      cash_advance_method NOT NULL DEFAULT 'CICIL',
    status              VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE',
    started_at          DATE          NOT NULL,
    settled_at          DATE          NULL,
    note                TEXT          NULL,
    approved_by         BIGINT        NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_cash_advance_balance CHECK (outstanding_balance >= 0),
    CONSTRAINT chk_cash_advance_positive CHECK (principal_amount > 0 AND installment_amount > 0)
);
CREATE INDEX idx_cash_advance_emp ON cash_advances(employee_id, status);

CREATE TABLE cash_advance_mutations (
    id                  BIGSERIAL PRIMARY KEY,
    cash_advance_id     BIGINT        NOT NULL REFERENCES cash_advances(id) ON DELETE RESTRICT,
    type                VARCHAR(30)   NOT NULL,
    amount              NUMERIC(15,2) NOT NULL DEFAULT 0,
    principal_after     NUMERIC(15,2) NOT NULL DEFAULT 0,
    outstanding_after   NUMERIC(15,2) NOT NULL DEFAULT 0,
    installment_before  NUMERIC(15,2) NULL,
    installment_after   NUMERIC(15,2) NULL,
    payment_channel     VARCHAR(20)   NULL,
    occurred_at         DATE          NOT NULL,
    payroll_id          BIGINT        NULL REFERENCES payrolls(id) ON DELETE SET NULL,
    payroll_item_id     BIGINT        NULL REFERENCES payroll_items(id) ON DELETE SET NULL,
    note                TEXT          NULL,
    created_by          BIGINT        NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_ca_mut_advance ON cash_advance_mutations(cash_advance_id, occurred_at);
CREATE INDEX idx_ca_mut_type    ON cash_advance_mutations(type);

CREATE TABLE payrolls (
    id                      BIGSERIAL PRIMARY KEY,
    payroll_number          VARCHAR(50)   NOT NULL UNIQUE,
    period_start            DATE          NOT NULL,
    period_end              DATE          NOT NULL,
    total_employees         INT           NOT NULL DEFAULT 0,
    total_gross_amount      NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_deduction_amount  NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_net_amount        NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    status                  payroll_status NOT NULL DEFAULT 'DRAFT',
    submitted_by            BIGINT        NULL REFERENCES users(id) ON DELETE RESTRICT,
    submitted_at            TIMESTAMPTZ   NULL,
    approved_by             BIGINT        NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_at             TIMESTAMPTZ   NULL,
    paid_at                 TIMESTAMPTZ   NULL,
    payment_proof_path      VARCHAR(255)  NULL,
    rejection_notes         TEXT          NULL,
    idempotency_key         VARCHAR(64)   NULL UNIQUE,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payroll_period CHECK (period_end >= period_start)
);
CREATE INDEX idx_payroll_period ON payrolls(period_start, period_end);
CREATE INDEX idx_payroll_status ON payrolls(status);

-- Anti-overlap periode: hanya periode yang mengikat (SUBMITTED/APPROVED/PAID) yang dikunci.
ALTER TABLE payrolls
    ADD COLUMN binding_period daterange
    GENERATED ALWAYS AS (
        CASE WHEN status IN ('SUBMITTED_FOR_APPROVAL','APPROVED','PAID')
             THEN daterange(period_start, period_end, '[]')
        END
    ) STORED;

ALTER TABLE payrolls
    ADD CONSTRAINT excl_payroll_period
    EXCLUDE USING gist (binding_period WITH &&);

CREATE TABLE payroll_items (
    id                       BIGSERIAL PRIMARY KEY,
    payroll_id               BIGINT        NOT NULL REFERENCES payrolls(id) ON DELETE CASCADE,
    employee_id              BIGINT        NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    salary_level_code_snapshot VARCHAR(30) NOT NULL,
    employment_status_snapshot employment_status NOT NULL,
    pay_scheme_snapshot      pay_scheme    NOT NULL DEFAULT 'BULANAN',
    attendance_days          INT           NOT NULL DEFAULT 0,
    base_salary              NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    daily_allowance_amount   NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    overtime_hours           NUMERIC(4,2)  NOT NULL DEFAULT 0.00,
    overtime_amount          NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    position_allowance_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    piece_rate_pcs           INT           NOT NULL DEFAULT 0,
    piece_rate_amount        NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    absence_days_effective   NUMERIC(4,2)  NOT NULL DEFAULT 0.00,
    absence_deduction_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sick_days_raw            NUMERIC(4,2)  NOT NULL DEFAULT 0.00,
    total_penalty_points     NUMERIC(4,2)  NOT NULL DEFAULT 0.00,
    penalty_deduction_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    cash_advance_deduction   NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    net_salary               NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    take_home_pay            NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    carry_forward_debt       NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    adjustment_amount        NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    adjustment_note          TEXT          NULL,
    notes                    TEXT          NULL,
    created_at               TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_payitem_payroll_emp UNIQUE (payroll_id, employee_id),
    CONSTRAINT chk_take_home_non_negative CHECK (take_home_pay >= 0),
    CONSTRAINT chk_carry_forward_non_negative CHECK (carry_forward_debt >= 0)
);
CREATE INDEX idx_payitem_emp ON payroll_items(employee_id);

-- ============================================================================
-- 4. PRODUKSI (SPK), LOGISTIK & PENYESUAIAN STOK
-- ============================================================================
CREATE TABLE spk_productions (
    id                     BIGSERIAL PRIMARY KEY,
    spk_number             VARCHAR(50)   NOT NULL UNIQUE,
    model_name             VARCHAR(150)  NOT NULL,
    target_pcs_total       INT           NOT NULL DEFAULT 0,
    tailor_employee_id     BIGINT        NULL REFERENCES employees(id) ON DELETE SET NULL,
    customer_id            BIGINT        NULL REFERENCES customers(id) ON DELETE SET NULL,
    issued_date            DATE          NOT NULL,
    deadline_date          DATE          NULL,
    status                 spk_status    NOT NULL DEFAULT 'DRAFT',
    reconciliation_variance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    closed_at              TIMESTAMPTZ   NULL,
    notes                  TEXT          NULL,
    created_by             BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_spk_status   ON spk_productions(status);
CREATE INDEX idx_spk_tailor   ON spk_productions(tailor_employee_id);
CREATE INDEX idx_spk_deadline ON spk_productions(deadline_date);

CREATE TABLE spk_items (
    id                BIGSERIAL PRIMARY KEY,
    spk_production_id BIGINT      NOT NULL REFERENCES spk_productions(id) ON DELETE CASCADE,
    item_id           BIGINT      NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    size              VARCHAR(10) NOT NULL,
    target_pcs        INT         NOT NULL DEFAULT 0,
    produced_good_pcs INT         NOT NULL DEFAULT 0,
    reject_pcs        INT         NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_spk_item_size UNIQUE (spk_production_id, item_id, size),
    CONSTRAINT chk_spk_target CHECK (target_pcs >= 0)
);

CREATE TABLE spk_materials (
    id                BIGSERIAL PRIMARY KEY,
    spk_production_id BIGINT        NOT NULL REFERENCES spk_productions(id) ON DELETE CASCADE,
    item_id           BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    warehouse_id      BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    lot_id            BIGINT        NULL REFERENCES item_lots(id) ON DELETE SET NULL,
    qty_issued_base   NUMERIC(12,2) NOT NULL,
    issued_at         TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    issued_by         BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_issued_positive CHECK (qty_issued_base > 0)
);
CREATE INDEX idx_spk_mat_spk ON spk_materials(spk_production_id);

CREATE TABLE spk_returns (
    id                BIGSERIAL PRIMARY KEY,
    spk_production_id BIGINT        NOT NULL REFERENCES spk_productions(id) ON DELETE CASCADE,
    item_id           BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    warehouse_id      BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    qty_returned_base NUMERIC(12,2) NOT NULL,
    condition         VARCHAR(20)   NOT NULL DEFAULT 'BAIK',
    returned_at       TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    received_by       BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_returned_positive CHECK (qty_returned_base > 0)
);
CREATE INDEX idx_spk_ret_spk ON spk_returns(spk_production_id);

CREATE TABLE spk_outputs (
    id                BIGSERIAL PRIMARY KEY,
    spk_production_id BIGINT      NOT NULL REFERENCES spk_productions(id) ON DELETE CASCADE,
    spk_item_id       BIGINT      NOT NULL REFERENCES spk_items(id) ON DELETE CASCADE,
    item_id           BIGINT      NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    warehouse_id      BIGINT      NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    size              VARCHAR(10) NOT NULL,
    qty_good          INT         NOT NULL DEFAULT 0,
    qty_reject        INT         NOT NULL DEFAULT 0,
    recorded_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    recorded_by       BIGINT      NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_output_nonneg CHECK (qty_good >= 0 AND qty_reject >= 0)
);
CREATE INDEX idx_spk_out_spk ON spk_outputs(spk_production_id);

CREATE TABLE delivery_orders (
    id                    BIGSERIAL PRIMARY KEY,
    do_number             VARCHAR(50)  NOT NULL UNIQUE,
    customer_id           BIGINT       NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    warehouse_id          BIGINT       NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    delivery_date         DATE         NOT NULL,
    destination_address   TEXT         NOT NULL,
    expedition_name       VARCHAR(100) NULL,
    vehicle_plate_number  VARCHAR(20)  NULL,
    driver_name           VARCHAR(100) NULL,
    status                do_status    NOT NULL DEFAULT 'PREPARED',
    notes                 TEXT         NULL,
    idempotency_key       VARCHAR(64)  NULL UNIQUE,
    created_by            BIGINT       NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_do_customer_status ON delivery_orders(customer_id, status);
CREATE INDEX idx_do_warehouse ON delivery_orders(warehouse_id);

CREATE TABLE delivery_order_items (
    id                BIGSERIAL PRIMARY KEY,
    delivery_order_id BIGINT        NOT NULL REFERENCES delivery_orders(id) ON DELETE CASCADE,
    item_id           BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    size              VARCHAR(10)   NULL,
    shipped_qty       NUMERIC(12,2) NOT NULL,
    unit_name         VARCHAR(15)   NOT NULL DEFAULT 'PCS',
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_shipped_positive CHECK (shipped_qty > 0)
);

CREATE TABLE warehouse_transfers (
    id                BIGSERIAL PRIMARY KEY,
    transfer_number   VARCHAR(50)   NOT NULL UNIQUE,
    from_warehouse_id BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    to_warehouse_id   BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    transfer_date     DATE          NOT NULL,
    status            transfer_status NOT NULL DEFAULT 'COMPLETED',
    notes             TEXT          NULL,
    idempotency_key   VARCHAR(64)   NULL UNIQUE,
    created_by        BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_transfer_diff_warehouse CHECK (from_warehouse_id <> to_warehouse_id)
);

CREATE TABLE warehouse_transfer_items (
    id                    BIGSERIAL PRIMARY KEY,
    warehouse_transfer_id BIGINT        NOT NULL REFERENCES warehouse_transfers(id) ON DELETE CASCADE,
    item_id               BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    lot_id                BIGINT        NULL REFERENCES item_lots(id) ON DELETE SET NULL,
    qty                   NUMERIC(12,2) NOT NULL,
    created_at            TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_transfer_qty_positive CHECK (qty > 0)
);

CREATE TABLE stock_opnames (
    id                          BIGSERIAL PRIMARY KEY,
    opname_number               VARCHAR(50)   NOT NULL UNIQUE,
    warehouse_id                BIGINT        NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    opname_date                 DATE          NOT NULL,
    status                      opname_status NOT NULL DEFAULT 'DRAFT',
    is_blind_count              BOOLEAN       NOT NULL DEFAULT TRUE,
    total_discrepancy_valuation NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    conducted_by                BIGINT        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by                 BIGINT        NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_at                 TIMESTAMPTZ   NULL,
    rejection_notes             TEXT          NULL,
    idempotency_key             VARCHAR(64)   NULL UNIQUE,
    created_at                  TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_opname_status ON stock_opnames(status);
CREATE INDEX idx_opname_warehouse ON stock_opnames(warehouse_id);

CREATE TABLE stock_opname_items (
    id                     BIGSERIAL PRIMARY KEY,
    stock_opname_id        BIGINT        NOT NULL REFERENCES stock_opnames(id) ON DELETE CASCADE,
    item_id                BIGINT        NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    system_stock_qty       NUMERIC(12,2) NOT NULL,
    snapshot_at            TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    physical_stock_qty     NUMERIC(12,2) NOT NULL,
    discrepancy_qty        NUMERIC(12,2) NOT NULL,
    reason                 opname_reason NOT NULL DEFAULT 'KOREKSI',
    unit_cost              NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    discrepancy_valuation  NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    posted_ledger_id       BIGINT        NULL REFERENCES inventory_ledger(id) ON DELETE SET NULL,
    created_at             TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_discrepancy_math
        CHECK (discrepancy_qty = physical_stock_qty - system_stock_qty)
);

CREATE TABLE void_transactions (
    id                  BIGSERIAL PRIMARY KEY,
    original_ledger_id  BIGINT      NOT NULL UNIQUE REFERENCES inventory_ledger(id) ON DELETE RESTRICT,
    reversal_ledger_id  BIGINT      NOT NULL REFERENCES inventory_ledger(id) ON DELETE RESTRICT,
    reason              TEXT        NOT NULL,
    voided_by           BIGINT      NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    voided_at           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notified_direksi    BOOLEAN     NOT NULL DEFAULT FALSE
);
CREATE INDEX idx_void_user ON void_transactions(voided_by);
```

---

## 5. Aturan Integritas Tambahan (Wajib Diimplementasikan)

### 5.1 Trigger `updated_at`

```sql
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','item_categories','inventory_items','item_units','vendors','customers',
    'purchase_orders','item_lots','job_roles','work_schedules','employees',
    'penalty_rules','payroll_configs','piece_rate_rates','attendance_logs',
    'cash_advances','payrolls','spk_productions','delivery_orders','stock_opnames',
    'document_sequences','notifications','divisions','salary_levels','warehouses',
    'inventory_stocks','warehouse_transfers'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I
       FOR EACH ROW EXECUTE FUNCTION set_updated_at();', t, t);
  END LOOP;
END $$;
```

### 5.2 Immutability `audit_trail_logs` (append-only di level database)

```sql
CREATE OR REPLACE FUNCTION forbid_audit_mutation() RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'audit_trail_logs bersifat append-only; % ditolak', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_no_update BEFORE UPDATE ON audit_trail_logs
    FOR EACH ROW EXECUTE FUNCTION forbid_audit_mutation();
CREATE TRIGGER trg_audit_no_delete BEFORE DELETE ON audit_trail_logs
    FOR EACH ROW EXECUTE FUNCTION forbid_audit_mutation();
```

### 5.3 Anti-overlap periode payroll

Diimplementasikan sebagai `EXCLUDE USING gist` pada kolom turunan `binding_period` (§4). Hanya
status `SUBMITTED_FOR_APPROVAL`, `APPROVED`, dan `PAID` yang mengunci rentang, sehingga dua Admin
tidak bisa menghitung periode yang sama secara bersamaan — tetapi draf yang ditolak tetap bisa
diperbaiki. Ini menyelesaikan konflik PM A8.

### 5.4 Kebijakan toleransi penerimaan barang

`purchase_order_items` **tidak** memakai blokir keras terhadap kelebihan kirim. Aturan:
- Kekurangan kirim → `PARTIALLY_RECEIVED`, sisa tetap terbuka.
- Kelebihan $\le$ 5% → diterima, dicatat di `notes` penerimaan.
- Kelebihan > 5% → butuh persetujuan Admin sebelum disimpan.
Ambang 5% disimpan di `payroll_configs`? **Tidak** — ditempatkan sebagai konstanta aplikasi
(`config/konveksi.php`) karena bukan parameter penggajian.

### 5.5 Urutan penguncian untuk mencegah deadlock

Untuk transaksi yang menyentuh banyak SKU dalam satu SPK: kunci baris `inventory_stocks`
**selalu diurutkan menaik berdasarkan `item_id`** (dan `warehouse_id`), bukan berdasarkan urutan input.
Transfer antar gudang mengunci dua baris gudang berurutan menaik berdasarkan `warehouse_id`.
Semua mutasi stok wajib berada dalam `DB::transaction()` dengan `lockForUpdate()`.

### 5.6 Penomoran dokumen atomik

`document_sequences` dikunci dengan `SELECT ... FOR UPDATE` pada (`doc_type`, `period_key`).
Format nomor: `{TYPE}/{YYYYMM}/{URUT:4}`. Ini menyelesaikan pain point "nomor ganda" di PRD §1.1.

### 5.7 Retensi & perlindungan data pribadi

- `audit_trail_logs`: retensi minimum 2 tahun, lalu arsip terpisah.
- `payroll_items` dan `cash_advances`: data upah adalah data pribadi; akses dibatasi peran
  dan setiap pembacaan massal dicatat sebagai `action = 'VIEW_SALARY'`.

---

## 6. Ringkasan Perubahan v1.0 → v1.1

| # | Perubahan | Jenis | Alasan |
| :---: | :--- | :--- | :--- |
| 1 | Kamus data §3 disamakan dengan DDL §4 | Perbaikan | Dua skema bertabrakan; migrasi tidak bisa ditulis |
| 2 | Tipe MySQL → PostgreSQL (`TIMESTAMPTZ`, `NUMERIC`, `BOOLEAN`, `JSONB`) | Perbaikan | Kontradiksi changelog "ratifikasi PostgreSQL 16+" |
| 3 | `roles` → `job_roles`; RBAC pindah ke Spatie | Keputusan | Review: `spatie/laravel-permission` disebut tapi skemanya tidak ada |
| 4 | `users.role` dihapus | Perbaikan | Digantikan `model_has_roles` |
| 5 | `spk_productions`, `spk_items`, `spk_materials`, `spk_returns`, `spk_outputs` | Baru | Review PM B1 (kritis) |
| 6 | `piece_rate_rates`, `employees.pay_scheme`, `payroll_items.piece_rate_*` | Baru | Review PM A1 (kritis) |
| 7 | `presence_status` dipisah dari `punctuality_status` | Perbaikan | Pegawai telat kehilangan tunjangan hadir |
| 8 | `penalty_rules` + `applies_to` + `effective_date`; `payroll_configs` | Baru/Lengkap | Review PM A2 |
| 9 | `work_calendars` | Baru | Review PM A3 |
| 10 | `cash_advances` + `carry_forward_debt`; hapus `chk_net_salary_non_negative` | Baru/Perbaikan | Review PM A4; gaji minus wajib tersimpan |
| 11 | `payrolls.status` + `PAID`, `paid_at`, `payment_proof_path` | Baru | Review PM A6 |
| 12 | `idempotency_keys` + kolom `idempotency_key` di 4 dokumen | Baru | Review PM C3 (kritis) |
| 13 | `delivery_orders.customer_id` FK (dulu teks) | Perbaikan | Surat Jalan tak terhubung ke Master Pelanggan |
| 14 | `stock_opname_items.snapshot_at`, `posted_ledger_id`; opname delta | Perbaikan | Review PM B2 |
| 15 | `is_blind_count` | Baru | Review PM B2 |
| 16 | `item_lots`, `item_units.unit_length_variance` | Baru | Review PM B4 |
| 17 | `inventory_items.avg_cost`, `valuation_method`, `parent_item_id` | Baru | Review PM B3, B8 |
| 18 | `purchase_orders` + `APPROVED`, `requires_approval`, `approved_by` | Baru | Review PM B7 |
| 19 | `spk_outputs.qty_reject`; `goods_receipt_items.defect_qty` | Baru | Review PM B7 |
| 20 | `void_transactions` + UNIQUE `original_ledger_id`, `notified_direksi` | Perbaikan | Cegah void ganda |
| 21 | `document_sequences` | Baru | Nomor dokumen ganda |
| 22 | Constraint & trigger (§5) | Baru | Integritas di level database |
| 23 | Semua tabel master + `deleted_at` | Konsistensi | NFR-SEC-04 |

---

## 7. Ringkasan Perubahan v1.1 → v1.2 (Penyesuaian PM)

| # | Perubahan | Jenis | Alasan |
| :---: | :--- | :--- | :--- |
| 1 | `salary_levels`, `salary_level_histories`, `employee_salary_histories` | Baru | Gaji dari jenjang/grade dinamis, nominal dapat diedit/ditambah |
| 2 | `job_role_salary_histories` dihapus | Dihapus | Gaji tidak lagi per jabatan |
| 3 | `divisions`, `division_allowance_rates` | Baru | Tunjangan jabatan PJ/SPV vs staf per divisi, pro-rata |
| 4 | `employees.salary_level_id`, `employment_status` | Baru | Status hanya label; nominal dari master |
| 5 | `warehouses`, `inventory_stocks` | Baru | Tiga gudang; saldo per gudang |
| 6 | `inventory_items.current_stock` dihapus | Dihapus | Saldo pindah ke `inventory_stocks` |
| 7 | `warehouse_transfers`, `warehouse_transfer_items` | Baru | Transfer stok antar gudang |
| 8 | `warehouse_id` pada ledger, lot, GR, SPK material, delivery, opname | Baru | Semua mutasi terikat gudang |
| 9 | `cash_advances.payment_method`, `settled_at` | Baru | Kasbon `CICIL`/`LUNAS` |
| 10 | `attendance_logs.absence_weight`, custom point | Baru | Potongan absen & override |
| 11 | `payroll_items` snapshot jenjang/grade, tunjangan jabatan, potongan absen | Baru | Formula payroll v1.6 |
| 12 | `payroll_configs` kunci baru (hadir 10rb, lembur 10rb, pembagi 26, sakit 3) | Perbaikan | Pengali lembur lama tidak dipakai |
| 13 | Satuan `PACK` + `warehouse_type` | Baru | Pack/Rol/Pcs, Meter tetap dasar kain |
| 14 | Trigger `updated_at` untuk tabel baru | Perbaikan | Konsistensi audit |
