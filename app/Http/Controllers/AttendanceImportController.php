<?php

namespace App\Http\Controllers;

use App\Models\AttendanceMachineProfile;
use App\Models\Employee;
use App\Models\UnmappedAttendanceLog;
use App\Services\AttendanceImportService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceImportController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Attendance/Import', [
            'profiles' => AttendanceMachineProfile::where('is_active', true)
                ->orderBy('name')
                ->get(),
            'employees' => Employee::where('is_active', true)
                ->orderBy('full_name')
                ->get(['id', 'nip', 'full_name']),
            'unmapped' => UnmappedAttendanceLog::where('is_resolved', false)
                ->latest('scan_time')
                ->limit(200)
                ->get(),
            'unmapped_total' => UnmappedAttendanceLog::where('is_resolved', false)->count(),
        ]);
    }

    public function resolveUnmapped(
        Request $request,
        UnmappedAttendanceLog $unmapped,
        AttendanceImportService $service
    ): RedirectResponse {
        $data = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
        ]);

        $service->resolveUnmapped($unmapped, Employee::findOrFail($data['employee_id']));

        return back()->with('success', 'PIN berhasil dipetakan ke pegawai.');
    }

    public function preview(Request $request, AttendanceImportService $service): JsonResponse
    {
        $data = $this->validated($request);
        $file = $request->file('file');

        return response()->json($service->preview(
            $file->getRealPath(),
            $file->getClientOriginalExtension(),
            $data
        ));
    }

    public function store(Request $request, AttendanceImportService $service, NotificationService $notifications): RedirectResponse
    {
        $data = $this->validated($request);

        $file = $request->file('file');
        $result = $service->import(
            $file->getRealPath(),
            $file->getClientOriginalExtension(),
            $data,
            $file->getClientOriginalName(),
            $request->user()->id
        );

        if ($result['unmapped'] > 0) {
            $notifications->sendToRoles(
                ['ADMIN_ABSENSI', 'ADMIN'],
                'PIN presensi tidak dikenal',
                $result['unmapped'].' baris perlu dipetakan.',
                route('attendance.import')
            );
        }

        return back()->with('success', "Impor selesai: {$result['created']} baris, {$result['unmapped']} PIN unmapped, {$result['skipped']} dilewati.");
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx', 'max:10240'],
            'pin_column' => ['required', 'string', 'max:50'],
            'datetime_column' => ['required', 'string', 'max:50'],
            'status_column' => ['required', 'string', 'max:50'],
            'date_format' => ['required', 'in:auto,d/m/Y,m/d/Y'],
        ]);
    }
}
