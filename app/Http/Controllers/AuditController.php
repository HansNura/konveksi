<?php

namespace App\Http\Controllers;

use App\Models\AuditTrailLog;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AuditController extends Controller
{
    public function index(Request $request): Response
    {
        $query = $this->query($request);

        return Inertia::render('Audit/Index', [
            'logs' => $query->take(200)->get()->map(fn (AuditTrailLog $log) => [
                'id' => $log->id,
                'created_at' => $log->created_at,
                'user' => $log->user?->name,
                'action' => $log->action,
                'module' => $log->module,
                'record_id' => $log->record_id,
                'ip_address' => $log->ip_address,
            ]),
            'filters' => $request->only(['module', 'action']),
        ]);
    }

    public function export(Request $request, AuditLogger $audit): StreamedResponse
    {
        $audit->log('EXPORT', 'AUDIT', null, ['type' => 'csv']);
        $rows = $this->query($request)->take(5000)->get();

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['waktu', 'user', 'aksi', 'modul', 'record', 'ip']);
            foreach ($rows as $row) {
                fputcsv($out, [
                    $row->created_at,
                    $row->user?->name,
                    $row->action,
                    $row->module,
                    $row->record_id,
                    $row->ip_address,
                ]);
            }
            fclose($out);
        }, 'audit-trail.csv', ['Content-Type' => 'text/csv']);
    }

    private function query(Request $request)
    {
        $query = AuditTrailLog::with('user')->latest('created_at');

        if ($request->filled('module')) {
            $query->where('module', $request->string('module'));
        }
        if ($request->filled('action')) {
            $query->where('action', $request->string('action'));
        }

        return $query;
    }
}
