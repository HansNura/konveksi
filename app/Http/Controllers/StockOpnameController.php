<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StockOpnameController extends Controller
{
    public function index(): Response
    {
        $blindCount = request()->user()?->hasRole('GUDANG')
            && ! request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'DIREKSI']);

        return Inertia::render('Opname/Index', [
            'warehouses' => Warehouse::orderBy('code')->get(),
            'items' => InventoryItem::with('stocks')->orderBy('sku')->get()->map(fn ($item) => [
                'id' => $item->id,
                'name' => $item->name,
                'sku' => $item->sku,
                'base_unit' => $item->base_unit,
                'color' => $item->color,
                'size' => $item->size,
                'warehouse_ids' => $item->stocks->pluck('warehouse_id')->all(),
                'stocks' => $blindCount ? [] : $item->stocks->map(fn ($stock) => [
                    'warehouse_id' => $stock->warehouse_id,
                    'qty' => (float) $stock->qty,
                ]),
                'reorder_point' => (float) $item->reorder_point,
            ]),
            'opnames' => StockOpname::with(['warehouse', 'items.item', 'conductedBy', 'approvedBy'])
                ->orderByDesc('opname_date')
                ->orderByDesc('id')
                ->get()
                ->map(fn (StockOpname $opname) => [
                    'id' => $opname->id,
                    'number' => $opname->opname_number,
                    'warehouse' => $opname->warehouse?->name,
                    'date' => $opname->opname_date,
                    'status' => $opname->status,
                    'valuation' => (float) $opname->total_discrepancy_valuation,
                    'conducted_by' => $opname->conductedBy?->name,
                    'approved_by' => $opname->approvedBy?->name,
                    'approved_at' => $opname->approved_at?->format('Y-m-d H:i'),
                    'rejection_notes' => $opname->rejection_notes,
                    'created_at' => $opname->created_at?->format('Y-m-d H:i'),
                    'items_count' => $opname->items->count(),
                    'total_difference' => (float) $opname->items->sum(
                        fn (StockOpnameItem $item) => abs((float) $item->discrepancy_qty)
                    ),
                    'items' => $opname->items->map(fn (StockOpnameItem $item) => [
                        'id' => $item->id,
                        'item_id' => $item->item_id,
                        'name' => $item->item?->name,
                        'sku' => $item->item?->sku,
                        'base_unit' => $item->item?->base_unit,
                        'color' => $item->item?->color,
                        'size' => $item->item?->size,
                        'system' => (float) $item->system_stock_qty,
                        'physical' => (float) $item->physical_stock_qty,
                        'difference' => (float) $item->discrepancy_qty,
                        'reason' => $item->reason,
                        'unit_cost' => (float) $item->unit_cost,
                        'valuation' => (float) $item->discrepancy_valuation,
                    ]),
                ]),
            'canApprove' => request()->user()?->hasRole('DIREKSI') ?? false,
            'canCreate' => request()->user()?->hasAnyRole(['ADMIN_GUDANG', 'GUDANG']) ?? false,
            'showSystemStock' => ! $blindCount,
        ]);
    }

    public function store(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'opname_date' => ['required', 'date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:inventory_items,id'],
            'items.*.physical_stock_qty' => ['required', 'numeric', 'min:0'],
            'items.*.reason' => ['nullable', 'in:SUSUT,CACAT,RUSAK,HILANG,KOREKSI'],
        ]);

        DB::transaction(function () use ($data, $request, $numbers) {
            $opname = StockOpname::create([
                'opname_number' => $numbers->next('OPN', Carbon::parse($data['opname_date'])),
                'warehouse_id' => $data['warehouse_id'],
                'opname_date' => $data['opname_date'],
                'status' => 'WAITING_APPROVAL',
                'is_blind_count' => true,
                'conducted_by' => $request->user()->id,
                'idempotency_key' => (string) str()->uuid(),
            ]);

            $valuation = 0;
            foreach ($data['items'] as $row) {
                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $data['warehouse_id'], 'item_id' => $row['item_id']],
                    ['qty' => 0, 'avg_cost' => 0]
                );
                $system = (float) $stock->qty;
                $physical = (float) $row['physical_stock_qty'];
                $difference = $physical - $system;
                $value = $difference * (float) $stock->avg_cost;

                if (abs($difference) > 0.001 && empty($row['reason'])) {
                    throw ValidationException::withMessages([
                        'items' => 'Baris dengan selisih wajib mencantumkan alasan.',
                    ]);
                }

                $opname->items()->create([
                    'item_id' => $row['item_id'],
                    'system_stock_qty' => $system,
                    'snapshot_at' => now(),
                    'physical_stock_qty' => $physical,
                    'discrepancy_qty' => $difference,
                    'reason' => $row['reason'] ?? null,
                    'unit_cost' => (float) $stock->avg_cost,
                    'discrepancy_valuation' => $value,
                ]);
                $valuation += abs($value);
            }

            $opname->update(['total_discrepancy_valuation' => $valuation]);
        });

        app(NotificationService::class)->sendToRoles(
            ['DIREKSI'],
            'Opname menunggu approval',
            'Sesi opname baru telah diajukan.',
            route('opname.index')
        );

        return back()->with('success', 'Sesi opname diajukan ke Direksi.');
    }

    public function approve(StockOpname $opname): RedirectResponse
    {
        if (! request()->user()?->hasRole('DIREKSI')) {
            abort(403);
        }

        if ($opname->status !== 'WAITING_APPROVAL') {
            return back()->withErrors(['status' => 'Sesi opname tidak menunggu approval.']);
        }

        DB::transaction(function () use ($opname) {
            $opname->load('items');
            foreach ($opname->items as $item) {
                $stock = InventoryStock::where('warehouse_id', $opname->warehouse_id)
                    ->where('item_id', $item->item_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $newQty = (float) $stock->qty + (float) $item->discrepancy_qty;

                if ($newQty < -0.0001) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$item->item?->sku} akan menjadi negatif. Lakukan opname ulang atau koreksi mutasi terlebih dahulu.",
                    ]);
                }

                $stock->update(['qty' => $newQty]);

                $ledger = InventoryLedger::create([
                    'item_id' => $item->item_id,
                    'warehouse_id' => $opname->warehouse_id,
                    'transaction_type' => 'OPNAME_ADJUSTMENT',
                    'reference_type' => 'stock_opnames',
                    'reference_id' => $opname->id,
                    'reference_number' => $opname->opname_number,
                    'qty_in' => max(0, $item->discrepancy_qty),
                    'qty_out' => max(0, -$item->discrepancy_qty),
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => (float) $item->unit_cost,
                    'created_by' => request()->user()->id,
                ]);

                $item->update(['posted_ledger_id' => $ledger->id]);
            }

            $opname->update([
                'status' => 'APPROVED',
                'approved_by' => request()->user()->id,
                'approved_at' => now(),
            ]);
        });

        app(NotificationService::class)->sendToRoles(
            ['ADMIN_GUDANG', 'GUDANG'],
            'Opname disetujui',
            'Stok telah disesuaikan sesuai opname.',
            route('opname.index')
        );

        return back()->with('success', 'Opname disetujui dan stok disesuaikan.');
    }

    public function reject(Request $request, StockOpname $opname): RedirectResponse
    {
        if (! $request->user()?->hasRole('DIREKSI')) {
            abort(403);
        }

        $data = $request->validate(['rejection_notes' => ['required', 'string']]);

        if ($opname->status !== 'WAITING_APPROVAL') {
            return back()->withErrors(['status' => 'Sesi opname tidak menunggu approval.']);
        }

        $opname->update(['status' => 'REJECTED', 'rejection_notes' => $data['rejection_notes']]);

        app(NotificationService::class)->sendToRoles(
            ['ADMIN_GUDANG', 'GUDANG'],
            'Opname ditolak',
            $data['rejection_notes'],
            route('opname.index')
        );

        return back()->with('success', 'Opname ditolak dan dikembalikan ke gudang.');
    }
}
