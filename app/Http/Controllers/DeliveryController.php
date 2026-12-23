<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DeliveryController extends Controller
{
    public function index(): Response
    {
        $user = request()->user();
        $warehouses = Warehouse::query()
            ->where('warehouse_type', 'BARANG_JADI')
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name', 'warehouse_type']);
        $warehouseIds = $warehouses->pluck('id');

        $items = InventoryItem::query()
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('group_type', 'BARANG_JADI'))
            ->whereDoesntHave('variants')
            ->with([
                'category:id,code,name,group_type',
                'stocks' => fn ($query) => $query
                    ->whereIn('warehouse_id', $warehouseIds)
                    ->select('warehouse_id', 'item_id', 'qty'),
            ])
            ->orderBy('name')
            ->orderBy('sku')
            ->get()
            ->map(fn (InventoryItem $item) => [
                'id' => $item->id,
                'sku' => $item->sku ?? '',
                'name' => $item->name,
                'base_unit' => $item->base_unit,
                'color' => $item->color,
                'size' => $item->size,
                'category' => $item->category?->name,
                'category_code' => $item->category?->code,
                'stocks' => $item->stocks->map(fn ($stock) => [
                    'warehouse_id' => $stock->warehouse_id,
                    'qty' => (float) $stock->qty,
                ])->values(),
            ]);

        $deliveries = DeliveryOrder::query()
            ->with(['customer', 'warehouse', 'creator', 'items.item.category'])
            ->orderByDesc('delivery_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (DeliveryOrder $order) => $this->mappedDelivery($order));

        return Inertia::render('Delivery/Index', [
            'deliveries' => $deliveries,
            'customers' => Customer::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get([
                    'id',
                    'code',
                    'name',
                    'pic_name',
                    'phone',
                    'shipping_address',
                    'email',
                ]),
            'warehouses' => $warehouses,
            'items' => $items,
            'canCreate' => $user?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
            'canManage' => $user?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
        ]);
    }

    private function mappedDelivery(DeliveryOrder $order): array
    {
        [$notes, $returnReason] = $this->splitNotes($order->notes);

        $items = $order->items->map(fn ($line) => [
            'id' => $line->id,
            'item_id' => $line->item_id,
            'name' => $line->item?->name,
            'sku' => $line->item?->sku,
            'color' => $line->item?->color,
            'size' => $line->size ?: $line->item?->size,
            'category' => $line->item?->category?->name,
            'unit_name' => $line->unit_name ?: ($line->item?->base_unit ?? 'PCS'),
            'qty' => (float) $line->shipped_qty,
        ])->values();

        return [
            'id' => $order->id,
            'number' => $order->do_number,
            'customer_id' => $order->customer_id,
            'customer' => $order->customer?->name,
            'customer_code' => $order->customer?->code,
            'customer_pic' => $order->customer?->pic_name,
            'customer_phone' => $order->customer?->phone,
            'warehouse_id' => $order->warehouse_id,
            'warehouse' => $order->warehouse?->name,
            'warehouse_code' => $order->warehouse?->code,
            'date' => $order->delivery_date,
            'destination_address' => $order->destination_address,
            'expedition_name' => $order->expedition_name,
            'vehicle_plate_number' => $order->vehicle_plate_number,
            'driver_name' => $order->driver_name,
            'notes' => $notes !== '' ? $notes : null,
            'return_reason' => $returnReason,
            'status' => $order->status,
            'pdf_url' => URL::temporarySignedRoute('delivery.pdf', now()->addMinutes(60), ['deliveryOrder' => $order->id]),
            'created_by' => $order->creator?->name,
            'created_at' => $order->created_at?->toDateTimeString(),
            'updated_at' => $order->updated_at?->toDateTimeString(),
            'total_qty' => (float) $items->sum('qty'),
            'items_count' => $items->count(),
            'items' => $items,
        ];
    }

    private function splitNotes(?string $notes): array
    {
        $raw = (string) ($notes ?? '');
        $returnReason = null;
        $baseLines = [];

        foreach (preg_split('/\r\n|\r|\n/', $raw) as $line) {
            $trimmed = trim($line);

            if (str_starts_with($trimmed, '[RETUR]')) {
                $returnReason = trim(substr($trimmed, 7));

                continue;
            }

            if ($trimmed !== '') {
                $baseLines[] = $trimmed;
            }
        }

        return [implode("\n", $baseLines), $returnReason];
    }

    public function store(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'customer_id' => [
                'required',
                Rule::exists('customers', 'id')->where(
                    fn ($query) => $query->where('is_active', true)
                ),
            ],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'delivery_date' => ['required', 'date'],
            'destination_address' => ['required', 'string'],
            'expedition_name' => ['nullable', 'string', 'max:100'],
            'vehicle_plate_number' => ['nullable', 'string', 'max:20'],
            'driver_name' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:inventory_items,id'],
            'items.*.size' => ['nullable', 'string', 'max:10'],
            'items.*.qty' => ['required', 'numeric', 'min:0.01'],
        ]);

        $warehouse = Warehouse::find($data['warehouse_id']);
        if ($warehouse?->warehouse_type !== 'BARANG_JADI' || ! $warehouse->is_active) {
            return back()->withErrors([
                'warehouse_id' => 'Surat Jalan hanya boleh dari Gudang Barang Jadi yang aktif.',
            ]);
        }

        $itemIds = collect($data['items'])->pluck('item_id')->unique()->values();
        $items = InventoryItem::query()
            ->with('category:id,group_type')
            ->whereIn('id', $itemIds)
            ->get()
            ->keyBy('id');

        $validItems = $items->count() === $itemIds->count()
            && $items->every(
                fn (InventoryItem $item) => $item->is_active
                    && $item->category?->group_type === 'BARANG_JADI'
                    && ! $item->variants()->exists()
            );

        if (! $validItems) {
            return back()->withErrors([
                'items' => 'Surat Jalan hanya untuk varian barang jadi yang aktif.',
            ]);
        }

        DB::transaction(function () use ($data, $items, $numbers, $request, $warehouse) {
            $order = DeliveryOrder::create([
                'do_number' => $numbers->next('SJ', Carbon::parse($data['delivery_date'])),
                'customer_id' => $data['customer_id'],
                'warehouse_id' => $warehouse->id,
                'delivery_date' => $data['delivery_date'],
                'destination_address' => trim($data['destination_address']),
                'expedition_name' => filled($data['expedition_name'] ?? null) ? trim($data['expedition_name']) : null,
                'vehicle_plate_number' => filled($data['vehicle_plate_number'] ?? null) ? strtoupper(trim($data['vehicle_plate_number'])) : null,
                'driver_name' => filled($data['driver_name'] ?? null) ? trim($data['driver_name']) : null,
                'notes' => filled($data['notes'] ?? null) ? trim($data['notes']) : null,
                'status' => 'PREPARED',
                'idempotency_key' => (string) str()->uuid(),
                'created_by' => $request->user()->id,
            ]);

            foreach ($data['items'] as $row) {
                $item = $items->get($row['item_id']);
                $qty = (float) $row['qty'];
                $stock = InventoryStock::where('warehouse_id', $warehouse->id)
                    ->where('item_id', $item->id)
                    ->lockForUpdate()
                    ->first();

                $available = (float) ($stock?->qty ?? 0);
                if (! $stock || $available + 0.0001 < $qty) {
                    throw ValidationException::withMessages([
                        'items' => 'Stok '.$item->name.' ('.($item->sku ?? 'tanpa SKU').') tidak mencukupi. Tersedia '.$available.' '.$item->base_unit.'.',
                    ]);
                }

                $newQty = round($available - $qty, 2);
                $stock->update(['qty' => $newQty]);
                $unitCost = (float) $stock->avg_cost;

                $order->items()->create([
                    'item_id' => $item->id,
                    'size' => filled($row['size'] ?? null) ? trim($row['size']) : $item->size,
                    'shipped_qty' => $qty,
                    'unit_name' => $item->base_unit ?? 'PCS',
                ]);

                InventoryLedger::create([
                    'item_id' => $item->id,
                    'warehouse_id' => $warehouse->id,
                    'transaction_type' => 'DISPATCH_OUT',
                    'reference_type' => 'delivery_orders',
                    'reference_id' => $order->id,
                    'reference_number' => $order->do_number,
                    'qty_in' => 0,
                    'qty_out' => $qty,
                    'balance_after' => $newQty,
                    'unit_cost' => $unitCost,
                    'value_delta' => round(-1 * $qty * $unitCost, 2),
                    'created_by' => $request->user()->id,
                    'created_at' => now(),
                ]);
            }
        });

        return back()->with('success', 'Surat Jalan berhasil diterbitkan.');
    }

    public function cancel(Request $request, DeliveryOrder $deliveryOrder): RedirectResponse
    {
        return DB::transaction(function () use ($deliveryOrder, $request) {
            $locked = DeliveryOrder::whereKey($deliveryOrder->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'PREPARED') {
                return back()->withErrors(['status' => 'Hanya surat jalan berstatus Disiapkan yang dapat dibatalkan.']);
            }

            $locked->load('items');
            foreach ($locked->items as $item) {
                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $locked->warehouse_id, 'item_id' => $item->item_id],
                    ['qty' => 0, 'avg_cost' => 0]
                );

                $newQty = round((float) $stock->qty + (float) $item->shipped_qty, 2);
                $stock->update(['qty' => $newQty]);
                $unitCost = (float) $stock->avg_cost;

                InventoryLedger::create([
                    'item_id' => $item->item_id,
                    'warehouse_id' => $locked->warehouse_id,
                    'transaction_type' => 'DISPATCH_CANCEL',
                    'reference_type' => 'delivery_orders',
                    'reference_id' => $locked->id,
                    'reference_number' => $locked->do_number,
                    'qty_in' => $item->shipped_qty,
                    'qty_out' => 0,
                    'balance_after' => $newQty,
                    'unit_cost' => $unitCost,
                    'value_delta' => round((float) $item->shipped_qty * $unitCost, 2),
                    'notes' => 'Pembatalan '.$locked->do_number,
                    'created_by' => $request->user()->id,
                    'created_at' => now(),
                ]);
            }

            $locked->update(['status' => 'CANCELLED']);

            return back()->with('success', 'Surat jalan dibatalkan dan stok dikembalikan.');
        });
    }

    public function updateStatus(Request $request, DeliveryOrder $deliveryOrder): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:IN_TRANSIT,DELIVERED,RETURNED'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        if ($data['status'] === 'RETURNED' && trim((string) ($data['reason'] ?? '')) === '') {
            return back()->withErrors([
                'reason' => 'Alasan retur wajib diisi.',
            ]);
        }

        return DB::transaction(function () use ($data, $deliveryOrder, $request) {
            $locked = DeliveryOrder::whereKey($deliveryOrder->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $allowed = [
                'PREPARED' => ['IN_TRANSIT'],
                'IN_TRANSIT' => ['DELIVERED', 'RETURNED'],
                'DELIVERED' => ['RETURNED'],
            ];

            if (! in_array($data['status'], $allowed[$locked->status] ?? [], true)) {
                return back()->withErrors(['status' => 'Transisi status pengiriman tidak valid.']);
            }

            if ($data['status'] === 'RETURNED') {
                $reason = preg_replace('/\s+/', ' ', trim((string) $data['reason']));
                $locked->load('items');

                foreach ($locked->items as $item) {
                    $stock = InventoryStock::firstOrCreate(
                        ['warehouse_id' => $locked->warehouse_id, 'item_id' => $item->item_id],
                        ['qty' => 0, 'avg_cost' => 0]
                    );

                    $newQty = round((float) $stock->qty + (float) $item->shipped_qty, 2);
                    $stock->update(['qty' => $newQty]);
                    $unitCost = (float) $stock->avg_cost;

                    InventoryLedger::create([
                        'item_id' => $item->item_id,
                        'warehouse_id' => $locked->warehouse_id,
                        'transaction_type' => 'DISPATCH_RETURN',
                        'reference_type' => 'delivery_orders',
                        'reference_id' => $locked->id,
                        'reference_number' => $locked->do_number,
                        'qty_in' => $item->shipped_qty,
                        'qty_out' => 0,
                        'balance_after' => $newQty,
                        'unit_cost' => $unitCost,
                        'value_delta' => round((float) $item->shipped_qty * $unitCost, 2),
                        'notes' => 'Retur '.$locked->do_number.': '.$reason,
                        'created_by' => $request->user()->id,
                        'created_at' => now(),
                    ]);
                }

                $locked->update([
                    'status' => 'RETURNED',
                    'notes' => trim(($locked->notes ? $locked->notes."\n" : '').'[RETUR] '.$reason),
                ]);

                return back()->with('success', 'Retur pelanggan dicatat dan stok dikembalikan.');
            }

            $locked->update(['status' => $data['status']]);

            return back()->with('success', 'Status pengiriman diperbarui.');
        });
    }
}
