<?php

namespace App\Http\Controllers;

use App\Models\AuditTrailLog;
use App\Models\Payroll;
use App\Services\NotificationService;
use App\Services\PayrollCalculator;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PayrollController extends Controller
{
    public function index(): Response
    {
        $this->logSalaryView('LIST');

        return Inertia::render('Payroll/Index', [
            'payrolls' => Payroll::withCount('items')
                ->orderByDesc('period_end')
                ->get()
                ->map(fn (Payroll $payroll) => [
                    'id' => $payroll->id,
                    'number' => $payroll->payroll_number,
                    'period_start' => $payroll->period_start,
                    'period_end' => $payroll->period_end,
                    'employees' => $payroll->items_count,
                    'gross' => (float) $payroll->total_gross_amount,
                    'deduction' => (float) $payroll->total_deduction_amount,
                    'net' => (float) $payroll->total_net_amount,
                    'status' => $payroll->status,
                ]),
            'canApprove' => request()->user()?->hasRole('DIREKSI') ?? false,
            'canGenerate' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    public function show(Payroll $payroll): Response
    {
        $this->logSalaryView((string) $payroll->id);
        $payroll->load(['items.employee.jobRole.division', 'items.employee.salaryLevel']);

        return Inertia::render('Payroll/Show', [
            'payroll' => [
                'id' => $payroll->id,
                'number' => $payroll->payroll_number,
                'period_start' => $payroll->period_start,
                'period_end' => $payroll->period_end,
                'status' => $payroll->status,
                'gross' => (float) $payroll->total_gross_amount,
                'deduction' => (float) $payroll->total_deduction_amount,
                'net' => (float) $payroll->total_net_amount,
                'rejection_notes' => $payroll->rejection_notes,
                'items' => $payroll->items->map(fn ($item) => [
                    'id' => $item->id,
                    'employee' => $item->employee?->full_name,
                    'nip' => $item->employee?->nip,
                    'division' => $item->employee?->jobRole?->division?->name,
                    'salary_level' => $item->salary_level_code_snapshot,
                    'attendance_days' => $item->attendance_days,
                    'base_salary' => (float) $item->base_salary,
                    'daily_allowance' => (float) $item->daily_allowance_amount,
                    'overtime_amount' => (float) $item->overtime_amount,
                    'position_allowance' => (float) $item->position_allowance_amount,
                    'piece_rate_amount' => (float) $item->piece_rate_amount,
                    'absence_deduction' => (float) $item->absence_deduction_amount,
                    'penalty_deduction' => (float) $item->penalty_deduction_amount,
                    'cash_advance_deduction' => (float) $item->cash_advance_deduction,
                    'net_salary' => (float) $item->net_salary,
                    'take_home_pay' => (float) $item->take_home_pay,
                    'carry_forward_debt' => (float) $item->carry_forward_debt,
                ]),
            ],
            'canApprove' => request()->user()?->hasRole('DIREKSI') ?? false,
        ]);
    }

    public function generate(Request $request, PayrollCalculator $calculator): RedirectResponse
    {
        $data = $request->validate([
            'period_start' => ['required', 'date'],
            'period_end' => ['required', 'date', 'after_or_equal:period_start'],
        ]);

        $payroll = $calculator->generate(
            Carbon::parse($data['period_start']),
            Carbon::parse($data['period_end']),
            $request->user()
        );

        return redirect()->route('payroll.show', $payroll)->with('success', 'Draf payroll berhasil dihitung.');
    }

    public function submit(Payroll $payroll): RedirectResponse
    {
        if ($payroll->status !== 'DRAFT') {
            return back()->withErrors(['status' => 'Hanya draf yang dapat diajukan.']);
        }

        $payroll->update(['status' => 'SUBMITTED_FOR_APPROVAL', 'submitted_at' => now()]);

        app(NotificationService::class)->sendToRoles(
            ['DIREKSI'],
            'Payroll menunggu approval',
            $payroll->payroll_number.' · '.$payroll->period_start.' s/d '.$payroll->period_end,
            route('payroll.show', $payroll)
        );

        return back()->with('success', 'Draf diajukan ke Direksi.');
    }

    public function approve(Request $request, Payroll $payroll, PayrollCalculator $calculator): RedirectResponse
    {
        if (! $request->user()->hasRole('DIREKSI')) {
            abort(403);
        }

        $calculator->approve($payroll, $request->user());

        app(NotificationService::class)->sendToRoles(
            ['ADMIN'],
            'Payroll disetujui',
            $payroll->payroll_number.' telah dikunci.',
            route('payroll.show', $payroll)
        );

        return back()->with('success', 'Payroll disetujui dan dikunci.');
    }

    public function reject(Request $request, Payroll $payroll): RedirectResponse
    {
        if (! $request->user()->hasRole('DIREKSI')) {
            abort(403);
        }

        $data = $request->validate(['rejection_notes' => ['required', 'string']]);
        $payroll->update(['status' => 'DRAFT', 'rejection_notes' => $data['rejection_notes']]);

        app(NotificationService::class)->sendToRoles(
            ['ADMIN'],
            'Payroll ditolak',
            $data['rejection_notes'],
            route('payroll.show', $payroll)
        );

        return back()->with('success', 'Draf dikembalikan ke Admin.');
    }

    private function logSalaryView(string $recordId): void
    {
        AuditTrailLog::create([
            'user_id' => request()->user()->id,
            'action' => 'VIEW_SALARY',
            'module' => 'PAYROLL',
            'record_id' => $recordId,
            'ip_address' => request()->ip(),
            'user_agent' => substr((string) request()->userAgent(), 0, 500),
        ]);
    }
}
