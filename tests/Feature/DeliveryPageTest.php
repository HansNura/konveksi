<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Database\Seeders\InventoryDummySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DeliveryPageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
        $this->seed(InventoryDummySeeder::class);
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }

    private function createDelivery(array $overrides = []): DeliveryOrder
    {
        $admin = $this->admin();
        $customer = Customer::where('is_active', true)->firstOrFail();
        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $item = InventoryItem::where('sku', 'CLN-101-NAVY-30')->firstOrFail();

        $this->actingAs($admin)->post(route('delivery.store'), array_merge([
            'customer_id' => $customer->id,
            'warehouse_id' => $warehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Jl. Dago No. 45, Bandung',
            'expedition_name' => 'JNE Trucking',
            'vehicle_plate_number' => 'D 1234 ABC',
            'driver_name' => 'Asep',
            'notes' => 'Bongkar di gudang belakang.',
            'items' => [[
                'item_id' => $item->id,
                'size' => '30',
                'qty' => 2,
            ]],
        ], $overrides))->assertRedirect();

        return DeliveryOrder::latest('id')->firstOrFail();
    }

    public function test_delivery_page_maps_finished_variant_and_logistics_details(): void
    {
        $order = $this->createDelivery();
        $admin = $this->admin();
        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $item = InventoryItem::where('sku', 'CLN-101-NAVY-30')->firstOrFail();

        $this->assertSame('PREPARED', $order->status);
        $this->assertSame(
            2.0,
            (float) InventoryLedger::where('reference_type', 'delivery_orders')
                ->where('reference_id', $order->id)
                ->where('transaction_type', 'DISPATCH_OUT')
                ->value('qty_out')
        );
        $this->assertDatabaseHas('inventory_ledger', [
            'reference_type' => 'delivery_orders',
            'reference_id' => $order->id,
            'transaction_type' => 'DISPATCH_OUT',
            'item_id' => $item->id,
            'warehouse_id' => $warehouse->id,
        ]);

        $this->actingAs($admin)
            ->get(route('delivery.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Delivery/Index')
                ->where('deliveries.0.number', $order->do_number)
                ->where('deliveries.0.destination_address', 'Jl. Dago No. 45, Bandung')
                ->where('deliveries.0.expedition_name', 'JNE Trucking')
                ->where('deliveries.0.vehicle_plate_number', 'D 1234 ABC')
                ->where('deliveries.0.driver_name', 'Asep')
                ->where('deliveries.0.notes', 'Bongkar di gudang belakang.')
                ->where('deliveries.0.total_qty', 2)
                ->where('deliveries.0.items.0.sku', $item->sku)
                ->where('deliveries.0.items.0.color', 'Navy')
                ->where('deliveries.0.items.0.size', '30')
                ->where('deliveries.0.items.0.unit_name', 'PCS')
                ->has('warehouses', 1)
                ->where('warehouses.0.code', 'BARANG_JADI')
                ->where('items', fn ($items) => collect($items)->contains('sku', 'CLN-101-NAVY-30')));
    }

    public function test_delivery_status_flow_return_and_cancel_restore_stock_correctly(): void
    {
        $admin = $this->admin();
        $order = $this->createDelivery();
        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $item = InventoryItem::where('sku', 'CLN-101-NAVY-30')->firstOrFail();
        $stock = fn () => (float) InventoryStock::where('warehouse_id', $warehouse->id)
            ->where('item_id', $item->id)
            ->value('qty');
        $afterDispatch = $stock();

        $this->actingAs($admin)
            ->post(route('delivery.status', $order), ['status' => 'IN_TRANSIT'])
            ->assertRedirect();
        $this->assertSame('IN_TRANSIT', $order->fresh()->status);

        $this->actingAs($admin)
            ->post(route('delivery.status', $order), ['status' => 'DELIVERED'])
            ->assertRedirect();
        $this->assertSame('DELIVERED', $order->fresh()->status);

        $this->actingAs($admin)
            ->post(route('delivery.status', $order), [
                'status' => 'RETURNED',
                'reason' => 'Barang cacat saat diterima pelanggan.',
            ])
            ->assertRedirect();

        $returned = $order->fresh();
        $this->assertSame('RETURNED', $returned->status);
        $this->assertSame($afterDispatch + 2, $stock());
        $this->assertStringContainsString('Bongkar di gudang belakang.', (string) $returned->notes);
        $this->assertStringContainsString('[RETUR] Barang cacat saat diterima pelanggan.', (string) $returned->notes);
        $this->assertDatabaseHas('inventory_ledger', [
            'reference_type' => 'delivery_orders',
            'reference_id' => $order->id,
            'transaction_type' => 'DISPATCH_RETURN',
            'qty_in' => 2,
        ]);

        $this->actingAs($admin)
            ->get(route('delivery.index'))
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('deliveries.0.status', 'RETURNED')
                ->where('deliveries.0.notes', 'Bongkar di gudang belakang.')
                ->where('deliveries.0.return_reason', 'Barang cacat saat diterima pelanggan.'));

        $cancelOrder = $this->createDelivery([
            'destination_address' => 'Jl. Sukajadi No. 7, Bandung',
        ]);
        $beforeCancel = $stock();
        $this->actingAs($admin)
            ->post(route('delivery.cancel', $cancelOrder))
            ->assertRedirect();
        $this->assertSame('CANCELLED', $cancelOrder->fresh()->status);
        $this->assertSame($beforeCancel + 2, $stock());
        $this->assertDatabaseHas('inventory_ledger', [
            'reference_type' => 'delivery_orders',
            'reference_id' => $cancelOrder->id,
            'transaction_type' => 'DISPATCH_CANCEL',
            'qty_in' => 2,
        ]);
    }

    public function test_delivery_rejects_invalid_items_and_generates_clean_pdf(): void
    {
        $admin = $this->admin();
        $customer = Customer::where('is_active', true)->firstOrFail();
        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $parent = InventoryItem::where('name', 'Celana Chino Slim')->whereNull('parent_item_id')->firstOrFail();
        $raw = InventoryItem::where('sku', 'KAIN-101-HITAM')->firstOrFail();

        $this->actingAs($admin)->post(route('delivery.store'), [
            'customer_id' => $customer->id,
            'warehouse_id' => $warehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Test',
            'items' => [['item_id' => $parent->id, 'size' => '30', 'qty' => 1]],
        ])->assertSessionHasErrors('items');

        $this->actingAs($admin)->post(route('delivery.store'), [
            'customer_id' => $customer->id,
            'warehouse_id' => $warehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Test',
            'items' => [['item_id' => $raw->id, 'size' => null, 'qty' => 1]],
        ])->assertSessionHasErrors('items');

        $this->assertSame(0, DeliveryOrder::count());

        $order = $this->createDelivery();
        $signedUrl = URL::temporarySignedRoute('delivery.pdf', now()->addMinutes(10), [
            'deliveryOrder' => $order->id,
        ]);
        $pdf = $this->actingAs($admin)->get($signedUrl);
        $pdf->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $pdf->headers->get('content-type'));
        $this->assertStringContainsString(
            'surat-jalan-'.str_replace('/', '-', $order->do_number).'.pdf',
            (string) $pdf->headers->get('content-disposition')
        );
        $this->assertStringStartsWith('%PDF', (string) $pdf->getContent());
    }
}
