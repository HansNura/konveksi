import ChartLine from '@/Components/ui/ChartLine';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import MonthPicker from '@/Components/ui/MonthPicker';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import TablePagination from '@/Components/ui/TablePagination';
import { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { localDate, today } from '@/lib/date';
import { shortDate } from '@/lib/format';
import { usePageTab } from '@/lib/usePageTab';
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

type DailyRow = {
    id: string;
    employee_id: number;
    employee: string;
    nip: string;
    division?: string;
    log_date: string;
    scan_in?: string;
    scan_out?: string;
    presence_status: string;
    punctuality_status?: string;
    late_minutes: number;
    penalty_points: number;
    overtime_hours: number;
    custom_point_override?: number;
    is_locked: boolean;
    hasLog: boolean;
};

const presence: Record<string, { label: string; className: string }> = {
    UNRECORDED: { label: 'Belum absen', className: 'chip chip-warn' },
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

function timeOf(value?: string): string {
    if (!value) return '—';

    const match = value.match(/[T ](\d{2}):(\d{2})/);

    return match ? `${match[1]}:${match[2]}` : value;
}

function dateTimeInput(value?: string): string {
    if (!value) return '';

    const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/);

    return match ? `${match[1]}T${match[2]}:${match[3]}` : '';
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
    const activeTab = usePageTab(['import', 'mapping'] as const, 'import');
    const dayForMonth = (value: string) => {
        const todayValue = today();

        if (todayValue.startsWith(value)) return todayValue;

        return (
            logs
                .find((log) => log.log_date.startsWith(value))
                ?.log_date.slice(0, 10) ?? `${value}-01`
        );
    };
    const [dayFilter, setDayFilter] = useState(() => dayForMonth(month));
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

    const daySummary = useMemo(() => {
        const rows = logs.filter(
            (log) => log.log_date.slice(0, 10) === dayFilter,
        );
        const hadir = rows.filter(
            (log) => log.presence_status === 'HADIR',
        ).length;
        const alpa = rows.filter(
            (log) => log.presence_status === 'ALPA',
        ).length;
        const izin = rows.filter(
            (log) =>
                ['IZIN', 'DINAS_LUAR'].includes(log.presence_status) ||
                log.presence_status.startsWith('SAKIT'),
        ).length;
        const recorded = new Set(rows.map((log) => log.employee_id)).size;
        const missing = Math.max(0, employees.length - recorded);

        return {
            rows: rows.length,
            hadir,
            alpa,
            izin,
            missing,
            rate: employees.length
                ? Math.round((hadir / employees.length) * 100)
                : 0,
            late: rows.filter(
                (log) =>
                    log.late_minutes > 0 ||
                    log.punctuality_status === 'TERLAMBAT_1' ||
                    log.punctuality_status === 'TERLAMBAT_2',
            ).length,
        };
    }, [dayFilter, employees.length, logs]);

    const monthStart = `${month}-01`;
    const monthEnd = localDate(
        new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
    );
    const changeMonth = (value: string) => {
        setDayFilter(dayForMonth(value));
        router.get(
            route('attendance.index'),
            { month: value },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const dayRows = useMemo<DailyRow[]>(() => {
        const byEmployee = new Map(
            logs
                .filter((log) => log.log_date.slice(0, 10) === dayFilter)
                .map((log) => [log.employee_id, log] as const),
        );

        return employees.map((employee) => {
            const log = byEmployee.get(employee.id);

            return {
                id: log ? `log-${log.id}` : `employee-${employee.id}`,
                employee_id: employee.id,
                employee: employee.full_name,
                nip: employee.nip,
                division: employee.division,
                log_date: log?.log_date.slice(0, 10) ?? dayFilter,
                scan_in: log?.scan_in,
                scan_out: log?.scan_out,
                presence_status: log?.presence_status ?? 'UNRECORDED',
                punctuality_status: log?.punctuality_status,
                late_minutes: log?.late_minutes ?? 0,
                penalty_points: log?.penalty_points ?? 0,
                overtime_hours: log?.overtime_hours ?? 0,
                custom_point_override: log?.custom_point_override,
                is_locked: log?.is_locked ?? false,
                hasLog: Boolean(log),
            };
        });
    }, [dayFilter, employees, logs]);

    const debouncedQuery = useDebouncedValue(query);

    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return dayRows.filter((row) => {
            if (
                needle &&
                [
                    row.employee,
                    row.nip,
                    row.log_date,
                    row.presence_status,
                    row.scan_in,
                    row.scan_out,
                ]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (presenceFilter && row.presence_status !== presenceFilter) {
                return false;
            }
            if (
                punctualityFilter &&
                row.punctuality_status !== punctualityFilter
            ) {
                return false;
            }
            if (
                divisionFilter &&
                employeeDivision.get(row.employee_id) !== divisionFilter
            ) {
                return false;
            }
            if (lateOnly && row.late_minutes <= 0) return false;

            return true;
        });
    }, [
        dayRows,
        debouncedQuery,
        presenceFilter,
        punctualityFilter,
        divisionFilter,
        lateOnly,
        employeeDivision,
    ]);

    const pagination = usePagination(filtered);
    const dailyChart = Object.entries(
        logs.reduce<Record<string, { hadir: number; alpa: number }>>(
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

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (presenceFilter) {
        filterChips.push({
            key: 'presence',
            label: `Kehadiran: ${
                presence[presenceFilter]?.label ?? presenceFilter
            }`,
            onClear: () => setPresenceFilter(''),
        });
    }
    if (punctualityFilter) {
        filterChips.push({
            key: 'punctuality',
            label: `Ketepatan: ${
                punctuality[punctualityFilter]?.label ?? punctualityFilter
            }`,
            onClear: () => setPunctualityFilter(''),
        });
    }
    if (divisionFilter) {
        filterChips.push({
            key: 'division',
            label: `Divisi: ${divisionFilter}`,
            onClear: () => setDivisionFilter(''),
        });
    }
    if (lateOnly) {
        filterChips.push({
            key: 'late-only',
            label: 'Hanya yang telat',
            onClear: () => setLateOnly(false),
        });
    }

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
                        <MonthPicker
                            label="Periode"
                            value={month}
                            onChange={changeMonth}
                        />
                        <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => {
                                form.setData({
                                    ...form.data,
                                    employee_id: String(employees[0]?.id ?? ''),
                                    log_date: dayFilter,
                                    presence_status: 'HADIR',
                                    punctuality_status: 'TEPAT_WAKTU',
                                    scan_in: '',
                                    scan_out: '',
                                    overtime_hours: '0',
                                    late_minutes: '0',
                                    custom_point_override: '',
                                    custom_point_note: '',
                                });
                                setManualOpen(true);
                            }}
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
                        href: route('attendance.import', { tab: 'import' }),
                        active:
                            !!route().current('attendance.import') &&
                            activeTab === 'import',
                    },
                    {
                        label: 'Pemetaan PIN',
                        href: route('attendance.import', { tab: 'mapping' }),
                        active:
                            !!route().current('attendance.import') &&
                            activeTab === 'mapping',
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

            <section className="card p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Rekap Tanggal
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Masuk dan tidak masuk pada {shortDate(dayFilter)}.
                        </p>
                    </div>
                    <DatePicker
                        label="Tanggal Presensi"
                        value={dayFilter}
                        min={monthStart}
                        max={monthEnd}
                        onChange={setDayFilter}
                    />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                        {
                            label: 'Masuk',
                            value: daySummary.hadir,
                            hint: `dari ${employees.length} pegawai aktif`,
                            tone: 'var(--ok)',
                        },
                        {
                            label: 'Alpa',
                            value: daySummary.alpa,
                            hint: 'tidak masuk tanpa keterangan',
                            tone: 'var(--bad)',
                        },
                        {
                            label: 'Izin / Sakit',
                            value: daySummary.izin,
                            hint: 'izin, sakit, dinas luar',
                            tone: 'var(--info)',
                        },
                        {
                            label: 'Belum Catatan',
                            value: daySummary.missing,
                            hint: 'belum ada baris presensi',
                            tone: 'var(--text-2)',
                        },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5"
                        >
                            <div className="flex items-center justify-between">
                                <span className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    {item.label}
                                </span>
                                <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ background: item.tone }}
                                />
                            </div>
                            <p className="display num t-strong mt-1.5 text-2xl font-bold">
                                {item.value}
                            </p>
                            <p className="t-muted mt-0.5 text-[10px]">
                                {item.hint}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                    <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-3)]">
                            <div
                                className="h-full rounded-full bg-[var(--brand)] transition-all"
                                style={{ width: `${daySummary.rate}%` }}
                            />
                        </div>
                        <span className="num t-strong shrink-0 text-xs font-bold">
                            {daySummary.rate}% masuk
                        </span>
                    </div>
                    <div className="t-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        <span>{daySummary.hadir} hadir</span>
                        <span>{daySummary.alpa} alpa</span>
                        <span>{daySummary.izin} izin/sakit</span>
                        <span>{daySummary.missing} belum catatan</span>
                        <span>{daySummary.late} terlambat</span>
                        {daySummary.rows === 0 && (
                            <span className="chip chip-warn">
                                Belum ada presensi tanggal ini
                            </span>
                        )}
                    </div>
                </div>
            </section>

            {dailyChart.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <div className="mb-3">
                        <h2 className="display t-strong text-base font-bold">
                            Kehadiran Harian
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Tujuh tanggal terakhir pada periode ini.
                        </p>
                    </div>
                    <ChartLine data={dailyChart} height={170} />
                </section>
            )}

            <FilterCard
                title="Filter Presensi"
                description={`Saring presensi tanggal ${shortDate(dayFilter)}.`}
                summary={`${filtered.length} dari ${dayRows.length} pegawai`}
                chips={filterChips}
                emptyText={`Menampilkan semua pegawai aktif pada ${shortDate(dayFilter)}.`}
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
                            { value: 'UNRECORDED', label: 'Belum absen' },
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
            </FilterCard>

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Presensi Harian
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            {filtered.length} dari {dayRows.length} pegawai ·{' '}
                            {shortDate(dayFilter)}
                        </p>
                    </div>
                </div>

                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th scope="col">Pegawai</th>
                                <th scope="col">Tanggal</th>
                                <th scope="col">Masuk</th>
                                <th scope="col">Keluar</th>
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
                            {pagination.paged.map((row) => {
                                const status = presence[
                                    row.presence_status
                                ] ?? {
                                    label: row.presence_status,
                                    className: 'chip chip-neutral',
                                };
                                const punctual = row.punctuality_status
                                    ? punctuality[row.punctuality_status]
                                    : null;
                                const tone =
                                    avatarTones[
                                        (row.employee.charCodeAt(0) ?? 0) %
                                            avatarTones.length
                                    ];

                                return (
                                    <tr key={row.id}>
                                        <td className="whitespace-nowrap">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`avatar ${tone} h-8 w-8`}
                                                >
                                                    {initials(row.employee)}
                                                </span>
                                                <span>
                                                    <span className="t-strong block font-semibold">
                                                        {row.employee}
                                                    </span>
                                                    <span className="t-muted num block text-[11px]">
                                                        {row.nip}
                                                    </span>
                                                </span>
                                            </div>
                                        </td>
                                        <td className="num t-muted whitespace-nowrap">
                                            {shortDate(row.log_date)}
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {row.scan_in ? (
                                                <span className="status status-ok">
                                                    <span className="dot" />
                                                    {timeOf(row.scan_in)}
                                                </span>
                                            ) : (
                                                <span className="t-muted">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {row.scan_out ? (
                                                <span className="status status-info">
                                                    <span className="dot" />
                                                    {timeOf(row.scan_out)}
                                                </span>
                                            ) : (
                                                <span className="t-muted">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="flex flex-col gap-1">
                                                <span
                                                    className={status.className}
                                                >
                                                    {status.label}
                                                </span>
                                                {Boolean(row.is_locked) && (
                                                    <span className="chip chip-neutral">
                                                        Terkunci
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {row.late_minutes > 0 ? (
                                                <span className="status status-warn">
                                                    <span className="dot" />
                                                    Telat {row.late_minutes} mnt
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
                                            {row.late_minutes} m
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {row.overtime_hours} j
                                        </td>
                                        <td className="num whitespace-nowrap">
                                            {row.penalty_points}
                                            {row.custom_point_override !==
                                                null &&
                                                row.custom_point_override !==
                                                    undefined && (
                                                    <span className="t-muted ml-1 text-[10px]">
                                                        (override{' '}
                                                        {
                                                            row.custom_point_override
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
                                                            row.employee_id,
                                                        ),
                                                        log_date: row.log_date,
                                                        presence_status:
                                                            row.hasLog
                                                                ? row.presence_status
                                                                : 'HADIR',
                                                        punctuality_status:
                                                            row.hasLog
                                                                ? (row.punctuality_status ??
                                                                  'TEPAT_WAKTU')
                                                                : 'TEPAT_WAKTU',
                                                        scan_in: dateTimeInput(
                                                            row.scan_in,
                                                        ),
                                                        scan_out: dateTimeInput(
                                                            row.scan_out,
                                                        ),
                                                        overtime_hours: String(
                                                            row.overtime_hours,
                                                        ),
                                                        late_minutes: String(
                                                            row.late_minutes,
                                                        ),
                                                        custom_point_override:
                                                            row.custom_point_override !==
                                                            undefined
                                                                ? String(
                                                                      row.custom_point_override,
                                                                  )
                                                                : '',
                                                    });
                                                    setManualOpen(true);
                                                }}
                                            >
                                                {row.hasLog
                                                    ? 'Koreksi'
                                                    : 'Catat'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={10}>
                                        <EmptyState
                                            icon={CalendarCheck}
                                            title="Tidak ada pegawai yang cocok"
                                            description="Ubah kata kunci, filter, atau tanggal."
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
                            label="Jam Masuk"
                            htmlFor="attendance-scan-in"
                            error={form.errors.scan_in}
                        >
                            <input
                                id="attendance-scan-in"
                                type="datetime-local"
                                className="input"
                                value={form.data.scan_in}
                                onChange={(event) =>
                                    form.setData('scan_in', event.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Jam Keluar"
                            htmlFor="attendance-scan-out"
                            error={form.errors.scan_out}
                        >
                            <input
                                id="attendance-scan-out"
                                type="datetime-local"
                                className="input"
                                value={form.data.scan_out}
                                onChange={(event) =>
                                    form.setData('scan_out', event.target.value)
                                }
                            />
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
