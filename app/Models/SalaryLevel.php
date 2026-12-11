<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryLevel extends Model
{
    protected $guarded = [];

    public function histories()
    {
        return $this->hasMany(SalaryLevelHistory::class, 'salary_level_id');
    }

    public function employees()
    {
        return $this->hasMany(Employee::class, 'salary_level_id');
    }
}
