<?php

namespace App\Http\Controllers;

use App\Models\AttendanceLog;
use App\Models\Employee;
use App\Models\PenaltyRule;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    public function index(Request $request): Response
    {
        $month = $request->string('month')->toString();
        if (! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
            $month = now()->format('Y-m');
        }
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
        $end = $start->copy()->endOfMonth();

        return Inertia::render('Attendance/Index', [
            'month' => $month,
            'employees' => Employee::with(['jobRole.division'])
                ->where('is_active', true)
                ->orderBy('full_name')
                ->get()
                ->map(fn (Employee $employee) => [
                    'id' => $employee->id,
                    'nip' => $employee->nip,
                    'full_name' => $employee->full_name,
                    'division' => $employee->jobRole?->division?->name,
                ]),
            'logs' => AttendanceLog::with('employee')
                ->whereBetween('log_date', [$start->toDateString(), $end->toDateString()])
                ->orderByDesc('log_date')
                ->get()
                ->map(fn (AttendanceLog $log) => [
                    'id' => $log->id,
                    'employee_id' => $log->employee_id,
                    'employee' => $log->employee?->full_name,
                    'nip' => $log->employee?->nip,
                    'log_date' => $log->log_date,
                    'scan_in' => $log->scan_in,
                    'scan_out' => $log->scan_out,
                    'presence_status' => $log->presence_status,
                    'punctuality_status' => $log->punctuality_status,
                    'late_minutes' => $log->late_minutes,
                    'penalty_points' => (float) $log->penalty_points,
                    'overtime_hours' => (float) $log->overtime_hours,
                    'absence_weight' => (float) $log->absence_weight,
                    'custom_point_override' => $log->custom_point_override,
                    'custom_point_note' => $log->custom_point_note,
                    'is_locked' => $log->is_locked,
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'log_date' => ['required', 'date'],
            'presence_status' => ['required', 'in:HADIR,IZIN,SAKIT,SAKIT_SURAT,SAKIT_TANPA_SURAT,DINAS_LUAR,ALPA'],
            'punctuality_status' => ['nullable', 'in:TEPAT_WAKTU,TERLAMBAT_1,TERLAMBAT_2,PULANG_CEPAT'],
            'scan_in' => ['nullable', 'date'],
            'scan_out' => ['nullable', 'date'],
            'late_minutes' => ['nullable', 'integer', 'min:0'],
            'overtime_hours' => ['nullable', 'numeric', 'min:0'],
            'custom_point_override' => ['nullable', 'numeric', 'min:0'],
            'custom_point_note' => ['nullable', 'string', 'max:255', 'required_with:custom_point_override'],
            'correction_reason' => ['nullable', 'string'],
        ]);

        $existing = AttendanceLog::where('employee_id', $data['employee_id'])
            ->where('log_date', $data['log_date'])
            ->first();

        if ($existing?->is_locked) {
            return back()->withErrors([
                'log_date' => 'Kehadiran periode ini terkunci karena payroll sudah disetujui Direksi.',
            ]);
        }

        $points = 0;
        if ($data['presence_status'] === 'ALPA') {
            $points += (float) (PenaltyRule::where('violation_code', 'ALPA')->orderByDesc('effective_date')->value('point_value') ?? 5);
        }
        if ($data['presence_status'] === 'IZIN') {
            $points += (float) (PenaltyRule::where('violation_code', 'IZIN')->orderByDesc('effective_date')->value('point_value') ?? 2);
        }
        if (($data['punctuality_status'] ?? null) === 'TERLAMBAT_1') {
            $points += (float) (PenaltyRule::where('violation_code', 'TL1')->orderByDesc('effective_date')->value('point_value') ?? 1);
        }
        if (($data['punctuality_status'] ?? null) === 'TERLAMBAT_2') {
            $points += (float) (PenaltyRule::where('violation_code', 'TL2')->orderByDesc('effective_date')->value('point_value') ?? 2);
        }

        $absenceWeight = match ($data['presence_status']) {
            'ALPA', 'IZIN' => 1,
            'SAKIT', 'SAKIT_SURAT', 'SAKIT_TANPA_SURAT' => 1 / 3,
            default => 0,
        };

        $overtimeHours = (float) ($data['overtime_hours'] ?? 0);
        $overtimeApproved = $overtimeHours > 0 && $request->user()->hasRole('ADMIN');

        AttendanceLog::updateOrCreate(
            ['employee_id' => $data['employee_id'], 'log_date' => $data['log_date']],
            [
                'scan_in' => $data['scan_in'] ?? null,
                'scan_out' => $data['scan_out'] ?? null,
                'presence_status' => $data['presence_status'],
                'punctuality_status' => $data['punctuality_status'] ?? null,
                'late_minutes' => $data['late_minutes'] ?? 0,
                'penalty_points' => $points,
                'overtime_hours' => $overtimeHours,
                'overtime_status' => $overtimeHours > 0
                    ? ($overtimeApproved ? 'APPROVED' : 'PROPOSED')
                    : null,
                'overtime_proposed_by' => $overtimeHours > 0 ? $request->user()->id : null,
                'overtime_approved_by' => $overtimeApproved ? $request->user()->id : null,
                'overtime_approved_at' => $overtimeApproved ? now() : null,
                'absence_weight' => $absenceWeight,
                'custom_point_override' => $data['custom_point_override'] ?? null,
                'custom_point_note' => $data['custom_point_note'] ?? null,
                'correction_reason' => $data['correction_reason'] ?? null,
                'presence_source' => 'MANUAL',
                'corrected_by' => $request->user()->id,
                'corrected_at' => now(),
            ]
        );

        return back()->with('success', 'Kehadiran berhasil disimpan.');
    }

    public function overtimeIndex(Request $request): Response
    {
        $month = $request->string('month')->toString();
        if (! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
            $month = now()->format('Y-m');
        }
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
        $end = $start->copy()->endOfMonth();

        return Inertia::render('Attendance/Overtime', [
            'month' => $month,
            'logs' => AttendanceLog::with('employee')
                ->whereBetween('log_date', [$start->toDateString(), $end->toDateString()])
                ->orderByDesc('log_date')
                ->get()
                ->map(fn (AttendanceLog $log) => [
                    'id' => $log->id,
                    'employee' => $log->employee?->full_name,
                    'nip' => $log->employee?->nip,
                    'log_date' => $log->log_date,
                    'overtime_hours' => (float) $log->overtime_hours,
                    'overtime_status' => $log->overtime_status,
                    'overtime_note' => $log->overtime_note,
                    'is_locked' => $log->is_locked,
                ]),
            'canPropose' => request()->user()?->hasRole('MANDOR') ?? false,
            'canApprove' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_ABSENSI']) ?? false,
        ]);
    }

    public function destroy(AttendanceLog $attendanceLog): RedirectResponse
    {
        if ($attendanceLog->is_locked) {
            return back()->withErrors([
                'attendance' => 'Kehadiran terkunci karena payroll sudah disetujui Direksi.',
            ]);
        }

        $attendanceLog->delete();

        return back()->with('success', 'Baris kehadiran dihapus.');
    }

    public function proposeOvertime(Request $request, AttendanceLog $attendanceLog): RedirectResponse
    {
        if ($attendanceLog->is_locked) {
            return back()->withErrors(['attendance' => 'Kehadiran terkunci.']);
        }

        $data = $request->validate([
            'overtime_hours' => ['required', 'numeric', 'min:0.25', 'max:12'],
            'overtime_note' => ['nullable', 'string', 'max:255'],
        ]);

        $attendanceLog->update([
            'overtime_hours' => $data['overtime_hours'],
            'overtime_status' => 'PROPOSED',
            'overtime_proposed_by' => $request->user()->id,
            'overtime_approved_by' => null,
            'overtime_approved_at' => null,
            'overtime_note' => $data['overtime_note'] ?? null,
        ]);

        return back()->with('success', 'Usulan lembur dikirim.');
    }

    public function approveOvertime(Request $request, AttendanceLog $attendanceLog): RedirectResponse
    {
        $data = $request->validate([
            'decision' => ['required', 'in:APPROVED,REJECTED'],
        ]);

        if ($attendanceLog->is_locked) {
            return back()->withErrors([
                'attendance' => 'Kehadiran periode ini terkunci karena payroll sudah disetujui Direksi.',
            ]);
        }

        if ($attendanceLog->overtime_status !== 'PROPOSED') {
            return back()->withErrors(['attendance' => 'Tidak ada usulan lembur yang menunggu.']);
        }

        $attendanceLog->update([
            'overtime_status' => $data['decision'],
            'overtime_hours' => $data['decision'] === 'REJECTED' ? 0 : $attendanceLog->overtime_hours,
            'overtime_approved_by' => $request->user()->id,
            'overtime_approved_at' => now(),
        ]);

        return back()->with('success', 'Usulan lembur diproses.');
    }
}
