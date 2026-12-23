<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CashAdvance extends Model
{
    protected $guarded = [];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }

    public function mutations()
    {
        return $this->hasMany(CashAdvanceMutation::class, 'cash_advance_id')->orderBy('occurred_at')->orderBy('id');
    }
}
