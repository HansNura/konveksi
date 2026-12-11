<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    protected $guarded = [];

    public function jobRole()
    {
        return $this->belongsTo(JobRole::class, 'job_role_id');
    }

    public function salaryLevel()
    {
        return $this->belongsTo(SalaryLevel::class, 'salary_level_id');
    }

    public function workSchedule()
    {
        return $this->belongsTo(WorkSchedule::class, 'work_schedule_id');
    }

    public function attendanceLogs()
    {
        return $this->hasMany(AttendanceLog::class, 'employee_id');
    }

    public function payrollItems()
    {
        return $this->hasMany(PayrollItem::class, 'employee_id');
    }

    public function cashAdvances()
    {
        return $this->hasMany(CashAdvance::class, 'employee_id');
    }

    public function salaryHistories()
    {
        return $this->hasMany(EmployeeSalaryHistory::class, 'employee_id');
    }
}
