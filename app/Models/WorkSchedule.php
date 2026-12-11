<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WorkSchedule extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'active_days' => 'array',
        ];
    }

    public function employees()
    {
        return $this->hasMany(Employee::class, 'work_schedule_id');
    }
}
