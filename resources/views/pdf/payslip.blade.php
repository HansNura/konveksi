<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #111; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        .muted { color: #555; }
        table { width: 100%; border-collapse: collapse; margin-top: 14px; }
        th, td { border-bottom: 1px solid #ddd; padding: 5px; text-align: left; }
        th { background: #f3f4f6; }
        .right { text-align: right; }
        .total { font-weight: bold; }
        .header { border-bottom: 2px solid #111; padding-bottom: 8px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Slip Gaji</h1>
        <div class="muted">{{ \App\Models\AppSetting::current()->company_name }}</div>
    </div>

    <table>
        <tr><th>Pegawai</th><td>{{ $employee?->full_name }} ({{ $employee?->nip }})</td></tr>
        <tr><th>Periode</th><td>{{ $payroll->period_start }} s/d {{ $payroll->period_end }}</td></tr>
        <tr><th>Jenjang/Grade</th><td>{{ $item->salary_level_code_snapshot }}</td></tr>
        <tr><th>Hadir</th><td>{{ $item->attendance_days }} hari</td></tr>
    </table>

    <table>
        <thead><tr><th>Komponen</th><th class="right">Nominal</th></tr></thead>
        <tbody>
            <tr><td>Gaji Pokok</td><td class="right">Rp {{ number_format((float) $item->base_salary, 0, ',', '.') }}</td></tr>
            <tr><td>Tunjangan Hadir</td><td class="right">Rp {{ number_format((float) $item->daily_allowance_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Lembur</td><td class="right">Rp {{ number_format((float) $item->overtime_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Tunjangan Jabatan</td><td class="right">Rp {{ number_format((float) $item->position_allowance_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Borongan</td><td class="right">Rp {{ number_format((float) $item->piece_rate_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Potongan Absen</td><td class="right">- Rp {{ number_format((float) $item->absence_deduction_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Denda</td><td class="right">- Rp {{ number_format((float) $item->penalty_deduction_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Kasbon</td><td class="right">- Rp {{ number_format((float) $item->cash_advance_deduction, 0, ',', '.') }}</td></tr>
            <tr class="total"><td>Take Home Pay</td><td class="right">Rp {{ number_format((float) $item->take_home_pay, 0, ',', '.') }}</td></tr>
        </tbody>
    </table>

    <p class="muted">Dicetak {{ now()->format('d/m/Y H:i') }}</p>
</body>
</html>
