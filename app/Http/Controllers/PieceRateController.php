<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\PieceRateRate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PieceRateController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('PieceRates/Index', [
            'rates' => PieceRateRate::orderBy('operation')->orderBy('effective_date', 'desc')->get(),
            'items' => InventoryItem::with('category')->orderBy('sku')->get(),
            'operations' => ['POTONG', 'JAHIT', 'FINISHING', 'QC'],
            'canManage' => request()->user()?->hasRole('ADMIN') ?? false,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        PieceRateRate::create($data + ['is_active' => true]);

        return back()->with('success', 'Tarif borongan ditambahkan.');
    }

    public function update(Request $request, PieceRateRate $pieceRate): RedirectResponse
    {
        $data = $this->validated($request);
        $pieceRate->update($data);

        return back()->with('success', 'Tarif borongan diperbarui.');
    }

    public function destroy(PieceRateRate $pieceRate): RedirectResponse
    {
        $pieceRate->delete();

        return back()->with('success', 'Tarif borongan dihapus.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'operation' => ['required', 'in:POTONG,JAHIT,FINISHING,QC'],
            'item_id' => ['nullable', 'exists:inventory_items,id'],
            'size' => ['nullable', 'string', 'max:10'],
            'rate_per_pcs' => ['required', 'numeric', 'min:0'],
            'reject_deduction_rate' => ['required', 'numeric', 'min:0'],
            'effective_date' => ['required', 'date'],
            'is_active' => ['boolean'],
        ]);
    }
}
