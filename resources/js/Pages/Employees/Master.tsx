import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import TimeRangePicker from '@/Components/ui/TimeRangePicker';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Briefcase,
    Building2,
    CalendarOff,
    Clock,
    Filter,
    Plus,
    X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Division = { id: number; code: string; name: string; is_active: boolean };
type JobRole = {
    id: number;
    name: string;
    position_level: string;
    division?: { name: string };
    description?: string;
    is_active: boolean;
};
type Schedule = {
    id: number;
    name: string;
    standard_in_time: string;
    standard_out_time: string;
    grace_period_minutes: number;
    late_tier1_minutes: number;
    active_days: number[];
    is_active: boolean;
};
type Calendar = {
    id: number;
    calendar_date: string;
    name: string;
    day_type: string;
    note?: string;
};
type MasterDelete =
    | { kind: 'division'; id: number; name: string }
    | { kind: 'job-role'; id: number; name: string }
    | { kind: 'work-schedule'; id: number; name: string };

const masterDeleteLabels: Record<MasterDelete['kind'], string> = {
    division: 'divisi',
    'job-role': 'jabatan',
    'work-schedule': 'jadwal kerja',
};

const dayLabels: Record<number, string> = {
    1: 'Sen',
    2: 'Sel',
    3: 'Rab',
    4: 'Kam',
    5: 'Jum',
    6: 'Sab',
    7: 'Min',
};

const dayTypeChip = (dayType: string) => {
    if (dayType === 'CUTI') return 'chip chip-info';
    if (dayType === 'CUTI_BERSAMA') return 'chip chip-info';
    if (dayType === 'MINGGU_LEMBUR') return 'chip chip-warn';

    return 'chip chip-neutral';
};

const dayTypeLabel = (dayType: string) => {
    if (dayType === 'CUTI') return 'Cuti';
    if (dayType === 'CUTI_BERSAMA') return 'Cuti Bersama';
    if (dayType === 'MINGGU_LEMBUR') return 'Minggu Lembur';
    if (dayType === 'LIBUR') return 'Libur';

    return dayType;
};

export default function EmployeeMaster({
    divisions,
    jobRoles,
    workSchedules,
    workCalendars,
}: {
    divisions: Division[];
    jobRoles: JobRole[];
    workSchedules: Schedule[];
    workCalendars: Calendar[];
}) {
    const activeTab = usePageTab(
        ['divisions', 'job-roles', 'work-schedules', 'work-calendars'] as const,
        'divisions',
    );
    const [editingDivision, setEditingDivision] = useState<Division | null>(
        null,
    );
    const [editingRole, setEditingRole] = useState<JobRole | null>(null);
    const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(
        null,
    );
    const [editingCalendar, setEditingCalendar] = useState<Calendar | null>(
        null,
    );
    const [calendarToDelete, setCalendarToDelete] = useState<Calendar | null>(
        null,
    );
    const [masterToDelete, setMasterToDelete] = useState<MasterDelete | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);
    const [divisionOpen, setDivisionOpen] = useState(false);
    const [roleOpen, setRoleOpen] = useState(false);
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('');
    const [roleDivisionFilter, setRoleDivisionFilter] = useState('');
    const [dayTypeFilter, setDayTypeFilter] = useState('');

    const debouncedQuery = useDebouncedValue(query);
    const filteredDivisions = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return divisions.filter((division) => {
            if (
                needle &&
                ![division.code, division.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (activeFilter === '1' && !division.is_active) return false;
            if (activeFilter === '0' && division.is_active) return false;

            return true;
        });
    }, [divisions, debouncedQuery, activeFilter]);
    const filteredRoles = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return jobRoles.filter((role) => {
            if (
                needle &&
                ![role.name, role.division?.name]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (activeFilter === '1' && !role.is_active) return false;
            if (activeFilter === '0' && role.is_active) return false;
            if (
                roleDivisionFilter &&
                role.division?.name !== roleDivisionFilter
            ) {
                return false;
            }

            return true;
        });
    }, [jobRoles, debouncedQuery, activeFilter, roleDivisionFilter]);
    const filteredSchedules = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return workSchedules.filter((schedule) => {
            if (needle && !schedule.name.toLowerCase().includes(needle)) {
                return false;
            }
            if (activeFilter === '1' && !schedule.is_active) return false;
            if (activeFilter === '0' && schedule.is_active) return false;

            return true;
        });
    }, [workSchedules, debouncedQuery, activeFilter]);
    const filteredCalendars = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return workCalendars.filter((calendar) => {
            if (
                needle &&
                ![calendar.name, calendar.calendar_date].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (dayTypeFilter && calendar.day_type !== dayTypeFilter) {
                return false;
            }

            return true;
        });
    }, [workCalendars, debouncedQuery, dayTypeFilter]);
    const divisionPagination = usePagination(filteredDivisions);
    const rolePagination = usePagination(filteredRoles);
    const schedulePagination = usePagination(filteredSchedules);
    const calendarPagination = usePagination(filteredCalendars);
    const activeFilters = (
        activeTab === 'work-calendars'
            ? [query.trim(), dayTypeFilter]
            : [
                  query.trim(),
                  activeFilter,
                  activeTab === 'job-roles' ? roleDivisionFilter : '',
              ]
    ).filter(Boolean).length;
    const filterColumns = activeTab === 'job-roles' ? 3 : 2;
    const searchPlaceholder =
        activeTab === 'divisions'
            ? 'Cari kode atau nama divisi…'
            : activeTab === 'job-roles'
              ? 'Cari nama jabatan atau divisi…'
              : activeTab === 'work-schedules'
                ? 'Cari nama jadwal…'
                : 'Cari nama atau tanggal kalender…';

    const currentMeta =
        activeTab === 'divisions'
            ? {
                  label: 'divisi',
                  total: divisions.length,
                  filtered: filteredDivisions.length,
              }
            : activeTab === 'job-roles'
              ? {
                    label: 'jabatan',
                    total: jobRoles.length,
                    filtered: filteredRoles.length,
                }
              : activeTab === 'work-schedules'
                ? {
                      label: 'jadwal',
                      total: workSchedules.length,
                      filtered: filteredSchedules.length,
                  }
                : {
                      label: 'kalender',
                      total: workCalendars.length,
                      filtered: filteredCalendars.length,
                  };
    const filterChips: {
        key: string;
        label: string;
        onClear: () => void;
    }[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (activeTab !== 'work-calendars' && activeFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${activeFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            onClear: () => setActiveFilter(''),
        });
    }
    if (activeTab === 'job-roles' && roleDivisionFilter) {
        filterChips.push({
            key: 'role-division',
            label: `Divisi: ${roleDivisionFilter}`,
            onClear: () => setRoleDivisionFilter(''),
        });
    }
    if (activeTab === 'work-calendars' && dayTypeFilter) {
        filterChips.push({
            key: 'day-type',
            label: `Tipe: ${dayTypeLabel(dayTypeFilter)}`,
            onClear: () => setDayTypeFilter(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setActiveFilter('');
        setRoleDivisionFilter('');
        setDayTypeFilter('');
    };

    const divisionForm = useForm({ code: '', name: '', is_active: true });
    const roleForm = useForm({
        name: '',
        division_id: String(divisions[0]?.id ?? ''),
        position_level: 'STAFF',
        description: '',
        is_active: true,
    });
    const scheduleForm = useForm({
        name: '',
        standard_in_time: '08:00',
        standard_out_time: '17:00',
        grace_period_minutes: '10',
        late_tier1_minutes: '30',
        active_days: '1,2,3,4,5,6',
        is_active: true,
    });
    const calendarForm = useForm({
        calendar_date: today(),
        name: '',
        day_type: 'LIBUR',
        note: '',
    });

    const divisionOptions: SearchableSelectOption[] = useMemo(
        () =>
            divisions.map((division) => ({
                value: String(division.id),
                label: division.name,
                description: `Kode ${division.code}`,
                meta: division.is_active ? 'Aktif' : 'Nonaktif',
                group: division.is_active ? 'Divisi aktif' : 'Divisi nonaktif',
            })),
        [divisions],
    );

    const closeDivisionForm = () => {
        setDivisionOpen(false);
        setEditingDivision(null);
        divisionForm.reset();
    };
    const closeRoleForm = () => {
        setRoleOpen(false);
        setEditingRole(null);
        roleForm.reset();
    };
    const closeScheduleForm = () => {
        setScheduleOpen(false);
        setEditingSchedule(null);
        scheduleForm.reset();
    };
    const closeCalendarForm = () => {
        setCalendarOpen(false);
        setEditingCalendar(null);
        calendarForm.reset();
    };

    const openCreateDivision = () => {
        setEditingDivision(null);
        divisionForm.reset();
        setDivisionOpen(true);
    };
    const startEditDivision = (division: Division) => {
        setEditingDivision(division);
        divisionForm.setData({
            code: division.code,
            name: division.name,
            is_active: division.is_active,
        });
        setDivisionOpen(true);
    };
    const openCreateRole = () => {
        setEditingRole(null);
        roleForm.reset();
        setRoleOpen(true);
    };
    const startEditRole = (role: JobRole) => {
        setEditingRole(role);
        roleForm.setData({
            name: role.name,
            division_id: String(
                role.division?.name
                    ? (divisions.find(
                          (division) => division.name === role.division?.name,
                      )?.id ?? '')
                    : '',
            ),
            position_level: role.position_level,
            description: role.description ?? '',
            is_active: role.is_active,
        });
        setRoleOpen(true);
    };
    const openCreateSchedule = () => {
        setEditingSchedule(null);
        scheduleForm.reset();
        setScheduleOpen(true);
    };
    const startEditSchedule = (schedule: Schedule) => {
        setEditingSchedule(schedule);
        scheduleForm.setData({
            name: schedule.name,
            standard_in_time: schedule.standard_in_time,
            standard_out_time: schedule.standard_out_time,
            grace_period_minutes: String(schedule.grace_period_minutes),
            late_tier1_minutes: String(schedule.late_tier1_minutes),
            active_days: (schedule.active_days ?? []).join(','),
            is_active: schedule.is_active,
        });
        setScheduleOpen(true);
    };
    const openCreateCalendar = () => {
        setEditingCalendar(null);
        calendarForm.reset();
        setCalendarOpen(true);
    };

    const startEditCalendar = (calendar: Calendar) => {
        setEditingCalendar(calendar);
        calendarForm.setData({
            calendar_date: calendar.calendar_date,
            name: calendar.name,
            day_type: calendar.day_type,
            note: calendar.note ?? '',
        });
        setCalendarOpen(true);
    };

    const submitDivision = (event: FormEvent) => {
        event.preventDefault();
        if (editingDivision) {
            divisionForm.put(
                route('employees.master.divisions.update', editingDivision.id),
                {
                    onSuccess: () => {
                        setEditingDivision(null);
                        setDivisionOpen(false);
                        divisionForm.reset();
                    },
                },
            );

            return;
        }
        divisionForm.post(route('employees.master.divisions.store'), {
            onSuccess: () => {
                setDivisionOpen(false);
                divisionForm.reset();
            },
        });
    };
    const submitRole = (event: FormEvent) => {
        event.preventDefault();
        if (editingRole) {
            roleForm.put(
                route('employees.master.job-roles.update', editingRole.id),
                {
                    onSuccess: () => {
                        setEditingRole(null);
                        setRoleOpen(false);
                        roleForm.reset();
                    },
                },
            );

            return;
        }
        roleForm.post(route('employees.master.job-roles.store'), {
            onSuccess: () => {
                setRoleOpen(false);
                roleForm.reset();
            },
        });
    };
    const submitSchedule = (event: FormEvent) => {
        event.preventDefault();
        scheduleForm.transform((data) => ({
            ...data,
            active_days: data.active_days
                .split(',')
                .map((day) => Number(day.trim()))
                .filter(Boolean),
        }));
        if (editingSchedule) {
            scheduleForm.put(
                route(
                    'employees.master.work-schedules.update',
                    editingSchedule.id,
                ),
                {
                    onSuccess: () => {
                        setEditingSchedule(null);
                        setScheduleOpen(false);
                        scheduleForm.reset();
                    },
                },
            );

            return;
        }
        scheduleForm.post(route('employees.master.work-schedules.store'), {
            onSuccess: () => {
                setScheduleOpen(false);
                scheduleForm.reset();
            },
        });
    };
    const submitCalendar = (event: FormEvent) => {
        event.preventDefault();

        if (editingCalendar) {
            calendarForm.put(
                route(
                    'employees.master.work-calendars.update',
                    editingCalendar.id,
                ),
                {
                    onSuccess: () => closeCalendarForm(),
                },
            );
            return;
        }

        calendarForm.post(route('employees.master.work-calendars.store'), {
            onSuccess: () => closeCalendarForm(),
        });
    };

    const confirmDeleteMaster = () => {
        if (!masterToDelete) return;

        const routes = {
            division: 'employees.master.divisions.destroy',
            'job-role': 'employees.master.job-roles.destroy',
            'work-schedule': 'employees.master.work-schedules.destroy',
        } as const;

        router.delete(route(routes[masterToDelete.kind], masterToDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setMasterToDelete(null);
            },
        });
    };

    const confirmDeleteCalendar = () => {
        if (!calendarToDelete) return;
        router.delete(
            route(
                'employees.master.work-calendars.destroy',
                calendarToDelete.id,
            ),
            {
                onStart: () => setDeleting(true),
                onFinish: () => {
                    setDeleting(false);
                    setCalendarToDelete(null);
                },
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Master Kepegawaian" />

            <PageHeader
                title="Master Kepegawaian"
                subtitle="Kelola data kepegawaian per tab agar fokus."
                breadcrumb={[{ label: 'SDM' }, { label: 'Master HR' }]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {divisions.length} divisi
                        </span>
                        <span className="chip chip-neutral">
                            {jobRoles.length} jabatan
                        </span>
                    </>
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan master kepegawaian"
                    tabs={[
                        {
                            label: 'Divisi',
                            href: route('employees.master', {
                                tab: 'divisions',
                            }),
                            active: activeTab === 'divisions',
                        },
                        {
                            label: 'Jabatan',
                            href: route('employees.master', {
                                tab: 'job-roles',
                            }),
                            active: activeTab === 'job-roles',
                        },
                        {
                            label: 'Jadwal Kerja',
                            href: route('employees.master', {
                                tab: 'work-schedules',
                            }),
                            active: activeTab === 'work-schedules',
                        },
                        {
                            label: 'Kalender Libur',
                            href: route('employees.master', {
                                tab: 'work-calendars',
                            }),
                            active: activeTab === 'work-calendars',
                        },
                    ]}
                />
            </div>

            <KpiGrid>
                <StatCard
                    label="Divisi"
                    value={<CountUp value={divisions.length} />}
                    icon={Building2}
                    tone="brand"
                    hint={`${divisions.filter((division) => division.is_active).length} aktif`}
                />
                <StatCard
                    label="Jabatan"
                    value={<CountUp value={jobRoles.length} />}
                    icon={Briefcase}
                    tone="info"
                />
                <StatCard
                    label="Jadwal kerja"
                    value={<CountUp value={workSchedules.length} />}
                    icon={Clock}
                    tone="ok"
                    hint={`${workSchedules.filter((schedule) => schedule.is_active).length} aktif`}
                />
                <StatCard
                    label="Kalender"
                    value={<CountUp value={workCalendars.length} />}
                    icon={CalendarOff}
                    tone="violet"
                />
            </KpiGrid>

            <section className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <span
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                            style={{
                                background: 'var(--brand-soft)',
                                color: 'var(--brand)',
                            }}
                        >
                            <Filter className="h-4 w-4" />
                        </span>
                        <div>
                            <h2 className="display t-strong text-sm font-bold">
                                Filter Data
                            </h2>
                            <p className="t-muted mt-0.5 text-xs">
                                Saring {currentMeta.label} pada tab aktif.
                            </p>
                        </div>
                    </div>
                    <span
                        className={
                            filterChips.length > 0
                                ? 'chip chip-brand'
                                : 'chip chip-neutral'
                        }
                    >
                        {currentMeta.filtered} dari {currentMeta.total}{' '}
                        {currentMeta.label}
                    </span>
                </div>

                <div className="mt-4">
                    <FilterBar
                        columns={filterColumns}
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
                            placeholder={searchPlaceholder}
                        />
                        {activeTab === 'work-calendars' ? (
                            <FilterSelect
                                label="Filter tipe kalender"
                                value={dayTypeFilter}
                                onChange={setDayTypeFilter}
                                allLabel="Semua tipe kalender"
                                options={[
                                    { value: 'LIBUR', label: 'Libur' },
                                    { value: 'CUTI', label: 'Cuti' },
                                    {
                                        value: 'CUTI_BERSAMA',
                                        label: 'Cuti Bersama',
                                    },
                                    {
                                        value: 'MINGGU_LEMBUR',
                                        label: 'Minggu Lembur',
                                    },
                                ]}
                            />
                        ) : (
                            <>
                                {activeTab === 'job-roles' && (
                                    <FilterSelect
                                        label="Filter divisi jabatan"
                                        value={roleDivisionFilter}
                                        onChange={setRoleDivisionFilter}
                                        allLabel="Semua divisi"
                                        options={divisions.map((division) => ({
                                            value: division.name,
                                            label: division.name,
                                        }))}
                                    />
                                )}
                                <FilterSelect
                                    label="Filter status entitas"
                                    value={activeFilter}
                                    onChange={setActiveFilter}
                                    allLabel="Semua status"
                                    options={[
                                        { value: '1', label: 'Aktif' },
                                        { value: '0', label: 'Nonaktif' },
                                    ]}
                                />
                            </>
                        )}
                    </FilterBar>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                    {filterChips.length > 0 ? (
                        <>
                            <span className="t-muted mr-1 text-[11px] font-medium">
                                Filter aktif
                            </span>
                            {filterChips.map((chip) => (
                                <button
                                    key={chip.key}
                                    type="button"
                                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)]"
                                    onClick={chip.onClear}
                                    aria-label={`Hapus ${chip.label}`}
                                >
                                    {chip.label}
                                    <X className="h-3 w-3" />
                                </button>
                            ))}
                        </>
                    ) : (
                        <span className="t-muted text-[11px]">
                            Menampilkan semua {currentMeta.label} pada tab ini.
                        </span>
                    )}
                </div>
            </section>

            <div className="flex flex-col gap-5">
                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'divisions'}
                >
                    <SectionHeader
                        title="Divisi"
                        description="Kode singkat dan nama unit kerja."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredDivisions.length} dari{' '}
                                    {divisions.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateDivision}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Divisi
                                </button>
                            </>
                        }
                    />

                    {filteredDivisions.length === 0 ? (
                        <EmptyState
                            icon={Building2}
                            title="Belum ada divisi"
                            description="Tambahkan divisi pertama lewat tombol Tambah Divisi."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {divisionPagination.paged.map(
                                        (division) => (
                                            <tr key={division.id}>
                                                <td className="num t-strong whitespace-nowrap font-semibold">
                                                    {division.code}
                                                </td>
                                                <td>{division.name}</td>
                                                <td>
                                                    <span
                                                        className={
                                                            division.is_active
                                                                ? 'status status-ok'
                                                                : 'status status-muted'
                                                        }
                                                    >
                                                        <span className="dot" />
                                                        {division.is_active
                                                            ? 'Aktif'
                                                            : 'Nonaktif'}
                                                    </span>
                                                </td>
                                                <td className="text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-xs"
                                                            onClick={() =>
                                                                startEditDivision(
                                                                    division,
                                                                )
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
                                                            aria-label={`Hapus divisi ${division.name}`}
                                                            onClick={() =>
                                                                setMasterToDelete(
                                                                    {
                                                                        kind: 'division',
                                                                        id: division.id,
                                                                        name: division.name,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={divisionPagination.page}
                        pageCount={divisionPagination.pageCount}
                        total={divisionPagination.total}
                        perPage={divisionPagination.perPage}
                        start={divisionPagination.start}
                        onPageChange={divisionPagination.setPage}
                        onPerPageChange={divisionPagination.setPerPage}
                        label="divisi"
                    />
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'job-roles'}
                >
                    <SectionHeader
                        title="Jabatan"
                        description="Posisi beserta divisi dan tingkatnya."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredRoles.length} dari{' '}
                                    {jobRoles.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateRole}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Jabatan
                                </button>
                            </>
                        }
                    />

                    {filteredRoles.length === 0 ? (
                        <EmptyState
                            icon={Briefcase}
                            title="Belum ada jabatan"
                            description="Tambahkan jabatan agar pegawai bisa ditempatkan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Jabatan</th>
                                        <th scope="col">Divisi</th>
                                        <th scope="col">Tingkat</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rolePagination.paged.map((role) => (
                                        <tr key={role.id}>
                                            <td className="t-strong font-semibold">
                                                {role.name}
                                            </td>
                                            <td>{role.division?.name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {role.position_level ===
                                                    'PJ_SPV'
                                                        ? 'PJ/SPV'
                                                        : 'Staf'}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        role.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {role.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            startEditRole(role)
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
                                                        aria-label={`Hapus jabatan ${role.name}`}
                                                        onClick={() =>
                                                            setMasterToDelete({
                                                                kind: 'job-role',
                                                                id: role.id,
                                                                name: role.name,
                                                            })
                                                        }
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={rolePagination.page}
                        pageCount={rolePagination.pageCount}
                        total={rolePagination.total}
                        perPage={rolePagination.perPage}
                        start={rolePagination.start}
                        onPageChange={rolePagination.setPage}
                        onPerPageChange={rolePagination.setPerPage}
                        label="jabatan"
                    />
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'work-schedules'}
                >
                    <SectionHeader
                        title="Jadwal Kerja"
                        description="Jam standar, toleransi, dan hari aktif."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredSchedules.length} dari{' '}
                                    {workSchedules.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateSchedule}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Jadwal
                                </button>
                            </>
                        }
                    />

                    {filteredSchedules.length === 0 ? (
                        <EmptyState
                            icon={Clock}
                            title="Belum ada jadwal kerja"
                            description="Buat jadwal agar presensi punya acuan jam."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Jadwal</th>
                                        <th scope="col">Jam</th>
                                        <th scope="col">Hari aktif</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {schedulePagination.paged.map(
                                        (schedule) => (
                                            <tr key={schedule.id}>
                                                <td className="t-strong font-semibold">
                                                    {schedule.name}
                                                </td>
                                                <td className="num whitespace-nowrap">
                                                    {schedule.standard_in_time}–
                                                    {schedule.standard_out_time}
                                                </td>
                                                <td>
                                                    <span className="flex flex-wrap gap-1">
                                                        {(
                                                            schedule.active_days ??
                                                            []
                                                        ).map((day) => (
                                                            <span
                                                                key={`${schedule.id}-${day}`}
                                                                className="chip chip-neutral"
                                                            >
                                                                {dayLabels[
                                                                    day
                                                                ] ?? day}
                                                            </span>
                                                        ))}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            schedule.is_active
                                                                ? 'status status-ok'
                                                                : 'status status-muted'
                                                        }
                                                    >
                                                        <span className="dot" />
                                                        {schedule.is_active
                                                            ? 'Aktif'
                                                            : 'Nonaktif'}
                                                    </span>
                                                </td>
                                                <td className="text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-xs"
                                                            onClick={() =>
                                                                startEditSchedule(
                                                                    schedule,
                                                                )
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
                                                            aria-label={`Hapus jadwal ${schedule.name}`}
                                                            onClick={() =>
                                                                setMasterToDelete(
                                                                    {
                                                                        kind: 'work-schedule',
                                                                        id: schedule.id,
                                                                        name: schedule.name,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={schedulePagination.page}
                        pageCount={schedulePagination.pageCount}
                        total={schedulePagination.total}
                        perPage={schedulePagination.perPage}
                        start={schedulePagination.start}
                        onPageChange={schedulePagination.setPage}
                        onPerPageChange={schedulePagination.setPerPage}
                        label="jadwal"
                    />
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'work-calendars'}
                >
                    <SectionHeader
                        title="Kalender Libur"
                        description="Hari libur, cuti bersama, dan minggu lembur."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredCalendars.length} dari{' '}
                                    {workCalendars.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCreateCalendar}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Kalender
                                </button>
                            </>
                        }
                    />

                    {filteredCalendars.length === 0 ? (
                        <EmptyState
                            icon={CalendarOff}
                            title="Belum ada kalender libur"
                            description="Tambahkan hari libur agar presensi dan payroll akurat."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Tanggal</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Jenis</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {calendarPagination.paged.map(
                                        (calendar) => (
                                            <tr key={calendar.id}>
                                                <td className="num t-strong whitespace-nowrap font-semibold">
                                                    {calendar.calendar_date}
                                                </td>
                                                <td>{calendar.name}</td>
                                                <td>
                                                    <span
                                                        className={dayTypeChip(
                                                            calendar.day_type,
                                                        )}
                                                    >
                                                        {dayTypeLabel(
                                                            calendar.day_type,
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-xs"
                                                            onClick={() =>
                                                                startEditCalendar(
                                                                    calendar,
                                                                )
                                                            }
                                                        >
                                                            Ubah
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger btn-xs"
                                                            onClick={() =>
                                                                setCalendarToDelete(
                                                                    calendar,
                                                                )
                                                            }
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={calendarPagination.page}
                        pageCount={calendarPagination.pageCount}
                        total={calendarPagination.total}
                        perPage={calendarPagination.perPage}
                        start={calendarPagination.start}
                        onPageChange={calendarPagination.setPage}
                        onPerPageChange={calendarPagination.setPerPage}
                        label="kalender"
                    />
                </section>
            </div>

            <FormDialog
                open={divisionOpen}
                title={
                    editingDivision
                        ? `Form Ubah Divisi ${editingDivision.code}`
                        : 'Form Tambah Divisi'
                }
                description="Divisi mengelompokkan jabatan dan pegawai. Kode singkat dipakai pada laporan dan rekap."
                submitLabel={
                    editingDivision ? 'Simpan Divisi' : 'Tambah Divisi'
                }
                processing={divisionForm.processing}
                onClose={closeDivisionForm}
                onSubmit={submitDivision}
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={divisionForm.errors}
                        title="Divisi belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Kode divisi"
                            htmlFor="division-code"
                            error={divisionForm.errors.code}
                            required
                            hint="Kode unik, maks 20 karakter. Contoh: PRD."
                        >
                            <input
                                id="division-code"
                                className="input"
                                placeholder="cth. PRD"
                                value={divisionForm.data.code}
                                onChange={(e) =>
                                    divisionForm.setData('code', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Nama divisi"
                            htmlFor="division-name"
                            error={divisionForm.errors.name}
                            required
                            hint="Nama lengkap unit kerja. Contoh: Produksi."
                        >
                            <input
                                id="division-name"
                                className="input"
                                placeholder="cth. Produksi"
                                value={divisionForm.data.name}
                                onChange={(e) =>
                                    divisionForm.setData('name', e.target.value)
                                }
                            />
                        </Field>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                        <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={divisionForm.data.is_active}
                            onChange={(e) =>
                                divisionForm.setData(
                                    'is_active',
                                    e.target.checked,
                                )
                            }
                        />
                        <span>
                            <span className="t-strong block font-semibold">
                                Divisi aktif
                            </span>
                            <span className="t-muted block text-[11px]">
                                Divisi nonaktif tidak muncul saat menambah
                                jabatan atau pegawai, tetapi data lama tetap
                                tersimpan.
                            </span>
                        </span>
                    </label>
                </div>
            </FormDialog>

            <FormDialog
                open={roleOpen}
                title={
                    editingRole
                        ? `Form Ubah Jabatan ${editingRole.name}`
                        : 'Form Tambah Jabatan'
                }
                description="Jabatan menempel pada satu divisi dan menentukan tingkat (PJ/SPV atau staf)."
                submitLabel={editingRole ? 'Simpan Jabatan' : 'Tambah Jabatan'}
                processing={roleForm.processing}
                onClose={closeRoleForm}
                onSubmit={submitRole}
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={roleForm.errors}
                        title="Jabatan belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Nama jabatan"
                            htmlFor="role-name"
                            error={roleForm.errors.name}
                            required
                            hint="Nama unik, maks 100 karakter. Contoh: Operator Jahit."
                            className="sm:col-span-2"
                        >
                            <input
                                id="role-name"
                                className="input"
                                placeholder="cth. Operator Jahit"
                                value={roleForm.data.name}
                                onChange={(e) =>
                                    roleForm.setData('name', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Divisi"
                            htmlFor="role-division"
                            error={roleForm.errors.division_id}
                            required
                            hint="Menentukan penempatan pegawai yang memakai jabatan ini."
                        >
                            <SearchableSelect
                                id="role-division"
                                value={roleForm.data.division_id}
                                onChange={(value) =>
                                    roleForm.setData('division_id', value)
                                }
                                options={divisionOptions}
                                placeholder="Pilih divisi"
                                searchPlaceholder="Cari nama atau kode divisi…"
                                emptyMessage="Divisi tidak ditemukan"
                                clearable={false}
                                invalid={!!roleForm.errors.division_id}
                                describedBy={
                                    roleForm.errors.division_id
                                        ? 'role-division-error'
                                        : undefined
                                }
                            />
                        </Field>
                        <Field
                            label="Tingkat jabatan"
                            htmlFor="role-level"
                            error={roleForm.errors.position_level}
                            required
                            hint="PJ/SPV dihitung sebagai supervisor pada KPI pegawai."
                        >
                            <select
                                id="role-level"
                                className="select"
                                value={roleForm.data.position_level}
                                onChange={(e) =>
                                    roleForm.setData(
                                        'position_level',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="PJ_SPV">PJ/SPV</option>
                                <option value="STAFF">Staf</option>
                            </select>
                        </Field>
                        <Field
                            label="Deskripsi jabatan"
                            htmlFor="role-description"
                            error={roleForm.errors.description}
                            optional
                            hint="Tugas utama jabatan ini, boleh dikosongkan."
                            className="sm:col-span-2"
                        >
                            <textarea
                                id="role-description"
                                rows={2}
                                className="input"
                                placeholder="cth. Menjahit panel sesuai target SPK"
                                value={roleForm.data.description}
                                onChange={(e) =>
                                    roleForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                        <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={roleForm.data.is_active}
                            onChange={(e) =>
                                roleForm.setData('is_active', e.target.checked)
                            }
                        />
                        <span>
                            <span className="t-strong block font-semibold">
                                Jabatan aktif
                            </span>
                            <span className="t-muted block text-[11px]">
                                Jabatan nonaktif tidak ditawarkan saat menambah
                                atau mengubah pegawai. Pegawai yang sudah
                                memakainya tidak berubah.
                            </span>
                        </span>
                    </label>
                </div>
            </FormDialog>

            <FormDialog
                open={scheduleOpen}
                size="form"
                title={
                    editingSchedule
                        ? `Form Ubah Jadwal ${editingSchedule.name}`
                        : 'Form Tambah Jadwal Kerja'
                }
                description="Tetapkan jam standar, hari aktif, dan toleransi telat yang dipakai presensi."
                submitLabel={
                    editingSchedule ? 'Simpan Jadwal' : 'Tambah Jadwal'
                }
                processing={scheduleForm.processing}
                onClose={closeScheduleForm}
                onSubmit={submitSchedule}
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={scheduleForm.errors}
                        title="Jadwal kerja belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Tiga langkah. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Beri nama & pilih hari aktif',
                                description:
                                    'Hari yang tidak dipilih dianggap libur mingguan saat presensi dihitung.',
                            },
                            {
                                title: 'Tentukan jam standar',
                                description:
                                    'Jam masuk dan pulang menjadi acuan keterlambatan serta pulang cepat.',
                            },
                            {
                                title: 'Atur toleransi telat',
                                description:
                                    'Toleransi menentukan kapan telat dihitung, batas tingkat 1 memisahkan telat ringan dan berat.',
                            },
                        ]}
                        note="Perubahan jadwal berlaku untuk perhitungan presensi berikutnya; riwayat presensi lama tidak dihitung ulang otomatis."
                    />

                    <FormSection
                        step={1}
                        title="Identitas & Hari Aktif"
                        description="Beri nama jadwal yang mudah dikenali, lalu pilih hari kerja yang berlaku."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Nama jadwal"
                                htmlFor="schedule-name"
                                error={scheduleForm.errors.name}
                                required
                                hint="Contoh: Shift Pagi, Shift Malam, Non-Shift Kantor."
                                className="md:col-span-5"
                            >
                                <input
                                    id="schedule-name"
                                    className="input"
                                    placeholder="cth. Shift Pagi"
                                    value={scheduleForm.data.name}
                                    onChange={(e) =>
                                        scheduleForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Hari aktif"
                                htmlFor="schedule-days"
                                error={scheduleForm.errors.active_days}
                                required
                                hint="Angka hari dipisah koma, mis. 1,2,3,4,5 (1 = Senin, 7 = Minggu). Minimal satu hari."
                                className="md:col-span-7"
                            >
                                <input
                                    id="schedule-days"
                                    className="input num"
                                    placeholder="1,2,3,4,5"
                                    value={scheduleForm.data.active_days}
                                    onChange={(e) =>
                                        scheduleForm.setData(
                                            'active_days',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Jam Standar"
                        description="Jam masuk dan jam pulang yang menjadi acuan presensi harian."
                    >
                        <TimeRangePicker
                            label="Jam standar kerja"
                            startValue={scheduleForm.data.standard_in_time}
                            endValue={scheduleForm.data.standard_out_time}
                            onChange={(start, end) => {
                                scheduleForm.setData('standard_in_time', start);
                                scheduleForm.setData('standard_out_time', end);
                            }}
                            defaultStart="08:00"
                            defaultEnd="17:00"
                            fullWidth
                        />
                        {(scheduleForm.errors.standard_in_time ||
                            scheduleForm.errors.standard_out_time) && (
                            <p
                                className="mt-1 text-[11px] font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                            >
                                {scheduleForm.errors.standard_in_time ??
                                    scheduleForm.errors.standard_out_time}
                            </p>
                        )}
                        <p className="t-muted mt-1.5 px-1 text-[11px]">
                            Format 24 jam (HH:mm). Jam pulang tidak boleh lebih
                            awal dari jam masuk.
                        </p>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Toleransi Keterlambatan"
                        description="Tentukan seberapa longgar jam masuk dan batas telat tingkat 1."
                        accent
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Toleransi masuk"
                                htmlFor="schedule-grace"
                                error={scheduleForm.errors.grace_period_minutes}
                                required
                                hint="Menit setelah jam masuk yang masih dianggap tepat waktu. 0 = tanpa toleransi, maks 120."
                                className="md:col-span-6"
                            >
                                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                    <input
                                        id="schedule-grace"
                                        type="number"
                                        min={0}
                                        max={120}
                                        value={
                                            scheduleForm.data
                                                .grace_period_minutes
                                        }
                                        style={{ boxShadow: 'none' }}
                                        className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none"
                                        onChange={(e) =>
                                            scheduleForm.setData(
                                                'grace_period_minutes',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <span className="chip chip-neutral shrink-0 text-[10px]">
                                        Menit
                                    </span>
                                </div>
                            </Field>
                            <Field
                                label="Batas telat tingkat 1"
                                htmlFor="schedule-late-tier1"
                                error={scheduleForm.errors.late_tier1_minutes}
                                required
                                hint="Menit maksimal untuk telat tingkat 1. Lewat dari ini dihitung telat tingkat 2 (1–240)."
                                className="md:col-span-6"
                            >
                                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                    <input
                                        id="schedule-late-tier1"
                                        type="number"
                                        min={1}
                                        max={240}
                                        value={
                                            scheduleForm.data.late_tier1_minutes
                                        }
                                        style={{ boxShadow: 'none' }}
                                        className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none"
                                        onChange={(e) =>
                                            scheduleForm.setData(
                                                'late_tier1_minutes',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <span className="chip chip-neutral shrink-0 text-[10px]">
                                        Menit
                                    </span>
                                </div>
                            </Field>
                        </div>
                    </FormSection>
                </div>
            </FormDialog>

            <FormDialog
                open={calendarOpen}
                title={
                    editingCalendar
                        ? `Form Ubah Kalender ${editingCalendar.name}`
                        : 'Form Tambah Kalender Libur'
                }
                description="Kalender menentukan hari yang tidak dihitung sebagai hari kerja pada periode payroll."
                submitLabel={
                    editingCalendar ? 'Simpan Kalender' : 'Tambah Kalender'
                }
                processing={calendarForm.processing}
                onClose={closeCalendarForm}
                onSubmit={submitCalendar}
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={calendarForm.errors}
                        title="Kalender belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <FormGuide
                        compact
                        title="Panduan singkat"
                        description="Tiga langkah. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Pilih tanggal',
                                description:
                                    'Satu kalender hanya mewakili satu tanggal; tanggal yang sama tidak boleh dobel.',
                            },
                            {
                                title: 'Tentukan jenis hari',
                                description:
                                    'Libur, cuti, cuti bersama, atau minggu lembur menentukan perhitungan poin.',
                            },
                            {
                                title: 'Beri nama & catatan',
                                description:
                                    'Nama yang jelas memudahkan audit payroll periode tersebut.',
                            },
                        ]}
                        note="Hari bertipe Libur/Cuti/Cuti Bersama tidak dihitung alpa; Minggu Lembur tetap dihitung kerja dengan perhitungan lembur."
                    />

                    <FormSection
                        step={1}
                        title="Tanggal & Jenis Hari"
                        description="Tentukan tanggal dan bagaimana hari itu dihitung pada presensi."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Tanggal kalender"
                                error={calendarForm.errors.calendar_date}
                                required
                                hint="Satu tanggal per baris kalender; tanggal yang sama tidak boleh dobel."
                                className="md:col-span-6"
                            >
                                <DatePicker
                                    label="Tanggal kalender"
                                    value={calendarForm.data.calendar_date}
                                    onChange={(value) =>
                                        calendarForm.setData(
                                            'calendar_date',
                                            value,
                                        )
                                    }
                                    fullWidth
                                    showLabel={false}
                                />
                            </Field>
                            <Field
                                label="Jenis hari"
                                htmlFor="calendar-type"
                                error={calendarForm.errors.day_type}
                                required
                                hint="Menentukan perlakuan poin presensi pada tanggal ini."
                                className="md:col-span-6"
                            >
                                <select
                                    id="calendar-type"
                                    className="select"
                                    value={calendarForm.data.day_type}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'day_type',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="LIBUR">Libur</option>
                                    <option value="CUTI">Cuti</option>
                                    <option value="CUTI_BERSAMA">
                                        Cuti Bersama
                                    </option>
                                    <option value="MINGGU_LEMBUR">
                                        Minggu Lembur
                                    </option>
                                </select>
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Nama & Catatan"
                        description="Beri nama hari libur agar mudah dicari saat audit."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Nama hari"
                                htmlFor="calendar-name"
                                error={calendarForm.errors.name}
                                required
                                hint="Contoh: Idul Fitri, Cuti Bersama Natal."
                                className="md:col-span-6"
                            >
                                <input
                                    id="calendar-name"
                                    className="input"
                                    placeholder="cth. Idul Fitri"
                                    value={calendarForm.data.name}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Catatan"
                                htmlFor="calendar-note"
                                error={calendarForm.errors.note}
                                optional
                                hint="Dasar penetapan, mis. surat keputusan bersama."
                                className="md:col-span-6"
                            >
                                <input
                                    id="calendar-note"
                                    className="input"
                                    placeholder="cth. SKB 3 menteri"
                                    value={calendarForm.data.note}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'note',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </FormSection>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={masterToDelete !== null}
                title={`Hapus ${
                    masterToDelete
                        ? masterDeleteLabels[masterToDelete.kind]
                        : 'data'
                }?`}
                description={
                    masterToDelete
                        ? `${masterDeleteLabels[masterToDelete.kind]} “${masterToDelete.name}” akan dihapus permanen. Data yang masih dipakai tidak dapat dihapus.`
                        : undefined
                }
                confirmLabel="Hapus Data"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeleteMaster}
                onClose={() => setMasterToDelete(null)}
            />

            <ConfirmDialog
                open={calendarToDelete !== null}
                title="Hapus kalender ini?"
                description={
                    calendarToDelete
                        ? `${calendarToDelete.calendar_date} · ${calendarToDelete.name}`
                        : undefined
                }
                confirmLabel="Hapus Kalender"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeleteCalendar}
                onClose={() => setCalendarToDelete(null)}
            />
        </AuthenticatedLayout>
    );
}
