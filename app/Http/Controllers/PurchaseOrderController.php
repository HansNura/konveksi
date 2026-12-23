<?php

namespace App\Http\Controllers;

use App\Models\GoodsReceipt;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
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
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseOrderController extends Controller
{
    public function index(): Response
    {
        $user = request()->user();

        return Inertia::render('Purchasing/Index', [
            'orders' => $this->mappedOrders(),
            'vendors' => Vendor::where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'code', 'term_of_payment']),
            'warehouses' => Warehouse::where('is_active', true)
                ->orderBy('code')
                ->get(['id', 'name', 'warehouse_type']),
            'items' => $this->purchaseItems(),
            'canCreate' => $user?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
            'canApprove' => $user?->hasRole('DIREKSI') ?? false,
            'canReceive' => $user?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
            'canOverrideTolerance' => $user?->hasRole('ADMIN') ?? false,
            'poApprovalThreshold' => (float) config('konveksi.po_approval_threshold'),
            'grTolerancePercent' => (float) config('konveksi.gr_tolerance_percent'),
        ]);
    }

    public function receipts(): RedirectResponse
    {
        return redirect()->route('purchasing.index');
    }

    private function purchaseItems()
    {
        return InventoryItem::query()
            ->with([
                'category:id,name',
                'units:id,item_id,unit_name,conversion_ratio,is_purchase_unit',
            ])
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('group_type', 'BAHAN_BAKU'))
            ->whereDoesntHave('variants')
            ->orderBy('sku')
            ->get()
            ->map(fn (InventoryItem $item) => [
                'id' => $item->id,
                'sku' => $item->sku ?? '',
                'name' => $item->name,
                'category' => $item->category?->name,
                'color' => $item->color,
                'size' => $item->size,
                'base_unit' => $item->base_unit,
                'last_purchase_price' => (float) $item->last_purchase_price,
                'units' => $item->units->map(fn ($unit) => [
                    'id' => $unit->id,
                    'unit_name' => $unit->unit_name,
                    'conversion_ratio' => (float) $unit->conversion_ratio,
                    'is_purchase_unit' => (bool) $unit->is_purchase_unit,
                ])->values(),
            ]);
    }

    private function mappedOrders()
    {
        return PurchaseOrder::with([
            'vendor',
            'warehouse',
            'creator',
            'approver',
            'items.item.category',
            'receipts' => fn ($query) => $query->with([
                'warehouse',
                'receivedBy',
                'items.item',
                'items.lot',
            ])->orderBy('receipt_date')->orderBy('id'),
        ])
            ->latest('id')
            ->get()
            ->map(function (PurchaseOrder $po) {
                $items = $po->items->map(function ($item) {
                    $ordered = (float) $item->ordered_qty;
                    $received = (float) $item->received_qty;
                    $remaining = max(0, round($ordered - $received, 2));
                    $progress = $ordered > 0
                        ? min(100, round(($received / $ordered) * 100, 2))
                        : 0;

                    return [
                        'id' => $item->id,
                        'item_id' => $item->item_id,
                        'name' => $item->item?->name,
                        'sku' => $item->item?->sku,
                        'category' => $item->item?->category?->name,
                        'color' => $item->item?->color,
                        'size' => $item->item?->size,
                        'base_unit' => $item->item?->base_unit,
                        'unit_name' => $item->unit_name,
                        'ordered_qty' => $ordered,
                        'received_qty' => $received,
                        'remaining_qty' => $remaining,
                        'ordered_qty_base' => (float) $item->ordered_qty_base,
                        'received_qty_base' => (float) $item->received_qty_base,
                        'conversion_ratio' => (float) $item->conversion_ratio,
                        'unit_price' => (float) $item->unit_price,
                        'subtotal' => (float) $item->subtotal,
                        'progress' => $progress,
                    ];
                })->values();

                $receipts = $po->receipts
                    ->sortByDesc(fn ($receipt) => $receipt->receipt_date.'|'.str_pad((string) $receipt->id, 8, '0', STR_PAD_LEFT))
                    ->values()
                    ->map(fn (GoodsReceipt $receipt) => [
                        'id' => $receipt->id,
                        'gr_number' => $receipt->gr_number,
                        'receipt_date' => $receipt->receipt_date,
                        'warehouse' => $receipt->warehouse?->name,
                        'status' => $receipt->status,
                        'delivery_note_ref' => $receipt->delivery_note_ref,
                        'notes' => $receipt->notes,
                        'received_by' => $receipt->receivedBy?->name,
                        'created_at' => $receipt->created_at
                            ? Carbon::parse($receipt->created_at)->toDateTimeString()
                            : null,
                        'items' => $receipt->items->map(fn ($line) => [
                            'id' => $line->id,
                            'po_item_id' => $line->po_item_id,
                            'name' => $line->item?->name,
                            'sku' => $line->item?->sku,
                            'unit_name' => $line->unit_name,
                            'received_qty' => (float) $line->received_qty,
                            'defect_qty' => (float) $line->defect_qty,
                            'base_qty' => (float) $line->base_qty,
                            'unit_price' => (float) $line->unit_price,
                            'actual_unit_price' => (float) ($line->actual_unit_price ?? $line->unit_price),
                            'base_unit' => $line->item?->base_unit,
                            'lot_number' => $line->lot?->lot_number,
                            'color_lot' => $line->lot?->color_lot,
                            'roll_serial' => $line->lot?->roll_serial,
                            'actual_length' => $line->lot?->actual_length !== null
                                ? (float) $line->lot->actual_length
                                : null,
                        ])->values(),
                    ]);

                return [
                    'id' => $po->id,
                    'number' => $po->po_number,
                    'vendor_id' => $po->vendor_id,
                    'vendor' => $po->vendor?->name,
                    'vendor_code' => $po->vendor?->code,
                    'vendor_term' => $po->vendor?->term_of_payment,
                    'warehouse_id' => $po->warehouse_id,
                    'warehouse' => $po->warehouse?->name,
                    'warehouse_type' => $po->warehouse?->warehouse_type,
                    'order_date' => $po->order_date,
                    'expected_delivery_date' => $po->expected_delivery_date,
                    'notes' => $po->notes,
                    'status' => $po->status,
                    'requires_approval' => (bool) $po->requires_approval,
                    'total_amount' => (float) $po->total_amount,
                    'created_by' => $po->creator?->name,
                    'created_at' => $po->created_at?->toDateTimeString(),
                    'approved_by' => $po->approver?->name,
                    'approved_at' => $po->approved_at,
                    'pdf_url' => URL::temporarySignedRoute('purchasing.pdf', now()->addMinutes(60), ['purchaseOrder' => $po->id]),
                    'items_count' => $items->count(),
                    'items_fully_received' => $items->filter(
                        fn ($item) => $item['remaining_qty'] <= 0.0001
                    )->count(),
                    'progress_percent' => $items->isEmpty()
                        ? 0
                        : round((float) $items->avg('progress'), 1),
                    'receipt_count' => $receipts->count(),
                    'last_receipt_date' => $receipts->isEmpty()
                        ? null
                        : $receipts->first()['receipt_date'],
                    'items' => $items,
                    'receipts' => $receipts,
                ];
            });
    }

    public function store(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'vendor_id' => [
                'required',
                Rule::exists('vendors', 'id')->where(fn ($query) => $query->where('is_active', true)),
            ],
            'warehouse_id' => [
                'nullable',
                Rule::exists('warehouses', 'id')->where(fn ($query) => $query->where('is_active', true)),
            ],
            'order_date' => ['required', 'date'],
            'expected_delivery_date' => ['nullable', 'date', 'after_or_equal:order_date'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => [
                'required',
                Rule::exists('inventory_items', 'id')->where(
                    fn ($query) => $query
                        ->where('is_active', true)
                        ->whereIn(
                            'category_id',
                            ItemCategory::where('group_type', 'BAHAN_BAKU')->select('id')
                        )
                        ->whereNotIn(
                            'id',
                            InventoryItem::whereHas('variants')->select('id')
                        )
                ),
            ],
            'items.*.unit_name' => ['required', 'string', 'max:30'],
            'items.*.conversion_ratio' => ['required', 'numeric', 'min:0.0001'],
            'items.*.qty' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        $rows = collect($data['items'])->map(function ($row) {
            $qty = (float) $row['qty'];
            $ratio = (float) $row['conversion_ratio'];

            return [
                'item_id' => (int) $row['item_id'],
                'unit_name' => trim($row['unit_name']),
                'conversion_ratio' => $ratio,
                'ordered_qty' => $qty,
                'ordered_qty_base' => round($qty * $ratio, 2),
                'unit_price' => (float) $row['unit_price'],
                'subtotal' => round($qty * (float) $row['unit_price'], 2),
            ];
        });

        $total = round((float) $rows->sum('subtotal'), 2);
        $requiresApproval = $total >= (float) config('konveksi.po_approval_threshold');

        DB::transaction(function () use ($data, $rows, $total, $requiresApproval, $request, $numbers) {
            $po = PurchaseOrder::create([
                'po_number' => $numbers->next('PO', Carbon::parse($data['order_date'])),
                'vendor_id' => $data['vendor_id'],
                'warehouse_id' => $data['warehouse_id'] ?? null,
                'order_date' => $data['order_date'],
                'expected_delivery_date' => $data['expected_delivery_date'] ?? null,
                'status' => $requiresApproval ? 'PENDING_APPROVAL' : 'ORDERED',
                'total_amount' => $total,
                'requires_approval' => $requiresApproval,
                'notes' => $data['notes'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            foreach ($rows as $row) {
                $po->items()->create($row);
            }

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

        return DB::transaction(function () use ($request, $purchaseOrder) {
            $locked = PurchaseOrder::whereKey($purchaseOrder->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'PENDING_APPROVAL') {
                return back()->withErrors(['status' => 'PO tidak menunggu approval.']);
            }

            $locked->update([
                'status' => 'APPROVED',
                'approved_by' => $request->user()->id,
                'approved_at' => now(),
            ]);

            return back()->with('success', 'PO disetujui.');
        });
    }

    public function reject(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->hasRole('DIREKSI')) {
            abort(403);
        }

        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);

        return DB::transaction(function () use ($purchaseOrder, $data) {
            $locked = PurchaseOrder::whereKey($purchaseOrder->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'PENDING_APPROVAL') {
                return back()->withErrors(['status' => 'PO tidak menunggu approval.']);
            }

            $locked->update([
                'status' => 'REJECTED',
                'notes' => trim(($locked->notes ? $locked->notes."\n" : '').'[REJECT] '.$data['reason']),
            ]);

            return back()->with('success', 'PO ditolak.');
        });
    }

    public function cancel(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        return DB::transaction(function () use ($purchaseOrder) {
            $locked = PurchaseOrder::whereKey($purchaseOrder->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status === 'COMPLETED' || $locked->receipts()->exists()) {
                return back()->withErrors(['status' => 'PO yang sudah memiliki penerimaan tidak dapat dibatalkan.']);
            }

            if ($locked->status === 'CANCELLED') {
                return back()->with('success', 'PO sudah dibatalkan.');
            }

            $locked->update(['status' => 'CANCELLED']);

            return back()->with('success', 'PO dibatalkan.');
        });
    }

    public function receive(Request $request, PurchaseOrder $purchaseOrder, DocumentNumberService $numbers): RedirectResponse
    {
        if (in_array($purchaseOrder->status, ['COMPLETED', 'CANCELLED', 'PENDING_APPROVAL', 'REJECTED'], true)) {
            return back()->withErrors(['status' => 'PO belum disetujui atau sudah selesai.']);
        }

        $data = $request->validate([
            'warehouse_id' => [
                'required',
                Rule::exists('warehouses', 'id')->where(fn ($query) => $query->where('is_active', true)),
            ],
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
                $receivedBaseQty = $received * (float) $poItem->conversion_ratio;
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
                $poItem->increment('received_qty_base', $receivedBaseQty);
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
