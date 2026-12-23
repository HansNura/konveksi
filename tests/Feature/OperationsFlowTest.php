<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperationsFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_purchase_order_can_be_created_and_received(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $vendor = Vendor::firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $before = (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty');

        $this->actingAs($admin)->post('/purchasing', [
            'vendor_id' => $vendor->id,
            'warehouse_id' => $warehouse->id,
            'order_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $item->id,
                'unit_name' => 'ROLL',
                'conversion_ratio' => 100,
                'qty' => 2,
                'unit_price' => 45000,
            ]],
        ])->assertRedirect();

        $po = PurchaseOrder::firstOrFail();
        $this->assertSame('ORDERED', $po->status);

        $this->actingAs($admin)->post(route('purchasing.receive', $po), [
            'warehouse_id' => $warehouse->id,
            'receipt_date' => now()->toDateString(),
        ])->assertRedirect();

        $after = (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty');
        $this->assertSame($before + 200, $after);
        $this->assertSame('COMPLETED', $po->fresh()->status);
    }
}
