<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Payroll extends Model
{
    protected $guarded = [];

    protected static function booted(): void
    {
        static::creating(function (Payroll $payroll) {
            if (blank($payroll->public_token)) {
                $payroll->public_token = (string) Str::uuid();
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'public_token';
    }

    public function items()
    {
        return $this->hasMany(PayrollItem::class, 'payroll_id');
    }

    public function submittedBy()
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
