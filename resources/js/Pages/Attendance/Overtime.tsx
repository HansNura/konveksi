import ChartBars from '@/Components/ui/ChartBars';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import MonthPicker from '@/Components/ui/MonthPicker';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { shortDate } from '@/lib/format';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Clock, Plus, Users, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Log = {
    id: number;
    employee?: string;
    nip?: string;
    log_date: string;
    overtime_hours: number;
    overtime_status: string;
    overtime_note?: string;
    is_locked: boolean;
};

const statusMap: Record<string, { label: string; className: string }> = {
    PROPOSED: { label: 'Menunggu', className: 'chip chip-warn' },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
};

const presensiTabs = (activeTab: 'import' | 'mapping') => [
    {
        label: 'Harian',
        href: route('attendance.index'),
        active: !!route().current('attendance.index'),
    },
    {
        label: 'Impor',
        href: route('attendance.import', { tab: 'import' }),
        active:
            !!route().current('attendance.import') && activeTab === 'import',
    },
    {
        label: 'Pemetaan PIN',
        href: route('attendance.import', { tab: 'mapping' }),
        active:
            !!route().current('attendance.import') && activeTab === 'mapping',
    },
    {
        label: 'Lembur',
        href: route('attendance.overtime.index'),
        active: !!route().current('attendance.overtime.*'),
    },
];

export default function AttendanceOvertime({
    logs,
    month,
    canPropose,
    canApprove,
}: {
    logs: Log[];
    month: string;
    canPropose: boolean;
    canApprove: boolean;
}) {
    const activeTab = usePageTab(['import', 'mapping'] as const, 'import');
    const [selected, setSelected] = useState<Log | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [overtimeOnly, setOvertimeOnly] = useState(false);
    const [confirm, setConfirm] = useState<{
        log: Log;
        decision: 'APPROVED' | 'REJECTED';
    } | null>(null);
    const [deciding, setDeciding] = useState(false);
    const [overtimeOpen, setOvertimeOpen] = useState(false);
    const form = useForm({ overtime_hours: '', overtime_note: '' });
    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return logs.filter((log) => {
            if (
                needle &&
                ![log.employee, log.nip]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter && log.overtime_status !== statusFilter) {
                return false;
            }
            if (overtimeOnly && log.overtime_hours <= 0) return false;

            return true;
        });
    }, [logs, debouncedQuery, statusFilter, overtimeOnly]);
    const pagination = usePagination(filtered);
    const totalProposed = logs
        .filter((log) => log.overtime_status === 'PROPOSED')
        .reduce((total, log) => total + log.overtime_hours, 0);
    const totalApproved = logs
        .filter((log) => log.overtime_status === 'APPROVED')
        .reduce((total, log) => total + log.overtime_hours, 0);
    const totalRejected = logs
        .filter((log) => log.overtime_status === 'REJECTED')
        .reduce((total, log) => total + log.overtime_hours, 0);
    const uniqueEmployees = new Set(
        logs
            .filter((log) => log.overtime_hours > 0)
            .map((log) => log.nip ?? log.employee),
    ).size;
    const chartData = [
        ['PROPOSED', 'Menunggu', totalProposed],
        ['APPROVED', 'Disetujui', totalApproved],
        ['REJECTED', 'Ditolak', totalRejected],
    ].map(([status, label, value]) => ({
        label: String(label),
        values: [
            {
                value: Number(value),
                kind:
                    status === 'APPROVED'
                        ? ('ink' as const)
                        : ('brand' as const),
            },
        ],
    }));
    const activeFilters = [
        query.trim(),
        statusFilter,
        overtimeOnly ? 'overtime' : '',
    ].filter(Boolean).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusMap[statusFilter]?.label ?? statusFilter}`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (overtimeOnly) {
        filterChips.push({
            key: 'overtime-only',
            label: 'Hanya yang ada jam lembur',
            onClear: () => setOvertimeOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setOvertimeOnly(false);
    };

    const closeOvertime = () => {
        setOvertimeOpen(false);
        setSelected(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!selected) return;

        form.post(route('attendance.overtime.propose', selected.id), {
            preserveScroll: true,
            onSuccess: () => {
                setOvertimeOpen(false);
                setSelected(null);
                form.reset();
            },
        });
    };

    const decide = () => {
        if (!confirm) return;

        setDeciding(true);
        router.post(
            route('attendance.overtime.approve', confirm.log.id),
            { decision: confirm.decision },
            {
                preserveScroll: true,
                onSuccess: () => setConfirm(null),
                onFinish: () => setDeciding(false),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Lembur" />

            <PageHeader
                title="Lembur"
                subtitle="Usulan Mandor dan verifikasi Admin Absensi."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Presensi' },
                    { label: 'Lembur' },
                ]}
            />

            <PageTabs
                ariaLabel="Tampilan presensi"
                tabs={presensiTabs(activeTab)}
            />

            <KpiGrid>
                <StatCard
                    label="Jam menunggu"
                    value={<CountUp value={totalProposed} />}
                    icon={Clock}
                    tone="warn"
                />
                <StatCard
                    label="Jam disetujui"
                    value={<CountUp value={totalApproved} />}
                    icon={Check}
                    tone="ok"
                />
                <StatCard
                    label="Jam ditolak"
                    value={<CountUp value={totalRejected} />}
                    icon={X}
                    tone="bad"
                />
                <StatCard
                    label="Pegawai lembur"
                    value={<CountUp value={uniqueEmployees} />}
                    icon={Users}
                    tone="info"
                />
            </KpiGrid>

            <section className="card p-5 sm:p-6">
                <div className="mb-3">
                    <h2 className="display t-strong text-base font-bold">
                        Jam Lembur per Status
                    </h2>
                    <p className="t-muted mt-0.5 text-xs">
                        Akumulasi jam pada periode terpilih.
                    </p>
                </div>
                <ChartBars data={chartData} height={170} />
            </section>

            <FilterCard
                title="Filter Lembur"
                description="Saring usulan lembur pada tab Lembur."
                summary={`${filtered.length} dari ${logs.length} baris`}
                chips={filterChips}
                emptyText="Menampilkan semua usulan lembur pada periode ini."
            >
                <FilterBar
                    columns={4}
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
                        placeholder="Cari nama atau NIP…"
                    />
                    <FilterSelect
                        label="Filter status lembur"
                        value={statusFilter}
                        onChange={setStatusFilter}
                        allLabel="Semua status"
                        options={[
                            { value: 'PROPOSED', label: 'Menunggu' },
                            { value: 'APPROVED', label: 'Disetujui' },
                            { value: 'REJECTED', label: 'Ditolak' },
                        ]}
                    />
                    <label className="flex items-center gap-2 px-2 text-xs">
                        <input
                            type="checkbox"
                            checked={overtimeOnly}
                            onChange={(event) =>
                                setOvertimeOnly(event.target.checked)
                            }
                        />
                        Hanya yang ada jam lembur
                    </label>
                </FilterBar>
            </FilterCard>

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Usulan Lembur
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            {filtered.length} dari {logs.length} baris
                        </p>
                    </div>
                    <MonthPicker
                        label="Periode Lembur"
                        value={month}
                        onChange={(value) =>
                            router.get(
                                route('attendance.overtime.index'),
                                { month: value },
                                { preserveState: true, preserveScroll: true },
                            )
                        }
                    />
                </div>

                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th scope="col">Tanggal</th>
                                <th scope="col">Pegawai</th>
                                <th scope="col">Jam</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.paged.map((log) => {
                                const status = statusMap[
                                    log.overtime_status
                                ] ?? {
                                    label: log.overtime_status,
                                    className: 'chip chip-neutral',
                                };
                                return (
                                    <tr key={log.id}>
                                        <td className="num t-muted whitespace-nowrap">
                                            {shortDate(log.log_date)}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            <span className="t-strong block font-semibold">
                                                {log.employee}
                                            </span>
                                            <span className="t-muted num block text-[11px]">
                                                {log.nip}
                                            </span>
                                        </td>
                                        <td className="num t-strong whitespace-nowrap font-semibold">
                                            {log.overtime_hours} j
                                        </td>
                                        <td>
                                            <span className={status.className}>
                                                {status.label}
                                            </span>
                                            {log.overtime_note && (
                                                <p className="t-muted mt-1 text-[11px]">
                                                    {log.overtime_note}
                                                </p>
                                            )}
                                        </td>
                                        <td className="text-right">
                                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                                                {canPropose &&
                                                    !log.is_locked && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-soft btn-xs"
                                                            onClick={() => {
                                                                setSelected(
                                                                    log,
                                                                );
                                                                form.setData(
                                                                    'overtime_hours',
                                                                    String(
                                                                        log.overtime_hours ||
                                                                            1,
                                                                    ),
                                                                );
                                                                setOvertimeOpen(
                                                                    true,
                                                                );
                                                            }}
                                                        >
                                                            <Plus className="h-3 w-3" />
                                                            Usul
                                                        </button>
                                                    )}
                                                {canApprove &&
                                                    log.overtime_status ===
                                                        'PROPOSED' && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="btn btn-ink btn-xs"
                                                                onClick={() =>
                                                                    setConfirm({
                                                                        log,
                                                                        decision:
                                                                            'APPROVED',
                                                                    })
                                                                }
                                                            >
                                                                Setujui
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn btn-danger btn-xs"
                                                                onClick={() =>
                                                                    setConfirm({
                                                                        log,
                                                                        decision:
                                                                            'REJECTED',
                                                                    })
                                                                }
                                                            >
                                                                Tolak
                                                            </button>
                                                        </>
                                                    )}
                                                {Boolean(log.is_locked) && (
                                                    <span className="chip chip-neutral">
                                                        Terkunci
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={5}>
                                        <EmptyState
                                            icon={Clock}
                                            title="Belum ada data lembur"
                                            description="Usulan lembur bulan ini belum tercatat."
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
                open={overtimeOpen}
                title="Usul Lembur"
                description={
                    selected
                        ? `${selected.employee ?? 'Pegawai'} · ${shortDate(selected.log_date)}`
                        : undefined
                }
                submitLabel="Kirim Usulan"
                processing={form.processing}
                size="sm"
                onClose={closeOvertime}
                onSubmit={submit}
            >
                <div className="space-y-3">
                    <Field
                        label="Jam lembur"
                        htmlFor="overtime-hours"
                        error={form.errors.overtime_hours}
                    >
                        <input
                            id="overtime-hours"
                            className="input"
                            type="number"
                            step="0.25"
                            min="0.25"
                            max="12"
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
                        label="Catatan"
                        htmlFor="overtime-note"
                        error={form.errors.overtime_note}
                    >
                        <input
                            id="overtime-note"
                            className="input"
                            placeholder="Contoh: penyelesaian target"
                            value={form.data.overtime_note}
                            onChange={(event) =>
                                form.setData(
                                    'overtime_note',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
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

            <ConfirmDialog
                open={confirm !== null}
                title={
                    confirm?.decision === 'APPROVED'
                        ? 'Setujui usulan lembur?'
                        : 'Tolak usulan lembur?'
                }
                description={
                    confirm
                        ? `${confirm.log.employee ?? 'Pegawai'} · ${shortDate(confirm.log.log_date)} · ${confirm.log.overtime_hours} jam`
                        : undefined
                }
                confirmLabel={
                    confirm?.decision === 'APPROVED'
                        ? 'Setujui Lembur'
                        : 'Tolak Lembur'
                }
                tone="danger"
                processing={deciding}
                onConfirm={decide}
                onClose={() => {
                    if (!deciding) setConfirm(null);
                }}
            />
        </AuthenticatedLayout>
    );
}
