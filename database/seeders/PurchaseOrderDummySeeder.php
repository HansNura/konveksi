<?php

namespace Database\Seeders;

use App\Models\GoodsReceipt;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\ItemLot;
use App\Models\ItemVendorHistory;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PurchaseOrderDummySeeder extends Seeder
{
    private ?int $adminId = null;

    private ?int $direksiId = null;

    private DocumentNumberService $numbers;

    private int $deliveryNoteSeq = 1;

    public function run(): void
    {
        if (PurchaseOrder::query()->exists()) {
            $this->command?->info('PO dummy dilewati: purchase order sudah ada.');

            return;
        }

        $admin = User::where('username', 'admin_konveksi')->first();
        $direksi = User::where('username', 'direksi')->first();
        if (! $admin || ! $direksi) {
            $this->command?->warn('PO dummy dilewati: user admin/direksi belum ada.');

            return;
        }

        $this->adminId = (int) $admin->id;
        $this->direksiId = (int) $direksi->id;
        $this->numbers = app(DocumentNumberService::class);

        $warehouses = Warehouse::whereIn('code', ['KAIN', 'AKSESORIS'])->get()->keyBy('code');
        $vendors = Vendor::orderBy('id')->get()->keyBy('code');
        $items = InventoryItem::query()
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('group_type', 'BAHAN_BAKU'))
            ->whereDoesntHave('variants')
            ->get()
            ->keyBy('sku');
        $ledgerRows = InventoryLedger::query()
            ->where('transaction_type', 'GOODS_RECEIPT')
            ->where('reference_type', 'goods_receipts')
            ->where('reference_id', 0)
            ->where('reference_number', 'like', 'GR/%')
            ->get()
            ->keyBy('item_id');

        if (
            $items->isEmpty()
            || $ledgerRows->isEmpty()
            || ! $warehouses->has('KAIN')
            || ! $warehouses->has('AKSESORIS')
            || $vendors->isEmpty()
        ) {
            $this->command?->warn('PO dummy dilewati: data inventori/vendor belum lengkap.');

            return;
        }

        DB::transaction(function () use ($warehouses, $vendors, $items, $ledgerRows) {
            $today = now()->startOfDay();
            $historicalReceiptDate = Carbon::parse($ledgerRows->first()->created_at)->startOfDay();
            $historicalOrderDate = $historicalReceiptDate->copy()->subDays(8);
            $historicalEta = $historicalReceiptDate->copy();
            $historicalApprovedAt = $historicalOrderDate->copy()->addDay()->setTime(10, 0);

            $vendorFor = fn (string $code) => $vendors->get($code) ?? $vendors->first();

            $historyLine = function (string $sku, ?float $orderedOverride = null) use ($items, $ledgerRows) {
                $item = $items->get($sku);
                if (! $item) {
                    throw new RuntimeException("Item bahan baku {$sku} tidak ditemukan.");
                }
                $ledger = $ledgerRows->get($item->id);
                if (! $ledger) {
                    throw new RuntimeException("Baris ledger penerimaan untuk {$sku} tidak ditemukan.");
                }
                $received = (float) $ledger->qty_in;

                return [
                    'sku' => $sku,
                    'item' => $item,
                    'unit_price' => (float) $ledger->unit_cost,
                    'ordered_qty' => $orderedOverride ?? $received,
                    'received_qty' => $received,
                    'ledger' => $ledger,
                ];
            };

            $newLine = function (string $sku, float $qty, ?float $price = null) use ($items) {
                $item = $items->get($sku);
                if (! $item) {
                    throw new RuntimeException("Item bahan baku {$sku} tidak ditemukan.");
                }

                return [
                    'sku' => $sku,
                    'item' => $item,
                    'unit_price' => $price ?? (float) $item->last_purchase_price,
                    'ordered_qty' => $qty,
                    'received_qty' => 0.0,
                    'ledger' => null,
                ];
            };

            $createOrder = function (
                string $vendorCode,
                string $warehouseCode,
                string $status,
                Carbon $orderDate,
                ?Carbon $eta,
                bool $requiresApproval,
                ?Carbon $approvedAt,
                string $notes,
                array $lines
            ) use ($warehouses, $vendorFor) {
                $vendor = $vendorFor($vendorCode);
                $warehouse = $warehouses->get($warehouseCode);
                if (! $vendor || ! $warehouse) {
                    throw new RuntimeException('Vendor atau gudang untuk PO dummy tidak ditemukan.');
                }

                $total = round(array_sum(array_map(
                    fn ($line) => round($line['ordered_qty'] * $line['unit_price'], 2),
                    $lines
                )), 2);
                $createdAt = $orderDate->copy()->setTime(9, 0);

                $po = PurchaseOrder::create([
                    'po_number' => $this->numbers->next('PO', $orderDate),
                    'vendor_id' => $vendor->id,
                    'warehouse_id' => $warehouse->id,
                    'order_date' => $orderDate->toDateString(),
                    'expected_delivery_date' => $eta?->toDateString(),
                    'status' => $status,
                    'total_amount' => $total,
                    'requires_approval' => $requiresApproval,
                    'approved_by' => $approvedAt ? $this->direksiId : null,
                    'approved_at' => $approvedAt,
                    'notes' => $notes,
                    'created_by' => $this->adminId,
                    'created_at' => $createdAt,
                    'updated_at' => $approvedAt ?? $createdAt,
                ]);

                $lineModels = [];
                foreach ($lines as $line) {
                    $subtotal = round($line['ordered_qty'] * $line['unit_price'], 2);
                    $poItem = $po->items()->create([
                        'item_id' => $line['item']->id,
                        'unit_name' => $line['item']->base_unit,
                        'conversion_ratio' => 1,
                        'ordered_qty' => $line['ordered_qty'],
                        'ordered_qty_base' => $line['ordered_qty'],
                        'received_qty' => $line['received_qty'],
                        'received_qty_base' => $line['received_qty'],
                        'unit_price' => $line['unit_price'],
                        'subtotal' => $subtotal,
                        'created_at' => $createdAt,
                    ]);
                    $lineModels[$line['sku']] = array_merge($line, ['po_item' => $poItem]);
                }

                return [$po, $lineModels];
            };

            $attachReceipt = function (
                PurchaseOrder $po,
                array $lines,
                Carbon $receiptAt,
                string $status,
                string $notes
            ) use ($warehouses) {
                $warehouse = $warehouses->get(
                    $po->warehouse?->code ?? ''
                );
                if (! $warehouse) {
                    throw new RuntimeException('Gudang PO dummy tidak ditemukan.');
                }

                $receiptMonth = $receiptAt->format('Ym');
                $deliveryRef = 'SJ/'.$receiptMonth.'/'.str_pad(
                    (string) $this->deliveryNoteSeq++,
                    4,
                    '0',
                    STR_PAD_LEFT
                );
                $grNumber = $this->numbers->next('GR', $receiptAt);

                $receipt = GoodsReceipt::create([
                    'gr_number' => $grNumber,
                    'purchase_order_id' => $po->id,
                    'warehouse_id' => $warehouse->id,
                    'receipt_date' => $receiptAt->toDateString(),
                    'delivery_note_ref' => $deliveryRef,
                    'received_by' => $this->adminId,
                    'status' => $status,
                    'notes' => $notes,
                    'idempotency_key' => 'DUMMY-'.str_replace(['/', '\\'], '-', $grNumber),
                    'created_at' => $receiptAt,
                ]);

                foreach ($lines as $line) {
                    $qty = (float) $line['received_qty'];
                    if ($qty <= 0) {
                        continue;
                    }

                    $item = $line['item'];
                    $unitPrice = (float) $line['unit_price'];
                    $isFabric = $item->base_unit === 'METER';

                    $receiptItem = $receipt->items()->create([
                        'po_item_id' => $line['po_item']->id,
                        'item_id' => $item->id,
                        'unit_name' => $item->base_unit,
                        'received_qty' => $qty,
                        'conversion_ratio' => 1,
                        'base_qty' => $qty,
                        'unit_price' => $unitPrice,
                        'actual_unit_price' => $unitPrice,
                        'defect_qty' => 0,
                        'created_at' => $receiptAt,
                    ]);

                    $lot = ItemLot::create([
                        'item_id' => $item->id,
                        'warehouse_id' => $warehouse->id,
                        'goods_receipt_item_id' => $receiptItem->id,
                        'lot_number' => ($isFabric ? 'LOT-' : 'BATCH-')
                            .$item->sku.'-'.$receiptAt->format('md'),
                        'color_lot' => $isFabric ? $item->color : null,
                        'roll_serial' => $isFabric
                            ? 'ROLL-'.$receiptAt->format('md').'-'.str_pad(
                                (string) $item->id,
                                4,
                                '0',
                                STR_PAD_LEFT
                            )
                            : null,
                        'actual_length' => $isFabric ? $qty : null,
                        'remaining_qty' => $qty,
                        'received_at' => $receiptAt,
                        'created_at' => $receiptAt,
                    ]);

                    ItemVendorHistory::create([
                        'item_id' => $item->id,
                        'vendor_id' => $po->vendor_id,
                        'purchase_order_id' => $po->id,
                        'unit_price' => $unitPrice,
                        'price_date' => $receiptAt->toDateString(),
                        'created_at' => $receiptAt,
                    ]);

                    if ($line['ledger']) {
                        $line['ledger']->update([
                            'lot_id' => $lot->id,
                            'reference_type' => 'goods_receipts',
                            'reference_id' => $receipt->id,
                            'reference_number' => $grNumber,
                            'notes' => 'Penerimaan dari '.$po->po_number,
                        ]);
                    }
                }

                return $receipt;
            };

            [$poA, $linesA] = $createOrder(
                'VND-WS-001',
                'KAIN',
                'COMPLETED',
                $historicalOrderDate,
                $historicalEta,
                true,
                $historicalApprovedAt,
                'Pengadaan bahan baku kain bulanan.',
                [
                    $historyLine('KAIN-101-HITAM'),
                    $historyLine('KAIN-101-PUTIH'),
                    $historyLine('KAIN-101-NAVY'),
                    $historyLine('KAIN-102-PUTIH'),
                    $historyLine('KAIN-102-HITAM'),
                ]
            );
            $attachReceipt(
                $poA,
                [
                    $linesA['KAIN-101-HITAM'],
                    $linesA['KAIN-101-PUTIH'],
                    $linesA['KAIN-101-NAVY'],
                ],
                Carbon::parse($linesA['KAIN-101-HITAM']['ledger']->created_at),
                'PARTIAL',
                'Pengiriman tahap 1: Katun Combed 30s.'
            );
            $attachReceipt(
                $poA,
                [
                    $linesA['KAIN-102-PUTIH'],
                    $linesA['KAIN-102-HITAM'],
                ],
                Carbon::parse($linesA['KAIN-102-PUTIH']['ledger']->created_at),
                'COMPLETED',
                'Pengiriman tahap 2: Katun Combed 24s, PO selesai.'
            );

            [$poB, $linesB] = $createOrder(
                'VND-WS-002',
                'KAIN',
                'COMPLETED',
                $historicalOrderDate,
                $historicalEta,
                true,
                $historicalApprovedAt,
                'Pengadaan kain drill, oxford, dan rayon.',
                [
                    $historyLine('KAIN-103-NAVY'),
                    $historyLine('KAIN-103-KHAKI'),
                    $historyLine('KAIN-104-PUTIH'),
                    $historyLine('KAIN-104-BIRU'),
                    $historyLine('KAIN-104-HITAM'),
                    $historyLine('KAIN-106-ABU'),
                    $historyLine('KAIN-106-MAROON'),
                ]
            );
            $attachReceipt(
                $poB,
                array_values($linesB),
                Carbon::parse($linesB['KAIN-103-NAVY']['ledger']->created_at),
                'COMPLETED',
                'Penerimaan lengkap sesuai PO.'
            );

            [$poC, $linesC] = $createOrder(
                'VND-WS-001',
                'KAIN',
                'PARTIALLY_RECEIVED',
                $historicalOrderDate,
                $historicalEta,
                false,
                null,
                'Diterima sebagian; kekurangan kirim menyusul.',
                [
                    $historyLine('KAIN-105-NATURAL', 60.0),
                ]
            );
            $attachReceipt(
                $poC,
                array_values($linesC),
                Carbon::parse($linesC['KAIN-105-NATURAL']['ledger']->created_at),
                'PARTIAL',
                'Baru diterima 40,5 meter dari 60 meter yang dipesan.'
            );

            [$poD, $linesD] = $createOrder(
                'VND-002',
                'AKSESORIS',
                'COMPLETED',
                $historicalOrderDate,
                $historicalEta,
                false,
                null,
                'Pembelian kancing rutin.',
                [
                    $historyLine('AKS-101-PUTIH'),
                    $historyLine('AKS-101-HITAM'),
                ]
            );
            $attachReceipt(
                $poD,
                array_values($linesD),
                Carbon::parse($linesD['AKS-101-PUTIH']['ledger']->created_at),
                'COMPLETED',
                'Penerimaan lengkap sesuai PO.'
            );

            [$poE, $linesE] = $createOrder(
                'VND-WS-007',
                'AKSESORIS',
                'COMPLETED',
                $historicalOrderDate,
                $historicalEta,
                false,
                null,
                'Pembelian benang jahit rutin.',
                [
                    $historyLine('AKS-102-HITAM'),
                    $historyLine('AKS-102-PUTIH'),
                ]
            );
            $attachReceipt(
                $poE,
                array_values($linesE),
                Carbon::parse($linesE['AKS-102-HITAM']['ledger']->created_at),
                'COMPLETED',
                'Penerimaan lengkap sesuai PO.'
            );

            [$poF, $linesF] = $createOrder(
                'VND-WS-009',
                'AKSESORIS',
                'COMPLETED',
                $historicalOrderDate,
                $historicalEta,
                false,
                null,
                'Pembelian label woven.',
                [
                    $historyLine('AKS-103-STD'),
                ]
            );
            $attachReceipt(
                $poF,
                array_values($linesF),
                Carbon::parse($linesF['AKS-103-STD']['ledger']->created_at),
                'COMPLETED',
                'Penerimaan lengkap sesuai PO.'
            );

            [$poG, $linesG] = $createOrder(
                'VND-WS-003',
                'AKSESORIS',
                'PARTIALLY_RECEIVED',
                $historicalOrderDate,
                $historicalEta,
                false,
                null,
                'Diterima sebagian; sisa zipper menyusul.',
                [
                    $historyLine('AKS-104-HITAM-18', 120.0),
                    $historyLine('AKS-104-HITAM-20', 150.0),
                    $historyLine('AKS-104-PUTIH-20'),
                ]
            );
            $attachReceipt(
                $poG,
                array_values($linesG),
                Carbon::parse($linesG['AKS-104-HITAM-18']['ledger']->created_at),
                'PARTIAL',
                'Diterima sebagian sesuai pengiriman vendor.'
            );

            $createOrder(
                'VND-WS-004',
                'AKSESORIS',
                'CANCELLED',
                $today->copy()->subDays(5),
                $today->copy()->addDays(2),
                false,
                null,
                'Dibatalkan karena duplikasi pesanan dengan PO lain.',
                [
                    $newLine('AKS-101-PUTIH', 500.0),
                ]
            );

            $createOrder(
                'VND-WS-001',
                'KAIN',
                'REJECTED',
                $today->copy()->subDays(4),
                $today->copy()->addDays(3),
                true,
                null,
                '[REJECT] Harga satuan di atas kesepakatan; mohon revisi penawaran.',
                [
                    $newLine('KAIN-101-HITAM', 120.0, 48000.0),
                ]
            );

            $createOrder(
                'VND-WS-002',
                'KAIN',
                'APPROVED',
                $today->copy()->subDays(3),
                $today->copy()->addDays(4),
                true,
                $today->copy()->subDays(2)->setTime(10, 0),
                'Restock bahan baku sesuai jadwal produksi minggu depan.',
                [
                    $newLine('KAIN-103-NAVY', 80.0),
                    $newLine('KAIN-104-HITAM', 50.0),
                ]
            );

            $createOrder(
                'VND-WS-004',
                'AKSESORIS',
                'ORDERED',
                $today->copy()->subDays(2),
                $today->copy()->addDays(5),
                false,
                null,
                'Pembelian aksesoris rutin bulanan.',
                [
                    $newLine('AKS-102-PUTIH', 100.0),
                    $newLine('AKS-103-STD', 1000.0),
                ]
            );

            $createOrder(
                'VND-WS-001',
                'KAIN',
                'PENDING_APPROVAL',
                $today->copy()->subDay(),
                $today->copy()->addDays(6),
                true,
                null,
                'Restock kain untuk produksi batch berikutnya.',
                [
                    $newLine('KAIN-101-NAVY', 100.0),
                    $newLine('KAIN-102-HITAM', 100.0),
                ]
            );
        });

        $this->command?->info('PO dummy siap: '.PurchaseOrder::count().' PO, '.GoodsReceipt::count().' GR.');
    }
}
