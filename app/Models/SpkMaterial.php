<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SpkMaterial extends Model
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

    public function warehouse()
    {
        return $this->belongsTo(Warehouse::class, 'warehouse_id');
    }
}
