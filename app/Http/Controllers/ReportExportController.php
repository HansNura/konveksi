<?php

namespace App\Http\Controllers;

use App\Models\InventoryLedger;
use App\Models\Payroll;
use App\Models\PurchaseOrder;
use App\Services\AuditLogger;
use App\Services\XlsxExportService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportExportController extends Controller
{
    public function ledger(Request $request, AuditLogger $audit, XlsxExportService $xlsx): BinaryFileResponse
    {
        $month = $request->string('month')->toString();
        if (! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
            $month = '';
        }

        $query = InventoryLedger::with(['item', 'warehouse']);
        if ($month !== '') {
            $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
            $end = $start->copy()->endOfMonth();
            $query->whereBetween('created_at', [$start, $end]);
            $rows = $query->orderBy('created_at')->orderBy('id')->get();
        } else {
            $rows = $query->latest('id')->take(5000)->get();
        }

        $audit->log('EXPORT', 'INVENTORY', $month !== '' ? 'ledger_'.$month : null, [
            'type' => 'ledger_xlsx',
        ]);
        $rows = $rows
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

        return $xlsx->download(
            $month !== '' ? 'ledger-inventori-'.$month.'.xlsx' : 'ledger-inventori.xlsx',
            ['waktu', 'sku', 'barang', 'gudang', 'tipe', 'referensi', 'masuk', 'keluar', 'saldo'],
            $rows
        );
    }

    public function purchaseOrders(AuditLogger $audit, XlsxExportService $xlsx): BinaryFileResponse
    {
        $audit->log('EXPORT', 'PURCHASING', null, ['type' => 'po_xlsx']);
        $statusLabels = [
            'PENDING_APPROVAL' => 'Menunggu Approval',
            'ORDERED' => 'Dipesan',
            'APPROVED' => 'Disetujui',
            'PARTIALLY_RECEIVED' => 'Diterima Sebagian',
            'COMPLETED' => 'Selesai',
            'REJECTED' => 'Ditolak',
            'CANCELLED' => 'Dibatalkan',
        ];

        $rows = PurchaseOrder::with(['vendor', 'warehouse', 'approver', 'items', 'receipts'])
            ->latest('id')
            ->take(5000)
            ->get()
            ->map(function (PurchaseOrder $order) use ($statusLabels) {
                $progress = $order->items->isEmpty()
                    ? 0
                    : round((float) $order->items->avg(
                        fn ($item) => (float) $item->ordered_qty > 0
                            ? min(100, ((float) $item->received_qty / (float) $item->ordered_qty) * 100)
                            : 0
                    ), 1);
                $receipts = $order->receipts->sortByDesc('receipt_date');
                $lastReceipt = $receipts->first();

                return [
                    $order->po_number,
                    $order->vendor?->name,
                    $order->warehouse?->name,
                    $order->order_date,
                    $order->expected_delivery_date,
                    $statusLabels[$order->status] ?? $order->status,
                    $order->requires_approval ? 'Ya' : 'Tidak',
                    $order->approver?->name ?? '—',
                    (float) $order->total_amount,
                    $order->items->count(),
                    $progress,
                    $receipts->count(),
                    $receipts->pluck('gr_number')->implode(', '),
                    $lastReceipt?->receipt_date,
                ];
            });

        return $xlsx->download('purchase-orders.xlsx', [
            'nomor_po',
            'vendor',
            'gudang_tujuan',
            'tanggal_po',
            'perkiraan_datang',
            'status',
            'perlu_approval',
            'disetujui_oleh',
            'total',
            'jumlah_baris_barang',
            'progres_persen',
            'jumlah_penerimaan',
            'nomor_penerimaan',
            'tanggal_terima_terakhir',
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
        $safeNumber = str_replace(['/', '\\'], '-', $payroll->payroll_number);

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
        }, 'payroll-'.$safeNumber.'.csv', ['Content-Type' => 'text/csv']);
    }
}
