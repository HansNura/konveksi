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
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DeliveryController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Delivery/Index', [
            'deliveries' => DeliveryOrder::with(['customer', 'warehouse', 'items.item'])
                ->latest()
                ->get()
                ->map(fn (DeliveryOrder $order) => [
                    'id' => $order->id,
                    'number' => $order->do_number,
                    'customer' => $order->customer?->name,
                    'warehouse' => $order->warehouse?->name,
                    'date' => $order->delivery_date,
                    'status' => $order->status,
                    'pdf_url' => URL::temporarySignedRoute('delivery.pdf', now()->addMinutes(60), ['deliveryOrder' => $order->id]),
                    'items' => $order->items->map(fn ($item) => [
                        'name' => $item->item?->name,
                        'sku' => $item->item?->sku,
                        'size' => $item->size,
                        'qty' => (float) $item->shipped_qty,
                    ]),
                ]),
            'customers' => Customer::where('is_active', true)->orderBy('name')->get(),
            'warehouses' => Warehouse::where('warehouse_type', 'BARANG_JADI')->get(),
            'items' => InventoryItem::whereHas('category', fn ($q) => $q->where('code', 'JDI'))->orderBy('sku')->get(),
            'canCreate' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
            'canManage' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
        ]);
    }

    public function store(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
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
        if ($warehouse?->warehouse_type !== 'BARANG_JADI') {
            return back()->withErrors(['warehouse_id' => 'Surat Jalan hanya boleh dari Gudang Barang Jadi.']);
        }

        $finishedGoods = InventoryItem::whereIn('id', collect($data['items'])->pluck('item_id'))
            ->whereHas('category', fn ($q) => $q->where('code', 'JDI'))
            ->count();

        if ($finishedGoods !== count($data['items'])) {
            return back()->withErrors(['items' => 'Surat Jalan hanya untuk barang jadi (kategori JDI).']);
        }

        DB::transaction(function () use ($data, $request, $numbers) {
            $order = DeliveryOrder::create([
                'do_number' => $numbers->next('SJ', Carbon::parse($data['delivery_date'])),
                'customer_id' => $data['customer_id'],
                'warehouse_id' => $data['warehouse_id'],
                'delivery_date' => $data['delivery_date'],
                'destination_address' => $data['destination_address'],
                'expedition_name' => $data['expedition_name'] ?? null,
                'vehicle_plate_number' => $data['vehicle_plate_number'] ?? null,
                'driver_name' => $data['driver_name'] ?? null,
                'notes' => $data['notes'] ?? null,
                'status' => 'PREPARED',
                'idempotency_key' => (string) str()->uuid(),
                'created_by' => $request->user()->id,
            ]);

            foreach ($data['items'] as $row) {
                $stock = InventoryStock::where('warehouse_id', $data['warehouse_id'])
                    ->where('item_id', $row['item_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ((float) $stock->qty < (float) $row['qty']) {
                    throw ValidationException::withMessages([
                        'items' => 'Stok barang jadi tidak mencukupi.',
                    ]);
                }

                $stock->decrement('qty', $row['qty']);
                $order->items()->create([
                    'item_id' => $row['item_id'],
                    'size' => $row['size'] ?? null,
                    'shipped_qty' => $row['qty'],
                    'unit_name' => 'PCS',
                ]);

                InventoryLedger::create([
                    'item_id' => $row['item_id'],
                    'warehouse_id' => $data['warehouse_id'],
                    'transaction_type' => 'DISPATCH_OUT',
                    'reference_type' => 'delivery_orders',
                    'reference_id' => $order->id,
                    'reference_number' => $order->do_number,
                    'qty_in' => 0,
                    'qty_out' => $row['qty'],
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => (float) $stock->avg_cost,
                    'created_by' => $request->user()->id,
                ]);
            }
        });

        return back()->with('success', 'Surat Jalan berhasil diterbitkan.');
    }

    public function cancel(DeliveryOrder $deliveryOrder): RedirectResponse
    {
        if ($deliveryOrder->status !== 'PREPARED') {
            return back()->withErrors(['status' => 'Hanya surat jalan PREPARED yang dapat dibatalkan.']);
        }

        DB::transaction(function () use ($deliveryOrder) {
            $deliveryOrder->load('items');
            foreach ($deliveryOrder->items as $item) {
                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $deliveryOrder->warehouse_id, 'item_id' => $item->item_id],
                    ['qty' => 0, 'avg_cost' => 0]
                );
                $stock->increment('qty', $item->shipped_qty);
                InventoryLedger::create([
                    'item_id' => $item->item_id,
                    'warehouse_id' => $deliveryOrder->warehouse_id,
                    'transaction_type' => 'DISPATCH_CANCEL',
                    'reference_type' => 'delivery_orders',
                    'reference_id' => $deliveryOrder->id,
                    'reference_number' => $deliveryOrder->do_number,
                    'qty_in' => $item->shipped_qty,
                    'qty_out' => 0,
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => (float) $stock->avg_cost,
                    'created_by' => request()->user()->id,
                ]);
            }

            $deliveryOrder->update(['status' => 'CANCELLED']);
        });

        return back()->with('success', 'Surat jalan dibatalkan dan stok dikembalikan.');
    }

    public function updateStatus(Request $request, DeliveryOrder $deliveryOrder): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:IN_TRANSIT,DELIVERED,RETURNED'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        if ($data['status'] === 'RETURNED' && empty($data['reason'])) {
            return back()->withErrors([
                'reason' => 'Alasan retur wajib diisi.',
            ]);
        }

        $allowed = [
            'PREPARED' => ['IN_TRANSIT'],
            'IN_TRANSIT' => ['DELIVERED', 'RETURNED'],
            'DELIVERED' => ['RETURNED'],
        ];

        if (! in_array($data['status'], $allowed[$deliveryOrder->status] ?? [], true)) {
            return back()->withErrors(['status' => 'Transisi status pengiriman tidak valid.']);
        }

        if ($deliveryOrder->status === 'RETURNED') {
            return back()->withErrors(['status' => 'Surat jalan yang sudah diretur tidak dapat diubah lagi.']);
        }

        if ($data['status'] === 'RETURNED' && ! in_array($deliveryOrder->status, ['IN_TRANSIT', 'DELIVERED'], true)) {
            return back()->withErrors(['status' => 'Retur hanya dapat dilakukan setelah barang dikirim.']);
        }

        if ($data['status'] === 'RETURNED') {
            DB::transaction(function () use ($deliveryOrder) {
                $deliveryOrder->load('items');
                foreach ($deliveryOrder->items as $item) {
                    $stock = InventoryStock::firstOrCreate(
                        ['warehouse_id' => $deliveryOrder->warehouse_id, 'item_id' => $item->item_id],
                        ['qty' => 0, 'avg_cost' => 0]
                    );
                    $stock->increment('qty', $item->shipped_qty);
                    InventoryLedger::create([
                        'item_id' => $item->item_id,
                        'warehouse_id' => $deliveryOrder->warehouse_id,
                        'transaction_type' => 'DISPATCH_RETURN',
                        'reference_type' => 'delivery_orders',
                        'reference_id' => $deliveryOrder->id,
                        'reference_number' => $deliveryOrder->do_number,
                        'qty_in' => $item->shipped_qty,
                        'qty_out' => 0,
                        'balance_after' => (float) $stock->fresh()->qty,
                        'unit_cost' => (float) $stock->avg_cost,
                        'created_by' => request()->user()->id,
                    ]);
                }
            });
        }

        $deliveryOrder->update([
            'status' => $data['status'],
            ...($data['status'] === 'RETURNED'
                ? ['notes' => $data['reason']]
                : []),
        ]);

        return back()->with('success', 'Status pengiriman diperbarui.');
    }
}
