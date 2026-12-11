<?php

namespace App\Http\Controllers;

use App\Models\Payroll;
use App\Services\AuditLogger;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportExportController extends Controller
{
    public function payroll(Payroll $payroll, AuditLogger $audit): StreamedResponse
    {
        $payroll->load('items.employee');
        $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, ['type' => 'csv']);

        return response()->streamDownload(function () use ($payroll) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['nip', 'nama', 'grade', 'hadir', 'pokok', 'tunjangan_hadir', 'lembur', 'jabatan', 'borongan', 'potongan_absen', 'denda', 'kasbon', 'net']);
            foreach ($payroll->items as $item) {
                fputcsv($out, [
                    $item->employee?->nip,
                    $item->employee?->full_name,
                    $item->salary_level_code_snapshot,
                    $item->attendance_days,
                    $item->base_salary,
                    $item->daily_allowance_amount,
                    $item->overtime_amount,
                    $item->position_allowance_amount,
                    $item->piece_rate_amount,
                    $item->absence_deduction_amount,
                    $item->penalty_deduction_amount,
                    $item->cash_advance_deduction,
                    $item->net_salary,
                ]);
            }
            fclose($out);
        }, 'payroll-'.$payroll->payroll_number.'.csv', ['Content-Type' => 'text/csv']);
    }
}
