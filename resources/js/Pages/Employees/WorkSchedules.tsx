import ActionMenu from '@/Components/ui/ActionMenu';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import TimeRangePicker from '@/Components/ui/TimeRangePicker';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    CalendarCheck,
    CalendarDays,
    CalendarOff,
    CheckCircle2,
    Clock,
    Eye,
    Pencil,
    Plus,
    Timer,
    Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { WorkScheduleDetailDrawer } from './Partials/MasterDetailDrawers';
import MasterPageTabs from './Partials/MasterPageTabs';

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

const dayLabels: Record<number, string> = {
    1: 'Sen',
    2: 'Sel',
    3: 'Rab',
    4: 'Kam',
    5: 'Jum',
    6: 'Sab',
    7: 'Min',
};

export default function WorkSchedules({
    workSchedules,
}: {
    workSchedules: Schedule[];
}) {
    const [detail, setDetail] = useState<Schedule | null>(null);
    const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(
        null,
    );
    const [scheduleToDelete, setScheduleToDelete] = useState<Schedule | null>(
        null,
    );
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeOnly, setActiveOnly] = useState(false);

    const scheduleForm = useForm({
        name: '',
        standard_in_time: '08:00',
        standard_out_time: '17:00',
        grace_period_minutes: '10',
        late_tier1_minutes: '30',
        active_days: '1,2,3,4,5,6',
        is_active: true,
    });

    const debouncedQuery = useDebouncedValue(query);
    const filteredSchedules = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return workSchedules.filter((schedule) => {
            if (
                needle &&
                !String(schedule.name).toLowerCase().includes(needle)
            ) {
                return false;
            }
            if (activeOnly && !schedule.is_active) return false;

            return true;
        });
    }, [workSchedules, debouncedQuery, activeOnly]);
    const schedulePagination = usePagination(filteredSchedules);
    const stats = useMemo(() => {
        const active = workSchedules.filter(
            (schedule) => schedule.is_active,
        ).length;
        const graceTotal = workSchedules.reduce(
            (total, schedule) =>
                total + Number(schedule.grace_period_minutes || 0),
            0,
        );

        return {
            total: workSchedules.length,
            active,
            inactive: workSchedules.length - active,
            averageGrace: workSchedules.length
                ? Math.round(graceTotal / workSchedules.length)
                : 0,
        };
    }, [workSchedules]);

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (activeOnly) {
        filterChips.push({
            key: 'status',
            label: 'Status: Hanya yang aktif',
            tone: 'ok',
            onClear: () => setActiveOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setActiveOnly(false);
    };

    const isRowSelected = (id: number) => detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) =>
            open ? id : current === id ? null : current,
        );

    const closeScheduleForm = () => {
        setScheduleOpen(false);
        setEditingSchedule(null);
        scheduleForm.reset();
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

    const confirmDeleteSchedule = () => {
        if (!scheduleToDelete) return;
        router.delete(
            route(
                'employees.master.work-schedules.destroy',
                scheduleToDelete.id,
            ),
            {
                preserveScroll: true,
                onStart: () => setDeleting(true),
                onFinish: () => {
                    setDeleting(false);
                    setScheduleToDelete(null);
                },
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Jadwal Kerja" />

            <PageHeader
                title="Jadwal Kerja"
                subtitle="Jam standar, toleransi keterlambatan, dan hari aktif yang menjadi acuan presensi pegawai."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Master HR' },
                    { label: 'Jadwal Kerja' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {workSchedules.length} jadwal
                        </span>
                        <span className="chip chip-neutral">
                            {stats.active} aktif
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

            <MasterPageTabs active="work-schedules" />

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total jadwal"
                        value={<CountUp value={stats.total} />}
                        icon={Clock}
                        tone="brand"
                        hint="jadwal terdaftar"
                    />
                    <StatCard
                        label="Jadwal aktif"
                        value={<CountUp value={stats.active} />}
                        icon={CalendarCheck}
                        tone="ok"
                        hint="dipakai acuan presensi"
                    />
                    <StatCard
                        label="Jadwal nonaktif"
                        value={<CountUp value={stats.inactive} />}
                        icon={CalendarOff}
                        tone="warn"
                        hint="tidak dipakai presensi"
                    />
                    <StatCard
                        label="Rata-rata toleransi"
                        value={<CountUp value={stats.averageGrace} />}
                        icon={Timer}
                        tone="info"
                        hint="menit toleransi"
                    />
                </KpiGrid>

                <FilterCard
                    title="Filter Jadwal Kerja"
                    description="Saring jadwal kerja berdasarkan nama dan status aktifnya."
                    summary={`${filteredSchedules.length} dari ${workSchedules.length} jadwal`}
                    chips={filterChips}
                    emptyText="Menampilkan semua jadwal kerja yang tercatat."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama jadwal…"
                            label="Cari jadwal kerja"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya yang aktif"
                            checked={activeOnly}
                            onChange={setActiveOnly}
                            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        />
                    }
                    onReset={resetFilters}
                />

                <TableCard
                    title="Daftar Jadwal Kerja"
                    description={`${filteredSchedules.length} dari ${workSchedules.length} jadwal`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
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
                    }
                >
                    {filteredSchedules.length === 0 ? (
                        <EmptyState
                            icon={CalendarDays}
                            title="Belum ada jadwal kerja"
                            description="Buat jadwal agar presensi punya acuan jam masuk, jam pulang, dan toleransi telat."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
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
                                        (schedule) => {
                                            const activeDays =
                                                schedule.active_days ?? [];

                                            return (
                                                <tr
                                                    key={schedule.id}
                                                    onClick={() =>
                                                        setDetail(schedule)
                                                    }
                                                    className={`cursor-pointer ${
                                                        isRowSelected(
                                                            schedule.id,
                                                        )
                                                            ? 'is-selected'
                                                            : ''
                                                    }`}
                                                >
                                                    <td className="whitespace-nowrap">
                                                        <div className="flex items-center gap-2.5">
                                                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                                <Clock className="h-3.5 w-3.5" />
                                                            </span>
                                                            <span>
                                                                <span className="t-strong block font-semibold">
                                                                    {
                                                                        schedule.name
                                                                    }
                                                                </span>
                                                                <span className="t-muted block text-[11px]">
                                                                    Toleransi{' '}
                                                                    {
                                                                        schedule.grace_period_minutes
                                                                    }{' '}
                                                                    mnt · batas
                                                                    telat 1{' '}
                                                                    {
                                                                        schedule.late_tier1_minutes
                                                                    }{' '}
                                                                    mnt
                                                                </span>
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="num whitespace-nowrap">
                                                        {
                                                            schedule.standard_in_time
                                                        }
                                                        –
                                                        {
                                                            schedule.standard_out_time
                                                        }
                                                    </td>
                                                    <td>
                                                        {activeDays.length ===
                                                        0 ? (
                                                            <span className="t-muted">
                                                                —
                                                            </span>
                                                        ) : (
                                                            <span className="flex flex-wrap gap-1">
                                                                {activeDays.map(
                                                                    (day) => (
                                                                        <span
                                                                            key={`${schedule.id}-${day}`}
                                                                            className="chip chip-neutral"
                                                                        >
                                                                            {dayLabels[
                                                                                day
                                                                            ] ??
                                                                                day}
                                                                        </span>
                                                                    ),
                                                                )}
                                                            </span>
                                                        )}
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
                                                    <td
                                                        className="text-right"
                                                        onClick={(event) =>
                                                            event.stopPropagation()
                                                        }
                                                    >
                                                        <ActionMenu
                                                            ariaLabel={`Aksi jadwal ${schedule.name}`}
                                                            headerMeta={`${schedule.standard_in_time}–${schedule.standard_out_time}`}
                                                            onOpenChange={menuOpenChange(
                                                                schedule.id,
                                                            )}
                                                            items={[
                                                                {
                                                                    key: 'detail',
                                                                    label: 'Detail',
                                                                    icon: (
                                                                        <Eye className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--info-bg)] text-[var(--info)]',
                                                                    onClick:
                                                                        () =>
                                                                            setDetail(
                                                                                schedule,
                                                                            ),
                                                                },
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
                                                                            startEditSchedule(
                                                                                schedule,
                                                                            ),
                                                                },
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
                                                                    onClick:
                                                                        () =>
                                                                            setScheduleToDelete(
                                                                                schedule,
                                                                            ),
                                                                },
                                                            ]}
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        },
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <WorkScheduleDetailDrawer
                    schedule={detail}
                    onClose={() => setDetail(null)}
                    onEdit={(schedule) => {
                        setDetail(null);
                        startEditSchedule(schedule);
                    }}
                />
            )}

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

            <ConfirmDialog
                open={scheduleToDelete !== null}
                title="Hapus jadwal kerja ini?"
                description={
                    scheduleToDelete
                        ? `Jadwal “${scheduleToDelete.name}” akan dihapus permanen. Jadwal yang masih dipakai pegawai tidak dapat dihapus.`
                        : undefined
                }
                confirmLabel="Hapus Jadwal"
                tone="danger"
                processing={deleting}
                onConfirm={confirmDeleteSchedule}
                onClose={() => setScheduleToDelete(null)}
            />
        </AuthenticatedLayout>
    );
}
