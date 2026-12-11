<?php

namespace Database\Seeders;

use App\Models\AttendanceLog;
use App\Models\Employee;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DemoAttendanceSeeder extends Seeder
{
    public function run(): void
    {
        $employees = Employee::where('is_active', true)->get();
        $start = Carbon::today()->subDays(20);
        $end = Carbon::today();

        foreach ($employees as $employee) {
            for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
                if ($date->isSunday()) {
                    continue;
                }

                $day = $date->day;
                // Sebagian kecil absen untuk demo perhitungan potongan.
                $status = match (true) {
                    $employee->nip === 'EMP001' && $day % 7 === 3 => 'SAKIT',
                    $employee->nip === 'EMP002' && $day % 9 === 4 => 'IZIN',
                    $employee->nip === 'EMP003' && $day % 11 === 5 => 'ALPA',
                    default => 'HADIR',
                };

                $present = $status === 'HADIR';
                $late = $present && $employee->nip === 'EMP001' && $day % 5 === 0;

                AttendanceLog::updateOrCreate(
                    ['employee_id' => $employee->id, 'log_date' => $date->toDateString()],
                    [
                        'scan_in' => $present ? $date->copy()->setTime($late ? 8 : 7, $late ? 35 : 55) : null,
                        'scan_out' => $present ? $date->copy()->setTime(17, 5) : null,
                        'raw_scan_count' => $present ? 2 : 0,
                        'presence_status' => $status,
                        'punctuality_status' => $present ? ($late ? 'TERLAMBAT_1' : 'TEPAT_WAKTU') : null,
                        'late_minutes' => $late ? 25 : 0,
                        'penalty_points' => $late ? 1 : 0,
                        'overtime_hours' => $present && $employee->nip === 'EMP004' ? 1.5 : 0,
                        'absence_weight' => match ($status) {
                            'ALPA', 'IZIN' => 1,
                            'SAKIT' => 0.34,
                            default => 0,
                        },
                    ]
                );
            }
        }
    }
}
