<?php

namespace Tests\Feature;

use App\Models\DeliveryOrder;
use App\Models\InventoryLedger;
use App\Models\User;
use Database\Seeders\DeliveryDummySeeder;
use Database\Seeders\InitialSetupSeeder;
use Database\Seeders\InventoryDummySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DeliveryDummySeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
        $this->seed(InventoryDummySeeder::class);
        $this->seed(DeliveryDummySeeder::class);
    }

    public function test_dummy_deliveries_match_finished_goods_stock_and_ledger(): void
    {
        $this->assertSame(12, DeliveryOrder::count());
        $this->assertSame([
            'CANCELLED' => 2,
            'DELIVERED' => 4,
            'IN_TRANSIT' => 2,
            'PREPARED' => 2,
            'RETURNED' => 2,
        ], DeliveryOrder::all()->countBy('status')->sortKeys()->all());

        $orders = DeliveryOrder::with(['items.item.category', 'customer'])->get();
        foreach ($orders as $order) {
            $this->assertTrue((bool) $order->customer?->is_active);
            $this->assertTrue($order->items->isNotEmpty());
            foreach ($order->items as $item) {
                $this->assertSame('BARANG_JADI', $item->item->category->group_type);
                $this->assertFalse($item->item->variants()->exists());
                $this->assertSame('PCS', $item->unit_name);
                $this->assertGreaterThan(0, (float) $item->shipped_qty);
            }
            if ($order->status === 'RETURNED') {
                $this->assertStringContainsString('[RETUR]', (string) $order->notes);
            }
            if (in_array($order->status, ['CANCELLED', 'RETURNED'], true)) {
                $this->assertTrue($order->updated_at->gte($order->created_at));
            }
        }

        $itemLines = $orders->sum(fn (DeliveryOrder $order) => $order->items->count());
        $returnLines = $orders->where('status', 'RETURNED')->sum(fn (DeliveryOrder $order) => $order->items->count());
        $cancelLines = $orders->where('status', 'CANCELLED')->sum(fn (DeliveryOrder $order) => $order->items->count());

        $deliveryIds = $orders->pluck('id');
        $dispatchLedger = InventoryLedger::where('transaction_type', 'DISPATCH_OUT')
            ->where('reference_type', 'delivery_orders')
            ->whereIn('reference_id', $deliveryIds);
        $returnLedger = InventoryLedger::where('transaction_type', 'DISPATCH_RETURN')
            ->where('reference_type', 'delivery_orders')
            ->whereIn('reference_id', $deliveryIds);
        $cancelLedger = InventoryLedger::where('transaction_type', 'DISPATCH_CANCEL')
            ->where('reference_type', 'delivery_orders')
            ->whereIn('reference_id', $deliveryIds);

        $this->assertSame($itemLines, (clone $dispatchLedger)->count());
        $this->assertSame($returnLines, (clone $returnLedger)->count());
        $this->assertSame($cancelLines, (clone $cancelLedger)->count());

        $this->assertTrue(
            InventoryLedger::where('reference_type', 'delivery_orders')
                ->whereIn('reference_id', $deliveryIds)
                ->get()
                ->every(fn ($row) => $row->reference_id > 0 && $row->balance_after >= 0)
        );

        $stockMismatch = DB::selectOne('select count(*) as c from (
            select s.warehouse_id, s.item_id, s.qty,
              (select l.balance_after from inventory_ledger l
               where l.warehouse_id = s.warehouse_id and l.item_id = s.item_id
               order by l.created_at desc, l.id desc limit 1) as bal
            from inventory_stocks s
            where s.qty <> 0
        ) t where t.bal is null or abs(t.qty - t.bal) > 0.001')->c;
        $this->assertSame(0, $stockMismatch);
    }

    public function test_dummy_delivery_page_renders_and_seeder_is_idempotent(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $ledgerCount = InventoryLedger::count();

        $this->actingAs($admin)
            ->get(route('delivery.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Delivery/Index')
                ->has('deliveries', 12)
                ->where('deliveries', fn ($deliveries) => collect($deliveries)->contains('status', 'RETURNED')
                    && collect($deliveries)->contains('status', 'IN_TRANSIT')
                    && collect($deliveries)->contains(fn ($delivery) => ! empty($delivery['return_reason']))));

        $this->seed(DeliveryDummySeeder::class);

        $this->assertSame(12, DeliveryOrder::count());
        $this->assertSame($ledgerCount, InventoryLedger::count());
    }
}
