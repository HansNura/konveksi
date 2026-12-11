<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\ItemUnit;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Inventory/Index', [
            'warehouses' => Warehouse::orderBy('code')->get(),
            'categories' => ItemCategory::orderBy('code')->get(),
            'items' => InventoryItem::with(['category', 'stocks.warehouse'])
                ->orderBy('sku')
                ->get()
                ->map(fn (InventoryItem $item) => [
                    'id' => $item->id,
                    'sku' => $item->sku,
                    'name' => $item->name,
                    'category' => $item->category?->name,
                    'base_unit' => $item->base_unit,
                    'reorder_point' => (float) $item->reorder_point,
                    'stocks' => $item->stocks->map(fn ($stock) => [
                        'warehouse_id' => $stock->warehouse_id,
                        'warehouse' => $stock->warehouse?->name,
                        'qty' => (float) $stock->qty,
                    ]),
                ]),
            'transfers' => WarehouseTransfer::with(['fromWarehouse', 'toWarehouse'])
                ->latest()
                ->take(10)
                ->get(),
            'canManage' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
            'canVoid' => request()->user()?->hasAnyRole(['ADMIN', 'DIREKSI']) ?? false,
            'ledger' => InventoryLedger::with(['item', 'warehouse'])->latest('id')->take(15)->get()->map(fn (InventoryLedger $row) => [
                'id' => $row->id,
                'item' => $row->item?->name,
                'warehouse' => $row->warehouse?->name,
                'type' => $row->transaction_type,
                'reference' => $row->reference_number,
                'qty_in' => (float) $row->qty_in,
                'qty_out' => (float) $row->qty_out,
                'created_at' => $row->created_at,
            ]),
        ]);
    }

    public function storeItem(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sku' => ['required', 'string', 'max:50', 'unique:inventory_items,sku'],
            'name' => ['required', 'string', 'max:150'],
            'category_id' => ['required', 'exists:item_categories,id'],
            'base_unit' => ['required', 'in:METER,PCS,BUAH,KG,PACK'],
            'purchase_unit' => ['nullable', 'string', 'max:30'],
            'conversion_ratio' => ['nullable', 'numeric', 'min:0.0001'],
            'last_purchase_price' => ['required', 'numeric', 'min:0'],
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'initial_qty' => ['nullable', 'numeric', 'min:0'],
            'warehouse_id' => ['nullable', 'exists:warehouses,id'],
        ]);

        $item = InventoryItem::create([
            'sku' => $data['sku'],
            'name' => $data['name'],
            'category_id' => $data['category_id'],
            'base_unit' => $data['base_unit'],
            'last_purchase_price' => $data['last_purchase_price'],
            'avg_cost' => $data['last_purchase_price'],
            'reorder_point' => $data['reorder_point'] ?? 0,
            'valuation_method' => 'MOVING_AVERAGE',
            'is_active' => true,
        ]);

        if (! empty($data['purchase_unit'])) {
            ItemUnit::create([
                'item_id' => $item->id,
                'unit_name' => $data['purchase_unit'],
                'conversion_ratio' => $data['conversion_ratio'] ?? 1,
                'is_purchase_unit' => true,
            ]);
        }

        foreach (Warehouse::all() as $warehouse) {
            $qty = (int) ($data['warehouse_id'] ?? 0) === $warehouse->id ? ($data['initial_qty'] ?? 0) : 0;
            InventoryStock::create([
                'warehouse_id' => $warehouse->id,
                'item_id' => $item->id,
                'qty' => $qty,
                'avg_cost' => $data['last_purchase_price'],
            ]);
        }

        return back()->with('success', 'Barang berhasil ditambahkan.');
    }

    public function transfer(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'from_warehouse_id' => ['required', 'exists:warehouses,id'],
            'to_warehouse_id' => ['required', 'exists:warehouses,id', 'different:from_warehouse_id'],
            'transfer_date' => ['required', 'date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:inventory_items,id'],
            'items.*.qty' => ['required', 'numeric', 'min:0.01'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($data, $request, $numbers) {
            $transfer = WarehouseTransfer::create([
                'transfer_number' => $numbers->next('TRF', Carbon::parse($data['transfer_date'])),
                'from_warehouse_id' => $data['from_warehouse_id'],
                'to_warehouse_id' => $data['to_warehouse_id'],
                'transfer_date' => $data['transfer_date'],
                'status' => 'COMPLETED',
                'notes' => $data['notes'] ?? null,
                'idempotency_key' => (string) str()->uuid(),
                'created_by' => $request->user()->id,
            ]);

            foreach ($data['items'] as $row) {
                $from = InventoryStock::where('warehouse_id', $data['from_warehouse_id'])
                    ->where('item_id', $row['item_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ((float) $from->qty < (float) $row['qty']) {
                    throw ValidationException::withMessages([
                        'items' => 'Stok gudang asal tidak mencukupi untuk item yang dipilih.',
                    ]);
                }

                $to = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $data['to_warehouse_id'], 'item_id' => $row['item_id']],
                    ['qty' => 0, 'avg_cost' => $from->avg_cost]
                );

                $from->decrement('qty', $row['qty']);
                $to->increment('qty', $row['qty']);

                $transfer->items()->create(['item_id' => $row['item_id'], 'qty' => $row['qty']]);

                InventoryLedger::create([
                    'item_id' => $row['item_id'],
                    'warehouse_id' => $data['from_warehouse_id'],
                    'transaction_type' => 'TRANSFER_OUT',
                    'reference_type' => 'warehouse_transfers',
                    'reference_id' => $transfer->id,
                    'reference_number' => $transfer->transfer_number,
                    'qty_in' => 0,
                    'qty_out' => $row['qty'],
                    'balance_after' => (float) $from->fresh()->qty,
                    'unit_cost' => (float) $from->avg_cost,
                    'created_by' => $request->user()->id,
                ]);

                InventoryLedger::create([
                    'item_id' => $row['item_id'],
                    'warehouse_id' => $data['to_warehouse_id'],
                    'transaction_type' => 'TRANSFER_IN',
                    'reference_type' => 'warehouse_transfers',
                    'reference_id' => $transfer->id,
                    'reference_number' => $transfer->transfer_number,
                    'qty_in' => $row['qty'],
                    'qty_out' => 0,
                    'balance_after' => (float) $to->fresh()->qty,
                    'unit_cost' => (float) $to->avg_cost,
                    'created_by' => $request->user()->id,
                ]);
            }
        });

        return back()->with('success', 'Transfer stok berhasil disimpan.');
    }
}
