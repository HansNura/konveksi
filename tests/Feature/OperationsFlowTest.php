<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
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

    public function test_spk_material_must_come_from_kain_warehouse(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $kain = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $kemeja = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $jadiWarehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();

        $this->actingAs($admin)->post('/spk', [
            'model_name' => 'Kemeja Test',
            'tailor_employee_id' => $employee->id,
            'issued_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $kemeja->id,
                'size' => 'M',
                'target_pcs' => 1,
            ]],
        ])->assertRedirect();

        $spk = SpkProduction::firstOrFail();
        $this->actingAs($admin)->post(route('spk.release', $spk))->assertRedirect();
        $before = (float) InventoryStock::where('warehouse_id', $jadiWarehouse->id)->where('item_id', $kain->id)->value('qty');

        $this->actingAs($admin)->post(route('spk.material', $spk), [
            'item_id' => $kain->id,
            'warehouse_id' => $jadiWarehouse->id,
            'qty' => 1,
        ])->assertSessionHasErrors('item_id');

        $after = (float) InventoryStock::where('warehouse_id', $jadiWarehouse->id)->where('item_id', $kain->id)->value('qty');
        $this->assertSame($before, $after);
    }

    public function test_spk_material_output_and_reconciliation(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $kain = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $kemeja = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $kainWarehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $jadiWarehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();

        $this->actingAs($admin)->post('/spk', [
            'model_name' => 'Kemeja Oxford Slim',
            'tailor_employee_id' => $employee->id,
            'issued_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $kemeja->id,
                'size' => 'M',
                'target_pcs' => 10,
            ]],
        ])->assertRedirect();

        $spk = SpkProduction::firstOrFail();
        $this->actingAs($admin)->post(route('spk.release', $spk))->assertRedirect();
        $kainBefore = (float) InventoryStock::where('warehouse_id', $kainWarehouse->id)->where('item_id', $kain->id)->value('qty');

        $this->actingAs($admin)->post(route('spk.material', $spk), [
            'item_id' => $kain->id,
            'warehouse_id' => $kainWarehouse->id,
            'qty' => 10,
        ])->assertRedirect();

        $this->assertSame($kainBefore - 10, (float) InventoryStock::where('warehouse_id', $kainWarehouse->id)->where('item_id', $kain->id)->value('qty'));

        $spkItem = $spk->items()->firstOrFail();
        $gudang = User::where('username', 'gudang')->firstOrFail();
        $this->actingAs($gudang)->post(route('spk.output', $spk), [
            'spk_item_id' => $spkItem->id,
            'warehouse_id' => $jadiWarehouse->id,
            'operation' => 'JAHIT',
            'qty_good' => 10,
            'qty_reject' => 0,
        ])->assertRedirect();

        $this->assertSame(10, (int) $spkItem->fresh()->produced_good_pcs);

        $this->actingAs($admin)->post(route('spk.close', $spk))->assertRedirect();

        $fresh = $spk->fresh();
        $this->assertSame('CLOSED', $fresh->status);
        $this->assertSame(-15.0, (float) $fresh->reconciliation_variance);
    }
}
