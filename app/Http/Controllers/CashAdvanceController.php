<?php

namespace App\Http\Controllers;

use App\Models\CashAdvance;
use App\Models\Employee;
use App\Services\AuditLogger;
use App\Services\CashAdvanceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CashAdvanceController extends Controller
{
    public function __construct(
        private readonly CashAdvanceService $service,
        private readonly AuditLogger $audit
    ) {}

    public function index(): Response
    {
        return Inertia::render('CashAdvances/Index', [
            'advances' => CashAdvance::with(['employee', 'mutations.createdBy'])->latest()->get()->map(fn (CashAdvance $advance) => [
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
                'settled_at' => $advance->settled_at,
                'note' => $advance->note,
                'mutations' => $advance->mutations->map(fn ($mutation) => [
                    'id' => $mutation->id,
                    'type' => $mutation->type,
                    'amount' => (float) $mutation->amount,
                    'principal_after' => (float) $mutation->principal_after,
                    'outstanding_after' => (float) $mutation->outstanding_after,
                    'installment_before' => $mutation->installment_before !== null ? (float) $mutation->installment_before : null,
                    'installment_after' => $mutation->installment_after !== null ? (float) $mutation->installment_after : null,
                    'payment_channel' => $mutation->payment_channel,
                    'occurred_at' => $mutation->occurred_at?->toDateString(),
                    'note' => $mutation->note,
                    'created_by' => $mutation->createdBy?->name,
                    'created_at' => $mutation->created_at?->toDateTimeString(),
                ])->values(),
            ]),
            'employees' => Employee::with('salaryLevel')->where('is_active', true)->orderBy('full_name')->get()->map(fn (Employee $employee) => [
                'id' => $employee->id,
                'name' => $employee->full_name,
                'nip' => $employee->nip,
                'base_salary' => $this->service->baseSalary($employee),
            ]),
            'policy' => $this->service->policy(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'principal_amount' => ['required', 'numeric', 'min:1'],
            'installment_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['required', 'in:CICIL,LUNAS,MANUAL'],
            'started_at' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $employee = Employee::with('salaryLevel')->findOrFail($data['employee_id']);
        $advance = $this->service->create($employee, $data, $request->user());

        $this->log('CREATE', $advance, [
            'type' => 'INITIAL',
            'principal_amount' => (float) $advance->principal_amount,
            'payment_method' => $advance->payment_method,
            'started_at' => $advance->started_at,
            'note' => $advance->note,
        ]);

        return back()->with('success', 'Kasbon dicatat.');
    }

    public function adjust(Request $request, CashAdvance $cashAdvance): RedirectResponse
    {
        $data = $request->validate([
            'direction' => ['required', 'in:ADD,SUB'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'occurred_at' => ['required', 'date'],
            'note' => ['required', 'string', 'max:255'],
        ]);

        $old = [
            'principal_amount' => (float) $cashAdvance->principal_amount,
            'outstanding_balance' => (float) $cashAdvance->outstanding_balance,
        ];
        $signed = $data['direction'] === 'ADD' ? (float) $data['amount'] : -(float) $data['amount'];

        $this->service->adjustPrincipal($cashAdvance, $signed, $data['note'], $data['occurred_at'], $request->user());

        $fresh = $cashAdvance->fresh();
        $this->log('UPDATE', $cashAdvance, [
            'type' => $data['direction'] === 'ADD' ? 'PRINCIPAL_ADD' : 'PRINCIPAL_SUB',
            'amount' => $signed,
            'principal_amount' => (float) $fresh->principal_amount,
            'outstanding_balance' => (float) $fresh->outstanding_balance,
            'note' => $data['note'],
        ], $old);

        return back()->with('success', 'Koreksi kasbon dicatat.');
    }

    public function changeInstallment(Request $request, CashAdvance $cashAdvance): RedirectResponse
    {
        $data = $request->validate([
            'installment_amount' => ['required', 'numeric', 'min:0.01'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $old = ['installment_amount' => (float) $cashAdvance->installment_amount];

        $this->service->changeInstallment(
            $cashAdvance,
            (float) $data['installment_amount'],
            $data['note'] ?? null,
            $request->user()
        );

        $fresh = $cashAdvance->fresh();
        $this->log('UPDATE', $cashAdvance, [
            'type' => 'INSTALLMENT_CHANGE',
            'installment_amount' => (float) $fresh->installment_amount,
            'note' => $data['note'] ?? null,
        ], $old);

        return back()->with('success', 'Cicilan kasbon dikoreksi.');
    }

    public function recordPayment(Request $request, CashAdvance $cashAdvance): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_channel' => ['required', 'in:CASH,TRANSFER'],
            'occurred_at' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $old = [
            'status' => $cashAdvance->status,
            'outstanding_balance' => (float) $cashAdvance->outstanding_balance,
        ];

        $this->service->recordPayment(
            $cashAdvance,
            (float) $data['amount'],
            $data['payment_channel'],
            $data['occurred_at'],
            $data['note'] ?? null,
            $request->user()
        );

        $fresh = $cashAdvance->fresh();
        $this->log('UPDATE', $cashAdvance, [
            'type' => 'PAYMENT',
            'amount' => -(float) $data['amount'],
            'payment_channel' => $data['payment_channel'],
            'outstanding_balance' => (float) $fresh->outstanding_balance,
            'status' => $fresh->status,
            'note' => $data['note'] ?? null,
        ], $old);

        return back()->with('success', 'Pembayaran kasbon dicatat.');
    }

    public function cancel(Request $request, CashAdvance $cashAdvance): RedirectResponse
    {
        $data = $request->validate([
            'note' => ['required', 'string', 'max:255'],
        ]);

        $old = [
            'status' => $cashAdvance->status,
            'outstanding_balance' => (float) $cashAdvance->outstanding_balance,
        ];

        $this->service->cancel($cashAdvance, $data['note'], $request->user());

        $this->log('UPDATE', $cashAdvance, [
            'type' => 'CANCEL',
            'status' => 'CANCELLED',
            'outstanding_balance' => 0,
            'note' => $data['note'],
        ], $old);

        return back()->with('success', 'Kasbon dibatalkan.');
    }

    private function log(string $action, CashAdvance $advance, array $newValues = [], array $oldValues = []): void
    {
        $this->audit->log($action, 'CASH_ADVANCE', (string) $advance->id, $newValues, $oldValues);
    }
}
