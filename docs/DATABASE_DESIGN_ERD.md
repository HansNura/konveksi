# Dokumen Perancangan Data & Entity Relationship Diagram (ERD)
## Sistem Manajemen Operasional Terintegrasi Konveksi & Garmen

Dokumen ini memuat arsitektur dan spesifikasi perancangan basis data relasional (*Relational Database Design*) yang terbagi ke dalam 3 tingkatan perancangan formal:
1. **Perancangan Konseptual (*Conceptual Data Model / CDM*)**: Identifikasi entitas inti, batasan domain bisnis, dan aturan kardinalitas relasi.
2. **Perancangan Fisikal (*Physical Data Model / PDM / Visual ERD*)**: Diagram ERD lengkap menggunakan standar notasi relasional Mermaid, atribut kunci (*Primary Key*, *Foreign Key*), dan kardinalitas.
3. **Kamus Data & Struktur Tabel Fisik (*Data Dictionary & Table Schema*)**: Rincian definisi teknis setiap tabel, nama kolom, tipe data, batasan (*constraints*), nilai bawaan (*default*), pengindeksan (*indexes*), dan deskripsi fungsi bisnis.

---

## 1. Perancangan Data Konseptual (*Conceptual Data Model*)

### 1.1 Identifikasi Entitas Utama per Modul
Basis data sistem operasional konveksi dibagi ke dalam 4 domain entitas utama:

```
[Domain 1: Keamanan, Autentikasi & Jejak Audit]
├── USERS (Akun pengguna sistem: Admin, Gudang, Direksi)
├── AUDIT_TRAIL_LOGS (Log rekaman kronologis append-only setiap mutasi data)
└── NOTIFICATIONS (Notifikasi lencana in-app antar peran pengguna)

[Domain 2: Kepegawaian, Presensi & Penggajian Dinamis]
├── ROLES (Master jabatan: Penjahit, Pemotong, Finisher, Admin, Gudang)
├── ROLE_SALARY_HISTORIES (Riwayat standar gaji pokok berdasarkan tanggal efektif)
├── WORK_SCHEDULES (Jadwal jam kerja, toleransi keterlambatan, hari aktif)
├── EMPLOYEES (Data profil induk pegawai beserta pemetaan PIN fingerprint)
├── PENALTY_RULES (Aturan bobot denda poin pelanggaran kedisiplinan)
├── PAYROLL_CONFIGS (Parameter tarif Rp/poin, tunjangan hadir, upah lembur)
├── ATTENDANCE_LOGS (Log scan mentah fingerprint terdeduplikasi)
├── DAILY_ATTENDANCES (Rekapitulasi kehadiran harian: jam, status, poin, lembur)
├── UNMAPPED_ATTENDANCE_LOGS (Log scan dari PIN yang belum terpetakan ke pegawai)
├── PAYROLLS (Header draf penggajian bulanan dan status otorisasi Direksi)
└── PAYROLL_ITEMS (Rincian komponen pendapatan, denda poin, dan potongan kasbon per pegawai)

[Domain 3: Inventori, Multi-Satuan & Pengadaan Bahan]
├── ITEM_CATEGORIES (Kategori barang: Bahan Baku Kain, Aksesoris, Pakaian Jadi)
├── INVENTORY_ITEMS (Katalog barang: SKU, nama, varian warna/ukuran, HPP, stok dasar)
├── ITEM_UNITS (Konfigurasi multi-satuan & rasio pengali konversi ke Satuan Dasar)
├── VENDORS (Master mitra penyuplai bahan baku kain & aksesoris)
├── CUSTOMERS (Master pelanggan / klien pemesan pakaian jadi kemeja)
├── ITEM_VENDOR_HISTORIES (Riwayat pencatatan harga beli terakhir per vendor)
├── PURCHASE_ORDERS (Header pesanan pembelian bahan baku ke vendor)
├── PURCHASE_ORDER_ITEMS (Rincian kuantitas Roll/Meter dan harga beli pada PO)
├── GOODS_RECEIPTS (Header bukti penerimaan fisik bahan kain dari vendor)
├── GOODS_RECEIPT_ITEMS (Rincian kuantitas fisik kain yang diterima gudang)
└── INVENTORY_LEDGER (Buku besar mutasi persediaan: masuk, keluar, saldo, HPP, referensi)

[Domain 4: Operasional Jahit, Logistik & Penyesuaian Stok]
├── SPK_PRODUCTIONS (Surat Perintah Kerja potong/jahit untuk divisi produksi)
├── DISPATCHES (Header pengiriman barang jadi ke pelanggan & status kirim)
├── DISPATCH_ITEMS (Rincian kemeja jadi, variasi ukuran, dan kuantitas kirim)
├── STOCK_OPNAMES (Header sesi cek fisik opname dan otorisasi Direksi)
├── STOCK_OPNAME_ITEMS (Rincian selisih fisik vs sistem, alasan, dan valuasi kerugian)
└── VOID_TRANSACTIONS (Pencatatan pembatalan transaksi inventori <= 24 jam)
```

### 1.2 Aturan Bisnis & Kardinalitas Relasi (*Business Rules*)
1. **Kepegawaian & Gaji:**
   - 1 `ROLES` dapat memiliki banyak `EMPLOYEES` ($1 : N$).
   - 1 `ROLES` memiliki riwayat perubahan gaji di `ROLE_SALARY_HISTORIES` ($1 : N$).
   - 1 `WORK_SCHEDULES` dapat ditautkan ke banyak `EMPLOYEES` ($1 : N$).
   - 1 `EMPLOYEES` memiliki banyak rekaman kehadiran di `DAILY_ATTENDANCES` ($1 : N$).
   - 1 `PAYROLLS` memiliki banyak baris rincian slip gaji di `PAYROLL_ITEMS` ($1 : N$).
2. **Multi-Satuan Inventori & Ledger:**
   - 1 `ITEM_CATEGORIES` memiliki banyak `INVENTORY_ITEMS` ($1 : N$).
   - 1 `INVENTORY_ITEMS` memiliki banyak konversi satuan di `ITEM_UNITS` ($1 : N$).
   - Saldo stok fisik selalu disimpan mutlak dalam **Satuan Dasar terkecil** (`base_unit`: Meter/Pcs).
   - Setiap mutasi persediaan (masuk, keluar, opname, void) **WAJIB** mencatat 1 baris transaksi di `INVENTORY_LEDGER` yang menghitung saldo akhir berjalan (*running balance*).
3. **Pengadaan (PO) & Penerimaan Bertahap:**
   - 1 `VENDORS` dapat menerima banyak `PURCHASE_ORDERS` ($1 : N$).
   - 1 `PURCHASE_ORDERS` memiliki banyak baris item di `PURCHASE_ORDER_ITEMS` ($1 : N$).
   - 1 `PURCHASE_ORDERS` dapat memiliki beberapa kali penerimaan parsial di `GOODS_RECEIPTS` ($1 : N$).
4. **Logistik Pengiriman & Stock Opname:**
   - 1 `CUSTOMERS` dapat menerima banyak pengiriman di `DISPATCHES` ($1 : N$).
   - 1 `STOCK_OPNAMES` memiliki banyak item pemeriksaan fisik di `STOCK_OPNAME_ITEMS` ($1 : N$).

---

## 2. Perancangan Fisikal (*Physical Data Model / Visual ERD*)

Berikut adalah diagram relasi entitas fisik (ERD) lengkap dengan penanda Primary Key (PK), Foreign Key (FK), dan kardinalitas antar tabel:

```mermaid
erDiagram
    %% ==========================================
    %% DOMAIN 1: AUTH & AUDIT
    %% ==========================================
    USERS ||--o{ AUDIT_TRAIL_LOGS : "mencatat aktivitas"
    USERS ||--o{ NOTIFICATIONS : "menerima"

    %% ==========================================
    %% DOMAIN 2: PAYROLL & ATTENDANCE
    %% ==========================================
    ROLES ||--o{ EMPLOYEES : "dimiliki oleh"
    ROLES ||--o{ ROLE_SALARY_HISTORIES : "memiliki riwayat gaji"
    WORK_SCHEDULES ||--o{ EMPLOYEES : "diikuti oleh"
    EMPLOYEES ||--o{ ATTENDANCE_LOGS : "memiliki scan"
    EMPLOYEES ||--o{ DAILY_ATTENDANCES : "memiliki rekap harian"
    EMPLOYEES ||--o{ PAYROLL_ITEMS : "menerima gaji"
    PAYROLLS ||--o{ PAYROLL_ITEMS : "memuat baris rincian"
    USERS ||--o{ PAYROLLS : "disubmit/diapprove oleh"

    %% ==========================================
    %% DOMAIN 3: INVENTORY, UNITS & PURCHASING
    %% ==========================================
    ITEM_CATEGORIES ||--o{ INVENTORY_ITEMS : "mengelompokkan"
    INVENTORY_ITEMS ||--o{ ITEM_UNITS : "memiliki konversi satuan"
    INVENTORY_ITEMS ||--o{ ITEM_VENDOR_HISTORIES : "memiliki histori harga"
    VENDORS ||--o{ ITEM_VENDOR_HISTORIES : "memasok item"
    VENDORS ||--o{ PURCHASE_ORDERS : "menerima pesanan"
    PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : "memuat item pesanan"
    INVENTORY_ITEMS ||--o{ PURCHASE_ORDER_ITEMS : "dipesan pada"
    PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : "diterima via"
    GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : "memuat item diterima"
    PURCHASE_ORDER_ITEMS ||--o{ GOODS_RECEIPT_ITEMS : "memenuhi baris"

    %% ==========================================
    %% DOMAIN 4: MUTATION, DISPATCH & OPNAME
    %% ==========================================
    INVENTORY_ITEMS ||--o{ INVENTORY_LEDGER : "memiliki riwayat mutasi"
    CUSTOMERS ||--o{ DISPATCHES : "menerima kiriman"
    DISPATCHES ||--o{ DISPATCH_ITEMS : "memuat kemeja dikirim"
    INVENTORY_ITEMS ||--o{ DISPATCH_ITEMS : "dikirim pada"
    STOCK_OPNAMES ||--o{ STOCK_OPNAME_ITEMS : "memuat baris audit"
    INVENTORY_ITEMS ||--o{ STOCK_OPNAME_ITEMS : "diperiksa pada"
    INVENTORY_LEDGER ||--o| VOID_TRANSACTIONS : "dibatalkan oleh"

    %% ==========================================
    %% STRUKTUR ENTITAS LENGKAP
    %% ==========================================
    USERS {
        bigint id PK
        varchar username UK
        varchar password_hash
        varchar full_name
        varchar role "ADMIN, GUDANG, DIREKSI"
        boolean is_active
        int failed_login_attempts
        datetime locked_until
        boolean must_change_password
        datetime created_at
        datetime updated_at
    }

    ROLES {
        bigint id PK
        varchar name UK
        varchar department
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    ROLE_SALARY_HISTORIES {
        bigint id PK
        bigint role_id FK
        decimal base_salary "DECIMAL(15,2)"
        date effective_date
        bigint created_by FK
        datetime created_at
    }

    WORK_SCHEDULES {
        bigint id PK
        varchar name
        time start_time
        time end_time
        int grace_period_minutes
        varchar work_days
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    EMPLOYEES {
        bigint id PK
        varchar nip UK
        varchar full_name
        varchar phone
        bigint role_id FK
        bigint work_schedule_id FK
        varchar fingerprint_pin UK
        date hire_date
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    PENALTY_RULES {
        bigint id PK
        varchar violation_code UK
        varchar violation_name
        int point_value
        varchar description
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    PAYROLL_CONFIGS {
        bigint id PK
        varchar config_key UK
        decimal config_value "DECIMAL(15,2)"
        varchar description
        datetime updated_at
    }

    DAILY_ATTENDANCES {
        bigint id PK
        bigint employee_id FK
        date attendance_date
        time check_in_time
        time check_out_time
        int late_minutes
        varchar status "HADIR, IZIN, SAKIT, ALPA, DINAS"
        int penalty_points
        decimal overtime_hours "DECIMAL(4,2)"
        text notes
        boolean is_locked
        datetime created_at
        datetime updated_at
    }

    PAYROLLS {
        bigint id PK
        date period_start
        date period_end
        int total_employees
        decimal total_gross_amount "DECIMAL(15,2)"
        decimal total_deduction_amount "DECIMAL(15,2)"
        decimal total_net_amount "DECIMAL(15,2)"
        varchar status "DRAFT, SUBMITTED_FOR_APPROVAL, APPROVED, REJECTED"
        bigint submitted_by FK
        datetime submitted_at
        bigint approved_by FK
        datetime approved_at
        text rejection_notes
        varchar idempotency_key UK
        datetime created_at
        datetime updated_at
    }

    PAYROLL_ITEMS {
        bigint id PK
        bigint payroll_id FK
        bigint employee_id FK
        decimal base_salary "DECIMAL(15,2)"
        int attendance_days
        decimal daily_allowance_amount "DECIMAL(15,2)"
        decimal overtime_hours "DECIMAL(4,2)"
        decimal overtime_amount "DECIMAL(15,2)"
        int total_penalty_points
        decimal penalty_deduction_amount "DECIMAL(15,2)"
        decimal cash_advance_deduction "DECIMAL(15,2)"
        decimal net_salary "DECIMAL(15,2)"
        text notes
        datetime created_at
    }

    ITEM_CATEGORIES {
        bigint id PK
        varchar code UK
        varchar name
        text description
        datetime created_at
        datetime updated_at
    }

    INVENTORY_ITEMS {
        bigint id PK
        varchar sku UK
        varchar name
        bigint category_id FK
        varchar color
        varchar size
        decimal hpp_price "DECIMAL(15,2)"
        decimal sale_price "DECIMAL(15,2)"
        varchar base_unit "METER, PCS, BUAH"
        decimal reorder_point "DECIMAL(12,2)"
        decimal current_stock "DECIMAL(12,2)"
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    ITEM_UNITS {
        bigint id PK
        bigint item_id FK
        varchar unit_name "ROLL, LUSIN, YARD"
        decimal conversion_ratio "DECIMAL(10,4)"
        boolean is_purchase_unit
        datetime created_at
        datetime updated_at
    }

    VENDORS {
        bigint id PK
        varchar code UK
        varchar name
        varchar phone
        varchar pic_name
        text address
        varchar payment_terms
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    CUSTOMERS {
        bigint id PK
        varchar code UK
        varchar name
        varchar phone
        varchar pic_name
        text shipping_address
        varchar email
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    PURCHASE_ORDERS {
        bigint id PK
        varchar po_number UK
        bigint vendor_id FK
        date order_date
        date estimated_delivery_date
        varchar status "ORDERED, PARTIALLY_RECEIVED, COMPLETED, CANCELLED"
        decimal total_amount "DECIMAL(15,2)"
        text notes
        bigint created_by FK
        datetime created_at
        datetime updated_at
    }

    PURCHASE_ORDER_ITEMS {
        bigint id PK
        bigint purchase_order_id FK
        bigint item_id FK
        decimal ordered_qty_unit "DECIMAL(12,2)"
        varchar unit_name
        decimal conversion_ratio "DECIMAL(10,4)"
        decimal ordered_qty_base "DECIMAL(12,2)"
        decimal unit_price "DECIMAL(15,2)"
        decimal subtotal_price "DECIMAL(15,2)"
        decimal received_qty_base "DECIMAL(12,2)"
        datetime created_at
    }

    GOODS_RECEIPTS {
        bigint id PK
        varchar receipt_number UK
        bigint purchase_order_id FK
        date receipt_date
        bigint received_by FK
        text notes
        datetime created_at
    }

    GOODS_RECEIPT_ITEMS {
        bigint id PK
        bigint goods_receipt_id FK
        bigint po_item_id FK
        bigint item_id FK
        decimal received_qty_base "DECIMAL(12,2)"
        datetime created_at
    }

    INVENTORY_LEDGER {
        bigint id PK
        bigint item_id FK
        varchar transaction_type "GOODS_RECEIPT, PRODUCTION_OUT, PRODUCTION_IN, DISPATCH_OUT, OPNAME_ADJUSTMENT, VOID_REVERSAL"
        varchar reference_type
        bigint reference_id
        varchar reference_number
        decimal qty_in "DECIMAL(12,2)"
        decimal qty_out "DECIMAL(12,2)"
        decimal balance_after "DECIMAL(12,2)"
        decimal unit_hpp "DECIMAL(15,2)"
        text notes
        bigint created_by FK
        datetime created_at
    }

    DISPATCHES {
        bigint id PK
        varchar dispatch_number UK
        bigint customer_id FK
        date dispatch_date
        varchar courier_name
        varchar vehicle_number
        varchar driver_name
        varchar status "PREPARED, IN_TRANSIT, DELIVERED"
        text notes
        bigint created_by FK
        datetime created_at
        datetime updated_at
    }

    DISPATCH_ITEMS {
        bigint id PK
        bigint dispatch_id FK
        bigint item_id FK
        decimal quantity "DECIMAL(12,2)"
        varchar unit_name
        datetime created_at
    }

    STOCK_OPNAMES {
        bigint id PK
        varchar opname_number UK
        date opname_date
        varchar status "WAITING_APPROVAL, APPROVED, REJECTED"
        decimal total_discrepancy_value "DECIMAL(15,2)"
        bigint conducted_by FK
        bigint approved_by FK
        datetime approved_at
        text rejection_notes
        datetime created_at
        datetime updated_at
    }

    STOCK_OPNAME_ITEMS {
        bigint id PK
        bigint stock_opname_id FK
        bigint item_id FK
        decimal system_stock_qty "DECIMAL(12,2)"
        decimal physical_stock_qty "DECIMAL(12,2)"
        decimal discrepancy_qty "DECIMAL(12,2)"
        varchar reason "SUSUT, CACAT, RUSAK, HILANG, KOREKSI"
        decimal unit_hpp "DECIMAL(15,2)"
        decimal discrepancy_valuation "DECIMAL(15,2)"
        datetime created_at
    }

    VOID_TRANSACTIONS {
        bigint id PK
        bigint original_ledger_id FK
        bigint reversal_ledger_id FK
        text reason
        bigint voided_by FK
        datetime voided_at
    }

    AUDIT_TRAIL_LOGS {
        bigint id PK
        bigint user_id FK
        varchar action "CREATE, UPDATE, DELETE, APPROVE, REJECT, VOID, LOGIN_FAILED"
        varchar module
        varchar record_id
        json old_values
        json new_values
        varchar ip_address
        text user_agent
        datetime created_at
    }

    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        varchar title
        text message
        varchar link_url
        boolean is_read
        datetime read_at
        datetime created_at
    }
```

---

## 3. Kamus Data & Spesifikasi Struktur Tabel Fisik (*Data Dictionary*)

Berikut adalah kamus data terperinci untuk setiap tabel pada skema basis data **PostgreSQL 16+** (kompatibel penuh dengan Laravel 11 Eloquent Migrations):

### 3.1 Domain Keamanan & Pengguna

#### 1. Tabel `users`
Menyimpan kredensial otentikasi akun, peran sistem, dan status keamanan akun pengguna.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `username` | VARCHAR(50) | NO | - | Unique Key, ID login pengguna (tanpa spasi) |
| `password_hash` | VARCHAR(255) | NO | - | Hash sandi menggunakan algoritma Bcrypt/Argon2id |
| `full_name` | VARCHAR(100) | NO | - | Nama lengkap pemilik akun |
| `role` | ENUM('ADMIN','GUDANG','DIREKSI') | NO | 'GUDANG' | Peran pengguna untuk RBAC |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif akun pengguna |
| `failed_login_attempts` | INT UNSIGNED | NO | 0 | Counter kegagalan login beruntun |
| `locked_until` | DATETIME | YES | NULL | Timestamp batas waktu penguncian akun (lockout 15 mnt) |
| `must_change_password` | BOOLEAN | NO | FALSE | Flag wajib ganti sandi saat login perdana |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Waktu pendaftaran akun |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Waktu pembaruan akun |
- **Indexes:** `idx_users_username` (UNIQUE), `idx_users_role`

---

#### 2. Tabel `audit_trail_logs`
Menyimpan riwayat manipulasi data kritis secara *append-only* untuk keperluan investigasi forensik.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `user_id` | BIGINT UNSIGNED | YES | NULL | Foreign Key ke `users(id)` ON DELETE SET NULL |
| `action` | VARCHAR(30) | NO | - | CREATE, UPDATE, DELETE, APPROVE, REJECT, VOID, LOGIN_FAILED |
| `module` | VARCHAR(50) | NO | - | Modul terkait (Payroll, Inventory, PO, Auth) |
| `record_id` | VARCHAR(100) | YES | NULL | ID / Nomor transaksi entitas yang dimanipulasi |
| `old_values` | JSON | YES | NULL | Nilai snapshot data sebelum diubah |
| `new_values` | JSON | YES | NULL | Nilai snapshot data setelah diubah |
| `ip_address` | VARCHAR(45) | YES | NULL | Alamat IP klien IPv4 / IPv6 |
| `user_agent` | TEXT | YES | NULL | Informasi perangkat/browser klien |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Waktu mutasi data dicatat |
- **Indexes:** `idx_audit_user_id`, `idx_audit_module_created`, `idx_audit_created_at`

---

#### 3. Tabel `notifications`
Menyimpan notifikasi lencana operasional in-app untuk pengguna.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `user_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` ON DELETE CASCADE |
| `title` | VARCHAR(150) | NO | - | Judul notifikasi |
| `message` | TEXT | NO | - | Isi ringkasan pesan notifikasi |
| `link_url` | VARCHAR(255) | YES | NULL | Tautan deep linking ke dokumen terkait |
| `is_read` | BOOLEAN | NO | FALSE | Status keterbacaan notifikasi |
| `read_at` | DATETIME | YES | NULL | Waktu pengguna membaca notifikasi |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Waktu notifikasi dibuat |
- **Indexes:** `idx_notif_user_unread` (`user_id`, `is_read`, `created_at`)

---

### 3.2 Domain Kepegawaian, Presensi & Penggajian Dinamis

#### 4. Tabel `roles` & `role_salary_histories`
Menyimpan data master jabatan konveksi dan riwayat nominal standar gaji pokok berdasarkan tanggal efektif.

**Tabel `roles`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `name` | VARCHAR(50) | NO | - | Nama Jabatan (misal: Penjahit, Pemotong, Finisher) UK |
| `department` | VARCHAR(50) | NO | - | Nama Departemen (Produksi, Gudang, HR) |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif jabatan |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |

**Tabel `role_salary_histories`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `role_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `roles(id)` ON DELETE RESTRICT |
| `base_salary` | DECIMAL(15,2) | NO | 0.00 | Standar gaji pokok (IDR) |
| `effective_date`| DATE | NO | - | Tanggal mulai berlaku standar upah ini |
| `created_by` | BIGINT UNSIGNED | YES | NULL | Foreign Key ke `users(id)` ON DELETE SET NULL |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp perubahan |
- **Indexes:** `idx_salary_role_effective` (`role_id`, `effective_date` DESC)

---

#### 5. Tabel `work_schedules` & `employees`
Menyimpan aturan jam kerja harian serta profil identitas pegawai konveksi.

**Tabel `work_schedules`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `name` | VARCHAR(50) | NO | - | Nama Profil Jadwal (misal: "Shift Pagi Jahit") |
| `start_time` | TIME | NO | - | Jam masuk kerja standar (misal: 08:00:00) |
| `end_time` | TIME | NO | - | Jam pulang kerja standar (misal: 17:00:00) |
| `grace_period_minutes` | INT UNSIGNED | NO | 10 | Toleransi telat tanpa penalti poin (menit) |
| `work_days` | VARCHAR(50) | NO | 'MON,TUE,WED,THU,FRI,SAT' | Hari kerja aktif |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif profil jadwal |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |

**Tabel `employees`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `nip` | VARCHAR(30) | NO | - | Unique Key, Nomor Induk Pegawai |
| `full_name` | VARCHAR(100) | NO | - | Nama lengkap pegawai |
| `phone` | VARCHAR(20) | YES | NULL | Nomor kontak pegawai |
| `role_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `roles(id)` ON DELETE RESTRICT |
| `work_schedule_id`| BIGINT UNSIGNED | NO | - | Foreign Key ke `work_schedules(id)` ON DELETE RESTRICT |
| `fingerprint_pin` | VARCHAR(30) | NO | - | Unique Key, ID PIN pada mesin fingerprint |
| `hire_date` | DATE | NO | - | Tanggal mulai bekerja |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif pegawai |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
| `deleted_at` | DATETIME | YES | NULL | Soft delete timestamp |
- **Indexes:** `idx_emp_nip` (UNIQUE), `idx_emp_pin` (UNIQUE), `idx_emp_role_id`

---

#### 6. Tabel `daily_attendances` & `unmapped_attendance_logs`
Menyimpan rekap kehadiran harian per pegawai serta log scan dari PIN yang belum terdaftar.

**Tabel `daily_attendances`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `employee_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `employees(id)` ON DELETE RESTRICT |
| `attendance_date` | DATE | NO | - | Tanggal kehadiran |
| `check_in_time` | TIME | YES | NULL | Jam scan masuk aktual |
| `check_out_time`| TIME | YES | NULL | Jam scan pulang aktual |
| `late_minutes` | INT UNSIGNED | NO | 0 | Durasi menit keterlambatan melewati batas toleransi |
| `status` | ENUM('HADIR','IZIN','SAKIT','ALPA','DINAS') | NO | 'ALPA' | Status kehadiran hasil evaluasi / koreksi |
| `penalty_points`| INT UNSIGNED | NO | 0 | Akumulasi bobot poin denda pada hari ini |
| `overtime_hours`| DECIMAL(4,2) | NO | 0.00 | Durasi jam lembur yang disetujui mandor |
| `notes` | TEXT | YES | NULL | Catatan alasan izin/sakit atau nomor SPK lembur |
| `is_locked` | BOOLEAN | NO | FALSE | Terkunci otomatis saat status payroll `APPROVED` |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
- **Indexes:** `idx_att_emp_date` (`employee_id`, `attendance_date` UNIQUE), `idx_att_date_status`

**Tabel `unmapped_attendance_logs`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `raw_pin` | VARCHAR(50) | NO | - | ID PIN pada file CSV yang tidak ada di master |
| `scan_time` | DATETIME | NO | - | Timestamp scan mentah dari mesin |
| `scan_type` | VARCHAR(20) | YES | NULL | check_in / check_out |
| `file_name` | VARCHAR(150) | NO | - | Nama berkas CSV asal |
| `is_resolved` | BOOLEAN | NO | FALSE | Status apakah sudah dipetakan oleh Admin |
| `resolved_employee_id` | BIGINT UNSIGNED | YES | NULL | Foreign Key ke `employees(id)` |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp import |

---

#### 7. Tabel `payrolls` & `payroll_items`
Menyimpan draf penggajian bulanan, status otorisasi Direksi, dan rincian slip gaji individual.

**Tabel `payrolls`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `period_start` | DATE | NO | - | Tanggal awal periode cut-off penggajian |
| `period_end` | DATE | NO | - | Tanggal akhir periode cut-off penggajian |
| `total_employees` | INT UNSIGNED | NO | 0 | Jumlah pegawai yang diproses dalam periode ini |
| `total_gross_amount` | DECIMAL(15,2) | NO | 0.00 | Total hak kotor gaji sebelum potongan (IDR) |
| `total_deduction_amount`| DECIMAL(15,2) | NO | 0.00 | Total potongan denda poin & kasbon (IDR) |
| `total_net_amount` | DECIMAL(15,2) | NO | 0.00 | Total gaji bersih yang harus dibayarkan konveksi |
| `status` | ENUM('DRAFT','SUBMITTED_FOR_APPROVAL','APPROVED','REJECTED') | NO | 'DRAFT' | Status siklus approval Direksi |
| `submitted_by` | BIGINT UNSIGNED | YES | NULL | Foreign Key ke `users(id)` Admin pengaju |
| `submitted_at` | DATETIME | YES | NULL | Waktu draf diserahkan ke Direksi |
| `approved_by` | BIGINT UNSIGNED | YES | NULL | Foreign Key ke `users(id)` Direksi penyetujui |
| `approved_at` | DATETIME | YES | NULL | Waktu otorisasi persetujuan Direksi |
| `rejection_notes` | TEXT | YES | NULL | Alasan penolakan jika status `REJECTED` |
| `idempotency_key` | VARCHAR(64) | YES | NULL | Unique Key pencegah double submission approve |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
- **Indexes:** `idx_payrolls_period` (`period_start`, `period_end`), `idx_payrolls_status`

**Tabel `payroll_items`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `payroll_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `payrolls(id)` ON DELETE CASCADE |
| `employee_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `employees(id)` ON DELETE RESTRICT |
| `base_salary` | DECIMAL(15,2) | NO | 0.00 | Gaji pokok yang berlaku pada periode ini |
| `attendance_days` | INT UNSIGNED | NO | 0 | Jumlah total hari hadir kerja |
| `daily_allowance_amount`| DECIMAL(15,2)| NO | 0.00 | Total uang makan (Hadir $\times$ Tarif Harian) |
| `overtime_hours` | DECIMAL(4,2) | NO | 0.00 | Total jam lembur yang disetujui |
| `overtime_amount`| DECIMAL(15,2) | NO | 0.00 | Total upah lembur (Jam $\times$ Tarif Lembur) |
| `total_penalty_points` | INT UNSIGNED | NO | 0 | Akumulasi bobot poin pelanggaran kedisiplinan |
| `penalty_deduction_amount`| DECIMAL(15,2)| NO | 0.00 | Potongan denda (Poin $\times$ Tarif Rp/Poin) |
| `cash_advance_deduction` | DECIMAL(15,2)| NO | 0.00 | Potongan cicilan kasbon / pinjaman karyawan |
| `net_salary` | DECIMAL(15,2) | NO | 0.00 | Gaji bersih take home pay (minimal Rp 0.00) |
| `notes` | TEXT | YES | NULL | Catatan khusus penyesuaian slip gaji |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp pembuatan |
- **Indexes:** `idx_payitem_payroll_emp` (`payroll_id`, `employee_id` UNIQUE)

---

### 3.3 Domain Inventori, Multi-Satuan & Pengadaan Bahan

#### 8. Tabel `item_categories` & `inventory_items`
Menyimpan katalog bahan baku kain, aksesoris, dan pakaian jadi kemeja.

**Tabel `inventory_items`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `sku` | VARCHAR(50) | NO | - | Unique Key, Kode SKU Barang |
| `name` | VARCHAR(150) | NO | - | Nama barang (misal: "Katun Toyobo Fodu") |
| `category_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `item_categories(id)` |
| `color` | VARCHAR(50) | YES | NULL | Varian warna/motif kain atau kemeja |
| `size` | VARCHAR(20) | YES | NULL | Varian ukuran (S, M, L, XL, XXL) untuk baju jadi |
| `hpp_price` | DECIMAL(15,2) | NO | 0.00 | Harga Pokok Pembelian per Satuan Dasar (IDR) |
| `sale_price` | DECIMAL(15,2) | YES | NULL | Harga jual (opsional untuk kemeja jadi) |
| `base_unit` | VARCHAR(20) | NO | 'METER' | Satuan terkecil database (METER, PCS, BUAH) |
| `reorder_point` | DECIMAL(12,2) | NO | 0.00 | Batas stok minimum untuk pemicu low-stock alert |
| `current_stock` | DECIMAL(12,2) | NO | 0.00 | Saldo stok fisik aktual saat ini (Wajib $\ge 0$) |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif barang |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
| `deleted_at` | DATETIME | YES | NULL | Soft delete timestamp |
- **Indexes:** `idx_items_sku` (UNIQUE), `idx_items_category`, `idx_items_stock_alert` (`current_stock`, `reorder_point`)

---

#### 9. Tabel `item_units`
Menyimpan aturan multi-satuan dan rasio pengali konversi ke Satuan Dasar.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_items(id)` ON DELETE CASCADE |
| `unit_name` | VARCHAR(30) | NO | - | Nama Satuan Sekunder (misal: "ROLL", "LUSIN") |
| `conversion_ratio` | DECIMAL(10,4) | NO | 1.0000 | Pengali konversi ke base unit ($1\text{ Roll} = 100\text{ M}$) |
| `is_purchase_unit` | BOOLEAN | NO | TRUE | Flag satuan default saat membuat PO vendor |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
- **Indexes:** `idx_item_unit_unique` (`item_id`, `unit_name` UNIQUE)

---

#### 10. Tabel `vendors` & `customers`
Menyimpan data master rekanan bisnis konveksi.

**Tabel `vendors`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `code` | VARCHAR(30) | NO | - | Unique Key, Kode Vendor (misal: "VND-001") |
| `name` | VARCHAR(100) | NO | - | Nama Toko / Vendor Kain |
| `phone` | VARCHAR(30) | NO | - | Nomor kontak vendor |
| `pic_name` | VARCHAR(100) | YES | NULL | Nama Person in Charge (PIC) |
| `address` | TEXT | YES | NULL | Alamat toko/gudang vendor |
| `payment_terms`| VARCHAR(50) | NO | 'TEMPO 30 HARI' | Syarat pembayaran (TUNAI, TEMPO 14/30 HARI) |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
| `deleted_at` | DATETIME | YES | NULL | Soft delete |

**Tabel `customers`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `code` | VARCHAR(30) | NO | - | Unique Key, Kode Pelanggan (misal: "CUST-001") |
| `name` | VARCHAR(100) | NO | - | Nama Pemesan / Klien Konveksi |
| `phone` | VARCHAR(30) | NO | - | Nomor kontak pelanggan |
| `pic_name` | VARCHAR(100) | YES | NULL | Nama PIC pemesan |
| `shipping_address`| TEXT | NO | - | Alamat tujuan pengiriman kemeja jadi |
| `email` | VARCHAR(100) | YES | NULL | Email pelanggan |
| `is_active` | BOOLEAN | NO | TRUE | Status aktif |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
| `deleted_at` | DATETIME | YES | NULL | Soft delete |

---

#### 11. Tabel `purchase_orders` & `purchase_order_items`
Menyimpan dokumen pemesanan bahan baku kain ke vendor.

**Tabel `purchase_orders`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `po_number` | VARCHAR(50) | NO | - | Unique Key, Format: `PO/BULAN/TAHUN/URUT` |
| `vendor_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `vendors(id)` ON DELETE RESTRICT |
| `order_date` | DATE | NO | - | Tanggal dokumen PO diterbitkan |
| `estimated_delivery_date` | DATE | YES | NULL | Estimasi tanggal kiriman barang tiba |
| `status` | ENUM('ORDERED','PARTIALLY_RECEIVED','COMPLETED','CANCELLED') | NO | 'ORDERED' | Status siklus pengadaan |
| `total_amount` | DECIMAL(15,2) | NO | 0.00 | Total nilai tagihan pemesanan (IDR) |
| `notes` | TEXT | YES | NULL | Catatan instruksi pengiriman / warna khusus |
| `created_by` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` Admin pembuat |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
- **Indexes:** `idx_po_number` (UNIQUE), `idx_po_vendor_status`

**Tabel `purchase_order_items`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `purchase_order_id`| BIGINT UNSIGNED| NO | - | Foreign Key ke `purchase_orders(id)` ON DELETE CASCADE |
| `item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_items(id)` ON DELETE RESTRICT |
| `ordered_qty_unit` | DECIMAL(12,2) | NO | - | Kuantitas dalam satuan beli (misal: 10 Roll) |
| `unit_name` | VARCHAR(30) | NO | - | Nama satuan beli saat PO dibuat (misal: "ROLL") |
| `conversion_ratio` | DECIMAL(10,4) | NO | 1.0000 | Nilai pengali konversi saat PO dibuat |
| `ordered_qty_base` | DECIMAL(12,2) | NO | - | Kuantitas setara Satuan Dasar (10 $\times$ 100 = 1000 M) |
| `unit_price` | DECIMAL(15,2) | NO | 0.00 | Harga beli per satuan beli |
| `subtotal_price` | DECIMAL(15,2) | NO | 0.00 | Subtotal harga item |
| `received_qty_base`| DECIMAL(12,2) | NO | 0.00 | Akumulasi kuantitas fisik yang telah diterima |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
- **Indexes:** `idx_poitem_poid_itemid` (`purchase_order_id`, `item_id`)

---

#### 12. Tabel `goods_receipts` & `goods_receipt_items`
Menyimpan bukti penerimaan fisik barang dari vendor oleh staf gudang.

**Tabel `goods_receipts`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `receipt_number` | VARCHAR(50) | NO | - | Unique Key, Format: `GR/BULAN/TAHUN/URUT` |
| `purchase_order_id`| BIGINT UNSIGNED| NO | - | Foreign Key ke `purchase_orders(id)` ON DELETE RESTRICT |
| `receipt_date` | DATE | NO | - | Tanggal fisik barang diterima di gudang |
| `received_by` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` Staf Gudang penerima |
| `notes` | TEXT | YES | NULL | Catatan kondisi fisik kain saat tiba |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |

**Tabel `goods_receipt_items`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `goods_receipt_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `goods_receipts(id)` ON DELETE CASCADE |
| `po_item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `purchase_order_items(id)` |
| `item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_items(id)` |
| `received_qty_base`| DECIMAL(12,2) | NO | - | Kuantitas fisik riil yang diterima dalam Satuan Dasar |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |

---

### 3.4 Domain Mutasi, Buku Besar Stok & Logistik

#### 13. Tabel `inventory_ledger`
Buku besar mutasi seluruh pergerakan persediaan (masuk, keluar, koreksi, dan pembalikan void). Tabel ini menjadi sumber kebenaran tunggal (*Single Source of Truth*) audit stok.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_items(id)` ON DELETE RESTRICT |
| `transaction_type` | VARCHAR(30) | NO | - | `GOODS_RECEIPT`, `PRODUCTION_OUT`, `PRODUCTION_IN`, `DISPATCH_OUT`, `OPNAME_ADJUSTMENT`, `VOID_REVERSAL` |
| `reference_type` | VARCHAR(50) | NO | - | Nama tabel referensi (purchase_orders, dispatches, opnames) |
| `reference_id` | BIGINT UNSIGNED | NO | - | ID baris dokumen referensi |
| `reference_number` | VARCHAR(50) | NO | - | Nomor dokumen (PO-001, SJ-002, SPK-088) |
| `qty_in` | DECIMAL(12,2) | NO | 0.00 | Kuantitas barang masuk dalam Satuan Dasar |
| `qty_out` | DECIMAL(12,2) | NO | 0.00 | Kuantitas barang keluar dalam Satuan Dasar |
| `balance_after` | DECIMAL(12,2) | NO | - | Saldo stok berjalan setelah transaksi |
| `unit_hpp` | DECIMAL(15,2) | NO | 0.00 | Nilai HPP item saat transaksi terjadi |
| `notes` | TEXT | YES | NULL | Catatan pelengkap mutasi |
| `created_by` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` pelaku transaksi |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Waktu transaksi dibukukan |
- **Indexes:** `idx_ledger_item_created` (`item_id`, `created_at` DESC), `idx_ledger_ref` (`reference_type`, `reference_id`), `idx_ledger_type`

---

#### 14. Tabel `dispatches` & `dispatch_items`
Menyimpan riwayat pengiriman pakaian jadi kemeja ke pelanggan dan dokumen Surat Jalan.

**Tabel `dispatches`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `dispatch_number` | VARCHAR(50) | NO | - | Unique Key, Format: `SJ/BULAN/TAHUN/URUT` |
| `customer_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `customers(id)` ON DELETE RESTRICT |
| `dispatch_date` | DATE | NO | - | Tanggal pengiriman barang |
| `courier_name` | VARCHAR(100) | YES | NULL | Nama ekspedisi / armada sendiri |
| `vehicle_number` | VARCHAR(20) | YES | NULL | Nomor polisi kendaraan pengantar |
| `driver_name` | VARCHAR(100) | YES | NULL | Nama sopir pengantar |
| `status` | ENUM('PREPARED','IN_TRANSIT','DELIVERED') | NO | 'PREPARED' | Status perjalanan kiriman |
| `notes` | TEXT | YES | NULL | Catatan koli / instruksi penerimaan |
| `created_by` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` staf pembuat |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
- **Indexes:** `idx_dispatch_number` (UNIQUE), `idx_dispatch_customer_status`

**Tabel `dispatch_items`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `dispatch_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `dispatches(id)` ON DELETE CASCADE |
| `item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_items(id)` ON DELETE RESTRICT |
| `quantity` | DECIMAL(12,2) | NO | - | Kuantitas kemeja yang dikirim (Pcs) |
| `unit_name` | VARCHAR(30) | NO | 'PCS' | Satuan pengiriman |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |

---

#### 15. Tabel `stock_opnames` & `stock_opname_items`
Menyimpan lembar pemeriksaan fisik berkala gudang dan kontrol otorisasi penyesuaian stok Direksi.

**Tabel `stock_opnames`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `opname_number` | VARCHAR(50) | NO | - | Unique Key, Format: `OPN/BULAN/TAHUN/URUT` |
| `opname_date` | DATE | NO | - | Tanggal pelaksanaan opname fisik |
| `status` | ENUM('WAITING_APPROVAL','APPROVED','REJECTED') | NO | 'WAITING_APPROVAL' | Status persetujuan Direksi |
| `total_discrepancy_value` | DECIMAL(15,2)| NO | 0.00 | Estimasi total kerugian/kelebihan material (IDR) |
| `conducted_by` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` Staf Gudang pemeriksa |
| `approved_by` | BIGINT UNSIGNED | YES | NULL | Foreign Key ke `users(id)` Direksi penyetujui |
| `approved_at` | DATETIME | YES | NULL | Timestamp otorisasi Direksi |
| `rejection_notes` | TEXT | YES | NULL | Alasan penolakan jika diminta hitung ulang |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP ON UPDATE | Timestamp diupdate |
- **Indexes:** `idx_opname_number` (UNIQUE), `idx_opname_status`

**Tabel `stock_opname_items`:**
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `stock_opname_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `stock_opnames(id)` ON DELETE CASCADE |
| `item_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_items(id)` ON DELETE RESTRICT |
| `system_stock_qty`| DECIMAL(12,2) | NO | - | Saldo stok sistem saat opname dimulai |
| `physical_stock_qty`| DECIMAL(12,2)| NO | - | Kuantitas fisik aktual hasil cacah gudang |
| `discrepancy_qty` | DECIMAL(12,2) | NO | - | Selisih (Fisik $-$ Sistem) |
| `reason` | ENUM('SUSUT','CACAT','RUSAK','HILANG','KOREKSI') | NO | 'KOREKSI' | Alasan terjadinya perbedaan |
| `unit_hpp` | DECIMAL(15,2) | NO | 0.00 | Nilai HPP item saat opname berlangsung |
| `discrepancy_valuation` | DECIMAL(15,2)| NO | 0.00 | Nilai kerugian finansial (Selisih $\times$ HPP) |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | Timestamp dibuat |

---

#### 16. Tabel `void_transactions`
Menyimpan pencatatan pembatalan transaksi inventori yang berusia $\le 24$ jam.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan & Batasan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | BIGINT UNSIGNED | NO | Auto Increment | Primary Key |
| `original_ledger_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_ledger(id)` transaksi asal |
| `reversal_ledger_id` | BIGINT UNSIGNED | NO | - | Foreign Key ke `inventory_ledger(id)` transaksi jurnal balik |
| `reason` | TEXT | NO | - | Alasan pembatalan transaksi wajib diisi Admin |
| `voided_by` | BIGINT UNSIGNED | NO | - | Foreign Key ke `users(id)` Admin eksekutor |
| `voided_at` | DATETIME | NO | CURRENT_TIMESTAMP | Waktu pembatalan dieksekusi |
- **Indexes:** `idx_void_original` (`original_ledger_id`), `idx_void_user` (`voided_by`)

---

## 4. Skrip Migrasi DDL Fisik (*SQL DDL Migration Script - PostgreSQL 16+*)

Berikut adalah sintaks SQL DDL berstandar **PostgreSQL 16+** yang siap dijalankan sebagai migrasi database awal (kompatibel penuh dengan Laravel 11 Migration Engine):

```sql
-- ============================================================================
-- EKSTENSI & ENUM TYPES POSTGRESQL
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE user_role AS ENUM ('ADMIN', 'GUDANG', 'DIREKSI');
CREATE TYPE po_status AS ENUM ('ORDERED', 'PARTIALLY_RECEIVED', 'COMPLETED', 'CANCELLED');
CREATE TYPE gr_status AS ENUM ('RECEIVED', 'VERIFIED');
CREATE TYPE do_status AS ENUM ('PREPARED', 'IN_TRANSIT', 'DELIVERED', 'RETURNED');
CREATE TYPE opname_status AS ENUM ('DRAFT', 'WAITING_APPROVAL', 'APPROVED', 'REJECTED');
CREATE TYPE opname_reason AS ENUM ('SUSUT', 'CACAT', 'RUSAK', 'HILANG', 'KOREKSI');
CREATE TYPE payroll_status AS ENUM ('DRAFT', 'SUBMITTED_FOR_APPROVAL', 'APPROVED', 'REJECTED');
CREATE TYPE attendance_status AS ENUM ('HADIR', 'TERLAMBAT_1', 'TERLAMBAT_2', 'PULANG_CEPAT', 'IZIN', 'SAKIT', 'ALPA', 'DINAS_LUAR');

-- ============================================================================
-- 1. MODUL AUTENTIKASI, AKUN & AUDIT TRAIL
-- ============================================================================
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role user_role NOT NULL DEFAULT 'GUDANG',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    failed_login_attempts INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ NULL,
    must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_role ON users(role);

CREATE TABLE audit_trail_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(30) NOT NULL,
    module VARCHAR(50) NOT NULL,
    record_id VARCHAR(100) NULL,
    old_values JSONB NULL,
    new_values JSONB NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_audit_user_id ON audit_trail_logs(user_id);
CREATE INDEX idx_audit_module_created ON audit_trail_logs(module, created_at DESC);
CREATE INDEX idx_audit_old_values_gin ON audit_trail_logs USING gin (old_values);
CREATE INDEX idx_audit_new_values_gin ON audit_trail_logs USING gin (new_values);

-- ============================================================================
-- 2. MODUL INVENTORI & PENGADAAN (DILENGKAPI PESSIMISTIC LOCKING & CONVERSION)
-- ============================================================================
CREATE TABLE item_categories (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory_items (
    id BIGSERIAL PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    category_id BIGINT NOT NULL REFERENCES item_categories(id) ON DELETE RESTRICT,
    color VARCHAR(50) NULL,
    size VARCHAR(20) NULL,
    hpp_price NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    sale_price NUMERIC(15,2) NULL,
    base_unit VARCHAR(20) NOT NULL DEFAULT 'METER',
    reorder_point NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    current_stock NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ NULL,
    CONSTRAINT chk_stock_non_negative CHECK (current_stock >= 0.00)
);
CREATE INDEX idx_items_category ON inventory_items(category_id);
CREATE INDEX idx_items_reorder_alert ON inventory_items(current_stock, reorder_point);

CREATE TABLE item_units (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    unit_name VARCHAR(30) NOT NULL,
    conversion_ratio NUMERIC(10,4) NOT NULL DEFAULT 1.0000,
    is_purchase_unit BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_item_unit UNIQUE (item_id, unit_name)
);

CREATE TABLE vendors (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    pic_name VARCHAR(100) NULL,
    phone VARCHAR(30) NULL,
    address TEXT NULL,
    term_of_payment VARCHAR(50) NULL DEFAULT 'CASH',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE purchase_orders (
    id BIGSERIAL PRIMARY KEY,
    po_number VARCHAR(50) NOT NULL UNIQUE,
    vendor_id BIGINT NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
    order_date DATE NOT NULL,
    expected_delivery_date DATE NULL,
    status po_status NOT NULL DEFAULT 'ORDERED',
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    notes TEXT NULL,
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_po_vendor ON purchase_orders(vendor_id);
CREATE INDEX idx_po_status ON purchase_orders(status);

CREATE TABLE purchase_order_items (
    id BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    unit_name VARCHAR(30) NOT NULL,
    ordered_qty NUMERIC(12,2) NOT NULL,
    received_qty NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    unit_price NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    subtotal NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE goods_receipts (
    id BIGSERIAL PRIMARY KEY,
    gr_number VARCHAR(50) NOT NULL UNIQUE,
    purchase_order_id BIGINT NOT NULL REFERENCES purchase_orders(id) ON DELETE RESTRICT,
    receipt_date DATE NOT NULL,
    delivery_note_ref VARCHAR(100) NULL,
    received_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes TEXT NULL,
    status gr_status NOT NULL DEFAULT 'RECEIVED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE goods_receipt_items (
    id BIGSERIAL PRIMARY KEY,
    goods_receipt_id BIGINT NOT NULL REFERENCES goods_receipts(id) ON DELETE CASCADE,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    unit_name VARCHAR(30) NOT NULL,
    received_qty NUMERIC(12,2) NOT NULL,
    conversion_ratio NUMERIC(10,4) NOT NULL DEFAULT 1.0000,
    base_qty NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE delivery_orders (
    id BIGSERIAL PRIMARY KEY,
    do_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(30) NULL,
    destination_address TEXT NOT NULL,
    delivery_date DATE NOT NULL,
    expedition_name VARCHAR(100) NULL,
    vehicle_plate_number VARCHAR(20) NULL,
    status do_status NOT NULL DEFAULT 'PREPARED',
    notes TEXT NULL,
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE delivery_order_items (
    id BIGSERIAL PRIMARY KEY,
    delivery_order_id BIGINT NOT NULL REFERENCES delivery_orders(id) ON DELETE CASCADE,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    shipped_qty NUMERIC(12,2) NOT NULL,
    unit_name VARCHAR(30) NOT NULL DEFAULT 'PCS',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory_ledger (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    transaction_type VARCHAR(30) NOT NULL,
    reference_type VARCHAR(50) NOT NULL,
    reference_id BIGINT NOT NULL,
    reference_number VARCHAR(50) NOT NULL,
    qty_in NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    qty_out NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    balance_after NUMERIC(12,2) NOT NULL,
    unit_hpp NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    notes TEXT NULL,
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_ledger_item_time ON inventory_ledger(item_id, created_at DESC);
CREATE INDEX idx_ledger_reference ON inventory_ledger(reference_type, reference_id);

CREATE TABLE stock_opnames (
    id BIGSERIAL PRIMARY KEY,
    opname_number VARCHAR(50) NOT NULL UNIQUE,
    opname_date DATE NOT NULL,
    status opname_status NOT NULL DEFAULT 'DRAFT',
    total_discrepancy_valuation NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by BIGINT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_at TIMESTAMPTZ NULL,
    rejection_notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE stock_opname_items (
    id BIGSERIAL PRIMARY KEY,
    stock_opname_id BIGINT NOT NULL REFERENCES stock_opnames(id) ON DELETE CASCADE,
    item_id BIGINT NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
    system_stock_qty NUMERIC(12,2) NOT NULL,
    physical_stock_qty NUMERIC(12,2) NOT NULL,
    discrepancy_qty NUMERIC(12,2) NOT NULL,
    reason opname_reason NOT NULL DEFAULT 'KOREKSI',
    unit_hpp NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    discrepancy_valuation NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE void_transactions (
    id BIGSERIAL PRIMARY KEY,
    original_ledger_id BIGINT NOT NULL REFERENCES inventory_ledger(id) ON DELETE RESTRICT,
    reversal_ledger_id BIGINT NOT NULL REFERENCES inventory_ledger(id) ON DELETE RESTRICT,
    reason TEXT NOT NULL,
    voided_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    voided_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_void_original ON void_transactions(original_ledger_id);
CREATE INDEX idx_void_user ON void_transactions(voided_by);

-- ============================================================================
-- 3. MODUL PRESENSI & PENGGAJIAN DINAMIS (PAYROLL)
-- ============================================================================
CREATE TABLE work_schedules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    standard_in_time TIME NOT NULL,
    standard_out_time TIME NOT NULL,
    grace_period_minutes INT NOT NULL DEFAULT 10,
    active_days JSONB NOT NULL DEFAULT '["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    department VARCHAR(50) NOT NULL,
    description TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE role_salary_histories (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    base_salary NUMERIC(15,2) NOT NULL,
    effective_date DATE NOT NULL,
    notes VARCHAR(255) NULL,
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_role_salary_date ON role_salary_histories(role_id, effective_date DESC);

CREATE TABLE employees (
    id BIGSERIAL PRIMARY KEY,
    nip VARCHAR(30) NOT NULL UNIQUE,
    fingerprint_pin VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    work_schedule_id BIGINT NOT NULL REFERENCES work_schedules(id) ON DELETE RESTRICT,
    join_date DATE NOT NULL,
    bank_account_number VARCHAR(50) NULL,
    bank_name VARCHAR(50) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ NULL
);
CREATE INDEX idx_emp_role ON employees(role_id);
CREATE INDEX idx_emp_schedule ON employees(work_schedule_id);

CREATE TABLE attendance_logs (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    log_date DATE NOT NULL,
    scan_in TIMESTAMPTZ NULL,
    scan_out TIMESTAMPTZ NULL,
    status attendance_status NOT NULL DEFAULT 'HADIR',
    overtime_hours NUMERIC(4,2) NOT NULL DEFAULT 0.00,
    notes TEXT NULL,
    corrected_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    corrected_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_employee_log_date UNIQUE (employee_id, log_date)
);
CREATE INDEX idx_attendance_date ON attendance_logs(log_date);

CREATE TABLE penalty_rules (
    id BIGSERIAL PRIMARY KEY,
    rule_name VARCHAR(100) NOT NULL UNIQUE,
    point_deduction NUMERIC(4,2) NOT NULL DEFAULT 1.00,
    rupiah_per_point NUMERIC(15,2) NOT NULL DEFAULT 10000.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payrolls (
    id BIGSERIAL PRIMARY KEY,
    payroll_number VARCHAR(50) NOT NULL UNIQUE,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    total_gross_salary NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_deductions NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_net_salary NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    status payroll_status NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by BIGINT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_at TIMESTAMPTZ NULL,
    rejection_notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payroll_period CHECK (period_end_date >= period_start_date)
);
CREATE INDEX idx_payroll_period ON payrolls(period_start_date, period_end_date);
CREATE INDEX idx_payroll_status ON payrolls(status);

CREATE TABLE payroll_items (
    id BIGSERIAL PRIMARY KEY,
    payroll_id BIGINT NOT NULL REFERENCES payrolls(id) ON DELETE CASCADE,
    employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    base_salary NUMERIC(15,2) NOT NULL,
    attendance_allowance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    overtime_pay NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    point_penalty_deduction NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    cash_advance_deduction NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    net_salary NUMERIC(15,2) NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_net_salary_non_negative CHECK (net_salary >= 0.00)
);
CREATE INDEX idx_payroll_items_emp ON payroll_items(employee_id);
```
