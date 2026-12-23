<?php

namespace App\Http\Controllers;

use App\Models\AttendanceLog;
use App\Models\AuditTrailLog;
use App\Models\CashAdvance;
use App\Models\DeliveryOrder;
use App\Models\Employee;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\Payroll;
use App\Models\PurchaseOrder;
use App\Models\StockOpname;
use App\Models\Warehouse;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $user = request()->user();
        $canViewFinancials = (bool) $user?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'DIREKSI']);
        $canViewInventory = (bool) $user?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG', 'DIREKSI']);
        $canViewPurchasing = $canViewInventory;
        $canViewDelivery = $canViewInventory;
        $canViewOpname = $canViewInventory;
        $canViewPayroll = (bool) $user?->hasAnyRole(['ADMIN', 'DIREKSI']);
        $canViewPayrollAnalytics = (bool) $user?->hasRole('DIREKSI');
        $canViewAudit = (bool) $user?->hasAnyRole(['ADMIN', 'DIREKSI']);
        $canViewAttendance = (bool) $user?->hasAnyRole(['ADMIN', 'ADMIN_ABSENSI', 'MANDOR']);
        $canViewCashAdvances = (bool) $user?->hasRole('ADMIN');

        $stocks = $canViewInventory
            ? InventoryStock::with(['item', 'warehouse'])->get()
            : collect();
        $stockValue = fn (InventoryStock $stock): float => (float) $stock->qty
            * (float) ($stock->avg_cost ?: $stock->item?->avg_cost ?? 0);

        $warehouseSummary = $canViewInventory
            ? Warehouse::with('stocks.item')
                ->orderBy('id')
                ->get()
                ->map(function (Warehouse $warehouse) use ($canViewFinancials, $stockValue) {
                    $positiveStocks = $warehouse->stocks->filter(
                        fn (InventoryStock $stock) => (float) $stock->qty > 0
                    );
                    $value = $warehouse->stocks->sum(
                        fn (InventoryStock $stock) => $stockValue($stock)
                    );
                    $lowStock = $positiveStocks->filter(function (InventoryStock $stock) {
                        $reorder = (float) ($stock->reorder_point ?? $stock->item?->reorder_point ?? 0);

                        return $reorder > 0 && (float) $stock->qty <= $reorder;
                    })->count();

                    return [
                        'id' => $warehouse->id,
                        'name' => $warehouse->name,
                        'type' => $warehouse->warehouse_type,
                        'items' => $positiveStocks->count(),
                        'low_stock' => $lowStock,
                        'value' => $canViewFinancials ? round($value, 2) : 0,
                    ];
                })
            : collect();

        $lowStockItems = $stocks
            ->filter(function (InventoryStock $stock) {
                $qty = (float) $stock->qty;
                $reorder = (float) ($stock->reorder_point ?? $stock->item?->reorder_point ?? 0);

                return $qty > 0 && $reorder > 0 && $qty <= $reorder;
            })
            ->sortBy(function (InventoryStock $stock) {
                $reorder = (float) ($stock->reorder_point ?? $stock->item?->reorder_point ?? 0);

                return $reorder > 0 ? (float) $stock->qty / $reorder : 1;
            })
            ->values();

        $lowStockCount = $lowStockItems->count();
        $lowStock = $lowStockItems
            ->take(10)
            ->map(function (InventoryStock $stock) {
                $reorder = (float) ($stock->reorder_point ?? $stock->item?->reorder_point ?? 0);

                return [
                    'sku' => $stock->item?->sku ?? '—',
                    'name' => $stock->item?->name ?? 'Barang',
                    'warehouse' => $stock->warehouse?->name ?? '—',
                    'warehouse_type' => $stock->warehouse?->warehouse_type,
                    'qty' => (float) $stock->qty,
                    'unit' => $stock->item?->base_unit ?? '',
                    'reorder_point' => $reorder,
                ];
            })
            ->values();

        $activeSkus = $stocks
            ->filter(fn (InventoryStock $stock) => (float) $stock->qty > 0)
            ->count();

        $activePo = 0;
        $pendingPoApproval = 0;
        $overduePo = 0;
        $recentDocuments = collect();

        if ($canViewPurchasing) {
            $activePoStatuses = ['APPROVED', 'ORDERED', 'PARTIALLY_RECEIVED'];
            $activePo = PurchaseOrder::whereIn('status', $activePoStatuses)->count();
            $pendingPoApproval = PurchaseOrder::where('status', 'PENDING_APPROVAL')->count();
            $overduePo = PurchaseOrder::whereIn('status', $activePoStatuses)
                ->whereNotNull('expected_delivery_date')
                ->whereDate('expected_delivery_date', '<', now()->toDateString())
                ->count();

            $recentDocuments = $recentDocuments->merge(
                PurchaseOrder::with('vendor')
                    ->latest('order_date')
                    ->latest('id')
                    ->take(5)
                    ->get()
                    ->map(fn (PurchaseOrder $purchaseOrder) => [
                        'id' => $purchaseOrder->id,
                        'type' => 'PO',
                        'number' => $purchaseOrder->po_number,
                        'party' => $purchaseOrder->vendor?->name ?? 'Tanpa vendor',
                        'date' => (string) $purchaseOrder->order_date,
                        'status' => $purchaseOrder->status,
                        'amount' => (float) $purchaseOrder->total_amount,
                        'quantity' => null,
                        'module' => 'purchasing',
                        'created_at' => $purchaseOrder->created_at?->toIso8601String(),
                    ])
            );
        }

        $activeDeliveries = 0;
        $deliveredThisMonth = 0;

        if ($canViewDelivery) {
            $activeDeliveries = DeliveryOrder::whereIn('status', ['PREPARED', 'IN_TRANSIT'])->count();
            $deliveredThisMonth = DeliveryOrder::where('status', 'DELIVERED')
                ->whereBetween('delivery_date', [
                    now()->startOfMonth()->toDateString(),
                    now()->endOfMonth()->toDateString(),
                ])
                ->count();

            $recentDocuments = $recentDocuments->merge(
                DeliveryOrder::with('customer')
                    ->withSum('items as total_qty', 'shipped_qty')
                    ->latest('delivery_date')
                    ->latest('id')
                    ->take(5)
                    ->get()
                    ->map(fn (DeliveryOrder $deliveryOrder) => [
                        'id' => $deliveryOrder->id,
                        'type' => 'SJ',
                        'number' => $deliveryOrder->do_number,
                        'party' => $deliveryOrder->customer?->name ?? 'Tanpa pelanggan',
                        'date' => (string) $deliveryOrder->delivery_date,
                        'status' => $deliveryOrder->status,
                        'amount' => null,
                        'quantity' => (float) ($deliveryOrder->total_qty ?? 0),
                        'module' => 'delivery',
                        'created_at' => $deliveryOrder->created_at?->toIso8601String(),
                    ])
            );
        }

        $pendingOpname = 0;

        if ($canViewOpname) {
            $pendingOpname = StockOpname::where('status', 'WAITING_APPROVAL')->count();

            $recentDocuments = $recentDocuments->merge(
                StockOpname::with('warehouse')
                    ->latest('opname_date')
                    ->latest('id')
                    ->take(5)
                    ->get()
                    ->map(fn (StockOpname $opname) => [
                        'id' => $opname->id,
                        'type' => 'OPN',
                        'number' => $opname->opname_number,
                        'party' => $opname->warehouse?->name ?? 'Tanpa gudang',
                        'date' => (string) $opname->opname_date,
                        'status' => $opname->status,
                        'amount' => (float) $opname->total_discrepancy_valuation,
                        'quantity' => null,
                        'module' => 'opname',
                        'created_at' => $opname->created_at?->toIso8601String(),
                    ])
            );
        }

        $recentDocuments = $recentDocuments
            ->sortByDesc(fn (array $document) => sprintf(
                '%s-%s',
                $document['date'],
                $document['created_at'] ?? ''
            ))
            ->take(7)
            ->values();

        $pendingPayroll = $canViewPayroll
            ? Payroll::where('status', 'SUBMITTED_FOR_APPROVAL')->count()
            : 0;
        $latestPayroll = $canViewPayroll
            ? Payroll::with(['items.employee.jobRole.division'])->latest('period_end')->first()
            : null;

        $payrollByDivision = $canViewPayrollAnalytics && $latestPayroll
            ? $latestPayroll->items
                ->groupBy(fn ($item) => $item->employee?->jobRole?->division?->name ?? 'Tanpa Divisi')
                ->map(fn ($items, $division) => [
                    'division' => $division,
                    'employees' => $items->count(),
                    'net' => (float) $items->sum('net_salary'),
                ])
                ->values()
            : [];

        $payrollTrend = $canViewPayrollAnalytics
            ? Payroll::orderByDesc('period_end')->take(6)->get()->map(fn (Payroll $payroll) => [
                'period' => $payroll->period_start.' s/d '.$payroll->period_end,
                'period_start' => (string) $payroll->period_start,
                'period_end' => (string) $payroll->period_end,
                'gross' => (float) $payroll->total_gross_amount,
                'deduction' => (float) $payroll->total_deduction_amount,
                'net' => (float) $payroll->total_net_amount,
            ])->values()
            : [];

        $pieceRateTotal = $latestPayroll
            ? (float) $latestPayroll->items->sum('piece_rate_amount')
            : 0.0;
        $pieceRatePcs = $latestPayroll
            ? (int) $latestPayroll->items->sum('piece_rate_pcs')
            : 0;

        $activeCashAdvances = 0;
        $cashOutstanding = 0.0;

        if ($canViewCashAdvances) {
            $activeCashAdvances = CashAdvance::where('status', 'ACTIVE')->count();
            $cashOutstanding = (float) CashAdvance::where('status', 'ACTIVE')->sum('outstanding_balance');
        }

        $attendanceTrend = collect();
        $attendanceLatest = null;

        if ($canViewAttendance) {
            $attendanceDates = AttendanceLog::query()
                ->select('log_date')
                ->distinct()
                ->orderByDesc('log_date')
                ->take(7)
                ->pluck('log_date');

            if ($attendanceDates->isNotEmpty()) {
                $logs = AttendanceLog::whereIn('log_date', $attendanceDates)
                    ->get(['log_date', 'presence_status', 'punctuality_status']);

                $attendanceTrend = $attendanceDates
                    ->sort()
                    ->values()
                    ->map(function ($date) use ($logs) {
                        $dayLogs = $logs->where('log_date', $date);
                        $present = $dayLogs->whereIn('presence_status', ['HADIR', 'DINAS_LUAR'])->count();
                        $leave = $dayLogs->whereIn('presence_status', [
                            'IZIN',
                            'SAKIT',
                            'SAKIT_SURAT',
                            'SAKIT_TANPA_SURAT',
                        ])->count();

                        return [
                            'date' => (string) $date,
                            'total' => $dayLogs->count(),
                            'present' => $present,
                            'leave' => $leave,
                            'absent' => $dayLogs->where('presence_status', 'ALPA')->count(),
                            'late' => $dayLogs->whereIn('punctuality_status', ['TERLAMBAT_1', 'TERLAMBAT_2'])->count(),
                        ];
                    })
                    ->values();

                $attendanceLatest = $attendanceTrend->last();
            }
        }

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

        $recentMovements = $canViewInventory && ! $canViewAudit
            ? InventoryLedger::with(['item', 'warehouse'])
                ->latest('created_at')
                ->latest('id')
                ->take(6)
                ->get()
                ->map(fn (InventoryLedger $ledger) => [
                    'id' => $ledger->id,
                    'item' => $ledger->item?->name ?? 'Barang',
                    'sku' => $ledger->item?->sku ?? '—',
                    'warehouse' => $ledger->warehouse?->name ?? '—',
                    'type' => $ledger->transaction_type,
                    'qty_in' => (float) $ledger->qty_in,
                    'qty_out' => (float) $ledger->qty_out,
                    'unit' => $ledger->item?->base_unit ?? '',
                    'reference' => $ledger->reference_number,
                    'created_at' => $ledger->created_at?->toIso8601String(),
                ])
                ->values()
            : collect();

        return Inertia::render('Dashboard', [
            'stats' => [
                'employees' => Employee::where('is_active', true)->count(),
                'active_skus' => $activeSkus,
                'stock_value' => $canViewFinancials
                    ? round((float) $stocks->sum(fn (InventoryStock $stock) => $stockValue($stock)), 2)
                    : 0,
                'low_stock' => $lowStockCount,
                'pending_payroll' => $pendingPayroll,
                'active_po' => $activePo,
                'pending_po_approval' => $pendingPoApproval,
                'overdue_po' => $overduePo,
                'active_deliveries' => $activeDeliveries,
                'delivered_this_month' => $deliveredThisMonth,
                'pending_opname' => $pendingOpname,
                'active_cash_advances' => $activeCashAdvances,
                'cash_outstanding' => round($cashOutstanding, 2),
            ],
            'can_view_payroll' => $canViewPayroll,
            'can_view_payroll_analytics' => $canViewPayrollAnalytics,
            'can_view_financials' => $canViewFinancials,
            'can_view_inventory' => $canViewInventory,
            'can_view_purchasing' => $canViewPurchasing,
            'can_view_delivery' => $canViewDelivery,
            'can_view_opname' => $canViewOpname,
            'can_view_attendance' => $canViewAttendance,
            'can_view_cash_advances' => $canViewCashAdvances,
            'can_view_audit' => $canViewAudit,
            'warehouses' => $warehouseSummary,
            'low_stock' => $lowStock,
            'payroll_by_division' => $payrollByDivision,
            'payroll_trend' => $payrollTrend,
            'piece_rate_total' => $pieceRateTotal,
            'piece_rate_pcs' => $pieceRatePcs,
            'recent_activity' => $recentActivity,
            'recent_documents' => $recentDocuments,
            'recent_movements' => $recentMovements,
            'attendance_trend' => $attendanceTrend,
            'attendance_latest' => $attendanceLatest,
            'latest_payroll' => $latestPayroll ? [
                'number' => $latestPayroll->payroll_number,
                'period' => $latestPayroll->period_start.' s/d '.$latestPayroll->period_end,
                'period_start' => (string) $latestPayroll->period_start,
                'period_end' => (string) $latestPayroll->period_end,
                'status' => $latestPayroll->status,
                'employees' => $latestPayroll->items->count() ?: (int) $latestPayroll->total_employees,
                'net' => (float) $latestPayroll->total_net_amount,
            ] : null,
        ]);
    }
}
