<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalaryLevelHistory extends Model
{
    protected $guarded = [];

    public $timestamps = false;

    public function salaryLevel()
    {
        return $this->belongsTo(SalaryLevel::class, 'salary_level_id');
    }
}
