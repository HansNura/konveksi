<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Warehouse extends Model
{
    protected $guarded = [];

    protected static function booted(): void
    {
        static::creating(function (Warehouse $warehouse) {
            if (blank($warehouse->public_token)) {
                $warehouse->public_token = (string) Str::uuid();
            }
        });
    }

    public function stocks()
    {
        return $this->hasMany(InventoryStock::class, 'warehouse_id');
    }

    public function transfersFrom()
    {
        return $this->hasMany(WarehouseTransfer::class, 'from_warehouse_id');
    }

    public function transfersTo()
    {
        return $this->hasMany(WarehouseTransfer::class, 'to_warehouse_id');
    }
}
