<?php

namespace Tests\Feature;

use App\Models\Payroll;
use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class PayrollSlipTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_single_slip_preview_and_download(): void
    {
        $admin = $this->admin();
        $payroll = $this->approvedPayroll($admin);
        $item = $payroll->items()->firstOrFail();

        $preview = $this->actingAs($admin)->get(URL::temporarySignedRoute(
            'payroll.slip',
            now()->addMinutes(60),
            ['payroll' => $payroll->public_token, 'item' => $item->id, 'preview' => 1]
        ));

        $preview->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $preview->headers->get('content-type'));
        $this->assertStringContainsString('inline', (string) $preview->headers->get('content-disposition'));
        $this->assertStringStartsWith('%PDF', $preview->getContent());

        $download = $this->actingAs($admin)->get(URL::temporarySignedRoute(
            'payroll.slip',
            now()->addMinutes(60),
            ['payroll' => $payroll->public_token, 'item' => $item->id]
        ));

        $download->assertOk();
        $this->assertStringContainsString('attachment', (string) $download->headers->get('content-disposition'));
    }

    public function test_all_slips_merged_preview_and_download(): void
    {
        $admin = $this->admin();
        $payroll = $this->approvedPayroll($admin);

        $preview = $this->actingAs($admin)->get(route('payroll.slips.all', [
            'payroll' => $payroll->public_token,
            'preview' => 1,
        ]));

        $preview->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $preview->headers->get('content-type'));
        $this->assertStringContainsString('inline', (string) $preview->headers->get('content-disposition'));
        $this->assertStringStartsWith('%PDF', $preview->getContent());

        $download = $this->actingAs($admin)->get(route('payroll.slips.all', $payroll->public_token));

        $download->assertOk();
        $this->assertStringContainsString('attachment', (string) $download->headers->get('content-disposition'));
        $this->assertStringContainsString('slip-gaji-', (string) $download->headers->get('content-disposition'));
    }

    public function test_payroll_csv_export_uses_safe_filename(): void
    {
        $admin = $this->admin();
        $payroll = $this->approvedPayroll($admin);

        $response = $this->actingAs($admin)->get(route('payroll.export', $payroll));

        $response->assertOk();
        $disposition = (string) $response->headers->get('content-disposition');
        $this->assertStringContainsString('attachment', $disposition);
        $this->assertStringContainsString('payroll-PR-', $disposition);
    }

    private function approvedPayroll(User $admin): Payroll
    {
        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);

        $payroll = Payroll::firstOrFail();
        $payroll->update(['status' => 'APPROVED']);

        return $payroll;
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
