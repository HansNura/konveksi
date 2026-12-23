import ChartLine from '@/Components/ui/ChartLine';
import CountUp from '@/Components/ui/CountUp';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { dateTime, shortDate } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    Activity,
    History,
    ShieldCheck,
    SlidersHorizontal,
    Users,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Log = {
    id: number;
    created_at: string;
    user?: string;
    action: string;
    module: string;
    record_id?: string;
    ip_address?: string;
    old_values?: Record<string, unknown>;
    new_values?: Record<string, unknown>;
};

type FilterKey =
    'module' | 'action' | 'date_from' | 'date_to' | 'user_id' | 'search';

/** Ambang daftar panjang: di atas ini filter memakai SearchableSelect. */
const SEARCHABLE_THRESHOLD = 8;

/**
 * Filter modul/aksi/user memakai SearchableSelect langsung (tanpa menunggu
 * ambang internal FilterSelect) begitu jumlah opsi lebih dari 8; daftar pendek
 * tetap memakai select native agar ringkas dan familiar.
 */
function AuditFilterSelect({
    label,
    value,
    onChange,
    options,
    allLabel,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: SearchableSelectOption[];
    allLabel: string;
}) {
    if (options.length > SEARCHABLE_THRESHOLD) {
        return (
            <SearchableSelect
                value={value}
                onChange={onChange}
                options={[
                    {
                        value: '',
                        label: allLabel,
                        description: 'Tanpa penyaringan',
                    },
                    ...options,
                ]}
                placeholder={allLabel}
                searchPlaceholder={`Cari ${label.toLowerCase()}…`}
                emptyMessage={`${label} tidak ditemukan`}
            />
        );
    }

    return (
        <select
            className="select"
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
        >
            <option value="">{allLabel}</option>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}

export default function AuditIndex({
    logs,
    filters,
    users,
    total,
    modules,
    actions,
}: {
    logs: Log[];
    filters: {
        module?: string;
        action?: string;
        date_from?: string;
        date_to?: string;
        user_id?: string;
        search?: string;
    };
    users: { id: number; name: string }[];
    total: number;
    modules: string[];
    actions: string[];
}) {
    const [module, setModule] = useState(filters.module ?? '');
    const [action, setAction] = useState(filters.action ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
    const [dateTo, setDateTo] = useState(filters.date_to ?? '');
    const [userId, setUserId] = useState(filters.user_id ?? '');
    const [search, setSearch] = useState(filters.search ?? '');
    const [filtersOpen, setFiltersOpen] = useState<boolean>(() =>
        typeof window === 'undefined' ? true : window.innerWidth >= 768,
    );
    const [dateError, setDateError] = useState<string | null>(null);
    const debouncedSearch = useDebouncedValue(search);
    const filteredLogs = useMemo(() => {
        const needle = debouncedSearch.trim().toLowerCase();
        if (!needle) return logs;

        return logs.filter((log) =>
            [log.record_id, log.ip_address, log.user]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(needle)),
        );
    }, [logs, debouncedSearch]);
    const pagination = usePagination(filteredLogs);
    /**
     * Filter yang benar-benar sudah dikirim ke server. Chip, badge jumlah
     * filter, dan tombol reset memakai nilai ini agar tidak ada chip yang
     * mengklaim filter padahal tabel belum disaring.
     */
    const applied = {
        module: filters.module ?? '',
        action: filters.action ?? '',
        date_from: filters.date_from ?? '',
        date_to: filters.date_to ?? '',
        user_id: filters.user_id ?? '',
        search: filters.search ?? '',
    };
    const activeFilters = Object.values(applied).filter(Boolean).length;
    const activeAdvancedFilters = [
        applied.module,
        applied.action,
        applied.date_from,
        applied.date_to,
        applied.user_id,
    ].filter(Boolean).length;
    const pendingChanges =
        module !== applied.module ||
        action !== applied.action ||
        dateFrom !== applied.date_from ||
        dateTo !== applied.date_to ||
        userId !== applied.user_id ||
        search !== applied.search;
    const uniqueUsers = new Set(logs.map((log) => log.user ?? 'system')).size;
    const todayCount = logs.filter(
        (log) =>
            log.created_at.slice(0, 10) ===
            new Date().toISOString().slice(0, 10),
    ).length;
    const dateChart = Object.entries(
        logs.reduce<Record<string, number>>((groups, log) => {
            const day = log.created_at.slice(0, 10);
            groups[day] = (groups[day] ?? 0) + 1;
            return groups;
        }, {}),
    )
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-7)
        .map(([day, count]) => ({
            label: day.slice(5),
            values: [{ value: count, kind: 'brand' as const }],
        }));

    /** Jumlah baris termuat per modul/aksi/user, dipakai sebagai meta opsi. */
    const loadedCounts = useMemo(() => {
        const counts = new Map<string, number>();

        logs.forEach((log) => {
            [log.module, log.action, log.user ?? 'system'].forEach((key) => {
                counts.set(key, (counts.get(key) ?? 0) + 1);
            });
        });

        return counts;
    }, [logs]);
    const moduleOptions: SearchableSelectOption[] = useMemo(
        () =>
            modules.map((name) => ({
                value: name,
                label: name,
                meta: `${loadedCounts.get(name) ?? 0} log`,
            })),
        [modules, loadedCounts],
    );
    const actionOptions: SearchableSelectOption[] = useMemo(
        () =>
            actions.map((name) => ({
                value: name,
                label: name,
                meta: `${loadedCounts.get(name) ?? 0} log`,
            })),
        [actions, loadedCounts],
    );
    const userOptions: SearchableSelectOption[] = useMemo(
        () =>
            users.map((user) => ({
                value: String(user.id),
                label: user.name,
                meta: `${loadedCounts.get(user.name) ?? 0} log`,
            })),
        [users, loadedCounts],
    );

    const resetFilters = () => {
        setModule('');
        setAction('');
        setDateFrom('');
        setDateTo('');
        setUserId('');
        setSearch('');
        setDateError(null);
        // Filter audit diproses di server, jadi reset juga harus mengirim
        // ulang permintaan tanpa parameter filter.
        router.get(route('audit.index'), {}, { preserveState: true });
    };

    const filterParams = {
        module,
        action,
        date_from: dateFrom,
        date_to: dateTo,
        user_id: userId,
        search,
    };

    const applyFilters = (params: Record<string, string>) => {
        router.get(route('audit.index'), params, { preserveState: true });
    };

    const resetAdvancedFilters = () => {
        setModule('');
        setAction('');
        setDateFrom('');
        setDateTo('');
        setUserId('');
        setDateError(null);
        applyFilters({
            ...applied,
            module: '',
            action: '',
            date_from: '',
            date_to: '',
            user_id: '',
        });
    };

    /**
     * Chip mewakili filter yang sudah terpasang di server, jadi menghapus chip
     * juga mengirim ulang permintaan tanpa filter tersebut — bukan hanya
     * membersihkan isian di form.
     */
    const clearFilter = (key: FilterKey) => {
        if (key === 'module') setModule('');
        if (key === 'action') setAction('');
        if (key === 'date_from') setDateFrom('');
        if (key === 'date_to') setDateTo('');
        if (key === 'user_id') setUserId('');
        if (key === 'search') setSearch('');
        if (key === 'date_from' || key === 'date_to') setDateError(null);
        applyFilters({ ...applied, [key]: '' });
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (dateFrom && dateTo && dateFrom > dateTo) {
            setDateError(
                'Tanggal mulai tidak boleh melewati tanggal akhir. Tukar rentangnya agar hasil filter masuk akal.',
            );
            document.getElementById('audit-date-range')?.focus();

            return;
        }

        setDateError(null);
        applyFilters(filterParams);
    };

    const selectedUser =
        users.find((user) => String(user.id) === applied.user_id)?.name ??
        applied.user_id;
    const filterChips: FilterChip[] = [];

    if (applied.module) {
        filterChips.push({
            key: 'module',
            label: `Modul: ${applied.module}`,
            tone: 'violet',
            onClear: () => clearFilter('module'),
        });
    }
    if (applied.action) {
        filterChips.push({
            key: 'action',
            label: `Aksi: ${applied.action}`,
            tone: 'info',
            onClear: () => clearFilter('action'),
        });
    }
    if (applied.date_from) {
        filterChips.push({
            key: 'date-from',
            label: `Dari: ${shortDate(`${applied.date_from}T00:00:00`)}`,
            tone: 'neutral',
            onClear: () => clearFilter('date_from'),
        });
    }
    if (applied.date_to) {
        filterChips.push({
            key: 'date-to',
            label: `Sampai: ${shortDate(`${applied.date_to}T00:00:00`)}`,
            tone: 'neutral',
            onClear: () => clearFilter('date_to'),
        });
    }
    if (applied.user_id) {
        filterChips.push({
            key: 'user',
            label: `User: ${selectedUser}`,
            tone: 'brand',
            onClear: () => clearFilter('user_id'),
        });
    }
    if (applied.search.trim()) {
        filterChips.push({
            key: 'search',
            label: `Cari: “${applied.search.trim()}”`,
            tone: 'neutral',
            onClear: () => clearFilter('search'),
        });
    }

    const exportParams = {
        module,
        action,
        date_from: dateFrom,
        date_to: dateTo,
        user_id: userId,
        search,
    };

    return (
        <AuthenticatedLayout>
            <Head title="Jejak Audit" />

            <PageHeader
                title="Jejak Audit"
                subtitle="Log append-only aktivitas pengguna."
                breadcrumb={[{ label: 'Audit' }, { label: 'Jejak Audit' }]}
                actions={
                    <>
                        <button
                            type="button"
                            className="btn btn-soft btn-sm md:hidden"
                            onClick={() => setFiltersOpen((open) => !open)}
                            aria-expanded={filtersOpen}
                            aria-controls="audit-filters"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Filter
                            {activeFilters > 0 && (
                                <span className="chip chip-brand">
                                    {activeFilters}
                                </span>
                            )}
                        </button>
                        <a
                            href={route('audit.export', exportParams)}
                            className="btn btn-soft btn-sm"
                            aria-label="Ekspor jejak audit ke CSV"
                        >
                            Ekspor CSV
                        </a>
                        <a
                            href={route('audit.export', {
                                ...exportParams,
                                format: 'xlsx',
                            })}
                            className="btn btn-soft btn-sm"
                            aria-label="Ekspor jejak audit ke XLSX"
                        >
                            Ekspor XLSX
                        </a>
                    </>
                }
            />

            <KpiGrid>
                <StatCard
                    label="Baris sesuai filter"
                    value={<CountUp value={total} />}
                    icon={Activity}
                    tone="brand"
                />
                <StatCard
                    label="Ditampilkan"
                    value={<CountUp value={logs.length} />}
                    icon={History}
                    tone="info"
                    hint="Maksimal 200 baris terbaru"
                />
                <StatCard
                    label="User unik"
                    value={<CountUp value={uniqueUsers} />}
                    icon={Users}
                    tone="ok"
                />
                <StatCard
                    label="Log hari ini"
                    value={<CountUp value={todayCount} />}
                    icon={ShieldCheck}
                    tone="warn"
                />
            </KpiGrid>

            {dateChart.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Log per Hari"
                        description="Tujuh tanggal terakhir pada filter aktif."
                    />
                    <ChartLine data={dateChart} height={160} />
                </section>
            )}

            <form id="audit-filters" onSubmit={submit}>
                <div className={filtersOpen ? '' : 'hidden md:block'}>
                    <FormErrorSummary
                        errors={dateError ? [dateError] : []}
                        title="Rentang tanggal belum benar"
                        className="mb-3"
                    />
                    <FilterCard
                        title="Filter Log"
                        description="Saring berdasarkan modul, aksi, rentang tanggal, atau pengguna."
                        summary={`${filteredLogs.length} dari ${total} baris`}
                        chips={filterChips}
                        emptyText="Menampilkan semua log audit tanpa filter."
                        search={
                            <TableSearch
                                value={search}
                                onChange={setSearch}
                                placeholder="Cari record, IP, atau user…"
                                label="Cari record, IP, atau user"
                            />
                        }
                        advanced={
                            <>
                                <AuditFilterSelect
                                    label="Filter modul"
                                    value={module}
                                    onChange={setModule}
                                    allLabel="Semua modul"
                                    options={moduleOptions}
                                />
                                <AuditFilterSelect
                                    label="Filter aksi"
                                    value={action}
                                    onChange={setAction}
                                    allLabel="Semua aksi"
                                    options={actionOptions}
                                />
                                <div
                                    id="audit-date-range"
                                    className="sm:col-span-2"
                                    role="group"
                                    tabIndex={-1}
                                    aria-label="Rentang tanggal log audit"
                                >
                                    <DateRangePicker
                                        label="Rentang tanggal log"
                                        value={{
                                            start: dateFrom,
                                            end: dateTo,
                                        }}
                                        onChange={({ start, end }) => {
                                            setDateFrom(start);
                                            setDateTo(end);
                                            setDateError(null);
                                        }}
                                        error={Boolean(dateError)}
                                        fullWidth
                                    />
                                </div>
                                <AuditFilterSelect
                                    label="Filter user"
                                    value={userId}
                                    onChange={setUserId}
                                    allLabel="Semua user"
                                    options={userOptions}
                                />
                                <p
                                    className="t-muted text-[11px] sm:col-span-2 lg:col-span-3"
                                    aria-live="polite"
                                >
                                    Kosongkan rentang tanggal untuk semua
                                    periode. Tanggal mulai tidak boleh melewati
                                    tanggal akhir — pilihan tanggal sudah
                                    dibatasi agar tidak keliru.
                                </p>
                            </>
                        }
                        advancedActiveCount={activeAdvancedFilters}
                        onClearAdvanced={resetAdvancedFilters}
                        onReset={resetFilters}
                        footerActions={
                            <>
                                <button
                                    type="submit"
                                    className="btn btn-ink btn-sm"
                                >
                                    Terapkan
                                </button>
                                {pendingChanges && (
                                    <span className="chip chip-warn">
                                        Perubahan belum diterapkan
                                    </span>
                                )}
                            </>
                        }
                    />
                </div>
            </form>

            <section className="card p-5 sm:p-6">
                <SectionHeader
                    title="Log Aktivitas"
                    description={`${filteredLogs.length} dari ${total} baris sesuai filter`}
                />

                {filteredLogs.length === 0 ? (
                    <EmptyState
                        icon={History}
                        title="Belum ada log audit"
                        description="Ubah filter atau lakukan aktivitas yang tercatat untuk menghasilkan log."
                    />
                ) : (
                    <>
                        <p className="table-hint">
                            Geser ke samping untuk kolom lain →
                        </p>
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu</th>
                                        <th scope="col">User</th>
                                        <th scope="col">Aksi</th>
                                        <th scope="col">Modul</th>
                                        <th scope="col">Record</th>
                                        <th scope="col">IP</th>
                                        <th scope="col">Perubahan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((log) => (
                                        <tr key={log.id}>
                                            <td
                                                className="num t-muted whitespace-nowrap"
                                                title={log.created_at}
                                            >
                                                {dateTime(log.created_at)}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {log.user ?? 'system'}
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {log.module}
                                            </td>
                                            <td className="num t-muted whitespace-nowrap">
                                                {log.record_id ?? '—'}
                                            </td>
                                            <td className="num t-muted whitespace-nowrap text-xs">
                                                {log.ip_address ?? '—'}
                                            </td>
                                            <td className="max-w-[260px]">
                                                {log.old_values ||
                                                log.new_values ? (
                                                    <details>
                                                        <summary className="t-brand cursor-pointer">
                                                            Lihat
                                                        </summary>
                                                        <pre className="t-muted mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[10px]">
                                                            {JSON.stringify(
                                                                {
                                                                    old: log.old_values,
                                                                    new: log.new_values,
                                                                },
                                                                null,
                                                                2,
                                                            )}
                                                        </pre>
                                                    </details>
                                                ) : (
                                                    <span className="t-muted">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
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
                            label="log"
                        />
                    </>
                )}
            </section>
        </AuthenticatedLayout>
    );
}
