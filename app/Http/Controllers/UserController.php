<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    private const ROLES = ['SUPER_ADMIN', 'ADMIN', 'ADMIN_GUDANG', 'ADMIN_ABSENSI', 'GUDANG', 'MANDOR', 'DIREKSI'];

    public function index(): Response
    {
        Gate::authorize('viewAny', User::class);

        return Inertia::render('Users/Index', [
            'users' => User::with('roles')->orderBy('name')->get()->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'roles' => $user->getRoleNames()->values(),
                'is_active' => $user->is_active,
                'is_direksi' => $user->hasRole('DIREKSI'),
                'can_manage' => request()->user()?->can('update', $user) ?? false,
                'can_delete' => request()->user()?->can('delete', $user) ?? false,
                'must_change_password' => (bool) $user->must_change_password,
                'failed_login_attempts' => (int) $user->failed_login_attempts,
                'locked_until' => $user->locked_until?->toDateTimeString(),
                'last_login_at' => $user->last_login_at?->toDateTimeString(),
            ]),
            'roles' => array_values(array_filter(
                self::ROLES,
                fn (string $role) => $role !== 'DIREKSI'
                    || (request()->user()?->isSuperAdmin() ?? false)
            )),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', User::class);
        $data = $this->validated($request);

        $user = User::create([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'is_active' => true,
            'must_change_password' => true,
        ]);
        $user->syncRoles([$data['role']]);

        return back()->with('success', 'Akun pengguna dibuat.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('update', $user);
        $data = $this->validated($request, $user, true);

        if ($request->user()->id === $user->id
            && $user->isSuperAdmin()
            && ($data['role'] !== 'SUPER_ADMIN' || ! ($data['is_active'] ?? true))) {
            return back()->withErrors(['role' => 'Super Admin tidak dapat menurunkan atau menonaktifkan dirinya sendiri.']);
        }

        if ($request->user()->id === $user->id
            && $data['role'] !== 'ADMIN'
            && ! $user->isSuperAdmin()
            && $user->hasRole('ADMIN')) {
            return back()->withErrors(['role' => 'Admin tidak dapat menurunkan perannya sendiri.']);
        }

        $user->update([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'],
            'is_active' => $data['is_active'] ?? true,
        ]);
        $user->syncRoles([$data['role']]);

        return back()->with('success', 'Akun pengguna diperbarui.');
    }

    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('update', $user);
        $data = $request->validate([
            'password' => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],
        ]);

        $user->update([
            'password' => Hash::make($data['password']),
            'must_change_password' => true,
            'failed_login_attempts' => 0,
            'locked_until' => null,
        ]);

        return back()->with('success', 'Sandi direset. Pengguna wajib mengganti sandi saat login.');
    }

    public function activate(User $user): RedirectResponse
    {
        Gate::authorize('update', $user);
        $user->update(['is_active' => true]);

        return back()->with('success', 'Akun pengguna diaktifkan.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('delete', $user);
        $user->update(['is_active' => false]);

        return back()->with('success', 'Akun pengguna dinonaktifkan.');
    }

    private function validated(Request $request, ?User $user = null, bool $withStatus = false): array
    {
        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:50', Rule::unique('users', 'username')->ignore($user?->id)],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user?->id)],
            'role' => ['required', 'string'],
        ];

        if (! $user) {
            $rules['password'] = ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()];
        }
        if ($withStatus) {
            $rules['is_active'] = ['boolean'];
        }

        $data = $request->validate($rules);
        if (! in_array($data['role'], self::ROLES, true)) {
            abort(403, 'Peran tidak diizinkan.');
        }
        if ($data['role'] === 'SUPER_ADMIN' && ! $request->user()->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin dapat memberikan peran Super Admin.');
        }
        if ($data['role'] === 'DIREKSI' && ! $request->user()->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin dapat memberikan peran Direksi.');
        }

        return $data;
    }
}
