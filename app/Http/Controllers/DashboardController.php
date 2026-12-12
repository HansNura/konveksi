<?php

namespace App\Http\Controllers;

use App\Models\AuditTrailLog;
use App\Models\Employee;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
use App\Models\Warehouse;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $stocks = InventoryStock::with(['item', 'warehouse'])->get();
        $canViewFinancials = (bool) request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'DIREKSI']);

        $warehouseSummary = Warehouse::with('stocks.item')
            ->get()
            ->map(function (Warehouse $warehouse) use ($canViewFinancials) {
                $value = $canViewFinancials
                    ? $warehouse->stocks->sum(fn ($stock) => (float) $stock->qty * (float) $stock->avg_cost)
                    : 0;

                return [
                    'id' => $warehouse->id,
                    'name' => $warehouse->name,
                    'type' => $warehouse->warehouse_type,
                    'items' => $warehouse->stocks->count(),
                    'value' => round($value, 2),
                ];
            });

        $lowStock = $stocks
            ->filter(fn (InventoryStock $stock) => (float) $stock->qty <= (float) ($stock->reorder_point ?? $stock->item?->reorder_point ?? 0))
            ->take(10)
            ->map(fn (InventoryStock $stock) => [
                'sku' => $stock->item?->sku,
                'name' => $stock->item?->name,
                'warehouse' => $stock->warehouse?->name,
                'qty' => (float) $stock->qty,
                'unit' => $stock->item?->base_unit,
                'reorder_point' => (float) ($stock->reorder_point ?? $stock->item?->reorder_point ?? 0),
            ])
            ->values();

        $canViewPayroll = (bool) request()->user()?->hasAnyRole(['ADMIN', 'DIREKSI']);
        $canViewPayrollAnalytics = (bool) request()->user()?->hasRole('DIREKSI');
        $latestPayroll = $canViewPayroll
            ? Payroll::withCount('items')->latest('period_end')->first()
            : null;
        $pendingPayroll = $canViewPayroll
            ? Payroll::where('status', 'SUBMITTED_FOR_APPROVAL')->count()
            : 0;
        $spkVariance = SpkProduction::where('reconciliation_variance', '!=', 0)->count();

        $user = request()->user();
        $canViewProduction = (bool) $user?->hasAnyRole([
            'ADMIN',
            'ADMIN_GUDANG',
            'GUDANG',
            'MANDOR',
            'DIREKSI',
        ]);
        $canViewAudit = (bool) $user?->hasAnyRole(['ADMIN', 'DIREKSI']);

        $spkActive = $canViewProduction
            ? SpkProduction::whereIn('status', ['RELEASED', 'IN_PROGRESS'])->count()
            : 0;

        $activeSpks = $canViewProduction
            ? SpkProduction::query()
                ->withSum('outputs as good_total', 'qty_good')
                ->whereIn('status', ['RELEASED', 'IN_PROGRESS'])
                ->orderByRaw('deadline_date IS NULL')
                ->orderBy('deadline_date')
                ->take(4)
                ->get([
                    'id',
                    'spk_number',
                    'model_name',
                    'target_pcs_total',
                    'deadline_date',
                    'status',
                ])
                ->map(fn (SpkProduction $spk) => [
                    'id' => $spk->id,
                    'spk_number' => $spk->spk_number,
                    'model_name' => $spk->model_name,
                    'target' => (int) $spk->target_pcs_total,
                    'good' => (int) ($spk->good_total ?? 0),
                    'deadline' => $spk->deadline_date ? (string) $spk->deadline_date : null,
                    'status' => $spk->status,
                ])
                ->values()
            : collect();

        $spkVariances = $canViewProduction
            ? SpkProduction::query()
                ->where('reconciliation_variance', '!=', 0)
                ->orderByDesc('issued_date')
                ->take(5)
                ->get([
                    'id',
                    'spk_number',
                    'model_name',
                    'target_pcs_total',
                    'reconciliation_variance',
                    'status',
                    'deadline_date',
                ])
                ->map(fn (SpkProduction $spk) => [
                    'id' => $spk->id,
                    'spk_number' => $spk->spk_number,
                    'model_name' => $spk->model_name,
                    'target' => (int) $spk->target_pcs_total,
                    'variance' => (float) $spk->reconciliation_variance,
                    'status' => $spk->status,
                    'deadline' => $spk->deadline_date ? (string) $spk->deadline_date : null,
                ])
                ->values()
            : collect();

        $recentActivity = $canViewAudit
            ? AuditTrailLog::with('user')
                ->whereNotIn('module', ['AUTH', 'LOGIN'])
                ->where('action', '!=', 'VIEW_SALARY')
                ->latest('created_at')
                ->take(5)
                ->get()
                ->map(fn (AuditTrailLog $log) => [
                    'id' => $log->id,
                    'created_at' => $log->created_at?->toIso8601String(),
                    'user' => $log->user?->name ?? 'System',
                    'action' => $log->action,
                    'module' => $log->module,
                    'record_id' => $log->record_id,
                    'ip' => $log->ip_address,
                ])
                ->values()
            : collect();

        $wipSpks = SpkProduction::with(['materials.item.stocks', 'returns', 'outputs'])
            ->whereIn('status', ['RELEASED', 'IN_PROGRESS', 'COMPLETED'])
            ->get();

        $wipMeters = $wipSpks->sum(function (SpkProduction $spk) {
            $issued = (float) $spk->materials->sum('qty_issued_base');
            $returned = (float) $spk->returns->sum('qty_returned_base');
            $used = (float) $spk->outputs->where('operation', 'JAHIT')
                ->sum(fn ($output) => ($output->qty_good + $output->qty_reject) * (float) ($spk->standard_consumption_meter ?? 2.5));

            return max(0, $issued - $returned - $used);
        });

        $wipValue = $wipSpks->sum(function (SpkProduction $spk) {
            $issued = (float) $spk->materials->sum('qty_issued_base');
            $returned = (float) $spk->returns->sum('qty_returned_base');
            $used = (float) $spk->outputs->where('operation', 'JAHIT')
                ->sum(fn ($output) => ($output->qty_good + $output->qty_reject) * (float) ($spk->standard_consumption_meter ?? 2.5));
            $remaining = max(0, $issued - $returned - $used);

            if ($remaining <= 0 || $issued <= 0) {
                return 0;
            }

            $weightedCost = 0.0;
            foreach ($spk->materials as $material) {
                $avg = (float) ($material->item?->stocks->avg('avg_cost') ?? 0);
                $weightedCost += (float) $material->qty_issued_base * $avg;
            }

            return $remaining * ($weightedCost / $issued);
        });

        $latestForDivision = $canViewPayrollAnalytics
            ? Payroll::with(['items.employee.jobRole.division'])->latest('period_end')->first()
            : null;
        $payrollByDivision = $latestForDivision
            ? $latestForDivision->items
                ->groupBy(fn ($item) => $item->employee?->jobRole?->division?->name ?? 'Tanpa Divisi')
                ->map(fn ($items, $division) => [
                    'division' => $division,
                    'employees' => $items->count(),
                    'net' => (float) $items->sum('net_salary'),
                ])->values()
            : [];
        $payrollTrend = $canViewPayrollAnalytics
            ? Payroll::orderByDesc('period_end')->take(6)->get()->map(fn (Payroll $payroll) => [
                'period' => $payroll->period_start.' s/d '.$payroll->period_end,
                'gross' => (float) $payroll->total_gross_amount,
                'deduction' => (float) $payroll->total_deduction_amount,
                'net' => (float) $payroll->total_net_amount,
            ])
            : [];

        $pieceRateTotal = 0.0;
        $pieceRatePcs = 0;
        if ($canViewPayroll && $latestForDivision) {
            $pieceRateTotal = (float) $latestForDivision->items->sum('piece_rate_amount');
            $pieceRatePcs = (int) $latestForDivision->items->sum('piece_rate_pcs');
        }

        return Inertia::render('Dashboard', [
            'stats' => [
                'employees' => Employee::where('is_active', true)->count(),
                'stock_value' => $canViewFinancials
                    ? round($stocks->sum(fn ($stock) => (float) $stock->qty * (float) $stock->avg_cost), 2)
                    : 0,
                'pending_payroll' => $pendingPayroll,
                'pending_po' => PurchaseOrder::where('status', 'PENDING_APPROVAL')->count(),
                'spk_variance' => $spkVariance,
                'wip_meters' => round((float) $wipMeters, 2),
                'wip_value' => round((float) $wipValue, 2),
            ],
            'payroll_by_division' => $payrollByDivision,
            'can_view_payroll' => $canViewPayroll,
            'can_view_payroll_analytics' => $canViewPayrollAnalytics,
            'can_view_financials' => $canViewFinancials,
            'can_view_production' => $canViewProduction,
            'can_view_audit' => $canViewAudit,
            'warehouses' => $warehouseSummary,
            'low_stock' => $lowStock,
            'payroll_trend' => $payrollTrend,
            'spk_active' => $spkActive,
            'active_spks' => $activeSpks,
            'spk_variances' => $spkVariances,
            'piece_rate_total' => $pieceRateTotal,
            'piece_rate_pcs' => $pieceRatePcs,
            'recent_activity' => $recentActivity,
            'latest_payroll' => $latestPayroll ? [
                'number' => $latestPayroll->payroll_number,
                'period' => $latestPayroll->period_start.' s/d '.$latestPayroll->period_end,
                'status' => $latestPayroll->status,
                'employees' => $latestPayroll->items_count,
                'net' => (float) $latestPayroll->total_net_amount,
            ] : null,
        ]);
    }
}
