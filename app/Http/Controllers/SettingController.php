<?php

namespace App\Http\Controllers;

use App\Models\AppSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function index(): Response
    {
        $settings = AppSetting::current();

        return Inertia::render('Settings/Index', [
            'settings' => [
                'site_name' => $settings->site_name,
                'company_name' => $settings->company_name,
                'tagline' => $settings->tagline,
                'address' => $settings->address,
                'phone' => $settings->phone,
                'email' => $settings->email,
                'website' => $settings->website,
                'primary_color' => $settings->primary_color,
                'logo_path' => $settings->logo_path,
                'favicon_path' => $settings->favicon_path,
                'logo_url' => $this->fileUrl($settings->logo_path),
                'favicon_url' => $this->fileUrl($settings->favicon_path),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'site_name' => ['required', 'string', 'max:60'],
            'company_name' => ['required', 'string', 'max:150'],
            'tagline' => ['nullable', 'string', 'max:120'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'website' => ['nullable', 'url', 'max:150'],
            'primary_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'favicon' => ['nullable', 'file', 'mimes:png,ico', 'max:512'],
        ]);

        $settings = AppSetting::current();
        $logoPath = $settings->logo_path;
        $faviconPath = $settings->favicon_path;

        if ($request->hasFile('logo')) {
            $logoPath = $this->storeFile($request->file('logo'), 'logo');
            $this->deleteFile($settings->logo_path);
        }

        if ($request->hasFile('favicon')) {
            $faviconPath = $this->storeFile($request->file('favicon'), 'favicon');
            $this->deleteFile($settings->favicon_path);
        }

        $settings->fill([
            'site_name' => $data['site_name'],
            'company_name' => $data['company_name'],
            'tagline' => $data['tagline'] ?? null,
            'address' => $data['address'] ?? null,
            'phone' => $data['phone'] ?? null,
            'email' => $data['email'] ?? null,
            'website' => $data['website'] ?? null,
            'primary_color' => strtolower($data['primary_color']),
            'logo_path' => $logoPath,
            'favicon_path' => $faviconPath,
            'updated_by' => $request->user()->id,
        ])->save();

        return back()->with('success', 'Pengaturan brand disimpan.');
    }

    private function storeFile($file, string $prefix): string
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $filename = $prefix.'-'.now()->format('YmdHis').'-'.str()->random(6).'.'.$extension;
        $stored = Storage::disk('public')->putFileAs('branding', $file, $filename);

        if ($stored === false) {
            throw new \RuntimeException('Gagal menyimpan file branding.');
        }

        return 'storage/branding/'.$filename;
    }

    private function deleteFile(?string $path): void
    {
        if (! $path) {
            return;
        }

        if (str_starts_with($path, 'storage/branding/')) {
            Storage::disk('public')->delete(substr($path, strlen('storage/')));

            return;
        }

        if (str_starts_with($path, 'uploads/branding/')) {
            File::delete(public_path($path));
        }
    }

    private function fileUrl(?string $path): ?string
    {
        return $path ? asset($path) : null;
    }
}
