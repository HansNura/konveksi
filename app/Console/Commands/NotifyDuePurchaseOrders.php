<?php

namespace App\Console\Commands;

use App\Models\Notification;
use App\Models\PurchaseOrder;
use App\Services\NotificationService;
use Illuminate\Console\Command;

class NotifyDuePurchaseOrders extends Command
{
    protected $signature = 'notifications:po-due';

    protected $description = 'Kirim notifikasi PO yang jatuh tempo';

    public function handle(NotificationService $notifications): int
    {
        PurchaseOrder::whereNotNull('expected_delivery_date')
            ->whereDate('expected_delivery_date', '<=', now()->toDateString())
            ->whereNotIn('status', ['COMPLETED', 'CANCELLED', 'REJECTED'])
            ->get()
            ->each(function (PurchaseOrder $order) use ($notifications) {
                $link = route('purchasing.index');
                $exists = Notification::where('link_url', $link)
                    ->where('title', 'PO jatuh tempo')
                    ->where('message', 'like', $order->po_number.'%')
                    ->whereDate('created_at', now()->toDateString())
                    ->exists();

                if (! $exists) {
                    $notifications->sendToRoles(
                        ['ADMIN', 'ADMIN_GUDANG', 'DIREKSI'],
                        'PO jatuh tempo',
                        $order->po_number.' · '.$order->expected_delivery_date,
                        $link
                    );
                }
            });

        return self::SUCCESS;
    }
}
