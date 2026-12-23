<?php

namespace App\Services;

use App\Models\DocumentSequence;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DocumentNumberService
{
    private const SOURCES = [
        'PO' => ['purchase_orders', 'po_number'],
        'GR' => ['goods_receipts', 'gr_number'],
        'SJ' => ['delivery_orders', 'do_number'],
        'PR' => ['payrolls', 'payroll_number'],
        'OPN' => ['stock_opnames', 'opname_number'],
        'TRF' => ['warehouse_transfers', 'transfer_number'],
        'KOR' => ['inventory_ledger', 'reference_number'],
        'SPK' => ['spk_productions', 'spk_number'],
    ];

    public function next(string $type, Carbon $date): string
    {
        return DB::transaction(function () use ($type, $date) {
            $period = $date->format('Ym');
            $prefix = sprintf('%s/%s/', $type, $period);
            $existingMax = $this->maxExistingNumber($type, $prefix);

            $sequence = DocumentSequence::where('doc_type', $type)
                ->where('period_key', $period)
                ->lockForUpdate()
                ->first();

            $next = max((int) ($sequence?->last_number ?? 0), $existingMax) + 1;

            if ($sequence) {
                $sequence->update(['last_number' => $next]);
            } else {
                DocumentSequence::create([
                    'doc_type' => $type,
                    'period_key' => $period,
                    'last_number' => $next,
                ]);
            }

            return sprintf('%s/%s/%04d', $type, $period, $next);
        });
    }

    private function maxExistingNumber(string $type, string $prefix): int
    {
        $source = self::SOURCES[$type] ?? null;

        if (! $source) {
            return 0;
        }

        [$table, $column] = $source;

        return (int) (DB::table($table)
            ->where($column, 'like', $prefix.'%')
            ->pluck($column)
            ->map(fn ($number) => (int) substr((string) $number, strlen($prefix)))
            ->max() ?? 0);
    }
}
