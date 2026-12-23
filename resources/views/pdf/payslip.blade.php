<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Slip Gaji {{ $employee?->nip ?? $item->id }}</title>
    @include('pdf.partials.payslip-styles')
</head>
<body>
    @include('pdf.partials.payslip-card', [
        'payroll' => $payroll,
        'item' => $item,
        'employee' => $employee,
    ])
</body>
</html>
