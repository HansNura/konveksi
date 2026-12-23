<?php

namespace App\Jobs;

use App\Models\Payroll;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\PayrollSlipZipService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\URL;

class GeneratePayrollSlipZip implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $payrollId,
        public int $userId,
    ) {}

    public function handle(PayrollSlipZipService $service, NotificationService $notifications): void
    {
        $payroll = Payroll::findOrFail($this->payrollId);
        $file = $service->build($payroll);

        $link = URL::temporarySignedRoute(
            'payroll.slips.download',
            now()->addHours(24),
            ['payroll' => $payroll->public_token, 'file' => basename($file)]
        );

        $notifications->sendToUser(
            User::findOrFail($this->userId),
            'Slip gaji siap diunduh',
            'ZIP slip '.$payroll->payroll_number.' telah selesai diproses.',
            $link
        );
    }
}
