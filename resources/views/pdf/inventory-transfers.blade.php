<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Transfer Stok {{ $periodLabel }}</title>
    @include('pdf.partials.inventory-report-styles')
</head>
<body>
    @php
        $companyName = \App\Models\AppSetting::current()->company_name ?? 'Perusahaan';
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
                <div class="company-sub">Riwayat perpindahan stok antar gudang</div>
            </td>
            <td class="right">
                <div class="title">TRANSFER STOK</div>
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
                <div class="mini-label">Jumlah Transfer</div>
                <div class="big">{{ $transfers->count() }}</div>
            </td>
            <td style="width: 33%;">
                <div class="mini-label">Baris Barang</div>
                <div class="big">{{ $totalLines }}</div>
            </td>
            <td style="width: 33%;">
                <div class="mini-label">Total Qty</div>
                <div class="accent">{{ $fmtQty($totalQty) }}</div>
            </td>
        </tr>
    </table>

    <table class="report">
        <thead>
            <tr>
                <th style="width: 10%;">Tanggal</th>
                <th style="width: 17%;">No. Transfer</th>
                <th style="width: 14%;">Gudang Asal</th>
                <th style="width: 14%;">Gudang Tujuan</th>
                <th style="width: 23%;">Barang / SKU</th>
                <th style="width: 9%;" class="right">Qty</th>
                <th style="width: 13%;">Catatan</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($transfers as $transfer)
                @php $lineCount = max(1, $transfer->items->count()); @endphp
                @if ($transfer->items->isEmpty())
                    <tr>
                        <td class="num nowrap">{{ \Illuminate\Support\Carbon::parse($transfer->transfer_date)->format('d/m/Y') }}</td>
                        <td class="mono">{{ $transfer->transfer_number }}</td>
                        <td>{{ $transfer->fromWarehouse?->name ?? '—' }}</td>
                        <td>{{ $transfer->toWarehouse?->name ?? '—' }}</td>
                        <td class="muted">Tidak ada baris barang.</td>
                        <td class="right">—</td>
                        <td>{{ $transfer->notes ?: '—' }}</td>
                    </tr>
                @else
                    @foreach ($transfer->items as $index => $line)
                        <tr>
                            @if ($index === 0)
                                <td rowspan="{{ $lineCount }}" class="num nowrap">{{ \Illuminate\Support\Carbon::parse($transfer->transfer_date)->format('d/m/Y') }}</td>
                                <td rowspan="{{ $lineCount }}" class="mono">{{ $transfer->transfer_number }}</td>
                                <td rowspan="{{ $lineCount }}">{{ $transfer->fromWarehouse?->name ?? '—' }}</td>
                                <td rowspan="{{ $lineCount }}">{{ $transfer->toWarehouse?->name ?? '—' }}</td>
                            @endif
                            <td>
                                <div class="strong">{{ $line->item?->name ?? '—' }}</div>
                                <div class="muted mono">{{ $line->item?->sku ?? '—' }}</div>
                                @if ($line->item?->color || $line->item?->size)
                                    <div class="muted">
                                        {{ $line->item?->color ? 'Warna '.$line->item->color : '' }}{{ $line->item?->color && $line->item?->size ? ' · ' : '' }}{{ $line->item?->size ? 'Ukuran '.$line->item->size : '' }}
                                    </div>
                                @endif
                            </td>
                            <td class="right nowrap strong">{{ $fmtQty($line->qty) }} {{ $line->item?->base_unit }}</td>
                            @if ($index === 0)
                                <td rowspan="{{ $lineCount }}">{{ $transfer->notes ?: '—' }}</td>
                            @endif
                        </tr>
                    @endforeach
                @endif
            @empty
                <tr>
                    <td colspan="7" class="empty-row">Belum ada transfer stok pada periode {{ $periodLabel }}.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer">
        Laporan transfer stok periode {{ $periodLabel }} &middot; {{ $transfers->count() }} transfer &middot; dokumen dibuat otomatis oleh sistem.
    </div>
</body>
</html>
