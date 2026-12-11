<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VoidTransaction extends Model
{
    protected $guarded = [];

    public $timestamps = false;

    public function originalLedger()
    {
        return $this->belongsTo(InventoryLedger::class, 'original_ledger_id');
    }

    public function reversalLedger()
    {
        return $this->belongsTo(InventoryLedger::class, 'reversal_ledger_id');
    }
}
