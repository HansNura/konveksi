import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Employee = {
    id: number;
    nip: string;
    full_name: string;
    division?: string;
};
type Log = {
    id: number;
    employee: string;
    nip: string;
    log_date: string;
    scan_in?: string;
    scan_out?: string;
    presence_status: string;
    punctuality_status?: string;
    late_minutes: number;
    penalty_points: number;
    overtime_hours: number;
    absence_weight: number;
    custom_point_override?: number;
    custom_point_note?: string;
    is_locked: boolean;
};

const statusColor: Record<string, string> = {
    HADIR: 'bg-emerald-50 text-emerald-700',
    IZIN: 'bg-amber-50 text-amber-700',
    SAKIT: 'bg-sky-50 text-sky-700',
    ALPA: 'bg-red-50 text-red-700',
    DINAS_LUAR: 'bg-indigo-50 text-indigo-700',
};

export default function AttendanceIndex({
    month,
    employees,
    logs,
}: {
    month: string;
    employees: Employee[];
    logs: Log[];
}) {
    const form = useForm({
        employee_id: String(employees[0]?.id ?? ''),
        log_date: today(),
        presence_status: 'HADIR',
        punctuality_status: 'TEPAT_WAKTU',
        scan_in: '',
        scan_out: '',
        late_minutes: '0',
        overtime_hours: '0',
        custom_point_override: '',
        custom_point_note: '',
        correction_reason: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('attendance.store'), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Presensi
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Koreksi kehadiran, lembur, dan custom point.
                    </p>
                </div>
            }
        >
            <Head title="Presensi" />

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <label className="text-sm font-medium text-slate-600">
                    Periode
                </label>
                <input
                    type="month"
                    className="input max-w-[180px]"
                    value={month}
                    onChange={(e) =>
                        router.get(
                            route('attendance.index'),
                            { month: e.target.value },
                            { preserveState: true },
                        )
                    }
                />
                <span className="text-sm text-slate-500">
                    {logs.length} baris
                </span>
                <a
                    href={route('attendance.import')}
                    className="btn-primary ms-auto"
                >
                    Impor CSV/XLSX
                </a>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
                <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Tanggal</th>
                                <th className="px-4 py-3">Pegawai</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Telat</th>
                                <th className="px-4 py-3">Lembur</th>
                                <th className="px-4 py-3">Poin</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {logs.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {log.log_date}
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-slate-800">
                                            {log.employee}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {log.nip}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor[log.presence_status] ?? 'bg-slate-100 text-slate-600'}`}
                                        >
                                            {log.presence_status}
                                        </span>
                                        {log.punctuality_status && (
                                            <span className="ms-2 text-xs text-slate-500">
                                                {log.punctuality_status}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        {log.late_minutes} m
                                    </td>
                                    <td className="px-4 py-3">
                                        {log.overtime_hours} j
                                    </td>
                                    <td className="px-4 py-3">
                                        {log.penalty_points}
                                        {log.custom_point_override !== null &&
                                            log.custom_point_override !==
                                                undefined && (
                                                <span className="ms-1 text-xs text-indigo-600">
                                                    (override{' '}
                                                    {log.custom_point_override})
                                                </span>
                                            )}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            onClick={() => {
                                                form.setData({
                                                    ...form.data,
                                                    employee_id: String(
                                                        employees.find(
                                                            (e) =>
                                                                e.nip ===
                                                                log.nip,
                                                        )?.id ?? '',
                                                    ),
                                                    log_date: log.log_date,
                                                    presence_status:
                                                        log.presence_status,
                                                    punctuality_status:
                                                        log.punctuality_status ??
                                                        '',
                                                    overtime_hours: String(
                                                        log.overtime_hours,
                                                    ),
                                                    late_minutes: String(
                                                        log.late_minutes,
                                                    ),
                                                });
                                            }}
                                            className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                                        >
                                            Koreksi
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <form
                    onSubmit={submit}
                    className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                >
                    <h3 className="font-semibold text-slate-800">
                        Input / Koreksi
                    </h3>
                    <label className="block text-sm">
                        <span className="mb-1 block font-medium text-slate-600">
                            Pegawai
                        </span>
                        <select
                            className="input"
                            value={form.data.employee_id}
                            onChange={(e) =>
                                form.setData('employee_id', e.target.value)
                            }
                        >
                            {employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.full_name} ({employee.nip})
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="block text-sm">
                        <span className="mb-1 block font-medium text-slate-600">
                            Tanggal
                        </span>
                        <input
                            type="date"
                            className="input"
                            value={form.data.log_date}
                            onChange={(e) =>
                                form.setData('log_date', e.target.value)
                            }
                        />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="block text-sm">
                            <span className="mb-1 block font-medium text-slate-600">
                                Kehadiran
                            </span>
                            <select
                                className="input"
                                value={form.data.presence_status}
                                onChange={(e) =>
                                    form.setData(
                                        'presence_status',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="HADIR">Hadir</option>
                                <option value="IZIN">Izin</option>
                                <option value="SAKIT">Sakit</option>
                                <option value="DINAS_LUAR">Dinas Luar</option>
                                <option value="ALPA">Alpa</option>
                            </select>
                        </label>
                        <label className="block text-sm">
                            <span className="mb-1 block font-medium text-slate-600">
                                Ketepatan
                            </span>
                            <select
                                className="input"
                                value={form.data.punctuality_status}
                                onChange={(e) =>
                                    form.setData(
                                        'punctuality_status',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="TEPAT_WAKTU">Tepat waktu</option>
                                <option value="TERLAMBAT_1">Terlambat 1</option>
                                <option value="TERLAMBAT_2">Terlambat 2</option>
                                <option value="PULANG_CEPAT">
                                    Pulang cepat
                                </option>
                            </select>
                        </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="block text-sm">
                            <span className="mb-1 block font-medium text-slate-600">
                                Jam Lembur
                            </span>
                            <input
                                type="number"
                                step="0.5"
                                className="input"
                                value={form.data.overtime_hours}
                                onChange={(e) =>
                                    form.setData(
                                        'overtime_hours',
                                        e.target.value,
                                    )
                                }
                            />
                        </label>
                        <label className="block text-sm">
                            <span className="mb-1 block font-medium text-slate-600">
                                Menit Telat
                            </span>
                            <input
                                type="number"
                                className="input"
                                value={form.data.late_minutes}
                                onChange={(e) =>
                                    form.setData('late_minutes', e.target.value)
                                }
                            />
                        </label>
                    </div>
                    <label className="block text-sm">
                        <span className="mb-1 block font-medium text-slate-600">
                            Custom Point (opsional)
                        </span>
                        <input
                            type="number"
                            step="0.1"
                            className="input"
                            value={form.data.custom_point_override}
                            onChange={(e) =>
                                form.setData(
                                    'custom_point_override',
                                    e.target.value,
                                )
                            }
                        />
                    </label>
                    <label className="block text-sm">
                        <span className="mb-1 block font-medium text-slate-600">
                            Catatan Override
                        </span>
                        <input
                            className="input"
                            value={form.data.custom_point_note}
                            onChange={(e) =>
                                form.setData(
                                    'custom_point_note',
                                    e.target.value,
                                )
                            }
                        />
                    </label>
                    <button
                        className="btn-primary w-full"
                        disabled={form.processing}
                    >
                        Simpan Kehadiran
                    </button>
                    {Object.values(form.errors).map((error) => (
                        <p key={error} className="text-xs text-red-600">
                            {error}
                        </p>
                    ))}
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
