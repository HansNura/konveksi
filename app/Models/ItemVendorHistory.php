<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ItemVendorHistory extends Model
{
    protected $guarded = [];

    public $timestamps = false;

    public function item()
    {
        return $this->belongsTo(InventoryItem::class, 'item_id');
    }

    public function vendor()
    {
        return $this->belongsTo(Vendor::class, 'vendor_id');
    }
}
