<?php

namespace App\Http\Controllers;

use App\Models\Division;
use App\Models\Employee;
use App\Models\JobRole;
use App\Models\WorkCalendar;
use App\Models\WorkSchedule;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeMasterController extends Controller
{
    public function index(): RedirectResponse
    {
        return redirect()->route('employees.master.divisions');
    }

    public function divisions(): Response
    {
        return Inertia::render('Employees/Divisions', [
            'divisions' => Division::orderBy('code')->get(),
            'employees' => $this->employeeDirectory(),
        ]);
    }

    public function jobRoles(): Response
    {
        return Inertia::render('Employees/JobRoles', [
            'jobRoles' => JobRole::with('division')->orderBy('name')->get(),
            'divisions' => Division::orderBy('code')->get(),
            'employees' => $this->employeeDirectory(),
        ]);
    }

    public function workSchedules(): Response
    {
        return Inertia::render('Employees/WorkSchedules', [
            'workSchedules' => WorkSchedule::orderBy('name')->get(),
        ]);
    }

    public function workCalendars(): Response
    {
        return Inertia::render('Employees/WorkCalendars', [
            'workCalendars' => WorkCalendar::orderByDesc('calendar_date')->get(),
        ]);
    }

    private function employeeDirectory(): Collection
    {
        return Employee::with('jobRole.division')
            ->orderBy('full_name')
            ->get()
            ->map(fn (Employee $employee) => [
                'id' => $employee->id,
                'nip' => $employee->nip,
                'full_name' => $employee->full_name,
                'is_active' => (bool) $employee->is_active,
                'job_role_id' => $employee->job_role_id,
                'job_role' => $employee->jobRole?->name,
                'division_id' => $employee->jobRole?->division?->id,
                'division' => $employee->jobRole?->division?->name,
            ]);
    }

    public function storeDivision(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:divisions,code'],
            'name' => ['required', 'string', 'max:100'],
            'is_active' => ['boolean'],
        ]);

        Division::create($data);

        return back()->with('success', 'Divisi ditambahkan.');
    }

    public function updateDivision(Request $request, Division $division): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:divisions,code,'.$division->id],
            'name' => ['required', 'string', 'max:100'],
            'is_active' => ['boolean'],
        ]);

        $division->update($data);

        return back()->with('success', 'Divisi diperbarui.');
    }

    public function destroyDivision(Division $division): RedirectResponse
    {
        $dependencies = [];

        if ($count = $division->jobRoles()->count()) {
            $dependencies[] = "{$count} jabatan";
        }
        if ($count = $division->allowanceRates()->count()) {
            $dependencies[] = "{$count} tarif tunjangan";
        }

        if ($dependencies !== []) {
            return back()->with(
                'error',
                "Divisi {$division->name} tidak bisa dihapus karena masih terkait ".implode(' dan ', $dependencies).'.',
            );
        }

        $division->delete();

        return back()->with('success', 'Divisi dihapus.');
    }

    public function storeJobRole(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:job_roles,name'],
            'division_id' => ['required', 'exists:divisions,id'],
            'position_level' => ['required', 'in:PJ_SPV,STAFF'],
            'description' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);

        JobRole::create($data);

        return back()->with('success', 'Jabatan ditambahkan.');
    }

    public function updateJobRole(Request $request, JobRole $jobRole): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:job_roles,name,'.$jobRole->id],
            'division_id' => ['required', 'exists:divisions,id'],
            'position_level' => ['required', 'in:PJ_SPV,STAFF'],
            'description' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);

        $jobRole->update($data);

        return back()->with('success', 'Jabatan diperbarui.');
    }

    public function destroyJobRole(JobRole $jobRole): RedirectResponse
    {
        $count = $jobRole->employees()->count();

        if ($count > 0) {
            return back()->with(
                'error',
                "Jabatan {$jobRole->name} tidak bisa dihapus karena masih dipakai {$count} pegawai.",
            );
        }

        $jobRole->delete();

        return back()->with('success', 'Jabatan dihapus.');
    }

    public function storeWorkSchedule(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'standard_in_time' => ['required', 'date_format:H:i'],
            'standard_out_time' => ['required', 'date_format:H:i'],
            'grace_period_minutes' => ['required', 'integer', 'min:0', 'max:120'],
            'late_tier1_minutes' => ['required', 'integer', 'min:1', 'max:240'],
            'active_days' => ['required', 'array', 'min:1'],
            'active_days.*' => ['integer', 'between:1,7'],
            'is_active' => ['boolean'],
        ]);

        WorkSchedule::create($data);

        return back()->with('success', 'Jadwal kerja ditambahkan.');
    }

    public function updateWorkSchedule(Request $request, WorkSchedule $workSchedule): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'standard_in_time' => ['required', 'date_format:H:i'],
            'standard_out_time' => ['required', 'date_format:H:i'],
            'grace_period_minutes' => ['required', 'integer', 'min:0', 'max:120'],
            'late_tier1_minutes' => ['required', 'integer', 'min:1', 'max:240'],
            'active_days' => ['required', 'array', 'min:1'],
            'active_days.*' => ['integer', 'between:1,7'],
            'is_active' => ['boolean'],
        ]);

        $workSchedule->update($data);

        return back()->with('success', 'Jadwal kerja diperbarui.');
    }

    public function destroyWorkSchedule(WorkSchedule $workSchedule): RedirectResponse
    {
        $count = $workSchedule->employees()->count();

        if ($count > 0) {
            return back()->with(
                'error',
                "Jadwal {$workSchedule->name} tidak bisa dihapus karena masih dipakai {$count} pegawai.",
            );
        }

        $workSchedule->delete();

        return back()->with('success', 'Jadwal kerja dihapus.');
    }

    public function storeWorkCalendar(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'calendar_date' => ['required', 'date', 'unique:work_calendars,calendar_date'],
            'name' => ['required', 'string', 'max:150'],
            'day_type' => ['required', 'in:LIBUR,CUTI,CUTI_BERSAMA,MINGGU_LEMBUR'],
            'note' => ['nullable', 'string'],
        ]);

        WorkCalendar::create($data);

        return back()->with('success', 'Kalender ditambahkan.');
    }

    public function updateWorkCalendar(Request $request, WorkCalendar $workCalendar): RedirectResponse
    {
        $data = $request->validate([
            'calendar_date' => ['required', 'date', 'unique:work_calendars,calendar_date,'.$workCalendar->id],
            'name' => ['required', 'string', 'max:150'],
            'day_type' => ['required', 'in:LIBUR,CUTI,CUTI_BERSAMA,MINGGU_LEMBUR'],
            'note' => ['nullable', 'string'],
        ]);

        $workCalendar->update($data);

        return back()->with('success', 'Kalender diperbarui.');
    }

    public function destroyWorkCalendar(WorkCalendar $workCalendar): RedirectResponse
    {
        $workCalendar->delete();

        return back()->with('success', 'Kalender dihapus.');
    }
}
