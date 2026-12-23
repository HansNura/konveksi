<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CashAdvanceMutation extends Model
{
    protected $guarded = [];

    public $timestamps = false;

    protected static function booted(): void
    {
        static::creating(function (CashAdvanceMutation $mutation) {
            $mutation->created_at ??= now();
        });

        static::updating(fn () => false);
        static::deleting(fn () => false);
    }

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'principal_after' => 'float',
            'outstanding_after' => 'float',
            'installment_before' => 'float',
            'installment_after' => 'float',
            'occurred_at' => 'date:Y-m-d',
            'created_at' => 'datetime',
        ];
    }

    public function cashAdvance()
    {
        return $this->belongsTo(CashAdvance::class, 'cash_advance_id');
    }

    public function payroll()
    {
        return $this->belongsTo(Payroll::class, 'payroll_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
