<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Division extends Model
{
    protected $guarded = [];

    public function jobRoles()
    {
        return $this->hasMany(JobRole::class, 'division_id');
    }

    public function allowanceRates()
    {
        return $this->hasMany(DivisionAllowanceRate::class, 'division_id');
    }
}
