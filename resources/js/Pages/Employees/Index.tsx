import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Users } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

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
    salary_histories: {
        effective_date: string;
        salary_level?: string;
        employment_status: string;
    }[];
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
    const [formOpen, setFormOpen] = useState(false);
    const [deactivating, setDeactivating] = useState<EmployeeRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [query, setQuery] = useState('');
    const [division, setDivision] = useState('');
    const [role, setRole] = useState('');
    const [active, setActive] = useState('');
    const { data, setData, post, put, processing, errors, reset } =
        useForm(empty);

    const debouncedQuery = useDebouncedValue(query);
    const divisions = useMemo(
        () =>
            [...new Set(employees.map((employee) => employee.division))]
                .filter(Boolean)
                .sort(),
        [employees],
    );
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return employees.filter((employee) => {
            if (
                needle &&
                ![
                    employee.full_name,
                    employee.nip,
                    employee.fingerprint_pin,
                ].some((value) => value.toLowerCase().includes(needle))
            ) {
                return false;
            }
            if (division && employee.division !== division) return false;
            if (role && employee.job_role !== role) return false;
            if (active === '1' && !employee.is_active) return false;
            if (active === '0' && employee.is_active) return false;

            return true;
        });
    }, [employees, debouncedQuery, division, role, active]);
    const pagination = usePagination(filtered);

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
        reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            put(route('employees.update', editing), {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                    closeForm();
                },
            });
        } else {
            post(route('employees.store'), {
                onSuccess: () => {
                    reset();
                    closeForm();
                },
            });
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
        setFormOpen(true);
    };

    const openCreate = () => {
        setEditing(null);
        reset();
        setFormOpen(true);
    };

    const confirmDeactivate = () => {
        if (!deactivating) return;
        router.delete(route('employees.destroy', deactivating.id), {
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeactivating(null);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pegawai" />

            <PageHeader
                title="Pegawai"
                subtitle="Jenjang, grade, divisi, skema bayar, dan PIN fingerprint."
                breadcrumb={[{ label: 'SDM' }, { label: 'Pegawai' }]}
                actions={
                    canManage ? (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreate}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Pegawai
                        </button>
                    ) : undefined
                }
            />

            <div className="flex flex-col gap-5">
                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Pegawai"
                        description={`${filtered.length} dari ${employees.length} pegawai`}
                    />

                    <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama, NIP, PIN…"
                        />
                        <select
                            className="select"
                            aria-label="Filter divisi"
                            value={division}
                            onChange={(event) =>
                                setDivision(event.target.value)
                            }
                        >
                            <option value="">Semua divisi</option>
                            {divisions.map((name) => (
                                <option key={name} value={name}>
                                    {name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="select"
                            aria-label="Filter role jabatan"
                            value={role}
                            onChange={(event) => setRole(event.target.value)}
                        >
                            <option value="">Semua role</option>
                            {jobRoles.map((jobRole) => (
                                <option key={jobRole.id} value={jobRole.name}>
                                    {jobRole.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="select"
                            aria-label="Filter status aktif"
                            value={active}
                            onChange={(event) => setActive(event.target.value)}
                        >
                            <option value="">Semua status</option>
                            <option value="1">Aktif</option>
                            <option value="0">Nonaktif</option>
                        </select>
                    </div>

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">NIP / Nama</th>
                                    <th scope="col">Divisi / Jabatan</th>
                                    <th scope="col">Grade</th>
                                    <th scope="col">Skema</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagination.paged.map((employee) => (
                                    <tr key={employee.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {employee.full_name}
                                            </p>
                                            <p className="t-muted font-mono text-[11px]">
                                                {employee.nip} · PIN{' '}
                                                {employee.fingerprint_pin}
                                            </p>
                                        </td>
                                        <td>
                                            <p className="t-body">
                                                {employee.job_role ?? '—'}
                                            </p>
                                            <p className="t-muted text-[11px]">
                                                {employee.division ?? '—'} ·{' '}
                                                {employee.position_level ?? '—'}
                                            </p>
                                        </td>
                                        <td>
                                            <span className="t-body">
                                                {employee.salary_level ?? '—'}
                                            </span>
                                            {employee.salary_histories.length >
                                                0 && (
                                                <details className="mt-1 text-[11px]">
                                                    <summary className="t-brand cursor-pointer">
                                                        Riwayat
                                                    </summary>
                                                    {employee.salary_histories.map(
                                                        (history) => (
                                                            <p
                                                                key={`${history.effective_date}-${history.salary_level}`}
                                                                className="t-muted break-words"
                                                            >
                                                                {
                                                                    history.effective_date
                                                                }
                                                                :{' '}
                                                                {
                                                                    history.salary_level
                                                                }{' '}
                                                                (
                                                                {
                                                                    history.employment_status
                                                                }
                                                                )
                                                            </p>
                                                        ),
                                                    )}
                                                </details>
                                            )}
                                        </td>
                                        <td>
                                            <span className="chip chip-brand">
                                                {employee.pay_scheme}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex flex-col items-start gap-1">
                                                <span
                                                    className={`chip ${
                                                        employee.is_active
                                                            ? 'chip-ok'
                                                            : 'chip-neutral'
                                                    }`}
                                                >
                                                    {employee.employment_status}
                                                </span>
                                                <span
                                                    className={`status ${
                                                        employee.is_active
                                                            ? 'status-ok'
                                                            : 'status-muted'
                                                    }`}
                                                >
                                                    <span className="dot" />
                                                    {employee.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="text-right">
                                            {canManage && (
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            startEdit(employee)
                                                        }
                                                    >
                                                        Ubah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        style={{
                                                            color: 'var(--bad)',
                                                        }}
                                                        onClick={() =>
                                                            setDeactivating(
                                                                employee,
                                                            )
                                                        }
                                                    >
                                                        Nonaktifkan
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {employees.length === 0 && (
                                    <tr>
                                        <td colSpan={6}>
                                            <EmptyState
                                                icon={Users}
                                                title="Belum ada pegawai"
                                                description="Pegawai yang ditambahkan akan tampil di sini beserta jenjang dan skema bayarnya."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={pagination.page}
                        pageCount={pagination.pageCount}
                        total={pagination.total}
                        perPage={pagination.perPage}
                        start={pagination.start}
                        onPageChange={pagination.setPage}
                        onPerPageChange={pagination.setPerPage}
                        label="pegawai"
                    />
                </section>
            </div>

            {canManage && (
                <FormDialog
                    open={formOpen}
                    title={editing ? 'Ubah Pegawai' : 'Tambah Pegawai'}
                    description="Data induk kepegawaian dan skema bayar."
                    submitLabel={editing ? 'Simpan perubahan' : 'Simpan'}
                    processing={processing}
                    size="lg"
                    onClose={closeForm}
                    onSubmit={submit}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="NIP"
                            htmlFor="nip"
                            error={errors.nip}
                            className="sm:col-span-2"
                        >
                            <input
                                id="nip"
                                className="input"
                                value={data.nip}
                                aria-invalid={!!errors.nip}
                                aria-describedby={
                                    errors.nip ? 'nip-error' : undefined
                                }
                                onChange={(e) => setData('nip', e.target.value)}
                            />
                        </Field>

                        <Field
                            label="Nama Lengkap"
                            htmlFor="full_name"
                            error={errors.full_name}
                            className="sm:col-span-2"
                        >
                            <input
                                id="full_name"
                                className="input"
                                value={data.full_name}
                                aria-invalid={!!errors.full_name}
                                aria-describedby={
                                    errors.full_name
                                        ? 'full_name-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    setData('full_name', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="PIN Fingerprint"
                            htmlFor="fingerprint_pin"
                            error={errors.fingerprint_pin}
                            className="sm:col-span-2"
                        >
                            <input
                                id="fingerprint_pin"
                                className="input"
                                value={data.fingerprint_pin}
                                aria-invalid={!!errors.fingerprint_pin}
                                aria-describedby={
                                    errors.fingerprint_pin
                                        ? 'fingerprint_pin-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    setData('fingerprint_pin', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Jabatan"
                            htmlFor="job_role_id"
                            error={errors.job_role_id}
                            className="sm:col-span-2"
                        >
                            <select
                                id="job_role_id"
                                className="select"
                                value={data.job_role_id}
                                aria-invalid={!!errors.job_role_id}
                                aria-describedby={
                                    errors.job_role_id
                                        ? 'job_role_id-error'
                                        : undefined
                                }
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
                            htmlFor="work_schedule_id"
                            error={errors.work_schedule_id}
                            className="sm:col-span-2"
                        >
                            <select
                                id="work_schedule_id"
                                className="select"
                                value={data.work_schedule_id}
                                aria-invalid={!!errors.work_schedule_id}
                                aria-describedby={
                                    errors.work_schedule_id
                                        ? 'work_schedule_id-error'
                                        : undefined
                                }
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
                            htmlFor="salary_level_id"
                            error={errors.salary_level_id}
                            className="sm:col-span-2"
                        >
                            <select
                                id="salary_level_id"
                                className="select"
                                value={data.salary_level_id}
                                aria-invalid={!!errors.salary_level_id}
                                aria-describedby={
                                    errors.salary_level_id
                                        ? 'salary_level_id-error'
                                        : undefined
                                }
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

                        <Field
                            label="Status"
                            htmlFor="employment_status"
                            error={errors.employment_status}
                        >
                            <select
                                id="employment_status"
                                className="select"
                                value={data.employment_status}
                                aria-invalid={!!errors.employment_status}
                                aria-describedby={
                                    errors.employment_status
                                        ? 'employment_status-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    setData('employment_status', e.target.value)
                                }
                            >
                                <option value="TRAINING">Training</option>
                                <option value="UJICOBA">Ujicoba</option>
                                <option value="LANJUTAN">Lanjutan</option>
                            </select>
                        </Field>

                        <Field
                            label="Skema Bayar"
                            htmlFor="pay_scheme"
                            error={errors.pay_scheme}
                        >
                            <select
                                id="pay_scheme"
                                className="select"
                                value={data.pay_scheme}
                                aria-invalid={!!errors.pay_scheme}
                                aria-describedby={
                                    errors.pay_scheme
                                        ? 'pay_scheme-error'
                                        : undefined
                                }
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

                        <Field
                            label="Tanggal Masuk"
                            htmlFor="hire_date"
                            error={errors.hire_date}
                            className="sm:col-span-2"
                        >
                            <input
                                id="hire_date"
                                type="date"
                                className="input"
                                value={data.hire_date}
                                aria-invalid={!!errors.hire_date}
                                aria-describedby={
                                    errors.hire_date
                                        ? 'hire_date-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    setData('hire_date', e.target.value)
                                }
                            />
                        </Field>
                    </div>
                </FormDialog>
            )}

            <ConfirmDialog
                open={deactivating !== null}
                title="Nonaktifkan pegawai?"
                description={
                    deactivating
                        ? `${deactivating.full_name} tidak akan muncul pada daftar pegawai aktif.`
                        : undefined
                }
                confirmLabel="Nonaktifkan"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeactivate}
                onClose={() => setDeactivating(null)}
            />
        </AuthenticatedLayout>
    );
}
