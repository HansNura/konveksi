# Pemecahan Halaman Padat

Tujuan: satu halaman = satu fokus. Data referensi memakai tab; alur kerja
berat memakai route terpisah. Tidak ada item topbar baru; parent menu tetap
aktif melalui pola route `inventory.*` dan `purchasing.*`.

## Route terpisah

| Route | Halaman | Isi |
| :--- | :--- | :--- |
| `inventory.index` | Stok | KPI stok, filter, saldo per gudang, tambah barang |
| `inventory.movements` | Mutasi | KPI masuk/keluar, grafik 7 hari, ledger, void |
| `inventory.transfers` | Transfer | daftar transfer, form transfer antar gudang |
| `purchasing.index` | Purchase Order | approval, daftar PO, buat PO |
| `purchasing.receipts` | Penerimaan | terima semua, terima parsial, log penerimaan |

`inventory.transfer` (POST) tetap nama lama untuk aksi simpan transfer.

## Tab query

Semua tab memakai `?tab=` dan helper `resources/js/lib/usePageTab.ts`.

| Halaman | Nilai tab |
| :--- | :--- |
| `inventory.master` | `items`, `categories`, `warehouses`, `units` |
| `employees.master` | `divisions`, `job-roles`, `work-schedules`, `work-calendars` |
| `partners.index` | `vendors`, `customers` |
| `salary-levels.index` | `levels`, `allowances` |
| `payroll.config` | `parameters`, `penalties` |
| `attendance.import` | `import`, `mapping` |

Tab aktif hanya merender satu kartu/tabel. Tab lain memakai atribut `hidden`,
sehingga tidak mengambil ruang dan tidak terbaca pembaca layar.

## Catatan

- `PageTabs` yang sudah ada dipakai ulang; tidak ada komponen tab baru.
- Dialog tetap berada di halaman pemilik aksinya.
- Halaman yang sudah satu fokus tidak diubah: dashboard, presensi, lembur,
  pegawai, pengguna, tarif borongan, kasbon, payroll list/detail, SPK, surat
  jalan, opname, audit, notifikasi, pengaturan.
