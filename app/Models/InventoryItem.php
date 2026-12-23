<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class InventoryItem extends Model
{
    protected $guarded = [];

    protected static function booted(): void
    {
        static::creating(function (InventoryItem $item) {
            if (blank($item->public_token)) {
                $item->public_token = (string) Str::uuid();
            }
        });
    }

    public function category()
    {
        return $this->belongsTo(ItemCategory::class, 'category_id');
    }

    public function parent()
    {
        return $this->belongsTo(InventoryItem::class, 'parent_item_id');
    }

    public function variants()
    {
        return $this->hasMany(InventoryItem::class, 'parent_item_id');
    }

    public function stocks()
    {
        return $this->hasMany(InventoryStock::class, 'item_id');
    }

    public function units()
    {
        return $this->hasMany(ItemUnit::class, 'item_id');
    }

    public function materials()
    {
        return $this->hasMany(ItemMaterial::class, 'item_id');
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
