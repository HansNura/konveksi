import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Option = {
    id: number;
    name: string;
    code?: string;
    division?: { name: string };
    position_level?: string;
};

type EmployeeRow = {
    id: number;
    nip: string;
    full_name: string;
    fingerprint_pin: string;
    division?: string;
    job_role?: string;
    position_level?: string;
    salary_level?: string;
    employment_status: string;
    pay_scheme: string;
    hire_date: string;
    is_active: boolean;
};

const empty = {
    nip: '',
    fingerprint_pin: '',
    full_name: '',
    phone: '',
    job_role_id: '',
    work_schedule_id: '',
    salary_level_id: '',
    employment_status: 'TRAINING',
    pay_scheme: 'BULANAN',
    hire_date: today(),
    is_active: true,
};

export default function EmployeesIndex({
    employees,
    jobRoles,
    salaryLevels,
    workSchedules,
    canManage,
}: {
    employees: EmployeeRow[];
    jobRoles: Option[];
    salaryLevels: Option[];
    workSchedules: Option[];
    canManage: boolean;
}) {
    const [editing, setEditing] = useState<number | null>(null);
    const { data, setData, post, put, processing, errors, reset } =
        useForm(empty);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            put(route('employees.update', editing), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post(route('employees.store'), { onSuccess: () => reset() });
        }
    };

    const startEdit = (employee: EmployeeRow) => {
        const role = jobRoles.find((item) => item.name === employee.job_role);
        const level = salaryLevels.find(
            (item) => item.name === employee.salary_level,
        );
        const schedule = workSchedules[0];
        setEditing(employee.id);
        setData({
            nip: employee.nip,
            fingerprint_pin: employee.fingerprint_pin,
            full_name: employee.full_name,
            phone: '',
            job_role_id: String(role?.id ?? ''),
            work_schedule_id: String(schedule?.id ?? ''),
            salary_level_id: String(level?.id ?? ''),
            employment_status: employee.employment_status,
            pay_scheme: employee.pay_scheme,
            hire_date: employee.hire_date,
            is_active: employee.is_active,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Pegawai
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Jenjang, grade, divisi, skema bayar, dan PIN
                        fingerprint.
                    </p>
                </div>
            }
        >
            <Head title="Pegawai" />

            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
                <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-3">NIP / Nama</th>
                                <th className="px-4 py-3">Divisi / Jabatan</th>
                                <th className="px-4 py-3">Grade</th>
                                <th className="px-4 py-3">Skema</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {employees.map((employee) => (
                                <tr
                                    key={employee.id}
                                    className="hover:bg-slate-50"
                                >
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-slate-800">
                                            {employee.full_name}
                                        </p>
                                        <p className="font-mono text-xs text-slate-500">
                                            {employee.nip} · PIN{' '}
                                            {employee.fingerprint_pin}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p>{employee.job_role}</p>
                                        <p className="text-xs text-slate-500">
                                            {employee.division} ·{' '}
                                            {employee.position_level}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        {employee.salary_level}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-full bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
                                            {employee.pay_scheme}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-2 py-1 text-xs font-medium ${
                                                employee.is_active
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-slate-100 text-slate-500'
                                            }`}
                                        >
                                            {employee.employment_status}
                                        </span>
                                    </td>
                                    <td className="space-x-2 px-4 py-3 text-right">
                                        {canManage && (
                                            <>
                                                <button
                                                    onClick={() =>
                                                        startEdit(employee)
                                                    }
                                                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                                                >
                                                    Ubah
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (
                                                            confirm(
                                                                'Nonaktifkan pegawai ini?',
                                                            )
                                                        ) {
                                                            router.delete(
                                                                route(
                                                                    'employees.destroy',
                                                                    employee.id,
                                                                ),
                                                            );
                                                        }
                                                    }}
                                                    className="text-sm font-medium text-red-600 hover:text-red-800"
                                                >
                                                    Nonaktifkan
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {canManage && (
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                    >
                        <h3 className="font-semibold text-slate-800">
                            {editing ? 'Ubah Pegawai' : 'Tambah Pegawai'}
                        </h3>
                        <Field label="NIP" error={errors.nip}>
                            <input
                                className="input"
                                value={data.nip}
                                onChange={(e) => setData('nip', e.target.value)}
                            />
                        </Field>
                        <Field label="Nama Lengkap" error={errors.full_name}>
                            <input
                                className="input"
                                value={data.full_name}
                                onChange={(e) =>
                                    setData('full_name', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="PIN Fingerprint"
                            error={errors.fingerprint_pin}
                        >
                            <input
                                className="input"
                                value={data.fingerprint_pin}
                                onChange={(e) =>
                                    setData('fingerprint_pin', e.target.value)
                                }
                            />
                        </Field>
                        <Field label="Jabatan" error={errors.job_role_id}>
                            <select
                                className="input"
                                value={data.job_role_id}
                                onChange={(e) =>
                                    setData('job_role_id', e.target.value)
                                }
                            >
                                <option value="">Pilih jabatan</option>
                                {jobRoles.map((role) => (
                                    <option key={role.id} value={role.id}>
                                        {role.name} ({role.division?.name})
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Jadwal Kerja"
                            error={errors.work_schedule_id}
                        >
                            <select
                                className="input"
                                value={data.work_schedule_id}
                                onChange={(e) =>
                                    setData('work_schedule_id', e.target.value)
                                }
                            >
                                <option value="">Pilih jadwal</option>
                                {workSchedules.map((schedule) => (
                                    <option
                                        key={schedule.id}
                                        value={schedule.id}
                                    >
                                        {schedule.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Jenjang / Grade"
                            error={errors.salary_level_id}
                        >
                            <select
                                className="input"
                                value={data.salary_level_id}
                                onChange={(e) =>
                                    setData('salary_level_id', e.target.value)
                                }
                            >
                                <option value="">Pilih grade</option>
                                {salaryLevels.map((level) => (
                                    <option key={level.id} value={level.id}>
                                        {level.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field
                                label="Status"
                                error={errors.employment_status}
                            >
                                <select
                                    className="input"
                                    value={data.employment_status}
                                    onChange={(e) =>
                                        setData(
                                            'employment_status',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="TRAINING">Training</option>
                                    <option value="UJICOBA">Ujicoba</option>
                                    <option value="LANJUTAN">Lanjutan</option>
                                </select>
                            </Field>
                            <Field
                                label="Skema Bayar"
                                error={errors.pay_scheme}
                            >
                                <select
                                    className="input"
                                    value={data.pay_scheme}
                                    onChange={(e) =>
                                        setData('pay_scheme', e.target.value)
                                    }
                                >
                                    <option value="BULANAN">Bulanan</option>
                                    <option value="HARIAN">Harian</option>
                                    <option value="BORONGAN">Borongan</option>
                                    <option value="CAMPURAN">Campuran</option>
                                </select>
                            </Field>
                        </div>
                        <Field label="Tanggal Masuk" error={errors.hire_date}>
                            <input
                                type="date"
                                className="input"
                                value={data.hire_date}
                                onChange={(e) =>
                                    setData('hire_date', e.target.value)
                                }
                            />
                        </Field>
                        <div className="flex gap-2 pt-2">
                            <button
                                disabled={processing}
                                className="btn-primary"
                            >
                                {editing
                                    ? 'Simpan Perubahan'
                                    : 'Tambah Pegawai'}
                            </button>
                            {editing && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditing(null);
                                        reset();
                                    }}
                                    className="btn-secondary"
                                >
                                    Batal
                                </button>
                            )}
                        </div>
                    </form>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-600">
                {label}
            </span>
            {children}
            {error && (
                <span className="mt-1 block text-xs text-red-600">{error}</span>
            )}
        </label>
    );
}
