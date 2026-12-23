<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Riwayat Kasbon Semua Pegawai</title>
    @include('pdf.partials.cash-advance-statement-styles')
</head>
<body>
    @foreach ($rows as $row)
        <div class="statement-page">
            @include('pdf.partials.cash-advance-statement-card', [
                'advance' => $row['advance'],
                'employee' => $row['employee'],
                'baseSalary' => $row['baseSalary'],
                'policy' => $policy,
            ])
        </div>
    @endforeach
</body>
</html>
