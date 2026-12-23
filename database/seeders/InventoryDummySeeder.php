<?php

namespace Database\Seeders;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\ItemMaterial;
use App\Models\StockOpname;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use App\Services\DocumentNumberService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class InventoryDummySeeder extends Seeder
{
    private ?int $ledgerUserId = null;

    public function run(): void
    {
        $this->clearPreviousInventoryData();
        $this->ledgerUserId = User::query()
            ->where('username', 'admin_konveksi')
            ->value('id') ?? User::query()->value('id');
        $this->ledgerUserId = $this->ledgerUserId ? (int) $this->ledgerUserId : null;

        foreach ([
            ['KAIN', 'Gudang Kain', 'KAIN'],
            ['AKSESORIS', 'Gudang Aksesoris', 'AKSESORIS'],
            ['BARANG_JADI', 'Gudang Barang Jadi', 'BARANG_JADI'],
        ] as [$code, $name, $type]) {
            Warehouse::firstOrCreate(
                ['code' => $code],
                ['name' => $name, 'warehouse_type' => $type, 'is_active' => true]
            );
        }

        $categories = collect([
            ['KAI', 'Bahan Baku Kain', 'BAHAN_BAKU'],
            ['AKS', 'Aksesoris', 'BAHAN_BAKU'],
            ['JDI', 'Barang Jadi Kemeja', 'BARANG_JADI'],
            ['CLN', 'Barang Jadi Celana', 'BARANG_JADI'],
            ['JKT', 'Barang Jadi Jaket', 'BARANG_JADI'],
            ['PLO', 'Barang Jadi Polo & Kaos', 'BARANG_JADI'],
        ])->mapWithKeys(fn ($row) => [
            $row[0] => ItemCategory::firstOrCreate(
                ['code' => $row[0]],
                ['name' => $row[1], 'group_type' => $row[2]]
            ),
        ]);

        $rawItems = [
            [
                'sku' => 'KAIN-101', 'name' => 'Katun Combed 30s', 'category' => 'KAI',
                'unit' => 'METER', 'price' => 40000, 'avg' => 38000, 'reorder' => 100,
                'warehouse' => 'KAIN',
                'variants' => [
                    ['sku' => 'KAIN-101-HITAM', 'color' => 'Hitam', 'price' => 40000, 'avg' => 38000],
                    ['sku' => 'KAIN-101-PUTIH', 'color' => 'Putih', 'price' => 41000, 'avg' => 39000],
                    ['sku' => 'KAIN-101-NAVY', 'color' => 'Navy', 'price' => 42000, 'avg' => 40000],
                ],
            ],
            [
                'sku' => 'KAIN-102', 'name' => 'Katun Combed 24s', 'category' => 'KAI',
                'unit' => 'METER', 'price' => 36000, 'avg' => 34000, 'reorder' => 90,
                'warehouse' => 'KAIN',
                'variants' => [
                    ['sku' => 'KAIN-102-PUTIH', 'color' => 'Putih', 'price' => 36000, 'avg' => 34000],
                    ['sku' => 'KAIN-102-HITAM', 'color' => 'Hitam', 'price' => 37000, 'avg' => 35000],
                ],
            ],
            [
                'sku' => 'KAIN-103', 'name' => 'Dril Nagata', 'category' => 'KAI',
                'unit' => 'METER', 'price' => 52000, 'avg' => 50000, 'reorder' => 80,
                'warehouse' => 'KAIN',
                'variants' => [
                    ['sku' => 'KAIN-103-NAVY', 'color' => 'Navy', 'price' => 52000, 'avg' => 50000],
                    ['sku' => 'KAIN-103-KHAKI', 'color' => 'Khaki', 'price' => 53000, 'avg' => 51000],
                ],
            ],
            [
                'sku' => 'KAIN-104', 'name' => 'Oxford Premium', 'category' => 'KAI',
                'unit' => 'METER', 'price' => 48000, 'avg' => 46000, 'reorder' => 80,
                'warehouse' => 'KAIN',
                'variants' => [
                    ['sku' => 'KAIN-104-PUTIH', 'color' => 'Putih', 'price' => 48000, 'avg' => 46000],
                    ['sku' => 'KAIN-104-BIRU', 'color' => 'Biru', 'price' => 49000, 'avg' => 47000],
                    ['sku' => 'KAIN-104-HITAM', 'color' => 'Hitam', 'price' => 50000, 'avg' => 48000],
                ],
            ],
            [
                'sku' => 'KAIN-105', 'name' => 'Troso Malang', 'category' => 'KAI',
                'unit' => 'METER', 'price' => 30000, 'avg' => 28500, 'reorder' => 60,
                'warehouse' => 'KAIN',
                'variants' => [
                    ['sku' => 'KAIN-105-NATURAL', 'color' => 'Natural', 'price' => 30000, 'avg' => 28500],
                ],
            ],
            [
                'sku' => 'KAIN-106', 'name' => 'Rayon Viscose', 'category' => 'KAI',
                'unit' => 'METER', 'price' => 27000, 'avg' => 25500, 'reorder' => 70,
                'warehouse' => 'KAIN',
                'variants' => [
                    ['sku' => 'KAIN-106-ABU', 'color' => 'Abu', 'price' => 27000, 'avg' => 25500],
                    ['sku' => 'KAIN-106-MAROON', 'color' => 'Maroon', 'price' => 28000, 'avg' => 26500],
                ],
            ],
            [
                'sku' => 'AKS-101', 'name' => 'Kancing Kemeja 18L', 'category' => 'AKS',
                'unit' => 'PCS', 'price' => 500, 'avg' => 450, 'reorder' => 200,
                'warehouse' => 'AKSESORIS',
                'variants' => [
                    ['sku' => 'AKS-101-PUTIH', 'color' => 'Putih', 'price' => 500, 'avg' => 450],
                    ['sku' => 'AKS-101-HITAM', 'color' => 'Hitam', 'price' => 520, 'avg' => 470],
                ],
            ],
            [
                'sku' => 'AKS-102', 'name' => 'Benang Jahit Polyester', 'category' => 'AKS',
                'unit' => 'PCS', 'price' => 15000, 'avg' => 14000, 'reorder' => 50,
                'warehouse' => 'AKSESORIS',
                'variants' => [
                    ['sku' => 'AKS-102-HITAM', 'color' => 'Hitam', 'price' => 15000, 'avg' => 14000],
                    ['sku' => 'AKS-102-PUTIH', 'color' => 'Putih', 'price' => 15500, 'avg' => 14500],
                ],
            ],
            [
                'sku' => 'AKS-103', 'name' => 'Label Woven', 'category' => 'AKS',
                'unit' => 'PCS', 'price' => 750, 'avg' => 700, 'reorder' => 300,
                'warehouse' => 'AKSESORIS',
                'variants' => [
                    ['sku' => 'AKS-103-STD', 'size' => 'STD', 'price' => 750, 'avg' => 700],
                ],
            ],
            [
                'sku' => 'AKS-104', 'name' => 'Zipper Resleting', 'category' => 'AKS',
                'unit' => 'PCS', 'price' => 2500, 'avg' => 2300, 'reorder' => 150,
                'warehouse' => 'AKSESORIS',
                'variants' => [
                    ['sku' => 'AKS-104-HITAM-18', 'color' => 'Hitam', 'size' => '18', 'price' => 2500, 'avg' => 2300],
                    ['sku' => 'AKS-104-HITAM-20', 'color' => 'Hitam', 'size' => '20', 'price' => 2600, 'avg' => 2400],
                    ['sku' => 'AKS-104-PUTIH-20', 'color' => 'Putih', 'size' => '20', 'price' => 2700, 'avg' => 2500],
                ],
            ],
        ];

        $rawModels = [];
        $rawVariantCount = 0;
        foreach ($rawItems as $raw) {
            $root = InventoryItem::firstOrCreate(
                [
                    'name' => $raw['name'],
                    'category_id' => $categories[$raw['category']]->id,
                    'parent_item_id' => null,
                ],
                [
                    'sku' => null,
                    'base_unit' => $raw['unit'],
                    'last_purchase_price' => $raw['price'],
                    'avg_cost' => $raw['avg'],
                    'sale_price' => null,
                    'reorder_point' => $raw['reorder'],
                    'valuation_method' => 'MOVING_AVERAGE',
                    'is_active' => true,
                ]
            );
            $rawModels[$raw['sku']] = $root;

            foreach ($raw['variants'] as $index => $variantData) {
                $variant = InventoryItem::updateOrCreate(
                    ['sku' => $variantData['sku']],
                    [
                        'name' => $root->name,
                        'category_id' => $root->category_id,
                        'base_unit' => $root->base_unit,
                        'parent_item_id' => $root->id,
                        'color' => $variantData['color'] ?? null,
                        'size' => $variantData['size'] ?? null,
                        'last_purchase_price' => $variantData['price'],
                        'avg_cost' => $variantData['avg'],
                        'sale_price' => null,
                        'reorder_point' => $raw['reorder'],
                        'valuation_method' => 'MOVING_AVERAGE',
                        'is_active' => true,
                    ]
                );
                $rawVariantCount++;

                $this->seedStock(
                    $variant,
                    $raw['warehouse'],
                    max(30, (int) round($raw['reorder'] * 1.5)) + $index * 15,
                    $variantData['avg']
                );
            }
        }

        $recipes = [
            'JDI-101' => [['KAIN-104', 1.6, 5], ['AKS-101', 7, 0], ['AKS-102', 1, 0], ['AKS-103', 1, 0]],
            'JDI-102' => [['KAIN-105', 1.8, 5], ['AKS-101', 6, 0], ['AKS-102', 1, 0], ['AKS-103', 1, 0]],
            'JDI-103' => [['KAIN-106', 1.7, 5], ['AKS-101', 6, 0], ['AKS-102', 1, 0]],
            'CLN-101' => [['KAIN-103', 1.4, 5], ['AKS-104', 1, 0], ['AKS-101', 2, 0], ['AKS-102', 1, 0]],
            'CLN-102' => [['KAIN-101', 1.5, 5], ['AKS-102', 1, 0], ['AKS-103', 1, 0]],
            'CLN-103' => [['KAIN-102', 1.2, 5], ['AKS-101', 2, 0], ['AKS-104', 1, 0]],
            'JKT-101' => [['KAIN-104', 1.9, 5], ['AKS-104', 1, 0], ['AKS-101', 6, 0], ['AKS-102', 1, 0]],
            'JKT-102' => [['KAIN-103', 2.0, 5], ['AKS-104', 1, 0], ['AKS-101', 5, 0], ['AKS-102', 1, 0]],
            'PLO-101' => [['KAIN-101', 1.3, 5], ['AKS-101', 3, 0], ['AKS-102', 1, 0], ['AKS-103', 1, 0]],
            'PLO-102' => [['KAIN-102', 1.4, 5], ['AKS-102', 1, 0], ['AKS-103', 1, 0]],
        ];

        $finishedItems = [
            [
                'sku' => 'JDI-101', 'name' => 'Kemeja Oxford Slim', 'category' => 'JDI', 'reorder' => 12,
                'variants' => [
                    ['sku' => 'JDI-101-HITAM-S', 'color' => 'Hitam', 'size' => 'S'],
                    ['sku' => 'JDI-101-HITAM-M', 'color' => 'Hitam', 'size' => 'M'],
                    ['sku' => 'JDI-101-PUTIH-L', 'color' => 'Putih', 'size' => 'L'],
                ],
            ],
            [
                'sku' => 'JDI-102', 'name' => 'Kemeja Batik Pria', 'category' => 'JDI', 'reorder' => 10,
                'variants' => [
                    ['sku' => 'JDI-102-NAVY-L', 'color' => 'Navy', 'size' => 'L'],
                    ['sku' => 'JDI-102-MERAH-XL', 'color' => 'Merah', 'size' => 'XL'],
                ],
            ],
            [
                'sku' => 'JDI-103', 'name' => 'Kemeja Linen Casual', 'category' => 'JDI', 'reorder' => 10,
                'variants' => [
                    ['sku' => 'JDI-103-ABU-M', 'color' => 'Abu', 'size' => 'M'],
                ],
            ],
            [
                'sku' => 'CLN-101', 'name' => 'Celana Chino Slim', 'category' => 'CLN', 'reorder' => 15,
                'variants' => [
                    ['sku' => 'CLN-101-NAVY-30', 'color' => 'Navy', 'size' => '30'],
                    ['sku' => 'CLN-101-NAVY-32', 'color' => 'Navy', 'size' => '32'],
                    ['sku' => 'CLN-101-KHAKI-32', 'color' => 'Khaki', 'size' => '32'],
                ],
            ],
            [
                'sku' => 'CLN-102', 'name' => 'Celana Kulot Katun', 'category' => 'CLN', 'reorder' => 12,
                'variants' => [
                    ['sku' => 'CLN-102-HITAM-M', 'color' => 'Hitam', 'size' => 'M'],
                    ['sku' => 'CLN-102-PUTIH-L', 'color' => 'Putih', 'size' => 'L'],
                ],
            ],
            [
                'sku' => 'CLN-103', 'name' => 'Celana Cargo Pendek', 'category' => 'CLN', 'reorder' => 12,
                'variants' => [
                    ['sku' => 'CLN-103-ARMY-L', 'color' => 'Army', 'size' => 'L'],
                ],
            ],
            [
                'sku' => 'JKT-101', 'name' => 'Jaket Varsity', 'category' => 'JKT', 'reorder' => 10,
                'variants' => [
                    ['sku' => 'JKT-101-NAVY-L', 'color' => 'Navy', 'size' => 'L'],
                    ['sku' => 'JKT-101-HITAM-XL', 'color' => 'Hitam', 'size' => 'XL'],
                ],
            ],
            [
                'sku' => 'JKT-102', 'name' => 'Jaket Bomber Drill', 'category' => 'JKT', 'reorder' => 8,
                'variants' => [
                    ['sku' => 'JKT-102-OLIVE-L', 'color' => 'Olive', 'size' => 'L'],
                ],
            ],
            [
                'sku' => 'PLO-101', 'name' => 'Polo Shirt Pique', 'category' => 'PLO', 'reorder' => 18,
                'variants' => [
                    ['sku' => 'PLO-101-PUTIH-M', 'color' => 'Putih', 'size' => 'M'],
                    ['sku' => 'PLO-101-PUTIH-L', 'color' => 'Putih', 'size' => 'L'],
                    ['sku' => 'PLO-101-HITAM-L', 'color' => 'Hitam', 'size' => 'L'],
                ],
            ],
            [
                'sku' => 'PLO-102', 'name' => 'Kaos Oversize Combed', 'category' => 'PLO', 'reorder' => 20,
                'variants' => [
                    ['sku' => 'PLO-102-HITAM-L', 'color' => 'Hitam', 'size' => 'L'],
                    ['sku' => 'PLO-102-PUTIH-XL', 'color' => 'Putih', 'size' => 'XL'],
                ],
            ],
        ];

        $variantCount = 0;
        foreach ($finishedItems as $finished) {
            $root = InventoryItem::firstOrCreate(
                [
                    'name' => $finished['name'],
                    'category_id' => $categories[$finished['category']]->id,
                    'parent_item_id' => null,
                ],
                [
                    'sku' => null,
                    'base_unit' => 'PCS',
                    'last_purchase_price' => 0,
                    'avg_cost' => 0,
                    'sale_price' => null,
                    'reorder_point' => $finished['reorder'],
                    'valuation_method' => 'MOVING_AVERAGE',
                    'is_active' => true,
                ]
            );

            foreach ($finished['variants'] as $index => $variantData) {
                $factor = $this->sizeFactor($variantData['size'] ?? null);
                $materialRows = [];
                $estimatedCost = 0.0;

                foreach ($recipes[$finished['sku']] as [$rawSku, $qty, $waste]) {
                    $raw = $rawModels[$rawSku];
                    $variantQty = round($qty * $factor, 2);
                    $materialRows[] = [$raw, $variantQty, $waste];
                    $estimatedCost += $variantQty * (1 + $waste / 100) * (float) $raw->avg_cost;
                }

                $estimatedCost = round($estimatedCost, 2);
                $salePrice = (int) (ceil(($estimatedCost * 1.75) / 1000) * 1000);

                $variant = InventoryItem::updateOrCreate(
                    ['sku' => $variantData['sku']],
                    [
                        'name' => $root->name,
                        'category_id' => $root->category_id,
                        'base_unit' => 'PCS',
                        'parent_item_id' => $root->id,
                        'color' => $variantData['color'] ?? null,
                        'size' => $variantData['size'] ?? null,
                        'last_purchase_price' => 0,
                        'avg_cost' => $estimatedCost,
                        'sale_price' => $salePrice,
                        'reorder_point' => $finished['reorder'],
                        'valuation_method' => 'MOVING_AVERAGE',
                        'is_active' => true,
                    ]
                );
                $variantCount++;

                ItemMaterial::where('item_id', $variant->id)->delete();
                foreach ($materialRows as [$raw, $qty, $waste]) {
                    ItemMaterial::create([
                        'item_id' => $variant->id,
                        'material_item_id' => $raw->id,
                        'qty_per_pcs' => $qty,
                        'waste_percent' => $waste,
                        'notes' => 'Resep dummy',
                    ]);
                }

                $this->seedStock(
                    $variant,
                    'BARANG_JADI',
                    20 + $index * 8,
                    $estimatedCost
                );
            }
        }

        $transferCount = $this->seedTransfers();
        $opnameCount = $this->seedOpnames();

        $this->command?->info(
            "Inventory dummy seeded: {$rawVariantCount} varian bahan baku, "
            ."{$variantCount} varian barang jadi, total ".($rawVariantCount + $variantCount).' varian, '
            ."{$transferCount} transfer, {$opnameCount} opname."
        );
    }

    private function clearPreviousInventoryData(): void
    {
        foreach ([
            'void_transactions',
            'stock_opname_items',
            'stock_opnames',
            'delivery_order_items',
            'delivery_orders',
            'spk_outputs',
            'spk_returns',
            'spk_materials',
            'spk_items',
            'spk_productions',
            'warehouse_transfer_items',
            'warehouse_transfers',
            'goods_receipt_items',
            'goods_receipts',
            'purchase_order_items',
            'purchase_orders',
            'item_lots',
            'item_vendor_histories',
            'inventory_ledger',
            'inventory_stocks',
            'item_units',
            'item_materials',
        ] as $table) {
            DB::table($table)->delete();
        }

        DB::table('piece_rate_rates')->whereNotNull('item_id')->delete();
        DB::table('inventory_items')->whereNotNull('parent_item_id')->delete();
        DB::table('inventory_items')->delete();
        DB::table('item_categories')->delete();
        DB::table('warehouses')->delete();
    }

    private function sizeFactor(?string $size): float
    {
        return match (strtoupper((string) $size)) {
            'S' => 0.9,
            'M' => 1.0,
            'L' => 1.1,
            'XL' => 1.2,
            '32' => 1.05,
            default => 1.0,
        };
    }

    private function seedStock(
        InventoryItem $item,
        string $warehouseCode,
        float $qty,
        float $avgCost
    ): void {
        $stockWarehouse = Warehouse::where('code', $warehouseCode)->first();
        if (! $stockWarehouse) {
            return;
        }

        foreach (Warehouse::all() as $warehouse) {
            InventoryStock::firstOrCreate(
                ['warehouse_id' => $warehouse->id, 'item_id' => $item->id],
                [
                    'qty' => $warehouse->id === $stockWarehouse->id ? $qty : 0,
                    'avg_cost' => $avgCost,
                ]
            );
        }

        $this->seedLedgerHistory($item, $stockWarehouse, $qty, $avgCost);
    }

    private function seedTransfers(): int
    {
        if (! $this->ledgerUserId) {
            return 0;
        }

        $from = Warehouse::where('code', 'KAIN')->first();
        $to = Warehouse::where('code', 'AKSESORIS')->first();
        if (! $from || ! $to) {
            return 0;
        }

        $items = InventoryItem::whereIn('sku', ['KAIN-101-HITAM', 'KAIN-102-PUTIH'])
            ->get()
            ->keyBy('sku');
        $lines = [];
        foreach ([['KAIN-101-HITAM', 5.0], ['KAIN-102-PUTIH', 4.0]] as [$sku, $qty]) {
            if ($items->has($sku)) {
                $lines[] = ['item' => $items->get($sku), 'qty' => $qty];
            }
        }
        if ($lines === []) {
            return 0;
        }

        $numbers = app(DocumentNumberService::class);
        $outAt = now()->subMinutes(90);
        $inAt = now()->subMinutes(30);
        if ($outAt->format('Y-m-d') !== now()->format('Y-m-d')) {
            $outAt = now()->startOfDay()->addSecond();
            $inAt = $outAt->copy()->addSecond();
        }

        $this->createSeededTransfer(
            $numbers->next('TRF', $outAt),
            $from,
            $to,
            $outAt,
            $lines,
            'Transfer kain ke gudang aksesoris (dummy)'
        );
        $this->createSeededTransfer(
            $numbers->next('TRF', $inAt),
            $to,
            $from,
            $inAt,
            $lines,
            'Transfer balik kain ke gudang kain (dummy)'
        );

        return 2;
    }

    private function createSeededTransfer(
        string $number,
        Warehouse $from,
        Warehouse $to,
        $at,
        array $lines,
        string $notes
    ): void {
        $transfer = WarehouseTransfer::create([
            'transfer_number' => $number,
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'transfer_date' => $at->toDateString(),
            'status' => 'COMPLETED',
            'notes' => $notes,
            'idempotency_key' => (string) str()->uuid(),
            'created_by' => $this->ledgerUserId,
            'created_at' => $at,
            'updated_at' => $at,
        ]);

        foreach ($lines as $line) {
            $item = $line['item'];
            $qty = (float) $line['qty'];
            $fromStock = InventoryStock::where('warehouse_id', $from->id)
                ->where('item_id', $item->id)
                ->first();
            $toStock = InventoryStock::where('warehouse_id', $to->id)
                ->where('item_id', $item->id)
                ->first();
            if (! $fromStock || ! $toStock || (float) $fromStock->qty < $qty) {
                continue;
            }

            $fromStock->decrement('qty', $qty);
            $toStock->increment('qty', $qty);
            $transfer->items()->create([
                'item_id' => $item->id,
                'qty' => $qty,
                'created_at' => $at,
            ]);

            $this->recordLedger(
                $item, $from, 'TRANSFER_OUT', 'warehouse_transfers', $transfer->id,
                $number, 0, $qty, (float) $fromStock->qty, (float) $fromStock->avg_cost,
                $notes, $at
            );
            $this->recordLedger(
                $item, $to, 'TRANSFER_IN', 'warehouse_transfers', $transfer->id,
                $number, $qty, 0, (float) $toStock->qty, (float) $toStock->avg_cost,
                $notes, $at
            );
        }
    }

    private function seedOpnames(): int
    {
        $conductedBy = User::where('username', 'admin_gudang')->value('id')
            ?? $this->ledgerUserId;
        $approvedBy = User::where('username', 'direksi')->value('id')
            ?? $this->ledgerUserId;
        if (! $conductedBy) {
            return 0;
        }

        $kainPaid = now()->subDays(2);
        $aksesorisPaid = now()->subDay();
        $barangJadiPaidCreated = now()->subHours(10);
        $barangJadiPaidApproved = now()->subHours(8);
        $waitingCreated = now()->subHours(2);
        $rejectedCreated = now()->subDays(5);

        $sessions = [
            [
                'warehouse' => 'AKSESORIS',
                'date' => $aksesorisPaid,
                'status' => 'WAITING_APPROVAL',
                'created_at' => $waitingCreated,
                'approved_at' => null,
                'approved_by' => null,
                'rejection_notes' => null,
                'items' => [
                    ['AKS-101-HITAM', -4, 'SUSUT'],
                    ['AKS-104-PUTIH-20', 6, 'KOREKSI'],
                ],
            ],
            [
                'warehouse' => 'BARANG_JADI',
                'date' => now(),
                'status' => 'APPROVED',
                'created_at' => $barangJadiPaidCreated,
                'approved_at' => $barangJadiPaidApproved,
                'approved_by' => $approvedBy,
                'rejection_notes' => null,
                'items' => [
                    ['JKT-101-NAVY-L', -2, 'CACAT'],
                    ['PLO-101-HITAM-L', 3, 'KOREKSI'],
                ],
            ],
            [
                'warehouse' => 'AKSESORIS',
                'date' => $aksesorisPaid,
                'status' => 'APPROVED',
                'created_at' => $aksesorisPaid->copy()->setTime(9, 0),
                'approved_at' => $aksesorisPaid->copy()->setTime(13, 30),
                'approved_by' => $approvedBy,
                'rejection_notes' => null,
                'items' => [
                    ['AKS-102-HITAM', -2, 'SUSUT'],
                    ['AKS-103-STD', 5, 'KOREKSI'],
                ],
            ],
            [
                'warehouse' => 'KAIN',
                'date' => $kainPaid,
                'status' => 'APPROVED',
                'created_at' => $kainPaid->copy()->setTime(9, 0),
                'approved_at' => $kainPaid->copy()->setTime(14, 0),
                'approved_by' => $approvedBy,
                'rejection_notes' => null,
                'items' => [
                    ['KAIN-103-NAVY', -3, 'SUSUT'],
                    ['KAIN-104-PUTIH', 2, 'KOREKSI'],
                    ['KAIN-106-ABU', -1, 'SUSUT'],
                ],
            ],
            [
                'warehouse' => 'KAIN',
                'date' => $rejectedCreated,
                'status' => 'REJECTED',
                'created_at' => $rejectedCreated->copy()->setTime(11, 0),
                'approved_at' => null,
                'approved_by' => null,
                'rejection_notes' => 'Penempatan roll tertukar; hitung ulang bersama tim gudang.',
                'items' => [
                    ['KAIN-105-NATURAL', -2, 'SUSUT'],
                    ['KAIN-101-NAVY', 3, 'KOREKSI'],
                ],
            ],
        ];

        $count = 0;
        foreach ($sessions as $session) {
            $warehouse = Warehouse::where('code', $session['warehouse'])->first();
            if (! $warehouse) {
                continue;
            }
            if ($this->createSeededOpname(
                $warehouse,
                $session,
                (int) $conductedBy,
                $session['approved_by'] ? (int) $session['approved_by'] : null
            )) {
                $count++;
            }
        }

        return $count;
    }

    private function createSeededOpname(
        Warehouse $warehouse,
        array $config,
        int $conductedBy,
        ?int $approvedBy
    ): bool {
        $number = app(DocumentNumberService::class)->next('OPN', $config['date']);
        $opname = StockOpname::create([
            'opname_number' => $number,
            'warehouse_id' => $warehouse->id,
            'opname_date' => $config['date']->toDateString(),
            'status' => $config['status'],
            'is_blind_count' => true,
            'total_discrepancy_valuation' => 0,
            'conducted_by' => $conductedBy,
            'approved_by' => $config['status'] === 'APPROVED' ? $approvedBy : null,
            'approved_at' => $config['status'] === 'APPROVED' ? $config['approved_at'] : null,
            'rejection_notes' => $config['rejection_notes'],
            'idempotency_key' => (string) str()->uuid(),
            'created_at' => $config['created_at'],
            'updated_at' => $config['approved_at'] ?? $config['created_at'],
        ]);

        $valuationTotal = 0.0;
        foreach ($config['items'] as [$sku, $requestedDelta, $reason]) {
            $item = InventoryItem::where('sku', $sku)->first();
            if (! $item) {
                continue;
            }
            $stock = InventoryStock::where('warehouse_id', $warehouse->id)
                ->where('item_id', $item->id)
                ->first();
            if (! $stock) {
                continue;
            }

            $system = (float) $stock->qty;
            $physical = max(0.0, round($system + (float) $requestedDelta, 2));
            $difference = round($physical - $system, 2);
            $unitCost = (float) ($stock->avg_cost ?: $item->avg_cost);
            $valuation = round($difference * $unitCost, 2);
            $valuationTotal += abs($valuation);

            $line = $opname->items()->create([
                'item_id' => $item->id,
                'system_stock_qty' => $system,
                'snapshot_at' => $config['created_at'],
                'physical_stock_qty' => $physical,
                'discrepancy_qty' => $difference,
                'reason' => $reason,
                'unit_cost' => $unitCost,
                'discrepancy_valuation' => $valuation,
                'created_at' => $config['created_at'],
            ]);

            if ($config['status'] !== 'APPROVED') {
                continue;
            }

            $stock->update(['qty' => $physical]);
            $ledger = InventoryLedger::create([
                'item_id' => $item->id,
                'warehouse_id' => $warehouse->id,
                'transaction_type' => 'OPNAME_ADJUSTMENT',
                'reference_type' => 'stock_opnames',
                'reference_id' => $opname->id,
                'reference_number' => $number,
                'qty_in' => max(0, $difference),
                'qty_out' => max(0, -$difference),
                'balance_after' => $physical,
                'unit_cost' => $unitCost,
                'value_delta' => $valuation,
                'notes' => 'Penyesuaian opname dummy',
                'created_by' => $approvedBy ?? $conductedBy,
                'created_at' => $config['approved_at'],
            ]);
            $line->update(['posted_ledger_id' => $ledger->id]);
        }

        $opname->update(['total_discrepancy_valuation' => round($valuationTotal, 2)]);

        return true;
    }

    private function seedLedgerHistory(
        InventoryItem $item,
        Warehouse $warehouse,
        float $qty,
        float $avgCost
    ): void {
        if (! $this->ledgerUserId || $qty <= 0) {
            return;
        }

        $item->loadMissing('category');
        $isFinished = $item->category?->group_type === 'BARANG_JADI';
        $sku = $item->sku ?: 'ITEM-'.$item->id;

        if ($isFinished) {
            $initial = round($qty * 0.4, 2);
            $production = round($qty * 0.85, 2);
            $dispatched = round($initial + $production - $qty, 2);

            $this->recordLedger(
                $item, $warehouse, 'INITIAL_BALANCE', 'inventory_items', $item->id,
                $sku, $initial, 0, $initial, $avgCost,
                'Saldo awal stok dummy', now()->subDays(6)
            );
            $this->recordLedger(
                $item, $warehouse, 'PRODUCTION_IN', 'spk_productions', 0,
                'SPK/'.$sku, $production, 0, $initial + $production, $avgCost,
                'Hasil produksi dummy', now()->subDays(4)
            );
            $this->recordLedger(
                $item, $warehouse, 'DISPATCH_OUT', 'delivery_orders', 0,
                'DO/'.$sku, 0, $dispatched, $qty, $avgCost,
                'Pengiriman barang jadi dummy', now()->subDays(1)
            );

            return;
        }

        $initial = round($qty * 0.55, 2);
        $receipt = round($qty - $initial, 2);

        $this->recordLedger(
            $item, $warehouse, 'INITIAL_BALANCE', 'inventory_items', $item->id,
            $sku, $initial, 0, $initial, $avgCost,
            'Saldo awal stok dummy', now()->subDays(6)
        );
        $this->recordLedger(
            $item, $warehouse, 'GOODS_RECEIPT', 'goods_receipts', 0,
            'GR/'.$sku, $receipt, 0, $qty, $avgCost,
            'Penerimaan bahan baku dummy', now()->subDays(3)
        );
    }

    private function recordLedger(
        InventoryItem $item,
        Warehouse $warehouse,
        string $type,
        string $referenceType,
        int $referenceId,
        string $referenceNumber,
        float $qtyIn,
        float $qtyOut,
        float $balanceAfter,
        float $unitCost,
        string $notes,
        $createdAt
    ): void {
        InventoryLedger::create([
            'item_id' => $item->id,
            'warehouse_id' => $warehouse->id,
            'transaction_type' => $type,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'reference_number' => $referenceNumber,
            'qty_in' => $qtyIn,
            'qty_out' => $qtyOut,
            'balance_after' => $balanceAfter,
            'unit_cost' => $unitCost,
            'value_delta' => ($qtyIn - $qtyOut) * $unitCost,
            'notes' => $notes,
            'created_by' => $this->ledgerUserId,
            'created_at' => $createdAt,
        ]);
    }
}
