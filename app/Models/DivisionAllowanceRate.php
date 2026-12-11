<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DivisionAllowanceRate extends Model
{
    protected $guarded = [];

    public $timestamps = false;

    public function division()
    {
        return $this->belongsTo(Division::class, 'division_id');
    }
}
