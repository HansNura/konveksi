<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\ItemCategory;
use App\Models\ItemUnit;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_category_and_warehouse_can_be_updated_and_deleted(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $category = ItemCategory::where('code', 'KAI')->firstOrFail();

        $this->actingAs($admin)->put(
            route('inventory.categories.update', $category),
            [
                'code' => $category->code,
                'name' => 'Kain Baru',
                'description' => 'Uji',
            ]
        )->assertRedirect();
        $this->assertSame('Kain Baru', $category->fresh()->name);

        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $this->actingAs($admin)->put(
            route('inventory.warehouses.update', $warehouse),
            [
                'code' => $warehouse->code,
                'name' => 'Gudang Jadi Baru',
                'warehouse_type' => 'BARANG_JADI',
                'is_active' => true,
            ]
        )->assertRedirect();
        $this->assertSame('Gudang Jadi Baru', $warehouse->fresh()->name);
    }

    public function test_unit_can_be_updated_and_deleted(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $unit = ItemUnit::where('item_id', $item->id)->firstOrFail();

        $this->actingAs($admin)->put(
            route('inventory.items.units.update', [
                'item' => $item->id,
                'unit' => $unit->id,
            ]),
            [
                'unit_name' => 'ROLL-UJI',
                'conversion_ratio' => 25,
                'is_purchase_unit' => true,
            ]
        )->assertRedirect();
        $this->assertSame('ROLL-UJI', $unit->fresh()->unit_name);

        $this->actingAs($admin)->delete(
            route('inventory.items.units.destroy', [
                'item' => $item->id,
                'unit' => $unit->id,
            ])
        )->assertRedirect();
        $this->assertNull($unit->fresh());
    }

    public function test_vendor_can_be_edited_from_partner_page(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $vendor = Vendor::firstOrFail();

        $this->actingAs($admin)->put(
            route('partners.vendors.update', $vendor),
            [
                'code' => $vendor->code,
                'name' => 'Vendor Uji',
                'pic_name' => 'Budi',
                'phone' => '08123',
                'address' => 'Jl. Uji',
                'term_of_payment' => 'CASH',
                'is_active' => false,
            ]
        )->assertRedirect();

        $this->assertSame('Vendor Uji', $vendor->fresh()->name);
        $this->assertEquals(0, $vendor->fresh()->is_active);
    }
}
