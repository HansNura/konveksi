# Audit Final — Fitur, UI & Keamanan

| Item | Keterangan |
| :--- | :--- |
| Tanggal | 2026-12-11 (update 2026-12-12) |
| Cakupan | Seluruh route/controller/page, RBAC 6 peran + Super Admin, mobile 360 px, dependency, header keamanan |
| Metode | Test suite, Pint/ESLint/build, `composer audit`, `npm audit`, agent-browser |
| Vonis | **Layak internal UAT.** Belum layak produksi penuh karena item infra/UAT di §4. |
| Update | Lihat [`MVP_CLOSURE_2026-12-12.md`](./MVP_CLOSURE_2026-12-12.md) untuk P0, presensi, payroll, GR, SPK, dashboard, dan standar tabel yang sudah ditutup. |

## 1. Gate

| Gate | Hasil |
| :--- | :--- |
| `php artisan test --compact` | **80 passed, 1 skipped, 349 assertions** (2026-12-12) |
| `php vendor/bin/pint --test` | PASS, 168 files |
| `npx eslint resources/js` | PASS |
| `npm run build` | PASS |
| `composer audit --locked` | 0 advisory |
| `npm audit --omit=dev` | 0 vulnerability |
| Browser Admin | 18 halaman 200, 0 console error |
| Browser Direksi | Payroll/PO/Inventory/Jenjang/Tarif 200; Pengguna 403 |
| Browser Mandor | Lembur/Jenjang/Tarif/Pegawai/SPK 200; Payroll 403 |
| Mobile 360 px | Master HR, Master Inventori, Payroll Config, Lembur, Audit tidak overflow |

## 2. Temuan Audit yang Diperbaiki

1. **Payroll Config overflow 13 px di 360 px** — section diberi `min-w-0`.
2. **Slip PDF memakai Inertia `Link`** — diganti `<a target="_blank">` agar PDF tidak diparse Inertia.
3. **Edit jadwal menimpa grace/late tier** — form kini mengisi nilai asli.
4. **ZIP slip gagal** karena nomor payroll mengandung `/` — nama file disanitasi.
5. **Batal Surat Jalan tidak mengembalikan stok** — cancel sekarang membuat ledger `DISPATCH_CANCEL`.
6. **Direksi tidak bisa `PAID`** meski tombol tampil — route dipindah ke grup `ADMIN|DIREKSI`.
7. **Mandor tidak punya UI lembur** — halaman `/attendance/overtime` + nav.
8. **PDF PO/SPK/SJ belum signed** — semua route PDF kini memakai signed URL 60 menit; halaman memakai `pdf_url`.
9. **Bulk slip belum ada** — tombol “Semua Slip ZIP” + endpoint.
10. **Contoh password di deployment guide** — diganti placeholder secret manager.
11. **Master inventori belum ada UI** — halaman Master Inventori + edit barang.
12. **Lot SPK belum bisa dipilih** — select lot di form pengeluaran kain.
13. **Blind count Stock Opname bocor** — peran Gudang masih menerima/melihat `Stok Sistem`; controller kini mengosongkan `stocks` dan UI menyembunyikan kolom untuk Gudang.
14. **Alpa otomatis belum ada** — payroll kini membuat baris `ALPA` untuk hari kerja aktif tanpa scan.
15. **Denda & plafon** — `affects_attendance_allowance` dipakai; plafon membatasi denda lalu kasbon.
16. **Approval payroll** — ringkasan varians, idempotency, dan unggah bukti transfer ditambahkan.
17. **SPK** — status `COMPLETED` otomatis; penutupan menolak target per ukuran yang belum terpenuhi.
18. **Transfer** — baris stok dua gudang dikunci urut `warehouse_id`/`item_id`.
19. **Auth** — password policy mixed-case/angka, login success/failed masuk audit, warning sesi + perpanjang.
20. **UI** — lot GR lengkap, override toleransi GR, WIP, net per divisi, ekspor payroll XLSX.

## 2.1 Gap Khusus PRD yang Belum Selesai

- **Presensi**: profil mesin, `Sakit (dengan/tanpa surat)`, `Pulang Cepat`, dan pemetaan PIN sudah ada; ringkasan error parsing per baris dan peringatan duplikat hash belum.
- **Tabel**: paginasi 25/50/100 + debounce + filter sudah ada di Pegawai/PO/Mutasi; belum semua tabel (Users, Mitra, SPK, Delivery, Opname, Audit, Kasbon, Tarif, Master).
- **Mitra & master**: edit/nonaktif mitra, atribut barang, edit/hapus kategori/gudang/satuan, dan hapus barang sudah ada.
- **Inventori**: override Admin untuk stok darurat sudah ada (bukan “Penerimaan Segera” GR ringkas).
- **PDF**: bulk slip >50 sudah queue; adjustment pasca-`PAID` belum.
- **CSP**: masih Report-Only dengan `unsafe-inline`/`unsafe-eval`.
- **UAT/infra**: Docker, CI PostgreSQL, backup/restore/PITR, concurrency, parallel run, UAT 6 peran, 3 merek mesin, aksesibilitas.

## 3. Keamanan

Sudah benar:
- Semua mutasi memakai `auth` + `role`; 403 diuji browser.
- PDF memakai signed URL; slip hanya `APPROVED`/`PAID`.
- Tidak ada `dangerouslySetInnerHTML`, `eval`, `innerHTML`, atau raw SQL dari input.
- Password/remember token dikecualikan dari audit payload.
- Login lockout, rate limit, CSRF, session regenerate, session timeout.
- Security header dasar + HSTS saat HTTPS.
- Dependency audit bersih.

Sisa risiko:
- **CSP masih Report-Only** dan memuat `unsafe-inline`/`unsafe-eval`; belum enforce.
- Belum ada test otomatis XSS/CSRF.
- `PostgresConstraintTest` baru memeriksa keberadaan constraint/trigger, belum perilaku nyata.
- ZIP bulk berjalan sinkron; payroll sangat besar berpotensi memori tinggi.
- Audit export CSV/XLSX memuat 5000 baris terakhir; belum ada retensi/arsip.

## 4. Sisa Gap

1. Docker build, CI PostgreSQL, backup/restore/PITR belum dieksekusi (butuh VPS).
2. Concurrency, parallel run payroll, UAT 6 peran, 3 merek mesin, aksesibilitas keyboard.
3. CSP enforce + hardening header.
4. UI edit/nonaktif Mitra; edit/hapus kategori/gudang/satuan.
5. Override toleransi GR >5% masih API; belum checkbox UI.
6. Lot GR baru mengisi `lot_number`; `color_lot`, `roll_serial`, `actual_length` belum di UI.
7. Ekspor payroll masih CSV; belum XLSX.
8. `NotificationService::sendToUser` tersedia tetapi belum dipakai untuk notifikasi personal.

## 5. Ponytail Review

Sesuai:
- Reuse OpenSpout/DomPDF/ZipArchive, tidak menambah dependency.
- Controller tipis; logika di service.
- Halaman master memakai pola form/table yang sama.
- Tidak ada abstraksi baru untuk satu pemakai.

Bisa dirapikan:
- Form master HR/Inventori cukup panjang; bisa diekstrak komponen `Field` bersama.
- `baseSalary()` masih duplikat antara `CashAdvanceController` dan `PayrollCalculator`.
- Beberapa aksi masih memakai `confirm()` bawaan browser, belum modal aksesibel.
