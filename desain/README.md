# Prototipe Desain — Konveksi ERP

Pengembangan dari `../desain.html` (konsep "Vertix") menjadi prototipe
multi-halaman untuk seluruh modul Sistem Operasional Konveksi. Seluruh data di
sini adalah **dummy** — belum terhubung ke backend Laravel/Inertia.

## Cara membuka

Buka `index.html` langsung di browser. Tidak perlu build step.

Butuh koneksi internet karena memakai CDN untuk:

- Tailwind Play CDN (utility layout)
- Google Fonts (Inter + Plus Jakarta Sans)
- Lucide Icons

Navigasi antar halaman memakai link biasa, jadi bisa dibuka juga lewat
`file://` tanpa server.

## Struktur

```
desain/
├── index.html          Dashboard eksekutif
├── presensi.html       Presensi harian, rekap, impor + column mapping
├── payroll.html        Draf periode, persetujuan, riwayat
├── pegawai.html        Master pegawai, jenjang/grade, tarif borongan
├── inventori.html      Tiga gudang, lot/celup, konversi satuan, transfer
├── pengadaan.html      Purchase Order, penerimaan parsial, vendor
├── produksi.html       SPK, hasil jahit, rekonsiliasi kain
├── opname.html         Blind count, delta, approval berjenjang
├── pengiriman.html     Surat jalan + master pelanggan
├── audit.html          Jejak audit append-only, ekspor & akses
├── login.html          Halaman masuk (tujuan tombol Keluar)
└── assets/
    ├── theme.js        Token Tailwind + inisialisasi tema gelap
    ├── shell.css       Design system (token, komponen, dark mode, print)
    └── shell.js        Topbar, rail, command palette, modal, tab, toast
```

## Design system

Token warna diambil dari konsep Vertix, lalu diberi nama semantik agar mudah
diganti:

| Token | Light | Dark | Pemakaian |
| :-- | :-- | :-- | :-- |
| `--bg` | `#F4F5F7` | `#0A0A0B` | Latar halaman |
| `--surface` | `#FFFFFF` | `#141416` | Kartu, pill |
| `--surface-2` | `#F9FAFB` | `#1A1A1E` | Sub-kartu, header tabel |
| `--text` | `#18181B` | `#F4F4F5` | Teks utama |
| `--text-2` / `--text-3` | `#52525B` / `#8B8B93` | `#B4B4BB` / `#8A8A93` | Teks sekunder / muted |
| `--brand` | `#F15A29` | sama | Aksen utama |
| `--brand-2` | `#FF784E` | sama | Gradien / hover |
| `--ok` / `--warn` / `--bad` / `--info` | hijau / amber / merah / biru | versi terang | Status |

Komponen utama (lihat `assets/shell.css`):

- `.card`, `.card-brand`, `.subcard`, `.pill`, `.divider`
- `.priority-card`, `.priority-brand`, `.priority-ink`, `.priority-soft`
- `.btn`, `.btn-ink`, `.btn-soft`, `.btn-brand`, `.btn-ghost`, `.icon-btn`
- `.chip`, `.status`, `.dot`, `.avatar`
- `.input`, `.select`, `.label`
- `.tab`, `.nav-item`
- `.data` (tabel), `.progress`, `.progress-hatch`, `.bar`, `.swatch-brand`, `.menu`, `.modal`, `.toast`
- `.dropzone`, `.kbd`

Tipografi: **Inter** untuk teks, **Plus Jakarta Sans** (`.display`) untuk
judul dan angka besar. `font-variant-numeric: tabular-nums` pada `.num` agar
nominal rapi.

## Interaksi bersama

Semua disediakan `assets/shell.js`, cukup beri atribut pada markup:

- `data-page="payroll"` — menandai modul aktif di rail.
- `data-open-modal="id"` / `data-close-modal` — buka/tutup modal.
- `data-toast="pesan"` dan `data-toast-kind="ok|warn|bad"` — notifikasi.
- `data-tabs="grup"` + `data-tab="kunci"` dan panel `data-panel="grup:kunci"` — tab.
- `data-goto-tab="grup:kunci"` — lompat ke tab dari tombol mana pun.
- `data-filter="#idTabel"` — pencarian langsung pada tabel.
- `data-select` pada `<table>` + `data-select-all` / `data-select-row`, dan
  `data-select-count="#idChip"` — pilih baris dan hitung otomatis.
- `data-print` — cetak (ada stylesheet print khusus).
- `Ctrl`/`Cmd` + `K` — command palette.
- Tombol tema (rail atau topbar) menyimpan pilihan di `localStorage`.

## Animasi

Motion **aktif secara default**, termasuk saat sistem operasi memakai
`prefers-reduced-motion: reduce` (umum terjadi bila *Animation effects* Windows
dimatikan). Bisa dimatikan lewat tombol **Animasi** di rail (ikon sparkles) atau
menu profil; pilihan disimpan di `localStorage` (`konveksi-motion`).
Menonaktifkan motion juga mematikan transisi dan animasi modal/toast.

- **Reveal bertahap** — kartu muncul saat masuk viewport, delay 45 ms per
  saudara (maks. 6). Kelas `.reveal` dilepas setelah selesai agar hover tetap
  responsif.
- **Count-up angka** — angka KPI berjalan dari 0 ke nilai akhir saat terlihat.
- **Grafik batang** — tumbuh dari bawah, delay 55 ms per kolom (`barGrow`).
- **Progress bar** — lebar dianimasikan dari 0 ke target saat masuk viewport.
- **Transisi panel tab** — fade + geser 8 px (`panelIn`).
- **Mikro-interaksi** — hover kartu/sub-kartu, ikon rail membesar, titik
  notifikasi berdenyut halus.

Menambahkan count-up pada angka lain cukup dengan atribut:

```html
<span data-count="128,4" data-prefix="Rp " data-suffix=" jt">Rp 128,4 jt</span>
<span data-count="24" data-decimals="0">24</span>
```

`data-count` memakai koma sebagai desimal. Tanpa `data-decimals`, jumlah desimal
disimpulkan dari ada/tidaknya koma.

## Mobile

Breakpoint `≤ 767px`:

- Rail ikon disembunyikan, diganti **bottom dock**: Dashboard, Presensi, Payroll,
  Inventori, dan **Lainnya**.
- **Lainnya** membuka bottom sheet berisi 10 modul + pintasan Tema, Animasi,
  dan Cari. Sheet juga bisa ditutup dengan `Esc` atau klik latar.
- Bar pencarian besar disembunyikan; ikon cari di header membuka command
  palette.
- Tabel lebar: kolom utama dibuat *sticky* dan muncul petunjuk “Geser ke
  samping…” agar konteks tidak hilang saat digeser.
- Label tab dipendekkan lewat `sm:hidden` / `hidden sm:inline` (mis. “Purchase
  Order” → “PO”, “Menunggu Persetujuan” → “Menunggu”).
- Padding bawah `body.has-dock` memberi ruang agar konten tidak tertutup dock.

## Peta modul ke PRD

| Halaman | Kebutuhan PRD |
| :-- | :-- |
| Presensi | Import CSV/XLSX + column mapping, status kehadiran terpisah dari ketepatan waktu, lembur flat |
| Payroll | Jenjang/grade dinamis, tunjangan hadir & jabatan, upah borongan, kasbon, varians, approval Direksi |
| Pegawai | Master pegawai, jenjang bertanggal efektif, tarif per operasi × ukuran |
| Inventori | Tiga gudang, lot/celup, panjang roll aktual, konversi satuan, transfer + ledger, hard block stok negatif |
| Pengadaan | PO + ambang approval Rp 5 jt, penerimaan parsial dengan defect & toleransi 5% |
| Produksi | SPK per ukuran, hasil jahit good/reject, rekonsiliasi kain toleransi 2% |
| Opname | Blind count, delta tanpa menimpa mutasi, approval berjenjang |
| Pengiriman | Surat jalan terhubung master pelanggan, cetak |
| Audit | Append-only, audit ekspor & pembacaan massal, keamanan akun |

## Catatan

- Angka dan nama pada tabel hanya contoh untuk menilai tata letak.
- Halaman bersifat statis; aksi tombol menampilkan toast/modal sebagai
  simulasi. Tidak ada request jaringan selain CDN.
- `../desain.html` dibiarkan utuh sebagai referensi konsep awal.
