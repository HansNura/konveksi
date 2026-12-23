<?php

namespace Tests\Feature;

use App\Models\GoodsReceipt;
use App\Models\InventoryLedger;
use App\Models\ItemLot;
use App\Models\ItemVendorHistory;
use App\Models\PurchaseOrder;
use Database\Seeders\InitialSetupSeeder;
use Database\Seeders\InventoryDummySeeder;
use Database\Seeders\PurchaseOrderDummySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PurchaseOrderDummySeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
        $this->seed(InventoryDummySeeder::class);
        $this->seed(PurchaseOrderDummySeeder::class);
    }

    public function test_dummy_purchase_orders_match_inventory_and_receipts(): void
    {
        $threshold = (float) config('konveksi.po_approval_threshold');

        $this->assertSame(12, PurchaseOrder::count());
        $this->assertSame(8, GoodsReceipt::count());
        $this->assertSame([
            'APPROVED' => 1,
            'CANCELLED' => 1,
            'COMPLETED' => 5,
            'ORDERED' => 1,
            'PARTIALLY_RECEIVED' => 2,
            'PENDING_APPROVAL' => 1,
            'REJECTED' => 1,
        ], PurchaseOrder::all()->countBy('status')->sortKeys()->all());

        $orders = PurchaseOrder::with(['items.item.category', 'receipts.items.lot', 'approver'])->get();
        foreach ($orders as $po) {
            $this->assertSame(
                round((float) $po->items->sum('subtotal'), 2),
                round((float) $po->total_amount, 2),
                "Total PO {$po->po_number} tidak cocok dengan subtotal item."
            );
            $this->assertSame(
                (float) $po->total_amount >= $threshold,
                (bool) $po->requires_approval,
                "Flag approval PO {$po->po_number} tidak cocok dengan ambang."
            );

            foreach ($po->items as $item) {
                $this->assertSame('BAHAN_BAKU', $item->item->category->group_type);
                $this->assertFalse($item->item->variants()->exists());
                $this->assertSame($item->item->base_unit, $item->unit_name);
                $this->assertLessThanOrEqual((float) $item->ordered_qty, (float) $item->received_qty);
            }

            if (in_array($po->status, ['COMPLETED', 'PARTIALLY_RECEIVED'], true)) {
                $this->assertTrue($po->receipts->isNotEmpty());
                if ($po->requires_approval) {
                    $this->assertNotNull($po->approver);
                    $this->assertNotNull($po->approved_at);
                }
            } else {
                $this->assertTrue($po->receipts->isEmpty());
                $this->assertTrue($po->items->every(fn ($item) => (float) $item->received_qty === 0.0));
            }

            if ($po->status === 'COMPLETED') {
                $this->assertTrue($po->items->every(
                    fn ($item) => (float) $item->received_qty >= (float) $item->ordered_qty
                ));
            }

            if ($po->status === 'PARTIALLY_RECEIVED') {
                $this->assertTrue($po->items->contains(
                    fn ($item) => (float) $item->received_qty < (float) $item->ordered_qty
                ));
            }
        }

        $goodsReceiptLedger = InventoryLedger::where('transaction_type', 'GOODS_RECEIPT')->get();
        $this->assertCount(21, $goodsReceiptLedger);
        $this->assertTrue($goodsReceiptLedger->every(
            fn ($row) => $row->reference_type === 'goods_receipts'
                && $row->reference_id > 0
                && $row->lot_id !== null
                && str_starts_with($row->reference_number, 'GR/')
        ));
        $this->assertSame(21, DB::table('goods_receipt_items')->count());
        $this->assertSame(21, ItemLot::count());
        $this->assertSame(21, ItemVendorHistory::count());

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

    public function test_seeder_is_idempotent_when_purchase_orders_exist(): void
    {
        $before = PurchaseOrder::count();

        $this->seed(PurchaseOrderDummySeeder::class);

        $this->assertSame($before, PurchaseOrder::count());
        $this->assertSame(8, GoodsReceipt::count());
    }
}
