<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InventoryItem extends Model
{
    protected $guarded = [];

    public function category()
    {
        return $this->belongsTo(ItemCategory::class, 'category_id');
    }

    public function stocks()
    {
        return $this->hasMany(InventoryStock::class, 'item_id');
    }

    public function units()
    {
        return $this->hasMany(ItemUnit::class, 'item_id');
    }

    public function lots()
    {
        return $this->hasMany(ItemLot::class, 'item_id');
    }

    public function ledger()
    {
        return $this->hasMany(InventoryLedger::class, 'item_id');
    }
}
