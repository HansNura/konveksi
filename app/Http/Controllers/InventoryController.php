<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\ItemLot;
use App\Models\ItemUnit;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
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
            'canManage' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
        ]);
    }

    public function movements(): Response
    {
        return Inertia::render('Inventory/Movements', [
            'categories' => ItemCategory::orderBy('code')->get(),
            'canVoid' => request()->user()?->hasAnyRole(['ADMIN', 'DIREKSI']) ?? false,
            'ledger' => InventoryLedger::with(['item.category', 'warehouse'])
                ->latest('id')
                ->take(500)
                ->get()
                ->map(fn (InventoryLedger $row) => [
                    'id' => $row->id,
                    'item' => $row->item?->name,
                    'sku' => $row->item?->sku,
                    'category' => $row->item?->category?->name,
                    'warehouse' => $row->warehouse?->name,
                    'type' => $row->transaction_type,
                    'reference' => $row->reference_number,
                    'qty_in' => (float) $row->qty_in,
                    'qty_out' => (float) $row->qty_out,
                    'balance_after' => (float) $row->balance_after,
                    'notes' => $row->notes,
                    'created_at' => $row->created_at,
                ]),
        ]);
    }

    public function transfers(): Response
    {
        return Inertia::render('Inventory/Transfers', [
            'warehouses' => Warehouse::orderBy('code')->get(),
            'items' => InventoryItem::orderBy('sku')->get(['id', 'sku', 'name', 'base_unit']),
            'transfers' => WarehouseTransfer::with(['fromWarehouse', 'toWarehouse'])
                ->latest()
                ->take(10)
                ->get()
                ->map(fn (WarehouseTransfer $transfer) => [
                    'id' => $transfer->id,
                    'transfer_number' => $transfer->transfer_number,
                    'from_warehouse' => $transfer->fromWarehouse?->name,
                    'to_warehouse' => $transfer->toWarehouse?->name,
                    'transfer_date' => $transfer->transfer_date,
                ]),
            'lots' => ItemLot::where('remaining_qty', '>', 0)
                ->orderByDesc('received_at')
                ->take(200)
                ->get(),
            'stocks' => InventoryStock::query()
                ->get(['item_id', 'warehouse_id', 'qty'])
                ->map(fn (InventoryStock $stock) => [
                    'item_id' => $stock->item_id,
                    'warehouse_id' => $stock->warehouse_id,
                    'qty' => (float) $stock->qty,
                ]),
            'canManage' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
        ]);
    }

    public function masterIndex(): Response
    {
        return Inertia::render('Inventory/Master', [
            'categories' => ItemCategory::orderBy('code')->get(),
            'warehouses' => Warehouse::orderBy('code')->get(),
            'items' => InventoryItem::with(['category', 'units'])->orderBy('sku')->get(),
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:item_categories,code'],
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
        ]);

        ItemCategory::create($data);

        return back()->with('success', 'Kategori ditambahkan.');
    }

    public function updateCategory(Request $request, ItemCategory $category): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('item_categories', 'code')->ignore($category->id)],
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
        ]);

        $category->update($data);

        return back()->with('success', 'Kategori diperbarui.');
    }

    public function destroyCategory(ItemCategory $category): RedirectResponse
    {
        if ($category->items()->exists()) {
            return back()->withErrors(['category' => 'Kategori masih dipakai barang.']);
        }

        $category->delete();

        return back()->with('success', 'Kategori dihapus.');
    }

    public function storeWarehouse(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:warehouses,code'],
            'name' => ['required', 'string', 'max:100'],
            'warehouse_type' => ['required', 'in:KAIN,AKSESORIS,BARANG_JADI'],
            'is_active' => ['boolean'],
        ]);

        Warehouse::create($data);

        return back()->with('success', 'Gudang ditambahkan.');
    }

    public function updateWarehouse(Request $request, Warehouse $warehouse): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('warehouses', 'code')->ignore($warehouse->id)],
            'name' => ['required', 'string', 'max:100'],
            'warehouse_type' => ['required', 'in:KAIN,AKSESORIS,BARANG_JADI'],
            'is_active' => ['boolean'],
        ]);

        $warehouse->update($data);

        return back()->with('success', 'Gudang diperbarui.');
    }

    public function destroyWarehouse(Warehouse $warehouse): RedirectResponse
    {
        if ($warehouse->stocks()->where('qty', '!=', 0)->exists()) {
            return back()->withErrors(['warehouse' => 'Gudang masih memiliki stok.']);
        }

        $warehouse->delete();

        return back()->with('success', 'Gudang dihapus.');
    }

    public function storeUnit(Request $request, InventoryItem $item): RedirectResponse
    {
        $data = $request->validate([
            'unit_name' => ['required', 'string', 'max:30'],
            'conversion_ratio' => ['required', 'numeric', 'min:0.0001'],
            'is_purchase_unit' => ['boolean'],
        ]);

        $item->units()->updateOrCreate(
            ['unit_name' => $data['unit_name']],
            $data
        );

        return back()->with('success', 'Satuan ditambahkan.');
    }

    public function updateUnit(Request $request, InventoryItem $item, ItemUnit $unit): RedirectResponse
    {
        if ($unit->item_id !== $item->id) {
            abort(404);
        }

        $data = $request->validate([
            'unit_name' => ['required', 'string', 'max:30'],
            'conversion_ratio' => ['required', 'numeric', 'min:0.0001'],
            'is_purchase_unit' => ['boolean'],
        ]);

        $unit->update($data);

        return back()->with('success', 'Satuan diperbarui.');
    }

    public function destroyUnit(InventoryItem $item, ItemUnit $unit): RedirectResponse
    {
        if ($unit->item_id !== $item->id) {
            abort(404);
        }

        $unit->delete();

        return back()->with('success', 'Satuan dihapus.');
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
            'sale_price' => ['nullable', 'numeric', 'min:0'],
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'initial_qty' => ['nullable', 'numeric', 'min:0'],
            'warehouse_id' => ['nullable', 'exists:warehouses,id'],
            'parent_item_id' => ['nullable', 'exists:inventory_items,id'],
            'color' => ['nullable', 'string', 'max:50'],
            'size' => ['nullable', 'string', 'max:10'],
            'valuation_method' => ['nullable', 'in:MOVING_AVERAGE'],
        ]);

        $item = InventoryItem::create([
            'sku' => $data['sku'],
            'name' => $data['name'],
            'category_id' => $data['category_id'],
            'base_unit' => $data['base_unit'],
            'parent_item_id' => $data['parent_item_id'] ?? null,
            'color' => $data['color'] ?? null,
            'size' => $data['size'] ?? null,
            'last_purchase_price' => $data['last_purchase_price'],
            'avg_cost' => $data['last_purchase_price'],
            'sale_price' => $data['sale_price'] ?? null,
            'reorder_point' => $data['reorder_point'] ?? 0,
            'valuation_method' => $data['valuation_method'] ?? 'MOVING_AVERAGE',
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
            $qty = (int) ($data['warehouse_id'] ?? 0) === $warehouse->id ? (float) ($data['initial_qty'] ?? 0) : 0;
            InventoryStock::create([
                'warehouse_id' => $warehouse->id,
                'item_id' => $item->id,
                'qty' => $qty,
                'avg_cost' => $data['last_purchase_price'],
            ]);

            if ($qty > 0) {
                InventoryLedger::create([
                    'item_id' => $item->id,
                    'warehouse_id' => $warehouse->id,
                    'transaction_type' => 'INITIAL_BALANCE',
                    'reference_type' => 'inventory_items',
                    'reference_id' => $item->id,
                    'reference_number' => $item->sku,
                    'qty_in' => $qty,
                    'qty_out' => 0,
                    'balance_after' => $qty,
                    'unit_cost' => $data['last_purchase_price'],
                    'value_delta' => $qty * $data['last_purchase_price'],
                    'notes' => 'Saldo awal master barang',
                    'created_by' => $request->user()->id,
                ]);
            }
        }

        return back()->with('success', 'Barang berhasil ditambahkan.');
    }

    public function updateItem(Request $request, InventoryItem $item): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category_id' => ['required', 'exists:item_categories,id'],
            'base_unit' => ['required', 'in:METER,PCS,BUAH,KG,PACK'],
            'last_purchase_price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['nullable', 'numeric', 'min:0'],
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'parent_item_id' => ['nullable', 'exists:inventory_items,id'],
            'color' => ['nullable', 'string', 'max:50'],
            'size' => ['nullable', 'string', 'max:10'],
            'valuation_method' => ['nullable', 'in:MOVING_AVERAGE'],
        ]);

        $item->update($data);

        return back()->with('success', 'Barang diperbarui.');
    }

    public function destroyItem(InventoryItem $item): RedirectResponse
    {
        $hasStock = $item->stocks()->where('qty', '>', 0)->exists();
        $hasLedger = InventoryLedger::where('item_id', $item->id)->exists();

        if ($hasStock || $hasLedger) {
            return back()->withErrors(['item' => 'Barang sudah memiliki stok/ledger; nonaktifkan saja.']);
        }

        $item->delete();

        return back()->with('success', 'Barang dihapus.');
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
            'items.*.lot_id' => ['nullable', 'exists:item_lots,id'],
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

            $itemIds = collect($data['items'])->pluck('item_id')->map(fn ($id) => (int) $id)->unique()->sort()->values();

            $lockedStocks = InventoryStock::whereIn('warehouse_id', [$data['from_warehouse_id'], $data['to_warehouse_id']])
                ->whereIn('item_id', $itemIds)
                ->orderBy('warehouse_id')
                ->orderBy('item_id')
                ->lockForUpdate()
                ->get()
                ->keyBy(fn (InventoryStock $stock) => $stock->warehouse_id.'-'.$stock->item_id);

            foreach ($data['items'] as $row) {
                $from = $lockedStocks->get($data['from_warehouse_id'].'-'.$row['item_id']);
                if (! $from) {
                    throw ValidationException::withMessages(['items' => 'Stok gudang asal tidak ditemukan.']);
                }

                if ((float) $from->qty < (float) $row['qty']) {
                    throw ValidationException::withMessages([
                        'items' => 'Stok gudang asal tidak mencukupi untuk item yang dipilih.',
                    ]);
                }

                $to = $lockedStocks->get($data['to_warehouse_id'].'-'.$row['item_id'])
                    ?? InventoryStock::firstOrCreate(
                        ['warehouse_id' => $data['to_warehouse_id'], 'item_id' => $row['item_id']],
                        ['qty' => 0, 'avg_cost' => $from->avg_cost]
                    );

                $fromLot = null;
                $toLot = null;

                if (! empty($row['lot_id'])) {
                    $fromLot = ItemLot::whereKey($row['lot_id'])
                        ->where('item_id', $row['item_id'])
                        ->where('warehouse_id', $data['from_warehouse_id'])
                        ->lockForUpdate()
                        ->first();

                    if (! $fromLot || (float) $fromLot->remaining_qty < (float) $row['qty']) {
                        throw ValidationException::withMessages([
                            'items' => 'Sisa lot gudang asal tidak mencukupi.',
                        ]);
                    }

                    $fromLot->decrement('remaining_qty', $row['qty']);
                    $toLot = ItemLot::create([
                        'item_id' => $row['item_id'],
                        'warehouse_id' => $data['to_warehouse_id'],
                        'goods_receipt_item_id' => $fromLot->goods_receipt_item_id,
                        'lot_number' => $fromLot->lot_number,
                        'color_lot' => $fromLot->color_lot,
                        'roll_serial' => $fromLot->roll_serial,
                        'actual_length' => $fromLot->actual_length,
                        'remaining_qty' => $row['qty'],
                    ]);
                }

                $from->decrement('qty', $row['qty']);
                $to->increment('qty', $row['qty']);

                $transfer->items()->create([
                    'item_id' => $row['item_id'],
                    'lot_id' => $fromLot?->id,
                    'qty' => $row['qty'],
                ]);

                InventoryLedger::create([
                    'item_id' => $row['item_id'],
                    'warehouse_id' => $data['from_warehouse_id'],
                    'lot_id' => $fromLot?->id,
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
                    'lot_id' => $toLot?->id,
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
