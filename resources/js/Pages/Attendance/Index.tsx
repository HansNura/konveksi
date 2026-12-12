import ChartBars from '@/Components/ui/ChartBars';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import TablePagination from '@/Components/ui/TablePagination';
import { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { shortDate } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { CalendarCheck, Clock, Search, Upload, UserRound } from 'lucide-react';
import { FormEvent, ReactNode, useMemo, useState } from 'react';

const overtimeHours = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
});

type Employee = {
    id: number;
    nip: string;
    full_name: string;
    division?: string;
};

type Log = {
    id: number;
    employee_id: number;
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

const presence: Record<string, { label: string; className: string }> = {
    HADIR: { label: 'Hadir', className: 'chip chip-ok' },
    IZIN: { label: 'Izin', className: 'chip chip-info' },
    SAKIT: { label: 'Sakit', className: 'chip chip-violet' },
    SAKIT_SURAT: {
        label: 'Sakit (surat)',
        className: 'chip chip-violet',
    },
    SAKIT_TANPA_SURAT: {
        label: 'Sakit (tanpa surat)',
        className: 'chip chip-violet',
    },
    DINAS_LUAR: { label: 'Dinas Luar', className: 'chip chip-brand' },
    ALPA: { label: 'Alpa', className: 'chip chip-bad' },
};

const punctuality: Record<string, { label: string; className: string }> = {
    TEPAT_WAKTU: { label: 'Tepat', className: 'status status-ok' },
    TERLAMBAT_1: { label: 'Telat 1', className: 'status status-warn' },
    TERLAMBAT_2: { label: 'Telat 2', className: 'status status-warn' },
    PULANG_CEPAT: { label: 'Pulang cepat', className: 'status status-bad' },
};

const avatarTones = [
    'avatar-ok',
    'avatar-info',
    'avatar-violet',
    'avatar-warn',
    'avatar-brand',
];

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export default function AttendanceIndex({
    month,
    employees,
    logs,
}: {
    month: string;
    employees: Employee[];
    logs: Log[];
}) {
    const [query, setQuery] = useState('');
    const [presenceFilter, setPresenceFilter] = useState('');
    const [punctualityFilter, setPunctualityFilter] = useState('');
    const [divisionFilter, setDivisionFilter] = useState('');
    const [lateOnly, setLateOnly] = useState(false);
    const [manualOpen, setManualOpen] = useState(false);
    const divisions = useMemo(
        () =>
            [...new Set(employees.map((employee) => employee.division))]
                .filter((value): value is string => Boolean(value))
                .sort(),
        [employees],
    );
    const employeeDivision = useMemo(
        () =>
            new Map(
                employees.map((employee) => [employee.id, employee.division]),
            ),
        [employees],
    );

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

    const summary = useMemo(() => {
        const hadir = logs.filter((log) => log.presence_status === 'HADIR');
        return {
            hadir: hadir.length,
            telat: logs.filter(
                (log) =>
                    log.late_minutes > 0 ||
                    log.punctuality_status === 'TERLAMBAT_1' ||
                    log.punctuality_status === 'TERLAMBAT_2',
            ).length,
            izin: logs.filter(
                (log) =>
                    ['IZIN', 'DINAS_LUAR'].includes(log.presence_status) ||
                    log.presence_status.startsWith('SAKIT'),
            ).length,
            alpa: logs.filter((log) => log.presence_status === 'ALPA').length,
            lembur: logs.reduce(
                (total, log) => total + Number(log.overtime_hours || 0),
                0,
            ),
            rate: logs.length
                ? Math.round((hadir.length / logs.length) * 100)
                : 0,
        };
    }, [logs]);

    const debouncedQuery = useDebouncedValue(query);

    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return logs.filter((log) => {
            if (
                needle &&
                ![log.employee, log.nip, log.log_date, log.presence_status]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (presenceFilter && log.presence_status !== presenceFilter) {
                return false;
            }
            if (
                punctualityFilter &&
                log.punctuality_status !== punctualityFilter
            ) {
                return false;
            }
            if (
                divisionFilter &&
                employeeDivision.get(log.employee_id) !== divisionFilter
            ) {
                return false;
            }
            if (lateOnly && log.late_minutes <= 0) return false;

            return true;
        });
    }, [
        logs,
        debouncedQuery,
        presenceFilter,
        punctualityFilter,
        divisionFilter,
        lateOnly,
        employeeDivision,
    ]);

    const pagination = usePagination(filtered);
    const dailyChart = Object.entries(
        filtered.reduce<Record<string, { hadir: number; alpa: number }>>(
            (groups, log) => {
                const day = log.log_date.slice(0, 10);
                groups[day] ??= { hadir: 0, alpa: 0 };
                if (log.presence_status === 'HADIR') groups[day].hadir++;
                if (log.presence_status === 'ALPA') groups[day].alpa++;
                return groups;
            },
            {},
        ),
    )
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-7)
        .map(([day, values]) => ({
            label: day.slice(5),
            values: [
                { value: values.hadir, kind: 'brand' as const, name: 'Hadir' },
                { value: values.alpa, kind: 'ink' as const, name: 'Alpa' },
            ],
        }));
    const activeFilters = [
        query.trim(),
        presenceFilter,
        punctualityFilter,
        divisionFilter,
        lateOnly ? 'late' : '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setQuery('');
        setPresenceFilter('');
        setPunctualityFilter('');
        setDivisionFilter('');
        setLateOnly(false);
    };

    const closeManual = () => {
        setManualOpen(false);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('attendance.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setManualOpen(false);
                form.reset();
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Presensi" />

            <PageHeader
                title="Presensi"
                subtitle="Kehadiran, ketepatan waktu, lembur, dan poin kedisiplinan."
                breadcrumb={[{ label: 'SDM' }, { label: 'Presensi' }]}
                actions={
                    <>
                        <Field
                            label="Periode"
                            htmlFor="attendance-period"
                            className="flex items-center gap-2"
                        >
                            <input
                                id="attendance-period"
                                type="month"
                                className="input w-auto"
                                value={month}
                                onChange={(event) =>
                                    router.get(
                                        route('attendance.index'),
                                        { month: event.target.value },
                                        {
                                            preserveState: true,
                                            preserveScroll: true,
                                        },
                                    )
                                }
                            />
                        </Field>
                        <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => setManualOpen(true)}
                        >
                            <UserRound className="h-3.5 w-3.5" />
                            Tambah Manual
                        </button>
                        <Link
                            href={route('attendance.import')}
                            className="btn btn-ink btn-sm"
                        >
                            <Upload className="h-3.5 w-3.5" />
                            Impor Berkas
                        </Link>
                    </>
                }
            />

            <PageTabs
                ariaLabel="Tampilan presensi"
                tabs={[
                    {
                        label: 'Harian',
                        href: route('attendance.index'),
                        active: !!route().current('attendance.index'),
                    },
                    {
                        label: 'Impor',
                        href: route('attendance.import'),
                        active: !!route().current('attendance.import'),
                    },
                    {
                        label: 'Lembur',
                        href: route('attendance.overtime.index'),
                        active: !!route().current('attendance.overtime.*'),
                    },
                ]}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
                <Metric
                    label="Hadir"
                    value={<CountUp value={summary.hadir} />}
                    tone="ok"
                    hint="pegawai hadir"
                />
                <Metric
                    label="Terlambat"
                    value={<CountUp value={summary.telat} />}
                    tone="warn"
                    hint="tetap dapat tunjangan"
                />
                <Metric
                    label="Izin / Sakit"
                    value={<CountUp value={summary.izin} />}
                    tone="info"
                    hint="izin, sakit, dinas"
                />
                <Metric
                    label="Alpa"
                    value={<CountUp value={summary.alpa} />}
                    tone="bad"
                    hint="perlu konfirmasi"
                />
                <Metric
                    label="Lembur"
                    value={
                        <CountUp
                            value={summary.lembur}
                            format={(current) =>
                                `${overtimeHours.format(current)} j`
                            }
                        />
                    }
                    tone="violet"
                    hint="total jam periode"
                    className="col-span-2 lg:col-span-1"
                />
                <Metric
                    label="Kehadiran"
                    value={`${summary.rate}%`}
                    tone="info"
                    hint="dari seluruh baris"
                />
            </div>

            {dailyChart.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <div className="mb-3">
                        <h2 className="display t-strong text-base font-bold">
                            Kehadiran Harian
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Tujuh tanggal pada filter aktif.
                        </p>
                    </div>
                    <ChartBars data={dailyChart} height={170} />
                </section>
            )}

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Presensi Harian
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            {filtered.length} dari {logs.length} baris · {month}
                        </p>
                    </div>
                </div>

                <FilterBar
                    columns={5}
                    action={
                        <FilterReset
                            onClick={resetFilters}
                            activeCount={activeFilters}
                        />
                    }
                >
                    <div className="relative min-w-0">
                        <Search className="t-muted absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2" />
                        <input
                            className="input pl-9"
                            placeholder="Cari pegawai / NIP…"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            aria-label="Cari presensi"
                        />
                    </div>
                    <FilterSelect
                        label="Filter kehadiran"
                        value={presenceFilter}
                        onChange={setPresenceFilter}
                        allLabel="Semua kehadiran"
                        options={[
                            { value: 'HADIR', label: 'Hadir' },
                            { value: 'IZIN', label: 'Izin' },
                            { value: 'SAKIT_SURAT', label: 'Sakit (surat)' },
                            {
                                value: 'SAKIT_TANPA_SURAT',
                                label: 'Sakit (tanpa surat)',
                            },
                            { value: 'DINAS_LUAR', label: 'Dinas Luar' },
                            { value: 'ALPA', label: 'Alpa' },
                        ]}
                    />
                    <FilterSelect
                        label="Filter ketepatan waktu"
                        value={punctualityFilter}
                        onChange={setPunctualityFilter}
                        allLabel="Semua ketepatan"
                        options={[
                            { value: 'TEPAT_WAKTU', label: 'Tepat waktu' },
                            { value: 'TERLAMBAT_1', label: 'Telat 1' },
                            { value: 'TERLAMBAT_2', label: 'Telat 2' },
                            { value: 'PULANG_CEPAT', label: 'Pulang cepat' },
                        ]}
                    />
                    <FilterSelect
                        label="Filter divisi"
                        value={divisionFilter}
                        onChange={setDivisionFilter}
                        allLabel="Semua divisi"
                        options={divisions.map((division) => ({
                            value: division,
                            label: division,
                        }))}
                    />
                    <label className="flex items-center gap-2 px-2 text-xs">
                        <input
                            type="checkbox"
                            checked={lateOnly}
                            onChange={(event) =>
                                setLateOnly(event.target.checked)
                            }
                        />
                        Hanya yang telat
                    </label>
                </FilterBar>

                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th scope="col">Pegawai</th>
                                <th scope="col">Tanggal</th>
                                <th scope="col">Kehadiran</th>
                                <th scope="col">Ketepatan</th>
                                <th scope="col">Telat</th>
                                <th scope="col">Lembur</th>
                                <th scope="col">Poin</th>
                                <th scope="col" className="text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.paged.map((log) => {
                                const status = presence[
                                    log.presence_status
                                ] ?? {
                                    label: log.presence_status,
                                    className: 'chip chip-neutral',
                                };
                                const punctual = log.punctuality_status
                                    ? punctuality[log.punctuality_status]
                                    : null;
                                const tone =
                                    avatarTones[
                                        (log.employee?.charCodeAt(0) ?? 0) %
                                            avatarTones.length
                                    ];

                                return (
                                    <tr key={log.id}>
                                        <td className="whitespace-nowrap">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`avatar ${tone} h-8 w-8`}
                                                >
                                                    {initials(
                                                        log.employee ?? '?',
                                                    )}
                                                </span>
                                                <span>
                                                    <span className="t-strong block font-semibold">
                                                        {log.employee}
                                                    </span>
                                                    <span className="t-muted num block text-[11px]">
                                                        {log.nip}
                                                    </span>
                                                </span>
                                            </div>
                                        </td>
                                        <td className="num t-muted whitespace-nowrap">
                                            {shortDate(log.log_date)}
                                        </td>
                                        <td>
                                            <div className="flex flex-col gap-1">
                                                <span
                                                    className={status.className}
                                                >
                                                    {status.label}
                                                </span>
                                                {Boolean(log.is_locked) && (
                                                    <span className="chip chip-neutral">
                                                        Terkunci
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {log.late_minutes > 0 ? (
                                                <span className="status status-warn">
                                                    <span className="dot" />
                                                    Telat {log.late_minutes} mnt
                                                </span>
                                            ) : punctual ? (
                                                <span
                                                    className={
                                                        punctual.className
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {punctual.label}
                                                </span>
                                            ) : (
                                                <span className="t-muted">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {log.late_minutes} m
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {log.overtime_hours} j
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {log.penalty_points}
                                            {log.custom_point_override !==
                                                null &&
                                                log.custom_point_override !==
                                                    undefined && (
                                                    <span className="t-muted ml-1 text-[10px]">
                                                        (override{' '}
                                                        {
                                                            log.custom_point_override
                                                        }
                                                        )
                                                    </span>
                                                )}
                                        </td>
                                        <td className="text-right">
                                            <button
                                                type="button"
                                                className="btn btn-soft btn-xs"
                                                onClick={() => {
                                                    form.setData({
                                                        ...form.data,
                                                        employee_id: String(
                                                            employees.find(
                                                                (employee) =>
                                                                    employee.nip ===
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
                                                    setManualOpen(true);
                                                }}
                                            >
                                                Koreksi
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={8}>
                                        <EmptyState
                                            icon={CalendarCheck}
                                            title="Tidak ada baris presensi"
                                            description="Ubah kata kunci pencarian atau pilih periode lain."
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
                />
            </section>

            <FormDialog
                open={manualOpen}
                title="Input / Koreksi Presensi"
                description="Simpan kehadiran atau koreksi baris."
                submitLabel="Simpan Kehadiran"
                processing={form.processing}
                onClose={closeManual}
                onSubmit={submit}
            >
                <div className="space-y-3">
                    <Field
                        label="Pegawai"
                        htmlFor="attendance-employee"
                        error={form.errors.employee_id}
                    >
                        <select
                            id="attendance-employee"
                            className="select"
                            value={form.data.employee_id}
                            onChange={(event) =>
                                form.setData('employee_id', event.target.value)
                            }
                        >
                            {employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.full_name} ({employee.nip})
                                </option>
                            ))}
                        </select>
                    </Field>

                    <Field
                        label="Tanggal"
                        htmlFor="attendance-date"
                        error={form.errors.log_date}
                    >
                        <input
                            id="attendance-date"
                            type="date"
                            className="input"
                            value={form.data.log_date}
                            onChange={(event) =>
                                form.setData('log_date', event.target.value)
                            }
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="Kehadiran"
                            htmlFor="attendance-presence"
                            error={form.errors.presence_status}
                        >
                            <select
                                id="attendance-presence"
                                className="select"
                                value={form.data.presence_status}
                                onChange={(event) =>
                                    form.setData(
                                        'presence_status',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="HADIR">Hadir</option>
                                <option value="IZIN">Izin</option>
                                <option value="SAKIT_SURAT">
                                    Sakit (Surat Dokter)
                                </option>
                                <option value="SAKIT_TANPA_SURAT">
                                    Sakit (Tanpa Surat)
                                </option>
                                <option value="SAKIT">Sakit (data lama)</option>
                                <option value="DINAS_LUAR">Dinas Luar</option>
                                <option value="ALPA">Alpa</option>
                            </select>
                        </Field>
                        <Field
                            label="Ketepatan"
                            htmlFor="attendance-punctuality"
                            error={form.errors.punctuality_status}
                        >
                            <select
                                id="attendance-punctuality"
                                className="select"
                                value={form.data.punctuality_status}
                                onChange={(event) =>
                                    form.setData(
                                        'punctuality_status',
                                        event.target.value,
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
                        </Field>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="Jam Lembur"
                            htmlFor="attendance-overtime"
                            error={form.errors.overtime_hours}
                        >
                            <input
                                id="attendance-overtime"
                                type="number"
                                step="0.5"
                                className="input"
                                value={form.data.overtime_hours}
                                onChange={(event) =>
                                    form.setData(
                                        'overtime_hours',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Menit Telat"
                            htmlFor="attendance-late"
                            error={form.errors.late_minutes}
                        >
                            <input
                                id="attendance-late"
                                type="number"
                                className="input"
                                value={form.data.late_minutes}
                                onChange={(event) =>
                                    form.setData(
                                        'late_minutes',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>

                    <Field
                        label="Custom Point (opsional)"
                        htmlFor="attendance-custom-point"
                        error={form.errors.custom_point_override}
                    >
                        <input
                            id="attendance-custom-point"
                            type="number"
                            step="0.1"
                            className="input"
                            value={form.data.custom_point_override}
                            onChange={(event) =>
                                form.setData(
                                    'custom_point_override',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>

                    <Field
                        label="Catatan Override"
                        htmlFor="attendance-custom-note"
                        error={form.errors.custom_point_note}
                    >
                        <input
                            id="attendance-custom-note"
                            className="input"
                            value={form.data.custom_point_note}
                            onChange={(event) =>
                                form.setData(
                                    'custom_point_note',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                </div>

                <div className="t-muted mt-3 flex items-start gap-2 text-[11px]">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Poin dan potongan dihitung server berdasarkan tabel
                    keputusan yang berlaku.
                </div>

                {Object.entries(form.errors).map(([key, error]) => (
                    <p
                        key={key}
                        className="mt-1 text-xs"
                        style={{ color: 'var(--bad)' }}
                        role="alert"
                    >
                        {error}
                    </p>
                ))}
            </FormDialog>
        </AuthenticatedLayout>
    );
}

function Metric({
    label,
    value,
    tone,
    hint,
    className,
}: {
    label: string;
    value: ReactNode;
    tone: 'ok' | 'warn' | 'info' | 'bad' | 'violet';
    hint: string;
    className?: string;
}) {
    return (
        <div className={`card p-4 ${className ?? ''}`}>
            <div className="flex items-center justify-between">
                <span className="t-muted text-[11px] font-semibold uppercase tracking-wide">
                    {label}
                </span>
                <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: `var(--${tone})` }}
                />
            </div>
            <p className="display t-strong num mt-2 text-2xl font-bold">
                {value}
            </p>
            <p className="t-muted mt-0.5 text-[11px]">{hint}</p>
        </div>
    );
}
