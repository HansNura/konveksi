<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\SpkProduction;
use App\Models\Warehouse;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
                    'items' => $spk->items->map(fn ($item) => [
                        'id' => $item->id,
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
                'status' => 'RELEASED',
                'created_by' => $request->user()->id,
            ]);

            foreach ($data['items'] as $row) {
                $spk->items()->create($row);
            }
        });

        return back()->with('success', 'SPK berhasil diterbitkan.');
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
            'canIssue' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG', 'GUDANG']) ?? false,
            'canOutput' => request()->user()?->hasAnyRole(['GUDANG', 'MANDOR']) ?? false,
            'canReturn' => request()->user()?->hasAnyRole(['ADMIN_GUDANG', 'GUDANG', 'MANDOR']) ?? false,
            'canClose' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    public function issueMaterial(Request $request, SpkProduction $spk): RedirectResponse
    {
        $data = $request->validate([
            'item_id' => ['required', 'exists:inventory_items,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'qty' => ['required', 'numeric', 'min:0.01'],
        ]);

        if ($spk->status === 'CLOSED') {
            return back()->withErrors(['status' => 'SPK sudah ditutup dan tidak dapat diubah.']);
        }

        $warehouse = Warehouse::find($data['warehouse_id']);
        $item = InventoryItem::with('category')->find($data['item_id']);
        if ($warehouse?->warehouse_type !== 'KAIN' || $item?->category?->code !== 'KAI') {
            return back()->withErrors(['item_id' => 'Pengeluaran kain wajib dari Gudang Kain dengan item kategori kain.']);
        }

        DB::transaction(function () use ($spk, $data, $request) {
            $stock = InventoryStock::where('warehouse_id', $data['warehouse_id'])
                ->where('item_id', $data['item_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if ((float) $stock->qty < (float) $data['qty']) {
                throw ValidationException::withMessages([
                    'qty' => 'Stok kain di gudang asal tidak mencukupi.',
                ]);
            }

            $stock->decrement('qty', $data['qty']);
            $spk->materials()->create([
                'item_id' => $data['item_id'],
                'warehouse_id' => $data['warehouse_id'],
                'qty_issued_base' => $data['qty'],
                'issued_by' => $request->user()->id,
            ]);

            InventoryLedger::create([
                'item_id' => $data['item_id'],
                'warehouse_id' => $data['warehouse_id'],
                'transaction_type' => 'PRODUCTION_OUT',
                'reference_type' => 'spk_productions',
                'reference_id' => $spk->id,
                'reference_number' => $spk->spk_number,
                'qty_in' => 0,
                'qty_out' => $data['qty'],
                'balance_after' => (float) $stock->fresh()->qty,
                'unit_cost' => (float) $stock->avg_cost,
                'created_by' => $request->user()->id,
            ]);

            if ($spk->status === 'RELEASED') {
                $spk->update(['status' => 'IN_PROGRESS']);
            }
        });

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

        if ($spk->status === 'CLOSED') {
            return back()->withErrors(['status' => 'SPK sudah ditutup dan tidak dapat diubah.']);
        }

        $warehouse = Warehouse::find($data['warehouse_id']);
        if ($data['operation'] === 'JAHIT' && $warehouse?->warehouse_type !== 'BARANG_JADI') {
            return back()->withErrors(['warehouse_id' => 'Hasil jahit wajib masuk ke Gudang Barang Jadi.']);
        }

        DB::transaction(function () use ($spk, $data, $request) {
            $spkItem = $spk->items()->findOrFail($data['spk_item_id']);
            $qty = $data['qty_good'] + $data['qty_reject'];
            $isJahit = $data['operation'] === 'JAHIT';

            if ($isJahit) {
                $stock = InventoryStock::firstOrCreate(
                    ['warehouse_id' => $data['warehouse_id'], 'item_id' => $spkItem->item_id],
                    ['qty' => 0, 'avg_cost' => 0]
                );
                $stock->increment('qty', $qty);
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

                InventoryLedger::create([
                    'item_id' => $spkItem->item_id,
                    'warehouse_id' => $data['warehouse_id'],
                    'transaction_type' => 'PRODUCTION_IN',
                    'reference_type' => 'spk_productions',
                    'reference_id' => $spk->id,
                    'reference_number' => $spk->spk_number,
                    'qty_in' => $qty,
                    'qty_out' => 0,
                    'balance_after' => (float) $stock->fresh()->qty,
                    'unit_cost' => 0,
                    'created_by' => $request->user()->id,
                ]);
            }

            if ($spk->status === 'RELEASED') {
                $spk->update(['status' => 'IN_PROGRESS']);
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

        if ($spk->status === 'CLOSED') {
            return back()->withErrors(['status' => 'SPK sudah ditutup dan tidak dapat diubah.']);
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

        $spk->load(['materials', 'returns', 'outputs']);
        $out = $spk->outputs->where('operation', 'JAHIT')->sum(fn ($output) => $output->qty_good + $output->qty_reject);
        if ($out <= 0) {
            return back()->withErrors(['status' => 'SPK belum memiliki hasil jahit.']);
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
