<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ItemCategory extends Model
{
    protected $guarded = [];

    public function items()
    {
        return $this->hasMany(InventoryItem::class, 'category_id');
    }
}
