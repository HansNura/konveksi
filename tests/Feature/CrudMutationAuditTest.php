<?php

namespace Tests\Feature;

use App\Models\AttendanceMachineProfile;
use App\Models\Division;
use App\Models\DivisionAllowanceRate;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\JobRole;
use App\Models\Notification;
use App\Models\Payroll;
use App\Models\PieceRateRate;
use App\Models\PurchaseOrder;
use App\Models\SalaryLevel;
use App\Models\SalaryLevelHistory;
use App\Models\StockOpname;
use App\Models\UnmappedAttendanceLog;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Models\WorkCalendar;
use App\Models\WorkSchedule;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class CrudMutationAuditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_employee_and_hr_master_crud_routes_work(): void
    {
        $admin = $this->admin();
        $division = Division::firstOrFail();
        $role = JobRole::firstOrFail();
        $schedule = WorkSchedule::firstOrFail();
        $level = SalaryLevel::firstOrFail();

        $this->actingAs($admin)->post(route('employees.store'), [
            'nip' => 'EMP-AUDIT-1',
            'fingerprint_pin' => '990001',
            'full_name' => 'Pegawai Audit',
            'phone' => '081200009999',
            'job_role_id' => $role->id,
            'work_schedule_id' => $schedule->id,
            'salary_level_id' => $level->id,
            'employment_status' => 'TRAINING',
            'pay_scheme' => 'BULANAN',
            'individual_base_salary' => 1000000,
            'daily_rate' => 0,
            'hire_date' => '2026-12-01',
            'is_active' => true,
            'effective_date' => '2026-12-01',
            'notes' => 'Data audit',
        ])->assertRedirect();

        $employee = Employee::where('nip', 'EMP-AUDIT-1')->firstOrFail();
        $this->assertSame('Pegawai Audit', $employee->full_name);

        $this->actingAs($admin)->put(route('employees.update', $employee), [
            'nip' => 'EMP-AUDIT-1',
            'fingerprint_pin' => '990001',
            'full_name' => 'Pegawai Audit Revisi',
            'phone' => '081200009998',
            'job_role_id' => $role->id,
            'work_schedule_id' => $schedule->id,
            'salary_level_id' => SalaryLevel::where('code', 'UJICOBA')->firstOrFail()->id,
            'employment_status' => 'UJICOBA',
            'pay_scheme' => 'BULANAN',
            'individual_base_salary' => 1100000,
            'daily_rate' => 0,
            'hire_date' => '2026-12-01',
            'is_active' => true,
            'effective_date' => '2027-01-01',
            'notes' => 'Ubah status',
        ])->assertRedirect();
        $this->assertSame('Pegawai Audit Revisi', $employee->fresh()->full_name);

        $this->actingAs($admin)->delete(route('employees.destroy', $employee))->assertRedirect();
        $this->assertFalse((bool) $employee->fresh()->is_active);
        $this->assertNotNull($employee->fresh()->termination_date);

        $this->actingAs($admin)->post(route('employees.restore', $employee))->assertRedirect();
        $this->assertTrue((bool) $employee->fresh()->is_active);
        $this->assertNull($employee->fresh()->termination_date);

        $this->actingAs($admin)->post(route('employees.master.divisions.store'), [
            'code' => 'AUD',
            'name' => 'Divisi Audit',
            'is_active' => true,
        ])->assertRedirect();
        $auditDivision = Division::where('code', 'AUD')->firstOrFail();

        $this->actingAs($admin)->put(route('employees.master.divisions.update', $auditDivision), [
            'code' => 'AUD',
            'name' => 'Divisi Audit Revisi',
            'is_active' => true,
        ])->assertRedirect();
        $this->assertSame('Divisi Audit Revisi', $auditDivision->fresh()->name);

        $this->actingAs($admin)->post(route('employees.master.job-roles.store'), [
            'name' => 'Jabatan Audit',
            'division_id' => $auditDivision->id,
            'position_level' => 'STAFF',
            'is_active' => true,
        ])->assertRedirect();
        $auditRole = JobRole::where('name', 'Jabatan Audit')->firstOrFail();

        $this->actingAs($admin)->put(route('employees.master.job-roles.update', $auditRole), [
            'name' => 'Jabatan Audit Revisi',
            'division_id' => $auditDivision->id,
            'position_level' => 'PJ_SPV',
            'is_active' => true,
        ])->assertRedirect();
        $this->assertSame('PJ_SPV', $auditRole->fresh()->position_level);

        $this->actingAs($admin)->delete(route('employees.master.job-roles.destroy', $auditRole))->assertRedirect();
        $this->assertNull(JobRole::find($auditRole->id));

        $this->actingAs($admin)->delete(route('employees.master.divisions.destroy', $auditDivision))->assertRedirect();
        $this->assertNull(Division::find($auditDivision->id));

        $this->actingAs($admin)->post(route('employees.master.work-schedules.store'), [
            'name' => 'Jadwal Audit',
            'standard_in_time' => '08:00',
            'standard_out_time' => '16:00',
            'grace_period_minutes' => 10,
            'late_tier1_minutes' => 30,
            'active_days' => [1, 2, 3, 4, 5],
            'is_active' => true,
        ])->assertRedirect();
        $auditSchedule = WorkSchedule::where('name', 'Jadwal Audit')->firstOrFail();

        $this->actingAs($admin)->put(route('employees.master.work-schedules.update', $auditSchedule), [
            'name' => 'Jadwal Audit Revisi',
            'standard_in_time' => '07:30',
            'standard_out_time' => '16:30',
            'grace_period_minutes' => 5,
            'late_tier1_minutes' => 20,
            'active_days' => [1, 2, 3, 4, 5, 6],
            'is_active' => true,
        ])->assertRedirect();
        $this->assertSame('Jadwal Audit Revisi', $auditSchedule->fresh()->name);

        $this->actingAs($admin)->delete(route('employees.master.work-schedules.destroy', $auditSchedule))->assertRedirect();
        $this->assertNull(WorkSchedule::find($auditSchedule->id));

        $this->actingAs($admin)->post(route('employees.master.work-calendars.store'), [
            'calendar_date' => '2030-01-01',
            'name' => 'Libur Audit',
            'day_type' => 'LIBUR',
        ])->assertRedirect();
        $calendar = WorkCalendar::where('calendar_date', '2030-01-01')->firstOrFail();

        $this->actingAs($admin)->put(route('employees.master.work-calendars.update', $calendar), [
            'calendar_date' => '2030-01-01',
            'name' => 'Libur Audit Revisi',
            'day_type' => 'CUTI_BERSAMA',
        ])->assertRedirect();
        $this->assertSame('Libur Audit Revisi', $calendar->fresh()->name);

        $this->actingAs($admin)->delete(route('employees.master.work-calendars.destroy', $calendar))->assertRedirect();
        $this->assertNull(WorkCalendar::find($calendar->id));
    }

    public function test_salary_level_piece_rate_and_profile_crud_routes_work(): void
    {
        $admin = $this->admin();
        $division = Division::firstOrFail();

        $this->actingAs($admin)->post(route('salary-levels.store'), [
            'code' => 'AUD',
            'name' => 'Level Audit',
            'level_type' => 'GRADE',
            'monthly_amount' => 100000,
            'effective_date' => '2027-01-01',
            'sort_order' => 99,
        ])->assertRedirect();
        $level = SalaryLevel::where('code', 'AUD')->firstOrFail();

        $this->actingAs($admin)->put(route('salary-levels.update', $level), [
            'monthly_amount' => 125000,
            'effective_date' => '2027-02-01',
            'notes' => 'Revisi nominal',
        ])->assertRedirect();
        $this->assertTrue(SalaryLevelHistory::where('salary_level_id', $level->id)->where('monthly_amount', 125000)->exists());

        $this->actingAs($admin)->put(route('salary-levels.details.update', $level), [
            'code' => 'AUD',
            'name' => 'Level Audit Revisi',
            'level_type' => 'STAGE',
            'sort_order' => 98,
            'is_active' => true,
        ])->assertRedirect();
        $this->assertSame('Level Audit Revisi', $level->fresh()->name);

        $this->actingAs($admin)->post(route('salary-levels.rates'), [
            'division_id' => $division->id,
            'position_level' => 'STAFF',
            'monthly_amount' => 50000,
            'effective_date' => '2027-01-01',
        ])->assertRedirect();
        $rate = DivisionAllowanceRate::where('division_id', $division->id)
            ->where('position_level', 'STAFF')
            ->where('effective_date', '2027-01-01')
            ->firstOrFail();

        $this->actingAs($admin)->put(route('salary-levels.rates.update', $rate), [
            'division_id' => $division->id,
            'position_level' => 'STAFF',
            'monthly_amount' => 60000,
            'effective_date' => '2027-01-01',
        ])->assertRedirect();
        $this->assertSame(60000.0, (float) $rate->fresh()->monthly_amount);

        $this->actingAs($admin)->delete(route('salary-levels.rates.destroy', $division))->assertRedirect();
        $this->assertNull(DivisionAllowanceRate::where('division_id', $division->id)->where('position_level', 'STAFF')->where('effective_date', '2027-01-01')->first());

        $this->actingAs($admin)->delete(route('salary-levels.destroy', $level))->assertRedirect();
        $this->assertNull(SalaryLevel::find($level->id));

        $this->actingAs($admin)->post(route('piece-rates.store'), [
            'name' => 'Tarif Audit',
            'operation' => 'JAHIT',
            'item_id' => null,
            'size' => null,
            'rate_per_pcs' => 2500,
            'reject_deduction_rate' => 500,
            'effective_date' => '2027-01-01',
            'is_active' => true,
        ])->assertRedirect();
        $pieceRate = PieceRateRate::where('name', 'Tarif Audit')->firstOrFail();

        $this->actingAs($admin)->put(route('piece-rates.update', $pieceRate), [
            'name' => 'Tarif Audit Revisi',
            'operation' => 'FINISHING',
            'item_id' => null,
            'size' => null,
            'rate_per_pcs' => 3000,
            'reject_deduction_rate' => 600,
            'effective_date' => '2027-01-01',
            'is_active' => true,
        ])->assertRedirect();
        $this->assertSame('FINISHING', $pieceRate->fresh()->operation);

        $this->actingAs($admin)->delete(route('piece-rates.destroy', $pieceRate))->assertRedirect();
        $this->assertNull(PieceRateRate::find($pieceRate->id));

        $this->actingAs($admin)->post(route('attendance.import.profiles.store'), [
            'name' => 'Profil Audit',
            'pin_column' => 'PIN',
            'datetime_column' => 'DATETIME',
            'status_column' => 'STATUS',
            'date_format' => 'auto',
        ])->assertRedirect();
        $profile = AttendanceMachineProfile::where('name', 'Profil Audit')->firstOrFail();

        $this->actingAs($admin)->put(route('attendance.import.profiles.update', $profile), [
            'name' => 'Profil Audit Revisi',
            'pin_column' => 'PIN_AUDIT',
            'datetime_column' => 'DATETIME',
            'status_column' => 'STATUS',
            'date_format' => 'd/m/Y',
        ])->assertRedirect();
        $this->assertSame('PIN_AUDIT', $profile->fresh()->pin_column);

        $this->actingAs($admin)->delete(route('attendance.import.profiles.destroy', $profile))->assertRedirect();
        $this->assertNull(AttendanceMachineProfile::find($profile->id));
    }

    public function test_inventory_master_notification_purchasing_and_payroll_mutations_work(): void
    {
        $admin = $this->admin();
        $direksi = User::where('username', 'direksi')->firstOrFail();
        $category = ItemCategory::where('code', 'KAI')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();

        $this->actingAs($admin)->post(route('inventory.categories.store'), [
            'code' => 'AUD',
            'name' => 'Kategori Audit',
            'group_type' => 'BAHAN_BAKU',
        ])->assertRedirect();
        $auditCategory = ItemCategory::where('code', 'AUD')->firstOrFail();
        $this->actingAs($admin)->delete(route('inventory.categories.destroy', $auditCategory))->assertRedirect();
        $this->assertNull(ItemCategory::find($auditCategory->id));

        $this->actingAs($admin)->post(route('inventory.warehouses.store'), [
            'code' => 'AUD',
            'name' => 'Gudang Audit',
            'warehouse_type' => 'KAIN',
            'is_active' => true,
        ])->assertRedirect();
        $auditWarehouse = Warehouse::where('code', 'AUD')->firstOrFail();
        $this->actingAs($admin)->delete(route('inventory.warehouses.destroy', $auditWarehouse))->assertRedirect();
        $this->assertNull(Warehouse::find($auditWarehouse->id));

        $this->actingAs($admin)->post(route('inventory.items.store'), [
            'name' => 'Barang Audit',
            'category_id' => $category->id,
            'base_unit' => 'PCS',
            'initial_qty' => 0,
            'warehouse_id' => $warehouse->id,
        ])->assertRedirect();
        $auditItem = InventoryItem::where('name', 'Barang Audit')->firstOrFail();
        $this->actingAs($admin)->delete(route('inventory.items.destroy', $auditItem))->assertRedirect();
        $this->assertNull(InventoryItem::find($auditItem->id));

        $notification = Notification::create([
            'user_id' => $admin->id,
            'title' => 'Notifikasi Audit',
            'message' => 'Uji baca',
            'is_read' => false,
        ]);

        $this->actingAs($admin)->post(route('notifications.read', $notification))->assertRedirect();
        $this->assertTrue((bool) $notification->fresh()->is_read);

        Notification::create([
            'user_id' => $admin->id,
            'title' => 'Notifikasi Audit 2',
            'message' => 'Uji baca semua',
            'is_read' => false,
        ]);
        $this->actingAs($admin)->post(route('notifications.read-all'))->assertRedirect();
        $this->assertSame(0, Notification::where('user_id', $admin->id)->where('is_read', false)->count());

        $po = PurchaseOrder::create([
            'po_number' => 'PO-AUDIT-001',
            'vendor_id' => Vendor::firstOrFail()->id,
            'warehouse_id' => $warehouse->id,
            'order_date' => '2026-12-23',
            'status' => 'PENDING_APPROVAL',
            'total_amount' => 1000000,
            'requires_approval' => true,
            'created_by' => $admin->id,
        ]);

        $this->actingAs($direksi)->post(route('purchasing.reject', $po), [
            'reason' => 'Harga belum sesuai',
        ])->assertRedirect();
        $this->assertSame('REJECTED', $po->fresh()->status);
        $this->assertStringContainsString('[REJECT] Harga belum sesuai', (string) $po->fresh()->notes);

        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => '2026-12-01',
            'period_end' => '2026-12-31',
        ])->assertRedirect();

        $payroll = Payroll::latest('id')->firstOrFail();
        $item = $payroll->items()->firstOrFail();
        $beforeNet = (float) $item->net_salary;

        $this->actingAs($admin)->post(route('payroll.items.adjust', [$payroll, $item]), [
            'adjustment_amount' => 10000,
            'adjustment_note' => 'Bonus audit',
        ])->assertRedirect();

        $this->assertSame(10000.0, (float) $item->fresh()->adjustment_amount);
        $this->assertSame(round($beforeNet + 10000, 2), (float) $item->fresh()->net_salary);
    }

    public function test_opname_and_attendance_import_mutations_work(): void
    {
        $admin = $this->admin();
        $adminGudang = User::where('username', 'admin_gudang')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $stock = InventoryStock::where('warehouse_id', $warehouse->id)
            ->where('item_id', $item->id)
            ->firstOrFail();
        $before = (float) $stock->qty;

        $this->actingAs($adminGudang)->post(route('opname.store'), [
            'warehouse_id' => $warehouse->id,
            'opname_date' => '2026-12-23',
            'items' => [[
                'item_id' => $item->id,
                'physical_stock_qty' => $before - 1,
                'reason' => 'SUSUT',
            ]],
        ])->assertRedirect();

        $opname = StockOpname::latest('id')->firstOrFail();
        $this->assertSame('WAITING_APPROVAL', $opname->status);

        $this->withSession(['auth.password_confirmed_at' => time()])
            ->actingAs($direksi)
            ->post(route('opname.approve', $opname))
            ->assertRedirect();
        $this->assertSame('APPROVED', $opname->fresh()->status);
        $this->assertSame($before - 1, (float) $stock->fresh()->qty);

        $this->actingAs($adminGudang)->post(route('opname.store'), [
            'warehouse_id' => $warehouse->id,
            'opname_date' => '2026-12-24',
            'items' => [[
                'item_id' => $item->id,
                'physical_stock_qty' => $before - 1,
                'reason' => 'KOREKSI',
            ]],
        ])->assertRedirect();

        $secondOpname = StockOpname::latest('id')->firstOrFail();
        $this->withSession(['auth.password_confirmed_at' => time()])
            ->actingAs($direksi)
            ->post(route('opname.reject', $secondOpname), [
                'rejection_notes' => 'Perlu hitung ulang',
            ])
            ->assertRedirect();
        $this->assertSame('REJECTED', $secondOpname->fresh()->status);

        $unmapped = UnmappedAttendanceLog::create([
            'raw_pin' => 'PIN-UNKNOWN-AUDIT',
            'scan_time' => '2026-12-20 08:00:00',
            'scan_type' => 'HADIR',
            'file_name' => 'audit.csv',
        ]);
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();

        $this->actingAs($admin)->post(route('attendance.import.unmapped.resolve', $unmapped), [
            'employee_id' => $employee->id,
        ])->assertRedirect();
        $this->assertTrue((bool) $unmapped->fresh()->is_resolved);

        $csv = "PIN,Datetime,Status\n".$employee->fingerprint_pin.",2026-12-21 08:00:00,HADIR\n";
        $file = UploadedFile::fake()->createWithContent('presensi-audit.csv', $csv);

        $this->actingAs($admin)->post(route('attendance.import.preview'), [
            'file' => $file,
            'pin_column' => 'PIN',
            'datetime_column' => 'Datetime',
            'status_column' => 'Status',
            'date_format' => 'auto',
        ])->assertOk()->assertJsonStructure(['headers', 'rows']);
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
