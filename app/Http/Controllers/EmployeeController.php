<?php

namespace App\Http\Controllers;

use App\Models\Division;
use App\Models\Employee;
use App\Models\EmployeeSalaryHistory;
use App\Models\JobRole;
use App\Models\SalaryLevel;
use App\Models\WorkCalendar;
use App\Models\WorkSchedule;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Employees/Index', [
            'initialFilters' => [
                'division' => $request->string('division')->toString(),
                'role' => $request->string('role')->toString(),
            ],
            'employees' => Employee::with(['jobRole.division', 'salaryLevel', 'workSchedule', 'salaryHistories.salaryLevel'])
                ->orderBy('full_name')
                ->get()
                ->map(fn (Employee $employee) => [
                    'id' => $employee->id,
                    'nip' => $employee->nip,
                    'full_name' => $employee->full_name,
                    'fingerprint_pin' => $employee->fingerprint_pin,
                    'division' => $employee->jobRole?->division?->name,
                    'job_role' => $employee->jobRole?->name,
                    'position_level' => $employee->jobRole?->position_level,
                    'salary_level' => $employee->salaryLevel?->name,
                    'employment_status' => $employee->employment_status,
                    'pay_scheme' => $employee->pay_scheme,
                    'hire_date' => $employee->hire_date,
                    'termination_date' => $employee->termination_date,
                    'phone' => $employee->phone,
                    'work_schedule_id' => $employee->work_schedule_id,
                    'individual_base_salary' => $employee->individual_base_salary,
                    'daily_rate' => $employee->daily_rate,
                    'is_active' => $employee->is_active,
                    'salary_histories' => $employee->salaryHistories
                        ->sortByDesc('effective_date')
                        ->take(5)
                        ->map(fn (EmployeeSalaryHistory $history) => [
                            'effective_date' => $history->effective_date,
                            'salary_level' => $history->salaryLevel?->name,
                            'employment_status' => $history->employment_status,
                        ])
                        ->values(),
                ]),
            'jobRoles' => JobRole::with('division')->where('is_active', true)->orderBy('name')->get(),
            'salaryLevels' => SalaryLevel::where('is_active', true)->orderBy('sort_order')->get(),
            'workSchedules' => WorkSchedule::where('is_active', true)->orderBy('name')->get(),
            'divisions' => Division::orderBy('code')->get(),
            'workCalendars' => WorkCalendar::orderByDesc('calendar_date')->take(30)->get(),
            'canManage' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data = array_diff_key($data, array_flip(['effective_date', 'notes']));

        $employee = Employee::create($data);

        EmployeeSalaryHistory::create([
            'employee_id' => $employee->id,
            'salary_level_id' => $employee->salary_level_id,
            'employment_status' => $employee->employment_status,
            'effective_date' => $employee->hire_date,
            'notes' => 'Data awal pegawai',
            'created_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Pegawai berhasil ditambahkan.');
    }

    public function update(Request $request, Employee $employee): RedirectResponse
    {
        $data = $this->validated($request, $employee);
        $meta = [
            'effective_date' => $request->input('effective_date', now()->toDateString()),
            'notes' => $request->input('notes', 'Perubahan jenjang/grade'),
        ];
        $data = array_diff_key($data, array_flip(['effective_date', 'notes']));
        $oldLevel = $employee->salary_level_id;
        $oldStatus = $employee->employment_status;

        $employee->update($data);

        if ($oldLevel !== $employee->salary_level_id || $oldStatus !== $employee->employment_status) {
            EmployeeSalaryHistory::create([
                'employee_id' => $employee->id,
                'salary_level_id' => $employee->salary_level_id,
                'employment_status' => $employee->employment_status,
                'effective_date' => $meta['effective_date'],
                'notes' => $meta['notes'],
                'created_by' => $request->user()->id,
            ]);
        }

        return back()->with('success', 'Data pegawai diperbarui.');
    }

    public function destroy(Employee $employee): RedirectResponse
    {
        $employee->update([
            'is_active' => false,
            'termination_date' => $employee->termination_date ?? now()->toDateString(),
        ]);

        return back()->with('success', 'Pegawai dinonaktifkan.');
    }

    public function restore(Employee $employee): RedirectResponse
    {
        $employee->update([
            'is_active' => true,
            'termination_date' => null,
        ]);

        return back()->with('success', 'Pegawai diaktifkan kembali.');
    }

    private function validated(Request $request, ?Employee $employee = null): array
    {
        return $request->validate([
            'nip' => ['required', 'string', 'max:30', Rule::unique('employees', 'nip')->ignore($employee?->id)],
            'fingerprint_pin' => ['required', 'string', 'max:20', Rule::unique('employees', 'fingerprint_pin')->ignore($employee?->id)],
            'full_name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:20'],
            'job_role_id' => ['required', 'exists:job_roles,id'],
            'work_schedule_id' => ['required', 'exists:work_schedules,id'],
            'salary_level_id' => ['required', 'exists:salary_levels,id'],
            'employment_status' => ['required', 'in:TRAINING,UJICOBA,LANJUTAN'],
            'pay_scheme' => ['required', 'in:BULANAN,HARIAN,BORONGAN,CAMPURAN'],
            'individual_base_salary' => ['nullable', 'numeric', 'min:0'],
            'daily_rate' => ['nullable', 'numeric', 'min:0'],
            'hire_date' => ['required', 'date'],
            'termination_date' => ['nullable', 'date', 'after_or_equal:hire_date'],
            'is_active' => ['boolean'],
            'effective_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);
    }
}
