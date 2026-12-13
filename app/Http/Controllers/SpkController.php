<?php

namespace App\Http\Controllers;

use App\Models\AuditTrailLog;
use App\Models\Customer;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\ItemLot;
use App\Models\SpkProduction;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SpkController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Production/Index', [
            'spks' => SpkProduction::with(['tailor', 'customer', 'items.item', 'materials.item', 'outputs', 'returns'])
                ->latest()
                ->get()
                ->map(fn (SpkProduction $spk) => [
                    'id' => $spk->id,
                    'number' => $spk->spk_number,
                    'model' => $spk->model_name,
                    'tailor' => $spk->tailor?->full_name,
                    'customer' => $spk->customer?->name,
                    'issued_date' => $spk->issued_date,
                    'deadline_date' => $spk->deadline_date,
                    'status' => $spk->status,
                    'variance' => (float) $spk->reconciliation_variance,
                    'standard_consumption_meter' => (float) $spk->standard_consumption_meter,
                    'notes' => $spk->notes,
                    'items' => $spk->items->map(fn ($item) => [
                        'id' => $item->id,
                        'item_id' => $item->item_id,
                        'name' => $item->item?->name,
                        'sku' => $item->item?->sku,
                        'size' => $item->size,
                        'target' => $item->target_pcs,
                        'good' => $item->produced_good_pcs,
                        'reject' => $item->reject_pcs,
                    ]),
                    'materials_total' => (float) $spk->materials->sum('qty_issued_base'),
                    'returns_total' => (float) $spk->returns->sum('qty_returned_base'),
                    'good_total' => (int) $spk->outputs->sum('qty_good'),
                    'reject_total' => (int) $spk->outputs->sum('qty_reject'),
                ]),
            'employees' => Employee::where('is_active', true)->orderBy('full_name')->get(),
            'customers' => Customer::where('is_active', true)->orderBy('name')->get(),
            'items' => InventoryItem::whereHas('category', fn ($q) => $q->where('code', 'JDI'))->orderBy('sku')->get(),
            'warehouses' => Warehouse::orderBy('code')->get(),
            'canCreate' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    public function store(Request $request, DocumentNumberService $numbers): RedirectResponse
    {
        $data = $request->validate([
            'model_name' => ['required', 'string', 'max:150'],
            'tailor_employee_id' => ['nullable', 'exists:employees,id'],
            'customer_id' => ['nullable', 'exists:customers,id'],
            'issued_date' => ['required', 'date'],
            'deadline_date' => ['nullable', 'date', 'after_or_equal:issued_date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:inventory_items,id'],
            'items.*.size' => ['required', 'string', 'max:10'],
            'items.*.target_pcs' => ['required', 'integer', 'min:1'],
            'standard_consumption_meter' => ['nullable', 'numeric', 'min:0.1'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $finishedGoods = InventoryItem::whereIn('id', collect($data['items'])->pluck('item_id'))
            ->whereHas('category', fn ($q) => $q->where('code', 'JDI'))
            ->count();

        if ($finishedGoods !== count($data['items'])) {
            return back()->withErrors(['items' => 'SPK hanya boleh memakai barang jadi (kategori JDI).']);
        }

        DB::transaction(function () use ($data, $request, $numbers) {
            $spk = SpkProduction::create([
                'spk_number' => $numbers->next('SPK', Carbon::parse($data['issued_date'])),
                'model_name' => $data['model_name'],
                'target_pcs_total' => collect($data['items'])->sum('target_pcs'),
                'standard_consumption_meter' => $data['standard_consumption_meter'] ?? 2.5,
                'tailor_employee_id' => $data['tailor_employee_id'] ?? null,
                'customer_id' => $data['customer_id'] ?? null,
                'issued_date' => $data['issued_date'],
                'deadline_date' => $data['deadline_date'] ?? null,
                'notes' => $data['notes'] ?? null,
                'status' => 'DRAFT',
                'created_by' => $request->user()->id,
            ]);

            foreach ($data['items'] as $row) {
                $spk->items()->create($row);
            }
        });

        return back()->with('success', 'SPK berhasil diterbitkan.');
    }

    public function update(Request $request, SpkProduction $spk): RedirectResponse
    {
        if ($spk->status !== 'DRAFT') {
            return back()->withErrors(['status' => 'Hanya SPK berstatus DRAFT yang dapat diubah.']);
        }

        $data = $request->validate([
            'model_name' => ['required', 'string', 'max:150'],
            'tailor_employee_id' => ['nullable', 'exists:employees,id'],
            'customer_id' => ['nullable', 'exists:customers,id'],
            'issued_date' => ['required', 'date'],
            'deadline_date' => ['nullable', 'date', 'after_or_equal:issued_date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_id' => ['required', 'exists:inventory_items,id'],
            'items.*.size' => ['required', 'string', 'max:10'],
            'items.*.target_pcs' => ['required', 'integer', 'min:1'],
            'standard_consumption_meter' => ['nullable', 'numeric', 'min:0.1'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $finishedGoods = InventoryItem::whereIn('id', collect($data['items'])->pluck('item_id'))
            ->whereHas('category', fn ($q) => $q->where('code', 'JDI'))
            ->count();

        if ($finishedGoods !== count($data['items'])) {
            return back()->withErrors(['items' => 'SPK hanya boleh memakai barang jadi (kategori JDI).']);
        }

        DB::transaction(function () use ($spk, $data) {
            $spk->update([
                'model_name' => $data['model_name'],
                'target_pcs_total' => collect($data['items'])->sum('target_pcs'),
                'standard_consumption_meter' => $data['standard_consumption_meter'] ?? $spk->standard_consumption_meter ?? 2.5,
                'tailor_employee_id' => $data['tailor_employee_id'] ?? null,
                'customer_id' => $data['customer_id'] ?? null,
                'issued_date' => $data['issued_date'],
                'deadline_date' => $data['deadline_date'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            $spk->items()->delete();

            foreach ($data['items'] as $row) {
                $spk->items()->create($row);
            }
        });

        return back()->with('success', 'SPK berhasil diperbarui.');
    }

    public function release(SpkProduction $spk): RedirectResponse
    {
        if ($spk->status !== 'DRAFT') {
            return back()->withErrors(['status' => 'Hanya SPK DRAFT yang dapat dirilis.']);
        }

        $spk->update(['status' => 'RELEASED']);

        return back()->with('success', 'SPK dirilis ke produksi.');
    }

    public function cancel(SpkProduction $spk): RedirectResponse
    {
        if (! in_array($spk->status, ['DRAFT', 'RELEASED'], true)) {
            return back()->withErrors(['status' => 'SPK sudah berjalan dan tidak dapat dibatalkan.']);
        }

        if ($spk->materials()->exists() || $spk->outputs()->exists()) {
            return back()->withErrors(['status' => 'SPK sudah memiliki material/output.']);
        }

        $spk->update(['status' => 'CANCELLED']);

        return back()->with('success', 'SPK dibatalkan.');
    }

    public function show(SpkProduction $spk): Response
    {
        $spk->load(['tailor', 'customer', 'items.item', 'materials.item', 'materials.warehouse', 'outputs', 'returns.item', 'returns.warehouse']);

        return Inertia::render('Production/Show', [
            'spk' => [
                'id' => $spk->id,
                'number' => $spk->spk_number,
                'model' => $spk->model_name,
                'tailor' => $spk->tailor?->full_name,
                'customer' => $spk->customer?->name,
                'issued_date' => $spk->issued_date,
                'deadline_date' => $spk->deadline_date,
                'status' => $spk->status,
                'variance' => (float) $spk->reconciliation_variance,
                'pdf_url' => URL::temporarySignedRoute('spk.pdf', now()->addMinutes(60), ['spk' => $spk->id]),
                'items' => $spk->items->map(fn ($item) => [
                    'id' => $item->id,
                    'name' => $item->item?->name,
                    'size' => $item->size,
                    'target' => $item->target_pcs,
                    'good' => $item->produced_good_pcs,
                    'reject' => $item->reject_pcs,
                ]),
                'materials' => $spk->materials->map(fn ($material) => [
                    'name' => $material->item?->name,
                    'warehouse' => $material->warehouse?->name,
                    'qty' => (float) $material->qty_issued_base,
                    'issued_at' => $material->issued_at,
                ]),
                'returns' => $spk->returns->map(fn ($return) => [
                    'name' => $return->item?->name,
                    'warehouse' => $return->warehouse?->name,
                    'qty' => (float) $return->qty_returned_base,
                    'condition' => $return->condition,
                ]),
            ],
            'items' => InventoryItem::whereHas('category', fn ($q) => $q->where('code', 'KAI'))->orderBy('sku')->get(),
            'warehouses' => Warehouse::orderBy('code')->get(),
            'lots' => ItemLot::with('item')
                ->where('remaining_qty', '>', 0)
                ->orderBy('item_id')
                ->get()
                ->map(fn (ItemLot $lot) => [
                    'id' => $lot->id,
                    'item_id' => $lot->item_id,
                    'label' => ($lot->item?->sku ?? '-').' · '.($lot->lot_number ?? $lot->roll_serial ?? 'LOT-'.$lot->id).' · sisa '.$lot->remaining_qty,
                ]),
            'canIssue' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
            'canOutput' => request()->user()?->hasAnyRole(['GUDANG', 'MANDOR']) ?? false,
            'canReturn' => request()->user()?->hasAnyRole(['ADMIN_GUDANG', 'GUDANG', 'MANDOR']) ?? false,
            'canClose' => request()->user()?->hasRole('ADMIN') ?? false,
            'canRelease' => request()->user()?->hasRole('ADMIN') ?? false,
            'canCancel' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
        ]);
    }

    public function issueMaterial(Request $request, SpkProduction $spk): RedirectResponse
    {
        $data = $request->validate([
            'item_id' => ['required', 'exists:inventory_items,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'lot_id' => ['nullable', 'exists:item_lots,id'],
            'override_stock' => ['boolean'],
            'override_reason' => ['nullable', 'required_if:override_stock,true', 'string', 'max:255'],
        ]);

        $override = $request->boolean('override_stock');
        if ($override && ! $request->user()->hasRole('ADMIN')) {
            return back()->withErrors(['override_stock' => 'Override stok hanya untuk Admin.']);
        }

        if (! in_array($spk->status, ['RELEASED', 'IN_PROGRESS'], true)) {
            return back()->withErrors(['status' => 'SPK harus dirilis sebelum material dikeluarkan.']);
        }

        $warehouse = Warehouse::find($data['warehouse_id']);
        $item = InventoryItem::with('category')->find($data['item_id']);
        if ($warehouse?->warehouse_type !== 'KAIN' || $item?->category?->code !== 'KAI') {
            return back()->withErrors(['item_id' => 'Pengeluaran kain wajib dari Gudang Kain dengan item kategori kain.']);
        }

        DB::transaction(function () use ($spk, $data, $request, $override) {
            $stock = InventoryStock::where('warehouse_id', $data['warehouse_id'])
                ->where('item_id', $data['item_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if ((float) $stock->qty < (float) $data['qty'] && ! $override) {
                throw ValidationException::withMessages([
                    'qty' => 'Stok kain tidak mencukupi. Admin dapat memakai override darurat dengan alasan.',
                ]);
            }

            $lot = null;
            if (! empty($data['lot_id'])) {
                $lot = ItemLot::whereKey($data['lot_id'])
                    ->where('item_id', $data['item_id'])
                    ->where('warehouse_id', $data['warehouse_id'])
                    ->lockForUpdate()
                    ->first();

                if (! $lot || (float) $lot->remaining_qty < (float) $data['qty']) {
                    throw ValidationException::withMessages([
                        'lot_id' => 'Sisa lot tidak mencukupi.',
                    ]);
                }

                $lot->decrement('remaining_qty', $data['qty']);
            }

            $stock->decrement('qty', $data['qty']);
            $spk->materials()->create([
                'item_id' => $data['item_id'],
                'warehouse_id' => $data['warehouse_id'],
                'lot_id' => $lot?->id,
                'qty_issued_base' => $data['qty'],
                'issued_by' => $request->user()->id,
            ]);

            InventoryLedger::create([
                'item_id' => $data['item_id'],
                'warehouse_id' => $data['warehouse_id'],
                'lot_id' => $lot?->id,
                'transaction_type' => 'PRODUCTION_OUT',
                'reference_type' => 'spk_productions',
                'reference_id' => $spk->id,
                'reference_number' => $spk->spk_number,
                'qty_in' => 0,
                'qty_out' => $data['qty'],
                'balance_after' => (float) $stock->fresh()->qty,
                'unit_cost' => (float) $stock->avg_cost,
                'notes' => $override
                    ? 'Override stok: '.$data['override_reason']
                    : null,
                'created_by' => $request->user()->id,
            ]);

            if ($override) {
                AuditTrailLog::create([
                    'user_id' => $request->user()->id,
                    'action' => 'STOCK_OVERRIDE',
                    'module' => 'SPK',
                    'record_id' => (string) $spk->id,
                    'old_values' => ['stock_qty' => (float) $stock->qty + (float) $data['qty']],
                    'new_values' => [
                        'stock_qty' => (float) $stock->fresh()->qty,
                        'qty' => (float) $data['qty'],
                        'reason' => $data['override_reason'],
                    ],
                    'ip_address' => $request->ip(),
                    'user_agent' => substr((string) $request->userAgent(), 0, 500),
                ]);
            }

            if ($spk->status === 'RELEASED') {
                $spk->update(['status' => 'IN_PROGRESS']);
            }
        });

        if ($override) {
            app(NotificationService::class)->sendToRoles(
                ['DIREKSI'],
                'Override stok darurat',
                $spk->spk_number.' mengeluarkan kain melebihi stok: '.$data['override_reason'],
                route('spk.show', $spk)
            );
        }

        return back()->with('success', 'Pengeluaran kain dicatat.');
    }

    public function recordOutput(Request $request, SpkProduction $spk): RedirectResponse
    {
        $data = $request->validate([
            'spk_item_id' => ['required', 'exists:spk_items,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'operation' => ['required', 'in:POTONG,JAHIT,FINISHING,QC'],
            'qty_good' => ['required', 'integer', 'min:0'],
            'qty_reject' => ['required', 'integer', 'min:0'],
        ]);

        if ($data['qty_good'] + $data['qty_reject'] === 0) {
            return back()->withErrors(['qty_good' => 'Isi qty good atau reject.']);
        }

        if (! in_array($spk->status, ['RELEASED', 'IN_PROGRESS'], true)) {
            return back()->withErrors(['status' => 'SPK harus dirilis sebelum output dicatat.']);
        }

        $warehouse = Warehouse::find($data['warehouse_id']);
        if ($data['operation'] === 'JAHIT' && $warehouse?->warehouse_type !== 'BARANG_JADI') {
            return back()->withErrors(['warehouse_id' => 'Hasil jahit wajib masuk ke Gudang Barang Jadi.']);
        }

        DB::transaction(function () use ($spk, $data, $request) {
            $spkItem = $spk->items()->findOrFail($data['spk_item_id']);
            $goodQty = (int) $data['qty_good'];
            $isJahit = $data['operation'] === 'JAHIT';

            if ($isJahit && $goodQty > 0) {
                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $data['warehouse_id'], 'item_id' => $spkItem->item_id],
                    ['qty' => 0, 'avg_cost' => 0]
                );
                $stock->increment('qty', $goodQty);
            }

            $spk->outputs()->create([
                'spk_item_id' => $spkItem->id,
                'item_id' => $spkItem->item_id,
                'warehouse_id' => $data['warehouse_id'],
                'size' => $spkItem->size,
                'operation' => $data['operation'],
                'qty_good' => $data['qty_good'],
                'qty_reject' => $data['qty_reject'],
                'recorded_by' => $request->user()->id,
            ]);

            if ($isJahit) {
                $spkItem->increment('produced_good_pcs', $data['qty_good']);
                $spkItem->increment('reject_pcs', $data['qty_reject']);

                if ($goodQty > 0) {
                    InventoryLedger::create([
                        'item_id' => $spkItem->item_id,
                        'warehouse_id' => $data['warehouse_id'],
                        'transaction_type' => 'PRODUCTION_IN',
                        'reference_type' => 'spk_productions',
                        'reference_id' => $spk->id,
                        'reference_number' => $spk->spk_number,
                        'qty_in' => $goodQty,
                        'qty_out' => 0,
                        'balance_after' => (float) $stock->fresh()->qty,
                        'unit_cost' => 0,
                        'created_by' => $request->user()->id,
                    ]);
                }
            }

            if ($spk->status === 'RELEASED') {
                $spk->update(['status' => 'IN_PROGRESS']);
            }

            $spk->load('items');
            $complete = $spk->items->every(
                fn ($item) => $item->produced_good_pcs + $item->reject_pcs >= $item->target_pcs
            );

            if ($complete) {
                $spk->update(['status' => 'COMPLETED']);
            }
        });

        return back()->with('success', 'Hasil jahit dicatat.');
    }

    public function returnMaterial(Request $request, SpkProduction $spk): RedirectResponse
    {
        $data = $request->validate([
            'item_id' => ['required', 'exists:inventory_items,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'condition' => ['required', 'in:BAIK,CACAT'],
        ]);

        if (! in_array($spk->status, ['RELEASED', 'IN_PROGRESS'], true)) {
            return back()->withErrors(['status' => 'SPK harus dirilis sebelum retur dicatat.']);
        }

        $warehouse = Warehouse::find($data['warehouse_id']);
        $item = InventoryItem::with('category')->find($data['item_id']);
        if ($warehouse?->warehouse_type !== 'KAIN' || $item?->category?->code !== 'KAI') {
            return back()->withErrors(['item_id' => 'Retur kain wajib kembali ke Gudang Kain dengan item kategori kain.']);
        }

        DB::transaction(function () use ($spk, $data, $request) {
            $stock = InventoryStock::firstOrCreate(
                ['warehouse_id' => $data['warehouse_id'], 'item_id' => $data['item_id']],
                ['qty' => 0, 'avg_cost' => 0]
            );
            $stock->increment('qty', $data['qty']);

            $spk->returns()->create([
                'item_id' => $data['item_id'],
                'warehouse_id' => $data['warehouse_id'],
                'qty_returned_base' => $data['qty'],
                'condition' => $data['condition'],
                'received_by' => $request->user()->id,
            ]);

            InventoryLedger::create([
                'item_id' => $data['item_id'],
                'warehouse_id' => $data['warehouse_id'],
                'transaction_type' => 'PRODUCTION_RETURN',
                'reference_type' => 'spk_productions',
                'reference_id' => $spk->id,
                'reference_number' => $spk->spk_number,
                'qty_in' => $data['qty'],
                'qty_out' => 0,
                'balance_after' => (float) $stock->fresh()->qty,
                'unit_cost' => (float) $stock->avg_cost,
                'created_by' => $request->user()->id,
            ]);
        });

        return back()->with('success', 'Retur sisa kain dicatat.');
    }

    public function close(SpkProduction $spk): RedirectResponse
    {
        if ($spk->status === 'CLOSED') {
            return back()->withErrors(['status' => 'SPK sudah ditutup.']);
        }

        if (! in_array($spk->status, ['IN_PROGRESS', 'COMPLETED'], true)) {
            return back()->withErrors(['status' => 'SPK harus berjalan sebelum ditutup.']);
        }

        $spk->load(['materials', 'returns', 'outputs', 'items']);
        $out = $spk->outputs->where('operation', 'JAHIT')->sum(fn ($output) => $output->qty_good + $output->qty_reject);
        if ($out <= 0) {
            return back()->withErrors(['status' => 'SPK belum memiliki hasil jahit.']);
        }

        $incomplete = $spk->items->contains(
            fn ($item) => $item->produced_good_pcs + $item->reject_pcs < $item->target_pcs
        );
        if ($incomplete) {
            return back()->withErrors(['status' => 'Target per ukuran belum terpenuhi seluruhnya.']);
        }

        $variance = (float) $spk->materials->sum('qty_issued_base')
            - (float) $spk->returns->sum('qty_returned_base')
            - ($out * (float) ($spk->standard_consumption_meter ?? 2.5));

        $spk->update([
            'reconciliation_variance' => round($variance, 2),
            'status' => 'CLOSED',
            'closed_at' => now(),
        ]);

        return back()->with('success', 'SPK ditutup dan rekonsiliasi dihitung.');
    }
}
