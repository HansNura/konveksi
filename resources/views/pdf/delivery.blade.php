<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; }
        h1 { font-size: 16px; margin: 0; } .muted { color: #555; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border-bottom: 1px solid #ddd; padding: 5px; text-align: left; }
        th { background: #f3f4f6; }
    </style>
</head>
<body>
    <h1>Surat Jalan</h1>
    <div class="muted">{{ $delivery->do_number }} · {{ $delivery->delivery_date }}</div>
    <table>
        <tr><th>Pelanggan</th><td>{{ $delivery->customer?->name }}</td></tr>
        <tr><th>Alamat</th><td>{{ $delivery->destination_address }}</td></tr>
        <tr><th>Gudang</th><td>{{ $delivery->warehouse?->name }}</td></tr>
        <tr><th>Ekspedisi</th><td>{{ $delivery->expedition_name ?? '-' }}</td></tr>
    </table>
    <table>
        <thead><tr><th>SKU</th><th>Size</th><th>Qty</th></tr></thead>
        <tbody>
            @foreach ($delivery->items as $item)
                <tr><td>{{ $item->item?->sku }}</td><td>{{ $item->size }}</td><td>{{ $item->shipped_qty }} {{ $item->unit_name }}</td></tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>
