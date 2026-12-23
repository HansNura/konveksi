<?php

namespace App\Http\Controllers;

use App\Jobs\GeneratePayrollSlipZip;
use App\Models\CashAdvance;
use App\Models\DeliveryOrder;
use App\Models\InventoryLedger;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
use App\Models\WarehouseTransfer;
use App\Services\AuditLogger;
use App\Services\CashAdvanceService;
use App\Services\PayrollSlipZipService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PdfController extends Controller
{
    public function cashAdvanceStatement(Request $request, CashAdvance $cashAdvance, AuditLogger $audit, CashAdvanceService $service): Response
    {
        $cashAdvance->load(['employee', 'mutations.createdBy']);
        $employee = $cashAdvance->employee;
        $preview = $request->boolean('preview');
        $audit->log('EXPORT', 'CASH_ADVANCE', (string) $cashAdvance->id, [
            'type' => $preview ? 'statement_preview' : 'statement',
        ]);

        $safeNip = preg_replace('/[^A-Za-z0-9_-]/', '-', $employee?->nip ?? 'pegawai');
        $file = 'riwayat-kasbon-'.$safeNip.'-'.$cashAdvance->id.'.pdf';
        $pdf = Pdf::loadView('pdf.cash-advance-statement', [
            'advance' => $cashAdvance,
            'employee' => $employee,
            'baseSalary' => $employee ? $service->baseSalary($employee) : 0,
            'policy' => $service->policy(),
        ]);

        return $preview ? $pdf->stream($file) : $pdf->download($file);
    }

    public function cashAdvanceStatementsAll(Request $request, AuditLogger $audit, CashAdvanceService $service): Response
    {
        $advances = CashAdvance::with(['employee', 'mutations.createdBy'])
            ->orderByDesc('started_at')
            ->orderByDesc('id')
            ->get();

        $rows = $advances->map(fn (CashAdvance $advance) => [
            'advance' => $advance,
            'employee' => $advance->employee,
            'baseSalary' => $advance->employee ? $service->baseSalary($advance->employee) : 0,
        ])->all();

        $preview = $request->boolean('preview');
        $audit->log('EXPORT', 'CASH_ADVANCE', 'all', [
            'type' => $preview ? 'statements_all_preview' : 'statements_all',
            'count' => $advances->count(),
        ]);

        $file = 'riwayat-kasbon-semua.pdf';
        $pdf = Pdf::loadView('pdf.cash-advance-statements-all', [
            'rows' => $rows,
            'policy' => $service->policy(),
        ]);

        return $preview ? $pdf->stream($file) : $pdf->download($file);
    }

    public function payslip(Request $request, Payroll $payroll, PayrollItem $item, AuditLogger $audit): Response
    {
        if (! in_array($payroll->status, ['APPROVED', 'PAID'], true) || $item->payroll_id !== $payroll->id) {
            abort(404);
        }

        $payroll->load('items.employee.jobRole.division');
        $preview = $request->boolean('preview');
        $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, [
            'type' => $preview ? 'payslip_preview' : 'payslip',
            'item_id' => $item->id,
        ]);

        $file = 'slip-'.($item->employee?->nip ?? $item->id).'.pdf';
        $pdf = Pdf::loadView('pdf.payslip', [
            'payroll' => $payroll,
            'item' => $item,
            'employee' => $item->employee,
        ]);

        return $preview ? $pdf->stream($file) : $pdf->download($file);
    }

    public function payrollSlipsAll(Request $request, Payroll $payroll, AuditLogger $audit): Response
    {
        if (! in_array($payroll->status, ['APPROVED', 'PAID'], true)) {
            abort(404);
        }

        $payroll->load('items.employee.jobRole.division');
        $preview = $request->boolean('preview');
        $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, [
            'type' => $preview ? 'payslips_all_preview' : 'payslips_all',
            'items' => $payroll->items->count(),
        ]);

        $safeNumber = str_replace(['/', '\\'], '-', $payroll->payroll_number);
        $file = 'slip-gaji-'.$safeNumber.'.pdf';
        $pdf = Pdf::loadView('pdf.payslips-all', [
            'payroll' => $payroll,
        ]);

        return $preview ? $pdf->stream($file) : $pdf->download($file);
    }

    public function payrollBulk(
        Request $request,
        Payroll $payroll,
        AuditLogger $audit,
        PayrollSlipZipService $zipService
    ): BinaryFileResponse|RedirectResponse {
        if (! in_array($payroll->status, ['APPROVED', 'PAID'], true)) {
            abort(404);
        }

        $count = $payroll->items()->count();

        if ($count > 50) {
            GeneratePayrollSlipZip::dispatch($payroll->id, $request->user()->id);
            $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, [
                'type' => 'payslip_zip_queued',
                'items' => $count,
            ]);

            return back()->with(
                'success',
                'ZIP slip sedang diproses di latar belakang. Notifikasi akan muncul setelah selesai.'
            );
        }

        $relative = $zipService->build($payroll);
        $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, ['type' => 'payslip_zip']);
        $safeNumber = str_replace(['/', '\\'], '-', $payroll->payroll_number);

        return response()
            ->download(Storage::disk('local')->path($relative), 'slip-'.$safeNumber.'.zip')
            ->deleteFileAfterSend();
    }

    public function downloadSlipZip(Request $request, Payroll $payroll): BinaryFileResponse
    {
        $file = basename((string) $request->query('file'));
        $path = Storage::disk('local')->path('payroll-slips/'.$file);

        abort_unless(str_starts_with($file, 'slip-') && file_exists($path), 404);

        return response()->download($path, $file);
    }

    public function inventoryMovements(Request $request, AuditLogger $audit): Response
    {
        [$month, $start, $end] = $this->inventoryMonth($request);
        $rows = InventoryLedger::with(['item.category', 'warehouse'])
            ->whereBetween('created_at', [$start, $end])
            ->orderBy('created_at')
            ->orderBy('id')
            ->get();

        $preview = $request->boolean('preview');
        $audit->log('EXPORT', 'INVENTORY', 'movements_'.$month, [
            'type' => $preview ? 'movements_preview' : 'movements_pdf',
            'count' => $rows->count(),
        ]);

        $pdf = Pdf::loadView('pdf.inventory-movements', [
            'rows' => $rows,
            'month' => $month,
            'periodLabel' => $this->inventoryPeriodLabel($start),
            'start' => $start->toDateString(),
            'end' => $end->toDateString(),
            'totalIn' => (float) $rows->sum('qty_in'),
            'totalOut' => (float) $rows->sum('qty_out'),
        ]);
        $file = 'mutasi-stok-'.$month.'.pdf';

        return $preview ? $pdf->stream($file) : $pdf->download($file);
    }

    public function inventoryTransfers(Request $request, AuditLogger $audit): Response
    {
        [$month, $start, $end] = $this->inventoryMonth($request);
        $transfers = WarehouseTransfer::with(['fromWarehouse', 'toWarehouse', 'items.item'])
            ->whereBetween('transfer_date', [$start->toDateString(), $end->toDateString()])
            ->orderBy('transfer_date')
            ->orderBy('id')
            ->get();

        $preview = $request->boolean('preview');
        $audit->log('EXPORT', 'INVENTORY', 'transfers_'.$month, [
            'type' => $preview ? 'transfers_preview' : 'transfers_pdf',
            'count' => $transfers->count(),
        ]);

        $pdf = Pdf::loadView('pdf.inventory-transfers', [
            'transfers' => $transfers,
            'month' => $month,
            'periodLabel' => $this->inventoryPeriodLabel($start),
            'start' => $start->toDateString(),
            'end' => $end->toDateString(),
            'totalQty' => (float) $transfers->sum(fn (WarehouseTransfer $transfer) => (float) $transfer->items->sum('qty')),
            'totalLines' => (int) $transfers->sum(fn (WarehouseTransfer $transfer) => $transfer->items->count()),
        ]);
        $file = 'transfer-stok-'.$month.'.pdf';

        return $preview ? $pdf->stream($file) : $pdf->download($file);
    }

    private function inventoryMonth(Request $request): array
    {
        $month = $request->string('month')->toString();
        if (! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
            $month = now()->format('Y-m');
        }
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();

        return [$month, $start, $start->copy()->endOfMonth()];
    }

    private function inventoryPeriodLabel(Carbon $start): string
    {
        $months = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        ];

        return $months[$start->month - 1].' '.$start->year;
    }

    public function purchaseOrder(PurchaseOrder $purchaseOrder, AuditLogger $audit): Response
    {
        $purchaseOrder->load(['vendor', 'warehouse', 'items.item.category', 'creator', 'approver']);
        $audit->log('EXPORT', 'PURCHASING', (string) $purchaseOrder->id, ['type' => 'po']);

        return Pdf::loadView('pdf.purchase-order', ['po' => $purchaseOrder])
            ->download('po-'.str_replace(['/', '\\'], '-', $purchaseOrder->po_number).'.pdf');
    }

    public function spk(SpkProduction $spk, AuditLogger $audit): Response
    {
        $spk->load(['tailor', 'customer', 'items.item']);
        $audit->log('EXPORT', 'PRODUCTION', (string) $spk->id, ['type' => 'spk']);

        return Pdf::loadView('pdf.spk', ['spk' => $spk])
            ->download('spk-'.$spk->spk_number.'.pdf');
    }

    public function delivery(DeliveryOrder $deliveryOrder, AuditLogger $audit): Response
    {
        $deliveryOrder->load(['customer', 'warehouse', 'items.item.category', 'creator']);
        $audit->log('EXPORT', 'DELIVERY', (string) $deliveryOrder->id, ['type' => 'delivery']);

        return Pdf::loadView('pdf.delivery', ['delivery' => $deliveryOrder])
            ->download('surat-jalan-'.str_replace(['/', '\\'], '-', $deliveryOrder->do_number).'.pdf');
    }
}
