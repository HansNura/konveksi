<?php

namespace App\Services;

use App\Models\AttendanceLog;
use App\Models\Employee;
use App\Models\UnmappedAttendanceLog;
use Carbon\Carbon;
use OpenSpout\Reader\CSV\Reader as CsvReader;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;

class AttendanceImportService
{
    public function import(string $path, string $extension, array $mapping, string $fileName): array
    {
        $reader = strtolower($extension) === 'csv' ? new CsvReader : new XlsxReader;
        $reader->open($path);

        $headers = [];
        $created = 0;
        $unmapped = 0;
        $skipped = 0;
        $hash = hash_file('sha256', $path);

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $index => $row) {
                $values = $row->toArray();
                if ($index === 1) {
                    $headers = array_map(fn ($value) => strtolower(trim((string) $value)), $values);

                    continue;
                }

                $pinIndex = array_search(strtolower($mapping['pin_column']), $headers, true);
                $dateIndex = array_search(strtolower($mapping['datetime_column']), $headers, true);
                $statusIndex = array_search(strtolower($mapping['status_column']), $headers, true);

                if ($pinIndex === false || $dateIndex === false) {
                    continue;
                }

                $pin = trim((string) ($values[$pinIndex] ?? ''));
                $rawDate = trim((string) ($values[$dateIndex] ?? ''));
                $status = $statusIndex !== false ? strtoupper(trim((string) ($values[$statusIndex] ?? ''))) : 'HADIR';
                $scanAt = $this->parseDate($rawDate, $mapping['date_format'] ?? 'auto');

                if ($pin === '' || ! $scanAt) {
                    $skipped++;

                    continue;
                }

                $employee = Employee::where('fingerprint_pin', $pin)->first();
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

                $status = in_array($status, ['HADIR', 'IZIN', 'SAKIT', 'DINAS_LUAR', 'ALPA'], true) ? $status : 'HADIR';
                $existing = AttendanceLog::where('employee_id', $employee->id)
                    ->where('log_date', $scanAt->toDateString())
                    ->first();

                if ($existing?->is_locked) {
                    $skipped++;

                    continue;
                }

                AttendanceLog::updateOrCreate(
                    ['employee_id' => $employee->id, 'log_date' => $scanAt->toDateString()],
                    [
                        'scan_in' => $existing?->scan_in ?? $scanAt,
                        'scan_out' => $scanAt,
                        'raw_scan_count' => ($existing?->raw_scan_count ?? 0) + 1,
                        'presence_status' => $status,
                        'absence_weight' => match ($status) {
                            'ALPA', 'IZIN' => 1,
                            'SAKIT' => 1 / 3,
                            default => 0,
                        },
                    ]
                );
                $created++;
            }
        }

        $reader->close();

        return compact('created', 'unmapped', 'skipped');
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
