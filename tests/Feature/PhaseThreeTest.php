<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\Division;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\ItemCategory;
use App\Models\JobRole;
use App\Models\Payroll;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Models\WorkSchedule;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PhaseThreeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_admin_can_create_employee_master_data(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post(route('employees.master.divisions.store'), [
            'code' => 'QA',
            'name' => 'Quality Assurance',
            'is_active' => true,
        ])->assertRedirect();

        $this->assertDatabaseHas('divisions', ['code' => 'QA']);
    }

    public function test_employee_master_delete_blocks_used_records(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $division = Division::whereHas('jobRoles')->firstOrFail();
        $jobRole = JobRole::whereHas('employees')->firstOrFail();
        $schedule = WorkSchedule::whereHas('employees')->firstOrFail();

        $this->actingAs($admin)
            ->delete(route('employees.master.divisions.destroy', $division))
            ->assertSessionHas('error');
        $this->actingAs($admin)
            ->delete(route('employees.master.job-roles.destroy', $jobRole))
            ->assertSessionHas('error');
        $this->actingAs($admin)
            ->delete(
                route('employees.master.work-schedules.destroy', $schedule),
            )
            ->assertSessionHas('error');

        $this->assertDatabaseHas('divisions', ['id' => $division->id]);
        $this->assertDatabaseHas('job_roles', ['id' => $jobRole->id]);
        $this->assertDatabaseHas('work_schedules', ['id' => $schedule->id]);
    }

    public function test_employee_master_can_delete_unused_records(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $division = Division::create([
            'code' => 'QA',
            'name' => 'Quality Assurance',
            'is_active' => true,
        ]);
        $jobRole = JobRole::create([
            'name' => 'QA Inspector',
            'division_id' => $division->id,
            'position_level' => 'STAFF',
            'is_active' => true,
        ]);
        $schedule = WorkSchedule::create([
            'name' => 'Shift QA',
            'standard_in_time' => '08:00',
            'standard_out_time' => '17:00',
            'grace_period_minutes' => 10,
            'late_tier1_minutes' => 30,
            'active_days' => [1, 2, 3, 4, 5],
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->delete(route('employees.master.job-roles.destroy', $jobRole))
            ->assertSessionHas('success');
        $this->actingAs($admin)
            ->delete(
                route('employees.master.work-schedules.destroy', $schedule),
            )
            ->assertSessionHas('success');
        $this->actingAs($admin)
            ->delete(route('employees.master.divisions.destroy', $division))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('job_roles', ['id' => $jobRole->id]);
        $this->assertDatabaseMissing('work_schedules', [
            'id' => $schedule->id,
        ]);
        $this->assertDatabaseMissing('divisions', ['id' => $division->id]);
    }

    public function test_direksi_and_mandor_can_read_salary_levels_but_not_write(): void
    {
        $direksi = User::where('username', 'direksi')->firstOrFail();
        $mandor = User::where('username', 'mandor')->firstOrFail();

        $this->actingAs($direksi)->get(route('salary-levels.index'))->assertOk();
        $this->actingAs($mandor)->get(route('salary-levels.index'))->assertOk();
        $this->actingAs($mandor)->post(route('salary-levels.store'), [])->assertForbidden();
    }

    public function test_overtime_proposal_requires_approval_before_payroll(): void
    {
        $mandor = User::where('username', 'mandor')->firstOrFail();
        $adminAbsensi = User::where('username', 'admin_absensi')->firstOrFail();
        $employee = Employee::firstOrFail();

        $log = AttendanceLog::create([
            'employee_id' => $employee->id,
            'log_date' => now()->toDateString(),
            'presence_status' => 'HADIR',
            'overtime_hours' => 0,
        ]);

        $this->actingAs($mandor)->post(route('attendance.overtime.propose', $log), [
            'overtime_hours' => 2,
            'overtime_note' => 'Lembur packing',
        ])->assertRedirect();

        $this->assertSame('PROPOSED', $log->fresh()->overtime_status);

        $this->actingAs($adminAbsensi)->post(route('attendance.overtime.approve', $log), [
            'decision' => 'APPROVED',
        ])->assertRedirect();

        $this->assertSame('APPROVED', $log->fresh()->overtime_status);
    }

    public function test_admin_can_mark_approved_payroll_as_paid(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ])->assertRedirect();

        $payroll = Payroll::firstOrFail();
        $payroll->update(['status' => 'APPROVED']);

        $this->actingAs($admin)->post(route('payroll.paid', $payroll))->assertRedirect();

        $this->assertSame('PAID', $payroll->fresh()->status);
        $this->assertNotNull($payroll->fresh()->paid_at);
    }

    public function test_initial_stock_creates_ledger_and_po_can_be_cancelled(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $category = ItemCategory::firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();

        $this->actingAs($admin)->post(route('inventory.items.store'), [
            'sku' => 'TEST-INIT',
            'name' => 'Kain Uji',
            'category_id' => $category->id,
            'base_unit' => 'METER',
            'last_purchase_price' => 1000,
            'initial_qty' => 4,
            'warehouse_id' => $warehouse->id,
        ])->assertRedirect();

        $item = InventoryItem::where('sku', 'TEST-INIT')->firstOrFail();
        $this->assertDatabaseHas('inventory_ledger', [
            'item_id' => $item->id,
            'transaction_type' => 'INITIAL_BALANCE',
            'qty_in' => 4,
        ]);

        $vendor = Vendor::firstOrFail();
        $this->actingAs($admin)->post(route('purchasing.store'), [
            'vendor_id' => $vendor->id,
            'warehouse_id' => $warehouse->id,
            'order_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $item->id,
                'unit_name' => 'METER',
                'conversion_ratio' => 1,
                'qty' => 1,
                'unit_price' => 1000,
            ]],
        ])->assertRedirect();

        $po = PurchaseOrder::firstOrFail();
        $this->actingAs($admin)->post(route('purchasing.cancel', $po))->assertRedirect();
        $this->assertSame('CANCELLED', $po->fresh()->status);
    }

    public function test_mandor_can_open_overtime_page_and_admin_can_export_xlsx(): void
    {
        $mandor = User::where('username', 'mandor')->firstOrFail();
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($mandor)->get(route('attendance.overtime.index'))->assertOk();

        $response = $this->actingAs($admin)->get(route('inventory.export'));
        $response->assertOk();
        $this->assertStringContainsString(
            'spreadsheetml',
            (string) $response->headers->get('content-type')
        );
    }

    public function test_approved_payroll_can_download_zip_slips(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);

        $payroll = Payroll::firstOrFail();
        $payroll->update(['status' => 'APPROVED']);

        $response = $this->actingAs($admin)->get(route('payroll.slips.zip', $payroll));
        $response->assertOk();
        $this->assertStringContainsString(
            'zip',
            (string) $response->headers->get('content-type')
        );
    }

    public function test_payroll_infers_alpa_for_missing_workdays(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('is_active', true)->firstOrFail();
        $start = now()->subMonthNoOverflow()->startOfMonth();
        $end = $start->copy()->endOfMonth();

        AttendanceLog::where('employee_id', $employee->id)
            ->whereBetween('log_date', [$start->toDateString(), $end->toDateString()])
            ->delete();

        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => $start->toDateString(),
            'period_end' => $end->toDateString(),
        ])->assertRedirect();

        $this->assertTrue(
            AttendanceLog::where('employee_id', $employee->id)
                ->whereBetween('log_date', [$start->toDateString(), $end->toDateString()])
                ->where('presence_status', 'ALPA')
                ->where('is_inferred', true)
                ->exists()
        );
    }

    public function test_gudang_stock_opname_is_blind_count(): void
    {
        $gudang = User::where('username', 'gudang')->firstOrFail();

        $this->actingAs($gudang)->get(route('opname.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('showSystemStock', false)
                ->where('items.0.stocks', [])
            );
    }

    public function test_spk_starts_as_draft_and_can_be_released(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::firstOrFail();
        $item = InventoryItem::where('sku', 'JDI-001')->firstOrFail();

        $this->actingAs($admin)->post(route('spk.store'), [
            'model_name' => 'Uji Draft',
            'tailor_employee_id' => $employee->id,
            'issued_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $item->id,
                'size' => 'M',
                'target_pcs' => 1,
            ]],
        ])->assertRedirect();

        $spk = SpkProduction::firstOrFail();
        $this->assertSame('DRAFT', $spk->status);

        $this->actingAs($admin)->post(route('spk.release', $spk))->assertRedirect();
        $this->assertSame('RELEASED', $spk->fresh()->status);
    }
}
