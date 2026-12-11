<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobRole extends Model
{
    protected $guarded = [];

    public function division()
    {
        return $this->belongsTo(Division::class, 'division_id');
    }

    public function employees()
    {
        return $this->hasMany(Employee::class, 'job_role_id');
    }
}
