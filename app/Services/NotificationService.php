<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\User;

class NotificationService
{
    public function sendToUser(User|int $user, string $title, string $message, ?string $link = null): void
    {
        Notification::create([
            'user_id' => $user instanceof User ? $user->id : $user,
            'title' => $title,
            'message' => $message,
            'link_url' => $link,
        ]);
    }

    public function sendToRoles(array $roles, string $title, string $message, ?string $link = null): void
    {
        User::role($roles)->get()->each(function (User $user) use ($title, $message, $link) {
            Notification::create([
                'user_id' => $user->id,
                'title' => $title,
                'message' => $message,
                'link_url' => $link,
            ]);
        });
    }
}
