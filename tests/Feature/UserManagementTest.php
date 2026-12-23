<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_admin_can_create_update_reset_deactivate_and_activate_user(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)
            ->post(route('users.store'), [
                'name' => 'Andi Operator',
                'username' => 'andi.operator',
                'email' => 'andi.operator@konveksi.local',
                'role' => 'MANDOR',
                'password' => 'Rahasia123',
                'password_confirmation' => 'Rahasia123',
            ])
            ->assertRedirect();

        $user = User::where('username', 'andi.operator')->firstOrFail();
        $this->assertTrue($user->hasRole('MANDOR'));
        $this->assertTrue($user->is_active);

        $this->actingAs($admin)
            ->put(route('users.update', $user), [
                'name' => 'Andi Gudang',
                'username' => 'andi.operator',
                'email' => 'andi.gudang@konveksi.local',
                'role' => 'GUDANG',
                'is_active' => true,
            ])
            ->assertRedirect();

        $user->refresh();
        $this->assertSame('Andi Gudang', $user->name);
        $this->assertTrue($user->hasRole('GUDANG'));

        $this->actingAs($admin)
            ->post(route('users.reset-password', $user), [
                'password' => 'SandiBaru123',
                'password_confirmation' => 'SandiBaru123',
            ])
            ->assertRedirect();

        $user->refresh();
        $this->assertTrue(Hash::check('SandiBaru123', $user->password));
        $this->assertTrue($user->must_change_password);

        $this->actingAs($admin)
            ->delete(route('users.destroy', $user))
            ->assertRedirect();
        $this->assertFalse($user->fresh()->is_active);

        $this->actingAs($admin)
            ->post(route('users.activate', $user))
            ->assertRedirect();
        $this->assertTrue($user->fresh()->is_active);
    }

    public function test_admin_cannot_manage_direksi_or_deactivate_self(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('users.update', $direksi), [
                'name' => $direksi->name,
                'username' => $direksi->username,
                'email' => $direksi->email,
                'role' => 'DIREKSI',
                'is_active' => true,
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->delete(route('users.destroy', $direksi))
            ->assertForbidden();

        $this->actingAs($admin)
            ->delete(route('users.destroy', $admin))
            ->assertForbidden();

        $this->assertTrue($direksi->fresh()->is_active);
        $this->assertTrue($admin->fresh()->is_active);
    }
}
