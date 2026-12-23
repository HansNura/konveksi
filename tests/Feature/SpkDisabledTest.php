<?php

namespace Tests\Feature;

use App\Models\Notification;
use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SpkDisabledTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_spk_routes_are_not_registered(): void
    {
        foreach ([
            'spk.index',
            'spk.show',
            'spk.pdf',
            'spk.store',
            'spk.update',
            'spk.close',
            'spk.release',
            'spk.cancel',
            'spk.material',
            'spk.output',
            'spk.return',
        ] as $routeName) {
            $this->assertFalse(Route::has($routeName), "Route [{$routeName}] masih terdaftar.");
        }
    }

    public function test_spk_pages_and_actions_return_not_found(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->get('/spk')->assertNotFound();
        $this->actingAs($admin)->get('/spk/1')->assertNotFound();
        $this->actingAs($admin)->get('/spk/1/pdf')->assertNotFound();
        $this->actingAs($admin)->post('/spk', [])->assertNotFound();
        $this->actingAs($admin)->put('/spk/1', [])->assertNotFound();
        $this->actingAs($admin)->post('/spk/1/close')->assertNotFound();
        $this->actingAs($admin)->post('/spk/1/release')->assertNotFound();
        $this->actingAs($admin)->post('/spk/1/cancel')->assertNotFound();
        $this->actingAs($admin)->post('/spk/1/material')->assertNotFound();
        $this->actingAs($admin)->post('/spk/1/output')->assertNotFound();
        $this->actingAs($admin)->post('/spk/1/return')->assertNotFound();
    }

    public function test_dashboard_does_not_expose_spk_data(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->missing('can_view_production')
                ->missing('spk_active')
                ->missing('active_spks')
                ->missing('spk_variances')
                ->missing('stats.spk_variance')
                ->missing('stats.wip_meters')
                ->missing('stats.wip_value')
            );
    }

    public function test_spk_deadline_notification_command_is_disabled(): void
    {
        $before = Notification::count();

        $this->artisan('notifications:spk-deadline')->assertSuccessful();

        $this->assertSame($before, Notification::count());
    }
}
