<?php

namespace App\Http\Controllers;

use App\Models\InventoryLedger;
use App\Models\Payroll;
use App\Models\PurchaseOrder;
use App\Services\AuditLogger;
use App\Services\XlsxExportService;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportExportController extends Controller
{
    public function ledger(AuditLogger $audit, XlsxExportService $xlsx): BinaryFileResponse
    {
        $audit->log('EXPORT', 'INVENTORY', null, ['type' => 'ledger_xlsx']);
        $rows = InventoryLedger::with(['item', 'warehouse'])->latest('id')->take(5000)->get()
            ->map(fn (InventoryLedger $row) => [
                $row->created_at,
                $row->item?->sku,
                $row->item?->name,
                $row->warehouse?->name,
                $row->transaction_type,
                $row->reference_number,
                (float) $row->qty_in,
                (float) $row->qty_out,
                (float) $row->balance_after,
            ]);

        return $xlsx->download('ledger-inventori.xlsx', [
            'waktu', 'sku', 'barang', 'gudang', 'tipe', 'referensi', 'masuk', 'keluar', 'saldo',
        ], $rows);
    }

    public function purchaseOrders(AuditLogger $audit, XlsxExportService $xlsx): BinaryFileResponse
    {
        $audit->log('EXPORT', 'PURCHASING', null, ['type' => 'po_xlsx']);
        $rows = PurchaseOrder::with('vendor')->latest()->take(5000)->get()
            ->map(fn (PurchaseOrder $order) => [
                $order->po_number,
                $order->vendor?->name,
                $order->order_date,
                $order->status,
                (float) $order->total_amount,
            ]);

        return $xlsx->download('purchase-orders.xlsx', [
            'nomor', 'vendor', 'tanggal', 'status', 'total',
        ], $rows);
    }

    public function payrollXlsx(Payroll $payroll, AuditLogger $audit, XlsxExportService $xlsx): BinaryFileResponse
    {
        $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, ['type' => 'xlsx']);
        $payroll->load('items.employee');
        $safeNumber = str_replace(['/', '\\'], '-', $payroll->payroll_number);

        return $xlsx->download('payroll-'.$safeNumber.'.xlsx', [
            'nip', 'nama', 'grade', 'hadir', 'pokok', 'tunjangan_hadir', 'lembur', 'jabatan',
            'borongan', 'potongan_absen', 'denda', 'kasbon', 'net',
        ], $payroll->items->map(fn ($item) => [
            $item->employee?->nip,
            $item->employee?->full_name,
            $item->salary_level_code_snapshot,
            $item->attendance_days,
            (float) $item->base_salary,
            (float) $item->daily_allowance_amount,
            (float) $item->overtime_amount,
            (float) $item->position_allowance_amount,
            (float) $item->piece_rate_amount,
            (float) $item->absence_deduction_amount,
            (float) $item->penalty_deduction_amount,
            (float) $item->cash_advance_deduction,
            (float) $item->net_salary,
        ]));
    }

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
