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
    public function parameters(Request $request): Response|RedirectResponse
    {
        if ($request->query('tab') === 'penalties') {
            return redirect()->route('payroll.config.penalties');
        }

        $configs = PayrollConfig::orderByDesc('effective_date')->get()
            ->groupBy('config_key')
            ->map(fn ($rows) => $rows->first())
            ->values();

        return Inertia::render('Payroll/ConfigParameters', [
            'configs' => $configs,
        ]);
    }

    public function penalties(): Response
    {
        $penaltyRate = (float) (PayrollConfig::where('config_key', 'penalty_rupiah_per_point')
            ->where('effective_date', '<=', now()->toDateString())
            ->orderByDesc('effective_date')
            ->value('config_value') ?? 10000);

        return Inertia::render('Payroll/ConfigPenalties', [
            'penalties' => PenaltyRule::orderByDesc('effective_date')->get(),
            'penaltyRate' => $penaltyRate,
        ]);
    }

    public function storeConfig(Request $request): RedirectResponse
    {
        $data = $this->validatedConfig($request);

        PayrollConfig::updateOrCreate(
            ['config_key' => $data['config_key'], 'effective_date' => $data['effective_date']],
            $data
        );

        return back()->with('success', 'Konfigurasi payroll disimpan.');
    }

    public function updateConfig(Request $request, PayrollConfig $payrollConfig): RedirectResponse
    {
        $data = $this->validatedConfig($request);

        $duplicate = PayrollConfig::where('config_key', $data['config_key'])
            ->where('effective_date', $data['effective_date'])
            ->whereKeyNot($payrollConfig->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors([
                'effective_date' => 'Versi parameter untuk kunci dan tanggal efektif ini sudah ada.',
            ]);
        }

        $payrollConfig->update($data);

        return back()->with('success', 'Parameter payroll diperbarui.');
    }

    public function destroyConfig(PayrollConfig $payrollConfig): RedirectResponse
    {
        $payrollConfig->delete();

        return back()->with('success', 'Versi parameter payroll dihapus.');
    }

    public function storePenalty(Request $request): RedirectResponse
    {
        $data = $this->validatedPenalty($request);

        PenaltyRule::updateOrCreate(
            ['violation_code' => $data['violation_code'], 'effective_date' => $data['effective_date']],
            $data
        );

        return back()->with('success', 'Aturan poin disimpan.');
    }

    public function updatePenalty(Request $request, PenaltyRule $penaltyRule): RedirectResponse
    {
        $data = $this->validatedPenalty($request);

        $duplicate = PenaltyRule::where('violation_code', $data['violation_code'])
            ->where('effective_date', $data['effective_date'])
            ->whereKeyNot($penaltyRule->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors([
                'effective_date' => 'Versi aturan untuk kode dan tanggal efektif ini sudah ada.',
            ]);
        }

        $penaltyRule->update($data);

        return back()->with('success', 'Aturan poin diperbarui.');
    }

    public function destroyPenalty(PenaltyRule $penaltyRule): RedirectResponse
    {
        $penaltyRule->delete();

        return back()->with('success', 'Aturan poin dihapus.');
    }

    private function validatedConfig(Request $request): array
    {
        return $request->validate([
            'config_key' => ['required', 'string', 'max:60'],
            'config_value' => ['required', 'numeric'],
            'value_type' => ['required', 'in:MONEY,PERCENT,INTEGER,DAYS'],
            'effective_date' => ['required', 'date'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);
    }

    private function validatedPenalty(Request $request): array
    {
        return $request->validate([
            'violation_code' => ['required', 'string', 'max:30'],
            'violation_name' => ['required', 'string', 'max:100'],
            'applies_to' => ['required', 'string', 'max:30'],
            'point_value' => ['required', 'numeric', 'min:0'],
            'affects_attendance_allowance' => ['boolean'],
            'effective_date' => ['required', 'date'],
            'description' => ['nullable', 'string'],
        ]);
    }
}
