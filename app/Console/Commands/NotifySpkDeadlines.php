<?php

namespace App\Console\Commands;

use App\Models\Notification;
use App\Models\SpkProduction;
use App\Services\NotificationService;
use Illuminate\Console\Command;

class NotifySpkDeadlines extends Command
{
    protected $signature = 'notifications:spk-deadline';

    protected $description = 'Kirim notifikasi SPK yang mendekati/melewati tenggat';

    public function handle(NotificationService $notifications): int
    {
        SpkProduction::whereNotNull('deadline_date')
            ->whereDate('deadline_date', '<=', now()->addDays(2)->toDateString())
            ->whereNotIn('status', ['CLOSED', 'CANCELLED'])
            ->get()
            ->each(function (SpkProduction $spk) use ($notifications) {
                $link = route('spk.show', $spk);
                $exists = Notification::where('link_url', $link)
                    ->where('title', 'SPK mendekati tenggat')
                    ->whereDate('created_at', now()->toDateString())
                    ->exists();

                if (! $exists) {
                    $notifications->sendToRoles(
                        ['ADMIN', 'ADMIN_GUDANG', 'MANDOR', 'DIREKSI'],
                        'SPK mendekati tenggat',
                        $spk->spk_number.' · '.$spk->deadline_date,
                        $link
                    );
                }
            });

        return self::SUCCESS;
    }
}
