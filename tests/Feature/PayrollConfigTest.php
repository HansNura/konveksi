<?php

namespace Tests\Feature;

use App\Models\PayrollConfig;
use App\Models\PenaltyRule;
use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PayrollConfigTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_parameter_pages_and_crud(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->get(route('payroll.config'))->assertOk();
        $this->actingAs($admin)->get(route('payroll.config.penalties'))->assertOk();

        $this->actingAs($admin)
            ->post(route('payroll.config.store'), [
                'config_key' => 'overtime_rate_per_hour',
                'config_value' => 12500,
                'value_type' => 'MONEY',
                'effective_date' => '2027-01-01',
                'description' => 'Tarif lembur 2027',
            ])
            ->assertRedirect();

        $config = PayrollConfig::where('config_key', 'overtime_rate_per_hour')
            ->where('effective_date', '2027-01-01')
            ->firstOrFail();

        $this->actingAs($admin)
            ->put(route('payroll.config.update', $config), [
                'config_key' => 'overtime_rate_per_hour',
                'config_value' => 14000,
                'value_type' => 'MONEY',
                'effective_date' => '2027-01-01',
                'description' => 'Tarif lembur revisi',
            ])
            ->assertRedirect();

        $this->assertSame(14000.0, (float) $config->fresh()->config_value);
        $this->assertSame('Tarif lembur revisi', $config->fresh()->description);

        $this->actingAs($admin)
            ->delete(route('payroll.config.destroy', $config))
            ->assertRedirect();

        $this->assertDatabaseMissing('payroll_configs', ['id' => $config->id]);
    }

    public function test_penalty_rules_crud(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('payroll.config.penalty'), [
                'violation_code' => 'TST1',
                'violation_name' => 'Terlambat uji',
                'applies_to' => 'KETERLAMBATAN',
                'point_value' => 2,
                'affects_attendance_allowance' => true,
                'effective_date' => '2027-01-01',
                'description' => 'Aturan uji',
            ])
            ->assertRedirect();

        $penalty = PenaltyRule::where('violation_code', 'TST1')
            ->where('effective_date', '2027-01-01')
            ->firstOrFail();

        $this->actingAs($admin)
            ->put(route('payroll.config.penalties.update', $penalty), [
                'violation_code' => 'TST1',
                'violation_name' => 'Terlambat uji revisi',
                'applies_to' => 'KETERLAMBATAN',
                'point_value' => 3,
                'affects_attendance_allowance' => false,
                'effective_date' => '2027-01-01',
                'description' => 'Aturan uji revisi',
            ])
            ->assertRedirect();

        $penalty->refresh();
        $this->assertSame('Terlambat uji revisi', $penalty->violation_name);
        $this->assertSame(3.0, (float) $penalty->point_value);
        $this->assertFalse((bool) $penalty->affects_attendance_allowance);

        $this->actingAs($admin)
            ->delete(route('payroll.config.penalties.destroy', $penalty))
            ->assertRedirect();

        $this->assertDatabaseMissing('penalty_rules', ['id' => $penalty->id]);
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
