<?php

namespace App\Http\Controllers;

use App\Models\InventoryLedger;
use App\Services\AuditLogger;
use App\Services\NotificationService;
use App\Services\VoidService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class VoidController extends Controller
{
    public function store(Request $request, InventoryLedger $ledger, VoidService $voidService, AuditLogger $audit): RedirectResponse
    {
        if (! $request->user()->hasAnyRole(['ADMIN', 'DIREKSI'])) {
            abort(403);
        }

        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        $void = $voidService->void($ledger, $request->user(), $data['reason']);

        $audit->log('VOID', 'INVENTORY', (string) $ledger->id, [
            'ledger_id' => $ledger->id,
            'reason' => $data['reason'],
        ]);

        app(NotificationService::class)->sendToRoles(
            ['DIREKSI'],
            'Transaksi di-void',
            $ledger->reference_number.' · '.$data['reason'],
            route('inventory.index')
        );

        return back()->with('success', 'Transaksi dibatalkan dan jurnal balik dibuat ('.$void->id.').');
    }
}
