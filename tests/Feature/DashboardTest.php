<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\DeliveryOrderItem;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\PurchaseOrder;
use App\Models\StockOpname;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_admin_dashboard_contains_operational_summary(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $vendor = Vendor::firstOrFail();
        $customer = Customer::firstOrFail();
        $kainWarehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $aksesorisWarehouse = Warehouse::where('code', 'AKSESORIS')->firstOrFail();
        $kain = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        InventoryStock::where('warehouse_id', $kainWarehouse->id)
            ->where('item_id', $kain->id)
            ->update(['qty' => 50, 'avg_cost' => 40000]);

        InventoryStock::create([
            'warehouse_id' => $aksesorisWarehouse->id,
            'item_id' => $kain->id,
            'qty' => 0,
            'avg_cost' => 40000,
        ]);

        PurchaseOrder::create([
            'po_number' => 'PO/TEST/0001',
            'vendor_id' => $vendor->id,
            'order_date' => now()->toDateString(),
            'expected_delivery_date' => now()->subDay()->toDateString(),
            'status' => 'ORDERED',
            'total_amount' => 1000000,
            'created_by' => $admin->id,
        ]);

        PurchaseOrder::create([
            'po_number' => 'PO/TEST/0002',
            'vendor_id' => $vendor->id,
            'order_date' => now()->toDateString(),
            'status' => 'PENDING_APPROVAL',
            'total_amount' => 250000,
            'requires_approval' => true,
            'created_by' => $admin->id,
        ]);

        $prepared = DeliveryOrder::create([
            'do_number' => 'SJ/TEST/0001',
            'customer_id' => $customer->id,
            'warehouse_id' => $aksesorisWarehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Bandung',
            'status' => 'PREPARED',
            'created_by' => $admin->id,
        ]);

        DeliveryOrderItem::create([
            'delivery_order_id' => $prepared->id,
            'item_id' => InventoryItem::where('sku', 'JDI-001')->firstOrFail()->id,
            'size' => 'M',
            'shipped_qty' => 5,
            'unit_name' => 'PCS',
        ]);

        DeliveryOrder::create([
            'do_number' => 'SJ/TEST/0002',
            'customer_id' => $customer->id,
            'warehouse_id' => $aksesorisWarehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Bandung',
            'status' => 'DELIVERED',
            'created_by' => $admin->id,
        ]);

        StockOpname::create([
            'opname_number' => 'OPN/TEST/0001',
            'warehouse_id' => $kainWarehouse->id,
            'opname_date' => now()->toDateString(),
            'status' => 'WAITING_APPROVAL',
            'is_blind_count' => true,
            'total_discrepancy_valuation' => 15000,
            'conducted_by' => $admin->id,
        ]);

        $this->actingAs($admin)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('can_view_inventory', true)
                ->where('can_view_purchasing', true)
                ->where('can_view_delivery', true)
                ->where('can_view_opname', true)
                ->where('can_view_payroll', true)
                ->where('can_view_payroll_analytics', false)
                ->where('can_view_financials', true)
                ->where('can_view_attendance', true)
                ->where('can_view_cash_advances', true)
                ->where('can_view_audit', true)
                ->where('stats.active_skus', 4)
                ->where('stats.low_stock', 1)
                ->where('stats.active_po', 1)
                ->where('stats.pending_po_approval', 1)
                ->where('stats.overdue_po', 1)
                ->where('stats.active_deliveries', 1)
                ->where('stats.delivered_this_month', 1)
                ->where('stats.pending_opname', 1)
                ->where('low_stock.0.sku', 'KAIN-001')
                ->where('warehouses', function ($warehouses) {
                    $rows = collect($warehouses);
                    $kain = $rows->firstWhere('type', 'KAIN');
                    $aksesoris = $rows->firstWhere('type', 'AKSESORIS');

                    return $kain['items'] === 2
                        && $kain['low_stock'] === 1
                        && $kain['value'] > 0
                        && $aksesoris['items'] === 1
                        && $aksesoris['low_stock'] === 0;
                })
                ->where('recent_documents', function ($documents) {
                    $docs = collect($documents);

                    return $docs->contains(fn ($document) => $document['type'] === 'PO'
                            && $document['status'] === 'ORDERED')
                        && $docs->contains(fn ($document) => $document['type'] === 'SJ'
                            && $document['status'] === 'PREPARED'
                            && (float) ($document['quantity'] ?? 0) === 5.0)
                        && $docs->contains(fn ($document) => $document['type'] === 'OPN'
                            && $document['status'] === 'WAITING_APPROVAL');
                })
                ->where('stats.stock_value', function ($value) {
                    return (float) $value > 0;
                })
            );
    }

    public function test_gudang_dashboard_hides_financial_payroll_and_audit_data(): void
    {
        $gudang = User::where('username', 'gudang')->firstOrFail();

        $this->actingAs($gudang)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('can_view_inventory', true)
                ->where('can_view_purchasing', true)
                ->where('can_view_delivery', true)
                ->where('can_view_opname', true)
                ->where('can_view_financials', false)
                ->where('can_view_payroll', false)
                ->where('can_view_payroll_analytics', false)
                ->where('can_view_cash_advances', false)
                ->where('can_view_audit', false)
                ->where('can_view_attendance', false)
                ->where('stats.stock_value', 0)
                ->where('latest_payroll', null)
                ->where('payroll_trend', [])
                ->where('recent_activity', [])
                ->where('warehouses', function ($warehouses) {
                    return collect($warehouses)->every(
                        fn ($warehouse) => $warehouse['value'] === 0
                    );
                })
            );
    }

    public function test_mandor_dashboard_shows_attendance_summary_without_inventory_data(): void
    {
        $mandor = User::where('username', 'mandor')->firstOrFail();
        $employees = Employee::orderBy('id')->take(2)->get();

        AttendanceLog::create([
            'employee_id' => $employees[0]->id,
            'log_date' => now()->toDateString(),
            'presence_status' => 'HADIR',
            'punctuality_status' => 'TEPAT_WAKTU',
        ]);

        AttendanceLog::create([
            'employee_id' => $employees[1]->id,
            'log_date' => now()->toDateString(),
            'presence_status' => 'ALPA',
        ]);

        $this->actingAs($mandor)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('can_view_inventory', false)
                ->where('can_view_payroll', false)
                ->where('can_view_audit', false)
                ->where('can_view_attendance', true)
                ->where('warehouses', [])
                ->where('low_stock', [])
                ->where('recent_documents', [])
                ->where('attendance_latest.date', now()->toDateString())
                ->where('attendance_latest.total', 2)
                ->where('attendance_latest.present', 1)
                ->where('attendance_latest.absent', 1)
            );
    }

    public function test_direksi_dashboard_exposes_payroll_analytics_and_division_breakdown(): void
    {
        $direksi = User::where('username', 'direksi')->firstOrFail();
        $employee = Employee::firstOrFail();

        $payroll = Payroll::create([
            'payroll_number' => 'PR/TEST/0001',
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->toDateString(),
            'total_employees' => 1,
            'total_gross_amount' => 100000,
            'total_deduction_amount' => 0,
            'total_net_amount' => 100000,
            'status' => 'DRAFT',
        ]);

        PayrollItem::create([
            'payroll_id' => $payroll->id,
            'employee_id' => $employee->id,
            'salary_level_code_snapshot' => 'L1',
            'employment_status_snapshot' => 'TRAINING',
            'piece_rate_pcs' => 10,
            'piece_rate_amount' => 50000,
            'net_salary' => 100000,
            'take_home_pay' => 100000,
        ]);

        $this->actingAs($direksi)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('can_view_payroll_analytics', true)
                ->where('can_view_payroll', true)
                ->where('can_view_audit', true)
                ->where('piece_rate_pcs', 10)
                ->where('piece_rate_total', function ($value) {
                    return (float) $value === 50000.0;
                })
                ->where('latest_payroll.number', 'PR/TEST/0001')
                ->where('latest_payroll.status', 'DRAFT')
                ->where('payroll_by_division', function ($rows) use ($employee) {
                    return collect($rows)->contains(fn ($row) => $row['division'] === $employee->jobRole->division->name
                        && $row['employees'] === 1
                        && (float) $row['net'] === 100000.0);
                })
                ->where('payroll_trend', function ($rows) {
                    return collect($rows)->count() === 1
                        && $rows[0]['period_start'] === now()->startOfMonth()->toDateString()
                        && (float) $rows[0]['gross'] === 100000.0;
                })
            );
    }
}
