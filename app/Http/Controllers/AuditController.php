<?php

namespace App\Http\Controllers;

use App\Models\AuditTrailLog;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\XlsxExportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AuditController extends Controller
{
    public function index(Request $request): Response
    {
        $query = $this->query($request);
        $total = $query->count();

        return Inertia::render('Audit/Index', [
            'total' => $total,
            'modules' => AuditTrailLog::query()->select('module')->distinct()->orderBy('module')->pluck('module'),
            'actions' => AuditTrailLog::query()->select('action')->distinct()->orderBy('action')->pluck('action'),
            'logs' => $query->take(200)->get()->map(fn (AuditTrailLog $log) => [
                'id' => $log->id,
                'created_at' => $log->created_at,
                'user' => $log->user?->name,
                'action' => $log->action,
                'module' => $log->module,
                'record_id' => $log->record_id,
                'ip_address' => $log->ip_address,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
            ]),
            'filters' => $request->only(['module', 'action', 'date_from', 'date_to', 'user_id', 'search']),
            'users' => User::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request, AuditLogger $audit): StreamedResponse|BinaryFileResponse
    {
        $rows = $this->query($request)->take(5000)->get();

        if ($request->query('format') === 'xlsx') {
            $audit->log('EXPORT', 'AUDIT', null, ['type' => 'xlsx']);

            return app(XlsxExportService::class)->download('audit-trail.xlsx', [
                'waktu', 'user', 'aksi', 'modul', 'record', 'ip', 'old', 'new',
            ], $rows->map(fn (AuditTrailLog $row) => [
                $row->created_at,
                $row->user?->name,
                $row->action,
                $row->module,
                $row->record_id,
                $row->ip_address,
                json_encode($row->old_values),
                json_encode($row->new_values),
            ]));
        }

        $audit->log('EXPORT', 'AUDIT', null, ['type' => 'csv']);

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
        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date('date_from'));
        }
        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date('date_to'));
        }
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->integer('user_id'));
        }
        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($builder) use ($search) {
                $builder->where('record_id', 'like', '%'.$search.'%')
                    ->orWhere('ip_address', 'like', '%'.$search.'%');
            });
        }

        return $query;
    }
}
