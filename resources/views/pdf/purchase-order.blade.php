<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; }
        h1 { font-size: 16px; margin: 0; } .muted { color: #555; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border-bottom: 1px solid #ddd; padding: 5px; text-align: left; }
        th { background: #f3f4f6; } .right { text-align: right; }
    </style>
</head>
<body>
    <h1>Purchase Order</h1>
    <div class="muted">{{ $po->po_number }} · {{ $po->order_date }}</div>
    <table>
        <tr><th>Vendor</th><td>{{ $po->vendor?->name }}</td></tr>
        <tr><th>Gudang Tujuan</th><td>{{ $po->warehouse?->name ?? '-' }}</td></tr>
        <tr><th>Status</th><td>{{ $po->status }}</td></tr>
    </table>
    <table>
        <thead><tr><th>SKU</th><th>Barang</th><th class="right">Qty</th><th class="right">Harga</th><th class="right">Subtotal</th></tr></thead>
        <tbody>
            @foreach ($po->items as $item)
                <tr>
                    <td>{{ $item->item?->sku }}</td>
                    <td>{{ $item->item?->name }}</td>
                    <td class="right">{{ $item->ordered_qty }} {{ $item->unit_name }}</td>
                    <td class="right">Rp {{ number_format((float) $item->unit_price, 0, ',', '.') }}</td>
                    <td class="right">Rp {{ number_format((float) $item->subtotal, 0, ',', '.') }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
    <p class="right"><strong>Total: Rp {{ number_format((float) $po->total_amount, 0, ',', '.') }}</strong></p>
</body>
</html>
