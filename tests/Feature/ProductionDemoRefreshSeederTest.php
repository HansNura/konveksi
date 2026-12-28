<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Payroll;
use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Database\Seeders\ProductionDemoRefreshSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class ProductionDemoRefreshSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_refresh_seeds_coherent_demo_dataset_and_preserves_accounts(): void
    {
        $this->seed(InitialSetupSeeder::class);

        $superadmin = User::create([
            'name' => 'Super Admin Test',
            'username' => 'superadmin_test',
            'email' => 'superadmin_test@konveksi.local',
            'password' => Hash::make('RahasiaTetap2026!'),
            'is_active' => true,
            'must_change_password' => false,
        ]);
        $superadmin->assignRole('SUPER_ADMIN');

        $usersBefore = User::orderBy('id')
            ->get(['id', 'username', 'password', 'must_change_password', 'is_active'])
            ->map(fn (User $user) => $user->only(['id', 'username', 'password', 'must_change_password', 'is_active']))
            ->all();
        $rolesBefore = DB::table('model_has_roles')
            ->orderBy('model_id')
            ->orderBy('role_id')
            ->get()
            ->map(fn ($row) => (array) $row)
            ->all();
        $settingsBefore = (array) DB::table('app_settings')->first();

        $this->seed(ProductionDemoRefreshSeeder::class);

        $usersAfter = User::orderBy('id')
            ->get(['id', 'username', 'password', 'must_change_password', 'is_active'])
            ->map(fn (User $user) => $user->only(['id', 'username', 'password', 'must_change_password', 'is_active']))
            ->all();
        $rolesAfter = DB::table('model_has_roles')
            ->orderBy('model_id')
            ->orderBy('role_id')
            ->get()
            ->map(fn ($row) => (array) $row)
            ->all();

        $this->assertSame($usersBefore, $usersAfter);
        $this->assertSame($rolesBefore, $rolesAfter);
        $this->assertSame($settingsBefore, (array) DB::table('app_settings')->first());
        $this->assertTrue(Hash::check('RahasiaTetap2026!', $superadmin->fresh()->password));

        $expectedCounts = [
            'employees' => 90,
            'customers' => 20,
            'vendors' => 12,
            'inventory_items' => 99,
            'inventory_stocks' => 495,
            'warehouses' => 5,
            'item_categories' => 3,
            'purchase_orders' => 55,
            'goods_receipts' => 40,
            'delivery_orders' => 30,
            'spk_productions' => 40,
            'stock_opnames' => 8,
            'warehouse_transfers' => 5,
            'cash_advances' => 25,
            'payrolls' => 4,
            'payroll_items' => 336,
            'notifications' => 30,
            'audit_trail_logs' => 80,
        ];

        foreach ($expectedCounts as $table => $expected) {
            $this->assertSame($expected, DB::table($table)->count(), "Jumlah {$table} tidak sesuai.");
        }

        $this->assertSame(84, Employee::where('is_active', true)->count());
        $this->assertSame('2026-09-01', DB::table('attendance_logs')->min('log_date'));
        $this->assertSame('2026-12-23', DB::table('attendance_logs')->max('log_date'));
        $this->assertGreaterThan(5000, DB::table('attendance_logs')->count());

        $this->assertSame(
            ['PAID', 'PAID', 'PAID', 'SUBMITTED_FOR_APPROVAL'],
            Payroll::orderBy('period_start')->pluck('status')->all()
        );

        $payrollMismatch = DB::selectOne(
            'select count(*) n from payrolls p where abs(p.total_net_amount - (select coalesce(sum(i.net_salary), 0) from payroll_items i where i.payroll_id = p.id)) > 0.01'
        );
        $this->assertSame(0, (int) $payrollMismatch->n);

        $negativeStock = DB::selectOne('select count(*) n from inventory_stocks where qty < 0');
        $this->assertSame(0, (int) $negativeStock->n);

        $lowStock = DB::selectOne(
            'select count(*) n from inventory_stocks s join inventory_items i on i.id = s.item_id where coalesce(s.reorder_point, i.reorder_point, 0) > 0 and s.qty > 0 and s.qty <= coalesce(s.reorder_point, i.reorder_point, 0)'
        );
        $this->assertGreaterThanOrEqual(8, (int) $lowStock->n);
        $this->assertLessThanOrEqual(20, (int) $lowStock->n);

        $ledgerMismatches = DB::select(
            'select s.id, s.qty, coalesce(sum(l.qty_in - l.qty_out), 0) ledger from inventory_stocks s left join inventory_ledger l on l.item_id = s.item_id and l.warehouse_id = s.warehouse_id group by s.id, s.qty having abs(s.qty - coalesce(sum(l.qty_in - l.qty_out), 0)) > 0.01'
        );
        $this->assertCount(0, $ledgerMismatches);

        foreach ([
            ['purchase_orders', 'po_number'],
            ['goods_receipts', 'gr_number'],
            ['delivery_orders', 'do_number'],
            ['spk_productions', 'spk_number'],
            ['stock_opnames', 'opname_number'],
            ['warehouse_transfers', 'transfer_number'],
            ['payrolls', 'payroll_number'],
        ] as [$table, $column]) {
            $duplicates = DB::table($table)
                ->select($column)
                ->groupBy($column)
                ->havingRaw('count(*) > 1')
                ->get();
            $this->assertCount(0, $duplicates, "Nomor dokumen ganda di {$table}.{$column}.");
        }

        foreach (['admin_konveksi', 'direksi', 'admin_gudang', 'mandor'] as $username) {
            $user = User::where('username', $username)->firstOrFail();
            $this->actingAs($user)
                ->get('/dashboard')
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page->component('Dashboard'));
        }

        $this->assertSame('BAHAN_BAKU', DB::table('item_categories')->where('code', 'KAI')->value('group_type'));
        $this->assertSame('BAHAN_BAKU', DB::table('item_categories')->where('code', 'AKS')->value('group_type'));
        $this->assertSame('BARANG_JADI', DB::table('item_categories')->where('code', 'JDI')->value('group_type'));

        $this->actingAs(User::where('username', 'admin_konveksi')->firstOrFail())
            ->get(route('delivery.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Delivery/Index')
                ->where('items', function ($items) {
                    $items = collect($items);

                    return $items->count() >= 40
                        && $items->contains(fn (array $item) => collect($item['stocks'])->sum('qty') > 0);
                }));

        $snapshot = [
            'employees' => DB::table('employees')->count(),
            'inventory_items' => DB::table('inventory_items')->count(),
            'purchase_orders' => DB::table('purchase_orders')->count(),
            'delivery_orders' => DB::table('delivery_orders')->count(),
            'payrolls' => DB::table('payrolls')->count(),
            'payroll_items' => DB::table('payroll_items')->count(),
            'attendance_logs' => DB::table('attendance_logs')->count(),
            'cash_advances' => DB::table('cash_advances')->count(),
            'notifications' => DB::table('notifications')->count(),
        ];

        $this->seed(ProductionDemoRefreshSeeder::class);

        foreach ($snapshot as $table => $count) {
            $this->assertSame($count, DB::table($table)->count(), "Refresh ulang mengubah jumlah {$table}.");
        }

        $this->assertSame($usersBefore, User::orderBy('id')
            ->get(['id', 'username', 'password', 'must_change_password', 'is_active'])
            ->map(fn (User $user) => $user->only(['id', 'username', 'password', 'must_change_password', 'is_active']))
            ->all());
    }

    public function test_refresh_is_blocked_in_production_without_explicit_env_flag(): void
    {
        $previousEnvironment = $this->app['env'];
        $this->app['env'] = 'production';

        try {
            (new ProductionDemoRefreshSeeder)->run();
            $this->fail('Seeder seharusnya menolak berjalan di production tanpa flag eksplisit.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('ALLOW_PRODUCTION_DEMO_REFRESH', $exception->getMessage());
        } finally {
            $this->app['env'] = $previousEnvironment;
        }
    }
}
