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
    <h1>Surat Perintah Kerja</h1>
    <div class="muted">{{ $spk->spk_number }} · {{ $spk->issued_date }}</div>
    <table>
        <tr><th>Model</th><td>{{ $spk->model_name }}</td></tr>
        <tr><th>Penjahit/Mandor</th><td>{{ $spk->tailor?->full_name ?? '-' }}</td></tr>
        <tr><th>Pelanggan</th><td>{{ $spk->customer?->name ?? '-' }}</td></tr>
        <tr><th>Tenggat</th><td>{{ $spk->deadline_date ?? '-' }}</td></tr>
        <tr><th>Status</th><td>{{ $spk->status }}</td></tr>
        <tr><th>Konsumsi Standar</th><td>{{ $spk->standard_consumption_meter }} m/pcs</td></tr>
    </table>
    <table>
        <thead><tr><th>SKU</th><th>Size</th><th>Target</th></tr></thead>
        <tbody>
            @foreach ($spk->items as $item)
                <tr><td>{{ $item->item?->sku }}</td><td>{{ $item->size }}</td><td>{{ $item->target_pcs }}</td></tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>
