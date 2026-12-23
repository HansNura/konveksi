<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    @include('pdf.partials.cash-advance-statement-styles')
</head>
<body>
    @include('pdf.partials.cash-advance-statement-card', [
        'advance' => $advance,
        'employee' => $employee,
        'baseSalary' => $baseSalary,
        'policy' => $policy,
    ])
</body>
</html>
