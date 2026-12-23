<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PurchasingUnifiedTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_unified_page_combines_orders_and_receipts_after_partial_receive(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();
        $vendor = Vendor::where('is_active', true)->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $this->actingAs($admin)->post(route('purchasing.store'), [
            'vendor_id' => $vendor->id,
            'warehouse_id' => $warehouse->id,
            'order_date' => now()->toDateString(),
            'expected_delivery_date' => now()->addDays(5)->toDateString(),
            'items' => [[
                'item_id' => $item->id,
                'unit_name' => 'ROLL',
                'conversion_ratio' => 100,
                'qty' => 100,
                'unit_price' => 60000,
            ]],
        ])->assertRedirect();

        $po = PurchaseOrder::firstOrFail();
        $this->actingAs($direksi)->post(route('purchasing.approve', $po))->assertRedirect();
        $this->actingAs($admin)->post(route('purchasing.receive', $po), [
            'warehouse_id' => $warehouse->id,
            'receipt_date' => now()->toDateString(),
            'delivery_note_ref' => 'SJ-TEST-01',
            'items' => [[
                'po_item_id' => $po->items()->firstOrFail()->id,
                'received_qty' => 40,
                'defect_qty' => 5,
                'lot_number' => 'LOT-TEST',
            ]],
        ])->assertRedirect();

        $this->actingAs($admin)
            ->get(route('purchasing.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Purchasing/Index')
                ->where('canReceive', true)
                ->where('orders.0.number', $po->po_number)
                ->where('orders.0.status', 'PARTIALLY_RECEIVED')
                ->where('orders.0.receipt_count', 1)
                ->where('orders.0.receipts.0.gr_number', fn ($value) => str_starts_with($value, 'GR/'))
                ->where('orders.0.receipts.0.delivery_note_ref', 'SJ-TEST-01')
                ->where('orders.0.receipts.0.items.0.received_qty', 40)
                ->where('orders.0.receipts.0.items.0.defect_qty', 5)
                ->where('orders.0.receipts.0.items.0.lot_number', 'LOT-TEST')
                ->where('orders.0.receipts.0.items.0.base_qty', 3500)
                ->where('orders.0.items.0.received_qty', 40)
                ->where('orders.0.items.0.remaining_qty', 60)
                ->where('orders.0.progress_percent', 40)
                ->where('orders.0.pdf_url', fn ($url) => str_contains($url, '/purchasing/'.$po->id.'/pdf'))
                ->has('warehouses', 3)
                ->where('warehouses', fn ($value) => collect($value)->contains('name', 'Gudang Kain')));
    }

    public function test_previews_and_exports_po_with_receipt_information(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $vendor = Vendor::where('is_active', true)->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();

        $this->actingAs($admin)->post(route('purchasing.store'), [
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
        $signedUrl = URL::temporarySignedRoute('purchasing.pdf', now()->addMinutes(10), [
            'purchaseOrder' => $po->id,
        ]);
        $pdf = $this->actingAs($admin)->get($signedUrl);
        $pdf->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $pdf->headers->get('content-type'));
        $this->assertStringStartsWith('%PDF', (string) $pdf->getContent());

        $export = $this->actingAs($admin)->get(route('purchasing.export'));
        $export->assertOk();
        $this->assertStringContainsString('spreadsheetml', (string) $export->headers->get('content-type'));
    }
}
