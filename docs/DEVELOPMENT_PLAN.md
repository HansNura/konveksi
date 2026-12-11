# Rencana Development — Sistem Operasional Konveksi

| Metadata | Keterangan |
| :--- | :--- |
| **Versi** | 1.0 |
| **Basis Dokumen** | PRD v1.6, ERD v1.2, Use Case Diagram/Specifications (28 UC), Activity Diagrams (28 AD), Deployment Guide |
| **Status** | Siap Eksekusi setelah Sprint 0 (menunggu keputusan §7.8 yang tersisa) |
| **Cakupan** | MVP Fase 1: autentikasi/RBAC, kepegawaian & payroll, inventori 3 gudang, SPK, pengadaan, pengiriman, opname, dasbor, audit, PDF/Excel |
| **Target Go-Live** | Akhir Sprint 4 (setelah UAT-4 + parallel run payroll 2 periode) |
| **Pemilik Dokumen** | Tech Lead / System Analyst |

> Dokumen ini adalah peta eksekusi teknis. Sumber kebenaran produk tetap PRD; sumber kebenaran
> skema tetap ERD. Bila terjadi konflik, urutan rujukan: PRD → ERD → Use Case → dokumen ini.

---

## 1. Prinsip Eksekusi

1. **Satu sumber kebenaran.** Setiap task merujuk KF/US di PRD dan tabel di ERD. Tidak ada fitur tanpa rujukan.
2. **Database sebagai pagar terakhir.** Constraint, trigger, exclusion, dan unique key wajib dibuat di migration, bukan hanya validasi aplikasi.
3. **Maker-Checker tidak boleh dilewati.** Admin menyusun, Direksi menyetujui; Admin dilarang mengelola akun Direksi.
4. **Uang & stok tidak boleh floating.** Semua nominal `NUMERIC`, semua kuantitas dalam satuan dasar, semua mutasi masuk `inventory_ledger`.
5. **Idempoten sejak awal.** Seluruh mutasi memakai `idempotency_keys`; nomor dokumen atomik.
6. **Uji formula sebelum UI.** Kalkulasi payroll dan rekonsiliasi SPK diuji dengan data berangka lebih dulu.
7. **UAT per sprint**, bukan hanya di akhir; parallel run payroll wajib sebelum go-live.

---

## 2. Arsitektur & Stack

| Layer | Teknologi | Catatan Implementasi |
| :--- | :--- | :--- |
| Backend | Laravel 13.x / PHP 8.4+ | Service Layer untuk payroll, stok, SPK, opname |
| Integrasi | Inertia.js v2 | Tidak ada REST API terpisah; endpoint internal + Inertia props |
| Frontend | React 18/19 TypeScript | Halaman per modul; form besar dipecah komponen |
| UI | Tailwind CSS + komponen internal | Shadcn/Radix masih backlog; jangan klaim sudah terpasang |
| Tabel | HTML table + Tailwind | TanStack Table masih backlog |
| Grafik | Kartu KPI | Recharts masih backlog |
| Ikon | SVG inline | Lucide React masih backlog |
| Database | PostgreSQL 16+ | ACID, MVCC, JSONB GIN, exclusion constraint, trigger |
| Cache/Queue | Redis 7 | Session, cache, queue CSV & bulk PDF |
| PDF | barryvdh/laravel-dompdf | Rekomendasi hemat RAM; Browsershot hanya bila presisi cetak mutlak |
| Excel/CSV | maatwebsite/excel + openspout | Streaming parser untuk file besar |
| Deployment | Docker multi-stage + Coolify + Traefik | `konveksi.sidewa.id`, auto-SSL |
| CI | GitHub Actions | Pint, PHPStan, test PostgreSQL, build frontend |

### Struktur direktori target

```
app/
├── Actions/                 # operasi atomik (ApprovePayroll, TransferStock, PostOpname)
├── Domain/
│   ├── Payroll/             # calculator, absence, kasbon, tunjangan
│   ├── Inventory/           # stock service, conversion, valuation, transfer
│   ├── Production/          # SPK lifecycle, reconciliation
│   └── Attendance/          # parser, dedup, evaluator
├── Http/
│   ├── Controllers/
│   ├── Middleware/          # Idempotency, RoleScope, SessionTimeout
│   ├── Requests/
│   └── Resources/
├── Models/
├── Policies/                # PayrollPolicy, UserPolicy, WarehousePolicy
├── Services/                # DocumentNumber, AuditLogger, PdfGenerator
└── Jobs/                    # ProcessAttendanceCsv, GenerateBulkPayslips

database/
├── migrations/
├── seeders/
└── factories/

resources/js/
├── Pages/                   # Auth, Dashboard, Employees, Attendance, Payroll, Inventory, SPK, Opname, Reports
├── Components/
└── Layouts/
```

---

## 3. Prasyarat & Environment

### 3.1 Lokal

| Komponen | Versi Minimum |
| :--- | :--- |
| PHP + ekstensi | 8.4 (`pdo_pgsql`, `pgsql`, `mbstring`, `bcmath`, `gd`, `zip`, `intl`, `pcntl`, `opcache`) |
| Composer | 2.x |
| Node.js | 22.x |
| PostgreSQL | 16+ |
| Redis | 7.x |
| Docker | 27.x (opsional untuk paritas produksi) |

### 3.2 Environment wajib

`APP_KEY`, `DB_*`, `REDIS_*`, `SESSION_DRIVER=redis`, `QUEUE_CONNECTION=redis`,
`FILESYSTEM_DISK=local`, `PDF_TEMP_URL_EXPIRATION_MINUTES=60`, `SESSION_SECURE_COOKIE=true`,
`SESSION_HTTP_ONLY=true`. Tidak boleh ada password default di repo.

### 3.3 Perintah awal

```bash
composer install
cp .env.example .env
php artisan key:generate
npm install
npm run build
php artisan migrate --seed
php artisan storage:link
```

---

## 4. Strategi Git, CI & Kualitas

### 4.1 Branch & commit

- `main` = produksi; `develop` = integrasi; `feat/<scope>-<ringkas>`, `fix/<scope>-<ringkas>`.
- Conventional Commits: `feat(payroll): ...`, `fix(inventory): ...`, `docs: ...`.
- Satu PR = satu niat; wajib menyebut KF/US dan tabel ERD yang disentuh.
- Tanpa `Co-authored-by`/footer bot pada commit.

### 4.2 CI wajib per PR

```bash
vendor/bin/pint --test
vendor/bin/phpstan analyse
php artisan test --compact
npm run lint
npx tsc --noEmit
npm run build
```

- Job test memakai service PostgreSQL 16 + Redis 7.
- Migration & seeder dijalankan di database kosong; DDL harus lolos.
- PR merah tidak boleh di-merge.

### 4.3 Quality gate

- Coverage minimum: payroll calculator, stok, transfer, opname, policy ≥ 80%.
- Tidak ada query N+1 pada tabel utama (presensi, mutasi, payroll, opname).
- Semua endpoint mutasi memakai Form Request + Policy + idempotency.

---

## 5. Roadmap Sprint (Ringkas)

| Sprint | Durasi | Fokus | Gate |
| :--- | :--- | :--- | :--- |
| **0** | 1 minggu | Keputusan §7.8 tersisa, spike CSV 3 merek, pilih engine PDF, setup Coolify/repo, jalankan DDL di PostgreSQL bersih | Dokumen keputusan + laporan spike + DDL lolos |
| **1** | 3 minggu | Fondasi, auth, RBAC 6 peran, master data (divisi, jabatan, jenjang/grade, tunjangan, jadwal, kalender, pegawai, barang, 3 gudang, satuan, vendor, pelanggan) | UAT-1 master data |
| **2** | 4 minggu | PO + approval, GR per gudang, stok & transfer, SPK, hasil jahit/retur, pengiriman, opname, void, PDF & notifikasi | UAT-2 alur gudang–produksi |
| **3** | 4 minggu | CSV presensi, koreksi & lembur, payroll (grade, tunjangan, absen, sakit 3→1, borongan, kasbon), approval, slip PDF, audit | UAT-3 + parallel run payroll 1 periode |
| **4** | 3 minggu | Dasbor per gudang, ekspor, audit viewer, backup/WAL, uji beban, UAT-4 + parallel run periode 2, pelatihan, go-live | Go-live checklist |

---

## 6. Work Breakdown per Modul

### 6.1 Fondasi, Autentikasi & RBAC

**Rujukan:** KF-AUTH-01..03, US-AUTH-01..02, UC-AUTH-01..03, AD-AUTH-01..03, ERD `users`, `roles`, `idempotency_keys`, `audit_trail_logs`, `notifications`.

- Setup Laravel + Inertia + React + Tailwind/Shadcn; layout auth & app shell.
- Migration Spatie + seeder 6 peran: `ADMIN`, `ADMIN_GUDANG`, `ADMIN_ABSENSI`, `GUDANG`, `MANDOR`, `DIREKSI`.
- Login username/password; lockout 5×/15 menit; rate limit 10/menit/IP; session timeout (8 jam Gudang/Mandor, 2 jam Admin/Admin Gudang/Admin Absensi/Direksi).
- Policy:
  - `manageUser`: Admin tidak boleh target Direksi (403).
  - `viewSalary`: hanya Admin & Direksi.
  - `manageAttendance`: Admin Absensi & Admin.
  - `manageWarehouse`: Admin Gudang & Admin.
  - Approval gaji/opname/PO: Direksi.
- Audit logger: `CREATE/UPDATE/DELETE/APPROVE/REJECT/VOID/LOGIN_FAILED/LOGIN_SUCCESS/EXPORT/VIEW_SALARY`.
- Idempotency middleware + tabel `idempotency_keys` (key+scope unik, hash mismatch 409).
- Trigger append-only `audit_trail_logs` + trigger `updated_at`.
- Test: matriks RBAC per peran, lockout, rate limit, policy 403, idempotency replay.

**DoD:** seluruh peran bisa login; menu dan aksi sesuai matriks PRD §3.2; tidak ada akses gaji dari Admin Gudang/Admin Absensi.

### 6.2 Master Data Kepegawaian

**Rujukan:** KF-PAY-01..02, US-PAY-01..02, UC-PAY-01..02, AD-PAY-01..02, ERD `divisions`, `job_roles`, `salary_levels`, `salary_level_histories`, `employee_salary_histories`, `work_schedules`, `work_calendars`, `employees`, `division_allowance_rates`.

- CRUD divisi (Lane, Cutting, Persiapan, Maklun, Finishing) + jabatan (`position_level` PJ_SPV/STAFF).
- Master jenjang/grade dinamis:
  - `TRAINING` Rp450.000; `UJICOBA` Rp750.000.
  - `GRADE_D` 1.250.000; `GRADE_C` 1.350.000; `GRADE_B` 1.450.000; `GRADE_A` 1.550.000.
  - Nominal disimpan di `salary_level_histories` dengan `effective_date`; dapat diedit/ditambah.
- Status kepegawaian (`TRAINING`/`UJICOBA`/`LANJUTAN`) hanya label; gaji selalu dari `salary_level_id`.
- Riwayat per pegawai di `employee_salary_histories`.
- Jadwal kerja (jam masuk/pulang, grace period, tier telat, hari aktif) + kalender libur/cuti/Minggu lembur.
- Tunjangan jabatan: `division_allowance_rates` (PJ/SPV 100rb, staf 50rb) dengan effective date.
- Pegawai: NIP/PIN unik, divisi/jabatan, jenjang/grade, skema bayar, tanggal masuk/keluar, rekening.
- Test: validasi NIP/PIN, riwayat efektif, lookup tarif ≤ period_end, tunjangan pro-rata.

**DoD:** master lengkap ter-seed; perubahan nominal membentuk riwayat baru; tidak ada nominal hardcode di kode.

### 6.3 Presensi & Koreksi Kehadiran

**Rujukan:** KF-PAY-04..05, US-PAY-03..04, UC-PAY-04..05, AD-PAY-04..05, ERD `attendance_logs`, `unmapped_attendance_logs`.

- Upload `.csv`/`.xlsx` maks 10 MB; preview 3 baris; column mapping PIN/datetime/status; template profil mesin.
- Deteksi hash file duplikat; dedup scan ≤5 menit; PIN tak dikenal → `unmapped_attendance_logs`.
- Evaluasi keterlambatan dari jadwal + kalender; pisahkan `presence_status` dan `punctuality_status`.
- Koreksi kehadiran oleh Admin Absensi (Alpa → Izin/Sakit/Dinas Luar) + alasan.
- Override `custom_point_override` + `custom_point_note`.
- Perhitungan `absence_weight`: Alpa/Izin = 1; Sakit berturut 1–3 = 1, 4–6 = 2, dst (ceil).
- Input/verifikasi lembur: usulan Mandor → verifikasi Admin Absensi.
- Test parser 3 merek, dedup, baris invalid, PIN unmapped, grouping sakit, override.

**DoD:** file contoh 3 merek lolos; rekap harian benar; koreksi terkunci saat payroll `APPROVED`.

### 6.4 Payroll & Kasbon

**Rujukan:** KF-PAY-03, 06..09, US-PAY-05..08, UC-PAY-06..10, AD-PAY-06..10, ERD `payroll_configs`, `penalty_rules`, `piece_rate_rates`, `cash_advances`, `payrolls`, `payroll_items`.

- Konfigurasi: `attendance_allowance_daily=10000`, `overtime_rate_per_hour=10000`, `absence_divisor_days=26`, `sick_days_per_penalty=3`, `deduction_ceiling_percent`, `penalty_rupiah_per_point`.
- Tabel keputusan denda telat (`penalty_rules`) + tarif poin.
- Tarif borongan per operasi × model × ukuran + potongan reject.
- Kasbon: `CICIL` (cicilan) / `LUNAS` (outstanding penuh di payroll berikutnya), plafon, saldo, `settled_at`.
- Validasi periode anti-overlap terhadap `SUBMITTED_FOR_APPROVAL`/`APPROVED`/`PAID` + exclusion constraint.
- Kalkulasi:
  - `base = salary_level_histories` efektif ≤ period_end.
  - `tunjangan_hadir = HADIR × 10.000`.
  - `lembur = jam terverifikasi × 10.000`.
  - `tunjangan_jabatan = rate × hari aktif / hari kerja`.
  - `hari_absen_efektif = ALPA + IZIN + Σ ceil(sakit/3)`.
  - `potongan_absen = hari_absen_efektif × ((base/26) + 10.000)`.
  - `denda_telat = poin × tarif`.
  - `kasbon` sesuai metode.
  - `borongan = Σ(good×tarif) − Σ(reject×tarif_reject)`.
  - `net = base + tunjangan + lembur + tunjangan_jabatan + borongan − potongan_absen − denda − kasbon + adjustment`.
  - `take_home = GREATEST(net,0)`; `carry_forward_debt = GREATEST(-net,0)`.
- Snapshot di `payroll_items`: kode jenjang/grade, status, tunjangan jabatan, hari absen efektif, potongan absen, sakit mentah.
- Alur: `DRAFT` → `SUBMITTED_FOR_APPROVAL` → `APPROVED`/`REJECTED` → `PAID`; approval Direksi + konfirmasi sandi ulang + idempotency.
- Slip PDF per pegawai/bulk (queue >50), signed URL 60 menit, audit `pdf_document_exported`.
- Test angka: Training/Ujicoba/Grade, hadir, telat, Alpa, Izin, Sakit 3/4/7 hari, lembur, tunjangan pro-rata, kasbon cicil/lunas, borongan good/reject, gaji minus/carry-forward.

**DoD:** parallel run 1 periode selisih 0 atau setiap selisih dijelaskan; approval mengunci data; slip hanya setelah `APPROVED`.

### 6.5 Master Inventori, Gudang & Satuan

**Rujukan:** KF-INV-01..02, US-INV-01, UC-INV-01..02, AD-INV-01..02, ERD `item_categories`, `warehouses`, `inventory_items`, `inventory_stocks`, `item_units`, `item_lots`, `item_vendor_histories`, `vendors`, `customers`.

- Seed 3 gudang: `KAIN`, `AKSESORIS`, `BARANG_JADI`.
- Master barang: SKU unik, kategori, induk-varian, warna, ukuran, gudang default, harga satuan, supplier, reorder point, metode valuasi.
- Satuan: Meter (dasar kain), Pcs (aksesoris/barang jadi), Buah; pembelian Roll/Pack/Lusin/Gross; rasio per item.
- `item_lots`: lot_number, color_lot, roll_serial, actual_length, remaining_qty, `warehouse_id`.
- Saldo per gudang di `inventory_stocks` (`qty`, `avg_cost`, `reorder_point`).
- Saldo awal per gudang sekali, dikunci setelah go-live, diverifikasi opname Direksi, baris `INITIAL_BALANCE`.
- Test: SKU unik, konversi Roll/Pack, lot per gudang, saldo tidak negatif.

**DoD:** tidak ada `current_stock` global; semua saldo per gudang; master siap transaksi.

### 6.6 Pengadaan & Penerimaan Barang

**Rujukan:** KF-INV-03..04, US-INV-02, UC-INV-03..04, AD-INV-03..04, ERD `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`, `inventory_ledger`.

- PO: nomor atomik `PO/YYYYMM/URUT`, vendor, item, qty, harga, gudang tujuan; ambang approval Direksi.
- Status PO: `ORDERED`, `APPROVED`, `PARTIALLY_RECEIVED`, `COMPLETED`, `CANCELLED` (hanya bila belum ada penerimaan).
- GR: pilih PO + gudang tujuan; partial receipt; toleransi kekurangan/kelebihan ≤5%; >5% butuh persetujuan Admin.
- `defect_qty` per baris; update `avg_cost`, `last_purchase_price`, `item_vendor_histories`, `item_lots`.
- Idempotency key wajib; ledger `GOODS_RECEIPT` per gudang.
- Test: partial, over/under, defect, double-submit, PO approval threshold.

**DoD:** saldo hanya bertambah di gudang tujuan; status PO akurat; nomor tidak ganda.

### 6.7 Stok, Transfer & Penyesuaian

**Rujukan:** KF-INV-05, 08..10, 12, US-INV-03, 05..06, 08, UC-INV-05, 08..10, 12, AD-INV-05, 08..10, 12, ERD `inventory_ledger`, `warehouse_transfers`, `warehouse_transfer_items`, `stock_opnames`, `stock_opname_items`, `void_transactions`.

- Mutasi keluar terikat SPK; lock `inventory_stocks` urut `item_id`/`warehouse_id`; hard block stok negatif.
- Jalur darurat "Penerimaan Segera"/override Admin tercatat + notifikasi Direksi.
- Transfer antar gudang: gudang asal ≠ tujuan; lock dua gudang urut `warehouse_id`; `TRANSFER_OUT`/`TRANSFER_IN`; nomor `TRF/YYYYMM/URUT`; idempoten.
- Void ≤24 jam: jurnal `VOID_REVERSAL`, satu transaksi hanya sekali; tolak bila saldo jadi negatif; notifikasi Direksi.
- Opname per gudang: snapshot `system_stock_qty`, blind count, alasan wajib, status `WAITING_APPROVAL`; approval menerapkan delta `qty + (fisik − snapshot)`.
- Test: konkurensi dua staf, transfer paralel, void ganda, opname delta saat ada mutasi berjalan.

**DoD:** semua mutasi punya `warehouse_id` + `balance_after`; tidak ada saldo negatif; opname tidak menimpa mutasi sah.

### 6.8 Produksi (SPK) & Rekonsiliasi

**Rujukan:** KF-INV-05..06, 11, US-INV-07, UC-INV-06, 11, AD-INV-06, 11, ERD `spk_productions`, `spk_items`, `spk_materials`, `spk_returns`, `spk_outputs`.

- SPK: nomor atomik, model, target pcs/ukuran, penjahit/mandor, tenggat, status `DRAFT`→`RELEASED`→`IN_PROGRESS`→`COMPLETED`→`CLOSED`/`CANCELLED`.
- Mutasi kain keluar dari gudang kain; retur sisa kain ke gudang; hasil jahit good/reject per ukuran ke gudang barang jadi.
- Rekonsiliasi: `keluar − retur − (good+reject)×konsumsi`; varians ≠0 → bendera merah dasbor.
- Penutupan hanya bila output & retur lengkap.
- SPK menjadi dasar upah borongan.
- Test: output sebagian, retur, varians positif/negatif, penutupan ditolak, rekonsiliasi dengan lot.

**DoD:** setiap SPK punya jejak kain→hasil→retur; varians terlihat Direksi; upah borongan terhubung.

### 6.9 Pengiriman Barang Jadi

**Rujukan:** KF-INV-07, US-INV-04, UC-INV-07, AD-INV-07, ERD `delivery_orders`, `delivery_order_items`.

- Pilih pelanggan (FK) + gudang barang jadi; qty per SKU/ukuran; ekspedisi/sopir/nopol.
- Validasi stok gudang barang jadi; idempotency; nomor `SJ/YYYYMM/URUT`.
- Status `PREPARED`→`IN_TRANSIT`→`DELIVERED`/`RETURNED`; retur menambah stok `DISPATCH_RETURN`.
- Surat Jalan PDF.
- Test: stok kurang, double-submit, retur pelanggan, status transition.

**DoD:** stok terpotong dari gudang benar; PDF terbit; status logistik akurat.

### 6.10 Dasbor, Audit, Notifikasi & Ekspor

**Rujukan:** KF-DASH-01..03, KF-AUTH-03, US-AUDIT-01, US-NOTIF-01, UC-DASH-01..03, AD-DASH-01..03, ERD `audit_trail_logs`, `notifications`.

- Dasbor valuasi per gudang + total (`inventory_stocks.qty × avg_cost`), WIP kain di penjahit, low-stock per gudang.
- Analitik payroll (Direksi): tren gaji, lembur, denda, tunjangan, SPK varians ≠0.
- Audit viewer: filter tanggal/modul/user/aksi, JSON old/new, ekspor Excel; aksi `VIEW_SALARY`/`EXPORT` dicatat.
- Notifikasi in-app: approval gaji/opname, void, PIN unmapped, PO jatuh tempo, SPK baru/dekat tenggat.
- Ekspor Excel: mutasi, payroll, PO, audit; streaming; audit `EXPORT`.
- Test: agregasi per gudang, empty state, filter audit, badge notifikasi, ekspor tercatat.

**DoD:** angka dasbor sama dengan ledger; tidak ada akses finansial selain Direksi/Admin; ekspor teraudit.

---

## 7. Urutan Migrasi Database

Ikuti dependensi; jangan membuat tabel anak sebelum induk.

1. Ekstensi (`uuid-ossp`, `btree_gist`), fungsi `set_updated_at`, seluruh `CREATE TYPE`.
2. `users`, tabel RBAC Spatie, `idempotency_keys`, `audit_trail_logs`, `notifications`, `document_sequences`.
3. `divisions`, `job_roles`, `salary_levels`, `salary_level_histories`, `division_allowance_rates`, `work_schedules`, `work_calendars`.
4. `employees`, `employee_salary_histories`, `penalty_rules`, `payroll_configs`, `piece_rate_rates`, `attendance_logs`, `unmapped_attendance_logs`, `cash_advances`, `payrolls`, `payroll_items`.
5. `item_categories`, `warehouses`, `inventory_items`, `inventory_stocks`, `item_units`, `vendors`, `customers`, `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`, `item_lots`, `item_vendor_histories`, `inventory_ledger`.
6. `spk_productions`, `spk_items`, `spk_materials`, `spk_returns`, `spk_outputs`, `warehouse_transfers`, `warehouse_transfer_items`, `delivery_orders`, `delivery_order_items`, `stock_opnames`, `stock_opname_items`, `void_transactions`.
7. Integrity object: `EXCLUDE USING gist` payroll, trigger audit append-only, trigger `updated_at`, constraint stok `qty >= 0`, `chk_transfer_diff_warehouse`, `chk_discrepancy_math`.

**Verifikasi:** jalankan seluruh DDL di PostgreSQL 16 bersih; target 48 tabel proyek + 5 Spatie = 53 tabel, tanpa error.

### 7.1 Seeder wajib

1. 6 peran Spatie + akun `admin_konveksi`.
2. 5 divisi + jabatan contoh (`position_level`).
3. `salary_levels` + nominal awal (Training/Ujicoba/Grade D–A).
4. `division_allowance_rates` (PJ_SPV 100rb, STAFF 50rb × 5 divisi).
5. Jadwal kerja + kalender libur tahun berjalan.
6. `payroll_configs` (hadir 10rb, lembur 10rb, pembagi 26, sakit 3, plafon potongan, Rp/poin).
7. `penalty_rules` keterlambatan + `piece_rate_rates` contoh.
8. 3 gudang + satuan + kategori.
9. Vendor/pelanggan contoh.
10. Saldo awal per gudang (sekali, via form khusus + verifikasi opname).

---

## 8. Implementasi Kontrol Kritis

| Kontrol | Implementasi | Bukti Uji |
| :--- | :--- | :--- |
| Stok negatif | `lockForUpdate` + `CHECK qty >= 0` | Uji dua transaksi paralel |
| Nomor dokumen | `document_sequences` + `FOR UPDATE` | Uji 50 request paralel, tidak ada duplikat |
| Payroll overlap | `binding_period` + `EXCLUDE USING gist` | Uji dua periode tumpang tindih |
| Idempotency | tabel `idempotency_keys` + hash | Uji klik ganda/retry |
| Audit immutable | trigger deny UPDATE/DELETE | Uji update/delete ditolak |
| Opname delta | `qty + (fisik − snapshot)` | Uji mutasi berjalan saat approval |
| Blind count | hidden `system_stock_qty` untuk Gudang | Uji response tidak memuat stok sistem |
| Void ganda | UNIQUE `original_ledger_id` | Uji dua void bersamaan |
| Transfer lock | urut `warehouse_id` | Uji transfer berlawanan arah |
| Maker-Checker | Policy + konfirmasi sandi | Uji Admin approve/akses akun Direksi |

---

## 9. Strategi Pengujian

### 9.1 Unit

- Payroll calculator: semua skema (`BULANAN`, `HARIAN`, `BORONGAN`, `CAMPURAN`), grade, tunjangan, absen, sakit, lembur, kasbon, carry-forward.
- Konversi satuan (Roll/Pack/Lusin/Meter/Pcs).
- Rekonsiliasi SPK.
- Valuasi rata-rata bergerak.
- Kelompok sakit berturut (1–3, 4–6, 7–9).

### 9.2 Feature

- Matriks RBAC 6 peran × aksi.
- CRUD master + soft delete.
- Alur PO → GR → SPK → output/retur → Surat Jalan.
- Transfer, opname, void, approval.
- Idempotency replay, lockout, rate limit, session timeout.

### 9.3 Concurrency & load

- Dua mutasi stok bersamaan.
- Dua transfer berlawanan arah.
- Double approve gaji/opname.
- Dua payroll periode overlap.
- Uji beban P95: halaman ≤1.5 dtk, CSV 10.000 baris ≤12 dtk, payroll 200 pegawai ≤8 dtk, PDF tunggal ≤2 dtk.

### 9.4 UAT & parallel run

- UAT-1..UAT-4 per sprint dengan skenario dari use case.
- Parallel run payroll minimal 2 periode melawan Excel lama; setiap selisih wajib dijelaskan.
- Uji restore backup sebelum go-live.

---

## 10. Deployment & Operasional

1. Push `main` → Coolify Git-Ops → Docker multi-stage (Node 22 + PHP 8.4-FPM) → Traefik auto-SSL.
2. `php artisan migrate --force` → `IntegrityConstraintsSeeder` → `InitialSetupSeeder` → `storage:link` → cache config/route/view/event.
3. Queue worker + scheduler (backup, lockout reset, notifikasi).
4. Backup harian + WAL archiving ke luar VPS; RPO ≤15 menit, RTO ≤4 jam; restore drill sebelum go-live & kuartalan.
5. Rollback: Coolify previous deployment; migrasi destruktif dilarang tanpa backup.
6. Observability: log terstruktur, health check, alert queue gagal, disk/RAM VPS.

---

## 11. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| Format CSV fingerprint beragam | Parser gagal | Spike 3 merek di Sprint 0; template mapping + fallback manual |
| Data payroll lama tidak konsisten | Parallel run selisih | Kunci rumus di PRD; uji berangka; selisih dijelaskan per pegawai |
| Kinerja VPS 4GB | PDF/queue lambat | DomPDF; queue; batasi bulk; monitor RAM |
| Stok awal tidak akurat | Dasbor salah | Saldo awal sekali + verifikasi opname Direksi |
| Transfer antar gudang disalahgunakan | Saldo tidak wajar | Audit trail + idempotency + laporan mutasi |
| Maker-Checker diakali | Gaji fiktif | Policy, konfirmasi sandi, audit, larangan akun Direksi |
| Keterlambatan keputusan §7.8 | Sprint 3 terblokir | Sprint 0 menutup keputusan; daftar owner/target |
| Scope creep | MVP mundur | Gate per sprint; perubahan lewat PRD + traceability |

---

## 12. Keputusan Terbuka (§7.8 PRD)

| # | Keputusan | Target | Status |
| :---: | :--- | :--- | :--- |
| 1 | Skema gaji & periode | Sprint 1 | ✅ Selesai (grade + borongan, bulanan) |
| 2 | Maklun internal/luar | Sprint 1 | ✅ Selesai (divisi internal) |
| 3 | Matriks poin keterlambatan | Sprint 3 | ◑ Bobot belum diisi |
| 4 | Tarif lembur | Sprint 3 | ✅ Rp10.000/jam flat |
| 5 | Plafon potongan upah | Sprint 3 | ◑ Angka belum |
| 6 | Aturan kasbon (plafon/approver) | Sprint 3 | ◑ Metode selesai; plafon belum |
| 7 | Ambang approval PO | Sprint 2 | ⏳ Terbuka |
| 8 | Konsumsi kain per pcs | Sprint 2 | ⏳ Terbuka |
| 9 | Saldo awal per gudang | Sebelum go-live | ⏳ Terbuka |
| 10 | Retensi data upah (UU PDP) | Sprint 4 | ⏳ Terbuka |

---

## 13. Go-Live Checklist

- [ ] Seluruh migration + seeder berhasil di PostgreSQL bersih.
- [ ] 6 peran & policy teruji; tidak ada akses gaji dari Admin Gudang/Admin Absensi.
- [ ] Master pegawai, jenjang/grade, tunjangan, gudang, satuan, vendor, pelanggan lengkap.
- [ ] Saldo awal per gudang diverifikasi opname Direksi.
- [ ] UAT-1..UAT-4 lolos; parallel run payroll 2 periode selesai.
- [ ] Uji konkurensi stok/transfer/approval lolos.
- [ ] Backup + WAL + restore drill lolos; backup di luar VPS.
- [ ] PDF PO/SJ/SPK/Slip terbit; signed URL 60 menit.
- [ ] Audit trail immutable; ekspor tercatat.
- [ ] Pelatihan Admin, Admin Gudang, Admin Absensi, Gudang, Mandor, Direksi selesai.
- [ ] Runbook insiden & kontak eskalasi tersedia.
- [ ] Rollback deployment diuji.

---

## 14. Definition of Done

Sebuah task dianggap selesai bila:

1. Kode + migration + seeder + test menyatu dalam satu PR.
2. Merujuk KF/US/UC/AD dan tabel ERD yang relevan.
3. Lolos Pint, PHPStan, test, lint, `tsc`, build.
4. Policy & validasi server-side tersedia; bukan hanya UI.
5. Audit trail dan idempotency (bila mutasi) tercatat.
6. Dokumentasi PRD/ERD/UC/AD diperbarui bila perilaku berubah.
7. Demo/UAT sesuai kriteria penerimaan.

---

## 15. Peta Rujukan Dokumen

| Kebutuhan | Dokumen |
| :--- | :--- |
| Fitur, KF, user story, NFR, §7.8 | `PRD_Sistem_Operasional_Konveksi.md` v1.6 |
| Tabel, kolom, DDL, constraint, trigger | `docs/DATABASE_DESIGN_ERD.md` v1.2 |
| Aktor & relasi use case | `docs/USE_CASE_DIAGRAM.md` |
| Skenario use case | `docs/USE_CASE_SPECIFICATIONS.md` (28 UC) |
| Alur aktivitas & swimlane | `docs/ACTIVITY_DIAGRAMS.md` (28 AD) |
| Deployment, environment, backup | `docs/DEPLOYMENT_GUIDE.md` |
| Riwayat keputusan PM | `docs/TRACEABILITY_REVISI_PM.md` |
| Ringkasan proyek | `README.md` |
