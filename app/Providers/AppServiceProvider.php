<?php

namespace App\Providers;

use App\Models\AppSetting;
use App\Models\User;
use App\Policies\UserPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        config(['app.name' => AppSetting::current()->site_name]);
        Gate::policy(User::class, UserPolicy::class);
        Gate::before(fn (?User $user) => $user?->isSuperAdmin() ? true : null);
        Password::defaults(
            fn () => Password::min(8)->mixedCase()->numbers(),
        );
        Vite::prefetch(concurrency: 3);
    }
}
