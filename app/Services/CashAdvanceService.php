<?php

namespace App\Services;

use App\Models\CashAdvance;
use App\Models\CashAdvanceMutation;
use App\Models\Employee;
use App\Models\Payroll;
use App\Models\PayrollConfig;
use App\Models\PayrollItem;
use App\Models\SalaryLevelHistory;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CashAdvanceService
{
    public function policy(): array
    {
        return [
            'max_principal_percent' => $this->config('cash_advance_max_percent', 100),
            'max_installment_percent' => $this->config('cash_advance_installment_percent', 25),
        ];
    }

    public function create(Employee $employee, array $data, User $actor): CashAdvance
    {
        $base = $this->baseSalary($employee);
        $maxPrincipalPercent = $this->config('cash_advance_max_percent', 100);
        $maxInstallmentPercent = $this->config('cash_advance_installment_percent', 25);
        $method = $data['payment_method'];
        $principal = (float) $data['principal_amount'];
        $installment = (float) ($data['installment_amount'] ?? 0);

        $existingOutstanding = (float) CashAdvance::where('employee_id', $employee->id)
            ->where('status', 'ACTIVE')
            ->sum('outstanding_balance');
        $availablePlafon = max(0, $base * ($maxPrincipalPercent / 100) - $existingOutstanding);

        if ($base <= 0 || $principal > $availablePlafon) {
            $message = 'Plafon kasbon maksimal '.$maxPrincipalPercent.'% gaji pokok.';
            if ($existingOutstanding > 0) {
                $message .= ' Sisa plafon pegawai: Rp '.number_format($availablePlafon, 0, ',', '.').'.';
            }

            throw ValidationException::withMessages(['principal_amount' => $message]);
        }

        if ($method === 'CICIL') {
            $maxInstallment = $base * ($maxInstallmentPercent / 100);
            if ($installment <= 0 || $installment > $maxInstallment) {
                throw ValidationException::withMessages([
                    'installment_amount' => 'Cicilan CICIL harus > 0 dan maksimal '.$maxInstallmentPercent.'% gaji pokok.',
                ]);
            }
        }

        return DB::transaction(function () use ($employee, $data, $actor, $method, $principal, $installment) {
            $advance = CashAdvance::create([
                'employee_id' => $employee->id,
                'principal_amount' => $principal,
                'installment_amount' => $method === 'CICIL' ? $installment : 0,
                'outstanding_balance' => $principal,
                'payment_method' => $method,
                'status' => 'ACTIVE',
                'started_at' => $data['started_at'],
                'note' => $data['note'] ?? null,
                'approved_by' => $actor->id,
            ]);

            $this->writeMutation($advance, [
                'type' => 'INITIAL',
                'amount' => $principal,
                'occurred_at' => $data['started_at'],
                'note' => $data['note'] ?? null,
                'created_by' => $actor->id,
            ]);

            return $advance;
        });
    }

    public function adjustPrincipal(
        CashAdvance $advance,
        float $signedAmount,
        string $note,
        string $occurredAt,
        User $actor
    ): void {
        $this->ensureActive($advance);
        $this->ensureNoPendingPayroll($advance);

        if (abs($signedAmount) < 0.01) {
            throw ValidationException::withMessages(['amount' => 'Nominal koreksi harus lebih dari 0.']);
        }

        $newPrincipal = round((float) $advance->principal_amount + $signedAmount, 2);
        $newOutstanding = round((float) $advance->outstanding_balance + $signedAmount, 2);

        if ($newPrincipal < 0 || $newOutstanding < 0) {
            throw ValidationException::withMessages([
                'amount' => 'Koreksi melebihi pokok atau sisa kasbon saat ini.',
            ]);
        }

        if ($signedAmount > 0) {
            $base = $this->baseSalary($advance->employee);
            $maxPercent = $this->config('cash_advance_max_percent', 100);
            $otherOutstanding = (float) CashAdvance::where('employee_id', $advance->employee_id)
                ->where('status', 'ACTIVE')
                ->whereKeyNot($advance->id)
                ->sum('outstanding_balance');
            if (
                $base <= 0
                || $newPrincipal > $base * ($maxPercent / 100)
                || $newOutstanding + $otherOutstanding > $base * ($maxPercent / 100)
            ) {
                throw ValidationException::withMessages([
                    'amount' => 'Pokok kasbon melebihi plafon '.$maxPercent.'% gaji pokok.',
                ]);
            }
        }

        $paid = $newOutstanding <= 0;

        DB::transaction(function () use ($advance, $signedAmount, $newPrincipal, $newOutstanding, $paid, $note, $occurredAt, $actor) {
            $advance->update([
                'principal_amount' => $newPrincipal,
                'outstanding_balance' => $newOutstanding,
                'status' => $paid ? 'PAID' : 'ACTIVE',
                'settled_at' => $paid ? $occurredAt : $advance->settled_at,
            ]);

            $this->writeMutation($advance, [
                'type' => $signedAmount > 0 ? 'PRINCIPAL_ADD' : 'PRINCIPAL_SUB',
                'amount' => $signedAmount,
                'occurred_at' => $occurredAt,
                'note' => $note,
                'created_by' => $actor->id,
            ]);
        });
    }

    public function changeInstallment(
        CashAdvance $advance,
        float $installment,
        ?string $note,
        User $actor
    ): void {
        $this->ensureActive($advance);
        $this->ensureNoPendingPayroll($advance);

        if ($advance->payment_method !== 'CICIL') {
            throw ValidationException::withMessages([
                'installment_amount' => 'Cicilan hanya dapat diatur untuk metode CICIL.',
            ]);
        }

        $base = $this->baseSalary($advance->employee);
        $maxPercent = $this->config('cash_advance_installment_percent', 25);

        if ($installment <= 0 || $installment > $base * ($maxPercent / 100)) {
            throw ValidationException::withMessages([
                'installment_amount' => 'Cicilan harus > 0 dan maksimal '.$maxPercent.'% gaji pokok.',
            ]);
        }

        DB::transaction(function () use ($advance, $installment, $note, $actor) {
            $before = (float) $advance->installment_amount;
            $advance->update(['installment_amount' => $installment]);

            $this->writeMutation($advance, [
                'type' => 'INSTALLMENT_CHANGE',
                'amount' => 0,
                'installment_before' => $before,
                'installment_after' => $installment,
                'occurred_at' => now()->toDateString(),
                'note' => $note,
                'created_by' => $actor->id,
            ]);
        });
    }

    public function recordPayment(
        CashAdvance $advance,
        float $amount,
        string $channel,
        string $occurredAt,
        ?string $note,
        User $actor
    ): void {
        $this->ensureActive($advance);
        $this->ensureNoPendingPayroll($advance);

        if ($amount <= 0) {
            throw ValidationException::withMessages(['amount' => 'Nominal pembayaran harus lebih dari 0.']);
        }

        if ($amount > (float) $advance->outstanding_balance) {
            throw ValidationException::withMessages([
                'amount' => 'Pembayaran melebihi sisa kasbon ('.number_format((float) $advance->outstanding_balance, 0, ',', '.').').',
            ]);
        }

        $newOutstanding = round((float) $advance->outstanding_balance - $amount, 2);
        $paid = $newOutstanding <= 0;

        DB::transaction(function () use ($advance, $amount, $channel, $occurredAt, $note, $actor, $newOutstanding, $paid) {
            $advance->update([
                'outstanding_balance' => $newOutstanding,
                'status' => $paid ? 'PAID' : 'ACTIVE',
                'settled_at' => $paid ? $occurredAt : $advance->settled_at,
            ]);

            $this->writeMutation($advance, [
                'type' => 'PAYMENT',
                'amount' => -$amount,
                'payment_channel' => $channel,
                'occurred_at' => $occurredAt,
                'note' => $note,
                'created_by' => $actor->id,
            ]);
        });
    }

    public function cancel(CashAdvance $advance, string $note, User $actor): void
    {
        $this->ensureActive($advance);
        $this->ensureNoPendingPayroll($advance);

        $outstanding = (float) $advance->outstanding_balance;

        DB::transaction(function () use ($advance, $outstanding, $note, $actor) {
            $advance->update([
                'outstanding_balance' => 0,
                'status' => 'CANCELLED',
            ]);

            $this->writeMutation($advance, [
                'type' => 'CANCEL',
                'amount' => -$outstanding,
                'occurred_at' => now()->toDateString(),
                'note' => $note,
                'created_by' => $actor->id,
            ]);
        });
    }

    public function applyPayrollDeduction(
        PayrollItem $item,
        CashAdvance $advance,
        float $amount,
        Payroll $payroll,
        ?int $actorId = null
    ): float {
        if ($advance->status !== 'ACTIVE') {
            return 0.0;
        }

        $applied = round(min($amount, (float) $advance->outstanding_balance), 2);
        if ($applied <= 0) {
            return 0.0;
        }

        $newOutstanding = round((float) $advance->outstanding_balance - $applied, 2);
        $paid = $newOutstanding <= 0;

        DB::transaction(function () use ($item, $advance, $applied, $payroll, $actorId, $newOutstanding, $paid) {
            $advance->update([
                'outstanding_balance' => $newOutstanding,
                'status' => $paid ? 'PAID' : 'ACTIVE',
                'settled_at' => $paid ? now()->toDateString() : null,
            ]);

            $this->writeMutation($advance, [
                'type' => 'PAYROLL_DEDUCTION',
                'amount' => -$applied,
                'occurred_at' => now()->toDateString(),
                'payroll_id' => $payroll->id,
                'payroll_item_id' => $item->id,
                'note' => 'Potongan payroll '.$payroll->payroll_number,
                'created_by' => $actorId,
            ]);
        });

        return $applied;
    }

    public function baseSalary(Employee $employee): float
    {
        if ($employee->individual_base_salary !== null) {
            return (float) $employee->individual_base_salary;
        }

        return (float) (SalaryLevelHistory::where('salary_level_id', $employee->salary_level_id)
            ->orderByDesc('effective_date')
            ->value('monthly_amount') ?? 0);
    }

    private function config(string $key, float $default): float
    {
        $value = PayrollConfig::where('config_key', $key)
            ->where('effective_date', '<=', now()->toDateString())
            ->orderByDesc('effective_date')
            ->value('config_value');

        return $value === null ? $default : (float) $value;
    }

    private function ensureActive(CashAdvance $advance): void
    {
        if ($advance->status !== 'ACTIVE') {
            throw ValidationException::withMessages(['status' => 'Hanya kasbon aktif yang dapat diubah.']);
        }
    }

    private function ensureNoPendingPayroll(CashAdvance $advance): void
    {
        $pending = PayrollItem::where('employee_id', $advance->employee_id)
            ->whereHas('payroll', fn ($query) => $query->where('status', 'SUBMITTED_FOR_APPROVAL'))
            ->exists();

        if ($pending) {
            throw ValidationException::withMessages([
                'status' => 'Kasbon tidak dapat diubah saat payroll pegawai sedang menunggu persetujuan.',
            ]);
        }
    }

    private function writeMutation(CashAdvance $advance, array $attributes): CashAdvanceMutation
    {
        return $advance->mutations()->create([
            'type' => $attributes['type'],
            'amount' => $attributes['amount'] ?? 0,
            'principal_after' => (float) $advance->principal_amount,
            'outstanding_after' => (float) $advance->outstanding_balance,
            'installment_before' => $attributes['installment_before'] ?? null,
            'installment_after' => $attributes['installment_after'] ?? null,
            'payment_channel' => $attributes['payment_channel'] ?? null,
            'occurred_at' => $attributes['occurred_at'] ?? now()->toDateString(),
            'payroll_id' => $attributes['payroll_id'] ?? null,
            'payroll_item_id' => $attributes['payroll_item_id'] ?? null,
            'note' => $attributes['note'] ?? null,
            'created_by' => $attributes['created_by'] ?? null,
        ]);
    }
}
