<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Division;
use App\Models\DivisionAllowanceRate;
use App\Models\Employee;
use App\Models\EmployeeSalaryHistory;
use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\ItemCategory;
use App\Models\ItemUnit;
use App\Models\JobRole;
use App\Models\PayrollConfig;
use App\Models\PenaltyRule;
use App\Models\PieceRateRate;
use App\Models\SalaryLevel;
use App\Models\SalaryLevelHistory;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Models\WorkCalendar;
use App\Models\WorkSchedule;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class InitialSetupSeeder extends Seeder
{
    public function run(): void
    {
        $seedPassword = env('SEED_DEMO_PASSWORD');
        if (app()->environment('production') && blank($seedPassword)) {
            throw new \RuntimeException('Set SEED_DEMO_PASSWORD sebelum menjalankan seeder di produksi.');
        }
        $seedPassword ??= 'password';

        $roles = ['SUPER_ADMIN', 'ADMIN', 'ADMIN_GUDANG', 'ADMIN_ABSENSI', 'GUDANG', 'MANDOR', 'DIREKSI'];
        foreach ($roles as $role) {
            Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']);
        }

        $admin = User::updateOrCreate(
            ['username' => 'admin_konveksi'],
            [
                'name' => 'Administrator Konveksi',
                'email' => 'admin@konveksi.local',
                'password' => Hash::make($seedPassword),
                'is_active' => true,
                'must_change_password' => false,
            ]
        );
        $admin->syncRoles(['ADMIN']);

        foreach ([
            ['direksi', 'Direksi Owner', 'DIREKSI'],
            ['admin_gudang', 'Admin Gudang', 'ADMIN_GUDANG'],
            ['admin_absensi', 'Admin Absensi', 'ADMIN_ABSENSI'],
            ['gudang', 'Staf Gudang', 'GUDANG'],
            ['mandor', 'Mandor Produksi', 'MANDOR'],
        ] as [$username, $name, $role]) {
            $user = User::updateOrCreate(
                ['username' => $username],
                [
                    'name' => $name,
                    'email' => $username.'@konveksi.local',
                    'password' => Hash::make($seedPassword),
                    'is_active' => true,
                ]
            );
            $user->syncRoles([$role]);
        }

        $divisions = collect([
            ['LANE', 'Lane'],
            ['CUTTING', 'Cutting'],
            ['PERSIAPAN', 'Persiapan'],
            ['MAKLUN', 'Maklun'],
            ['FINISHING', 'Finishing'],
        ])->mapWithKeys(fn ($row) => [
            $row[0] => Division::firstOrCreate(['code' => $row[0]], ['name' => $row[1], 'is_active' => true]),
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

        $warehouses = collect([
            ['KAIN', 'Gudang Kain', 'KAIN'],
            ['AKSESORIS', 'Gudang Aksesoris', 'AKSESORIS'],
            ['BARANG_JADI', 'Gudang Barang Jadi', 'BARANG_JADI'],
        ])->mapWithKeys(fn ($row) => [
            $row[0] => Warehouse::firstOrCreate(['code' => $row[0]], ['name' => $row[1], 'warehouse_type' => $row[2], 'is_active' => true]),
        ]);

        $categories = collect([
            ['KAI', 'Bahan Baku Kain', 'BAHAN_BAKU'],
            ['AKS', 'Aksesoris', 'BAHAN_BAKU'],
            ['JDI', 'Barang Jadi Kemeja', 'BARANG_JADI'],
        ])->mapWithKeys(fn ($row) => [
            $row[0] => ItemCategory::firstOrCreate(
                ['code' => $row[0]],
                ['name' => $row[1], 'group_type' => $row[2]]
            ),
        ]);

        $items = [
            ['KAIN-001', 'Katun Toyobo Hitam', 'KAI', 'METER', 45000, 40000, 100, 'KAIN', 450],
            ['KAIN-002', 'Dril Nagata Navy', 'KAI', 'METER', 52000, 48000, 80, 'KAIN', 280],
            ['AKS-001', 'Kancing Kemeja 18L', 'AKS', 'PCS', 500, 450, 200, 'AKSESORIS', 2000],
            ['JDI-001', 'Kemeja Oxford Slim', 'JDI', 'PCS', 135000, 150000, 20, 'BARANG_JADI', 120],
        ];
        foreach ($items as [$sku, $name, $cat, $unit, $price, $avg, $reorder, $warehouse, $qty]) {
            $item = InventoryItem::firstOrCreate(
                ['sku' => $sku],
                [
                    'name' => $name,
                    'category_id' => $categories[$cat]->id,
                    'last_purchase_price' => $price,
                    'avg_cost' => $avg,
                    'sale_price' => $cat === 'JDI' ? 185000 : null,
                    'base_unit' => $unit,
                    'valuation_method' => 'MOVING_AVERAGE',
                    'reorder_point' => $reorder,
                    'is_active' => true,
                ]
            );
            InventoryStock::firstOrCreate(
                ['warehouse_id' => $warehouses[$warehouse]->id, 'item_id' => $item->id],
                ['qty' => $qty, 'avg_cost' => $avg]
            );
            if ($unit === 'METER') {
                ItemUnit::firstOrCreate(
                    ['item_id' => $item->id, 'unit_name' => 'ROLL'],
                    ['conversion_ratio' => 100, 'is_purchase_unit' => true, 'unit_length_variance' => 2]
                );
            }
            if ($sku === 'AKS-001') {
                ItemUnit::firstOrCreate(
                    ['item_id' => $item->id, 'unit_name' => 'PACK'],
                    ['conversion_ratio' => 12, 'is_purchase_unit' => true]
                );
            }
        }

        $vendor = Vendor::firstOrCreate(
            ['code' => 'VND-001'],
            ['name' => 'PT Tekstil Jaya', 'pic_name' => 'Pak Ahmad', 'phone' => '081200000001', 'term_of_payment' => 'TEMPO 14', 'is_active' => true]
        );
        Vendor::firstOrCreate(
            ['code' => 'VND-002'],
            ['name' => 'Toko Kancing Makmur', 'pic_name' => 'Bu Sri', 'phone' => '081200000002', 'term_of_payment' => 'CASH', 'is_active' => true]
        );
        Customer::firstOrCreate(
            ['code' => 'CUST-001'],
            ['name' => 'PT Seragam Nusantara', 'pic_name' => 'Pak Dedi', 'phone' => '081300000001', 'shipping_address' => 'Bandung', 'is_active' => true]
        );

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

        $kemeja = InventoryItem::where('sku', 'JDI-001')->first();
        foreach ([['POTONG', 1500], ['JAHIT', 4000], ['FINISHING', 1000], ['QC', 500]] as [$operation, $rate]) {
            PieceRateRate::firstOrCreate(
                ['operation' => $operation, 'item_id' => $kemeja?->id, 'size' => null, 'effective_date' => '2026-01-01'],
                ['name' => ucfirst($operation).' Kemeja Oxford Slim', 'rate_per_pcs' => $rate, 'reject_deduction_rate' => 0, 'is_active' => true]
            );
        }

        $this->command->info('Initial setup seeded. Login: admin_konveksi / password');
    }
}
