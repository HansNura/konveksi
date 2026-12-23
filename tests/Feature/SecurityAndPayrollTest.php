<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class SecurityAndPayrollTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_direksi_can_open_payroll_list_and_detail(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);

        $payroll = Payroll::firstOrFail();

        $this->actingAs($direksi)->get('/payroll')->assertOk();
        $this->actingAs($direksi)->get(route('payroll.show', $payroll))->assertOk();
    }

    public function test_payroll_url_uses_unpredictable_public_token(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);

        $payroll = Payroll::firstOrFail();

        $this->assertNotEmpty($payroll->public_token);
        $this->assertNotSame((string) $payroll->id, $payroll->public_token);
        $this->assertStringContainsString(
            '/payroll/'.$payroll->public_token,
            route('payroll.show', $payroll)
        );
        $this->actingAs($admin)
            ->get('/payroll/'.$payroll->id)
            ->assertNotFound();
        $this->actingAs($admin)
            ->get('/payroll/'.$payroll->public_token)
            ->assertOk();
    }

    public function test_payroll_detail_exposes_salary_breakdown_context(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);

        $payroll = Payroll::firstOrFail();

        $this->actingAs($admin)
            ->get(route('payroll.show', $payroll))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Payroll/Show')
                ->has('payroll.rates.attendance_allowance_daily')
                ->has('payroll.rates.overtime_rate_per_hour')
                ->has('payroll.rates.penalty_rupiah_per_point')
                ->has('payroll.items.0.employment_status')
                ->has('payroll.items.0.pay_scheme')
                ->has('payroll.items.0.overtime_hours')
                ->has('payroll.items.0.absence_days_effective')
                ->has('payroll.items.0.total_penalty_points')
                ->has('payroll.items.0.attendance.hadir_days')
                ->has('payroll.items.0.attendance.alpa_days')
                ->has('payroll.items.0.attendance.penalties'));
    }

    public function test_direksi_approval_requires_password_confirmation(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);
        $payroll = Payroll::firstOrFail();
        $this->actingAs($admin)->post(route('payroll.submit', $payroll));

        $this->from(route('payroll.show', $payroll))
            ->actingAs($direksi)
            ->post(route('payroll.approve', $payroll))
            ->assertRedirect(route('password.confirm'));

        $this->assertSame('SUBMITTED_FOR_APPROVAL', $payroll->fresh()->status);
    }

    public function test_password_confirmation_returns_to_payroll_and_allows_approval(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);
        $payroll = Payroll::firstOrFail();
        $this->actingAs($admin)->post(route('payroll.submit', $payroll));

        $this->from(route('payroll.show', $payroll))
            ->actingAs($direksi)
            ->post(route('payroll.approve', $payroll))
            ->assertRedirect(route('password.confirm'));

        $this->actingAs($direksi)
            ->post('/confirm-password', ['password' => 'password'])
            ->assertRedirect(route('payroll.show', $payroll));

        $this->actingAs($direksi)
            ->post(route('payroll.approve', $payroll))
            ->assertRedirect();

        $this->assertSame('APPROVED', $payroll->fresh()->status);
    }

    public function test_spk_routes_are_disabled(): void
    {
        $gudang = User::where('username', 'gudang')->firstOrFail();

        $this->actingAs($gudang)->get('/spk')->assertNotFound();
        $this->actingAs($gudang)->post('/spk', [
            'model_name' => 'Tanpa Izin',
            'issued_date' => now()->toDateString(),
            'items' => [[
                'item_id' => InventoryItem::firstOrFail()->id,
                'size' => 'M',
                'target_pcs' => 1,
            ]],
        ])->assertNotFound();
    }

    public function test_gudang_can_open_payroll_or_employees(): void
    {
        $gudang = User::where('username', 'gudang')->firstOrFail();

        $this->actingAs($gudang)->get('/payroll')->assertForbidden();
        $this->actingAs($gudang)->get('/employees')->assertForbidden();
    }

    public function test_generate_twice_reuses_existing_draft(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $payload = [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ];

        $this->actingAs($admin)->post('/payroll/generate', $payload)->assertRedirect();
        $this->actingAs($admin)->post('/payroll/generate', $payload)->assertRedirect();

        $this->assertSame(1, Payroll::count());
        $this->assertSame(8, Payroll::firstOrFail()->items()->count());
    }

    public function test_harian_scheme_uses_daily_rate_without_attendance_allowance(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $employee->update(['pay_scheme' => 'HARIAN', 'daily_rate' => 100000]);

        foreach ([1, 2] as $day) {
            AttendanceLog::create([
                'employee_id' => $employee->id,
                'log_date' => now()->startOfMonth()->addDays($day)->toDateString(),
                'presence_status' => 'HADIR',
                'punctuality_status' => 'TEPAT_WAKTU',
            ]);
        }

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ])->assertRedirect();

        $item = Payroll::firstOrFail()->items()->where('employee_id', $employee->id)->firstOrFail();

        $this->assertSame(200000.0, (float) $item->base_salary);
        $this->assertSame(0.0, (float) $item->daily_allowance_amount);
    }

    public function test_custom_point_override_replaces_absence_days(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP002')->firstOrFail();

        $logDate = now()->startOfMonth()->addDay()->toDateString();
        AttendanceLog::create([
            'employee_id' => $employee->id,
            'log_date' => $logDate,
            'presence_status' => 'ALPA',
            'absence_weight' => 1,
            'penalty_points' => 5,
            'custom_point_override' => 0.5,
            'custom_point_note' => 'Kompensasi setengah hari',
        ]);

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => $logDate,
            'period_end' => $logDate,
        ])->assertRedirect();

        $item = Payroll::firstOrFail()->items()->where('employee_id', $employee->id)->firstOrFail();

        $this->assertSame(0.5, (float) $item->absence_days_effective);
    }

    public function test_locked_attendance_cannot_be_changed_or_deleted(): void
    {
        $adminAbsensi = User::where('username', 'admin_absensi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $log = AttendanceLog::create([
            'employee_id' => $employee->id,
            'log_date' => now()->startOfMonth()->addDays(2)->toDateString(),
            'presence_status' => 'HADIR',
            'is_locked' => true,
        ]);

        $this->actingAs($adminAbsensi)
            ->post('/attendance', [
                'employee_id' => $employee->id,
                'log_date' => $log->log_date,
                'presence_status' => 'ALPA',
            ])
            ->assertSessionHasErrors('log_date');

        $this->assertSame('HADIR', $log->fresh()->presence_status);

        $this->actingAs($adminAbsensi)
            ->delete(route('attendance.destroy', $log))
            ->assertSessionHasErrors('attendance');

        $this->assertNotNull($log->fresh());
    }

    public function test_dinas_luar_counts_as_present_day(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP004')->firstOrFail();

        $logDate = now()->startOfMonth()->addDay()->toDateString();
        AttendanceLog::create([
            'employee_id' => $employee->id,
            'log_date' => $logDate,
            'presence_status' => 'DINAS_LUAR',
            'absence_weight' => 0,
        ]);

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => $logDate,
            'period_end' => $logDate,
        ])->assertRedirect();

        $item = Payroll::firstOrFail()->items()->where('employee_id', $employee->id)->firstOrFail();

        $this->assertSame(1, $item->attendance_days);
        $this->assertSame(10000.0, (float) $item->daily_allowance_amount);
    }

    public function test_delivery_return_only_restocks_once(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $customer = Customer::firstOrFail();
        $warehouse = Warehouse::where('code', 'BARANG_JADI')->firstOrFail();
        $item = InventoryItem::where('sku', 'JDI-001')->firstOrFail();

        $order = DeliveryOrder::create([
            'do_number' => 'SJ/TEST/0001',
            'customer_id' => $customer->id,
            'warehouse_id' => $warehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Test',
            'status' => 'IN_TRANSIT',
            'created_by' => $admin->id,
        ]);
        $order->items()->create([
            'item_id' => $item->id,
            'size' => 'M',
            'shipped_qty' => 5,
            'unit_name' => 'PCS',
        ]);

        $before = (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty');

        $this->actingAs($admin)->post(route('delivery.status', $order), [
            'status' => 'RETURNED',
            'reason' => 'Barang cacat saat diterima pelanggan.',
        ])->assertRedirect();
        $afterFirst = (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty');
        $this->assertSame($before + 5, $afterFirst);

        $this->actingAs($admin)
            ->post(route('delivery.status', $order), [
                'status' => 'RETURNED',
                'reason' => 'Barang cacat saat diterima pelanggan.',
            ])
            ->assertSessionHasErrors('status');

        $afterSecond = (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty');
        $this->assertSame($afterFirst, $afterSecond);
    }
}
