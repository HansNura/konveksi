<?php

namespace App\Http\Controllers;

use App\Models\PayrollConfig;
use App\Models\PenaltyRule;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PayrollConfigController extends Controller
{
    public function index(): Response
    {
        $configs = PayrollConfig::orderByDesc('effective_date')->get()
            ->groupBy('config_key')
            ->map(fn ($rows) => $rows->first())
            ->values();

        return Inertia::render('Payroll/Config', [
            'configs' => $configs,
            'penalties' => PenaltyRule::orderByDesc('effective_date')->get(),
        ]);
    }

    public function storeConfig(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'config_key' => ['required', 'string', 'max:60'],
            'config_value' => ['required', 'numeric'],
            'value_type' => ['required', 'in:MONEY,PERCENT,INTEGER,DAYS'],
            'effective_date' => ['required', 'date'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        PayrollConfig::updateOrCreate(
            ['config_key' => $data['config_key'], 'effective_date' => $data['effective_date']],
            $data
        );

        return back()->with('success', 'Konfigurasi payroll disimpan.');
    }

    public function storePenalty(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'violation_code' => ['required', 'string', 'max:30'],
            'violation_name' => ['required', 'string', 'max:100'],
            'applies_to' => ['required', 'string', 'max:30'],
            'point_value' => ['required', 'numeric', 'min:0'],
            'affects_attendance_allowance' => ['boolean'],
            'effective_date' => ['required', 'date'],
            'description' => ['nullable', 'string'],
        ]);

        PenaltyRule::updateOrCreate(
            ['violation_code' => $data['violation_code'], 'effective_date' => $data['effective_date']],
            $data
        );

        return back()->with('success', 'Aturan poin disimpan.');
    }
}
