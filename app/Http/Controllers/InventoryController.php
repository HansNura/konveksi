<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\ItemLot;
use App\Models\ItemMaterial;
use App\Models\ItemUnit;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use App\Services\AuditLogger;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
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
            'items' => InventoryItem::with(['category', 'stocks.warehouse'])
                ->orderBy('sku')
                ->get()
                ->map(fn (InventoryItem $item) => [
                    'id' => $item->id,
                    'sku' => $item->sku ?? '',
                    'name' => $item->name,
                    'category' => $item->category?->name,
                    'base_unit' => $item->base_unit,
                    'reorder_point' => (float) $item->reorder_point,
                    'avg_cost' => (float) $item->avg_cost,
                    'last_purchase_price' => (float) $item->last_purchase_price,
                    'is_active' => (bool) $item->is_active,
                    'stocks' => $item->stocks->map(fn ($stock) => [
                        'warehouse_id' => $stock->warehouse_id,
                        'warehouse' => $stock->warehouse?->name,
                        'qty' => (float) $stock->qty,
                        'avg_cost' => (float) ($stock->avg_cost ?: $item->avg_cost),
                    ]),
                ]),
        ]);
    }

    public function warehouseStock(Warehouse $warehouse): Response
    {
        $items = InventoryItem::with(['category', 'stocks.warehouse'])
            ->whereHas('stocks', fn ($query) => $query
                ->where('warehouse_id', $warehouse->id)
                ->where('qty', '>', 0))
            ->orderBy('sku')
            ->get()
            ->map(fn (InventoryItem $item) => [
                'id' => $item->id,
                'sku' => $item->sku ?? '',
                'name' => $item->name,
                'category' => $item->category?->name,
                'group_type' => $item->category?->group_type,
                'color' => $item->color,
                'size' => $item->size,
                'base_unit' => $item->base_unit,
                'reorder_point' => (float) $item->reorder_point,
                'avg_cost' => (float) $item->avg_cost,
                'last_purchase_price' => (float) $item->last_purchase_price,
                'sale_price' => $item->sale_price !== null ? (float) $item->sale_price : null,
                'is_active' => (bool) $item->is_active,
                'stocks' => $item->stocks->map(fn ($stock) => [
                    'warehouse_id' => $stock->warehouse_id,
                    'warehouse' => $stock->warehouse?->name,
                    'qty' => (float) $stock->qty,
                    'avg_cost' => (float) ($stock->avg_cost ?: $item->avg_cost),
                ]),
            ]);

        return Inertia::render('Inventory/WarehouseShow', [
            'warehouse' => [
                'id' => $warehouse->id,
                'public_token' => $warehouse->public_token,
                'code' => $warehouse->code,
                'name' => $warehouse->name,
                'warehouse_type' => $warehouse->warehouse_type,
            ],
            'items' => $items,
            'canCorrect' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'DIREKSI']) ?? false,
        ]);
    }

    public function correctWarehouseStock(
        Request $request,
        Warehouse $warehouse,
        DocumentNumberService $numbers,
        AuditLogger $audit
    ): RedirectResponse {
        $data = $request->validate([
            'item_id' => ['required', 'exists:inventory_items,id'],
            'new_qty' => ['required', 'numeric', 'min:0'],
            'reason' => ['required', 'in:KOREKSI,SUSUT,CACAT,RUSAK,HILANG'],
            'notes' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
        ]);

        $user = $request->user();
        if (! Hash::check((string) $data['password'], (string) $user->password)) {
            throw ValidationException::withMessages([
                'password' => 'Password tidak sesuai.',
            ]);
        }

        $reasonLabels = [
            'KOREKSI' => 'Koreksi hitung',
            'SUSUT' => 'Susut',
            'CACAT' => 'Cacat',
            'RUSAK' => 'Rusak',
            'HILANG' => 'Hilang',
        ];

        $result = DB::transaction(function () use ($data, $warehouse, $user, $numbers, $audit, $reasonLabels) {
            $item = InventoryItem::findOrFail($data['item_id']);
            $stock = InventoryStock::where('warehouse_id', $warehouse->id)
                ->where('item_id', $item->id)
                ->lockForUpdate()
                ->first();
            if (! $stock) {
                throw ValidationException::withMessages([
                    'item_id' => 'Barang tidak memiliki saldo di gudang ini.',
                ]);
            }

            $before = (float) $stock->qty;
            $after = round((float) $data['new_qty'], 2);
            $delta = round($after - $before, 2);
            if (abs($delta) < 0.0001) {
                throw ValidationException::withMessages([
                    'new_qty' => 'Qty baru sama dengan stok saat ini.',
                ]);
            }

            $unitCost = (float) ($stock->avg_cost ?: $item->avg_cost ?: 0);
            $valueDelta = round($delta * $unitCost, 2);
            $reference = $numbers->next('KOR', now());

            $stock->update(['qty' => $after]);
            $ledger = InventoryLedger::create([
                'item_id' => $item->id,
                'warehouse_id' => $warehouse->id,
                'transaction_type' => 'MANUAL_CORRECTION',
                'reference_type' => 'manual_corrections',
                'reference_id' => 0,
                'reference_number' => $reference,
                'qty_in' => max(0, $delta),
                'qty_out' => max(0, -$delta),
                'balance_after' => $after,
                'unit_cost' => $unitCost,
                'value_delta' => $valueDelta,
                'notes' => 'Koreksi manual ('.$reasonLabels[$data['reason']].'): '.$data['notes'],
                'created_by' => $user->id,
                'created_at' => now(),
            ]);

            $audit->log('UPDATE', 'INVENTORY', (string) $item->id, [
                'action' => 'manual_correction',
                'warehouse_id' => $warehouse->id,
                'warehouse' => $warehouse->name,
                'item_sku' => $item->sku,
                'qty_before' => $before,
                'qty_after' => $after,
                'qty_delta' => $delta,
                'reason' => $data['reason'],
                'notes' => $data['notes'],
                'value_delta' => $valueDelta,
                'reference' => $reference,
                'ledger_id' => $ledger->id,
            ], ['qty' => $before]);

            return [
                'sku' => $item->sku,
                'before' => $before,
                'after' => $after,
                'reference' => $reference,
            ];
        });

        return back()->with(
            'success',
            "Stok {$result['sku']} dikoreksi: {$result['before']} → {$result['after']} ({$result['reference']})."
        );
    }

    public function movements(Request $request): Response
    {
        [$month, $start, $end] = $this->monthRange($request);
        $canVoid = $request->user()?->hasAnyRole(['ADMIN', 'DIREKSI']) ?? false;

        return Inertia::render('Inventory/Movements', [
            'month' => $month,
            'categories' => ItemCategory::orderBy('code')->get(),
            'canVoid' => $canVoid,
            'ledger' => InventoryLedger::with(['item.category', 'warehouse', 'creator', 'lot', 'voidTransaction'])
                ->whereBetween('created_at', [$start, $end])
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->get()
                ->map(function (InventoryLedger $row) use ($canVoid) {
                    return [
                        'id' => $row->id,
                        'item' => $row->item?->name,
                        'sku' => $row->item?->sku ?? '',
                        'base_unit' => $row->item?->base_unit,
                        'category' => $row->item?->category?->name,
                        'color' => $row->item?->color,
                        'size' => $row->item?->size,
                        'warehouse' => $row->warehouse?->name,
                        'type' => $row->transaction_type,
                        'reference' => $row->reference_number,
                        'reference_type' => $row->reference_type,
                        'reference_id' => $row->reference_id,
                        'qty_in' => (float) $row->qty_in,
                        'qty_out' => (float) $row->qty_out,
                        'balance_after' => (float) $row->balance_after,
                        'unit_cost' => (float) $row->unit_cost,
                        'value_delta' => (float) $row->value_delta,
                        'created_by' => $row->creator?->name,
                        'lot_number' => $row->lot?->lot_number,
                        'lot_color' => $row->lot?->color_lot,
                        'voided' => $row->voidTransaction !== null,
                        'void_reason' => $row->voidTransaction?->reason,
                        'can_void' => $canVoid
                            && $row->transaction_type !== 'VOID_REVERSAL'
                            && $row->voidTransaction === null
                            && $row->created_at !== null
                            && $row->created_at->gte(now()->subHours(24)),
                        'notes' => $row->notes,
                        'created_at' => $row->created_at?->format('Y-m-d H:i'),
                    ];
                }),
        ]);
    }

    public function transfers(Request $request): Response
    {
        [$month, $start, $end] = $this->monthRange($request);

        return Inertia::render('Inventory/Transfers', [
            'month' => $month,
            'warehouses' => Warehouse::orderBy('code')->get(),
            'items' => InventoryItem::whereNotNull('parent_item_id')
                ->orderBy('sku')
                ->get(['id', 'sku', 'name', 'base_unit', 'color', 'size']),
            'transfers' => WarehouseTransfer::with(['fromWarehouse', 'toWarehouse', 'items.item'])
                ->whereBetween('transfer_date', [$start->toDateString(), $end->toDateString()])
                ->orderByDesc('transfer_date')
                ->orderByDesc('id')
                ->get()
                ->map(fn (WarehouseTransfer $transfer) => [
                    'id' => $transfer->id,
                    'transfer_number' => $transfer->transfer_number,
                    'from_warehouse' => $transfer->fromWarehouse?->name,
                    'to_warehouse' => $transfer->toWarehouse?->name,
                    'transfer_date' => $transfer->transfer_date,
                    'status' => $transfer->status,
                    'notes' => $transfer->notes,
                    'items_count' => $transfer->items->count(),
                    'total_qty' => (float) $transfer->items->sum('qty'),
                    'items' => $transfer->items->map(fn ($line) => [
                        'id' => $line->id,
                        'item_id' => $line->item_id,
                        'sku' => $line->item?->sku,
                        'name' => $line->item?->name,
                        'color' => $line->item?->color,
                        'size' => $line->item?->size,
                        'base_unit' => $line->item?->base_unit,
                        'qty' => (float) $line->qty,
                    ]),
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
            'canManage' => $request->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
        ]);
    }

    private function monthRange(Request $request): array
    {
        $month = $request->string('month')->toString();
        if (! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
            $month = now()->format('Y-m');
        }
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();

        return [$month, $start, $start->copy()->endOfMonth()];
    }

    public function catalog(): Response
    {
        $groups = collect($this->catalogGroups())
            ->map(function (array $group) {
                $categoryIds = ItemCategory::where('group_type', $group['type'])->pluck('id');
                $rootQuery = InventoryItem::whereIn('category_id', $categoryIds)
                    ->whereNull('parent_item_id');

                return [
                    ...$group,
                    'subcategory_count' => $categoryIds->count(),
                    'item_count' => (clone $rootQuery)->count(),
                    'active_item_count' => (clone $rootQuery)->where('is_active', true)->count(),
                    'variant_count' => InventoryItem::whereIn('category_id', $categoryIds)
                        ->whereNotNull('parent_item_id')
                        ->count(),
                    'categories' => ItemCategory::where('group_type', $group['type'])
                        ->orderBy('code')
                        ->get(['id', 'code', 'name', 'group_type']),
                ];
            })
            ->values();

        return Inertia::render('Inventory/Catalog', [
            'groups' => $groups,
            'canManage' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
        ]);
    }

    public function categoryItems(string $group): Response
    {
        $group = $this->resolveCatalogGroup($group);
        $categories = ItemCategory::where('group_type', $group['type'])
            ->orderBy('code')
            ->get();
        $categoryIds = $categories->pluck('id');

        $items = InventoryItem::with(['category', 'units', 'variants.materials.material'])
            ->withCount('variants')
            ->whereIn('category_id', $categoryIds)
            ->whereNull('parent_item_id')
            ->orderBy('name')
            ->get()
            ->map(function (InventoryItem $item) {
                $isFinished = $item->category?->group_type === 'BARANG_JADI';

                $priceValues = $isFinished
                    ? $item->variants
                        ->pluck('sale_price')
                        ->filter(fn ($price) => $price !== null)
                        ->map(fn ($price) => (float) $price)
                    : $item->variants
                        ->pluck('last_purchase_price')
                        ->map(fn ($price) => (float) $price);

                if (! $isFinished && $priceValues->isEmpty()) {
                    $priceValues = collect([(float) $item->last_purchase_price]);
                }

                $hppValues = $isFinished
                    ? $item->variants
                        ->map(function (InventoryItem $variant) {
                            if ($variant->materials->isEmpty()) {
                                return null;
                            }

                            return (float) $variant->materials->sum(fn (ItemMaterial $material) => (float) $material->qty_per_pcs
                                * (1 + (float) $material->waste_percent / 100)
                                * (float) ($material->material?->avg_cost
                                    ?: $material->material?->last_purchase_price
                                    ?: 0));
                        })
                        ->filter(fn ($cost) => $cost !== null)
                        ->values()
                    : collect();

                $priceMin = $priceValues->min();
                $priceMax = $priceValues->max();
                $hppMin = $hppValues->min();
                $hppMax = $hppValues->max();

                return [
                    'id' => $item->id,
                    'public_token' => $item->public_token,
                    'sku' => $item->sku ?? '',
                    'name' => $item->name,
                    'category_id' => $item->category_id,
                    'category' => $item->category ? ['name' => $item->category->name] : null,
                    'base_unit' => $item->base_unit,
                    'last_purchase_price' => (float) $item->last_purchase_price,
                    'sale_price' => $item->sale_price !== null ? (float) $item->sale_price : null,
                    'reorder_point' => (float) $item->reorder_point,
                    'parent_item_id' => $item->parent_item_id,
                    'color' => $item->color,
                    'size' => $item->size,
                    'valuation_method' => $item->valuation_method,
                    'is_active' => (bool) $item->is_active,
                    'variants_count' => (int) $item->variants_count,
                    'price_min' => $priceMin !== null ? (float) $priceMin : null,
                    'price_max' => $priceMax !== null ? (float) $priceMax : null,
                    'hpp_min' => $hppMin !== null ? (float) $hppMin : null,
                    'hpp_max' => $hppMax !== null ? (float) $hppMax : null,
                    'units' => $item->units->map(fn (ItemUnit $unit) => [
                        'id' => $unit->id,
                        'unit_name' => $unit->unit_name,
                        'conversion_ratio' => (float) $unit->conversion_ratio,
                        'is_purchase_unit' => (bool) $unit->is_purchase_unit,
                    ]),
                ];
            });

        return Inertia::render('Inventory/Master', [
            'section' => 'items',
            'group' => $group,
            'categories' => $categories,
            'warehouses' => Warehouse::orderBy('code')->get(),
            'items' => $items,
        ]);
    }

    public function itemShow(string $group, InventoryItem $item): Response
    {
        $group = $this->resolveCatalogGroup($group);
        $item->load(['category', 'units', 'variants']);

        if (
            ! $item->category
            || $item->category->group_type !== $group['type']
            || $item->parent_item_id !== null
        ) {
            abort(404);
        }

        $targetIds = collect([$item->id])->merge($item->variants->pluck('id'));
        $materials = ItemMaterial::with(['material.category'])
            ->whereIn('item_id', $targetIds)
            ->orderBy('id')
            ->get()
            ->map(function (ItemMaterial $material) {
                $raw = $material->material;

                return [
                    'id' => $material->id,
                    'item_id' => $material->item_id,
                    'material_item_id' => $material->material_item_id,
                    'material_name' => $raw?->name,
                    'material_sku' => $raw?->sku,
                    'material_unit' => $raw?->base_unit,
                    'material_cost' => (float) ($raw?->avg_cost ?: ($raw?->last_purchase_price ?? 0)),
                    'qty_per_pcs' => (float) $material->qty_per_pcs,
                    'waste_percent' => (float) $material->waste_percent,
                    'notes' => $material->notes,
                ];
            });

        $rawMaterials = InventoryItem::whereHas('category', fn ($query) => $query
            ->where('group_type', 'BAHAN_BAKU'))
            ->with('category')
            ->orderBy('sku')
            ->get()
            ->map(fn (InventoryItem $raw) => [
                'id' => $raw->id,
                'sku' => $raw->sku ?? '',
                'name' => $raw->name,
                'category' => $raw->category?->name,
                'base_unit' => $raw->base_unit,
                'avg_cost' => (float) ($raw->avg_cost ?: $raw->last_purchase_price),
                'last_purchase_price' => (float) $raw->last_purchase_price,
            ]);

        return Inertia::render('Inventory/ItemShow', [
            'group' => $group,
            'item' => [
                'id' => $item->id,
                'public_token' => $item->public_token,
                'sku' => $item->sku ?? '',
                'name' => $item->name,
                'category_id' => $item->category_id,
                'category' => $item->category?->name,
                'category_group' => $item->category?->group_type,
                'base_unit' => $item->base_unit,
                'color' => $item->color,
                'size' => $item->size,
                'last_purchase_price' => (float) $item->last_purchase_price,
                'avg_cost' => (float) $item->avg_cost,
                'sale_price' => $item->sale_price !== null ? (float) $item->sale_price : null,
                'reorder_point' => (float) $item->reorder_point,
                'is_active' => (bool) $item->is_active,
                'units' => $item->units->map(fn (ItemUnit $unit) => [
                    'id' => $unit->id,
                    'unit_name' => $unit->unit_name,
                    'conversion_ratio' => (float) $unit->conversion_ratio,
                    'is_purchase_unit' => (bool) $unit->is_purchase_unit,
                ]),
            ],
            'variants' => $item->variants
                ->sortBy('sku')
                ->values()
                ->map(fn (InventoryItem $variant) => [
                    'id' => $variant->id,
                    'sku' => $variant->sku,
                    'color' => $variant->color,
                    'size' => $variant->size,
                    'last_purchase_price' => (float) $variant->last_purchase_price,
                    'avg_cost' => (float) $variant->avg_cost,
                    'sale_price' => $variant->sale_price !== null ? (float) $variant->sale_price : null,
                    'reorder_point' => (float) $variant->reorder_point,
                    'is_active' => (bool) $variant->is_active,
                ]),
            'materials' => $materials,
            'rawMaterials' => $rawMaterials,
        ]);
    }

    public function storeVariant(Request $request, InventoryItem $item): RedirectResponse
    {
        if ($item->parent_item_id !== null) {
            abort(404);
        }

        $item->loadMissing('category');
        $isFinished = $item->category?->group_type === 'BARANG_JADI';
        $data = $request->validate([
            'sku' => ['required', 'string', 'max:50', 'unique:inventory_items,sku'],
            'color' => ['nullable', 'string', 'max:50'],
            'size' => ['nullable', 'string', 'max:10'],
            'last_purchase_price' => $isFinished
                ? ['nullable', 'numeric', 'min:0']
                : ['required', 'numeric', 'min:0'],
            'sale_price' => $isFinished
                ? ['required', 'numeric', 'min:0']
                : ['nullable', 'numeric', 'min:0'],
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'materials' => ['nullable', 'array'],
            'materials.*.material_item_id' => [
                'required',
                'distinct',
                'exists:inventory_items,id',
            ],
            'materials.*.qty_per_pcs' => ['required', 'numeric', 'min:0.0001'],
            'materials.*.waste_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'materials.*.notes' => ['nullable', 'string', 'max:255'],
        ]);

        if (! empty($data['materials']) && ! $isFinished) {
            return back()->withErrors([
                'materials' => 'Kebutuhan bahan hanya untuk barang jadi/produk.',
            ]);
        }

        $color = $data['color'] ?? null;
        $size = $data['size'] ?? null;
        $sku = $data['sku'];
        $purchasePrice = $isFinished
            ? 0.0
            : (float) $data['last_purchase_price'];
        $salePrice = $isFinished ? (float) $data['sale_price'] : null;

        $estimatedCost = $isFinished
            ? $this->estimateMaterialsCost($data['materials'] ?? [])
            : $purchasePrice;
        if ($isFinished && $estimatedCost > 0 && $salePrice < $estimatedCost) {
            throw ValidationException::withMessages([
                'sale_price' => 'Harga jual tidak boleh kurang dari harga modal (Rp '.number_format($estimatedCost, 0, ',', '.').').',
            ]);
        }

        DB::transaction(function () use ($data, $item, $sku, $color, $size, $purchasePrice, $salePrice, $estimatedCost) {
            $variant = InventoryItem::create([
                'sku' => $sku,
                'name' => $item->name,
                'category_id' => $item->category_id,
                'base_unit' => $item->base_unit,
                'parent_item_id' => $item->id,
                'color' => $color,
                'size' => $size,
                'last_purchase_price' => $purchasePrice,
                'avg_cost' => $estimatedCost,
                'sale_price' => $salePrice,
                'reorder_point' => $data['reorder_point'] ?? 0,
                'valuation_method' => $item->valuation_method ?? 'MOVING_AVERAGE',
                'is_active' => $data['is_active'] ?? true,
            ]);

            foreach (Warehouse::all() as $warehouse) {
                InventoryStock::firstOrCreate(
                    ['warehouse_id' => $warehouse->id, 'item_id' => $variant->id],
                    ['qty' => 0, 'avg_cost' => $estimatedCost]
                );
            }

            if (! empty($data['materials'])) {
                $this->syncItemMaterials($variant, $data['materials']);
            }
        });

        return back()->with('success', 'Varian '.$sku.' ditambahkan.');
    }

    public function updateVariant(Request $request, InventoryItem $item, InventoryItem $variant): RedirectResponse
    {
        if ($variant->parent_item_id !== $item->id) {
            abort(404);
        }

        $item->loadMissing('category');
        $isFinished = $item->category?->group_type === 'BARANG_JADI';
        $data = $request->validate([
            'sku' => [
                'required',
                'string',
                'max:50',
                Rule::unique('inventory_items', 'sku')->ignore($variant->id),
            ],
            'color' => ['nullable', 'string', 'max:50'],
            'size' => ['nullable', 'string', 'max:10'],
            'last_purchase_price' => $isFinished
                ? ['nullable', 'numeric', 'min:0']
                : ['required', 'numeric', 'min:0'],
            'sale_price' => $isFinished
                ? ['required', 'numeric', 'min:0']
                : ['nullable', 'numeric', 'min:0'],
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'materials' => ['nullable', 'array'],
            'materials.*.material_item_id' => [
                'required',
                'distinct',
                'exists:inventory_items,id',
            ],
            'materials.*.qty_per_pcs' => ['required', 'numeric', 'min:0.0001'],
            'materials.*.waste_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'materials.*.notes' => ['nullable', 'string', 'max:255'],
        ]);

        $materialsProvided = array_key_exists('materials', $data);
        if (
            $materialsProvided
            && ! empty($data['materials'])
            && ! $isFinished
        ) {
            return back()->withErrors([
                'materials' => 'Kebutuhan bahan hanya untuk barang jadi/produk.',
            ]);
        }

        $color = $data['color'] ?? null;
        $size = $data['size'] ?? null;
        $sku = $data['sku'];
        $purchasePrice = $isFinished
            ? 0.0
            : (float) $data['last_purchase_price'];
        $salePrice = $isFinished ? (float) $data['sale_price'] : null;

        $estimatedCost = 0.0;
        if ($isFinished) {
            $costRows = $materialsProvided
                ? ($data['materials'] ?? [])
                : $variant->materials()
                    ->get(['material_item_id', 'qty_per_pcs', 'waste_percent'])
                    ->map(fn (ItemMaterial $material) => $material->toArray())
                    ->all();
            $estimatedCost = $this->estimateMaterialsCost($costRows);
            if ($estimatedCost > 0 && $salePrice < $estimatedCost) {
                throw ValidationException::withMessages([
                    'sale_price' => 'Harga jual tidak boleh kurang dari harga modal (Rp '.number_format($estimatedCost, 0, ',', '.').').',
                ]);
            }
        }

        $updateData = [
            'sku' => $sku,
            'color' => $color,
            'size' => $size,
            'last_purchase_price' => $purchasePrice,
            'sale_price' => $salePrice,
            'reorder_point' => $data['reorder_point'] ?? 0,
            'is_active' => $data['is_active'] ?? true,
        ];
        if ($isFinished) {
            $updateData['avg_cost'] = $estimatedCost;
        }

        DB::transaction(function () use ($data, $materialsProvided, $variant, $updateData, $isFinished, $estimatedCost) {
            $variant->update($updateData);

            if ($isFinished) {
                $variant->stocks()->update(['avg_cost' => $estimatedCost]);
            }

            if ($materialsProvided) {
                $this->syncItemMaterials($variant, $data['materials'] ?? []);
            }
        });

        return back()->with('success', 'Varian '.$variant->sku.' diperbarui.');
    }

    private function estimateMaterialsCost(array $rows): float
    {
        if (empty($rows)) {
            return 0.0;
        }

        $rawMaterials = InventoryItem::whereIn(
            'id',
            collect($rows)->pluck('material_item_id')
        )->get()->keyBy('id');

        $total = 0.0;
        foreach ($rows as $row) {
            $raw = $rawMaterials->get((int) $row['material_item_id']);
            if (! $raw) {
                continue;
            }

            $unitCost = (float) ($raw->avg_cost ?: $raw->last_purchase_price ?: 0);
            $qty = (float) ($row['qty_per_pcs'] ?? 0);
            $waste = (float) ($row['waste_percent'] ?? 0);
            $total += $qty * (1 + $waste / 100) * $unitCost;
        }

        return $total;
    }

    private function syncItemMaterials(InventoryItem $target, array $rows): void
    {
        $rawMaterials = InventoryItem::with('category')
            ->whereIn('id', collect($rows)->pluck('material_item_id'))
            ->get()
            ->keyBy('id');

        foreach ($rows as $index => $row) {
            $raw = $rawMaterials->get((int) $row['material_item_id']);
            if (! $raw || $raw->category?->group_type !== 'BAHAN_BAKU') {
                throw ValidationException::withMessages([
                    "materials.$index.material_item_id" => 'Bahan harus dari kategori utama Bahan Baku.',
                ]);
            }
        }

        $target->materials()->delete();
        foreach ($rows as $row) {
            ItemMaterial::create([
                'item_id' => $target->id,
                'material_item_id' => $row['material_item_id'],
                'qty_per_pcs' => $row['qty_per_pcs'],
                'waste_percent' => $row['waste_percent'] ?? 0,
                'notes' => $row['notes'] ?? null,
            ]);
        }
    }

    public function destroyVariant(InventoryItem $item, InventoryItem $variant): RedirectResponse
    {
        if ($variant->parent_item_id !== $item->id) {
            abort(404);
        }

        if (
            $variant->stocks()->where('qty', '>', 0)->exists()
            || InventoryLedger::where('item_id', $variant->id)->exists()
        ) {
            return back()->withErrors([
                'variant' => 'Varian sudah memiliki stok/ledger; nonaktifkan saja.',
            ]);
        }

        DB::transaction(function () use ($variant) {
            $variant->materials()->delete();
            $variant->stocks()->delete();
            $variant->units()->delete();
            $variant->delete();
        });

        return back()->with('success', 'Varian dihapus.');
    }

    public function storeMaterial(Request $request, InventoryItem $item): RedirectResponse
    {
        $data = $request->validate([
            'material_item_id' => [
                'required',
                'exists:inventory_items,id',
                Rule::unique('item_materials', 'material_item_id')
                    ->where(fn ($query) => $query->where('item_id', $item->id)),
            ],
            'qty_per_pcs' => ['required', 'numeric', 'min:0.0001'],
            'waste_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        if ($item->category?->group_type !== 'BARANG_JADI') {
            return back()->withErrors([
                'material_item_id' => 'Kebutuhan bahan hanya untuk barang jadi/produk.',
            ]);
        }

        $material = InventoryItem::with('category')->findOrFail($data['material_item_id']);
        if ($material->category?->group_type !== 'BAHAN_BAKU') {
            return back()->withErrors([
                'material_item_id' => 'Bahan yang dipilih harus dari kategori utama Bahan Baku.',
            ]);
        }

        ItemMaterial::create([
            'item_id' => $item->id,
            'material_item_id' => $data['material_item_id'],
            'qty_per_pcs' => $data['qty_per_pcs'],
            'waste_percent' => $data['waste_percent'] ?? 0,
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Kebutuhan bahan ditambahkan.');
    }

    public function updateMaterial(Request $request, ItemMaterial $material): RedirectResponse
    {
        $data = $request->validate([
            'material_item_id' => [
                'required',
                'exists:inventory_items,id',
                Rule::unique('item_materials', 'material_item_id')
                    ->where(fn ($query) => $query->where('item_id', $material->item_id))
                    ->ignore($material->id),
            ],
            'qty_per_pcs' => ['required', 'numeric', 'min:0.0001'],
            'waste_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $raw = InventoryItem::with('category')->findOrFail($data['material_item_id']);
        if ($raw->category?->group_type !== 'BAHAN_BAKU') {
            return back()->withErrors([
                'material_item_id' => 'Bahan yang dipilih harus dari kategori utama Bahan Baku.',
            ]);
        }

        $material->update([
            'material_item_id' => $data['material_item_id'],
            'qty_per_pcs' => $data['qty_per_pcs'],
            'waste_percent' => $data['waste_percent'] ?? 0,
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Kebutuhan bahan diperbarui.');
    }

    public function destroyMaterial(ItemMaterial $material): RedirectResponse
    {
        $material->delete();

        return back()->with('success', 'Kebutuhan bahan dihapus.');
    }

    private function catalogGroups(): array
    {
        return [
            'bahan-baku' => [
                'key' => 'bahan-baku',
                'type' => 'BAHAN_BAKU',
                'label' => 'Bahan Baku',
                'description' => 'Kain, aksesoris, dan material yang dipakai produksi.',
            ],
            'barang-jadi' => [
                'key' => 'barang-jadi',
                'type' => 'BARANG_JADI',
                'label' => 'Barang Jadi',
                'description' => 'Produk siap jual beserta varian dan kebutuhan bahannya.',
            ],
        ];
    }

    private function resolveCatalogGroup(string $slug): array
    {
        $groups = $this->catalogGroups();
        abort_unless(isset($groups[$slug]), 404);

        return $groups[$slug];
    }

    public function masterIndex(): Response
    {
        return $this->renderMaster('items');
    }

    public function masterCategories(): Response
    {
        return $this->renderMaster('categories');
    }

    public function masterWarehouses(): Response
    {
        return $this->renderMaster('warehouses');
    }

    private function renderMaster(string $section): Response
    {
        return Inertia::render('Inventory/Master', [
            'section' => $section,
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
            'group_type' => ['nullable', 'in:BAHAN_BAKU,BARANG_JADI'],
            'description' => ['nullable', 'string'],
        ]);

        $data['group_type'] = $data['group_type'] ?? 'BAHAN_BAKU';
        ItemCategory::create($data);

        return back()->with('success', 'Kategori ditambahkan.');
    }

    public function updateCategory(Request $request, ItemCategory $category): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('item_categories', 'code')->ignore($category->id)],
            'name' => ['required', 'string', 'max:100'],
            'group_type' => ['nullable', 'in:BAHAN_BAKU,BARANG_JADI'],
            'description' => ['nullable', 'string'],
        ]);

        if (empty($data['group_type'])) {
            unset($data['group_type']);
        }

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

    public function storeItem(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sku' => ['nullable', 'string', 'max:50', 'unique:inventory_items,sku'],
            'name' => ['required', 'string', 'max:150'],
            'category_id' => ['required', 'exists:item_categories,id'],
            'base_unit' => ['required', 'in:METER,PCS,BUAH,KG,PACK'],
            'last_purchase_price' => ['nullable', 'numeric', 'min:0'],
            'sale_price' => ['nullable', 'numeric', 'min:0'],
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'initial_qty' => ['nullable', 'numeric', 'min:0'],
            'warehouse_id' => ['nullable', 'exists:warehouses,id'],
            'valuation_method' => ['nullable', 'in:MOVING_AVERAGE'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $basePrice = (float) ($data['last_purchase_price'] ?? 0);

        $item = InventoryItem::create([
            'sku' => $data['sku'] ?? null,
            'name' => $data['name'],
            'category_id' => $data['category_id'],
            'base_unit' => $data['base_unit'],
            'last_purchase_price' => $basePrice,
            'avg_cost' => $basePrice,
            'sale_price' => $data['sale_price'] ?? null,
            'reorder_point' => $data['reorder_point'] ?? 0,
            'valuation_method' => $data['valuation_method'] ?? 'MOVING_AVERAGE',
            'is_active' => $data['is_active'] ?? true,
        ]);

        foreach (Warehouse::all() as $warehouse) {
            $qty = (int) ($data['warehouse_id'] ?? 0) === $warehouse->id ? (float) ($data['initial_qty'] ?? 0) : 0;
            InventoryStock::create([
                'warehouse_id' => $warehouse->id,
                'item_id' => $item->id,
                'qty' => $qty,
                'avg_cost' => $basePrice,
            ]);

            if ($qty > 0) {
                InventoryLedger::create([
                    'item_id' => $item->id,
                    'warehouse_id' => $warehouse->id,
                    'transaction_type' => 'INITIAL_BALANCE',
                    'reference_type' => 'inventory_items',
                    'reference_id' => $item->id,
                    'reference_number' => $item->sku ?: 'ITEM-'.$item->id,
                    'qty_in' => $qty,
                    'qty_out' => 0,
                    'balance_after' => $qty,
                    'unit_cost' => $basePrice,
                    'value_delta' => $qty * $basePrice,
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
            'reorder_point' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'valuation_method' => ['nullable', 'in:MOVING_AVERAGE'],
        ]);

        $item->update($data);

        return back()->with('success', 'Barang diperbarui.');
    }

    public function destroyItem(InventoryItem $item): RedirectResponse
    {
        $hasStock = $item->stocks()->where('qty', '>', 0)->exists();
        $hasLedger = InventoryLedger::where('item_id', $item->id)->exists();
        $hasVariants = $item->variants()->exists();
        $hasLots = $item->lots()->exists();
        $usedAsMaterial = ItemMaterial::where('material_item_id', $item->id)->exists();

        if ($hasStock || $hasLedger || $hasVariants || $hasLots || $usedAsMaterial) {
            return back()->withErrors([
                'item' => 'Barang masih memiliki stok, ledger, varian, lot, atau dipakai di BOM; nonaktifkan saja.',
            ]);
        }

        DB::transaction(function () use ($item) {
            $item->stocks()->delete();
            $item->materials()->delete();
            $item->delete();
        });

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
