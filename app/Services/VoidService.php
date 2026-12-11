<?php

namespace App\Services;

use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\User;
use App\Models\VoidTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VoidService
{
    public function void(InventoryLedger $ledger, User $actor, string $reason): VoidTransaction
    {
        if ($ledger->transaction_type === 'VOID_REVERSAL') {
            throw ValidationException::withMessages(['ledger' => 'Jurnal balik tidak dapat di-void lagi.']);
        }

        if ($ledger->created_at->lt(now()->subHours(24))) {
            throw ValidationException::withMessages(['ledger' => 'Void hanya boleh maksimal 24 jam setelah transaksi.']);
        }

        if (VoidTransaction::where('original_ledger_id', $ledger->id)->exists()) {
            throw ValidationException::withMessages(['ledger' => 'Transaksi ini sudah pernah di-void.']);
        }

        return DB::transaction(function () use ($ledger, $actor, $reason) {
            $stock = InventoryStock::where('warehouse_id', $ledger->warehouse_id)
                ->where('item_id', $ledger->item_id)
                ->lockForUpdate()
                ->firstOrFail();

            $qtyIn = (float) $ledger->qty_in;
            $qtyOut = (float) $ledger->qty_out;

            if ($qtyIn > 0 && (float) $stock->qty < $qtyIn) {
                throw ValidationException::withMessages(['ledger' => 'Stok tidak cukup untuk membalik transaksi masuk.']);
            }

            $newQty = (float) $stock->qty - $qtyIn + $qtyOut;
            if ($newQty < 0) {
                throw ValidationException::withMessages(['ledger' => 'Pembalikan akan membuat stok negatif.']);
            }

            $stock->update(['qty' => $newQty]);

            $reversal = InventoryLedger::create([
                'item_id' => $ledger->item_id,
                'warehouse_id' => $ledger->warehouse_id,
                'lot_id' => $ledger->lot_id,
                'transaction_type' => 'VOID_REVERSAL',
                'reference_type' => 'void_transactions',
                'reference_id' => 0,
                'reference_number' => 'VOID/'.$ledger->reference_number,
                'qty_in' => $qtyOut,
                'qty_out' => $qtyIn,
                'balance_after' => $newQty,
                'unit_cost' => $ledger->unit_cost,
                'notes' => 'Pembalikan: '.$reason,
                'created_by' => $actor->id,
            ]);

            $void = VoidTransaction::create([
                'original_ledger_id' => $ledger->id,
                'reversal_ledger_id' => $reversal->id,
                'reason' => $reason,
                'voided_by' => $actor->id,
            ]);

            $reversal->update(['reference_id' => $void->id]);

            return $void;
        });
    }
}
