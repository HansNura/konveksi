<?php

namespace App\Http\Controllers;

use App\Models\CashAdvance;
use App\Models\Employee;
use App\Models\PayrollConfig;
use App\Models\SalaryLevelHistory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CashAdvanceController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('CashAdvances/Index', [
            'advances' => CashAdvance::with('employee')->latest()->get()->map(fn (CashAdvance $advance) => [
                'id' => $advance->id,
                'employee_id' => $advance->employee_id,
                'employee' => $advance->employee?->full_name,
                'nip' => $advance->employee?->nip,
                'principal' => (float) $advance->principal_amount,
                'installment' => (float) $advance->installment_amount,
                'outstanding' => (float) $advance->outstanding_balance,
                'method' => $advance->payment_method,
                'status' => $advance->status,
                'started_at' => $advance->started_at,
                'note' => $advance->note,
            ]),
            'employees' => Employee::with('salaryLevel')->where('is_active', true)->orderBy('full_name')->get()->map(fn (Employee $employee) => [
                'id' => $employee->id,
                'name' => $employee->full_name,
                'nip' => $employee->nip,
                'base_salary' => $this->baseSalary($employee),
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'principal_amount' => ['required', 'numeric', 'min:1'],
            'installment_amount' => ['required', 'numeric', 'min:0'],
            'payment_method' => ['required', 'in:CICIL,LUNAS'],
            'started_at' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $employee = Employee::with('salaryLevel')->findOrFail($data['employee_id']);
        $base = $this->baseSalary($employee);
        $maxPrincipalPercent = $this->config('cash_advance_max_percent', 100);
        $maxInstallmentPercent = $this->config('cash_advance_installment_percent', 25);

        if ($base <= 0 || $data['principal_amount'] > $base * ($maxPrincipalPercent / 100)) {
            return back()->withErrors([
                'principal_amount' => 'Plafon kasbon maksimal '.$maxPrincipalPercent.'% gaji pokok.',
            ]);
        }

        if ($data['payment_method'] === 'CICIL') {
            $maxInstallment = $base * ($maxInstallmentPercent / 100);
            if ($data['installment_amount'] <= 0 || $data['installment_amount'] > $maxInstallment) {
                return back()->withErrors([
                    'installment_amount' => 'Cicilan CICIL harus > 0 dan maksimal '.$maxInstallmentPercent.'% gaji pokok.',
                ]);
            }
        }

        CashAdvance::create([
            'employee_id' => $employee->id,
            'principal_amount' => $data['principal_amount'],
            'installment_amount' => $data['payment_method'] === 'LUNAS' ? 0 : $data['installment_amount'],
            'outstanding_balance' => $data['principal_amount'],
            'payment_method' => $data['payment_method'],
            'status' => 'ACTIVE',
            'started_at' => $data['started_at'],
            'note' => $data['note'] ?? null,
            'approved_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Kasbon dicatat.');
    }

    public function update(Request $request, CashAdvance $cashAdvance): RedirectResponse
    {
        if ($cashAdvance->status !== 'ACTIVE') {
            return back()->withErrors(['status' => 'Hanya kasbon aktif yang dapat diubah.']);
        }

        $data = $request->validate([
            'installment_amount' => ['required', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $base = $this->baseSalary($cashAdvance->employee);
        $maxInstallmentPercent = $this->config('cash_advance_installment_percent', 25);

        if ($cashAdvance->payment_method === 'CICIL' && $data['installment_amount'] > $base * ($maxInstallmentPercent / 100)) {
            return back()->withErrors([
                'installment_amount' => 'Cicilan maksimal '.$maxInstallmentPercent.'% gaji pokok.',
            ]);
        }

        $cashAdvance->update([
            'installment_amount' => $cashAdvance->payment_method === 'LUNAS' ? 0 : $data['installment_amount'],
            'note' => $data['note'] ?? $cashAdvance->note,
        ]);

        return back()->with('success', 'Kasbon diperbarui.');
    }

    public function cancel(CashAdvance $cashAdvance): RedirectResponse
    {
        if ($cashAdvance->status !== 'ACTIVE') {
            return back()->withErrors(['status' => 'Kasbon tidak aktif.']);
        }

        $cashAdvance->update(['status' => 'CANCELLED']);

        return back()->with('success', 'Kasbon dibatalkan.');
    }

    private function baseSalary(Employee $employee): float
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
}
