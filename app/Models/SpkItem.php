<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SpkItem extends Model
{
    protected $guarded = [];

    public $timestamps = false;

    public function spk()
    {
        return $this->belongsTo(SpkProduction::class, 'spk_production_id');
    }

    public function item()
    {
        return $this->belongsTo(InventoryItem::class, 'item_id');
    }
}
