# Pengaturan Brand

## Akses
Menu **Sistem → Brand & Identitas** (`/settings`). Hanya `ADMIN` dan `SUPER_ADMIN`.

## Yang dapat diatur
- Nama situs/aplikasi (title browser, topbar, halaman login).
- Nama pabrik/perusahaan (dokumen dan slip).
- Tagline.
- Warna brand (`--brand`).
- Logo (PNG/JPG/WebP, maks. 2 MB).
- Favicon (PNG/ICO, maks. 512 KB).
- Alamat, telepon, email, website.

## Titik pemakaian
| Lokasi | Sumber |
| :--- | :--- |
| `resources/views/app.blade.php` | title, favicon, warna brand, nama global |
| `resources/js/app.tsx` | suffix title Inertia |
| `resources/js/Components/shell/AppTopbar.tsx` | logo/nama/tagline topbar |
| `resources/js/Layouts/GuestLayout.tsx` | logo/nama/tagline halaman login |
| `resources/views/pdf/payslip.blade.php` | nama perusahaan slip |
| `HandleInertiaRequests` | props `branding` untuk semua halaman |

## Catatan
- File upload disimpan di `public/uploads/branding/` dan tidak di-commit.
- Logo lama dihapus otomatis saat diganti.
- Semua perubahan tercatat di audit trail melalui middleware mutasi.
- Setelah deploy, jalankan `php artisan migrate` karena branding memakai tabel `app_settings`.

## Verifikasi
```bash
php artisan test --compact tests/Feature/SettingsTest.php
npx tsc --noEmit
npm run build
```
