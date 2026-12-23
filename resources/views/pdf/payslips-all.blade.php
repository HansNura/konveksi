<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Slip Gaji {{ $payroll->payroll_number }}</title>
    @include('pdf.partials.payslip-styles')
</head>
<body>
    @foreach ($payroll->items as $item)
        @include('pdf.partials.payslip-card', [
            'payroll' => $payroll,
            'item' => $item,
            'employee' => $item->employee,
        ])
    @endforeach
</body>
</html>
