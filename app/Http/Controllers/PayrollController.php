<?php

namespace App\Http\Controllers;

use App\Models\AuditTrailLog;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Services\NotificationService;
use App\Services\PayrollCalculator;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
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
        $previous = Payroll::with('items')
            ->whereIn('status', ['APPROVED', 'PAID'])
            ->where('period_end', '<', $payroll->period_start)
            ->latest('period_end')
            ->first();
        $previousItems = $previous?->items->keyBy('employee_id') ?? collect();
        $currentIds = $payroll->items->pluck('employee_id');
        $previousIds = $previousItems->keys();
        $gradeChanges = 0;
        $previousPositionAllowance = 0;
        $previousAbsenceDeduction = 0;

        foreach ($payroll->items as $item) {
            $previousItem = $previousItems->get($item->employee_id);

            if ($previousItem && (
                $previousItem->salary_level_code_snapshot !== $item->salary_level_code_snapshot
                || (float) $previousItem->base_salary !== (float) $item->base_salary
            )) {
                $gradeChanges++;
            }

            $previousPositionAllowance += (float) ($previousItem?->position_allowance_amount ?? 0);
            $previousAbsenceDeduction += (float) ($previousItem?->absence_deduction_amount ?? 0);
        }

        $variance = [
            'previous_number' => $previous?->payroll_number,
            'previous_period' => $previous ? $previous->period_start.' s/d '.$previous->period_end : null,
            'new_employees' => $currentIds->diff($previousIds)->count(),
            'left_employees' => $previousIds->diff($currentIds)->count(),
            'grade_changes' => $gradeChanges,
            'position_allowance_delta' => round((float) $payroll->items->sum('position_allowance_amount') - $previousPositionAllowance, 2),
            'absence_deduction_delta' => round((float) $payroll->items->sum('absence_deduction_amount') - $previousAbsenceDeduction, 2),
            'net_delta' => $previous ? (float) $payroll->total_net_amount - (float) $previous->total_net_amount : 0,
            'net_delta_percent' => $previous && (float) $previous->total_net_amount > 0
                ? round((((float) $payroll->total_net_amount - (float) $previous->total_net_amount) / (float) $previous->total_net_amount) * 100, 2)
                : 0,
        ];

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
                    'adjustment_amount' => (float) $item->adjustment_amount,
                    'adjustment_note' => $item->adjustment_note,
                    'net_salary' => (float) $item->net_salary,
                    'take_home_pay' => (float) $item->take_home_pay,
                    'carry_forward_debt' => (float) $item->carry_forward_debt,
                    'slip_url' => URL::temporarySignedRoute(
                        'payroll.slip',
                        now()->addMinutes(60),
                        ['payroll' => $payroll->id, 'item' => $item->id]
                    ),
                ]),
            ],
            'canApprove' => request()->user()?->hasRole('DIREKSI') ?? false,
            'canMarkPaid' => request()->user()?->hasAnyRole(['ADMIN', 'DIREKSI']) ?? false,
            'variance' => $variance,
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

    public function adjustItem(
        Request $request,
        Payroll $payroll,
        PayrollItem $item
    ): RedirectResponse {
        if ($payroll->status !== 'DRAFT') {
            return back()->withErrors([
                'adjustment_amount' => 'Penyesuaian hanya dapat dilakukan pada payroll DRAFT.',
            ]);
        }

        if ($item->payroll_id !== $payroll->id) {
            abort(404);
        }

        $data = $request->validate([
            'adjustment_amount' => ['required', 'numeric'],
            'adjustment_note' => [
                'required',
                'string',
                'max:255',
            ],
        ]);

        $oldAdjustment = (float) $item->adjustment_amount;
        $newAdjustment = (float) $data['adjustment_amount'];
        $baseNet = (float) $item->net_salary - $oldAdjustment;
        $newNet = round($baseNet + $newAdjustment, 2);

        $item->update([
            'adjustment_amount' => $newAdjustment,
            'adjustment_note' => $data['adjustment_note'],
            'net_salary' => $newNet,
            'take_home_pay' => max(0, $newNet),
            'carry_forward_debt' => max(0, -$newNet),
        ]);

        $payroll->update([
            'total_net_amount' => round(
                (float) $payroll->items()->sum('net_salary'),
                2
            ),
        ]);

        return back()->with('success', 'Penyesuaian gaji disimpan.');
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

        AuditTrailLog::create([
            'user_id' => $request->user()->id,
            'action' => 'APPROVE',
            'module' => 'PAYROLL',
            'record_id' => (string) $payroll->id,
            'old_values' => ['status' => 'SUBMITTED_FOR_APPROVAL'],
            'new_values' => ['status' => 'APPROVED'],
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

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

        if ($payroll->status !== 'SUBMITTED_FOR_APPROVAL') {
            return back()->withErrors([
                'status' => 'Hanya payroll yang diajukan yang dapat ditolak.',
            ]);
        }

        $data = $request->validate(['rejection_notes' => ['required', 'string']]);
        $payroll->update(['status' => 'DRAFT', 'rejection_notes' => $data['rejection_notes']]);

        AuditTrailLog::create([
            'user_id' => $request->user()->id,
            'action' => 'REJECT',
            'module' => 'PAYROLL',
            'record_id' => (string) $payroll->id,
            'old_values' => ['status' => 'SUBMITTED_FOR_APPROVAL'],
            'new_values' => [
                'status' => 'DRAFT',
                'rejection_notes' => $data['rejection_notes'],
            ],
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

        app(NotificationService::class)->sendToRoles(
            ['ADMIN'],
            'Payroll ditolak',
            $data['rejection_notes'],
            route('payroll.show', $payroll)
        );

        return back()->with('success', 'Draf dikembalikan ke Admin.');
    }

    public function markPaid(Request $request, Payroll $payroll): RedirectResponse
    {
        if (! $request->user()->hasAnyRole(['ADMIN', 'DIREKSI'])) {
            abort(403);
        }

        if ($payroll->status !== 'APPROVED') {
            return back()->withErrors(['status' => 'Hanya payroll APPROVED yang dapat ditandai dibayar.']);
        }

        $data = $request->validate([
            'payment_proof' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ]);

        $proofPath = $request->file('payment_proof')?->store('payment-proofs', 'local');

        $payroll->update([
            'status' => 'PAID',
            'paid_at' => now(),
            'payment_proof_path' => $proofPath ?? $payroll->payment_proof_path,
        ]);

        AuditTrailLog::create([
            'user_id' => $request->user()->id,
            'action' => 'UPDATE',
            'module' => 'PAYROLL',
            'record_id' => (string) $payroll->id,
            'old_values' => ['status' => 'APPROVED'],
            'new_values' => ['status' => 'PAID', 'paid_at' => now()->toDateTimeString()],
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

        app(NotificationService::class)->sendToRoles(
            ['ADMIN', 'DIREKSI'],
            'Payroll dibayar',
            $payroll->payroll_number.' ditandai PAID.',
            route('payroll.show', $payroll)
        );

        return back()->with('success', 'Payroll ditandai sudah dibayar.');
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
