<?php

namespace App\Services;

use App\Models\AttendanceLog;
use App\Models\CashAdvance;
use App\Models\DivisionAllowanceRate;
use App\Models\Employee;
use App\Models\EmployeeSalaryHistory;
use App\Models\Payroll;
use App\Models\PayrollConfig;
use App\Models\PayrollItem;
use App\Models\PenaltyRule;
use App\Models\PieceRateRate;
use App\Models\SalaryLevelHistory;
use App\Models\SpkProduction;
use App\Models\User;
use App\Models\WorkCalendar;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PayrollCalculator
{
    public function __construct(private readonly DocumentNumberService $numbers) {}

    public function generate(Carbon $start, Carbon $end, User $actor): Payroll
    {
        if ($start->gt($end)) {
            throw ValidationException::withMessages(['period_start' => 'Tanggal mulai harus sebelum tanggal akhir.']);
        }

        $overlap = Payroll::query()
            ->whereIn('status', ['SUBMITTED_FOR_APPROVAL', 'APPROVED', 'PAID'])
            ->where('period_start', '<=', $end->toDateString())
            ->where('period_end', '>=', $start->toDateString())
            ->exists();

        if ($overlap) {
            throw ValidationException::withMessages([
                'period_start' => 'Rentang periode bertabrakan dengan periode penggajian yang sudah diajukan atau disetujui.',
            ]);
        }

        return DB::transaction(function () use ($start, $end, $actor) {
            $employees = Employee::with(['jobRole', 'salaryLevel', 'workSchedule'])
                ->where('is_active', true)
                ->get();

            $this->inferAbsences($employees, $start, $end);

            $payroll = Payroll::where('status', 'DRAFT')
                ->where('period_start', '<=', $end->toDateString())
                ->where('period_end', '>=', $start->toDateString())
                ->first();

            if ($payroll) {
                $payroll->items()->delete();
                $payroll->update([
                    'period_start' => $start->toDateString(),
                    'period_end' => $end->toDateString(),
                    'submitted_by' => $actor->id,
                ]);
            } else {
                $payroll = Payroll::create([
                    'payroll_number' => $this->numbers->next('PR', $end),
                    'period_start' => $start->toDateString(),
                    'period_end' => $end->toDateString(),
                    'status' => 'DRAFT',
                    'submitted_by' => $actor->id,
                    'idempotency_key' => (string) str()->uuid(),
                ]);
            }

            $totalGross = 0;
            $totalDeduction = 0;
            $totalNet = 0;

            foreach ($employees as $employee) {
                $item = $this->calculateItem($employee, $start, $end);
                $payroll->items()->create($item);

                $totalGross += $item['base_salary'] + $item['daily_allowance_amount']
                    + $item['overtime_amount'] + $item['position_allowance_amount']
                    + $item['piece_rate_amount'];
                $totalDeduction += $item['absence_deduction_amount']
                    + $item['penalty_deduction_amount'] + $item['cash_advance_deduction'];
                $totalNet += $item['net_salary'];
            }

            $payroll->update([
                'total_employees' => $employees->count(),
                'total_gross_amount' => round($totalGross, 2),
                'total_deduction_amount' => round($totalDeduction, 2),
                'total_net_amount' => round($totalNet, 2),
            ]);

            return $payroll->fresh('items.employee');
        });
    }

    private function inferAbsences($employees, Carbon $start, Carbon $end): void
    {
        $lastDate = $end->copy();
        if ($lastDate->gt(now()->startOfDay())) {
            $lastDate = now()->startOfDay();
        }
        if ($lastDate->lt($start)) {
            return;
        }

        $holidays = WorkCalendar::whereBetween('calendar_date', [$start->toDateString(), $lastDate->toDateString()])
            ->whereIn('day_type', ['LIBUR', 'CUTI', 'CUTI_BERSAMA'])
            ->pluck('calendar_date')
            ->map(fn ($date) => Carbon::parse($date)->toDateString())
            ->all();

        foreach ($employees as $employee) {
            $schedule = $employee->workSchedule;
            if (! $schedule) {
                continue;
            }

            $activeDays = $this->activeDays($schedule->active_days ?? []);
            $cursor = Carbon::parse($employee->hire_date);
            if ($cursor->lt($start)) {
                $cursor = $start->copy();
            }
            $limit = $lastDate->copy();
            if ($employee->termination_date) {
                $termination = Carbon::parse($employee->termination_date);
                if ($termination->lt($limit)) {
                    $limit = $termination;
                }
            }

            for (; $cursor->lte($limit); $cursor->addDay()) {
                if (! in_array($cursor->dayOfWeekIso, $activeDays, true)) {
                    continue;
                }
                if (in_array($cursor->toDateString(), $holidays, true)) {
                    continue;
                }
                if (AttendanceLog::where('employee_id', $employee->id)
                    ->where('log_date', $cursor->toDateString())
                    ->exists()) {
                    continue;
                }

                AttendanceLog::create([
                    'employee_id' => $employee->id,
                    'log_date' => $cursor->toDateString(),
                    'presence_status' => 'ALPA',
                    'punctuality_status' => null,
                    'absence_weight' => 1,
                    'is_inferred' => true,
                ]);
            }
        }
    }

    public function approve(Payroll $payroll, User $approver): Payroll
    {
        if ($payroll->status !== 'SUBMITTED_FOR_APPROVAL') {
            throw ValidationException::withMessages(['status' => 'Hanya draf yang diajukan yang dapat disetujui.']);
        }

        return DB::transaction(function () use ($payroll, $approver) {
            $payroll->load('items');

            foreach ($payroll->items as $item) {
                AttendanceLog::where('employee_id', $item->employee_id)
                    ->whereBetween('log_date', [$payroll->period_start, $payroll->period_end])
                    ->update(['is_locked' => true]);

                $this->settleCashAdvance($item, $payroll, $approver->id);
            }

            $payroll->update([
                'status' => 'APPROVED',
                'approved_by' => $approver->id,
                'approved_at' => now(),
            ]);

            return $payroll->fresh('items.employee');
        });
    }

    private function activeDays(array $days): array
    {
        $names = ['senin' => 1, 'selasa' => 2, 'rabu' => 3, 'kamis' => 4, 'jumat' => 5, 'sabtu' => 6, 'minggu' => 7];

        return array_map(
            fn ($day) => is_numeric($day) ? (int) $day : ($names[strtolower((string) $day)] ?? 0),
            $days
        );
    }

    private function calculateItem(Employee $employee, Carbon $start, Carbon $end): array
    {
        $monthlyBase = $this->baseSalary($employee, $end);
        $scheme = $employee->pay_scheme;
        $attendance = AttendanceLog::where('employee_id', $employee->id)
            ->whereBetween('log_date', [$start->toDateString(), $end->toDateString()])
            ->orderBy('log_date')
            ->get();

        $hadir = $attendance->whereIn('presence_status', ['HADIR', 'DINAS_LUAR'])->count();
        $sickRaw = $attendance->whereIn('presence_status', [
            'SAKIT',
            'SAKIT_SURAT',
            'SAKIT_TANPA_SURAT',
        ])->count();

        $allowanceDaily = $this->config('attendance_allowance_daily', $end, 10000);
        $overtimeRate = $this->config('overtime_rate_per_hour', $end, 10000);
        $absenceDivisor = $this->config('absence_divisor_days', $end, 26);
        $penaltyRate = $this->config('penalty_rupiah_per_point', $end, 10000);
        $ceilingPercent = $this->config('deduction_ceiling_percent', $end, 50);

        $dailyRate = $employee->daily_rate !== null
            ? (float) $employee->daily_rate
            : ($monthlyBase / max(1, $absenceDivisor));

        $base = match ($scheme) {
            'HARIAN' => $dailyRate * $hadir,
            'BORONGAN' => 0,
            default => $monthlyBase,
        };

        $overtimeHours = (float) $attendance->sum('overtime_hours');
        $penaltyPoints = (float) $attendance->sum('penalty_points');

        $positionAllowance = $this->positionAllowance($employee, $start, $end);
        $pieceRate = in_array($scheme, ['BORONGAN', 'CAMPURAN'], true)
            ? $this->pieceRate($employee, $start, $end)
            : ['amount' => 0, 'pcs' => 0];
        $attendanceAllowance = in_array($scheme, ['BULANAN', 'CAMPURAN'], true)
            ? $hadir * $allowanceDaily
            : 0;

        $penaltyCodes = $attendance->flatMap(function ($log) {
            $codes = match ($log->presence_status) {
                'ALPA' => ['ALPA'],
                'IZIN' => ['IZIN'],
                default => [],
            };
            if ($log->punctuality_status === 'TERLAMBAT_1') {
                $codes[] = 'TL1';
            }
            if ($log->punctuality_status === 'TERLAMBAT_2') {
                $codes[] = 'TL2';
            }

            return $codes;
        })->unique()->values()->all();

        $allowanceBlocked = $penaltyCodes !== [] && PenaltyRule::where('affects_attendance_allowance', true)
            ->whereIn('violation_code', $penaltyCodes)
            ->exists();

        if ($allowanceBlocked) {
            $attendanceAllowance = 0;
        }
        $overtimeAmount = $scheme === 'BORONGAN' ? 0 : $overtimeHours * $overtimeRate;

        $gross = $base + $attendanceAllowance + $overtimeAmount
            + $positionAllowance + $pieceRate['amount'];

        $absenceDays = $this->absenceDays($attendance);
        $absenceDeduction = $absenceDays * (($monthlyBase / max(1, $absenceDivisor)) + $allowanceDaily);
        $penaltyDeduction = $penaltyPoints * $penaltyRate;
        $cashAdvance = $this->cashAdvanceDeduction($employee, $end);

        $ceiling = $gross * ($ceilingPercent / 100);
        $penaltyDeduction = min($penaltyDeduction, max(0, $ceiling - $absenceDeduction));
        $cashAdvance = max(0, min($cashAdvance, $ceiling - $absenceDeduction - $penaltyDeduction));

        $previousDebt = (float) (PayrollItem::with('payroll')
            ->where('employee_id', $employee->id)
            ->whereHas('payroll', fn ($q) => $q->whereIn('status', ['APPROVED', 'PAID']))
            ->get()
            ->sortByDesc(fn (PayrollItem $item) => $item->payroll?->period_end)
            ->first()?->carry_forward_debt ?? 0);

        $net = $gross - $absenceDeduction - $penaltyDeduction - $cashAdvance - $previousDebt;

        return [
            'employee_id' => $employee->id,
            'salary_level_code_snapshot' => $employee->salaryLevel?->code ?? '-',
            'employment_status_snapshot' => $employee->employment_status,
            'pay_scheme_snapshot' => $employee->pay_scheme,
            'attendance_days' => $hadir,
            'base_salary' => round($base, 2),
            'daily_allowance_amount' => round($attendanceAllowance, 2),
            'overtime_hours' => $overtimeHours,
            'overtime_amount' => round($overtimeAmount, 2),
            'position_allowance_amount' => round($positionAllowance, 2),
            'piece_rate_pcs' => $pieceRate['pcs'],
            'piece_rate_amount' => round($pieceRate['amount'], 2),
            'absence_days_effective' => $absenceDays,
            'absence_deduction_amount' => round($absenceDeduction, 2),
            'sick_days_raw' => $sickRaw,
            'total_penalty_points' => $penaltyPoints,
            'penalty_deduction_amount' => round($penaltyDeduction, 2),
            'cash_advance_deduction' => round($cashAdvance, 2),
            'adjustment_amount' => 0,
            'adjustment_note' => null,
            'net_salary' => round($net, 2),
            'take_home_pay' => round(max(0, $net), 2),
            'carry_forward_debt' => round(max(0, -$net), 2),
        ];
    }

    private function baseSalary(Employee $employee, Carbon $end): float
    {
        if ($employee->individual_base_salary !== null) {
            return (float) $employee->individual_base_salary;
        }

        $assignment = EmployeeSalaryHistory::where('employee_id', $employee->id)
            ->where('effective_date', '<=', $end->toDateString())
            ->orderByDesc('effective_date')
            ->first();

        $salaryLevelId = $assignment?->salary_level_id ?? $employee->salary_level_id;

        $history = SalaryLevelHistory::where('salary_level_id', $salaryLevelId)
            ->where('effective_date', '<=', $end->toDateString())
            ->orderByDesc('effective_date')
            ->first();

        return (float) ($history?->monthly_amount ?? 0);
    }

    private function positionAllowance(Employee $employee, Carbon $start, Carbon $end): float
    {
        $role = $employee->jobRole;
        if (! $role) {
            return 0;
        }

        $rate = DivisionAllowanceRate::where('division_id', $role->division_id)
            ->where('position_level', $role->position_level)
            ->where('effective_date', '<=', $end->toDateString())
            ->orderByDesc('effective_date')
            ->value('monthly_amount');

        if (! $rate) {
            return 0;
        }

        $workDays = $this->workingDays($start, $end);
        if ($workDays === 0) {
            return 0;
        }

        $activeStart = $employee->hire_date && $employee->hire_date > $start->toDateString()
            ? Carbon::parse($employee->hire_date) : $start->copy();
        $activeEnd = $employee->termination_date && $employee->termination_date < $end->toDateString()
            ? Carbon::parse($employee->termination_date) : $end->copy();

        if ($activeStart->gt($activeEnd)) {
            return 0;
        }

        $activeDays = $this->workingDays($activeStart, $activeEnd);

        return (float) $rate * ($activeDays / $workDays);
    }

    private function pieceRate(Employee $employee, Carbon $start, Carbon $end): array
    {
        $spks = SpkProduction::with('outputs')
            ->where('tailor_employee_id', $employee->id)
            ->whereBetween('issued_date', [
                $start->toDateString(),
                $end->toDateString(),
            ])
            ->get();

        $total = 0;
        $pcs = 0;
        foreach ($spks as $spk) {
            foreach ($spk->outputs as $output) {
                $rate = PieceRateRate::where('operation', $output->operation ?? 'JAHIT')
                    ->where('is_active', true)
                    ->where('effective_date', '<=', $end->toDateString())
                    ->where(fn ($q) => $q->whereNull('item_id')->orWhere('item_id', $output->item_id))
                    ->where(fn ($q) => $q->whereNull('size')->orWhere('size', $output->size))
                    ->orderByDesc('effective_date')
                    ->first();

                if ($rate) {
                    $total += $output->qty_good * (float) $rate->rate_per_pcs;
                    $total -= $output->qty_reject * (float) $rate->reject_deduction_rate;
                    $pcs += $output->qty_good;
                }
            }
        }

        return ['amount' => $total, 'pcs' => $pcs];
    }

    private function cashAdvanceDeduction(Employee $employee, Carbon $end): float
    {
        $total = 0;
        $advances = CashAdvance::where('employee_id', $employee->id)
            ->where('status', 'ACTIVE')
            ->where('payment_method', '!=', 'MANUAL')
            ->where('started_at', '<=', $end->toDateString())
            ->get();

        foreach ($advances as $advance) {
            $total += $advance->payment_method === 'LUNAS'
                ? (float) $advance->outstanding_balance
                : min((float) $advance->installment_amount, (float) $advance->outstanding_balance);
        }

        return $total;
    }

    private function settleCashAdvance(PayrollItem $item, Payroll $payroll, ?int $actorId = null): void
    {
        $remaining = (float) $item->cash_advance_deduction;
        if ($remaining <= 0) {
            return;
        }

        $advances = CashAdvance::where('employee_id', $item->employee_id)
            ->where('status', 'ACTIVE')
            ->where('payment_method', '!=', 'MANUAL')
            ->where('started_at', '<=', $payroll->period_end)
            ->orderBy('started_at')
            ->get();

        $service = app(CashAdvanceService::class);

        foreach ($advances as $advance) {
            if ($remaining <= 0) {
                break;
            }

            $applied = $service->applyPayrollDeduction($item, $advance, $remaining, $payroll, $actorId);
            $remaining -= $applied;
        }
    }

    private function absenceDays($attendance): float
    {
        $sickDays = $this->config('sick_days_per_penalty', now(), 3);
        $total = 0;
        $sickGroup = [];
        $previous = null;

        $flushSick = function () use (&$total, &$sickGroup, $sickDays) {
            if ($sickGroup === []) {
                return;
            }

            $override = null;
            foreach ($sickGroup as $row) {
                if ($row->custom_point_override !== null) {
                    $override = (float) $row->custom_point_override;
                    break;
                }
            }

            $total += $override ?? ceil(count($sickGroup) / $sickDays);
            $sickGroup = [];
        };

        foreach ($attendance as $log) {
            if (in_array($log->presence_status, ['SAKIT', 'SAKIT_SURAT', 'SAKIT_TANPA_SURAT'], true)) {
                $date = Carbon::parse($log->log_date);
                if ($previous && $previous->diffInDays($date) !== 1) {
                    $flushSick();
                }
                $sickGroup[] = $log;
                $previous = $date;

                continue;
            }

            $flushSick();
            $previous = null;

            if ($log->custom_point_override !== null) {
                $total += (float) $log->custom_point_override;
            } elseif (in_array($log->presence_status, ['ALPA', 'IZIN'], true)) {
                $total += 1;
            }
        }

        $flushSick();

        return $total;
    }

    private function workingDays(Carbon $start, Carbon $end): int
    {
        $holidays = WorkCalendar::whereBetween('calendar_date', [$start->toDateString(), $end->toDateString()])
            ->whereIn('day_type', ['LIBUR', 'CUTI_BERSAMA'])
            ->pluck('calendar_date')
            ->map(fn ($date) => Carbon::parse($date)->toDateString())
            ->all();

        $days = 0;
        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            if ($date->isSunday() || in_array($date->toDateString(), $holidays, true)) {
                continue;
            }
            $days++;
        }

        return $days;
    }

    private function config(string $key, Carbon $date, float $default): float
    {
        $value = PayrollConfig::where('config_key', $key)
            ->where('effective_date', '<=', $date->toDateString())
            ->orderByDesc('effective_date')
            ->value('config_value');

        return $value === null ? $default : (float) $value;
    }
}
