<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class KonveksiCoreTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-15 10:00:00');
        $this->seed(InitialSetupSeeder::class);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_admin_can_login_with_username(): void
    {
        $response = $this->post('/login', [
            'username' => 'admin_konveksi',
            'password' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard'));
    }

    public function test_dashboard_is_accessible_for_authenticated_user(): void
    {
        $user = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($user)->get('/dashboard')->assertOk();
    }

    public function test_admin_can_generate_payroll_draft(): void
    {
        $user = User::where('username', 'admin_konveksi')->firstOrFail();
        $start = now()->startOfMonth()->toDateString();
        $end = now()->endOfMonth()->toDateString();

        $this->actingAs($user)
            ->post('/payroll/generate', [
                'period_start' => $start,
                'period_end' => $end,
            ])
            ->assertRedirect();

        $payroll = Payroll::firstOrFail();
        $this->assertSame('DRAFT', $payroll->status);
        $this->assertSame(8, $payroll->items()->count());
        $this->assertGreaterThan(0, (float) $payroll->total_net_amount);
    }

    public function test_admin_can_transfer_stock_between_warehouses(): void
    {
        $user = User::where('username', 'admin_konveksi')->firstOrFail();
        $from = Warehouse::where('code', 'KAIN')->firstOrFail();
        $to = Warehouse::where('code', 'AKSESORIS')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $beforeFrom = (float) InventoryStock::where('warehouse_id', $from->id)->where('item_id', $item->id)->value('qty');
        $beforeTo = (float) InventoryStock::where('warehouse_id', $to->id)->where('item_id', $item->id)->value('qty');

        $this->actingAs($user)
            ->post('/inventory/transfer', [
                'from_warehouse_id' => $from->id,
                'to_warehouse_id' => $to->id,
                'transfer_date' => now()->toDateString(),
                'items' => [
                    ['item_id' => $item->id, 'qty' => 10],
                ],
            ])
            ->assertRedirect();

        $afterFrom = (float) InventoryStock::where('warehouse_id', $from->id)->where('item_id', $item->id)->value('qty');
        $afterTo = (float) InventoryStock::where('warehouse_id', $to->id)->where('item_id', $item->id)->value('qty');

        $this->assertSame($beforeFrom - 10, $afterFrom);
        $this->assertSame($beforeTo + 10, $afterTo);
    }

    public function test_direksi_can_approve_submitted_payroll(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->post('/payroll/generate', [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);

        $payroll = Payroll::firstOrFail();
        $this->actingAs($admin)->post(route('payroll.submit', $payroll))->assertRedirect();

        $this->withSession(['auth.password_confirmed_at' => time()])
            ->actingAs($direksi)
            ->post(route('payroll.approve', $payroll))
            ->assertRedirect();

        $this->assertSame('APPROVED', $payroll->fresh()->status);
    }
}
