import ActionMenu from '@/Components/ui/ActionMenu';
import ChartCard from '@/Components/ui/ChartCard';
import ChartLine from '@/Components/ui/ChartLine';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import MonthPicker from '@/Components/ui/MonthPicker';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import TimeRangePicker from '@/Components/ui/TimeRangePicker';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    presenceStatusMeta as presence,
    punctualityStatusMeta as punctuality,
} from '@/lib/attendance';
import { localDate, today } from '@/lib/date';
import { shortDate } from '@/lib/format';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import AttendanceDetailDrawer from './Partials/AttendanceDetailDrawer';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Award,
    Briefcase,
    Building2,
    CalendarCheck,
    Check,
    CheckCircle2,
    ChevronRight,
    Clock,
    Eye,
    FileText,
    Lock,
    Pencil,
    Search,
    Timer,
    Trash2,
    Upload,
    UserCheck,
    UserRound,
    Users,
    X,
} from 'lucide-react';
import {
    FormEvent,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';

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
    division?: string;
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
    correction_reason?: string;
    is_locked: boolean;
    presence_source?: string;
    raw_scan_count?: number;
    is_inferred?: boolean;
    corrected_at?: string;
    corrected_by_name?: string;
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
    absence_weight: number;
    custom_point_override?: number;
    custom_point_note?: string;
    correction_reason?: string;
    is_locked: boolean;
    hasLog: boolean;
    presence_source?: string;
    raw_scan_count?: number;
    is_inferred?: boolean;
    corrected_at?: string;
    corrected_by_name?: string;
};

const avatarTones = [
    'avatar-ok',
    'avatar-info',
    'avatar-violet',
    'avatar-warn',
    'avatar-brand',
];

const attendanceOptions = [
    {
        value: 'HADIR',
        label: 'Hadir',
        description: 'Masuk kerja normal',
        tone: 'var(--ok)',
    },
    {
        value: 'SAKIT_SURAT',
        label: 'Sakit (surat)',
        description: 'Surat dokter',
        tone: 'var(--warn)',
    },
    {
        value: 'SAKIT_TANPA_SURAT',
        label: 'Sakit',
        description: 'Tanpa surat',
        tone: 'var(--warn)',
    },
    {
        value: 'IZIN',
        label: 'Izin',
        description: 'Keperluan pribadi',
        tone: 'var(--info)',
    },
    {
        value: 'DINAS_LUAR',
        label: 'Dinas Luar',
        description: 'Tugas di luar kantor',
        tone: 'var(--brand)',
    },
    {
        value: 'ALPA',
        label: 'Alpa',
        description: 'Tanpa keterangan',
        tone: 'var(--bad)',
    },
];

const punctualityOptions = [
    { value: 'TEPAT_WAKTU', label: 'Tepat waktu' },
    { value: 'TERLAMBAT_1', label: 'Telat 1' },
    { value: 'TERLAMBAT_2', label: 'Telat 2' },
    { value: 'PULANG_CEPAT', label: 'Pulang cepat' },
    { value: '', label: 'Tidak berlaku' },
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

function readableDate(value?: string): string {
    if (!value) return '-';

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function readableDateTime(value?: string): string {
    if (!value) return 'dd/mm/yyyy --:--';

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);

    return match
        ? `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}`
        : value;
}

export default function AttendanceIndex({
    month,
    employees,
    logs,
    canManage = true,
}: {
    month: string;
    employees: Employee[];
    logs: Log[];
    canManage?: boolean;
}) {
    const activeTab = usePageTab(['import', 'mapping'] as const, 'import');
    const [dateFilter, setDateFilter] = useState('');
    const [query, setQuery] = useState('');
    const [presenceFilter, setPresenceFilter] = useState('');
    const [punctualityFilter, setPunctualityFilter] = useState('');
    const [divisionFilter, setDivisionFilter] = useState('');
    const [overtimeFilter, setOvertimeFilter] = useState('');
    const [lateOnly, setLateOnly] = useState(false);
    const [manualOpen, setManualOpen] = useState(false);
    const [detailRow, setDetailRow] = useState<DailyRow | null>(null);
    const [openRowId, setOpenRowId] = useState<string | null>(null);
    const [deletingLog, setDeletingLog] = useState<DailyRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [rowLocked, setRowLocked] = useState(false);
    const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
    const [employeeDraftId, setEmployeeDraftId] = useState('');
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [employeeDivisionFilter, setEmployeeDivisionFilter] = useState('');
    const employeeSearchRef = useRef<HTMLInputElement>(null);
    const divisions = useMemo(
        () =>
            [
                ...new Set([
                    ...employees.map((employee) => employee.division),
                    ...logs.map((log) => log.division),
                ]),
            ]
                .filter((value): value is string => Boolean(value))
                .sort(),
        [employees, logs],
    );
    const employeeDivision = useMemo(
        () =>
            new Map(
                employees.map((employee) => [employee.id, employee.division]),
            ),
        [employees],
    );

    const form = useForm({
        employee_id: '',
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

    const selectedEmployee = employees.find(
        (employee) => String(employee.id) === form.data.employee_id,
    );
    const isWorkTimeDisabled = form.data.presence_status !== 'HADIR';
    const pickerEmployees = useMemo(() => {
        const needle = employeeSearch.trim().toLowerCase();

        return employees.filter((employee) => {
            if (
                employeeDivisionFilter &&
                employee.division !== employeeDivisionFilter
            ) {
                return false;
            }

            if (!needle) return true;

            return [employee.full_name, employee.nip, employee.division]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(needle));
        });
    }, [employeeDivisionFilter, employeeSearch, employees]);
    const workDuration = useMemo(() => {
        if (
            form.data.presence_status !== 'HADIR' ||
            !form.data.scan_in ||
            !form.data.scan_out
        ) {
            return {
                text: '0 jam 0 menit',
                invalid: false,
            };
        }

        const start = new Date(form.data.scan_in).getTime();
        const end = new Date(form.data.scan_out).getTime();

        if (Number.isNaN(start) || Number.isNaN(end)) {
            return { text: '-', invalid: false };
        }

        const diff = Math.round((end - start) / 60000);

        if (diff < 0) {
            return {
                text: 'Jam keluar lebih awal',
                invalid: true,
            };
        }

        return {
            text: `${Math.floor(diff / 60)} jam ${diff % 60} menit`,
            invalid: false,
        };
    }, [form.data.presence_status, form.data.scan_in, form.data.scan_out]);

    useEffect(() => {
        if (!employeePickerOpen) return;

        const timer = window.setTimeout(
            () => employeeSearchRef.current?.focus(),
            40,
        );
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setEmployeePickerOpen(false);
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [employeePickerOpen]);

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

    const monthStart = `${month}-01`;
    const monthEnd = localDate(
        new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
    );
    const manualDefaultDate =
        dateFilter ||
        (today().startsWith(month) ? today() : `${month}-01`);
    const changeMonth = (value: string) => {
        setDateFilter('');
        router.get(
            route('attendance.index'),
            { month: value },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const monthRows = useMemo<DailyRow[]>(
        () =>
            logs
                .map((log): DailyRow => ({
                    id: `log-${log.id}`,
                    employee_id: log.employee_id,
                    employee: log.employee,
                    nip: log.nip,
                    division:
                        log.division ?? employeeDivision.get(log.employee_id),
                    log_date: log.log_date.slice(0, 10),
                    scan_in: log.scan_in,
                    scan_out: log.scan_out,
                    presence_status: log.presence_status,
                    punctuality_status: log.punctuality_status,
                    late_minutes: log.late_minutes,
                    penalty_points: log.penalty_points,
                    overtime_hours: log.overtime_hours,
                    absence_weight: log.absence_weight,
                    custom_point_override: log.custom_point_override,
                    custom_point_note: log.custom_point_note,
                    correction_reason: log.correction_reason,
                    presence_source: log.presence_source,
                    raw_scan_count: log.raw_scan_count,
                    is_inferred: log.is_inferred,
                    corrected_at: log.corrected_at,
                    corrected_by_name: log.corrected_by_name,
                    is_locked: log.is_locked,
                    hasLog: true,
                }))
                .sort(
                    (a, b) =>
                        b.log_date.localeCompare(a.log_date) ||
                        a.employee.localeCompare(b.employee),
                ),
        [employeeDivision, logs],
    );

    const debouncedQuery = useDebouncedValue(query);

    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return monthRows.filter((row) => {
            if (dateFilter && row.log_date !== dateFilter) return false;
            if (
                needle &&
                ![
                    row.employee,
                    row.nip,
                    row.division,
                    row.log_date,
                    shortDate(row.log_date),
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
            if (divisionFilter && row.division !== divisionFilter) {
                return false;
            }
            if (overtimeFilter === 'ADA' && row.overtime_hours <= 0) {
                return false;
            }
            if (overtimeFilter === 'TIDAK' && row.overtime_hours > 0) {
                return false;
            }
            if (
                lateOnly &&
                !(
                    row.late_minutes > 0 ||
                    row.punctuality_status === 'TERLAMBAT_1' ||
                    row.punctuality_status === 'TERLAMBAT_2'
                )
            ) {
                return false;
            }

            return true;
        });
    }, [
        monthRows,
        dateFilter,
        debouncedQuery,
        presenceFilter,
        punctualityFilter,
        divisionFilter,
        overtimeFilter,
        lateOnly,
    ]);

    const pagination = usePagination(filtered);
    const dailyTotals = logs.reduce<
        Record<string, { hadir: number; alpa: number }>
    >((groups, log) => {
        const day = log.log_date.slice(0, 10);
        groups[day] ??= { hadir: 0, alpa: 0 };
        if (log.presence_status === 'HADIR') groups[day].hadir++;
        if (log.presence_status === 'ALPA') groups[day].alpa++;
        return groups;
    }, {});
    const chartYear = Number(month.slice(0, 4));
    const chartMonthNumber = Number(month.slice(5, 7));
    const chartDaysInMonth = new Date(
        chartYear,
        chartMonthNumber,
        0,
    ).getDate();
    const dailyChart = Array.from(
        { length: chartDaysInMonth },
        (_, index) => {
            const dayNumber = index + 1;
            const dayKey = `${month}-${String(dayNumber).padStart(2, '0')}`;
            const values = dailyTotals[dayKey] ?? { hadir: 0, alpa: 0 };

            return {
                label: String(dayNumber),
                fullLabel: new Intl.DateTimeFormat('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                }).format(
                    new Date(
                        chartYear,
                        chartMonthNumber - 1,
                        dayNumber,
                    ),
                ),
                values: [
                    {
                        value: values.hadir,
                        kind: 'brand' as const,
                        name: 'Hadir',
                    },
                    { value: values.alpa, kind: 'ink' as const, name: 'Alpa' },
                ],
            };
        },
    );
    const chartReferenceDay = dateFilter
        ? Number(dateFilter.slice(8, 10))
        : today().startsWith(month)
          ? Number(today().slice(8, 10))
          : dailyChart.length;
    const activeChartDay = dailyChart.findIndex(
        (point) => point.label === String(chartReferenceDay),
    );
    const defaultChartIndex =
        activeChartDay >= 0
            ? activeChartDay
            : Math.max(0, dailyChart.length - 1);
    const chartMonthLabel = new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
    }).format(
        new Date(chartYear, chartMonthNumber - 1, 1),
    );
    const activeAdvancedFilters = [
        dateFilter,
        presenceFilter,
        punctualityFilter,
        divisionFilter,
        overtimeFilter,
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
    if (dateFilter) {
        filterChips.push({
            key: 'date',
            label: shortDate(dateFilter),
            tone: 'neutral',
            onClear: () => setDateFilter(''),
        });
    }
    if (presenceFilter) {
        filterChips.push({
            key: 'presence',
            label: presence[presenceFilter]?.label ?? presenceFilter,
            tone: 'ok',
            onClear: () => setPresenceFilter(''),
        });
    }
    if (punctualityFilter) {
        filterChips.push({
            key: 'punctuality',
            label:
                punctuality[punctualityFilter]?.label ?? punctualityFilter,
            tone: 'info',
            onClear: () => setPunctualityFilter(''),
        });
    }
    if (divisionFilter) {
        filterChips.push({
            key: 'division',
            label: divisionFilter,
            tone: 'violet',
            onClear: () => setDivisionFilter(''),
        });
    }
    if (overtimeFilter) {
        filterChips.push({
            key: 'overtime',
            label:
                overtimeFilter === 'ADA'
                    ? 'Ada lembur'
                    : 'Tidak ada lembur',
            tone: 'violet',
            onClear: () => setOvertimeFilter(''),
        });
    }
    if (lateOnly) {
        filterChips.push({
            key: 'late-only',
            label: 'Hanya yang telat',
            tone: 'brand',
            onClear: () => setLateOnly(false),
        });
    }

    const resetAllFilters = () => {
        setQuery('');
        setDateFilter('');
        setPresenceFilter('');
        setPunctualityFilter('');
        setDivisionFilter('');
        setOvertimeFilter('');
        setLateOnly(false);
    };

    const resetAdvancedFilters = () => {
        setDateFilter('');
        setPresenceFilter('');
        setPunctualityFilter('');
        setDivisionFilter('');
        setOvertimeFilter('');
    };

    const openEmployeePicker = () => {
        if (rowLocked) return;

        setEmployeeDraftId(form.data.employee_id);
        setEmployeeSearch('');
        setEmployeeDivisionFilter('');
        setEmployeePickerOpen(true);
    };

    const confirmEmployee = () => {
        if (!employeeDraftId) return;

        form.setData('employee_id', employeeDraftId);
        setEmployeePickerOpen(false);
    };

    const changeLogDate = (value: string) => {
        const inTime = form.data.scan_in.split('T')[1] || '';
        const outTime = form.data.scan_out.split('T')[1] || '';

        form.setData({
            ...form.data,
            log_date: value,
            scan_in: value && inTime ? `${value}T${inTime}` : form.data.scan_in,
            scan_out:
                value && outTime ? `${value}T${outTime}` : form.data.scan_out,
        });
    };

    const changeWorkTime = (start: string, end: string) => {
        const date = form.data.log_date;

        form.setData({
            ...form.data,
            scan_in: date ? `${date}T${start}` : start,
            scan_out: date ? `${date}T${end}` : end,
        });
    };

    const changePresenceStatus = (status: string) => {
        const present = status === 'HADIR';

        form.setData({
            ...form.data,
            presence_status: status,
            punctuality_status: present
                ? form.data.punctuality_status || 'TEPAT_WAKTU'
                : '',
            scan_in: present ? form.data.scan_in : '',
            scan_out: present ? form.data.scan_out : '',
            overtime_hours: present ? form.data.overtime_hours : '0',
            late_minutes: present ? form.data.late_minutes : '0',
        });
        setFormError(null);
    };

    const closeManual = () => {
        if (form.processing) return;

        setManualOpen(false);
        setEmployeePickerOpen(false);
        setRowLocked(false);
        setFormError(null);
        form.reset();
    };

    const deleteLog = () => {
        if (!deletingLog?.hasLog) return;

        const targetId = deletingLog.id;

        router.delete(
            route('attendance.destroy', deletingLog.id.replace('log-', '')),
            {
                preserveScroll: true,
                onStart: () => setDeleteProcessing(true),
                onFinish: () => {
                    setDeleteProcessing(false);
                    setDeletingLog(null);
                },
                onSuccess: () => {
                    setDetailRow((current) =>
                        current?.id === targetId ? null : current,
                    );
                },
            },
        );
    };

    const openManualForm = (row: DailyRow) => {
        form.setData({
            ...form.data,
            employee_id: String(row.employee_id),
            log_date: row.log_date,
            presence_status: row.hasLog ? row.presence_status : 'HADIR',
            punctuality_status: row.hasLog
                ? (row.punctuality_status ?? 'TEPAT_WAKTU')
                : 'TEPAT_WAKTU',
            scan_in: dateTimeInput(row.scan_in),
            scan_out: dateTimeInput(row.scan_out),
            overtime_hours: String(row.overtime_hours),
            late_minutes: String(row.late_minutes),
            custom_point_override:
                row.custom_point_override !== null &&
                row.custom_point_override !== undefined
                    ? String(row.custom_point_override)
                    : '',
            custom_point_note: row.custom_point_note ?? '',
            correction_reason: row.correction_reason ?? '',
        });
        setRowLocked(true);
        setFormError(null);
        setManualOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.employee_id) {
            setFormError('Pilih pegawai terlebih dahulu.');
            return;
        }

        if (rowLocked && !form.data.correction_reason.trim()) {
            setFormError('Alasan koreksi wajib diisi.');
            return;
        }

        if (workDuration.invalid) {
            setFormError('Jam keluar tidak boleh lebih awal dari jam masuk.');
            return;
        }

        if (
            form.data.custom_point_override.trim() !== '' &&
            form.data.custom_point_note.trim() === ''
        ) {
            setFormError(
                'Catatan override wajib diisi bila poin disesuaikan manual.',
            );
            return;
        }

        setFormError(null);
        form.post(route('attendance.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setManualOpen(false);
                setRowLocked(false);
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
                        {canManage && (
                            <>
                                <button
                                    type="button"
                                    className="btn btn-soft btn-sm"
                                    onClick={() => {
                                        form.setData({
                                            ...form.data,
                                            employee_id: '',
                                            log_date: manualDefaultDate,
                                            presence_status: 'HADIR',
                                            punctuality_status: 'TEPAT_WAKTU',
                                            scan_in: '',
                                            scan_out: '',
                                            overtime_hours: '0',
                                            late_minutes: '0',
                                            custom_point_override: '',
                                            custom_point_note: '',
                                            correction_reason: '',
                                        });
                                        setRowLocked(false);
                                        setFormError(null);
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
                        )}
                    </>
                }
            />

            {canManage && (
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
                            href: route('attendance.import', {
                                tab: 'import',
                            }),
                            active:
                                !!route().current('attendance.import') &&
                                activeTab === 'import',
                        },
                        {
                            label: 'Pemetaan PIN',
                            href: route('attendance.import', {
                                tab: 'mapping',
                            }),
                            active:
                                !!route().current('attendance.import') &&
                                activeTab === 'mapping',
                        },
                    ]}
                />
            )}

            <KpiGrid columns={6}>
                <StatCard
                    label="Hadir"
                    value={<CountUp value={summary.hadir} />}
                    tone="ok"
                    hint="pegawai hadir"
                />
                <StatCard
                    label="Terlambat"
                    value={<CountUp value={summary.telat} />}
                    tone="warn"
                    hint="tetap dapat tunjangan"
                />
                <StatCard
                    label="Izin / Sakit"
                    value={<CountUp value={summary.izin} />}
                    tone="info"
                    hint="izin, sakit, dinas"
                />
                <StatCard
                    label="Alpa"
                    value={<CountUp value={summary.alpa} />}
                    tone="bad"
                    hint="perlu konfirmasi"
                />
                <StatCard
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
                />
                <StatCard
                    label="Kehadiran"
                    value={`${summary.rate}%`}
                    tone="info"
                    hint="dari seluruh baris"
                />
            </KpiGrid>

            {dailyChart.length > 0 && (
                <ChartCard
                    title="Kehadiran Harian"
                    description={`Rekap seluruh tanggal pada ${chartMonthLabel}.`}
                >
                    <ChartLine
                        data={dailyChart}
                        height={200}
                        unit="Pegawai"
                        defaultIndex={defaultChartIndex}
                    />
                </ChartCard>
            )}

            <FilterCard
                title="Filter Presensi"
                description={
                    <>
                        Saring presensi bulan{' '}
                        <strong className="t-body font-semibold">
                            {chartMonthLabel}
                        </strong>
                        .
                    </>
                }
                summary={
                    <>
                        <strong className="t-strong font-bold">
                            {filtered.length}
                        </strong>{' '}
                        dari{' '}
                        <strong className="t-body font-semibold">
                            {monthRows.length}
                        </strong>{' '}
                        baris
                    </>
                }
                chips={filterChips}
                emptyText={
                    <>
                        Menampilkan seluruh presensi{' '}
                        <strong className="t-body font-semibold">
                            {chartMonthLabel}
                        </strong>
                        .
                    </>
                }
                search={
                    <TableSearch
                        value={query}
                        onChange={setQuery}
                        placeholder="Cari pegawai / NIP / tanggal…"
                        label="Cari presensi"
                    />
                }
                quick={
                    <FilterCheck
                        label="Hanya yang telat"
                        checked={lateOnly}
                        onChange={setLateOnly}
                        icon={<Clock className="h-3.5 w-3.5" />}
                    />
                }
                advancedActiveCount={activeAdvancedFilters}
                onClearAdvanced={resetAdvancedFilters}
                onReset={resetAllFilters}
                advanced={
                    <>
                        <div className="space-y-1.5">
                            <span className="t-body inline-flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                                <CalendarCheck className="h-3.5 w-3.5 text-[var(--brand)]" />
                                Tanggal Presensi
                            </span>
                            <DatePicker
                                label="Tanggal Presensi"
                                value={dateFilter}
                                min={monthStart}
                                max={monthEnd}
                                onChange={setDateFilter}
                                placeholder="Semua tanggal"
                                clearable
                                fullWidth
                                showLabel={false}
                            />
                            {!dateFilter && (
                                <span className="t-muted block px-1 text-[10px]">
                                    Default: Semua tanggal
                                </span>
                            )}
                        </div>
                        <FilterSelect
                            label="Kehadiran"
                            value={presenceFilter}
                            onChange={setPresenceFilter}
                            allLabel="Semua kehadiran"
                            icon={
                                <UserCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
                            }
                            options={[
                                { value: 'HADIR', label: 'Hadir' },
                                { value: 'IZIN', label: 'Izin' },
                                { value: 'SAKIT', label: 'Sakit' },
                                {
                                    value: 'SAKIT_SURAT',
                                    label: 'Sakit (surat)',
                                },
                                {
                                    value: 'SAKIT_TANPA_SURAT',
                                    label: 'Sakit (tanpa surat)',
                                },
                                { value: 'DINAS_LUAR', label: 'Dinas Luar' },
                                { value: 'ALPA', label: 'Alpa' },
                            ]}
                        />
                        <FilterSelect
                            label="Ketepatan"
                            value={punctualityFilter}
                            onChange={setPunctualityFilter}
                            allLabel="Semua ketepatan"
                            icon={
                                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--info)]" />
                            }
                            options={[
                                {
                                    value: 'TEPAT_WAKTU',
                                    label: 'Tepat waktu',
                                },
                                { value: 'TERLAMBAT_1', label: 'Telat 1' },
                                { value: 'TERLAMBAT_2', label: 'Telat 2' },
                                {
                                    value: 'PULANG_CEPAT',
                                    label: 'Pulang cepat',
                                },
                            ]}
                        />
                        <FilterSelect
                            label="Divisi"
                            value={divisionFilter}
                            onChange={setDivisionFilter}
                            allLabel="Semua divisi"
                            icon={
                                <Building2 className="h-3.5 w-3.5 text-[var(--violet)]" />
                            }
                            options={divisions.map((division) => ({
                                value: division,
                                label: division,
                            }))}
                        />
                        <FilterSelect
                            label="Lembur"
                            value={overtimeFilter}
                            onChange={setOvertimeFilter}
                            allLabel="Semua lembur"
                            icon={
                                <Timer className="h-3.5 w-3.5 text-[var(--violet)]" />
                            }
                            options={[
                                { value: 'ADA', label: 'Ada lembur' },
                                { value: 'TIDAK', label: 'Tidak ada lembur' },
                            ]}
                        />
                    </>
                }
            />

            <TableCard
                title="Presensi Harian"
                description={`${filtered.length} dari ${monthRows.length} baris · ${chartMonthLabel}`}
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
                    />
                }
            >
                <div className="table-wrap">
                    <table className="data table-refined">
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
                                    <tr
                                        key={row.id}
                                        onClick={() => setDetailRow(row)}
                                        className={`cursor-pointer ${
                                            openRowId === row.id ||
                                            detailRow?.id === row.id
                                                ? 'is-selected'
                                                : ''
                                        }`}
                                    >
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
                                        <td
                                            className="text-right"
                                            onClick={(event) =>
                                                event.stopPropagation()
                                            }
                                        >
                                            <ActionMenu
                                                ariaLabel={`Aksi presensi ${row.employee}`}
                                                headerMeta={row.nip}
                                                onOpenChange={(open) =>
                                                    setOpenRowId((current) =>
                                                        open
                                                            ? row.id
                                                            : current === row.id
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
                                                            setDetailRow(row),
                                                    },
                                                    ...(canManage
                                                        ? [
                                                              {
                                                                  key: 'edit',
                                                                  label: row.hasLog
                                                                      ? 'Koreksi'
                                                                      : 'Catat',
                                                                  icon: (
                                                                      <Pencil className="h-3.5 w-3.5" />
                                                                  ),
                                                                  iconClass:
                                                                      'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                  hint: row.is_locked
                                                                      ? 'Terkunci payroll'
                                                                      : undefined,
                                                                  disabled:
                                                                      row.is_locked,
                                                                  onClick: () =>
                                                                      openManualForm(
                                                                          row,
                                                                      ),
                                                              },
                                                          ]
                                                        : []),
                                                    ...(canManage &&
                                                    row.hasLog &&
                                                    !row.is_locked
                                                        ? [
                                                              {
                                                                  key: 'delete',
                                                                  label: 'Hapus',
                                                                  icon: (
                                                                      <Trash2 className="h-3.5 w-3.5" />
                                                                  ),
                                                                  iconClass:
                                                                      'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                  tone: 'danger' as const,
                                                                  dividerBefore: true,
                                                                  onClick: () =>
                                                                      setDeletingLog(
                                                                          row,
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
            </TableCard>

            <FormDialog
                open={manualOpen}
                size="form"
                title="Form Presensi & Penyesuaian Kehadiran"
                description="Catat kehadiran harian, jam kerja aktual, maupun penyesuaian poin manual."
                submitLabel="Simpan Presensi"
                processing={form.processing}
                onClose={closeManual}
                onSubmit={submit}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <Award className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                {form.data.custom_point_override.trim()
                                    ? 'Poin Override'
                                    : 'Poin Presensi'}
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {form.data.custom_point_override.trim()
                                    ? `${form.data.custom_point_override} pts`
                                    : 'Otomatis'}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex items-center gap-1.5">
                        <UserRound className="h-3.5 w-3.5 shrink-0" />
                        Pegawai aktif:{' '}
                        <strong className="t-strong">
                            {selectedEmployee?.full_name ?? '-'}
                        </strong>
                        {selectedEmployee && ` (${selectedEmployee.nip})`}
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    {formError && (
                        <div
                            className="flex items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs font-medium text-[var(--bad)]"
                            role="alert"
                        >
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{formError}</span>
                        </div>
                    )}

                    <FormErrorSummary
                        errors={form.errors}
                        title="Presensi belum dapat disimpan"
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Ikuti lima langkah berikut. Bagian bertanda * wajib diisi, sedangkan langkah override boleh dilewati."
                        steps={[
                            {
                                title: 'Pilih pegawai & tanggal',
                                description:
                                    'Cari berdasarkan nama atau NIP, lalu pastikan tanggal presensi benar.',
                            },
                            {
                                title: 'Tentukan status kehadiran',
                                description:
                                    'Pilih kondisi sebenarnya agar poin dan potongan dihitung tepat.',
                            },
                            {
                                title: 'Isi jam kerja aktual',
                                description:
                                    'Jam masuk dan keluar hanya aktif untuk status Hadir.',
                            },
                            {
                                title: 'Periksa lembur & keterlambatan',
                                description:
                                    'Isi bila ada tambahan jam atau menit telat.',
                            },
                            {
                                title: 'Override hanya bila perlu',
                                description:
                                    'Sertakan alasan agar perubahan mudah diaudit.',
                            },
                        ]}
                        note="Poin dan potongan tetap dihitung server. Form ini hanya mencatat kondisi aktual dan penyesuaian yang disetujui."
                    />

                    <FormSection
                        step={1}
                        title="Identitas & Waktu Dasar"
                        description={
                            rowLocked
                                ? 'Pegawai terkunci dari baris presensi yang dikoreksi.'
                                : 'Pilih pegawai yang bersangkutan dan tentukan tanggal presensi.'
                        }
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-7">
                                <div className="mb-1.5 flex items-center justify-between px-1">
                                    <label className="text-xs font-semibold">
                                        Pegawai{' '}
                                        <span className="text-[var(--brand)]">
                                            *
                                        </span>
                                    </label>
                                    {rowLocked ? (
                                        <span className="chip chip-neutral inline-flex items-center gap-1 text-[10px]">
                                            <Lock className="h-3 w-3" />
                                            Dari baris
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand)] hover:underline"
                                            onClick={openEmployeePicker}
                                        >
                                            <Users className="h-3 w-3" />
                                            {selectedEmployee
                                                ? 'Ganti Pegawai'
                                                : 'Pilih Pegawai'}
                                        </button>
                                    )}
                                </div>
                                {rowLocked ? (
                                    <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-xs font-bold text-white shadow-sm">
                                                {initials(
                                                    selectedEmployee?.full_name ??
                                                        '?',
                                                )}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2">
                                                    <span className="t-strong truncate text-xs font-bold sm:text-sm">
                                                        {selectedEmployee?.full_name ??
                                                            '-'}
                                                    </span>
                                                    <span className="chip chip-neutral text-[10px]">
                                                        {selectedEmployee?.nip}
                                                    </span>
                                                </span>
                                                <span className="t-muted mt-0.5 block truncate text-[11px]">
                                                    {selectedEmployee?.division ??
                                                        'Tanpa divisi'}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)]">
                                            <Lock className="h-3.5 w-3.5" />
                                        </span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-left transition-colors hover:border-[var(--brand)] hover:bg-[var(--surface)]"
                                        onClick={openEmployeePicker}
                                    >
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span
                                                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold shadow-sm ${
                                                    selectedEmployee
                                                        ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white'
                                                        : 'border border-dashed border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-3)]'
                                                }`}
                                            >
                                                {selectedEmployee ? (
                                                    initials(
                                                        selectedEmployee.full_name,
                                                    )
                                                ) : (
                                                    <UserRound className="h-4 w-4" />
                                                )}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2">
                                                    <span
                                                        className={`truncate text-xs font-bold sm:text-sm ${
                                                            selectedEmployee
                                                                ? 't-strong'
                                                                : 't-muted'
                                                        }`}
                                                    >
                                                        {selectedEmployee?.full_name ??
                                                            'Pilih pegawai'}
                                                    </span>
                                                    {selectedEmployee && (
                                                        <span className="chip chip-neutral text-[10px]">
                                                            {
                                                                selectedEmployee.nip
                                                            }
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="t-muted mt-0.5 block truncate text-[11px]">
                                                    {selectedEmployee
                                                        ? (selectedEmployee.division ??
                                                          'Tanpa divisi')
                                                        : 'Klik untuk mencari nama atau NIP'}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)]">
                                            <ChevronRight className="h-4 w-4" />
                                        </span>
                                    </button>
                                )}
                            </div>

                            <div className="md:col-span-5">
                                <div className="mb-1.5 flex items-center justify-between px-1">
                                    <label className="text-xs font-semibold">
                                        Tanggal Presensi{' '}
                                        <span className="text-[var(--brand)]">
                                            *
                                        </span>
                                    </label>
                                    {rowLocked ? (
                                        <span className="chip chip-neutral inline-flex items-center gap-1 text-[10px]">
                                            <Lock className="h-3 w-3" />
                                            Dari baris
                                        </span>
                                    ) : (
                                        <span className="t-muted text-[10px]">
                                            1 tanggal
                                        </span>
                                    )}
                                </div>
                                <DatePicker
                                    label="Tanggal Presensi"
                                    value={form.data.log_date}
                                    onChange={changeLogDate}
                                    fullWidth
                                    showLabel={false}
                                    disabled={rowLocked}
                                />
                                <p className="t-muted mt-1.5 flex items-center justify-between px-1 text-[11px]">
                                    <span>Format tampilan:</span>
                                    <span className="num font-semibold">
                                        {readableDate(form.data.log_date)}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Status Kehadiran"
                        description="Tentukan status utama presensi dan kategori ketepatan waktu."
                    >
                        <div className="space-y-4">
                            <div>
                                <label className="mb-2 block px-1 text-xs font-semibold">
                                    Kehadiran{' '}
                                    <span className="text-[var(--brand)]">
                                        *
                                    </span>
                                </label>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                                    {attendanceOptions.map((option) => {
                                        const active =
                                            form.data.presence_status ===
                                            option.value;

                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition-all ${
                                                    active
                                                        ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--ink-text)] shadow-sm'
                                                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)] hover:border-[var(--border-strong)] hover:bg-[var(--surface)]'
                                                }`}
                                                onClick={() =>
                                                    changePresenceStatus(
                                                        option.value,
                                                    )
                                                }
                                            >
                                                <span className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold">
                                                        {option.label}
                                                    </span>
                                                    <span
                                                        className="h-2 w-2 rounded-full"
                                                        style={{
                                                            background:
                                                                option.tone,
                                                        }}
                                                    />
                                                </span>
                                                <span
                                                    className={`mt-1.5 text-[10px] leading-snug ${
                                                        active
                                                            ? 'opacity-70'
                                                            : 't-muted'
                                                    }`}
                                                >
                                                    {option.description}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block px-1 text-xs font-semibold">
                                    Ketepatan Waktu Masuk
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {punctualityOptions.map((option) => {
                                        const active =
                                            form.data.punctuality_status ===
                                            option.value;
                                        const disabled =
                                            isWorkTimeDisabled &&
                                            option.value !== '';

                                        return (
                                            <button
                                                key={option.value || 'none'}
                                                type="button"
                                                disabled={disabled}
                                                className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all disabled:pointer-events-none disabled:opacity-40 ${
                                                    active
                                                        ? 'border-transparent bg-gradient-to-r from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm'
                                                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)] hover:bg-[var(--surface)]'
                                                }`}
                                                onClick={() => {
                                                    form.setData(
                                                        'punctuality_status',
                                                        option.value,
                                                    );
                                                    if (
                                                        option.value ===
                                                        'TEPAT_WAKTU'
                                                    ) {
                                                        form.setData(
                                                            'late_minutes',
                                                            '0',
                                                        );
                                                    }
                                                }}
                                            >
                                                {option.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    <div className="grid gap-4 lg:grid-cols-12">
                        <FormSection
                            step={3}
                            title="Detail Jam Kerja"
                            description="Waktu check-in dan check-out aktual."
                            className="lg:col-span-7"
                        >
                            <div className="mb-2 flex justify-end">
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                        workDuration.invalid
                                            ? 'bg-[var(--bad-bg)] text-[var(--bad)]'
                                            : isWorkTimeDisabled
                                              ? 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-3)]'
                                              : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                                    }`}
                                >
                                    {isWorkTimeDisabled && (
                                        <Lock className="h-3 w-3" />
                                    )}
                                    {isWorkTimeDisabled
                                        ? 'Tidak aktif'
                                        : workDuration.text}
                                </span>
                            </div>
                            <TimeRangePicker
                                label="Jam Kerja"
                                startValue={form.data.scan_in}
                                endValue={form.data.scan_out}
                                onChange={changeWorkTime}
                                dateLabel={readableDate(form.data.log_date)}
                                defaultStart="08:00"
                                defaultEnd="17:00"
                                disabled={isWorkTimeDisabled}
                                fullWidth
                            />
                            <span className="t-muted mt-1.5 block px-1 text-[10px]">
                                Format: {readableDateTime(form.data.scan_in)} —{' '}
                                {readableDateTime(form.data.scan_out)}
                            </span>
                        </FormSection>

                        <FormSection
                            step={4}
                            title="Lembur & Keterlambatan"
                            description="Durasi tambahan dan penalti telat."
                            className="lg:col-span-5"
                        >
                            {isWorkTimeDisabled && (
                                <div className="mb-3 flex justify-end">
                                    <span className="chip chip-neutral inline-flex items-center gap-1.5">
                                        <Lock className="h-3 w-3" />
                                        Tidak aktif — status bukan Hadir
                                    </span>
                                </div>
                            )}
                            <div
                                className={`space-y-3.5 ${
                                    isWorkTimeDisabled
                                        ? 'pointer-events-none opacity-50 saturate-0'
                                        : ''
                                }`}
                            >
                                <div>
                                    <label
                                        htmlFor="attendance-overtime"
                                        className="mb-1.5 block px-1 text-xs font-semibold"
                                    >
                                        Jam Lembur
                                    </label>
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                        <Timer className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                                        <input
                                            id="attendance-overtime"
                                            type="number"
                                            min={0}
                                            step="0.5"
                                            disabled={isWorkTimeDisabled}
                                            value={form.data.overtime_hours}
                                            onChange={(event) =>
                                                form.setData(
                                                    'overtime_hours',
                                                    event.target.value,
                                                )
                                            }
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none"
                                        />
                                        <span className="chip chip-neutral shrink-0 text-[10px]">
                                            Jam
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="attendance-late"
                                        className="mb-1.5 block px-1 text-xs font-semibold"
                                    >
                                        Menit Telat
                                    </label>
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                        <AlertCircle className="h-4 w-4 shrink-0 text-[var(--warn)]" />
                                        <input
                                            id="attendance-late"
                                            type="number"
                                            min={0}
                                            disabled={isWorkTimeDisabled}
                                            value={form.data.late_minutes}
                                            onChange={(event) => {
                                                form.setData(
                                                    'late_minutes',
                                                    event.target.value,
                                                );
                                                if (
                                                    Number(event.target.value) >
                                                        0 &&
                                                    form.data
                                                        .presence_status ===
                                                        'HADIR'
                                                ) {
                                                    form.setData(
                                                        'punctuality_status',
                                                        'TERLAMBAT_1',
                                                    );
                                                }
                                            }}
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none"
                                        />
                                        <span className="chip chip-neutral shrink-0 text-[10px]">
                                            Menit
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </FormSection>
                    </div>

                    <FormSection
                        step={5}
                        title="Penyesuaian Manual (Override)"
                        description="Gunakan hanya bila perlu koreksi poin di luar aturan otomatis."
                        accent
                    >
                        <div className="mb-3 flex justify-end">
                            <span className="chip chip-neutral text-[10px]">
                                Opsional
                            </span>
                        </div>
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-4">
                                <label
                                    htmlFor="attendance-custom-point"
                                    className="mb-1.5 block px-1 text-xs font-semibold"
                                >
                                    Custom Point{' '}
                                    <span className="t-muted font-normal">
                                        (opsional)
                                    </span>
                                </label>
                                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                    <input
                                        id="attendance-custom-point"
                                        type="number"
                                        step="0.1"
                                        value={form.data.custom_point_override}
                                        onChange={(event) =>
                                            form.setData(
                                                'custom_point_override',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Kosongkan untuk otomatis"
                                        style={{ boxShadow: 'none' }}
                                        className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-bold outline-none placeholder:text-[var(--text-3)] sm:text-sm"
                                    />
                                    <span className="chip chip-brand shrink-0 text-[10px]">
                                        Poin
                                    </span>
                                </div>
                                <p className="t-muted mt-1 px-1 text-[10px]">
                                    Kosongkan untuk memakai poin otomatis
                                    sistem.
                                </p>
                            </div>

                            <div className="md:col-span-8">
                                <label
                                    htmlFor="attendance-custom-note"
                                    className="mb-1.5 block px-1 text-xs font-semibold"
                                >
                                    Catatan Override{' '}
                                    {form.data.custom_point_override.trim() ? (
                                        <span className="text-[var(--brand)]">
                                            *
                                        </span>
                                    ) : (
                                        <span className="t-muted font-normal">
                                            (opsional)
                                        </span>
                                    )}
                                </label>
                                <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-3)]" />
                                    <textarea
                                        id="attendance-custom-note"
                                        rows={2}
                                        value={form.data.custom_point_note}
                                        onChange={(event) =>
                                            form.setData(
                                                'custom_point_note',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Tuliskan alasan penyesuaian presensi atau perubahan poin secara manual…"
                                        style={{ boxShadow: 'none' }}
                                        className="min-h-0 w-full flex-1 resize-none border-0 bg-transparent p-0 text-xs leading-relaxed outline-none placeholder:text-[var(--text-3)]"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-4">
                            <label
                                htmlFor="attendance-correction-reason"
                                className="mb-1.5 block px-1 text-xs font-semibold"
                            >
                                Alasan Koreksi{' '}
                                {rowLocked ? (
                                    <span className="text-[var(--brand)]">
                                        *
                                    </span>
                                ) : (
                                    <span className="t-muted font-normal">
                                        (opsional)
                                    </span>
                                )}
                            </label>
                            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-3)]" />
                                <textarea
                                    id="attendance-correction-reason"
                                    rows={2}
                                    value={form.data.correction_reason}
                                    onChange={(event) =>
                                        form.setData(
                                            'correction_reason',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Jelaskan alasan koreksi, misalnya salah impor atau perbaikan jam…"
                                    style={{ boxShadow: 'none' }}
                                    className="min-h-0 w-full flex-1 resize-none border-0 bg-transparent p-0 text-xs leading-relaxed outline-none placeholder:text-[var(--text-3)]"
                                />
                            </div>
                        </div>
                    </FormSection>

                    <div className="t-muted flex items-start gap-2 text-[11px]">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Poin dan potongan dihitung server berdasarkan tabel
                        keputusan yang berlaku.
                    </div>
                </div>
            </FormDialog>

            {detailRow && (
                <AttendanceDetailDrawer
                    row={detailRow}
                    canEdit={canManage}
                    onClose={() => setDetailRow(null)}
                    onEdit={() => detailRow && openManualForm(detailRow)}
                />
            )}

            <ConfirmDialog
                open={deletingLog !== null}
                title="Hapus baris presensi?"
                description={
                    deletingLog
                        ? `Baris ${deletingLog.employee} tanggal ${shortDate(deletingLog.log_date)} akan dihapus permanen dan tidak dihitung ke payroll.`
                        : undefined
                }
                confirmLabel="Hapus"
                tone="danger"
                processing={deleteProcessing}
                onConfirm={deleteLog}
                onClose={() => setDeletingLog(null)}
            />

            {employeePickerOpen &&
                createPortal(
                    <div
                        className="bg-[var(--ink)]/35 fixed inset-0 z-[110] flex items-center justify-center p-3 backdrop-blur-sm sm:p-5"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setEmployeePickerOpen(false);
                            }
                        }}
                    >
                        <div
                            className="flex max-h-[88vh] w-[min(680px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
                            role="dialog"
                            aria-modal="true"
                            aria-label="Pilih Data Pegawai"
                        >
                            <div className="border-b border-[var(--border)] p-4 sm:p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                                            <Users className="h-4 w-4" />
                                        </span>
                                        <div>
                                            <h2 className="display t-strong text-base font-bold sm:text-lg">
                                                Pilih Data Pegawai
                                            </h2>
                                            <p className="t-muted mt-0.5 text-xs">
                                                Cari nama, NIP, atau filter
                                                divisi.
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className="icon-btn"
                                        onClick={() =>
                                            setEmployeePickerOpen(false)
                                        }
                                        aria-label="Tutup pilih pegawai"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>

                                <div className="mt-4 flex items-center gap-2">
                                    <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-transparent bg-[var(--surface-2)] px-4 py-2.5 transition-colors focus-within:border-[var(--border-strong)] focus-within:bg-[var(--surface)]">
                                        <Search className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                                        <input
                                            ref={employeeSearchRef}
                                            type="text"
                                            value={employeeSearch}
                                            onChange={(event) =>
                                                setEmployeeSearch(
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Cari nama pegawai atau NIP…"
                                            style={{ boxShadow: 'none' }}
                                            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-medium outline-none placeholder:text-[var(--text-3)] sm:text-sm"
                                        />
                                        {employeeSearch && (
                                            <button
                                                type="button"
                                                className="text-[var(--text-3)] hover:text-[var(--text)]"
                                                onClick={() =>
                                                    setEmployeeSearch('')
                                                }
                                                aria-label="Hapus pencarian"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    <span className="chip chip-neutral shrink-0">
                                        {pickerEmployees.length} pegawai
                                    </span>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                                            !employeeDivisionFilter
                                                ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)]'
                                        }`}
                                        onClick={() =>
                                            setEmployeeDivisionFilter('')
                                        }
                                    >
                                        Semua Divisi
                                    </button>
                                    {divisions.map((division) => (
                                        <button
                                            key={division}
                                            type="button"
                                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                                                employeeDivisionFilter ===
                                                division
                                                    ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                    : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)]'
                                            }`}
                                            onClick={() =>
                                                setEmployeeDivisionFilter(
                                                    division,
                                                )
                                            }
                                        >
                                            {division}
                                        </button>
                                    ))}
                                    {(employeeSearch ||
                                        employeeDivisionFilter) && (
                                        <button
                                            type="button"
                                            className="ml-auto text-[11px] font-semibold text-[var(--brand)] hover:underline"
                                            onClick={() => {
                                                setEmployeeSearch('');
                                                setEmployeeDivisionFilter('');
                                            }}
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[var(--surface-2)] p-3 sm:p-4">
                                {pickerEmployees.length > 0 ? (
                                    pickerEmployees.map((employee) => {
                                        const selected =
                                            String(employee.id) ===
                                            employeeDraftId;

                                        return (
                                            <button
                                                key={employee.id}
                                                type="button"
                                                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all sm:px-4 ${
                                                    selected
                                                        ? 'border-[var(--brand)] bg-[var(--surface)] shadow-sm ring-2 ring-[var(--brand-soft)]'
                                                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                                                }`}
                                                onClick={() =>
                                                    setEmployeeDraftId(
                                                        String(employee.id),
                                                    )
                                                }
                                                onDoubleClick={() => {
                                                    form.setData(
                                                        'employee_id',
                                                        String(employee.id),
                                                    );
                                                    setEmployeePickerOpen(
                                                        false,
                                                    );
                                                }}
                                            >
                                                <span className="flex min-w-0 items-center gap-3">
                                                    <span
                                                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold ${
                                                            selected
                                                                ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white'
                                                                : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                                                        }`}
                                                    >
                                                        {initials(
                                                            employee.full_name,
                                                        )}
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="flex flex-wrap items-center gap-2">
                                                            <span className="t-strong truncate text-xs font-bold sm:text-sm">
                                                                {
                                                                    employee.full_name
                                                                }
                                                            </span>
                                                            <span className="chip chip-neutral text-[10px]">
                                                                {employee.nip}
                                                            </span>
                                                        </span>
                                                        <span className="t-muted mt-0.5 flex items-center gap-1.5 truncate text-[11px]">
                                                            <Briefcase className="h-3 w-3 shrink-0" />
                                                            {employee.division ??
                                                                'Tanpa divisi'}
                                                        </span>
                                                    </span>
                                                </span>
                                                <span
                                                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                                                        selected
                                                            ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                            : 'border border-[var(--border-strong)] text-transparent'
                                                    }`}
                                                >
                                                    <Check className="h-3.5 w-3.5" />
                                                </span>
                                            </button>
                                        );
                                    })
                                ) : (
                                    <div className="grid min-h-40 place-items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
                                        <div>
                                            <Search className="t-muted mx-auto h-6 w-6" />
                                            <p className="t-strong mt-2 text-sm font-semibold">
                                                Pegawai tidak ditemukan
                                            </p>
                                            <p className="t-muted mt-0.5 text-xs">
                                                Ubah pencarian atau filter
                                                divisi.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] p-4">
                                <span className="t-muted truncate text-[11px]">
                                    Dipilih:{' '}
                                    {employees.find(
                                        (employee) =>
                                            String(employee.id) ===
                                            employeeDraftId,
                                    )?.full_name ?? '-'}
                                </span>
                                <div className="flex shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-soft btn-sm"
                                        onClick={() =>
                                            setEmployeePickerOpen(false)
                                        }
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={confirmEmployee}
                                        disabled={!employeeDraftId}
                                    >
                                        Pilih Pegawai
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </AuthenticatedLayout>
    );
}
