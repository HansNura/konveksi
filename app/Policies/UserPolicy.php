<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->hasRole('ADMIN');
    }

    public function create(User $actor): bool
    {
        return $actor->hasRole('ADMIN');
    }

    public function update(User $actor, User $target): bool
    {
        if ($actor->isSuperAdmin()) {
            return $actor->id !== $target->id || $target->is_active;
        }

        if (! $actor->hasRole('ADMIN') || $target->hasRole('DIREKSI')) {
            return false;
        }

        return $actor->id !== $target->id || $target->is_active;
    }

    public function delete(User $actor, User $target): bool
    {
        if ($actor->isSuperAdmin()) {
            return $actor->id !== $target->id;
        }

        return $actor->hasRole('ADMIN')
            && ! $target->hasRole('DIREKSI')
            && $actor->id !== $target->id;
    }
}
