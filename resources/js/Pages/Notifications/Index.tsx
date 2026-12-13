import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import FilterBar, { FilterReset } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { dateTime } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    Bell,
    BellRing,
    CheckCheck,
    ExternalLink,
    MailOpen,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type NotificationRow = {
    id: number;
    title: string;
    message: string;
    link_url?: string;
    is_read: boolean;
    created_at: string;
};

export default function NotificationsIndex({
    notifications,
}: {
    notifications: NotificationRow[];
}) {
    const [markingAll, setMarkingAll] = useState(false);
    const [markingId, setMarkingId] = useState<number | null>(null);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [query, setQuery] = useState('');
    const unread = notifications.filter(
        (notification) => !notification.is_read,
    ).length;
    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return notifications.filter((notification) => {
            if (filter === 'unread' && notification.is_read) return false;
            if (
                needle &&
                ![notification.title, notification.message].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }

            return true;
        });
    }, [notifications, filter, debouncedQuery]);
    const pagination = usePagination(filtered);
    const todayCount = notifications.filter(
        (notification) =>
            notification.created_at.slice(0, 10) ===
            new Date().toISOString().slice(0, 10),
    ).length;
    const activeFilters = [
        query.trim(),
        filter === 'unread' ? 'unread' : '',
    ].filter(Boolean).length;
    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (filter === 'unread') {
        filterChips.push({
            key: 'unread',
            label: 'Belum dibaca',
            onClear: () => setFilter('all'),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setFilter('all');
    };

    const markAll = () => {
        router.post(
            route('notifications.read-all'),
            {},
            {
                preserveScroll: true,
                onStart: () => setMarkingAll(true),
                onFinish: () => setMarkingAll(false),
            },
        );
    };

    const markOne = (notification: NotificationRow) => {
        router.post(
            route('notifications.read', notification.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setMarkingId(notification.id),
                onFinish: () => setMarkingId(null),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Notifikasi" />

            <PageHeader
                title="Notifikasi"
                subtitle="Pemberitahuan approval, void, dan operasional."
                breadcrumb={[{ label: 'Sistem' }, { label: 'Notifikasi' }]}
                actions={
                    <>
                        <span
                            className={
                                unread > 0
                                    ? 'chip chip-info'
                                    : 'chip chip-neutral'
                            }
                        >
                            {unread > 0
                                ? `${unread} belum dibaca`
                                : 'Semua terbaca'}
                        </span>
                        {markingAll && (
                            <span className="t-muted text-xs" role="status">
                                Memproses…
                            </span>
                        )}
                        <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            disabled={markingAll || unread === 0}
                            onClick={markAll}
                        >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Tandai semua dibaca
                        </button>
                    </>
                }
            />

            <KpiGrid>
                <StatCard
                    label="Total notifikasi"
                    value={<CountUp value={notifications.length} />}
                    icon={Bell}
                    tone="brand"
                />
                <StatCard
                    label="Belum dibaca"
                    value={<CountUp value={unread} />}
                    icon={BellRing}
                    tone="warn"
                />
                <StatCard
                    label="Sudah dibaca"
                    value={<CountUp value={notifications.length - unread} />}
                    icon={MailOpen}
                    tone="ok"
                />
                <StatCard
                    label="Hari ini"
                    value={<CountUp value={todayCount} />}
                    icon={Bell}
                    tone="info"
                />
            </KpiGrid>

            <FilterCard
                title="Filter Notifikasi"
                description="Cari notifikasi atau tampilkan hanya yang belum dibaca."
                summary={`${filtered.length} dari ${notifications.length} notifikasi`}
                chips={filterChips}
                emptyText="Menampilkan semua notifikasi."
            >
                <FilterBar
                    columns={2}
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
                        placeholder="Cari judul atau pesan…"
                    />
                    <div
                        className="pill inline-flex gap-1 p-1.5"
                        role="tablist"
                        aria-label="Filter notifikasi"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={filter === 'all'}
                            className={`tab ${filter === 'all' ? 'active' : ''}`}
                            onClick={() => setFilter('all')}
                        >
                            Semua
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={filter === 'unread'}
                            className={`tab ${filter === 'unread' ? 'active' : ''}`}
                            onClick={() => setFilter('unread')}
                        >
                            Belum dibaca
                            {unread > 0 && (
                                <span className="chip chip-info ms-1.5">
                                    {unread}
                                </span>
                            )}
                        </button>
                    </div>
                </FilterBar>
            </FilterCard>

            {filtered.length === 0 ? (
                <section className="card p-5 sm:p-6">
                    <EmptyState
                        icon={Bell}
                        title={
                            filter === 'unread'
                                ? 'Tidak ada notifikasi belum dibaca'
                                : 'Belum ada notifikasi'
                        }
                        description="Pemberitahuan approval, void, dan operasional akan muncul di sini."
                    />
                </section>
            ) : (
                <div className="flex flex-col gap-3">
                    {pagination.paged.map((notification) => (
                        <article
                            key={notification.id}
                            className={
                                notification.is_read
                                    ? 'card p-4'
                                    : 'subcard p-4'
                            }
                            style={
                                notification.is_read
                                    ? undefined
                                    : { borderColor: 'var(--brand)' }
                            }
                        >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={
                                                notification.is_read
                                                    ? 'status status-muted'
                                                    : 'status status-info'
                                            }
                                        >
                                            <span
                                                className={
                                                    notification.is_read
                                                        ? 'dot'
                                                        : 'dot dot-pulse'
                                                }
                                            />
                                            {notification.is_read
                                                ? 'Dibaca'
                                                : 'Baru'}
                                        </span>
                                        <span className="t-muted num text-[11px]">
                                            {dateTime(notification.created_at)}
                                        </span>
                                    </div>
                                    <p className="t-strong mt-1 text-sm font-semibold">
                                        {notification.title}
                                    </p>
                                    <p className="t-body text-sm">
                                        {notification.message}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    {notification.link_url && (
                                        <a
                                            href={notification.link_url}
                                            className="btn btn-ghost btn-xs"
                                            aria-label={`Buka ${notification.title}`}
                                        >
                                            <ExternalLink className="h-3 w-3" />
                                            Buka
                                        </a>
                                    )}
                                    {!notification.is_read && (
                                        <button
                                            type="button"
                                            className="btn btn-soft btn-xs"
                                            disabled={
                                                markingId === notification.id
                                            }
                                            aria-label={`Tandai ${notification.title} sudah dibaca`}
                                            onClick={() =>
                                                markOne(notification)
                                            }
                                        >
                                            Tandai
                                        </button>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                    <TablePagination
                        page={pagination.page}
                        pageCount={pagination.pageCount}
                        total={pagination.total}
                        perPage={pagination.perPage}
                        start={pagination.start}
                        onPageChange={pagination.setPage}
                        onPerPageChange={pagination.setPerPage}
                        label="notifikasi"
                    />
                </div>
            )}
        </AuthenticatedLayout>
    );
}
