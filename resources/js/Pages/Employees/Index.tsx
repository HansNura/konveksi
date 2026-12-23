import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import EmployeeDetailDrawer from './Partials/EmployeeDetailDrawer';
import { today } from '@/lib/date';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Briefcase,
    Eye,
    Info,
    Pencil,
    Plus,
    UserCheck,
    UserRound,
    Users,
    UserX,
    Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Option = {
    id: number;
    name: string;
    code?: string;
    division?: { name: string };
    position_level?: string;
    level_type?: string;
    standard_in_time?: string;
    standard_out_time?: string;
    grace_period_minutes?: number;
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

const formatRupiah = (value: string): string => {
    if (value.trim() === '') return '—';

    const numeric = Number(value);

    if (Number.isNaN(numeric)) return '—';

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(numeric);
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
    initialFilters,
}: {
    employees: EmployeeRow[];
    jobRoles: Option[];
    salaryLevels: Option[];
    workSchedules: Option[];
    canManage: boolean;
    initialFilters?: {
        division?: string;
        role?: string;
    };
}) {
    const [editing, setEditing] = useState<number | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [formError, setFormError] = useState<string[]>([]);
    const [deactivating, setDeactivating] = useState<EmployeeRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [detailEmployee, setDetailEmployee] = useState<EmployeeRow | null>(
        null,
    );
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [query, setQuery] = useState('');
    const [division, setDivision] = useState(initialFilters?.division ?? '');
    const [role, setRole] = useState(initialFilters?.role ?? '');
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
    const jobRoleOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Pilih jabatan',
                description: 'Belum ditentukan',
            },
            ...jobRoles.map((jobRole) => ({
                value: String(jobRole.id),
                label: jobRole.name,
                description: jobRole.division?.name
                    ? `Divisi ${jobRole.division.name}`
                    : 'Tanpa divisi',
                meta: jobRole.position_level === 'PJ_SPV' ? 'PJ/SPV' : 'Staf',
                group: jobRole.division?.name ?? 'Tanpa divisi',
            })),
        ],
        [jobRoles],
    );
    const salaryLevelOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Pilih grade',
                description: 'Belum ditentukan',
            },
            ...salaryLevels.map((level) => ({
                value: String(level.id),
                label: level.name,
                description: level.code ? `Kode ${level.code}` : undefined,
                meta: level.level_type === 'STAGE' ? 'Stage' : 'Grade',
                group: level.level_type === 'STAGE' ? 'Stage' : 'Grade',
            })),
        ],
        [salaryLevels],
    );
    const workScheduleOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Pilih jadwal',
                description: 'Belum ditentukan',
            },
            ...workSchedules.map((schedule) => ({
                value: String(schedule.id),
                label: schedule.name,
                description:
                    schedule.standard_in_time && schedule.standard_out_time
                        ? `Jam ${schedule.standard_in_time}–${schedule.standard_out_time}`
                        : undefined,
                meta:
                    schedule.grace_period_minutes !== undefined
                        ? `+${schedule.grace_period_minutes} mnt`
                        : undefined,
            })),
        ],
        [workSchedules],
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
    const activeAdvancedFilters = [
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
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (division) {
        filterChips.push({
            key: 'division',
            label: `Divisi: ${division}`,
            tone: 'violet',
            onClear: () => setDivision(''),
        });
    }
    if (role) {
        filterChips.push({
            key: 'role',
            label: `Role: ${role}`,
            tone: 'info',
            onClear: () => setRole(''),
        });
    }
    if (active) {
        filterChips.push({
            key: 'active',
            label: `Status: ${active === '1' ? 'Aktif' : 'Nonaktif'}`,
            tone: 'ok',
            onClear: () => setActive(''),
        });
    }
    if (scheme) {
        filterChips.push({
            key: 'scheme',
            label: `Skema: ${scheme}`,
            tone: 'brand',
            onClear: () => setScheme(''),
        });
    }
    if (employment) {
        filterChips.push({
            key: 'employment',
            label: `Status kerja: ${employment}`,
            tone: 'info',
            onClear: () => setEmployment(''),
        });
    }
    if (level) {
        filterChips.push({
            key: 'level',
            label: `Grade: ${level}`,
            tone: 'violet',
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

    const resetAdvancedFilters = () => {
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
        setFormError([]);
        reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const problems: string[] = [];

        if (!data.nip.trim()) {
            problems.push('Isi NIP pegawai, misalnya EMP-012.');
        }
        if (!data.full_name.trim()) {
            problems.push('Isi nama lengkap sesuai dokumen kepegawaian.');
        }
        if (!data.fingerprint_pin.trim()) {
            problems.push(
                'Isi PIN fingerprint agar mesin presensi mengenali pegawai ini.',
            );
        }
        if (!data.job_role_id) {
            problems.push(
                'Pilih jabatan agar pegawai masuk struktur organisasi.',
            );
        }
        if (!data.work_schedule_id) {
            problems.push('Pilih jadwal kerja sebagai acuan jam presensi.');
        }
        if (!data.salary_level_id) {
            problems.push('Pilih grade agar nominal gaji punya acuan.');
        }
        if (!data.hire_date) {
            problems.push('Tentukan tanggal masuk pegawai.');
        }
        if (
            data.termination_date &&
            data.hire_date &&
            data.termination_date < data.hire_date
        ) {
            problems.push(
                'Tanggal keluar tidak boleh sebelum tanggal masuk. Perbaiki salah satu tanggal.',
            );
        }
        if (
            data.individual_base_salary.trim() !== '' &&
            Number(data.individual_base_salary) < 0
        ) {
            problems.push('Gaji pokok individu tidak boleh negatif.');
        }
        if (data.daily_rate.trim() !== '' && Number(data.daily_rate) < 0) {
            problems.push('Tarif harian tidak boleh negatif.');
        }

        if (problems.length > 0) {
            setFormError(problems);

            return;
        }

        setFormError([]);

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
        setFormError([]);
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
        setFormError([]);
        reset();
        setFormOpen(true);
    };

    const editingEmployee = useMemo(
        () =>
            editing
                ? (employees.find((employee) => employee.id === editing) ??
                  null)
                : null,
        [editing, employees],
    );
    const selectedRole = jobRoles.find(
        (role) => String(role.id) === data.job_role_id,
    );
    const selectedGradeName =
        salaryLevels.find((level) => String(level.id) === data.salary_level_id)
            ?.name ?? null;
    const schemeHint =
        data.pay_scheme === 'BULANAN'
            ? 'Gaji tetap per bulan. Potongan dihitung dari poin presensi.'
            : data.pay_scheme === 'HARIAN'
              ? 'Upah dihitung per hari hadir, bukan per bulan.'
              : data.pay_scheme === 'BORONGAN'
                ? 'Upah dihitung dari hasil pekerjaan (SPK), bukan nominal tetap.'
                : 'Gabungan gaji tetap, harian, dan hasil borongan.';
    const baseSalaryHint =
        data.pay_scheme === 'BULANAN' || data.pay_scheme === 'CAMPURAN'
            ? 'Kosongkan untuk memakai nominal standar grade.'
            : 'Tidak dipakai pada skema ini. Isi hanya bila tetap ada gaji pokok.';
    const dailyRateHint =
        data.pay_scheme === 'HARIAN' || data.pay_scheme === 'CAMPURAN'
            ? 'Tarif per hari hadir. Kosongkan bila memakai standar grade.'
            : 'Tidak dipakai pada skema ini. Isi hanya bila ada upah harian.';
    const schemeNominal =
        data.pay_scheme === 'BULANAN'
            ? formatRupiah(data.individual_base_salary)
            : data.pay_scheme === 'HARIAN'
              ? `${formatRupiah(data.daily_rate)} / hari`
              : data.pay_scheme === 'CAMPURAN'
                ? `${formatRupiah(data.individual_base_salary)} + ${formatRupiah(
                      data.daily_rate,
                  )} / hari`
                : 'Sesuai hasil borongan';
    const summaryErrors = [...formError, ...Object.values(errors)];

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
                        hint="pegawai terdaftar"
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
                        hint="tingkat PJ / SPV"
                    />
                    <StatCard
                        label="Divisi"
                        value={<CountUp value={divisions.length} />}
                        icon={Briefcase}
                        tone="violet"
                        hint="divisi terdaftar"
                    />
                </KpiGrid>

                {divisionChart.length > 0 && (
                    <ChartCard
                        title="Headcount per Divisi"
                        description="Distribusi pegawai aktif dan nonaktif."
                    >
                        <ChartBars data={divisionChart} height={170} />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Pegawai"
                    description="Saring daftar pegawai berdasarkan divisi, role, dan status."
                    summary={`${filtered.length} dari ${employees.length} pegawai`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh pegawai terdaftar."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama, NIP, PIN…"
                            label="Cari pegawai"
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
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
                                options={[
                                    'TRAINING',
                                    'UJICOBA',
                                    'LANJUTAN',
                                ].map((value) => ({ value, label: value }))}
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
                        </>
                    }
                />

                <TableCard
                    title="Daftar Pegawai"
                    description={`${filtered.length} dari ${employees.length} pegawai`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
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
                    }
                >
                    <div className="table-wrap">
                        <table className="data table-refined">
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
                                {pagination.paged.map((employee) => {
                                    const selected =
                                        detailEmployee?.id === employee.id ||
                                        openRowId === employee.id;

                                    return (
                                        <tr
                                            key={employee.id}
                                            onClick={() =>
                                                setDetailEmployee(employee)
                                            }
                                            className={`cursor-pointer ${
                                                selected ? 'is-selected' : ''
                                            }`}
                                        >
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
                                                    {employee.division ?? '—'}{' '}
                                                    ·{' '}
                                                    {employee.position_level ??
                                                        '—'}
                                                </p>
                                            </td>
                                            <td>
                                                <span className="t-body">
                                                    {employee.salary_level ??
                                                        '—'}
                                                </span>
                                                {employee.salary_histories
                                                    .length > 0 && (
                                                    <details
                                                        className="mt-1 text-[11px]"
                                                        onClick={(event) =>
                                                            event.stopPropagation()
                                                        }
                                                    >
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
                                                        {
                                                            employee.employment_status
                                                        }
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
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi pegawai ${employee.full_name}`}
                                                    headerMeta={employee.nip}
                                                    onOpenChange={(open) =>
                                                        setOpenRowId(
                                                            (current) =>
                                                                open
                                                                    ? employee.id
                                                                    : current ===
                                                                        employee.id
                                                                      ? null
                                                                      : current,
                                                        )
                                                    }
                                                    items={[
                                                        {
                                                            key: 'detail',
                                                            label: 'Detail',
                                                            icon: (
                                                                <Eye className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--info-bg)] text-[var(--info)]',
                                                            onClick: () =>
                                                                setDetailEmployee(
                                                                    employee,
                                                                ),
                                                        },
                                                        ...(canManage
                                                            ? [
                                                                  {
                                                                      key: 'edit',
                                                                      label: 'Ubah',
                                                                      icon: (
                                                                          <Pencil className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                      onClick:
                                                                          () =>
                                                                              startEdit(
                                                                                  employee,
                                                                              ),
                                                                  },
                                                                  employee.is_active
                                                                      ? {
                                                                            key: 'deactivate',
                                                                            label: 'Nonaktifkan',
                                                                            icon: (
                                                                                <UserX className="h-3.5 w-3.5" />
                                                                            ),
                                                                            iconClass:
                                                                                'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                            tone: 'danger' as const,
                                                                            dividerBefore: true,
                                                                            onClick:
                                                                                () =>
                                                                                    setDeactivating(
                                                                                        employee,
                                                                                    ),
                                                                        }
                                                                      : {
                                                                            key: 'activate',
                                                                            label: 'Aktifkan',
                                                                            icon: (
                                                                                <UserCheck className="h-3.5 w-3.5" />
                                                                            ),
                                                                            iconClass:
                                                                                'bg-[var(--ok-bg)] text-[var(--ok)]',
                                                                            dividerBefore: true,
                                                                            onClick:
                                                                                () =>
                                                                                    reactivate(
                                                                                        employee,
                                                                                    ),
                                                                        },
                                                              ]
                                                            : []),
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}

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
                </TableCard>
            </div>

            {canManage && (
                <FormDialog
                    open={formOpen}
                    size="form"
                    title={
                        editing
                            ? 'Form Ubah Data Pegawai'
                            : 'Form Tambah Pegawai'
                    }
                    description={
                        editing
                            ? 'Perbarui identitas, penempatan, dan skema bayar. Riwayat jenjang yang sudah tercatat tetap tersimpan.'
                            : 'Lengkapi data induk pegawai agar presensi, grade, dan payroll bisa dihitung otomatis.'
                    }
                    submitLabel={
                        editing ? 'Simpan Perubahan' : 'Simpan Pegawai'
                    }
                    processing={processing}
                    onClose={closeForm}
                    onSubmit={submit}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <Wallet className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    {data.pay_scheme}
                                </span>
                                <span className="t-strong num block max-w-[11rem] truncate text-xs font-bold">
                                    {schemeNominal}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        editing && editingEmployee ? (
                            <span className="flex items-center gap-1.5">
                                <UserRound className="h-3.5 w-3.5 shrink-0" />
                                Pegawai:{' '}
                                <strong className="t-strong">
                                    {editingEmployee.full_name}
                                </strong>
                                {` (${editingEmployee.nip})`} · Grade{' '}
                                <strong className="t-strong">
                                    {selectedGradeName ?? '—'}
                                </strong>
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5">
                                <UserRound className="h-3.5 w-3.5 shrink-0" />
                                Data baru akan tercatat sebagai riwayat jenjang
                                pertama pegawai.
                            </span>
                        )
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={summaryErrors}
                            title="Data pegawai belum dapat disimpan"
                            description="Perbaiki isian yang ditandai, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Ikuti lima langkah berikut. Bagian bertanda * wajib diisi; nominal dan riwayat hanya perlu diisi bila relevan."
                            steps={[
                                {
                                    title: 'Isi identitas pegawai',
                                    description:
                                        'NIP dan PIN fingerprint dipakai mesin presensi serta slip gaji, jadi harus unik.',
                                },
                                {
                                    title: 'Tentukan penempatan & grade',
                                    description:
                                        'Jabatan menentukan divisi, grade menentukan nominal gaji standar.',
                                },
                                {
                                    title: 'Pilih skema bayar & nominal',
                                    description:
                                        'Nominal individu menimpa standar grade; kosongkan bila memakai standar.',
                                },
                                {
                                    title: 'Lengkapi periode kerja',
                                    description:
                                        'Tanggal masuk menjadi acuan masa kerja dan perhitungan hari aktif.',
                                },
                                {
                                    title: 'Konfirmasi status & perubahan',
                                    description:
                                        'Perubahan grade/status dicatat sebagai riwayat beserta tanggal efektifnya.',
                                },
                            ]}
                            note="Poin presensi, potongan, dan payroll dihitung server dari grade serta riwayat yang berlaku pada periode tersebut."
                        />

                        <FormSection
                            step={1}
                            title="Identitas"
                            description="Isi data yang tercetak pada dokumen kepegawaian agar presensi mengenali pegawai."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="NIP"
                                    htmlFor="nip"
                                    error={errors.nip}
                                    required
                                    hint="Nomor induk pegawai, maks 30 karakter. Harus unik."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="nip"
                                        className="input"
                                        placeholder="cth. EMP-012"
                                        value={data.nip}
                                        aria-invalid={!!errors.nip}
                                        aria-describedby={
                                            errors.nip ? 'nip-error' : undefined
                                        }
                                        onChange={(e) =>
                                            setData('nip', e.target.value)
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Nama Lengkap"
                                    htmlFor="full_name"
                                    error={errors.full_name}
                                    required
                                    hint="Sesuai KTP atau dokumen kepegawaian."
                                    className="md:col-span-8"
                                >
                                    <input
                                        id="full_name"
                                        className="input"
                                        placeholder="cth. Budi Santoso"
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
                                    required
                                    hint="Nomor PIN di mesin presensi, maks 20 karakter. Harus unik."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="fingerprint_pin"
                                        className="input num"
                                        placeholder="cth. 1024"
                                        value={data.fingerprint_pin}
                                        aria-invalid={!!errors.fingerprint_pin}
                                        aria-describedby={
                                            errors.fingerprint_pin
                                                ? 'fingerprint_pin-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            setData(
                                                'fingerprint_pin',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Nomor Telepon"
                                    htmlFor="phone"
                                    error={errors.phone}
                                    optional
                                    hint="Kontak darurat, maks 20 karakter."
                                    className="md:col-span-8"
                                >
                                    <input
                                        id="phone"
                                        className="input"
                                        placeholder="cth. 0812 3456 7890"
                                        value={data.phone}
                                        onChange={(e) =>
                                            setData('phone', e.target.value)
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Penempatan & Grade"
                            description="Tentukan jabatan, jadwal kerja, dan grade agar presensi serta gaji punya acuan."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Jabatan"
                                    htmlFor="job_role_id"
                                    error={errors.job_role_id}
                                    required
                                    hint={
                                        selectedRole?.division?.name
                                            ? `Divisi: ${selectedRole.division.name} · Tingkat: ${
                                                  selectedRole.position_level ===
                                                  'PJ_SPV'
                                                      ? 'PJ/SPV'
                                                      : 'Staf'
                                              }`
                                            : 'Divisi dan tingkat mengikuti jabatan yang dipilih.'
                                    }
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="job_role_id"
                                        value={data.job_role_id}
                                        onChange={(value) =>
                                            setData('job_role_id', value)
                                        }
                                        options={jobRoleOptions}
                                        placeholder="Pilih jabatan"
                                        searchPlaceholder="Cari nama jabatan atau divisi…"
                                        emptyMessage="Jabatan tidak ditemukan"
                                        invalid={!!errors.job_role_id}
                                        describedBy={
                                            errors.job_role_id
                                                ? 'job_role_id-error'
                                                : undefined
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Jenjang / Grade"
                                    htmlFor="salary_level_id"
                                    error={errors.salary_level_id}
                                    required
                                    hint="Menentukan nominal gaji standar. Gaji individu bisa menimpa standar ini."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="salary_level_id"
                                        value={data.salary_level_id}
                                        onChange={(value) =>
                                            setData('salary_level_id', value)
                                        }
                                        options={salaryLevelOptions}
                                        placeholder="Pilih grade"
                                        searchPlaceholder="Cari nama atau kode grade…"
                                        emptyMessage="Grade tidak ditemukan"
                                        invalid={!!errors.salary_level_id}
                                        describedBy={
                                            errors.salary_level_id
                                                ? 'salary_level_id-error'
                                                : undefined
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Jadwal Kerja"
                                    htmlFor="work_schedule_id"
                                    error={errors.work_schedule_id}
                                    required
                                    hint="Acuan jam masuk, jam pulang, dan toleransi telat di presensi."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="work_schedule_id"
                                        value={data.work_schedule_id}
                                        onChange={(value) =>
                                            setData('work_schedule_id', value)
                                        }
                                        options={workScheduleOptions}
                                        placeholder="Pilih jadwal"
                                        searchPlaceholder="Cari nama jadwal kerja…"
                                        emptyMessage="Jadwal kerja tidak ditemukan"
                                        invalid={!!errors.work_schedule_id}
                                        describedBy={
                                            errors.work_schedule_id
                                                ? 'work_schedule_id-error'
                                                : undefined
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Status Kerja"
                                    htmlFor="employment_status"
                                    error={errors.employment_status}
                                    required
                                    hint="Training dan ujicoba memakai skema pengupahan awal; lanjutan memakai ketentuan tetap."
                                    className="md:col-span-6"
                                >
                                    <select
                                        id="employment_status"
                                        className="select"
                                        value={data.employment_status}
                                        aria-invalid={
                                            !!errors.employment_status
                                        }
                                        aria-describedby={
                                            errors.employment_status
                                                ? 'employment_status-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            setData(
                                                'employment_status',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="TRAINING">
                                            Training
                                        </option>
                                        <option value="UJICOBA">Ujicoba</option>
                                        <option value="LANJUTAN">
                                            Lanjutan
                                        </option>
                                    </select>
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Skema Bayar & Nominal"
                            description="Pilih cara pegawai dibayar, lalu isi nominal hanya bila berbeda dari standar grade."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Skema Bayar"
                                    htmlFor="pay_scheme"
                                    error={errors.pay_scheme}
                                    required
                                    hint={schemeHint}
                                    className="md:col-span-4"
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
                                            setData(
                                                'pay_scheme',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="BULANAN">Bulanan</option>
                                        <option value="HARIAN">Harian</option>
                                        <option value="BORONGAN">
                                            Borongan
                                        </option>
                                        <option value="CAMPURAN">
                                            Campuran
                                        </option>
                                    </select>
                                </Field>

                                <Field
                                    label="Gaji Pokok Individu"
                                    htmlFor="individual_base_salary"
                                    error={errors.individual_base_salary}
                                    optional
                                    hint={baseSalaryHint}
                                    className="md:col-span-4"
                                >
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                        <span className="t-muted shrink-0 text-[11px] font-semibold">
                                            Rp
                                        </span>
                                        <input
                                            id="individual_base_salary"
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            placeholder="Kosongkan bila standar"
                                            value={data.individual_base_salary}
                                            aria-invalid={
                                                !!errors.individual_base_salary
                                            }
                                            aria-describedby={
                                                errors.individual_base_salary
                                                    ? 'individual_base_salary-error'
                                                    : undefined
                                            }
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none placeholder:font-normal placeholder:text-[var(--text-3)]"
                                            onChange={(e) =>
                                                setData(
                                                    'individual_base_salary',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </Field>

                                <Field
                                    label="Tarif Harian"
                                    htmlFor="daily_rate"
                                    error={errors.daily_rate}
                                    optional
                                    hint={dailyRateHint}
                                    className="md:col-span-4"
                                >
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                        <span className="t-muted shrink-0 text-[11px] font-semibold">
                                            Rp
                                        </span>
                                        <input
                                            id="daily_rate"
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            placeholder="Kosongkan bila standar"
                                            value={data.daily_rate}
                                            aria-invalid={!!errors.daily_rate}
                                            aria-describedby={
                                                errors.daily_rate
                                                    ? 'daily_rate-error'
                                                    : undefined
                                            }
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none placeholder:font-normal placeholder:text-[var(--text-3)]"
                                            onChange={(e) =>
                                                setData(
                                                    'daily_rate',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </Field>
                            </div>

                            <p className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px]">
                                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>
                                    Ringkasan skema saat ini:{' '}
                                    <strong className="t-strong">
                                        {data.pay_scheme}
                                    </strong>{' '}
                                    · {schemeNominal}. Nominal final tetap
                                    dihitung payroll dari grade, absensi, dan
                                    hasil borongan.
                                </span>
                            </p>
                        </FormSection>

                        <FormSection
                            step={4}
                            title="Periode Kerja"
                            description="Tentukan kapan pegawai mulai dan berhenti bekerja agar masa kerja terhitung benar."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Tanggal Masuk"
                                    error={errors.hire_date}
                                    required
                                    hint="Acuan riwayat jenjang dan perhitungan masa kerja."
                                    className="md:col-span-6"
                                >
                                    <DatePicker
                                        label="Tanggal Masuk"
                                        value={data.hire_date}
                                        onChange={(value) =>
                                            setData('hire_date', value)
                                        }
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>

                                <Field
                                    label="Tanggal Keluar"
                                    error={errors.termination_date}
                                    optional
                                    hint="Isi saat pegawai berhenti. Tidak boleh sebelum tanggal masuk; kosongkan bila masih aktif."
                                    className="md:col-span-6"
                                >
                                    <DatePicker
                                        label="Tanggal Keluar"
                                        value={data.termination_date}
                                        onChange={(value) =>
                                            setData('termination_date', value)
                                        }
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={5}
                            title="Perubahan & Status"
                            description="Catat dasar perubahan jenjang dan tentukan apakah pegawai masih dihitung aktif."
                            accent
                        >
                            {editing ? (
                                <div className="grid gap-4 md:grid-cols-12">
                                    <Field
                                        label="Tanggal Efektif Perubahan"
                                        error={errors.effective_date}
                                        optional
                                        hint="Tanggal perubahan grade/status mulai berlaku. Kosongkan untuk memakai tanggal hari ini."
                                        className="md:col-span-6"
                                    >
                                        <DatePicker
                                            label="Tanggal Efektif Perubahan"
                                            value={data.effective_date}
                                            onChange={(value) =>
                                                setData('effective_date', value)
                                            }
                                            fullWidth
                                            showLabel={false}
                                        />
                                    </Field>

                                    <Field
                                        label="Catatan Perubahan"
                                        htmlFor="notes"
                                        error={errors.notes}
                                        optional
                                        hint="Contoh: kenaikan grade setelah ujicoba 3 bulan."
                                        className="md:col-span-6"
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
                                </div>
                            ) : (
                                <p className="t-muted mb-4 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11px]">
                                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    <span>
                                        Riwayat jenjang pertama otomatis memakai
                                        tanggal masuk. Tanggal efektif hanya
                                        diminta saat mengubah data pegawai.
                                    </span>
                                </p>
                            )}

                            <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                                <input
                                    type="checkbox"
                                    className="mt-0.5"
                                    checked={data.is_active}
                                    onChange={(e) =>
                                        setData('is_active', e.target.checked)
                                    }
                                />
                                <span>
                                    <span className="t-strong block font-semibold">
                                        Pegawai aktif
                                    </span>
                                    <span className="t-muted block text-[11px]">
                                        Nonaktif menyembunyikan pegawai dari
                                        daftar aktif dan form presensi, tetapi
                                        riwayat presensi serta payroll tetap
                                        tersimpan. Aktifkan kembali lewat tombol
                                        Aktifkan di tabel.
                                    </span>
                                </span>
                            </label>
                        </FormSection>
                    </div>
                </FormDialog>
            )}

            {detailEmployee && (
                <EmployeeDetailDrawer
                    employee={detailEmployee}
                    workSchedules={workSchedules}
                    canManage={canManage}
                    onClose={() => setDetailEmployee(null)}
                    onEdit={(employee) => {
                        setDetailEmployee(null);
                        startEdit(employee);
                    }}
                />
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
