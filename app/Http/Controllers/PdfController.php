<?php

namespace App\Http\Controllers;

use App\Models\DeliveryOrder;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
use App\Services\AuditLogger;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;

class PdfController extends Controller
{
    public function payslip(Payroll $payroll, PayrollItem $item, AuditLogger $audit): Response
    {
        if (! in_array($payroll->status, ['APPROVED', 'PAID'], true) || $item->payroll_id !== $payroll->id) {
            abort(404);
        }

        $payroll->load('items.employee.jobRole.division');
        $audit->log('EXPORT', 'PAYROLL', (string) $payroll->id, ['type' => 'payslip', 'item_id' => $item->id]);

        return Pdf::loadView('pdf.payslip', [
            'payroll' => $payroll,
            'item' => $item,
            'employee' => $item->employee,
        ])->download('slip-'.$item->employee?->nip.'.pdf');
    }

    public function purchaseOrder(PurchaseOrder $purchaseOrder, AuditLogger $audit): Response
    {
        $purchaseOrder->load(['vendor', 'warehouse', 'items.item']);
        $audit->log('EXPORT', 'PURCHASING', (string) $purchaseOrder->id, ['type' => 'po']);

        return Pdf::loadView('pdf.purchase-order', ['po' => $purchaseOrder])
            ->download('po-'.$purchaseOrder->po_number.'.pdf');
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
        $deliveryOrder->load(['customer', 'warehouse', 'items.item']);
        $audit->log('EXPORT', 'DELIVERY', (string) $deliveryOrder->id, ['type' => 'delivery']);

        return Pdf::loadView('pdf.delivery', ['delivery' => $deliveryOrder])
            ->download('surat-jalan-'.$deliveryOrder->do_number.'.pdf');
    }
}
