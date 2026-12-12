<?php

namespace App\Services;

use App\Models\Payroll;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Storage;
use ZipArchive;

class PayrollSlipZipService
{
    public function build(Payroll $payroll): string
    {
        $payroll->load('items.employee.jobRole.division');

        $relative = 'payroll-slips/slip-'.str_replace(['/', '\\'], '-', $payroll->payroll_number).'.zip';
        $path = Storage::disk('local')->path($relative);

        Storage::disk('local')->makeDirectory('payroll-slips');

        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE);

        foreach ($payroll->items as $item) {
            $pdf = Pdf::loadView('pdf.payslip', [
                'payroll' => $payroll,
                'item' => $item,
                'employee' => $item->employee,
            ])->output();

            $zip->addFromString(
                'slip-'.($item->employee?->nip ?? $item->id).'.pdf',
                $pdf
            );
        }

        $zip->close();

        return $relative;
    }
}
