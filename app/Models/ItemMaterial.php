<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ItemMaterial extends Model
{
    protected $guarded = [];

    public function item()
    {
        return $this->belongsTo(InventoryItem::class, 'item_id');
    }

    public function material()
    {
        return $this->belongsTo(InventoryItem::class, 'material_item_id');
    }
}
