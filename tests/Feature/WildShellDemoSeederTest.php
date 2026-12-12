<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\CashAdvance;
use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\Employee;
use App\Models\GoodsReceipt;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
use App\Models\StockOpname;
use App\Models\Vendor;
use Database\Seeders\WildShellDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WildShellDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeds_large_connected_wildshell_dataset(): void
    {
        $this->seed(WildShellDemoSeeder::class);

        $this->assertGreaterThanOrEqual(80, Employee::count());
        $this->assertGreaterThanOrEqual(95, InventoryItem::where('sku', 'like', 'WS-%')->count());
        $this->assertGreaterThanOrEqual(12, Vendor::where('code', 'like', 'VND-WS-%')->count());
        $this->assertGreaterThanOrEqual(15, Customer::where('code', 'like', 'CUST-WS-%')->count());
        $this->assertGreaterThanOrEqual(5000, AttendanceLog::count());
        $this->assertGreaterThanOrEqual(50, PurchaseOrder::count());
        $this->assertGreaterThanOrEqual(20, GoodsReceipt::count());
        $this->assertGreaterThanOrEqual(35, SpkProduction::count());
        $this->assertGreaterThanOrEqual(25, DeliveryOrder::count());
        $this->assertGreaterThanOrEqual(8, StockOpname::count());
        $this->assertGreaterThanOrEqual(20, CashAdvance::count());
        $this->assertGreaterThanOrEqual(2, Payroll::count());
        $this->assertGreaterThanOrEqual(100, PayrollItem::count());
        $this->assertGreaterThanOrEqual(2, Payroll::where('status', 'PAID')->count());
        $this->assertGreaterThanOrEqual(1, Payroll::where('status', 'SUBMITTED_FOR_APPROVAL')->count());

        $negative = InventoryStock::with(['item', 'warehouse'])->where('qty', '<', 0)->first();
        $this->assertNull(
            $negative,
            $negative
                ? "Stok negatif: {$negative->item?->sku} @ {$negative->warehouse?->code} = {$negative->qty}"
                : ''
        );

        $stock = InventoryStock::whereHas('item', fn ($query) => $query->where('sku', 'like', 'WS-%'))
            ->where('qty', '!=', 0)
            ->firstOrFail();
        $ledgerIn = (float) InventoryLedger::where('item_id', $stock->item_id)
            ->where('warehouse_id', $stock->warehouse_id)
            ->sum('qty_in');
        $ledgerOut = (float) InventoryLedger::where('item_id', $stock->item_id)
            ->where('warehouse_id', $stock->warehouse_id)
            ->sum('qty_out');

        $this->assertSame(
            round($ledgerIn - $ledgerOut, 2),
            round((float) $stock->qty, 2)
        );
    }

    public function test_seeder_is_idempotent(): void
    {
        $this->seed(WildShellDemoSeeder::class);

        $snapshot = [
            'employees' => Employee::count(),
            'items' => InventoryItem::count(),
            'po' => PurchaseOrder::count(),
            'gr' => GoodsReceipt::count(),
            'spk' => SpkProduction::count(),
            'delivery' => DeliveryOrder::count(),
            'opname' => StockOpname::count(),
            'payroll' => Payroll::count(),
            'attendance' => AttendanceLog::count(),
        ];

        $this->seed(WildShellDemoSeeder::class);

        $this->assertSame($snapshot['employees'], Employee::count());
        $this->assertSame($snapshot['items'], InventoryItem::count());
        $this->assertSame($snapshot['po'], PurchaseOrder::count());
        $this->assertSame($snapshot['gr'], GoodsReceipt::count());
        $this->assertSame($snapshot['spk'], SpkProduction::count());
        $this->assertSame($snapshot['delivery'], DeliveryOrder::count());
        $this->assertSame($snapshot['opname'], StockOpname::count());
        $this->assertSame($snapshot['payroll'], Payroll::count());
        $this->assertSame($snapshot['attendance'], AttendanceLog::count());
    }
}
