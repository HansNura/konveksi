import ChartLine from '@/Components/ui/ChartLine';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { dateTime } from '@/lib/format';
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
    const activeFilters = [
        module,
        action,
        dateFrom,
        dateTo,
        userId,
        search.trim(),
    ].filter(Boolean).length;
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

    const resetFilters = () => {
        setModule('');
        setAction('');
        setDateFrom('');
        setDateTo('');
        setUserId('');
        setSearch('');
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

    const clearFilter = (key: FilterKey) => {
        if (key === 'module') setModule('');
        if (key === 'action') setAction('');
        if (key === 'date_from') setDateFrom('');
        if (key === 'date_to') setDateTo('');
        if (key === 'user_id') setUserId('');
        if (key === 'search') setSearch('');
        applyFilters({ ...filterParams, [key]: '' });
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        applyFilters(filterParams);
    };

    const selectedUser =
        users.find((user) => String(user.id) === userId)?.name ?? userId;
    const filterChips: FilterChip[] = [];

    if (module) {
        filterChips.push({
            key: 'module',
            label: `Modul: ${module}`,
            onClear: () => clearFilter('module'),
        });
    }
    if (action) {
        filterChips.push({
            key: 'action',
            label: `Aksi: ${action}`,
            onClear: () => clearFilter('action'),
        });
    }
    if (dateFrom) {
        filterChips.push({
            key: 'date-from',
            label: `Dari: ${dateFrom}`,
            onClear: () => clearFilter('date_from'),
        });
    }
    if (dateTo) {
        filterChips.push({
            key: 'date-to',
            label: `Sampai: ${dateTo}`,
            onClear: () => clearFilter('date_to'),
        });
    }
    if (userId) {
        filterChips.push({
            key: 'user',
            label: `User: ${selectedUser}`,
            onClear: () => clearFilter('user_id'),
        });
    }
    if (search.trim()) {
        filterChips.push({
            key: 'search',
            label: `Cari: “${search.trim()}”`,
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
                    <FilterCard
                        title="Filter Log"
                        description="Saring berdasarkan modul, aksi, rentang tanggal, atau pengguna."
                        summary={`${filteredLogs.length} dari ${total} baris`}
                        chips={filterChips}
                        emptyText="Menampilkan semua log audit tanpa filter."
                    >
                        <FilterBar
                            columns={5}
                            action={
                                <>
                                    <button
                                        type="submit"
                                        className="btn btn-soft btn-xs"
                                    >
                                        Terapkan Filter
                                    </button>
                                    <FilterReset
                                        onClick={resetFilters}
                                        activeCount={activeFilters}
                                    />
                                </>
                            }
                        >
                            <FilterSelect
                                label="Filter modul"
                                value={module}
                                onChange={setModule}
                                allLabel="Semua modul"
                                options={modules.map((value) => ({
                                    value,
                                    label: value,
                                }))}
                            />
                            <FilterSelect
                                label="Filter aksi"
                                value={action}
                                onChange={setAction}
                                allLabel="Semua aksi"
                                options={actions.map((value) => ({
                                    value,
                                    label: value,
                                }))}
                            />
                            <TableSearch
                                value={search}
                                onChange={setSearch}
                                placeholder="Cari record, IP, atau user…"
                                label="Cari record, IP, atau user"
                            />
                            <Field
                                label="Dari tanggal"
                                htmlFor="audit-date-from"
                            >
                                <input
                                    id="audit-date-from"
                                    className="input"
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) =>
                                        setDateFrom(e.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Sampai tanggal"
                                htmlFor="audit-date-to"
                            >
                                <input
                                    id="audit-date-to"
                                    className="input"
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                />
                            </Field>
                            <FilterSelect
                                label="Filter user"
                                value={userId}
                                onChange={setUserId}
                                allLabel="Semua user"
                                options={users.map((user) => ({
                                    value: String(user.id),
                                    label: user.name,
                                }))}
                            />
                        </FilterBar>
                    </FilterCard>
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
