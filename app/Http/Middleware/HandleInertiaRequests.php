<?php

namespace App\Http\Middleware;

use App\Models\AppSetting;
use App\Models\Notification;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $branding = AppSetting::current();

        return [
            ...parent::share($request),
            'branding' => [
                'site_name' => $branding->site_name,
                'company_name' => $branding->company_name,
                'tagline' => $branding->tagline,
                'address' => $branding->address,
                'phone' => $branding->phone,
                'email' => $branding->email,
                'website' => $branding->website,
                'primary_color' => $branding->primary_color,
                'logo_url' => $branding->logo_path ? asset($branding->logo_path) : null,
                'favicon_url' => $branding->favicon_path ? asset($branding->favicon_path) : null,
            ],
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                    'roles' => $user->getRoleNames()->values(),
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'notifications_unread' => fn () => $user
                ? Notification::where('user_id', $user->id)->where('is_read', false)->count()
                : 0,
            'session_expires_at' => fn () => $user
                ? now()->addMinutes($user->hasAnyRole(['GUDANG', 'MANDOR']) ? 480 : 120)->timestamp
                : null,
        ];
    }
}
