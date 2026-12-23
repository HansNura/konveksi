<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Mutasi Stok {{ $periodLabel }}</title>
    @include('pdf.partials.inventory-report-styles')
</head>
<body>
    @php
        $companyName = \App\Models\AppSetting::current()->company_name ?? 'Perusahaan';
        $typeLabels = [
            'IN' => 'Masuk (IN)',
            'OUT' => 'Keluar (OUT)',
            'VOID' => 'Void',
            'VOID_REVERSAL' => 'Jurnal balik',
            'INITIAL_BALANCE' => 'Saldo awal',
            'GOODS_RECEIPT' => 'Penerimaan',
            'TRANSFER_IN' => 'Transfer masuk',
            'TRANSFER_OUT' => 'Transfer keluar',
            'PRODUCTION_IN' => 'Produksi masuk',
            'PRODUCTION_OUT' => 'Produksi keluar',
            'PRODUCTION_RETURN' => 'Retur produksi',
            'DISPATCH_OUT' => 'Pengiriman keluar',
            'DISPATCH_CANCEL' => 'Pembatalan kirim',
            'DISPATCH_RETURN' => 'Retur kirim',
            'OPNAME_ADJUSTMENT' => 'Opname',
            'MANUAL_CORRECTION' => 'Koreksi manual',
        ];
        $fmtQty = function ($value) {
            $text = number_format((float) $value, 2, ',', '.');
            return rtrim(rtrim($text, '0'), ',');
        };
    @endphp

    <div class="top-accent"></div>
    <table class="header">
        <tr>
            <td>
                <div class="eyebrow">Laporan Inventori</div>
                <div class="company-name">{{ $companyName }}</div>
                <div class="company-sub">Riwayat masuk-keluar stok per varian dan gudang</div>
            </td>
            <td class="right">
                <div class="title">MUTASI STOK</div>
                <div class="meta">
                    Periode {{ $periodLabel }}<br>
                    {{ \Illuminate\Support\Carbon::parse($start)->format('d/m/Y') }} &ndash; {{ \Illuminate\Support\Carbon::parse($end)->format('d/m/Y') }}<br>
                    Dicetak {{ now()->format('d/m/Y H:i') }}
                </div>
            </td>
        </tr>
    </table>

    <table class="summary">
        <tr>
            <td style="width: 34%;">
                <div class="mini-label">Jumlah Mutasi</div>
                <div class="big">{{ $rows->count() }}</div>
            </td>
            <td style="width: 33%;">
                <div class="mini-label">Qty Masuk</div>
                <div class="accent">{{ $fmtQty($totalIn) }}</div>
            </td>
            <td style="width: 33%;">
                <div class="mini-label">Qty Keluar</div>
                <div class="accent">{{ $fmtQty($totalOut) }}</div>
            </td>
        </tr>
    </table>

    <table class="report">
        <thead>
            <tr>
                <th style="width: 12%;">Tanggal</th>
                <th style="width: 13%;">SKU</th>
                <th style="width: 20%;">Barang</th>
                <th style="width: 12%;">Gudang</th>
                <th style="width: 12%;">Tipe</th>
                <th style="width: 13%;">Referensi</th>
                <th style="width: 6%;" class="right">Masuk</th>
                <th style="width: 6%;" class="right">Keluar</th>
                <th style="width: 6%;" class="right">Saldo</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $row)
                @php $unit = $row->item?->base_unit; @endphp
                <tr>
                    <td class="num nowrap">{{ $row->created_at?->format('d/m/Y H:i') }}</td>
                    <td class="mono">{{ $row->item?->sku ?? '—' }}</td>
                    <td>
                        <div class="strong">{{ $row->item?->name ?? '—' }}</div>
                        @if ($row->item?->color || $row->item?->size)
                            <div class="muted">
                                {{ $row->item?->color ? 'Warna '.$row->item->color : '' }}{{ $row->item?->color && $row->item?->size ? ' · ' : '' }}{{ $row->item?->size ? 'Ukuran '.$row->item->size : '' }}
                            </div>
                        @endif
                    </td>
                    <td>{{ $row->warehouse?->name ?? '—' }}</td>
                    <td>{{ $typeLabels[$row->transaction_type] ?? $row->transaction_type }}</td>
                    <td class="mono">{{ $row->reference_number }}</td>
                    <td class="right nowrap ok">{{ (float) $row->qty_in > 0 ? $fmtQty($row->qty_in).' '.$unit : '—' }}</td>
                    <td class="right nowrap bad">{{ (float) $row->qty_out > 0 ? $fmtQty($row->qty_out).' '.$unit : '—' }}</td>
                    <td class="right nowrap strong">{{ $fmtQty($row->balance_after).' '.$unit }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="9" class="empty-row">Belum ada mutasi stok pada periode {{ $periodLabel }}.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer">
        Laporan mutasi stok periode {{ $periodLabel }} &middot; {{ $rows->count() }} transaksi &middot; dokumen dibuat otomatis oleh sistem.
    </div>
</body>
</html>
