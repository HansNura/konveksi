<?php

namespace Tests\Feature;

use App\Models\AppSetting;
use App\Models\User;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SettingsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_admin_can_open_and_update_brand_settings(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $logo = UploadedFile::fake()->image('wildshell-logo.png', 256, 256);

        $this->actingAs($admin)
            ->get(route('settings.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Settings/Index')
                ->where('settings.site_name', 'WildShell'));

        $this->actingAs($admin)->put(route('settings.update'), [
            'site_name' => 'WildShell',
            'company_name' => 'Pabrik Konveksi WildShell',
            'tagline' => 'Exploring Together',
            'address' => 'Jl. Cigondewah, Bandung',
            'phone' => '022-7800000',
            'email' => 'halo@wildshell.id',
            'website' => 'https://www.wildshell.id',
            'primary_color' => '#F15A29',
            'logo' => $logo,
        ])->assertRedirect();

        $setting = AppSetting::current();
        $this->assertSame('WildShell', $setting->site_name);
        $this->assertSame('Pabrik Konveksi WildShell', $setting->company_name);
        $this->assertSame('#f15a29', $setting->primary_color);
        $this->assertNotNull($setting->logo_path);
        $this->assertStringStartsWith('storage/branding/', $setting->logo_path);
        $storedPath = substr($setting->logo_path, strlen('storage/'));
        $this->assertTrue(Storage::disk('public')->exists($storedPath));

        Storage::disk('public')->delete($storedPath);
    }

    public function test_branding_is_shared_to_inertia_pages(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('branding.site_name', 'WildShell')
                ->where('branding.company_name', 'Pabrik Konveksi WildShell')
                ->where('branding.tagline', 'Exploring Together'));
    }

    public function test_non_admin_cannot_change_brand(): void
    {
        $mandor = User::where('username', 'mandor')->firstOrFail();

        $this->actingAs($mandor)->get(route('settings.index'))->assertForbidden();
        $this->actingAs($mandor)->put(route('settings.update'), [])->assertForbidden();
    }
}
