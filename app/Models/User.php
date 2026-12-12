<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

#[Fillable([
    'name', 'username', 'email', 'password', 'is_active',
    'failed_login_attempts', 'locked_until', 'must_change_password', 'last_login_at',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    use HasRoles {
        hasRole as protected hasRoleDirect;
        hasAnyRole as protected hasAnyRoleDirect;
        hasAllRoles as protected hasAllRolesDirect;
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'must_change_password' => 'boolean',
            'locked_until' => 'datetime',
            'last_login_at' => 'datetime',
        ];
    }

    public function isSuperAdmin(): bool
    {
        return $this->hasRoleDirect('SUPER_ADMIN');
    }

    public function hasRole($roles, ?string $guard = null): bool
    {
        return $this->isSuperAdmin() || $this->hasRoleDirect($roles, $guard);
    }

    public function hasAnyRole(...$roles): bool
    {
        return $this->isSuperAdmin() || $this->hasAnyRoleDirect(...$roles);
    }

    public function hasAllRoles($roles, ?string $guard = null): bool
    {
        return $this->isSuperAdmin() || $this->hasAllRolesDirect($roles, $guard);
    }
}
