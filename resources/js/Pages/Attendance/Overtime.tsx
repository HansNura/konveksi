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
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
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
import {
    Check,
    Clock,
    Lock,
    Plus,
    Timer,
    UserRound,
    Users,
    X,
} from 'lucide-react';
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
    const [formError, setFormError] = useState<string[]>([]);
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
        setFormError([]);
        form.reset();
    };

    const openOvertime = (log: Log) => {
        setSelected(log);
        setFormError([]);
        form.setData({
            overtime_hours: String(log.overtime_hours || 1),
            overtime_note: log.overtime_note ?? '',
        });
        setOvertimeOpen(true);
    };

    const summaryErrors = [...formError, ...Object.values(form.errors)];
    const currentStatus = selected
        ? (statusMap[selected.overtime_status]?.label ??
          selected.overtime_status)
        : '—';
    const hoursPreview =
        form.data.overtime_hours.trim() === ''
            ? '—'
            : `${form.data.overtime_hours} jam`;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!selected) return;

        const problems: string[] = [];
        const hours = Number(form.data.overtime_hours);

        if (form.data.overtime_hours.trim() === '' || Number.isNaN(hours)) {
            problems.push('Isi jam lembur, misalnya 1 atau 1.5.');
        } else if (hours < 0.25) {
            problems.push(
                'Jam lembur minimal 0.25 jam (15 menit). Naikkan durasi usulan.',
            );
        } else if (hours > 12) {
            problems.push(
                'Jam lembur maksimal 12 jam per baris. Bagi usulan menjadi beberapa hari bila perlu.',
            );
        }

        if (form.data.overtime_note.trim() === '') {
            problems.push(
                'Tuliskan alasan lembur, misalnya penyelesaian target kirim.',
            );
        }

        if (problems.length > 0) {
            setFormError(problems);

            return;
        }

        setFormError([]);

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
                                                                openOvertime(
                                                                    log,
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
                size="form"
                title="Form Usulan Lembur"
                description="Ajukan tambahan jam pada baris presensi yang sudah tercatat; Admin Absensi memverifikasi sebelum masuk payroll."
                submitLabel="Kirim Usulan"
                processing={form.processing}
                onClose={closeOvertime}
                onSubmit={submit}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <Timer className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Total jam diusulkan
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {hoursPreview}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    selected ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                            Status saat ini:{' '}
                            <strong className="t-strong">
                                {currentStatus}
                            </strong>
                            {selected.is_locked
                                ? ' · Periode terkunci payroll'
                                : ' · Menunggu verifikasi Admin Absensi'}
                        </span>
                    ) : undefined
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={summaryErrors}
                        title="Usulan lembur belum dapat dikirim"
                        description="Perbaiki isian yang ditandai, lalu kirim ulang."
                    />

                    <FormGuide
                        columns={3}
                        title="Panduan singkat"
                        description="Tiga langkah. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Periksa pegawai & tanggal',
                                description:
                                    'Usulan menempel pada baris presensi ini dan tidak bisa dipindah ke pegawai lain.',
                            },
                            {
                                title: 'Isi jam lembur',
                                description:
                                    'Minimal 0.25 jam (15 menit) dan maksimal 12 jam untuk satu baris presensi.',
                            },
                            {
                                title: 'Tulis alasan & kirim',
                                description:
                                    'Alasan dipakai Admin Absensi untuk menyetujui atau menolak usulan.',
                            },
                        ]}
                        note="Jam baru masuk perhitungan payroll setelah disetujui Admin Absensi. Usulan yang ditolak membuat jam lembur kembali 0."
                    />

                    <FormSection
                        step={1}
                        title="Pegawai & Tanggal"
                        description="Konteks baris presensi yang diusulkan. Bagian ini tidak dapat diubah dari form."
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                            <span className="flex min-w-0 items-center gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                    <UserRound className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <span className="t-strong truncate text-xs font-bold sm:text-sm">
                                            {selected?.employee ?? '-'}
                                        </span>
                                        <span className="chip chip-neutral text-[10px]">
                                            {selected?.nip ?? 'Tanpa NIP'}
                                        </span>
                                    </span>
                                    <span className="t-muted num mt-0.5 block text-[11px]">
                                        Tanggal presensi:{' '}
                                        {selected
                                            ? shortDate(selected.log_date)
                                            : '-'}
                                    </span>
                                </span>
                            </span>
                            <span className="chip chip-neutral inline-flex items-center gap-1 text-[10px]">
                                <Lock className="h-3 w-3" />
                                Dari baris presensi
                            </span>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Durasi Lembur"
                        description="Masukkan tambahan jam aktual. Angka ini menggantikan jam lembur pada baris tersebut."
                    >
                        <Field
                            label="Jam lembur"
                            htmlFor="overtime-hours"
                            error={form.errors.overtime_hours}
                            required
                            hint="Rentang 0.25–12 jam. Contoh: 0.25 = 15 menit, 1.5 = 1 jam 30 menit."
                        >
                            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                <Timer className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                                <input
                                    id="overtime-hours"
                                    type="number"
                                    step="0.25"
                                    min="0.25"
                                    max="12"
                                    placeholder="cth. 1.5"
                                    value={form.data.overtime_hours}
                                    aria-invalid={!!form.errors.overtime_hours}
                                    aria-describedby={
                                        form.errors.overtime_hours
                                            ? 'overtime-hours-error'
                                            : undefined
                                    }
                                    style={{ boxShadow: 'none' }}
                                    className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none placeholder:font-normal placeholder:text-[var(--text-3)]"
                                    onChange={(event) =>
                                        form.setData(
                                            'overtime_hours',
                                            event.target.value,
                                        )
                                    }
                                />
                                <span className="chip chip-neutral shrink-0 text-[10px]">
                                    Jam
                                </span>
                            </div>
                        </Field>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Alasan & Catatan"
                        description="Sertakan alasan agar usulan mudah diverifikasi dan diaudit."
                        accent
                    >
                        <Field
                            label="Catatan"
                            htmlFor="overtime-note"
                            error={form.errors.overtime_note}
                            required
                            hint="Contoh: penyelesaian target kirim, perbaikan mesin, atau lembur gudang."
                        >
                            <textarea
                                id="overtime-note"
                                rows={3}
                                className="input"
                                placeholder="Tuliskan alasan lembur…"
                                value={form.data.overtime_note}
                                aria-invalid={!!form.errors.overtime_note}
                                aria-describedby={
                                    form.errors.overtime_note
                                        ? 'overtime-note-error'
                                        : undefined
                                }
                                onChange={(event) =>
                                    form.setData(
                                        'overtime_note',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                    </FormSection>
                </div>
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
