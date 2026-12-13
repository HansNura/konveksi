<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\SpkProduction;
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

    public function test_locked_attendance_cannot_approve_overtime(): void
    {
        $adminAbsensi = User::where('username', 'admin_absensi')->firstOrFail();
        $log = AttendanceLog::create([
            'employee_id' => Employee::firstOrFail()->id,
            'log_date' => now()->toDateString(),
            'presence_status' => 'HADIR',
            'overtime_status' => 'PROPOSED',
            'overtime_hours' => 2,
            'is_locked' => true,
        ]);

        $this->actingAs($adminAbsensi)
            ->post(route('attendance.overtime.approve', $log), [
                'decision' => 'APPROVED',
            ])
            ->assertSessionHasErrors('attendance');

        $this->assertSame('PROPOSED', $log->fresh()->overtime_status);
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

    public function test_spk_reject_is_not_added_to_finished_goods_stock(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $gudang = User::where('username', 'gudang')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $kemeja = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $jadi = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();

        $this->actingAs($admin)->post('/spk', [
            'model_name' => 'Kemeja Reject Test',
            'tailor_employee_id' => $employee->id,
            'issued_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $kemeja->id,
                'size' => 'M',
                'target_pcs' => 5,
            ]],
        ])->assertRedirect();

        $spk = SpkProduction::firstOrFail();
        $this->actingAs($admin)->post(route('spk.release', $spk))->assertRedirect();

        $before = (float) InventoryStock::where('warehouse_id', $jadi->id)
            ->where('item_id', $kemeja->id)
            ->value('qty');

        $this->actingAs($gudang)->post(route('spk.output', $spk), [
            'spk_item_id' => $spk->items()->firstOrFail()->id,
            'warehouse_id' => $jadi->id,
            'operation' => 'JAHIT',
            'qty_good' => 2,
            'qty_reject' => 3,
        ])->assertRedirect();

        $after = (float) InventoryStock::where('warehouse_id', $jadi->id)
            ->where('item_id', $kemeja->id)
            ->value('qty');

        $this->assertSame($before + 2, $after);
    }

    public function test_admin_can_override_stock_for_emergency_issue(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $kemeja = InventoryItem::where('sku', 'JDI-001')->firstOrFail();
        $kain = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $kainWarehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $stock = InventoryStock::where('warehouse_id', $kainWarehouse->id)
            ->where('item_id', $kain->id)
            ->firstOrFail();

        $this->actingAs($admin)->post('/spk', [
            'model_name' => 'Kemeja Override Test',
            'tailor_employee_id' => $employee->id,
            'issued_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $kemeja->id,
                'size' => 'M',
                'target_pcs' => 5,
            ]],
        ])->assertRedirect();

        $spk = SpkProduction::firstOrFail();
        $this->actingAs($admin)->post(route('spk.release', $spk))->assertRedirect();

        $qty = (float) $stock->qty + 5;

        $this->actingAs($admin)->post(route('spk.material', $spk), [
            'item_id' => $kain->id,
            'warehouse_id' => $kainWarehouse->id,
            'qty' => $qty,
            'override_stock' => true,
            'override_reason' => 'Fisik sudah diterima, GR belum diinput.',
        ])->assertRedirect();

        $this->assertSame(-5.0, (float) $stock->fresh()->qty);
        $this->assertDatabaseHas('audit_trail_logs', [
            'action' => 'STOCK_OVERRIDE',
            'module' => 'SPK',
            'record_id' => (string) $spk->id,
        ]);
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

    public function test_split_inventory_and_purchasing_pages_render(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)
            ->get(route('inventory.movements'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Inventory/Movements')
                ->has('ledger'));

        $this->actingAs($admin)
            ->get(route('purchasing.receipts'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Purchasing/Receipts')
                ->has('orders')
                ->has('receipts'));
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
