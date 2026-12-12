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
