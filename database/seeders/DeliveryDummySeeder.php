<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DeliveryDummySeeder extends Seeder
{
    private ?int $adminId = null;

    public function run(): void
    {
        if (DeliveryOrder::query()->exists()) {
            $this->command?->info('Delivery dummy dilewati: surat jalan sudah ada.');

            return;
        }

        $admin = User::where('username', 'admin_konveksi')->first();
        if (! $admin) {
            $this->command?->warn('Delivery dummy dilewati: user admin belum ada.');

            return;
        }

        $warehouse = Warehouse::query()
            ->where('code', 'BARANG_JADI')
            ->where('is_active', true)
            ->first();
        $customers = Customer::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
        $items = InventoryItem::query()
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('group_type', 'BARANG_JADI'))
            ->whereDoesntHave('variants')
            ->orderBy('sku')
            ->get();

        if (! $warehouse || $customers->isEmpty() || $items->isEmpty()) {
            $this->command?->warn('Delivery dummy dilewati: data barang jadi/pelanggan belum lengkap.');

            return;
        }

        $stockRows = InventoryStock::query()
            ->where('warehouse_id', $warehouse->id)
            ->whereIn('item_id', $items->pluck('id'))
            ->get()
            ->keyBy('item_id');

        $availableItems = $items
            ->filter(fn (InventoryItem $item) => (float) ($stockRows->get($item->id)?->qty ?? 0) > 0)
            ->values();

        if ($availableItems->isEmpty()) {
            $this->command?->warn('Delivery dummy dilewati: stok barang jadi kosong.');

            return;
        }

        $this->adminId = (int) $admin->id;
        $numbers = app(DocumentNumberService::class);
        $latestLedgerAt = InventoryLedger::query()
            ->where('warehouse_id', $warehouse->id)
            ->whereIn('item_id', $availableItems->pluck('id'))
            ->max('created_at');
        $latest = $latestLedgerAt ? Carbon::parse($latestLedgerAt) : now()->subDay();
        $endAt = now()->copy()->subMinutes(5);

        if ($latest->gte($endAt)) {
            $latest = $endAt->copy()->subMinutes(60);
        }

        $windowMinutes = max(30, (int) $latest->diffInMinutes($endAt));
        $stepMinutes = max(1, intdiv(max(10, $windowMinutes - 20), 11));
        $startAt = $latest->copy()->addMinutes($windowMinutes >= 60 ? 20 : 5);
        $resolutionGap = max(1, min(20, intdiv($stepMinutes, 2)));

        $statuses = [
            'CANCELLED',
            'CANCELLED',
            'RETURNED',
            'RETURNED',
            'DELIVERED',
            'DELIVERED',
            'DELIVERED',
            'DELIVERED',
            'IN_TRANSIT',
            'IN_TRANSIT',
            'PREPARED',
            'PREPARED',
        ];
        $expeditions = [
            'JNE Trucking',
            'SiCepat Giga',
            'AnterAja Cargo',
            'Lalamove',
            'Armada Sendiri',
        ];
        $drivers = ['Asep', 'Ujang', 'Dadan', 'Iwan', 'Rahmat', 'Agus'];
        $plates = [
            'D 1234 ABC',
            'D 5678 XYZ',
            'D 9012 KLM',
            'B 3456 QRS',
            'D 7890 NOP',
            'B 2468 TUV',
        ];
        $returnReasons = [
            'Alamat tujuan tidak ditemukan saat pengantaran.',
            'Barang cacat saat diterima pelanggan.',
        ];

        $remaining = $stockRows->mapWithKeys(
            fn ($stock) => [$stock->item_id => (float) $stock->qty]
        )->all();
        $avgCosts = $stockRows->mapWithKeys(
            fn ($stock) => [$stock->item_id => (float) $stock->avg_cost]
        )->all();

        DB::transaction(function () use (
            $availableItems,
            $avgCosts,
            $customers,
            $drivers,
            $endAt,
            $expeditions,
            $numbers,
            $plates,
            $remaining,
            $resolutionGap,
            $returnReasons,
            $startAt,
            $statuses,
            $stepMinutes,
            $warehouse
        ) {
            $itemCount = $availableItems->count();
            $returnIndex = 0;

            foreach ($statuses as $index => $status) {
                $dispatchAt = $startAt->copy()->addMinutes($index * $stepMinutes);

                if ($dispatchAt->gt($endAt)) {
                    $dispatchAt = $endAt->copy();
                }

                $resolutionAt = $dispatchAt->copy()->addMinutes($resolutionGap);
                if ($resolutionAt->gt($endAt)) {
                    $resolutionAt = $endAt->copy();
                }

                $customer = $customers[$index % $customers->count()];
                $expedition = $expeditions[$index % count($expeditions)];
                $driver = $drivers[$index % count($drivers)];
                $plate = $plates[$index % count($plates)];
                $lineCount = 1 + ($index % 3);
                $offset = ($index * 2) % $itemCount;

                $lines = [];
                for ($lineNo = 0; $lineNo < $lineCount; $lineNo++) {
                    $item = $availableItems[($offset + $lineNo) % $itemCount];
                    $available = $remaining[$item->id] ?? 0.0;
                    if ($available < 2.0) {
                        continue;
                    }

                    $qty = (float) min($available, 2 + (($index + $lineNo) % 4));
                    if ($qty <= 0) {
                        continue;
                    }

                    $lines[] = [
                        'item' => $item,
                        'qty' => $qty,
                    ];
                }

                if ($lines === []) {
                    continue;
                }

                $baseNotes = match ($status) {
                    'PREPARED' => 'Sudah dikemas dan siap dijemput '.$expedition.'.',
                    'IN_TRANSIT' => 'Dalam perjalanan bersama '.$driver.'.',
                    'DELIVERED' => 'Diterima lengkap oleh '.($customer->pic_name ?: $customer->name).'.',
                    'RETURNED' => 'Barang dikirim '.$dispatchAt->format('d/m/Y').' namun dikembalikan pelanggan.',
                    default => 'Dibatalkan sebelum barang dikirim.',
                };
                $returnReason = null;

                if ($status === 'RETURNED') {
                    $returnReason = $returnReasons[$returnIndex % count($returnReasons)];
                    $returnIndex++;
                    $baseNotes .= "\n[RETUR] ".$returnReason;
                }

                $statusUpdatedAt = $dispatchAt->copy()->addMinutes(min(30, max(1, $stepMinutes)));
                if ($statusUpdatedAt->gt($endAt)) {
                    $statusUpdatedAt = $endAt->copy();
                }

                $number = $numbers->next('SJ', $dispatchAt);
                $order = DeliveryOrder::create([
                    'do_number' => $number,
                    'customer_id' => $customer->id,
                    'warehouse_id' => $warehouse->id,
                    'delivery_date' => $dispatchAt->toDateString(),
                    'destination_address' => $customer->shipping_address ?: 'Bandung',
                    'expedition_name' => $expedition,
                    'vehicle_plate_number' => $plate,
                    'driver_name' => $driver,
                    'status' => $status,
                    'notes' => $baseNotes,
                    'idempotency_key' => 'DUMMY-'.str_replace(['/', '\\'], '-', $number),
                    'created_by' => $this->adminId,
                    'created_at' => $dispatchAt,
                    'updated_at' => in_array($status, ['RETURNED', 'CANCELLED'], true)
                        ? $resolutionAt
                        : $statusUpdatedAt,
                ]);

                foreach ($lines as $line) {
                    $item = $line['item'];
                    $qty = $line['qty'];
                    $newQty = round(($remaining[$item->id] ?? 0.0) - $qty, 2);
                    $remaining[$item->id] = $newQty;
                    $unitCost = (float) ($avgCosts[$item->id] ?? 0.0);

                    InventoryStock::where('warehouse_id', $warehouse->id)
                        ->where('item_id', $item->id)
                        ->update(['qty' => $newQty]);

                    $order->items()->create([
                        'item_id' => $item->id,
                        'size' => $item->size,
                        'shipped_qty' => $qty,
                        'unit_name' => $item->base_unit ?? 'PCS',
                    ]);

                    InventoryLedger::create([
                        'item_id' => $item->id,
                        'warehouse_id' => $warehouse->id,
                        'transaction_type' => 'DISPATCH_OUT',
                        'reference_type' => 'delivery_orders',
                        'reference_id' => $order->id,
                        'reference_number' => $number,
                        'qty_in' => 0,
                        'qty_out' => $qty,
                        'balance_after' => $newQty,
                        'unit_cost' => $unitCost,
                        'value_delta' => round(-1 * $qty * $unitCost, 2),
                        'notes' => 'Pengiriman '.$number,
                        'created_by' => $this->adminId,
                        'created_at' => $dispatchAt,
                    ]);
                }

                if (! in_array($status, ['RETURNED', 'CANCELLED'], true)) {
                    continue;
                }

                $ledgerType = $status === 'RETURNED' ? 'DISPATCH_RETURN' : 'DISPATCH_CANCEL';
                $ledgerNotes = $status === 'RETURNED'
                    ? 'Retur '.$number.': '.$returnReason
                    : 'Pembatalan '.$number;

                foreach ($lines as $line) {
                    $item = $line['item'];
                    $qty = $line['qty'];
                    $newQty = round(($remaining[$item->id] ?? 0.0) + $qty, 2);
                    $remaining[$item->id] = $newQty;
                    $unitCost = (float) ($avgCosts[$item->id] ?? 0.0);

                    InventoryStock::where('warehouse_id', $warehouse->id)
                        ->where('item_id', $item->id)
                        ->update(['qty' => $newQty]);

                    InventoryLedger::create([
                        'item_id' => $item->id,
                        'warehouse_id' => $warehouse->id,
                        'transaction_type' => $ledgerType,
                        'reference_type' => 'delivery_orders',
                        'reference_id' => $order->id,
                        'reference_number' => $number,
                        'qty_in' => $qty,
                        'qty_out' => 0,
                        'balance_after' => $newQty,
                        'unit_cost' => $unitCost,
                        'value_delta' => round($qty * $unitCost, 2),
                        'notes' => $ledgerNotes,
                        'created_by' => $this->adminId,
                        'created_at' => $resolutionAt,
                    ]);
                }
            }
        });

        $this->command?->info(
            'Delivery dummy siap: '.DeliveryOrder::count().' surat jalan.'
        );
    }
}
