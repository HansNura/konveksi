<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SuperAdminTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_super_admin_can_open_every_role_area(): void
    {
        $this->artisan('superadmin:create', [
            '--username' => 'superadmin',
            '--email' => 'superadmin@konveksi.local',
            '--password' => 'SuperSecret1',
        ])->assertSuccessful();

        $super = User::where('username', 'superadmin')->firstOrFail();

        $this->assertTrue($super->isSuperAdmin());
        $this->assertTrue($super->hasRole('ADMIN'));
        $this->assertTrue($super->hasRole('DIREKSI'));
        $this->assertTrue($super->hasAnyRole(['ADMIN_GUDANG', 'MANDOR']));
        $this->assertTrue($super->can('update', User::where('username', 'mandor')->firstOrFail()));

        foreach ([
            'users.index',
            'dashboard',
            'payroll.index',
            'inventory.master',
            'inventory.movements',
            'inventory.transfers',
            'purchasing.index',
            'purchasing.receipts',
            'audit.index',
            'employees.master',
            'salary-levels.index',
        ] as $routeName) {
            $this->actingAs($super)->get(route($routeName))->assertOk();
        }
    }

    public function test_non_super_admin_still_blocked_from_admin_area(): void
    {
        $mandor = User::where('username', 'mandor')->firstOrFail();

        $this->assertFalse($mandor->hasRole('SUPER_ADMIN'));
        $this->actingAs($mandor)->get(route('users.index'))->assertForbidden();
        $this->actingAs($mandor)->get(route('payroll.index'))->assertForbidden();
    }

    public function test_only_super_admin_can_assign_super_admin_role(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post(route('users.store'), [
            'name' => 'Super Palsu',
            'username' => 'super-palsu',
            'email' => 'super-palsu@konveksi.local',
            'role' => 'SUPER_ADMIN',
            'password' => 'SuperSecret1',
            'password_confirmation' => 'SuperSecret1',
        ])->assertForbidden();

        $this->assertDatabaseMissing('users', ['username' => 'super-palsu']);
    }
}
