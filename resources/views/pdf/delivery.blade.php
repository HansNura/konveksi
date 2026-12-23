<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Surat Jalan {{ $delivery->do_number }}</title>
    @include('pdf.partials.inventory-report-styles')
    <style>
        .info-grid { width: 100%; margin-bottom: 10px; }
        .info-grid td { width: 50%; padding: 3px 0; vertical-align: top; }
        .info-grid .label { color: #6b7280; font-size: 7px; text-transform: uppercase; letter-spacing: .4px; }
        .info-grid .value { color: #111827; font-weight: bold; font-size: 8px; margin-top: 1px; }
        .notes { border: 1px solid #e5e7eb; border-radius: 6px; padding: 6px 8px; margin-bottom: 10px; }
        .return-note { border: 1px solid #fecaca; background: #fef2f2; color: #991b1b; border-radius: 6px; padding: 6px 8px; margin-bottom: 10px; font-size: 7.5px; }
        .signature { width: 100%; margin-top: 18px; page-break-inside: avoid; }
        .signature td { width: 33.33%; vertical-align: top; text-align: center; padding: 0 8px; }
        .signature .role { font-size: 7.5px; color: #6b7280; }
        .signature .line { height: 36px; border-bottom: 1px solid #9ca3af; margin: 4px 8px 3px; }
        .signature .name { font-size: 8px; font-weight: bold; color: #111827; }
    </style>
</head>
<body>
    @php
        $companyName = \App\Models\AppSetting::current()->company_name ?? 'Perusahaan';
        $statusLabels = [
            'PREPARED' => 'Disiapkan',
            'IN_TRANSIT' => 'Dalam Perjalanan',
            'DELIVERED' => 'Terkirim',
            'RETURNED' => 'Diretur',
            'CANCELLED' => 'Dibatalkan',
        ];
        $fmtQty = function ($value) {
            $text = number_format((float) $value, 2, ',', '.');
            return rtrim(rtrim($text, '0'), ',');
        };
        $fmtDate = fn ($value) => $value ? \Illuminate\Support\Carbon::parse($value)->format('d/m/Y') : '—';
        $fmtDateTime = fn ($value) => $value ? \Illuminate\Support\Carbon::parse($value)->format('d/m/Y H:i') : '—';

        $rawNotes = (string) ($delivery->notes ?? '');
        $returnReason = null;
        $baseNotes = [];
        foreach (preg_split('/\r\n|\r|\n/', $rawNotes) as $line) {
            $trimmed = trim($line);
            if (str_starts_with($trimmed, '[RETUR]')) {
                $returnReason = trim(substr($trimmed, 7));
                continue;
            }
            if ($trimmed !== '') {
                $baseNotes[] = $trimmed;
            }
        }
        $notes = implode("\n", $baseNotes);
        $totalQty = $delivery->items->sum('shipped_qty');
        $unit = $delivery->items->first()?->unit_name ?: 'PCS';
    @endphp

    <div class="top-accent"></div>
    <table class="header">
        <tr>
            <td>
                <div class="eyebrow">Dokumen Logistik</div>
                <div class="company-name">{{ $companyName }}</div>
                <div class="company-sub">Surat Jalan pengiriman barang jadi ke pelanggan</div>
            </td>
            <td class="right">
                <div class="title">SURAT JALAN</div>
                <div class="meta">
                    {{ $delivery->do_number }}<br>
                    Tanggal kirim {{ $fmtDate($delivery->delivery_date) }}<br>
                    Dicetak {{ now()->format('d/m/Y H:i') }}
                </div>
            </td>
        </tr>
    </table>

    <table class="summary">
        <tr>
            <td style="width: 42%;">
                <div class="mini-label">Total Qty Dikirim</div>
                <div class="accent">{{ $fmtQty($totalQty) }} {{ $unit }}</div>
            </td>
            <td style="width: 24%;">
                <div class="mini-label">Baris Barang</div>
                <div class="big">{{ $delivery->items->count() }} item</div>
            </td>
            <td style="width: 34%;">
                <div class="mini-label">Status Pengiriman</div>
                <div class="big">{{ $statusLabels[$delivery->status] ?? $delivery->status }}</div>
            </td>
        </tr>
    </table>

    <table class="info-grid">
        <tr>
            <td>
                <div class="label">Pelanggan</div>
                <div class="value">{{ $delivery->customer?->name ?? '—' }}</div>
                <div class="meta">
                    {{ $delivery->customer?->pic_name ? 'PIC: '.$delivery->customer->pic_name : '' }}
                    {{ $delivery->customer?->phone ? ' · '.$delivery->customer->phone : '' }}
                    {{ $delivery->customer?->code ? ' · '.$delivery->customer->code : '' }}
                </div>
            </td>
            <td>
                <div class="label">Tujuan Pengiriman</div>
                <div class="value" style="white-space: pre-wrap;">{{ $delivery->destination_address ?: '—' }}</div>
            </td>
        </tr>
        <tr>
            <td>
                <div class="label">Gudang Asal</div>
                <div class="value">{{ $delivery->warehouse?->name ?? '—' }}</div>
                <div class="meta">
                    Ekspedisi: {{ $delivery->expedition_name ?: '—' }}<br>
                    No. polisi: {{ $delivery->vehicle_plate_number ?: '—' }} · Pengemudi: {{ $delivery->driver_name ?: '—' }}
                </div>
            </td>
            <td>
                <div class="label">Dibuat Oleh</div>
                <div class="value">{{ $delivery->creator?->name ?? '—' }}</div>
                <div class="meta">{{ $fmtDateTime($delivery->created_at) }}</div>
            </td>
        </tr>
    </table>

    @if ($returnReason)
        <div class="return-note">
            <strong>Retur pelanggan:</strong> {{ $returnReason }}
        </div>
    @endif

    @if ($notes !== '')
        <div class="notes">
            <div class="label">Catatan Surat Jalan</div>
            <div>{{ $notes }}</div>
        </div>
    @endif

    <table class="report">
        <thead>
            <tr>
                <th style="width: 16%;">SKU</th>
                <th style="width: 32%;">Barang</th>
                <th style="width: 20%;">Varian / Ukuran</th>
                <th style="width: 10%;" class="right">Qty</th>
                <th style="width: 10%;">Satuan</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($delivery->items as $item)
                @php
                    $variant = [
                        $item->item?->color ? 'Warna '.$item->item->color : null,
                        ($item->size ?: $item->item?->size) ? 'Ukuran '.($item->size ?: $item->item?->size) : null,
                    ];
                    $variant = implode(' · ', array_filter($variant));
                @endphp
                <tr>
                    <td class="mono">{{ $item->item?->sku ?? '—' }}</td>
                    <td>
                        <div class="strong">{{ $item->item?->name ?? '—' }}</div>
                        @if ($item->item?->category)
                            <div class="muted">{{ $item->item->category->name }}</div>
                        @endif
                    </td>
                    <td>{{ $variant ?: '—' }}</td>
                    <td class="right nowrap strong">{{ $fmtQty($item->shipped_qty) }}</td>
                    <td>{{ $item->unit_name ?: 'PCS' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="5" class="empty-row">Belum ada baris barang pada surat jalan ini.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <p class="right" style="margin-top: 8px; font-size: 10px;">
        <strong>Total Qty: {{ $fmtQty($totalQty) }} {{ $unit }}</strong>
    </p>

    <table class="signature">
        <tr>
            <td>
                <div class="role">Gudang / Pengirim</div>
                <div class="line"></div>
                <div class="name">{{ $delivery->creator?->name ?? '—' }}</div>
            </td>
            <td>
                <div class="role">Pengemudi / Ekspedisi</div>
                <div class="line"></div>
                <div class="name">{{ $delivery->driver_name ?: ($delivery->expedition_name ?: '—') }}</div>
            </td>
            <td>
                <div class="role">Pelanggan / Penerima</div>
                <div class="line"></div>
                <div class="name">{{ $delivery->customer?->name ?? '—' }}</div>
            </td>
        </tr>
    </table>

    <div class="footer">
        Surat Jalan {{ $delivery->do_number }} &middot; {{ $delivery->items->count() }} baris barang &middot; dokumen dibuat otomatis oleh sistem.
    </div>
</body>
</html>
