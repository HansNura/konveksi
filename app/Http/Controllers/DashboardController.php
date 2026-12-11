<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\InventoryStock;
use App\Models\Payroll;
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
        $latestPayroll = $canViewPayroll
            ? Payroll::withCount('items')->latest('period_end')->first()
            : null;
        $pendingPayroll = $canViewPayroll
            ? Payroll::where('status', 'SUBMITTED_FOR_APPROVAL')->count()
            : 0;
        $spkVariance = SpkProduction::where('reconciliation_variance', '!=', 0)->count();

        return Inertia::render('Dashboard', [
            'stats' => [
                'employees' => Employee::where('is_active', true)->count(),
                'stock_value' => $canViewFinancials
                    ? round($stocks->sum(fn ($stock) => (float) $stock->qty * (float) $stock->avg_cost), 2)
                    : 0,
                'pending_payroll' => $pendingPayroll,
                'spk_variance' => $spkVariance,
            ],
            'can_view_payroll' => $canViewPayroll,
            'can_view_financials' => $canViewFinancials,
            'warehouses' => $warehouseSummary,
            'low_stock' => $lowStock,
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
