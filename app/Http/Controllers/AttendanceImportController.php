<?php

namespace App\Http\Controllers;

use App\Services\AttendanceImportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceImportController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Attendance/Import');
    }

    public function store(Request $request, AttendanceImportService $service): RedirectResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx', 'max:10240'],
            'pin_column' => ['required', 'string', 'max:50'],
            'datetime_column' => ['required', 'string', 'max:50'],
            'status_column' => ['required', 'string', 'max:50'],
            'date_format' => ['required', 'in:auto,d/m/Y,m/d/Y'],
        ]);

        $file = $request->file('file');
        $result = $service->import(
            $file->getRealPath(),
            $file->getClientOriginalExtension(),
            $data,
            $file->getClientOriginalName()
        );

        return back()->with('success', "Impor selesai: {$result['created']} baris, {$result['unmapped']} PIN unmapped, {$result['skipped']} dilewati.");
    }
}
