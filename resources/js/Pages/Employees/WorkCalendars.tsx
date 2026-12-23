import ActionMenu from '@/Components/ui/ActionMenu';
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
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { shortDate } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    CalendarDays,
    CalendarOff,
    Eye,
    Pencil,
    Plus,
    Timer,
    Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { WorkCalendarDetailDrawer } from './Partials/MasterDetailDrawers';
import MasterPageTabs from './Partials/MasterPageTabs';

type Calendar = {
    id: number;
    calendar_date: string;
    name: string;
    day_type: string;
    note?: string;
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

export default function WorkCalendars({
    workCalendars,
}: {
    workCalendars: Calendar[];
}) {
    const [detail, setDetail] = useState<Calendar | null>(null);
    const [editingCalendar, setEditingCalendar] = useState<Calendar | null>(
        null,
    );
    const [calendarToDelete, setCalendarToDelete] = useState<Calendar | null>(
        null,
    );
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [dayTypeFilter, setDayTypeFilter] = useState('');

    const calendarForm = useForm({
        calendar_date: today(),
        name: '',
        day_type: 'LIBUR',
        note: '',
    });

    const debouncedQuery = useDebouncedValue(query);
    const filteredCalendars = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return workCalendars.filter((calendar) => {
            if (
                needle &&
                ![calendar.name, calendar.calendar_date].some((value) =>
                    String(value).toLowerCase().includes(needle),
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
    const calendarPagination = usePagination(filteredCalendars);
    const stats = useMemo(
        () => ({
            libur: workCalendars.filter(
                (calendar) => calendar.day_type === 'LIBUR',
            ).length,
            cuti: workCalendars.filter(
                (calendar) =>
                    calendar.day_type === 'CUTI' ||
                    calendar.day_type === 'CUTI_BERSAMA',
            ).length,
            mingguLembur: workCalendars.filter(
                (calendar) => calendar.day_type === 'MINGGU_LEMBUR',
            ).length,
        }),
        [workCalendars],
    );

    const activeAdvancedCount = dayTypeFilter ? 1 : 0;
    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (dayTypeFilter) {
        filterChips.push({
            key: 'day-type',
            label: `Tipe: ${dayTypeLabel(dayTypeFilter)}`,
            tone: 'info',
            onClear: () => setDayTypeFilter(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setDayTypeFilter('');
    };

    const resetAdvancedFilters = () => {
        setDayTypeFilter('');
    };

    const isRowSelected = (id: number) => detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) =>
            open ? id : current === id ? null : current,
        );

    const closeCalendarForm = () => {
        setCalendarOpen(false);
        setEditingCalendar(null);
        calendarForm.reset();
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
            <Head title="Kalender Libur" />

            <PageHeader
                title="Kalender Libur"
                subtitle="Hari libur, cuti, cuti bersama, dan minggu lembur yang dipakai saat menghitung presensi serta payroll."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Master HR' },
                    { label: 'Kalender Libur' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {workCalendars.length} kalender
                        </span>
                        <span className="chip chip-neutral">
                            {stats.libur} libur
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

            <MasterPageTabs active="work-calendars" />

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total kalender"
                        value={<CountUp value={workCalendars.length} />}
                        icon={CalendarDays}
                        tone="brand"
                        hint="tanggal tercatat"
                    />
                    <StatCard
                        label="Libur"
                        value={<CountUp value={stats.libur} />}
                        icon={CalendarOff}
                        tone="info"
                        hint="hari libur nasional & mingguan"
                    />
                    <StatCard
                        label="Cuti & cuti bersama"
                        value={<CountUp value={stats.cuti} />}
                        icon={CalendarClock}
                        tone="violet"
                        hint="cuti dan cuti bersama"
                    />
                    <StatCard
                        label="Minggu lembur"
                        value={<CountUp value={stats.mingguLembur} />}
                        icon={Timer}
                        tone="warn"
                        hint="tetap dihitung kerja"
                    />
                </KpiGrid>

                <FilterCard
                    title="Filter Kalender Libur"
                    description="Saring kalender berdasarkan nama, tanggal, dan tipe harinya."
                    summary={`${filteredCalendars.length} dari ${workCalendars.length} kalender`}
                    chips={filterChips}
                    emptyText="Menampilkan semua kalender libur yang tercatat."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama atau tanggal kalender…"
                            label="Cari kalender"
                        />
                    }
                    advancedActiveCount={activeAdvancedCount}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <FilterSelect
                            label="Tipe kalender"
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
                    }
                />

                <TableCard
                    title="Daftar Kalender Libur"
                    description={`${filteredCalendars.length} dari ${workCalendars.length} kalender`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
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
                    }
                >
                    {filteredCalendars.length === 0 ? (
                        <EmptyState
                            icon={CalendarOff}
                            title="Belum ada kalender libur"
                            description="Tambahkan hari libur agar presensi dan payroll menghitung hari kerja dengan tepat."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Kalender</th>
                                        <th scope="col">Jenis</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {calendarPagination.paged.map(
                                        (calendar) => (
                                            <tr
                                                key={calendar.id}
                                                onClick={() =>
                                                    setDetail(calendar)
                                                }
                                                className={`cursor-pointer ${
                                                    isRowSelected(calendar.id)
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td className="whitespace-nowrap">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                            <CalendarDays className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span>
                                                            <span className="t-strong block font-semibold">
                                                                {calendar.name}
                                                            </span>
                                                            <span className="t-muted num block text-[11px]">
                                                                {shortDate(
                                                                    calendar.calendar_date,
                                                                )}
                                                            </span>
                                                        </span>
                                                    </div>
                                                </td>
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
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi kalender ${calendar.name}`}
                                                        headerMeta={
                                                            calendar.calendar_date
                                                        }
                                                        onOpenChange={menuOpenChange(
                                                            calendar.id,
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
                                                                onClick: () =>
                                                                    setDetail(
                                                                        calendar,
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
                                                                onClick: () =>
                                                                    startEditCalendar(
                                                                        calendar,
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
                                                                onClick: () =>
                                                                    setCalendarToDelete(
                                                                        calendar,
                                                                    ),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <WorkCalendarDetailDrawer
                    calendar={detail}
                    onClose={() => setDetail(null)}
                    onEdit={(calendar) => {
                        setDetail(null);
                        startEditCalendar(calendar);
                    }}
                />
            )}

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
