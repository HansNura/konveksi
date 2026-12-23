<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\Payroll;
use App\Models\StockOpname;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use App\Services\AttendanceImportService;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class MvpHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_approved_payroll_cannot_be_rejected(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ])->assertRedirect();

        $payroll = Payroll::firstOrFail();
        $this->actingAs($admin)->post(route('payroll.submit', $payroll))->assertRedirect();

        $this->withSession(['auth.password_confirmed_at' => time()])
            ->actingAs($direksi)
            ->post(route('payroll.approve', $payroll))
            ->assertRedirect();

        $this->assertSame('APPROVED', $payroll->fresh()->status);

        $this->withSession(['auth.password_confirmed_at' => time()])
            ->actingAs($direksi)
            ->from(route('payroll.show', $payroll))
            ->post(route('payroll.reject', $payroll), [
                'rejection_notes' => 'Tidak boleh.',
            ])
            ->assertSessionHasErrors('status');

        $this->assertSame('APPROVED', $payroll->fresh()->status);
    }

    public function test_reimport_keeps_manual_attendance_correction(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::firstOrFail();
        $pin = 'PIN-'.uniqid();
        $employee->update(['fingerprint_pin' => $pin]);

        $log = AttendanceLog::create([
            'employee_id' => $employee->id,
            'log_date' => '2026-12-01',
            'presence_status' => 'IZIN',
            'presence_source' => 'MANUAL',
            'penalty_points' => 2,
        ]);

        $path = tempnam(sys_get_temp_dir(), 'presensi').'.csv';
        file_put_contents($path, "PIN,Datetime\n{$pin},2026-12-01 08:00:00\n");

        app(AttendanceImportService::class)->import(
            $path,
            'csv',
            [
                'pin_column' => 'PIN',
                'datetime_column' => 'Datetime',
                'status_column' => 'Status',
                'date_format' => 'auto',
            ],
            'presensi.csv',
            $admin->id
        );
        unlink($path);

        $fresh = $log->fresh();
        $this->assertSame('IZIN', $fresh->presence_status);
        $this->assertSame('MANUAL', $fresh->presence_source);
        $this->assertNotNull($fresh->scan_out);
    }

    public function test_machine_profile_can_be_saved_and_used(): void
    {
        $adminAbsensi = User::where('username', 'admin_absensi')->firstOrFail();

        $this->actingAs($adminAbsensi)->post(
            route('attendance.import.profiles.store'),
            [
                'name' => 'Preset Uji',
                'pin_column' => 'user_id',
                'datetime_column' => 'scan_time',
                'status_column' => 'status',
                'date_format' => 'auto',
            ]
        )->assertRedirect();

        $this->assertDatabaseHas('attendance_machine_profiles', [
            'name' => 'Preset Uji',
            'pin_column' => 'user_id',
        ]);
    }

    public function test_inventory_sends_flat_transfer_warehouse_names(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $from = Warehouse::where('code', 'KAIN')->firstOrFail();
        $to = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();

        WarehouseTransfer::create([
            'transfer_number' => 'TRF/TEST/0001',
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'transfer_date' => now()->toDateString(),
            'status' => 'COMPLETED',
            'idempotency_key' => 'test-transfer-props',
            'created_by' => $admin->id,
        ]);

        $this->actingAs($admin)
            ->get(route('inventory.transfers'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Transfers')
                ->where('transfers.0.from_warehouse', $from->name)
                ->where('transfers.0.to_warehouse', $to->name));
    }

    public function test_inventory_and_unified_purchasing_pages_render(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)
            ->get(route('inventory.movements'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Movements')
                ->has('ledger'));

        $this->actingAs($admin)
            ->get(route('purchasing.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Purchasing/Index')
                ->has('orders')
                ->has('items')
                ->has('warehouses')
                ->where('canReceive', true));

        $this->actingAs($admin)
            ->get(route('purchasing.receipts'))
            ->assertRedirect(route('purchasing.index'));
    }

    public function test_opname_row_with_difference_requires_reason(): void
    {
        $adminGudang = User::where('username', 'admin_gudang')->firstOrFail();
        $item = InventoryItem::firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();

        $this->actingAs($adminGudang)->post(route('opname.store'), [
            'warehouse_id' => $warehouse->id,
            'opname_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $item->id,
                'physical_stock_qty' => 999999,
                'reason' => '',
            ]],
        ])->assertSessionHasErrors('items');

        $this->assertSame(0, StockOpname::count());
    }
}
