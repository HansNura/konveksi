<?php

namespace App\Http\Controllers;

use App\Models\Division;
use App\Models\DivisionAllowanceRate;
use App\Models\SalaryLevel;
use App\Models\SalaryLevelHistory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SalaryLevelController extends Controller
{
    public function index(): Response
    {
        $levels = SalaryLevel::orderBy('sort_order')->get()->map(function (SalaryLevel $level) {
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
            ];
        });

        $divisions = Division::with('allowanceRates')->orderBy('code')->get()->map(function (Division $division) {
            $rates = [];
            foreach (['PJ_SPV', 'STAFF'] as $level) {
                $rate = $division->allowanceRates
                    ->where('position_level', $level)
                    ->sortByDesc('effective_date')
                    ->first();
                $rates[$level] = [
                    'amount' => (float) ($rate?->monthly_amount ?? 0),
                    'effective_date' => $rate?->effective_date,
                ];
            }

            return ['id' => $division->id, 'code' => $division->code, 'name' => $division->name, 'rates' => $rates];
        });

        return Inertia::render('SalaryLevels/Index', [
            'levels' => $levels,
            'divisions' => $divisions,
            'canManage' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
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
}
