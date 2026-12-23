<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class InventoryHistoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_movements_and_transfers_are_filtered_by_month(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $from = Warehouse::where('code', 'KAIN')->firstOrFail();
        $to = Warehouse::where('code', 'AKSESORIS')->firstOrFail();
        $month = now()->format('Y-m');
        $previousMonth = now()->subMonth()->format('Y-m');

        $this->createLedger($item, $from, $admin, 'MUT-CURRENT', now()->startOfMonth()->addDay());
        $this->createLedger(
            $item,
            $from,
            $admin,
            'MUT-PREVIOUS',
            now()->subMonth()->startOfMonth()->addDay()
        );
        $this->createTransfer($item, $from, $to, $admin, 'TRF-CURRENT', now()->startOfMonth()->addDay());
        $this->createTransfer(
            $item,
            $from,
            $to,
            $admin,
            'TRF-PREVIOUS',
            now()->subMonth()->startOfMonth()->addDay()
        );

        $this->actingAs($admin)
            ->get(route('inventory.movements', ['month' => $month]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Movements')
                ->where('month', $month)
                ->has('ledger', 1)
                ->where('ledger.0.reference', 'MUT-CURRENT'));

        $this->actingAs($admin)
            ->get(route('inventory.movements', ['month' => $previousMonth]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('month', $previousMonth)
                ->has('ledger', 1)
                ->where('ledger.0.reference', 'MUT-PREVIOUS'));

        $this->actingAs($admin)
            ->get(route('inventory.transfers', ['month' => $month]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Transfers')
                ->where('month', $month)
                ->has('transfers', 1)
                ->where('transfers.0.transfer_number', 'TRF-CURRENT')
                ->where('transfers.0.items_count', 1)
                ->where('transfers.0.items.0.sku', 'KAIN-001'));

        $this->actingAs($admin)
            ->get(route('inventory.transfers', ['month' => $previousMonth]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('month', $previousMonth)
                ->has('transfers', 1)
                ->where('transfers.0.transfer_number', 'TRF-PREVIOUS'));
    }

    public function test_movement_payload_exposes_detail_metadata_and_void_eligibility(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $month = now()->format('Y-m');

        $this->createLedger($item, $warehouse, $admin, 'MUT-DETAIL', now());
        $this->createLedger(
            $item,
            $warehouse,
            $admin,
            'MUT-REVERSAL',
            now()->addSecond(),
            'VOID_REVERSAL'
        );

        $this->actingAs($admin)
            ->get(route('inventory.movements', ['month' => $month]))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('ledger', 2)
                ->where('ledger.0.reference', 'MUT-REVERSAL')
                ->where('ledger.0.can_void', false)
                ->where('ledger.1.reference', 'MUT-DETAIL')
                ->where('ledger.1.sku', 'KAIN-001')
                ->where('ledger.1.created_by', $admin->name)
                ->where('ledger.1.unit_cost', 40000)
                ->where('ledger.1.value_delta', 400000)
                ->where('ledger.1.can_void', true)
                ->where('ledger.1.voided', false));
    }

    public function test_monthly_inventory_pdf_reports_can_be_previewed_and_downloaded(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $from = Warehouse::where('code', 'KAIN')->firstOrFail();
        $to = Warehouse::where('code', 'AKSESORIS')->firstOrFail();
        $month = now()->format('Y-m');

        $this->createLedger($item, $from, $admin, 'MUT-PDF', now()->startOfMonth()->addDay());
        $this->createTransfer($item, $from, $to, $admin, 'TRF-PDF', now()->startOfMonth()->addDay());

        foreach (['inventory.movements.pdf', 'inventory.transfers.pdf'] as $routeName) {
            $preview = $this->actingAs($admin)->get(route($routeName, [
                'month' => $month,
                'preview' => 1,
            ]));
            $preview->assertOk();
            $this->assertStringContainsString(
                'application/pdf',
                (string) $preview->headers->get('content-type')
            );
            $this->assertStringStartsWith('%PDF', $preview->getContent());

            $download = $this->actingAs($admin)->get(route($routeName, [
                'month' => $month,
            ]));
            $download->assertOk();
            $this->assertStringContainsString(
                'attachment',
                (string) $download->headers->get('content-disposition')
            );
        }

        $export = $this->actingAs($admin)->get(route('inventory.export', [
            'month' => $month,
        ]));
        $export->assertOk();
        $this->assertStringContainsString(
            'ledger-inventori-'.$month.'.xlsx',
            (string) $export->headers->get('content-disposition')
        );
    }

    private function createLedger(
        InventoryItem $item,
        Warehouse $warehouse,
        User $user,
        string $reference,
        $createdAt,
        string $type = 'GOODS_RECEIPT'
    ): InventoryLedger {
        return InventoryLedger::create([
            'item_id' => $item->id,
            'warehouse_id' => $warehouse->id,
            'transaction_type' => $type,
            'reference_type' => 'goods_receipts',
            'reference_id' => 0,
            'reference_number' => $reference,
            'qty_in' => 10,
            'qty_out' => 0,
            'balance_after' => 10,
            'unit_cost' => 40000,
            'value_delta' => 400000,
            'notes' => 'Test mutasi',
            'created_by' => $user->id,
            'created_at' => $createdAt,
        ]);
    }

    private function createTransfer(
        InventoryItem $item,
        Warehouse $from,
        Warehouse $to,
        User $user,
        string $number,
        $date
    ): WarehouseTransfer {
        $transfer = WarehouseTransfer::create([
            'transfer_number' => $number,
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'transfer_date' => $date->toDateString(),
            'status' => 'COMPLETED',
            'notes' => 'Test transfer',
            'idempotency_key' => 'test-'.$number,
            'created_by' => $user->id,
        ]);
        $transfer->items()->create([
            'item_id' => $item->id,
            'qty' => 2,
        ]);

        return $transfer;
    }

    public function test_transfer_form_lists_stock_bearing_root_items(): void
    {
        $response = $this->actingAs($this->admin())->get(route('inventory.transfers'));

        $response->assertOk();
        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Inventory/Transfers')
            ->where('items', fn ($items) => collect($items)->contains(
                fn ($item) => ($item['sku'] ?? null) === 'KAIN-001'
            )));
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
