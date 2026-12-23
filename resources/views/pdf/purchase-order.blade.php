<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Purchase Order {{ $po->po_number }}</title>
    @include('pdf.partials.inventory-report-styles')
    <style>
        .info-grid { width: 100%; margin-bottom: 10px; }
        .info-grid td { width: 50%; padding: 3px 0; vertical-align: top; }
        .info-grid .label { color: #6b7280; font-size: 7px; text-transform: uppercase; letter-spacing: .4px; }
        .info-grid .value { color: #111827; font-weight: bold; font-size: 8px; margin-top: 1px; }
        .notes { border: 1px solid #e5e7eb; border-radius: 6px; padding: 6px 8px; margin-bottom: 10px; }
        .signature { width: 100%; margin-top: 18px; page-break-inside: avoid; }
        .signature td { width: 33.33%; vertical-align: top; text-align: center; padding: 0 8px; }
        .signature .role { font-size: 7.5px; color: #6b7280; }
        .signature .line { height: 36px; border-bottom: 1px solid #9ca3af; margin: 4px 8px 3px; }
        .signature .name { font-size: 8px; font-weight: bold; color: #111827; }
        .badge { display: inline-block; border: 1px solid #f15a29; border-radius: 99px; padding: 1px 6px; font-size: 7px; font-weight: bold; color: #c2410c; }
    </style>
</head>
<body>
    @php
        $companyName = \App\Models\AppSetting::current()->company_name ?? 'Perusahaan';
        $statusLabels = [
            'PENDING_APPROVAL' => 'Menunggu Approval',
            'ORDERED' => 'Dipesan',
            'APPROVED' => 'Disetujui',
            'PARTIALLY_RECEIVED' => 'Diterima Sebagian',
            'COMPLETED' => 'Selesai',
            'REJECTED' => 'Ditolak',
            'CANCELLED' => 'Dibatalkan',
        ];
        $fmtQty = function ($value) {
            $text = number_format((float) $value, 2, ',', '.');
            return rtrim(rtrim($text, '0'), ',');
        };
        $fmtDate = fn ($value) => $value ? \Illuminate\Support\Carbon::parse($value)->format('d/m/Y') : '—';
        $fmtDateTime = fn ($value) => $value ? \Illuminate\Support\Carbon::parse($value)->format('d/m/Y H:i') : '—';
        $approved = $po->approved_at && $po->approver;
    @endphp

    <div class="top-accent"></div>
    <table class="header">
        <tr>
            <td>
                <div class="eyebrow">Dokumen Pengadaan</div>
                <div class="company-name">{{ $companyName }}</div>
                <div class="company-sub">Purchase Order pembelian bahan baku dan aksesoris</div>
            </td>
            <td class="right">
                <div class="title">PURCHASE ORDER</div>
                <div class="meta">
                    {{ $po->po_number }}<br>
                    Tanggal PO {{ $fmtDate($po->order_date) }}<br>
                    Dicetak {{ now()->format('d/m/Y H:i') }}
                </div>
            </td>
        </tr>
    </table>

    <table class="summary">
        <tr>
            <td style="width: 44%;">
                <div class="mini-label">Total Nilai PO</div>
                <div class="accent">Rp {{ number_format((float) $po->total_amount, 0, ',', '.') }}</div>
            </td>
            <td style="width: 22%;">
                <div class="mini-label">Jumlah Baris</div>
                <div class="big">{{ $po->items->count() }} item</div>
            </td>
            <td style="width: 20%;">
                <div class="mini-label">Status</div>
                <div class="big">{{ $statusLabels[$po->status] ?? $po->status }}</div>
            </td>
            <td style="width: 14%;">
                <div class="mini-label">Approval</div>
                <div class="big">{{ $po->requires_approval ? ($approved ? 'Disetujui' : 'Perlu') : 'Tidak perlu' }}</div>
            </td>
        </tr>
    </table>

    <table class="info-grid">
        <tr>
            <td>
                <div class="label">Vendor</div>
                <div class="value">{{ $po->vendor?->name ?? '—' }}</div>
                <div class="meta">
                    {{ $po->vendor?->pic_name ? 'PIC: '.$po->vendor->pic_name : '' }}
                    {{ $po->vendor?->phone ? ' · '.$po->vendor->phone : '' }}
                    {{ $po->vendor?->term_of_payment ? ' · Termin '.$po->vendor->term_of_payment : '' }}
                </div>
            </td>
            <td>
                <div class="label">Gudang Tujuan</div>
                <div class="value">{{ $po->warehouse?->name ?? 'Belum ditentukan' }}</div>
                <div class="meta">Perkiraan datang: {{ $fmtDate($po->expected_delivery_date) }}</div>
            </td>
        </tr>
        <tr>
            <td>
                <div class="label">Dibuat Oleh</div>
                <div class="value">{{ $po->creator?->name ?? '—' }}</div>
                <div class="meta">{{ $fmtDateTime($po->created_at) }}</div>
            </td>
            <td>
                <div class="label">Persetujuan Direksi</div>
                @if ($po->requires_approval)
                    <div class="value">
                        @if ($approved)
                            {{ $po->approver->name }}
                        @else
                            <span class="badge">{{ $statusLabels[$po->status] ?? $po->status }}</span>
                        @endif
                    </div>
                    <div class="meta">
                        {{ $approved ? $fmtDateTime($po->approved_at) : 'Belum disetujui Direksi' }}
                    </div>
                @else
                    <div class="value">Tidak memerlukan approval</div>
                    <div class="meta">Nilai PO di bawah ambang approval</div>
                @endif
            </td>
        </tr>
    </table>

    @if ($po->notes)
        <div class="notes">
            <div class="label">Catatan PO</div>
            <div>{{ $po->notes }}</div>
        </div>
    @endif

    <table class="report">
        <thead>
            <tr>
                <th style="width: 14%;">SKU</th>
                <th style="width: 30%;">Barang</th>
                <th style="width: 12%;">Satuan</th>
                <th style="width: 8%;" class="right">Qty</th>
                <th style="width: 14%;" class="right">Harga Satuan</th>
                <th style="width: 12%;" class="right">Subtotal</th>
                <th style="width: 10%;" class="right">Diterima</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($po->items as $item)
                <tr>
                    <td class="mono">{{ $item->item?->sku ?? '—' }}</td>
                    <td>
                        <div class="strong">{{ $item->item?->name ?? '—' }}</div>
                        @if ($item->item?->color || $item->item?->size)
                            <div class="muted">
                                {{ $item->item?->color ? 'Warna '.$item->item->color : '' }}{{ $item->item?->color && $item->item?->size ? ' · ' : '' }}{{ $item->item?->size ? 'Ukuran '.$item->item->size : '' }}
                            </div>
                        @endif
                    </td>
                    <td>{{ $item->unit_name }}</td>
                    <td class="right nowrap">{{ $fmtQty($item->ordered_qty) }}</td>
                    <td class="right nowrap">Rp {{ number_format((float) $item->unit_price, 0, ',', '.') }}</td>
                    <td class="right nowrap strong">Rp {{ number_format((float) $item->subtotal, 0, ',', '.') }}</td>
                    <td class="right nowrap">{{ $fmtQty($item->received_qty) }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" class="empty-row">Belum ada baris barang pada PO ini.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <p class="right" style="margin-top: 8px; font-size: 10px;">
        <strong>Total PO: Rp {{ number_format((float) $po->total_amount, 0, ',', '.') }}</strong>
    </p>

    <table class="signature">
        <tr>
            <td>
                <div class="role">Dibuat oleh</div>
                <div class="line"></div>
                <div class="name">{{ $po->creator?->name ?? '—' }}</div>
            </td>
            <td>
                <div class="role">{{ $po->requires_approval ? 'Disetujui oleh' : 'Diperiksa oleh' }}</div>
                <div class="line"></div>
                <div class="name">
                    {{ $po->requires_approval ? ($po->approver?->name ?? 'Menunggu Direksi') : ($po->creator?->name ?? '—') }}
                </div>
            </td>
            <td>
                <div class="role">Vendor</div>
                <div class="line"></div>
                <div class="name">{{ $po->vendor?->name ?? '—' }}</div>
            </td>
        </tr>
    </table>

    <div class="footer">
        Purchase Order {{ $po->po_number }} &middot; {{ $po->items->count() }} baris barang &middot; dokumen dibuat otomatis oleh sistem.
    </div>
</body>
</html>
