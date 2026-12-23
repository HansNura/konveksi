<?php

namespace App\Http\Controllers;

use App\Models\Division;
use App\Models\DivisionAllowanceRate;
use App\Models\Employee;
use App\Models\EmployeeSalaryHistory;
use App\Models\SalaryLevel;
use App\Models\SalaryLevelHistory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SalaryLevelController extends Controller
{
    public function index(): RedirectResponse
    {
        return redirect()->route('salary-levels.levels');
    }

    public function levels(): Response
    {
        return Inertia::render('SalaryLevels/Levels', [
            'levels' => $this->levelRows(),
            'canManage' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    public function allowances(): Response
    {
        return Inertia::render('SalaryLevels/Allowances', [
            'divisions' => $this->divisionRows(),
            'canManage' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    private function levelRows()
    {
        return SalaryLevel::withCount([
            'employees as active_employees_count' => fn ($query) => $query->where('is_active', true),
        ])
            ->orderBy('sort_order')
            ->get()
            ->map(function (SalaryLevel $level) {
                $history = $level->histories()->orderByDesc('effective_date')->first();

                return [
                    'id' => $level->id,
                    'code' => $level->code,
                    'name' => $level->name,
                    'level_type' => $level->level_type,
                    'sort_order' => $level->sort_order,
                    'is_active' => $level->is_active,
                    'monthly_amount' => (float) ($history?->monthly_amount ?? 0),
                    'effective_date' => $history?->effective_date,
                    'employee_count' => (int) $level->active_employees_count,
                ];
            });
    }

    private function divisionRows()
    {
        $employeeStats = Employee::query()
            ->join('job_roles', 'employees.job_role_id', '=', 'job_roles.id')
            ->where('employees.is_active', true)
            ->selectRaw('job_roles.division_id, job_roles.position_level, COUNT(*) as total')
            ->groupBy('job_roles.division_id', 'job_roles.position_level')
            ->get();

        $byDivision = [];
        foreach ($employeeStats as $row) {
            $divisionId = (int) $row->division_id;
            $byDivision[$divisionId] ??= ['total' => 0, 'PJ_SPV' => 0, 'STAFF' => 0];
            $byDivision[$divisionId]['total'] += (int) $row->total;
            if (isset($byDivision[$divisionId][$row->position_level])) {
                $byDivision[$divisionId][$row->position_level] += (int) $row->total;
            }
        }

        return Division::with('allowanceRates')->orderBy('code')->get()->map(function (Division $division) use ($byDivision) {
            $rates = [];
            foreach (['PJ_SPV', 'STAFF'] as $level) {
                $rate = $division->allowanceRates
                    ->where('position_level', $level)
                    ->sortByDesc('effective_date')
                    ->first();
                $rates[$level] = [
                    'id' => $rate?->id,
                    'amount' => (float) ($rate?->monthly_amount ?? 0),
                    'effective_date' => $rate?->effective_date,
                ];
            }

            $stats = $byDivision[$division->id] ?? ['total' => 0, 'PJ_SPV' => 0, 'STAFF' => 0];

            return [
                'id' => $division->id,
                'code' => $division->code,
                'name' => $division->name,
                'rates' => $rates,
                'employee_count' => $stats['total'],
                'employee_pjspv_count' => $stats['PJ_SPV'],
                'employee_staff_count' => $stats['STAFF'],
            ];
        });
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:salary_levels,code'],
            'name' => ['required', 'string', 'max:100'],
            'level_type' => ['required', 'in:STAGE,GRADE'],
            'monthly_amount' => ['required', 'numeric', 'min:0'],
            'effective_date' => ['required', 'date'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $level = SalaryLevel::create([
            'code' => strtoupper($data['code']),
            'name' => $data['name'],
            'level_type' => $data['level_type'],
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => true,
        ]);

        SalaryLevelHistory::create([
            'salary_level_id' => $level->id,
            'monthly_amount' => $data['monthly_amount'],
            'effective_date' => $data['effective_date'],
            'created_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Jenjang/grade berhasil ditambahkan.');
    }

    public function update(Request $request, SalaryLevel $salaryLevel): RedirectResponse
    {
        $data = $request->validate([
            'monthly_amount' => ['required', 'numeric', 'min:0'],
            'effective_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        SalaryLevelHistory::updateOrCreate(
            [
                'salary_level_id' => $salaryLevel->id,
                'effective_date' => $data['effective_date'],
            ],
            [
                'monthly_amount' => $data['monthly_amount'],
                'notes' => $data['notes'] ?? null,
                'created_by' => $request->user()->id,
            ]
        );

        return back()->with('success', 'Nominal jenjang/grade diperbarui.');
    }

    public function updateDetails(Request $request, SalaryLevel $salaryLevel): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('salary_levels', 'code')->ignore($salaryLevel->id)],
            'name' => ['required', 'string', 'max:100'],
            'level_type' => ['required', 'in:STAGE,GRADE'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $salaryLevel->update([
            'code' => strtoupper($data['code']),
            'name' => $data['name'],
            'level_type' => $data['level_type'],
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $data['is_active'] ?? $salaryLevel->is_active,
        ]);

        return back()->with('success', 'Data jenjang/grade diperbarui.');
    }

    public function destroy(SalaryLevel $salaryLevel): RedirectResponse
    {
        $employeeCount = $salaryLevel->employees()->count();
        $historyCount = EmployeeSalaryHistory::where('salary_level_id', $salaryLevel->id)->count();

        if ($employeeCount > 0 || $historyCount > 0) {
            $dependencies = [];

            if ($employeeCount > 0) {
                $dependencies[] = "{$employeeCount} pegawai";
            }
            if ($historyCount > 0) {
                $dependencies[] = "{$historyCount} riwayat gaji pegawai";
            }

            return back()->with(
                'error',
                "Jenjang {$salaryLevel->name} tidak bisa dihapus karena masih dipakai ".implode(' dan ', $dependencies).'.',
            );
        }

        $salaryLevel->delete();

        return back()->with('success', 'Jenjang berhasil dihapus.');
    }

    public function storeRate(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'division_id' => ['required', 'exists:divisions,id'],
            'position_level' => ['required', 'in:PJ_SPV,STAFF'],
            'monthly_amount' => ['required', 'numeric', 'min:0'],
            'effective_date' => ['required', 'date'],
        ]);

        DivisionAllowanceRate::updateOrCreate(
            [
                'division_id' => $data['division_id'],
                'position_level' => $data['position_level'],
                'effective_date' => $data['effective_date'],
            ],
            [
                'monthly_amount' => $data['monthly_amount'],
                'created_by' => $request->user()->id,
            ]
        );

        return back()->with('success', 'Tunjangan jabatan diperbarui.');
    }

    public function updateRate(Request $request, DivisionAllowanceRate $rate): RedirectResponse
    {
        $data = $request->validate([
            'division_id' => ['required', 'exists:divisions,id'],
            'position_level' => ['required', 'in:PJ_SPV,STAFF'],
            'monthly_amount' => ['required', 'numeric', 'min:0'],
            'effective_date' => ['required', 'date'],
        ]);

        $duplicate = DivisionAllowanceRate::where('division_id', $data['division_id'])
            ->where('position_level', $data['position_level'])
            ->where('effective_date', $data['effective_date'])
            ->whereKeyNot($rate->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors([
                'effective_date' => 'Tarif untuk divisi, tingkat, dan tanggal efektif ini sudah ada.',
            ]);
        }

        $rate->update($data);

        return back()->with('success', 'Tarif tunjangan diperbarui.');
    }

    public function destroyRates(Division $division): RedirectResponse
    {
        $deleted = 0;

        foreach (['PJ_SPV', 'STAFF'] as $positionLevel) {
            $rate = $division->allowanceRates()
                ->where('position_level', $positionLevel)
                ->orderByDesc('effective_date')
                ->first();

            if ($rate) {
                $rate->delete();
                $deleted++;
            }
        }

        if ($deleted === 0) {
            return back()->with(
                'error',
                "Belum ada tarif tunjangan untuk divisi {$division->name}.",
            );
        }

        return back()->with(
            'success',
            "Tarif tunjangan divisi {$division->name} dihapus.",
        );
    }
}
