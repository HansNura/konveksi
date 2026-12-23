<?php

namespace Tests\Feature;

use App\Models\AuditTrailLog;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StockCorrectionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_manual_stock_correction_requires_valid_password_and_writes_ledger_and_audit(): void
    {
        $adminGudang = User::where('username', 'admin_gudang')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $stock = InventoryStock::where('warehouse_id', $warehouse->id)
            ->where('item_id', $item->id)
            ->firstOrFail();
        $before = (float) $stock->qty;

        $this->actingAs($adminGudang)
            ->post(route('inventory.warehouses.correct', $warehouse->public_token), [
                'item_id' => $item->id,
                'new_qty' => $before - 6,
                'reason' => 'KOREKSI',
                'notes' => 'Salah hitung saat hitung fisik',
                'password' => 'salah-password',
            ])
            ->assertSessionHasErrors('password');

        $this->assertSame($before, (float) $stock->fresh()->qty);
        $this->assertFalse(
            AuditTrailLog::where('module', 'INVENTORY')
                ->where('record_id', (string) $item->id)
                ->where('action', 'UPDATE')
                ->exists()
        );

        $this->actingAs($adminGudang)
            ->post(route('inventory.warehouses.correct', $warehouse->public_token), [
                'item_id' => $item->id,
                'new_qty' => $before - 6,
                'reason' => 'KOREKSI',
                'notes' => 'Salah hitung saat hitung fisik',
                'password' => 'password',
            ])
            ->assertRedirect();

        $this->assertSame($before - 6, (float) $stock->fresh()->qty);
        $this->assertDatabaseHas('inventory_ledger', [
            'item_id' => $item->id,
            'warehouse_id' => $warehouse->id,
            'transaction_type' => 'MANUAL_CORRECTION',
            'qty_out' => 6,
            'balance_after' => $before - 6,
        ]);
        $this->assertTrue(
            AuditTrailLog::where('module', 'INVENTORY')
                ->where('record_id', (string) $item->id)
                ->where('action', 'UPDATE')
                ->exists()
        );
    }

    public function test_manual_stock_correction_forbidden_for_role_gudang(): void
    {
        $gudang = User::where('username', 'gudang')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $this->actingAs($gudang)
            ->post(route('inventory.warehouses.correct', $warehouse->public_token), [
                'item_id' => $item->id,
                'new_qty' => 10,
                'reason' => 'KOREKSI',
                'notes' => 'Coba koreksi',
                'password' => 'password',
            ])
            ->assertForbidden();
    }
}
