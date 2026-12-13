import ChartBars from '@/Components/ui/ChartBars';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { Briefcase, Plus, UserCheck, Users } from 'lucide-react';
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
    termination_date?: string;
    phone?: string;
    work_schedule_id?: number;
    individual_base_salary?: number;
    daily_rate?: number;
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
    termination_date: '',
    individual_base_salary: '',
    daily_rate: '',
    effective_date: today(),
    notes: '',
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
    const [scheme, setScheme] = useState('');
    const [employment, setEmployment] = useState('');
    const [level, setLevel] = useState('');
    const { data, setData, post, put, processing, errors, reset } =
        useForm(empty);

    const debouncedQuery = useDebouncedValue(query);
    const divisions = useMemo(
        () =>
            [...new Set(employees.map((employee) => employee.division))]
                .filter((value): value is string => Boolean(value))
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
            if (scheme && employee.pay_scheme !== scheme) return false;
            if (employment && employee.employment_status !== employment) {
                return false;
            }
            if (level && employee.salary_level !== level) return false;

            return true;
        });
    }, [
        employees,
        debouncedQuery,
        division,
        role,
        active,
        scheme,
        employment,
        level,
    ]);
    const pagination = usePagination(filtered);
    const activeCount = employees.filter(
        (employee) => employee.is_active,
    ).length;
    const supervisorCount = employees.filter(
        (employee) => employee.position_level === 'PJ_SPV',
    ).length;
    const divisionChart = divisions.map((divisionName) => ({
        label: divisionName,
        values: [
            {
                value: employees.filter(
                    (employee) => employee.division === divisionName,
                ).length,
                kind: 'brand' as const,
            },
        ],
    }));
    const activeFilters = [
        query.trim(),
        division,
        role,
        active,
        scheme,
        employment,
        level,
    ].filter(Boolean).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (division) {
        filterChips.push({
            key: 'division',
            label: `Divisi: ${division}`,
            onClear: () => setDivision(''),
        });
    }
    if (role) {
        filterChips.push({
            key: 'role',
            label: `Role: ${role}`,
            onClear: () => setRole(''),
        });
    }
    if (active) {
        filterChips.push({
            key: 'active',
            label: `Status: ${active === '1' ? 'Aktif' : 'Nonaktif'}`,
            onClear: () => setActive(''),
        });
    }
    if (scheme) {
        filterChips.push({
            key: 'scheme',
            label: `Skema: ${scheme}`,
            onClear: () => setScheme(''),
        });
    }
    if (employment) {
        filterChips.push({
            key: 'employment',
            label: `Status kerja: ${employment}`,
            onClear: () => setEmployment(''),
        });
    }
    if (level) {
        filterChips.push({
            key: 'level',
            label: `Grade: ${level}`,
            onClear: () => setLevel(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setDivision('');
        setRole('');
        setActive('');
        setScheme('');
        setEmployment('');
        setLevel('');
    };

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
        setEditing(employee.id);
        setData({
            nip: employee.nip,
            fingerprint_pin: employee.fingerprint_pin,
            full_name: employee.full_name,
            phone: employee.phone ?? '',
            job_role_id: String(role?.id ?? ''),
            work_schedule_id: String(employee.work_schedule_id ?? ''),
            salary_level_id: String(level?.id ?? ''),
            employment_status: employee.employment_status,
            pay_scheme: employee.pay_scheme,
            hire_date: employee.hire_date,
            termination_date: employee.termination_date ?? '',
            individual_base_salary:
                employee.individual_base_salary !== null &&
                employee.individual_base_salary !== undefined
                    ? String(employee.individual_base_salary)
                    : '',
            daily_rate:
                employee.daily_rate !== null &&
                employee.daily_rate !== undefined
                    ? String(employee.daily_rate)
                    : '',
            effective_date: today(),
            notes: '',
            is_active: employee.is_active,
        });
        setFormOpen(true);
    };

    const reactivate = (employee: EmployeeRow) => {
        router.post(route('employees.restore', employee.id));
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
                <KpiGrid>
                    <StatCard
                        label="Total pegawai"
                        value={<CountUp value={employees.length} />}
                        icon={Users}
                        tone="brand"
                    />
                    <StatCard
                        label="Aktif"
                        value={<CountUp value={activeCount} />}
                        icon={UserCheck}
                        tone="ok"
                        hint={`${employees.length - activeCount} nonaktif`}
                    />
                    <StatCard
                        label="PJ / SPV"
                        value={<CountUp value={supervisorCount} />}
                        icon={Briefcase}
                        tone="info"
                    />
                    <StatCard
                        label="Divisi"
                        value={<CountUp value={divisions.length} />}
                        icon={Briefcase}
                        tone="violet"
                    />
                </KpiGrid>

                {divisionChart.length > 0 && (
                    <section className="card p-5 sm:p-6">
                        <div className="mb-3">
                            <h2 className="display t-strong text-base font-bold">
                                Headcount per Divisi
                            </h2>
                            <p className="t-muted mt-0.5 text-xs">
                                Distribusi pegawai aktif dan nonaktif.
                            </p>
                        </div>
                        <ChartBars data={divisionChart} height={170} />
                    </section>
                )}

                <FilterCard
                    title="Filter Pegawai"
                    description="Saring daftar pegawai berdasarkan divisi, role, dan status."
                    summary={`${filtered.length} dari ${employees.length} pegawai`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh pegawai terdaftar."
                >
                    <FilterBar
                        columns={5}
                        action={
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={activeFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama, NIP, PIN…"
                        />
                        <FilterSelect
                            label="Filter divisi"
                            value={division}
                            onChange={setDivision}
                            allLabel="Semua divisi"
                            options={divisions.map((name) => ({
                                value: name,
                                label: name,
                            }))}
                        />
                        <FilterSelect
                            label="Filter role jabatan"
                            value={role}
                            onChange={setRole}
                            allLabel="Semua role"
                            options={jobRoles.map((jobRole) => ({
                                value: jobRole.name,
                                label: jobRole.name,
                            }))}
                        />
                        <FilterSelect
                            label="Filter status aktif"
                            value={active}
                            onChange={setActive}
                            allLabel="Semua status"
                            options={[
                                { value: '1', label: 'Aktif' },
                                { value: '0', label: 'Nonaktif' },
                            ]}
                        />
                        <FilterSelect
                            label="Filter skema bayar"
                            value={scheme}
                            onChange={setScheme}
                            allLabel="Semua skema"
                            options={[
                                'BULANAN',
                                'HARIAN',
                                'BORONGAN',
                                'CAMPURAN',
                            ].map((value) => ({ value, label: value }))}
                        />
                        <FilterSelect
                            label="Filter status kerja"
                            value={employment}
                            onChange={setEmployment}
                            allLabel="Semua status kerja"
                            options={['TRAINING', 'UJICOBA', 'LANJUTAN'].map(
                                (value) => ({ value, label: value }),
                            )}
                        />
                        <FilterSelect
                            label="Filter grade"
                            value={level}
                            onChange={setLevel}
                            allLabel="Semua grade"
                            options={salaryLevels.map((salaryLevel) => ({
                                value: salaryLevel.name,
                                label: salaryLevel.name,
                            }))}
                        />
                    </FilterBar>
                </FilterCard>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Pegawai"
                        description={`${filtered.length} dari ${employees.length} pegawai`}
                    />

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
                                                    {employee.is_active ? (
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
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-xs"
                                                            style={{
                                                                color: 'var(--ok)',
                                                            }}
                                                            onClick={() =>
                                                                reactivate(
                                                                    employee,
                                                                )
                                                            }
                                                        >
                                                            Aktifkan
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {filtered.length === 0 && (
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
                            label="Nomor Telepon"
                            htmlFor="phone"
                            error={errors.phone}
                            className="sm:col-span-2"
                        >
                            <input
                                id="phone"
                                className="input"
                                value={data.phone}
                                onChange={(e) =>
                                    setData('phone', e.target.value)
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

                        <Field
                            label="Tanggal Keluar"
                            htmlFor="termination_date"
                            error={errors.termination_date}
                            className="sm:col-span-2"
                        >
                            <input
                                id="termination_date"
                                type="date"
                                className="input"
                                value={data.termination_date}
                                onChange={(e) =>
                                    setData('termination_date', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Gaji Pokok Individu"
                            htmlFor="individual_base_salary"
                            error={errors.individual_base_salary}
                        >
                            <input
                                id="individual_base_salary"
                                type="number"
                                min={0}
                                step="0.01"
                                className="input"
                                value={data.individual_base_salary}
                                onChange={(e) =>
                                    setData(
                                        'individual_base_salary',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Tarif Harian"
                            htmlFor="daily_rate"
                            error={errors.daily_rate}
                        >
                            <input
                                id="daily_rate"
                                type="number"
                                min={0}
                                step="0.01"
                                className="input"
                                value={data.daily_rate}
                                onChange={(e) =>
                                    setData('daily_rate', e.target.value)
                                }
                            />
                        </Field>

                        {editing && (
                            <>
                                <Field
                                    label="Tanggal Efektif Perubahan"
                                    htmlFor="effective_date"
                                    error={errors.effective_date}
                                >
                                    <input
                                        id="effective_date"
                                        type="date"
                                        className="input"
                                        value={data.effective_date}
                                        onChange={(e) =>
                                            setData(
                                                'effective_date',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Catatan Perubahan"
                                    htmlFor="notes"
                                    error={errors.notes}
                                >
                                    <input
                                        id="notes"
                                        className="input"
                                        value={data.notes}
                                        placeholder="Alasan perubahan jenjang/grade"
                                        onChange={(e) =>
                                            setData('notes', e.target.value)
                                        }
                                    />
                                </Field>
                            </>
                        )}

                        <label className="flex items-center gap-2 px-1 text-xs sm:col-span-2">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) =>
                                    setData('is_active', e.target.checked)
                                }
                            />
                            Pegawai aktif
                        </label>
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
