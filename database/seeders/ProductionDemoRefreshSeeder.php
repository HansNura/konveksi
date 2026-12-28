<?php

namespace Database\Seeders;

use App\Models\AttendanceLog;
use App\Models\CashAdvance;
use App\Models\Customer;
use App\Models\Division;
use App\Models\DivisionAllowanceRate;
use App\Models\Employee;
use App\Models\EmployeeSalaryHistory;
use App\Models\ItemCategory;
use App\Models\JobRole;
use App\Models\Payroll;
use App\Models\PayrollConfig;
use App\Models\PenaltyRule;
use App\Models\SalaryLevel;
use App\Models\SalaryLevelHistory;
use App\Models\User;
use App\Models\WorkCalendar;
use App\Models\WorkSchedule;
use App\Services\PayrollCalculator;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class ProductionDemoRefreshSeeder extends Seeder
{
    private const REFERENCE_NOW = '2026-12-23 12:00:00';

    private const DEMO_TABLES = [
        'notifications',
        'audit_trail_logs',
        'idempotency_keys',
        'document_sequences',
        'void_transactions',
        'attendance_imports',
        'unmapped_attendance_logs',
        'attendance_logs',
        'cash_advance_mutations',
        'cash_advances',
        'payroll_items',
        'payrolls',
        'delivery_order_items',
        'delivery_orders',
        'spk_returns',
        'spk_outputs',
        'spk_materials',
        'spk_items',
        'spk_productions',
        'stock_opname_items',
        'stock_opnames',
        'warehouse_transfer_items',
        'warehouse_transfers',
        'inventory_ledger',
        'item_lots',
        'goods_receipt_items',
        'goods_receipts',
        'item_vendor_histories',
        'purchase_order_items',
        'purchase_orders',
        'inventory_stocks',
        'item_materials',
        'item_units',
        'piece_rate_rates',
        'employee_salary_histories',
        'employees',
        'salary_level_histories',
        'salary_levels',
        'job_roles',
        'division_allowance_rates',
        'divisions',
        'payroll_configs',
        'penalty_rules',
        'work_calendars',
        'work_schedules',
        'inventory_items',
        'item_categories',
        'warehouses',
        'vendors',
        'customers',
    ];

    public function run(): void
    {
        if (app()->environment('production') && ! filter_var(env('ALLOW_PRODUCTION_DEMO_REFRESH', false), FILTER_VALIDATE_BOOLEAN)) {
            throw new RuntimeException(
                'Refresh data demo production diblokir. Set ALLOW_PRODUCTION_DEMO_REFRESH=1 setelah backup database.'
            );
        }

        $admin = User::where('username', 'admin_konveksi')->first()
            ?? User::orderBy('id')->first();

        if (! $admin) {
            throw new RuntimeException('User admin belum ada. Jalankan InitialSetupSeeder terlebih dahulu untuk membuat akun login.');
        }

        $direksi = User::where('username', 'direksi')->first() ?? $admin;
        $previousNow = Carbon::getTestNow();
        $driver = DB::getDriverName();

        Carbon::setTestNow(self::REFERENCE_NOW);
        Schema::disableForeignKeyConstraints();

        try {
            DB::transaction(function () use ($admin, $direksi) {
                $this->clearDemoTables();
                $this->seedReferenceMaster($admin);
                $this->call(WildShellDemoSeeder::class);
                $this->finalizeDataset($admin, $direksi);
            });
        } finally {
            Schema::enableForeignKeyConstraints();
            Carbon::setTestNow($previousNow);
        }

        $this->command?->info('Data demo production WildShell berhasil di-refresh.');
    }

    private function clearDemoTables(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            $tables = implode(', ', array_map(
                fn (string $table) => '"'.$table.'"',
                self::DEMO_TABLES
            ));

            DB::statement("TRUNCATE TABLE {$tables} RESTART IDENTITY CASCADE");

            return;
        }

        DB::table('inventory_items')->whereNotNull('parent_item_id')->delete();

        foreach (self::DEMO_TABLES as $table) {
            DB::table($table)->delete();
        }

        if (DB::getDriverName() === 'sqlite' && Schema::hasTable('sqlite_sequence')) {
            DB::table('sqlite_sequence')->whereIn('name', self::DEMO_TABLES)->delete();
        }
    }

    private function seedReferenceMaster(User $admin): void
    {
        foreach ([
            ['KAI', 'Bahan Baku Kain Outdoor', 'BAHAN_BAKU'],
            ['AKS', 'Aksesoris & Trim', 'BAHAN_BAKU'],
            ['JDI', 'Barang Jadi WildShell', 'BARANG_JADI'],
        ] as [$code, $name, $groupType]) {
            ItemCategory::updateOrCreate(
                ['code' => $code],
                ['name' => $name, 'group_type' => $groupType]
            );
        }

        $divisions = collect([
            ['LANE', 'Lane'],
            ['CUTTING', 'Cutting'],
            ['PERSIAPAN', 'Persiapan'],
            ['MAKLUN', 'Maklun'],
            ['FINISHING', 'Finishing'],
        ])->mapWithKeys(fn (array $row) => [
            $row[0] => Division::firstOrCreate(
                ['code' => $row[0]],
                ['name' => $row[1], 'is_active' => true]
            ),
        ]);

        $jobRoles = [];
        foreach ($divisions as $code => $division) {
            foreach ([['STAFF', 'Staf '], ['PJ_SPV', 'PJ/SPV ']] as [$level, $prefix]) {
                $jobRoles[$code.'-'.$level] = JobRole::firstOrCreate(
                    ['name' => $prefix.$division->name],
                    ['division_id' => $division->id, 'position_level' => $level, 'is_active' => true]
                );
            }
        }

        $levels = [
            ['TRAINING', 'Training', 'STAGE', 10, 450000],
            ['UJICOBA', 'Ujicoba', 'STAGE', 20, 750000],
            ['GRADE_D', 'Grade D', 'GRADE', 30, 1250000],
            ['GRADE_C', 'Grade C', 'GRADE', 40, 1350000],
            ['GRADE_B', 'Grade B', 'GRADE', 50, 1450000],
            ['GRADE_A', 'Grade A', 'GRADE', 60, 1550000],
        ];

        $salaryLevels = [];
        foreach ($levels as [$code, $name, $type, $order, $amount]) {
            $level = SalaryLevel::firstOrCreate(
                ['code' => $code],
                ['name' => $name, 'level_type' => $type, 'sort_order' => $order, 'is_active' => true]
            );
            SalaryLevelHistory::firstOrCreate(
                ['salary_level_id' => $level->id, 'effective_date' => '2026-01-01'],
                ['monthly_amount' => $amount, 'created_by' => $admin->id]
            );
            $salaryLevels[$code] = $level;
        }

        foreach ($divisions as $division) {
            foreach ([['PJ_SPV', 100000], ['STAFF', 50000]] as [$level, $amount]) {
                DivisionAllowanceRate::firstOrCreate(
                    ['division_id' => $division->id, 'position_level' => $level, 'effective_date' => '2026-01-01'],
                    ['monthly_amount' => $amount, 'created_by' => $admin->id]
                );
            }
        }

        $schedule = WorkSchedule::firstOrCreate(
            ['name' => 'Reguler Pabrik'],
            [
                'standard_in_time' => '08:00:00',
                'standard_out_time' => '17:00:00',
                'grace_period_minutes' => 10,
                'late_tier1_minutes' => 30,
                'active_days' => ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
                'is_active' => true,
            ]
        );

        foreach ([
            ['2026-01-01', 'Tahun Baru', 'LIBUR'],
            ['2026-03-20', 'Cuti Bersama Idul Fitri', 'CUTI_BERSAMA'],
            ['2026-12-25', 'Hari Raya Natal', 'LIBUR'],
        ] as [$date, $name, $type]) {
            WorkCalendar::firstOrCreate(['calendar_date' => $date], ['name' => $name, 'day_type' => $type]);
        }

        $configs = [
            ['attendance_allowance_daily', 10000, 'MONEY', 'Tunjangan hadir per hari'],
            ['overtime_rate_per_hour', 10000, 'MONEY', 'Tarif lembur per jam (flat)'],
            ['absence_divisor_days', 26, 'INTEGER', 'Pembagi gaji pokok untuk absen'],
            ['sick_days_per_penalty', 3, 'INTEGER', 'Jumlah hari sakit dihitung 1 hari'],
            ['penalty_rupiah_per_point', 10000, 'MONEY', 'Tarif denda per poin'],
            ['deduction_ceiling_percent', 50, 'PERCENT', 'Plafon potongan upah'],
            ['rounding_step', 100, 'INTEGER', 'Pembulatan rupiah'],
        ];
        foreach ($configs as [$key, $value, $type, $description]) {
            PayrollConfig::firstOrCreate(
                ['config_key' => $key, 'effective_date' => '2026-01-01'],
                ['config_value' => $value, 'value_type' => $type, 'description' => $description]
            );
        }

        foreach ([
            ['TL1', 'Terlambat Tingkat 1', 'KETERLAMBATAN', 1, false],
            ['TL2', 'Terlambat Tingkat 2', 'KETERLAMBATAN', 2, false],
            ['ALPA', 'Tidak Masuk Tanpa Keterangan', 'KETIDAKHADIRAN', 5, true],
            ['IZIN', 'Izin Tidak Masuk', 'KETIDAKHADIRAN', 2, true],
        ] as [$code, $name, $applies, $point, $affects]) {
            PenaltyRule::firstOrCreate(
                ['violation_code' => $code, 'effective_date' => '2026-01-01'],
                [
                    'violation_name' => $name,
                    'applies_to' => $applies,
                    'point_value' => $point,
                    'affects_attendance_allowance' => $affects,
                    'is_active' => true,
                ]
            );
        }

        $this->seedInitialEmployees($admin);
    }

    private function seedInitialEmployees(User $admin): void
    {
        $jobRoles = JobRole::with('division')->get()->keyBy(
            fn (JobRole $role) => $role->division->code.'-'.$role->position_level
        );
        $salaryLevels = SalaryLevel::all()->keyBy('code');
        $schedule = WorkSchedule::firstOrFail();

        $employees = [
            ['EMP001', '101', 'Budi Santoso', 'LANE-STAFF', 'GRADE_C', 'CAMPURAN', '2024-01-10', 'LANJUTAN'],
            ['EMP002', '102', 'Siti Aminah', 'CUTTING-STAFF', 'GRADE_C', 'CAMPURAN', '2024-02-01', 'LANJUTAN'],
            ['EMP003', '103', 'Joko Warsito', 'FINISHING-STAFF', 'GRADE_B', 'CAMPURAN', '2023-08-15', 'LANJUTAN'],
            ['EMP004', '104', 'Rina Wati', 'LANE-PJ_SPV', 'GRADE_A', 'BULANAN', '2022-04-01', 'LANJUTAN'],
            ['EMP005', '105', 'Agus Salim', 'MAKLUN-STAFF', 'GRADE_D', 'CAMPURAN', '2025-01-05', 'LANJUTAN'],
            ['EMP006', '106', 'Dewi Lestari', 'PERSIAPAN-STAFF', 'GRADE_C', 'BULANAN', '2025-03-01', 'LANJUTAN'],
            ['EMP007', '107', 'Eko Prasetyo', 'FINISHING-STAFF', 'TRAINING', 'BULANAN', '2026-10-01', 'TRAINING'],
            ['EMP008', '108', 'Fitri Handayani', 'LANE-STAFF', 'UJICOBA', 'BULANAN', '2026-09-01', 'UJICOBA'],
        ];

        foreach ($employees as [$nip, $pin, $name, $jobRoleKey, $levelCode, $scheme, $hireDate, $status]) {
            $employee = Employee::firstOrCreate(
                ['nip' => $nip],
                [
                    'fingerprint_pin' => $pin,
                    'full_name' => $name,
                    'job_role_id' => $jobRoles[$jobRoleKey]->id,
                    'work_schedule_id' => $schedule->id,
                    'salary_level_id' => $salaryLevels[$levelCode]->id,
                    'employment_status' => $status,
                    'pay_scheme' => $scheme,
                    'hire_date' => $hireDate,
                    'is_active' => true,
                ]
            );

            EmployeeSalaryHistory::firstOrCreate(
                ['employee_id' => $employee->id, 'effective_date' => $hireDate],
                [
                    'salary_level_id' => $salaryLevels[$levelCode]->id,
                    'employment_status' => $status,
                    'created_by' => $admin->id,
                ]
            );
        }
    }

    private function finalizeDataset(User $admin, User $direksi): void
    {
        AttendanceLog::where('log_date', '<', '2026-09-01')->delete();

        $calculator = app(PayrollCalculator::class);
        $november = Payroll::whereDate('period_start', '2026-11-01')->first();

        if ($november) {
            if ($november->status === 'SUBMITTED_FOR_APPROVAL') {
                $calculator->approve($november, $direksi);
            }

            if (in_array($november->fresh()->status, ['APPROVED', 'PAID'], true)) {
                $november->update([
                    'status' => 'PAID',
                    'approved_at' => '2026-12-01 10:00:00',
                    'paid_at' => '2026-12-03 09:00:00',
                    'payment_proof_path' => 'payment-proofs/demo-wildshell-2026-11-01.pdf',
                ]);
            }
        }

        $december = $calculator->generate(
            Carbon::parse('2026-12-01'),
            Carbon::parse('2026-12-23'),
            $admin
        );
        $december->update([
            'status' => 'SUBMITTED_FOR_APPROVAL',
            'submitted_by' => $admin->id,
            'submitted_at' => '2026-12-23 16:00:00',
        ]);

        foreach ([
            ['CUST-WS-016', 'Toko Outdoor Cirebon', 'Rendi Saputra', '0812-2200-1016', 'Jl. Siliwangi No. 33, Cirebon'],
            ['CUST-WS-017', 'CV Puncak Adventure', 'Yulia Rahma', '0812-2200-1017', 'Jl. Raya Puncak KM 45, Bogor'],
            ['CUST-WS-018', 'Outdoor Store Solo', 'Wahyu Hidayat', '0812-2200-1018', 'Jl. Slamet Riyadi No. 12, Solo'],
            ['CUST-WS-019', 'PT Ekspedisi Rimba', 'Andi Prasetyo', '0812-2200-1019', 'Jl. Cendrawasih No. 5, Makassar'],
            ['CUST-WS-020', 'Toko Peralatan Gunung Jogja', 'Sekar Ayu', '0812-2200-1020', 'Jl. Kaliurang KM 6, Yogyakarta'],
        ] as [$code, $name, $pic, $phone, $address]) {
            Customer::firstOrCreate(
                ['code' => $code],
                [
                    'name' => $name,
                    'pic_name' => $pic,
                    'phone' => $phone,
                    'shipping_address' => $address,
                    'is_active' => true,
                ]
            );
        }

        $employee = Employee::where('is_active', true)
            ->whereDoesntHave('cashAdvances')
            ->first()
            ?? Employee::where('is_active', true)->first();

        if ($employee) {
            CashAdvance::firstOrCreate(
                ['employee_id' => $employee->id, 'note' => 'Kasbon operasional WildShell #25'],
                [
                    'principal_amount' => 750000,
                    'installment_amount' => 150000,
                    'outstanding_balance' => 750000,
                    'payment_method' => 'CICIL',
                    'status' => 'ACTIVE',
                    'started_at' => '2026-12-20',
                    'approved_by' => $admin->id,
                ]
            );
        }
    }
}
