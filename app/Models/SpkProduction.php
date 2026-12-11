<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SpkProduction extends Model
{
    protected $guarded = [];

    public function items()
    {
        return $this->hasMany(SpkItem::class, 'spk_production_id');
    }

    public function materials()
    {
        return $this->hasMany(SpkMaterial::class, 'spk_production_id');
    }

    public function returns()
    {
        return $this->hasMany(SpkReturn::class, 'spk_production_id');
    }

    public function outputs()
    {
        return $this->hasMany(SpkOutput::class, 'spk_production_id');
    }

    public function tailor()
    {
        return $this->belongsTo(Employee::class, 'tailor_employee_id');
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }
}
