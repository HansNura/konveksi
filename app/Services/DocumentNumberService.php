<?php

namespace App\Services;

use App\Models\DocumentSequence;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DocumentNumberService
{
    public function next(string $type, Carbon $date): string
    {
        return DB::transaction(function () use ($type, $date) {
            $period = $date->format('Ym');
            $sequence = DocumentSequence::where('doc_type', $type)
                ->where('period_key', $period)
                ->lockForUpdate()
                ->first();

            if (! $sequence) {
                $sequence = DocumentSequence::create([
                    'doc_type' => $type,
                    'period_key' => $period,
                    'last_number' => 0,
                ]);
            }

            $sequence->increment('last_number');

            return sprintf('%s/%s/%04d', $type, $period, $sequence->last_number);
        });
    }
}
