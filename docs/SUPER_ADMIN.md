# Super Admin

## Tujuan
Akun operasional untuk memeriksa seluruh halaman dan aksi tanpa mengganti-ganti akun per peran.

## Perilaku
- Role: `SUPER_ADMIN`.
- `User::hasRole()`, `hasAnyRole()`, `hasAllRoles()` selalu `true` untuk Super Admin.
- Route middleware `role:...` ikut lolos karena memakai `hasAnyRole()`.
- `Gate::before()` mengizinkan seluruh ability; policy pengguna tetap memberi guard tambahan.
- Navigasi menampilkan semua menu.
- Tetap melalui `auth`, CSRF, password confirmation untuk approval, dan audit trail.
- Hanya Super Admin yang dapat memberikan role `SUPER_ADMIN`.
- Super Admin tidak dapat menurunkan role atau menonaktifkan akunnya sendiri.

## Membuat akun
```bash
php artisan superadmin:create --password='GANTI-SANDI-KUAT'
```

Opsi:
```bash
php artisan superadmin:create \
  --username=superadmin \
  --email=superadmin@konveksi.local \
  --name='Super Admin' \
  --password='GANTI-SANDI-KUAT'
```

Jika `--password` kosong, command memakai `SEED_DEMO_PASSWORD`.

Akun lokal saat ini: `superadmin` / `password` (hanya untuk UAT lokal; ganti sebelum dipakai di server).

## Verifikasi
```bash
php artisan test --compact tests/Feature/SuperAdminTest.php
```

Test memastikan Super Admin dapat membuka area ADMIN, DIREKSI, gudang, SDM, dan audit; Mandor tetap 403; Admin biasa tidak dapat membuat Super Admin.
