<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\ItemCategory;
use App\Models\ItemMaterial;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class InventoryCatalogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_catalog_and_category_item_pages_render(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->get(route('inventory.master.items'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Catalog')
                ->has('groups', 2)
                ->where('groups.0.key', 'bahan-baku')
                ->where('groups.1.key', 'barang-jadi'));

        $this->actingAs($admin)
            ->get(route('inventory.master.items.group', 'barang-jadi'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Master')
                ->where('section', 'items')
                ->where('group.key', 'barang-jadi')
                ->has('items'));

        $item = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $this->assertNotEmpty($item->public_token);
        $this->assertNotSame((string) $item->id, $item->public_token);

        $this->actingAs($admin)
            ->get(route('inventory.master.items.show', ['barang-jadi', $item->public_token]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/ItemShow')
                ->where('item.sku', 'JDI-001'));

        $this->actingAs($admin)
            ->get('/inventory/master/barang/barang-jadi/'.$item->id)
            ->assertNotFound();
    }

    public function test_variant_can_be_created_updated_and_deleted(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $fabric = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $this->actingAs($admin)
            ->post(route('inventory.items.variants.store', $item), [
                'sku' => 'JDI-001-L-HITAM',
                'color' => 'Hitam',
                'size' => 'L',
                'last_purchase_price' => 140000,
                'sale_price' => 195000,
                'reorder_point' => 10,
                'is_active' => true,
                'materials' => [
                    [
                        'material_item_id' => $fabric->id,
                        'qty_per_pcs' => 1.2,
                        'waste_percent' => 5,
                        'notes' => 'Kain varian L',
                    ],
                ],
            ])
            ->assertRedirect();

        $variant = InventoryItem::where('sku', 'JDI-001-L-HITAM')->firstOrFail();
        $this->assertSame($item->id, $variant->parent_item_id);
        $this->assertSame($item->base_unit, $variant->base_unit);
        $this->assertSame($item->category_id, $variant->category_id);
        $this->assertSame(Warehouse::count(), $variant->stocks()->count());
        $this->assertGreaterThan(0, (float) $variant->avg_cost);
        $this->assertSame(
            (float) $variant->avg_cost,
            (float) $variant->stocks()->first()->avg_cost
        );
        $this->assertDatabaseHas('item_materials', [
            'item_id' => $variant->id,
            'material_item_id' => $fabric->id,
            'qty_per_pcs' => 1.2,
        ]);

        $this->actingAs($admin)
            ->put(route('inventory.items.variants.update', [$item, $variant]), [
                'sku' => 'JDI-001-L-HITAM',
                'color' => 'Hitam',
                'size' => 'L',
                'last_purchase_price' => 145000,
                'sale_price' => 200000,
                'reorder_point' => 12,
                'is_active' => true,
                'materials' => [
                    [
                        'material_item_id' => $fabric->id,
                        'qty_per_pcs' => 1.5,
                        'waste_percent' => 3,
                        'notes' => 'Revisi bahan varian',
                    ],
                ],
            ])
            ->assertRedirect();

        $variant->refresh();
        $this->assertSame(200000.0, (float) $variant->sale_price);
        $this->assertSame(12.0, (float) $variant->reorder_point);
        $this->assertSame(
            (float) $variant->avg_cost,
            (float) $variant->stocks()->first()->avg_cost
        );
        $this->assertDatabaseHas('item_materials', [
            'item_id' => $variant->id,
            'material_item_id' => $fabric->id,
            'qty_per_pcs' => 1.5,
        ]);

        $this->actingAs($admin)
            ->delete(route('inventory.items.variants.destroy', [$item, $variant]))
            ->assertRedirect();

        $this->assertNull(InventoryItem::find($variant->id));
    }

    public function test_bom_material_can_be_added_and_validated(): void
    {
        $admin = $this->admin();
        $finished = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $fabric = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $this->actingAs($admin)
            ->post(route('inventory.items.materials.store', $finished), [
                'material_item_id' => $fabric->id,
                'qty_per_pcs' => 1.5,
                'waste_percent' => 5,
                'notes' => 'Kain utama',
            ])
            ->assertRedirect();

        $material = ItemMaterial::where('item_id', $finished->id)
            ->where('material_item_id', $fabric->id)
            ->firstOrFail();
        $this->assertSame(1.5, (float) $material->qty_per_pcs);
        $this->assertSame(5.0, (float) $material->waste_percent);

        $this->actingAs($admin)
            ->post(route('inventory.items.materials.store', $finished), [
                'material_item_id' => $finished->id,
                'qty_per_pcs' => 1,
            ])
            ->assertSessionHasErrors('material_item_id');

        $this->actingAs($admin)
            ->put(route('inventory.materials.update', $material), [
                'material_item_id' => $fabric->id,
                'qty_per_pcs' => 1.8,
                'waste_percent' => 3,
                'notes' => 'Revisi',
            ])
            ->assertRedirect();

        $material->refresh();
        $this->assertSame(1.8, (float) $material->qty_per_pcs);

        $this->actingAs($admin)
            ->delete(route('inventory.materials.destroy', $material))
            ->assertRedirect();
        $this->assertNull(ItemMaterial::find($material->id));
    }

    public function test_item_can_be_created_without_sku_and_variant_requires_sku(): void
    {
        $admin = $this->admin();
        $category = ItemCategory::where('code', 'KAI')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();

        $this->actingAs($admin)
            ->post(route('inventory.items.store'), [
                'name' => 'Kain Tanpa SKU',
                'category_id' => $category->id,
                'base_unit' => 'METER',
                'initial_qty' => 0,
                'warehouse_id' => $warehouse->id,
            ])
            ->assertRedirect();

        $item = InventoryItem::where('name', 'Kain Tanpa SKU')->firstOrFail();
        $this->assertNull($item->sku);
        $this->assertSame(0.0, (float) $item->last_purchase_price);
        $this->assertNull($item->sale_price);

        $this->actingAs($admin)
            ->post(route('inventory.items.store'), [
                'name' => 'Kain Tanpa SKU Bersaldo',
                'category_id' => $category->id,
                'base_unit' => 'METER',
                'initial_qty' => 10,
                'warehouse_id' => $warehouse->id,
            ])
            ->assertRedirect();

        $withStock = InventoryItem::where('name', 'Kain Tanpa SKU Bersaldo')->firstOrFail();
        $ledger = InventoryLedger::where('item_id', $withStock->id)->firstOrFail();
        $this->assertSame('ITEM-'.$withStock->id, $ledger->reference_number);

        $this->actingAs($admin)
            ->post(route('inventory.items.variants.store', $item), [
                'color' => 'Putih',
                'size' => 'L',
                'last_purchase_price' => 1000,
                'sale_price' => 1500,
            ])
            ->assertSessionHasErrors('sku');

        $this->assertSame(0, $item->variants()->count());

        $this->actingAs($admin)
            ->post(route('inventory.items.variants.store', $item), [
                'sku' => 'KAIN-L-PUTIH',
                'color' => 'Putih',
                'size' => 'L',
                'last_purchase_price' => 1000,
                'sale_price' => 1500,
            ])
            ->assertRedirect();

        $variant = InventoryItem::where('parent_item_id', $item->id)->firstOrFail();
        $this->assertSame('KAIN-L-PUTIH', $variant->sku);
    }

    public function test_item_update_does_not_change_variant_prices(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $beforePurchase = (float) $item->last_purchase_price;
        $beforeSale = (float) $item->sale_price;

        $this->actingAs($admin)
            ->put(route('inventory.items.update', $item), [
                'name' => 'Kemeja Oxford Slim Revisi',
                'category_id' => $item->category_id,
                'base_unit' => $item->base_unit,
                'reorder_point' => 25,
                'is_active' => true,
                'valuation_method' => 'MOVING_AVERAGE',
            ])
            ->assertRedirect();

        $item->refresh();
        $this->assertSame('Kemeja Oxford Slim Revisi', $item->name);
        $this->assertSame($beforePurchase, (float) $item->last_purchase_price);
        $this->assertSame($beforeSale, (float) $item->sale_price);
    }

    public function test_finished_sale_price_must_cover_bom_cost_and_raw_sale_is_ignored(): void
    {
        $admin = $this->admin();
        $finished = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $fabric = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $this->actingAs($admin)
            ->post(route('inventory.items.variants.store', $finished), [
                'sku' => 'JDI-001-LOW',
                'sale_price' => 40000,
                'materials' => [
                    [
                        'material_item_id' => $fabric->id,
                        'qty_per_pcs' => 1.2,
                        'waste_percent' => 5,
                    ],
                ],
            ])
            ->assertSessionHasErrors('sale_price');

        $this->assertNull(InventoryItem::where('sku', 'JDI-001-LOW')->first());

        $this->actingAs($admin)
            ->post(route('inventory.items.variants.store', $finished), [
                'sku' => 'JDI-001-NO-BOM',
                'sale_price' => 50000,
            ])
            ->assertRedirect();

        $withoutBom = InventoryItem::where('sku', 'JDI-001-NO-BOM')->firstOrFail();
        $this->assertSame(50000.0, (float) $withoutBom->sale_price);
        $this->assertSame(0.0, (float) $withoutBom->last_purchase_price);

        $raw = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $this->actingAs($admin)
            ->post(route('inventory.items.variants.store', $raw), [
                'sku' => 'KAIN-001-L',
                'size' => 'L',
                'last_purchase_price' => 5000,
                'sale_price' => 9000,
            ])
            ->assertRedirect();

        $rawVariant = InventoryItem::where('sku', 'KAIN-001-L')->firstOrFail();
        $this->assertNull($rawVariant->sale_price);
        $this->assertSame(5000.0, (float) $rawVariant->last_purchase_price);
    }

    public function test_category_group_type_can_be_saved_and_updated(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('inventory.categories.store'), [
                'code' => 'PROD',
                'name' => 'Produk Jadi',
                'group_type' => 'BARANG_JADI',
                'description' => 'Produk akhir',
            ])
            ->assertRedirect();

        $category = ItemCategory::where('code', 'PROD')->firstOrFail();
        $this->assertSame('BARANG_JADI', $category->group_type);

        $this->actingAs($admin)
            ->put(route('inventory.categories.update', $category), [
                'code' => 'PROD',
                'name' => 'Produk Jadi',
                'group_type' => 'BAHAN_BAKU',
                'description' => 'Revisi kelompok',
            ])
            ->assertRedirect();

        $this->assertSame('BAHAN_BAKU', $category->fresh()->group_type);
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
