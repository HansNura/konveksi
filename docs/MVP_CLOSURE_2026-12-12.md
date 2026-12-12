# MVP Closure — 2026-12-12

Dokumen ini mencatat eksekusi rencana `~/.commandcode/plans/mvp-prd-full.md` setelah audit 2026-12-11.

## Selesai pada iterasi ini

### P0 / integritas
- Payroll `reject` hanya untuk `SUBMITTED_FOR_APPROVAL`; audit `REJECT`/`APPROVE` semantik.
- Upah borongan dibatasi `issued_date` dalam periode; hanya tarif `is_active`.
- Approve lembur ditolak bila `attendance_logs.is_locked`.
- Import presensi tidak menimpa koreksi manual (`presence_source = MANUAL`); scan masuk/pulang memakai min/max.
- Grade payroll memakai `employee_salary_histories` efektif per `period_end`.
- Output SPK reject tidak lagi masuk stok barang jadi; hanya `qty_good`.
- Opname: alasan wajib bila selisih, riwayat blind-count tidak membocorkan stok sistem, approval memakai delta eksak dan menolak stok negatif.
- `Password::defaults()` min 8 mixed-case + angka berlaku di ganti sandi dan reset; throttle login per IP.
- `AuditTrailLog` immutable di level model.

### Presensi
- Status `SAKIT_SURAT` dan `SAKIT_TANPA_SURAT` (legacy `SAKIT` tetap).
- Profil mesin fingerprint: tabel, preset ZKTeco/Fingerspot, simpan/apply preset di halaman import.
- Pemetaan PIN unmapped: daftar 25 terbaru + aksi petakan ke pegawai, menulis attendance log.
- Evaluasi `PULANG_CEPAT` saat scan pulang < jam pulang standar (tidak menimpa status telat).
- Ringkasan import: jumlah dibuat/unmapped/dilewati.

### Payroll
- Varians: pegawai baru/keluar, perubahan grade, delta tunjangan jabatan, delta potongan absen, delta net.
- Peringatan gaji minus lengkap + carry-forward debt.
- Plafon kasbon dan cicilan mengikuti `payroll_configs` (`cash_advance_max_percent`, `cash_advance_installment_percent`).
- Bulk slip >50 via queue `GeneratePayrollSlipZip`, notifikasi + signed download 24 jam; ≤50 tetap sinkron.

### Inventori / produksi / master
- Item: parent varian, warna, ukuran, harga jual, metode valuasi di create/update backend + form ubah.
- Mitra: edit vendor/pelanggan dari tabel.
- GR: input harga aktual per baris; update `last_purchase_price`, `avg_cost`, ledger, dan riwayat vendor.
- SPK: override Admin untuk stok negatif sementara + alasan wajib, audit `STOCK_OVERRIDE`, notifikasi Direksi.
- Transfer: dukungan `lot_id`, lot dipecah ke gudang tujuan, ledger lot keluar/masuk.
- Dashboard: KPI PO pending, WIP dalam rupiah, analitik payroll hanya dikirim ke Direksi.

### UI / aksesibilitas
- Paginasi 25/50/100 + selector di Attendance, Lembur, Payroll, Pegawai, PO, Mutasi Stok.
- Pencarian debounce 400 ms + filter standar Pegawai, PO, Mutasi Stok.
- Empty state ikon 64×64; touch target mobile utama 44 px; kontras teks diperbaiki; `prefers-reduced-motion`.
- ConfirmDialog untuk approval opname + ringkasan valuasi.

### Migrasi baru
- `2026_12_12_000001_add_presence_source_to_attendance_logs`
- `2026_12_12_000002_create_attendance_machine_profiles`
- `2026_12_12_000003_add_actual_price_to_goods_receipt_items`

## Belum selesai / partial
1. **Standar tabel penuh**: paginasi 25/50/100 dan debounce belum diterapkan ke semua tabel (Users, Mitra, SPK, Delivery, Opname, Audit, Kasbon, Tarif, Payroll Config, Master).
2. **Presensi**: ringkasan error parsing per baris dan peringatan upload duplikat (hash) belum dipecah di UI.
3. **Payroll**: adjustment pasca-`PAID` belum UI/endpoint; test formula BORONGAN/CAMPURAN/carry-forward belum lengkap.
4. **Audit**: aksi semantik baru untuk payroll approve/reject; aksi lain masih memakai HTTP verb.
5. **CSP**: masih Report-Only + `unsafe-inline`/`unsafe-eval`; perlu nonce/hash dan host font.
6. **Infra/UAT**: Docker build, CI PostgreSQL, backup/restore/PITR, UAT 6 peran, 3 merek fingerprint, benchmark PDF/queue belum dapat dieksekusi tanpa environment.
7. **Dokumentasi**: traceability PRD per KF-ID belum diperbarui menyeluruh.

## Super Admin
- Role `SUPER_ADMIN` dengan bypass terpusat pada `User::hasRole/hasAnyRole/hasAllRoles` + `Gate::before`.
- Semua menu tampil untuk Super Admin; hanya Super Admin yang bisa memberi role tersebut.
- Akun dibuat via `php artisan superadmin:create`; detail di `docs/SUPER_ADMIN.md`.

## Gate terakhir
- `php artisan test --compact`: lihat hasil eksekusi terakhir di sesi.
- `npx tsc --noEmit`, `npm run lint`, `npm run build`, `php vendor/bin/pint --test`.
