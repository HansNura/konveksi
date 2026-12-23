# WildShell Demo Data

## Sumber inspirasi
Profil dan nama produk mengacu pada situs resmi [WildShell](https://www.wildshell.id/): brand perlengkapan outdoor Bandung dengan kategori Jaket, Tas, Apparel, Tenda, Sleeping, Cooking, dan Furniture. Seri yang dipakai antara lain Jelajah, Puffer Habema, Ranger, Truelight, Labuan, Quetta, Taranaki, Aura, Marvik, Expedition, Trango, Tectona, Navageo, Romant, Kigamani, Sentani, Grandis, Caldera, Malabar, dan Kalingga.

Data ini **dummy internal**. Bukan transaksi atau hubungan bisnis resmi WildShell.

## Cara mengisi
```bash
php artisan db:seed --class=WildShellDemoSeeder
```

Ikut terisi otomatis saat:
```bash
php artisan migrate:fresh --seed
```

Seeder idempotent. Menjalankan dua kali tidak menggandakan dokumen, presensi, payroll, audit, atau notifikasi.

## Volume saat dijalankan
| Data | Jumlah |
| :--- | ---: |
| Karyawan | 90 (84 aktif, 6 nonaktif) |
| SKU WildShell | 99 |
| Lot kain | 26 |
| Vendor | 12 |
| Pelanggan | 15 |
| Purchase Order | 56 (termasuk data lama) |
| Goods Receipt | 41 |
| SPK Produksi | 41 |
| Surat Jalan | 30 |
| Stock Opname | 8 |
| Presensi | 8.652 baris |
| Kasbon | 25 |
| Payroll | 4 periode |
| Item payroll | 260 |
| Audit trail | 200 |
| Notifikasi | 31 |

## Cakupan relasi
- Kain → lot → GR → stok/ledger → SPK → barang jadi → surat jalan.
- Karyawan → presensi → payroll → approval/paid → slip.
- Kasbon aktif memotong payroll; approval payroll mengunci presensi periode.
- Opname approved menyesuaikan stok + ledger; waiting/rejected tidak mengubah stok.
- Transfer kain mengisi dua gudang dan ledger keluar/masuk.
- Audit dan notifikasi mengisi dashboard/lonceng.

## Catatan
- Kategori barang jadi memakai `JDI` agar modul Delivery/SPK tetap berjalan.
- Gudang tambahan: `KAIN2` (Cutting) dan `TRANSIT` (Ekspedisi).
- Semua nomor dokumen memakai prefix `/WS/` agar tidak bentrok dengan data demo lama.
- Stok tidak boleh negatif; test memeriksa ini dan konsistensi ledger.
- Untuk produksi: jangan jalankan seeder ini tanpa backup dan persetujuan.

## Refresh data demo production

`ProductionDemoRefreshSeeder` mereset seluruh tabel demo (master + operasional) lalu membangun ulang dataset WildShell yang konsisten untuk demo lapangan.

### Yang dipertahankan
- `users` (termasuk password dan `must_change_password`)
- `roles`, `model_has_roles`, `permissions`, `role_has_permissions`
- `app_settings` (branding WildShell)
- `migrations` dan struktur database

### Yang dibangun ulang
- Master demo: divisi, job role, level gaji, payroll config, penalty rule, kalender/jadwal kerja, gudang, kategori, item, vendor, customer, karyawan, piece rate.
- Operasional: presensi 1 Sep–23 Des 2026, 4 periode payroll (Sep–Nov `PAID`, Des `SUBMITTED_FOR_APPROVAL`), kasbon, PO/GR, SPK, surat jalan, transfer, opname, stok, ledger, audit, notifikasi, sequence dokumen.
- Hasil refresh: 90 karyawan (84 aktif), 99 SKU, 12 vendor, 20 pelanggan, 5 gudang, 55 PO, 40 GR, 30 surat jalan, 40 SPK, 8 opname, 5 transfer, 25 kasbon, 336 item payroll, 8.232 presensi.
- Tidak ada stok negatif; low-stock dan ledger diverifikasi oleh test.

### Guard production
Di production seeder menolak berjalan kecuali env `ALLOW_PRODUCTION_DEMO_REFRESH=1` diset:

```bash
ALLOW_PRODUCTION_DEMO_REFRESH=1 php artisan db:seed --class=ProductionDemoRefreshSeeder --force
```

### Prosedur aman (production)
1. Backup database production terlebih dahulu dan catat checksum-nya:
   ```bash
   docker exec db-<app-uuid> sh -lc 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > ~/backups/konveksi-pre-refresh-$(date +%Y%m%d-%H%M%S).dump
   ```
2. Deploy commit yang memuat seeder baru, tunggu deployment selesai dan container healthy.
3. Jalankan refresh di container app:
   ```bash
   docker exec app-<app-uuid> sh -lc 'ALLOW_PRODUCTION_DEMO_REFRESH=1 php artisan db:seed --class=ProductionDemoRefreshSeeder --force'
   ```
4. Verifikasi jumlah data, tidak ada stok negatif, total payroll cocok, ledger konsisten, dan login semua role tetap memakai password lama.
5. Jika ada anomali, restore backup sebelum lanjut:
   ```bash
   docker exec -i db-<app-uuid> sh -lc 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < ~/backups/konveksi-pre-refresh-<timestamp>.dump
   ```
