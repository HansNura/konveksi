<?php

namespace App\Http\Controllers;

use App\Models\GoodsReceipt;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemLot;
use App\Models\ItemVendorHistory;
use App\Models\PurchaseOrder;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseOrderController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Purchasing/Index', [
            'orders' => $this->mappedOrders(),
            'vendors' => Vendor::where('is_active', true)->orderBy('name')->get(),
            'warehouses' => Warehouse::orderBy('code')->get(),
            'items' => InventoryItem::orderBy('sku')->get(),
            'canCreate' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
            'canApprove' => request()->user()?->hasRole('DIREKSI') ?? false,
            'poApprovalThreshold' => (float) config('konveksi.po_approval_threshold'),
        ]);
    }

    public function receipts(): Response
    {
        return Inertia::render('Purchasing/Receipts', [
            'orders' => $this->mappedOrders(),
            'warehouses' => Warehouse::orderBy('code')->get(),
            'receipts' => GoodsReceipt::with(['purchaseOrder', 'warehouse'])->latest()->take(10)->get(),
            'canReceive' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
            'canOverrideTolerance' => request()->user()?->hasRole('ADMIN') ?? false,
            'grTolerancePercent' => (float) config('konveksi.gr_tolerance_percent'),
        ]);
    }

    private function mappedOrders()
    {
        return PurchaseOrder::with(['vendor', 'warehouse', 'items.item'])
            ->latest()
            ->get()
            ->map(fn (PurchaseOrder $po) => [
                'id' => $po->id,
                'number' => $po->po_number,
                'vendor' => $po->vendor?->name,
                'warehouse' => $po->warehouse?->name,
                'order_date' => $po->order_date,
                'expected_delivery_date' => $po->expected_delivery_date,
                'notes' => $po->notes,
                'status' => $po->status,
                'total_amount' => (float) $po->total_amount,
                'pdf_url' => URL::temporarySignedRoute('purchasing.pdf', now()->addMinutes(60), ['purchaseOrder' => $po->id]),
                'items' => $po->items->map(fn ($item) => [
                    'id' => $item->id,
                    'name' => $item->item?->name,
                    'sku' => $item->item?->sku,
                    'unit_name' => $item->unit_name,
                    'ordered_qty' => (float) $item->ordered_qty,
                    'received_qty' => (float) $item->received_qty,
                    'conversion_ratio' => (float) $item->conversion_ratio,
                    'unit_price' => (float) $item->unit_price,
                ]),
            ]);
    }

    public function store(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'vendor_id' => ['required', 'exists:vendors,id'],
            'warehouse_id' => ['nullable', 'exists:warehouses,id'],
            'order_date' => ['required', 'date'],
            'expected_delivery_date' => ['nullable', 'date', 'after_or_equal:order_date'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:inventory_items,id'],
            'items.*.unit_name' => ['required', 'string', 'max:30'],
            'items.*.conversion_ratio' => ['required', 'numeric', 'min:0.0001'],
            'items.*.qty' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        DB::transaction(function () use ($data, $request, $numbers) {
            $po = PurchaseOrder::create([
                'po_number' => $numbers->next('PO', Carbon::parse($data['order_date'])),
                'vendor_id' => $data['vendor_id'],
                'warehouse_id' => $data['warehouse_id'] ?? null,
                'order_date' => $data['order_date'],
                'expected_delivery_date' => $data['expected_delivery_date'] ?? null,
                'status' => 'ORDERED',
                'notes' => $data['notes'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            $total = 0;
            foreach ($data['items'] as $row) {
                $baseQty = $row['qty'] * $row['conversion_ratio'];
                $subtotal = $row['qty'] * $row['unit_price'];
                $po->items()->create([
                    'item_id' => $row['item_id'],
                    'unit_name' => $row['unit_name'],
                    'conversion_ratio' => $row['conversion_ratio'],
                    'ordered_qty' => $row['qty'],
                    'ordered_qty_base' => $baseQty,
                    'unit_price' => $row['unit_price'],
                    'subtotal' => $subtotal,
                ]);
                $total += $subtotal;
            }

            $requiresApproval = $total >= (float) config('konveksi.po_approval_threshold');
            $po->update([
                'total_amount' => $total,
                'requires_approval' => $requiresApproval,
                'status' => $requiresApproval ? 'PENDING_APPROVAL' : 'ORDERED',
            ]);

            if ($requiresApproval) {
                app(NotificationService::class)->sendToRoles(
                    ['DIREKSI'],
                    'PO menunggu approval',
                    $po->po_number.' · Rp '.number_format($total, 0, ',', '.'),
                    route('purchasing.index')
                );
            }
        });

        return back()->with('success', 'Purchase Order berhasil dibuat.');
    }

    public function approve(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->hasRole('DIREKSI')) {
            abort(403);
        }

        if ($purchaseOrder->status !== 'PENDING_APPROVAL') {
            return back()->withErrors(['status' => 'PO tidak menunggu approval.']);
        }

        $purchaseOrder->update([
            'status' => 'APPROVED',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return back()->with('success', 'PO disetujui.');
    }

    public function reject(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->hasRole('DIREKSI')) {
            abort(403);
        }

        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        if ($purchaseOrder->status !== 'PENDING_APPROVAL') {
            return back()->withErrors(['status' => 'PO tidak menunggu approval.']);
        }

        $purchaseOrder->update([
            'status' => 'REJECTED',
            'notes' => trim(($purchaseOrder->notes ? $purchaseOrder->notes."\n" : '').'[REJECT] '.$data['reason']),
        ]);

        return back()->with('success', 'PO ditolak.');
    }

    public function cancel(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if ($purchaseOrder->status === 'COMPLETED' || $purchaseOrder->receipts()->exists()) {
            return back()->withErrors(['status' => 'PO yang sudah memiliki penerimaan tidak dapat dibatalkan.']);
        }

        if ($purchaseOrder->status === 'CANCELLED') {
            return back()->with('success', 'PO sudah dibatalkan.');
        }

        $purchaseOrder->update(['status' => 'CANCELLED']);

        return back()->with('success', 'PO dibatalkan.');
    }

    public function receive(Request $request, PurchaseOrder $purchaseOrder, DocumentNumberService $numbers): RedirectResponse
    {
        if (in_array($purchaseOrder->status, ['COMPLETED', 'CANCELLED', 'PENDING_APPROVAL', 'REJECTED'], true)) {
            return back()->withErrors(['status' => 'PO belum disetujui atau sudah selesai.']);
        }

        $data = $request->validate([
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'receipt_date' => ['required', 'date'],
            'delivery_note_ref' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['nullable', 'array'],
            'items.*.po_item_id' => ['required_with:items', 'exists:purchase_order_items,id'],
            'items.*.received_qty' => ['required_with:items', 'numeric', 'min:0'],
            'items.*.defect_qty' => ['nullable', 'numeric', 'min:0'],
            'items.*.lot_number' => ['nullable', 'string', 'max:50'],
            'items.*.color_lot' => ['nullable', 'string', 'max:50'],
            'items.*.roll_serial' => ['nullable', 'string', 'max:50'],
            'items.*.actual_length' => ['nullable', 'numeric', 'min:0'],
            'items.*.actual_unit_price' => ['nullable', 'numeric', 'min:0'],
            'override_tolerance' => ['boolean'],
            'override_reason' => ['nullable', 'required_if:override_tolerance,true', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($purchaseOrder, $data, $request, $numbers) {
            $purchaseOrder = PurchaseOrder::whereKey($purchaseOrder->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($purchaseOrder->status, ['COMPLETED', 'CANCELLED', 'PENDING_APPROVAL', 'REJECTED'], true)) {
                throw ValidationException::withMessages([
                    'status' => 'PO belum disetujui atau sudah selesai.',
                ]);
            }

            $purchaseOrder->load('items.item');
            $tolerance = (float) config('konveksi.gr_tolerance_percent') / 100;
            $inputRows = collect($data['items'] ?? [])->keyBy('po_item_id');
            $positive = 0;

            $receipt = GoodsReceipt::create([
                'gr_number' => $numbers->next('GR', Carbon::parse($data['receipt_date'])),
                'purchase_order_id' => $purchaseOrder->id,
                'warehouse_id' => $data['warehouse_id'],
                'receipt_date' => $data['receipt_date'],
                'delivery_note_ref' => $data['delivery_note_ref'] ?? null,
                'notes' => $data['notes'] ?? null,
                'received_by' => $request->user()->id,
                'status' => 'RECEIVED',
                'idempotency_key' => (string) str()->uuid(),
            ]);

            foreach ($purchaseOrder->items as $poItem) {
                $remaining = (float) $poItem->ordered_qty - (float) $poItem->received_qty;
                if ($remaining <= 0) {
                    continue;
                }

                $row = $inputRows->get($poItem->id);
                $received = $row ? (float) $row['received_qty'] : $remaining;
                $defect = $row ? min($received, (float) ($row['defect_qty'] ?? 0)) : 0;

                if ($received <= 0) {
                    continue;
                }
                if ($received > $remaining * (1 + $tolerance)) {
                    $override = $request->user()->hasRole('ADMIN') && $request->boolean('override_tolerance');
                    if (! $override) {
                        throw ValidationException::withMessages([
                            'items' => 'Qty diterima melebihi toleransi 5% dari sisa PO. Admin dapat memakai override.',
                        ]);
                    }
                }

                $positive++;
                $good = max(0, $received - $defect);
                $baseQty = $good * (float) $poItem->conversion_ratio;
                $unitPrice = (float) ($row['actual_unit_price'] ?? $poItem->unit_price);

                $receiptItem = $receipt->items()->create([
                    'po_item_id' => $poItem->id,
                    'item_id' => $poItem->item_id,
                    'unit_name' => $poItem->unit_name,
                    'received_qty' => $received,
                    'conversion_ratio' => $poItem->conversion_ratio,
                    'base_qty' => $baseQty,
                    'unit_price' => $unitPrice,
                    'actual_unit_price' => $unitPrice,
                    'defect_qty' => $defect,
                ]);

                $lot = ItemLot::create([
                    'item_id' => $poItem->item_id,
                    'warehouse_id' => $data['warehouse_id'],
                    'goods_receipt_item_id' => $receiptItem->id,
                    'lot_number' => $row['lot_number'] ?? null,
                    'color_lot' => $row['color_lot'] ?? null,
                    'roll_serial' => $row['roll_serial'] ?? null,
                    'actual_length' => $row['actual_length'] ?? null,
                    'remaining_qty' => $baseQty,
                ]);

                ItemVendorHistory::create([
                    'item_id' => $poItem->item_id,
                    'vendor_id' => $purchaseOrder->vendor_id,
                    'purchase_order_id' => $purchaseOrder->id,
                    'unit_price' => $unitPrice,
                    'price_date' => $data['receipt_date'],
                ]);

                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $data['warehouse_id'], 'item_id' => $poItem->item_id],
                    ['qty' => 0, 'avg_cost' => $unitPrice]
                );

                $oldQty = (float) $stock->qty;
                $oldCost = (float) $stock->avg_cost;
                $newQty = $oldQty + $baseQty;
                $newCost = $newQty > 0
                    ? (($oldQty * $oldCost) + ($baseQty * $unitPrice)) / $newQty
                    : $unitPrice;

                $stock->update(['qty' => $newQty, 'avg_cost' => round($newCost, 2)]);
                $poItem->item?->update([
                    'last_purchase_price' => $unitPrice,
                    'avg_cost' => round($newCost, 2),
                ]);

                InventoryLedger::create([
                    'item_id' => $poItem->item_id,
                    'warehouse_id' => $data['warehouse_id'],
                    'lot_id' => $lot->id,
                    'transaction_type' => 'GOODS_RECEIPT',
                    'reference_type' => 'goods_receipts',
                    'reference_id' => $receipt->id,
                    'reference_number' => $receipt->gr_number,
                    'qty_in' => $baseQty,
                    'qty_out' => 0,
                    'balance_after' => $newQty,
                    'unit_cost' => $unitPrice,
                    'created_by' => $request->user()->id,
                ]);

                $poItem->increment('received_qty', $received);
                $poItem->increment('received_qty_base', $baseQty);
            }

            if ($positive === 0) {
                throw ValidationException::withMessages(['items' => 'Tidak ada qty penerimaan yang diisi.']);
            }

            if ($request->boolean('override_tolerance')) {
                $purchaseOrder->update([
                    'notes' => trim(
                        ($purchaseOrder->notes ? $purchaseOrder->notes."\n" : '').
                        '[GR OVERRIDE] '.$data['override_reason']
                    ),
                ]);
            }

            $purchaseOrder->refresh()->load('items');
            $complete = $purchaseOrder->items->every(
                fn ($item) => (float) $item->received_qty >= (float) $item->ordered_qty
            );
            $purchaseOrder->update(['status' => $complete ? 'COMPLETED' : 'PARTIALLY_RECEIVED']);
            $receipt->update(['status' => $complete ? 'COMPLETED' : 'PARTIAL']);
        });

        return back()->with('success', 'Penerimaan barang berhasil dicatat.');
    }
}
