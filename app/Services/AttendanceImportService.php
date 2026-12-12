<?php

namespace App\Services;

use App\Models\AttendanceImport;
use App\Models\AttendanceLog;
use App\Models\Employee;
use App\Models\PenaltyRule;
use App\Models\UnmappedAttendanceLog;
use App\Models\WorkCalendar;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;
use OpenSpout\Reader\CSV\Reader as CsvReader;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;

class AttendanceImportService
{
    public function preview(string $path, string $extension, array $mapping): array
    {
        $reader = $this->reader($extension);
        $reader->open($path);

        $headers = [];
        $rows = [];

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $index => $row) {
                $values = $row->toArray();

                if ($index === 1) {
                    $headers = array_map(fn ($value) => strtolower(trim((string) $value)), $values);

                    continue;
                }

                $parsed = $this->parseRow($headers, $values, $mapping);
                if ($parsed === null) {
                    continue;
                }

                $rows[] = $parsed;
                if (count($rows) >= 3) {
                    break 2;
                }
            }
        }

        $reader->close();

        return ['headers' => $headers, 'rows' => $rows];
    }

    public function import(string $path, string $extension, array $mapping, string $fileName, int $uploadedBy): array
    {
        $hash = hash_file('sha256', $path);

        if (AttendanceImport::where('file_hash', $hash)->exists()) {
            throw ValidationException::withMessages([
                'file' => 'File ini sudah pernah diimpor.',
            ]);
        }

        $reader = $this->reader($extension);
        $reader->open($path);

        $headers = [];
        $created = 0;
        $unmapped = 0;
        $skipped = 0;

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $index => $row) {
                $values = $row->toArray();

                if ($index === 1) {
                    $headers = array_map(fn ($value) => strtolower(trim((string) $value)), $values);

                    continue;
                }

                $parsed = $this->parseRow($headers, $values, $mapping);
                if ($parsed === null) {
                    $skipped++;

                    continue;
                }

                ['pin' => $pin, 'scan_at' => $scanAt, 'status' => $status] = $parsed;

                $employee = Employee::with('workSchedule')->where('fingerprint_pin', $pin)->first();
                if (! $employee) {
                    UnmappedAttendanceLog::create([
                        'raw_pin' => $pin,
                        'scan_time' => $scanAt,
                        'scan_type' => $status,
                        'file_name' => $fileName,
                        'file_hash' => $hash,
                    ]);
                    $unmapped++;

                    continue;
                }

                $existing = AttendanceLog::where('employee_id', $employee->id)
                    ->where('log_date', $scanAt->toDateString())
                    ->first();

                if ($existing?->is_locked) {
                    $skipped++;

                    continue;
                }

                if ($existing && $this->isDuplicateScan($existing, $scanAt)) {
                    $skipped++;

                    continue;
                }

                $manualPresence = $existing?->presence_source === 'MANUAL';
                $scanIn = $existing?->scan_in
                    ? Carbon::parse($existing->scan_in)->min($scanAt)
                    : $scanAt;
                $scanOut = $existing?->scan_out
                    ? Carbon::parse($existing->scan_out)->max($scanAt)
                    : $scanAt;

                if ($manualPresence) {
                    $punctuality = $existing?->punctuality_status;
                    $lateMinutes = (int) ($existing?->late_minutes ?? 0);
                    $points = (float) ($existing?->penalty_points ?? 0);
                } else {
                    [$punctuality, $lateMinutes, $points] = $this->evaluatePunctuality($employee, $scanIn, $status);

                    if ($punctuality === 'TEPAT_WAKTU'
                        && $scanOut->greaterThan($scanIn)
                        && $this->isEarlyLeave($employee, $scanOut)) {
                        $punctuality = 'PULANG_CEPAT';
                    }
                }

                $payload = [
                    'scan_in' => $scanIn,
                    'scan_out' => $scanOut,
                    'raw_scan_count' => ($existing?->raw_scan_count ?? 0) + 1,
                    'punctuality_status' => $punctuality,
                    'late_minutes' => $lateMinutes,
                    'presence_source' => $existing?->presence_source ?? 'IMPORT',
                ];

                if (! $manualPresence) {
                    $payload['presence_status'] = $status;
                    $payload['penalty_points'] = $points;
                    $payload['absence_weight'] = match ($status) {
                        'ALPA', 'IZIN' => 1,
                        'SAKIT', 'SAKIT_SURAT', 'SAKIT_TANPA_SURAT' => 1 / 3,
                        default => 0,
                    };
                }

                AttendanceLog::updateOrCreate(
                    ['employee_id' => $employee->id, 'log_date' => $scanAt->toDateString()],
                    $payload
                );
                $created++;
            }
        }

        $reader->close();

        AttendanceImport::create([
            'file_hash' => $hash,
            'file_name' => $fileName,
            'uploaded_by' => $uploadedBy,
            'created_count' => $created,
            'unmapped_count' => $unmapped,
            'skipped_count' => $skipped,
        ]);

        return compact('created', 'unmapped', 'skipped');
    }

    public function resolveUnmapped(UnmappedAttendanceLog $unmapped, Employee $employee): void
    {
        $scanAt = Carbon::parse($unmapped->scan_time);
        $status = in_array($unmapped->scan_type, [
            'HADIR', 'IZIN', 'SAKIT', 'SAKIT_SURAT', 'SAKIT_TANPA_SURAT', 'DINAS_LUAR', 'ALPA',
        ], true) ? $unmapped->scan_type : 'HADIR';

        $existing = AttendanceLog::where('employee_id', $employee->id)
            ->where('log_date', $scanAt->toDateString())
            ->first();

        if ($existing?->is_locked) {
            throw ValidationException::withMessages([
                'employee_id' => 'Kehadiran tanggal tersebut sudah terkunci.',
            ]);
        }

        $scanIn = $existing?->scan_in
            ? Carbon::parse($existing->scan_in)->min($scanAt)
            : $scanAt;
        $scanOut = $existing?->scan_out
            ? Carbon::parse($existing->scan_out)->max($scanAt)
            : $scanAt;
        $manualPresence = $existing?->presence_source === 'MANUAL';

        [$punctuality, $lateMinutes, $points] = $manualPresence
            ? [
                $existing?->punctuality_status,
                (int) ($existing?->late_minutes ?? 0),
                (float) ($existing?->penalty_points ?? 0),
            ]
            : $this->evaluatePunctuality($employee, $scanIn, $status);

        $payload = [
            'scan_in' => $scanIn,
            'scan_out' => $scanOut,
            'raw_scan_count' => ($existing?->raw_scan_count ?? 0) + 1,
            'punctuality_status' => $punctuality,
            'late_minutes' => $lateMinutes,
            'presence_source' => $existing?->presence_source ?? 'IMPORT',
        ];

        if (! $manualPresence) {
            $payload['presence_status'] = $status;
            $payload['penalty_points'] = $points;
            $payload['absence_weight'] = match ($status) {
                'ALPA', 'IZIN' => 1,
                'SAKIT', 'SAKIT_SURAT', 'SAKIT_TANPA_SURAT' => 1 / 3,
                default => 0,
            };
        }

        AttendanceLog::updateOrCreate(
            ['employee_id' => $employee->id, 'log_date' => $scanAt->toDateString()],
            $payload
        );

        $unmapped->update([
            'is_resolved' => true,
            'resolved_employee_id' => $employee->id,
        ]);
    }

    private function reader(string $extension): CsvReader|XlsxReader
    {
        return in_array(strtolower($extension), ['csv', 'txt'], true) ? new CsvReader : new XlsxReader;
    }

    private function parseRow(array $headers, array $values, array $mapping): ?array
    {
        $pinIndex = array_search(strtolower($mapping['pin_column']), $headers, true);
        $dateIndex = array_search(strtolower($mapping['datetime_column']), $headers, true);
        $statusIndex = array_search(strtolower($mapping['status_column']), $headers, true);

        if ($pinIndex === false || $dateIndex === false) {
            return null;
        }

        $pin = trim((string) ($values[$pinIndex] ?? ''));
        $rawDate = trim((string) ($values[$dateIndex] ?? ''));
        $status = $statusIndex !== false ? strtoupper(trim((string) ($values[$statusIndex] ?? ''))) : 'HADIR';
        $scanAt = $this->parseDate($rawDate, $mapping['date_format'] ?? 'auto');

        if ($pin === '' || ! $scanAt) {
            return null;
        }

        $status = in_array($status, [
            'HADIR', 'IZIN', 'SAKIT', 'SAKIT_SURAT', 'SAKIT_TANPA_SURAT', 'DINAS_LUAR', 'ALPA',
        ], true) ? $status : 'HADIR';

        return ['pin' => $pin, 'scan_at' => $scanAt, 'status' => $status];
    }

    private function isDuplicateScan(AttendanceLog $existing, Carbon $scanAt): bool
    {
        foreach ([$existing->scan_in, $existing->scan_out] as $scan) {
            if ($scan && abs(Carbon::parse($scan)->diffInSeconds($scanAt)) <= 300) {
                return true;
            }
        }

        return false;
    }

    private function evaluatePunctuality(Employee $employee, Carbon $scanAt, string $presenceStatus): array
    {
        if ($presenceStatus !== 'HADIR' || ! $employee->workSchedule) {
            return [null, 0, 0];
        }

        $calendar = WorkCalendar::where('calendar_date', $scanAt->toDateString())->first();
        if ($calendar && in_array($calendar->day_type, ['LIBUR', 'CUTI'], true)) {
            return [null, 0, 0];
        }

        $schedule = $employee->workSchedule;
        $activeDays = $this->activeDays($schedule->active_days ?? []);
        if (! in_array($scanAt->dayOfWeekIso, $activeDays, true)) {
            return [null, 0, 0];
        }

        $standardIn = Carbon::parse($scanAt->toDateString().' '.$schedule->standard_in_time)
            ->addMinutes((int) $schedule->grace_period_minutes);

        if ($scanAt->lessThanOrEqualTo($standardIn)) {
            return ['TEPAT_WAKTU', 0, 0];
        }

        $lateMinutes = (int) $standardIn->diffInMinutes($scanAt);
        $code = $lateMinutes <= (int) $schedule->late_tier1_minutes ? 'TL1' : 'TL2';
        $points = (float) (PenaltyRule::where('violation_code', $code)
            ->where('effective_date', '<=', $scanAt->toDateString())
            ->orderByDesc('effective_date')
            ->value('point_value') ?? ($code === 'TL1' ? 1 : 2));

        return [$code === 'TL1' ? 'TERLAMBAT_1' : 'TERLAMBAT_2', $lateMinutes, $points];
    }

    private function isEarlyLeave(Employee $employee, Carbon $scanOut): bool
    {
        if (! $employee->workSchedule) {
            return false;
        }

        $calendar = WorkCalendar::where('calendar_date', $scanOut->toDateString())->first();
        if ($calendar && in_array($calendar->day_type, ['LIBUR', 'CUTI'], true)) {
            return false;
        }

        $schedule = $employee->workSchedule;
        if (! in_array($scanOut->dayOfWeekIso, $this->activeDays($schedule->active_days ?? []), true)) {
            return false;
        }

        $standardOut = Carbon::parse($scanOut->toDateString().' '.$schedule->standard_out_time);

        return $scanOut->lessThan($standardOut);
    }

    private function activeDays(array $days): array
    {
        $names = ['senin' => 1, 'selasa' => 2, 'rabu' => 3, 'kamis' => 4, 'jumat' => 5, 'sabtu' => 6, 'minggu' => 7];

        return array_map(
            fn ($day) => is_numeric($day) ? (int) $day : ($names[strtolower((string) $day)] ?? 0),
            $days
        );
    }

    private function parseDate(string $value, string $format): ?Carbon
    {
        if ($value === '') {
            return null;
        }

        $formats = $format === 'd/m/Y'
            ? ['d/m/Y H:i:s', 'd/m/Y H:i', 'd/m/Y']
            : ($format === 'm/d/Y'
                ? ['m/d/Y H:i:s', 'm/d/Y H:i', 'm/d/Y']
                : ['Y-m-d H:i:s', 'Y-m-d H:i', 'd/m/Y H:i:s', 'd/m/Y H:i', 'm/d/Y H:i:s', 'm/d/Y H:i']);

        foreach ($formats as $candidate) {
            try {
                return Carbon::createFromFormat($candidate, $value);
            } catch (\Throwable) {
                // try next format
            }
        }

        try {
            return Carbon::parse($value);
        } catch (\Throwable) {
            return null;
        }
    }
}
