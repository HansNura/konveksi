import ChartLine from '@/Components/ui/ChartLine';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterDate,
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { firstOfMonth, today } from '@/lib/date';
import { compactRupiah, rupiah, shortDate } from '@/lib/format';
import { payrollStatus } from '@/lib/payrollStatus';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    Calculator,
    FileText,
    Settings,
    ShieldCheck,
    Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Row = {
    id: number;
    number: string;
    period_start: string;
    period_end: string;
    employees: number;
    gross: number;
    deduction: number;
    net: number;
    status: string;
};

type FormErrors = Record<string, string | undefined>;

const GENERATE_FIELDS = ['period_start', 'period_end'];

/**
 * Menampilkan error server yang belum dirender oleh Field, mis. key
 * `idempotency` atau pesan global lain.
 */
function UnseenErrors({
    errors,
    seen,
}: {
    errors: FormErrors;
    seen: string[];
}) {
    const rest = Object.entries(errors).filter(([key]) => !seen.includes(key));

    if (rest.length === 0) return null;

    return (
        <div
            className="mt-3 space-y-1 rounded-2xl border px-4 py-3 text-xs"
            style={{
                borderColor: 'color-mix(in srgb, var(--bad) 35%, transparent)',
                background: 'var(--bad-bg)',
                color: 'var(--bad)',
            }}
            role="alert"
        >
            {rest.map(([key, error]) => (
                <p key={key}>{error}</p>
            ))}
        </div>
    );
}

export default function PayrollIndex({
    payrolls,
    canApprove,
    canGenerate,
}: {
    payrolls: Row[];
    canApprove: boolean;
    canGenerate: boolean;
}) {
    const [generateOpen, setGenerateOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const form = useForm({
        period_start: firstOfMonth(),
        period_end: today(),
    });

    const closeGenerate = () => {
        setGenerateOpen(false);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('payroll.generate'), {
            onSuccess: () => {
                setGenerateOpen(false);
                form.reset();
            },
        });
    };

    const latest = payrolls[0];
    const submitted = payrolls.filter(
        (payroll) => payroll.status === 'SUBMITTED_FOR_APPROVAL',
    );
    const drafts = payrolls.filter(
        (payroll) => payroll.status === 'DRAFT',
    ).length;
    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return payrolls.filter((payroll) => {
            if (
                needle &&
                ![
                    payroll.number,
                    payroll.period_start,
                    payroll.period_end,
                ].some((value) => value.toLowerCase().includes(needle))
            ) {
                return false;
            }
            if (statusFilter && payroll.status !== statusFilter) return false;
            if (dateFrom && payroll.period_end < dateFrom) return false;
            if (dateTo && payroll.period_start > dateTo) return false;

            return true;
        });
    }, [payrolls, debouncedQuery, statusFilter, dateFrom, dateTo]);
    const pagination = usePagination(filtered);
    const totalDeduction = payrolls.reduce(
        (total, payroll) => total + payroll.deduction,
        0,
    );
    const averageNet = payrolls.length
        ? payrolls.reduce((total, payroll) => total + payroll.net, 0) /
          payrolls.length
        : 0;
    const chartData = [...payrolls]
        .slice(0, 6)
        .reverse()
        .map((payroll) => ({
            label: shortDate(payroll.period_end),
            values: [{ value: payroll.net, kind: 'brand' as const }],
        }));
    const activeFilters = [query.trim(), statusFilter, dateFrom, dateTo].filter(
        Boolean,
    ).length;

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
            label: `Status: ${
                payrollStatus[statusFilter]?.label ?? statusFilter
            }`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (dateFrom) {
        filterChips.push({
            key: 'date-from',
            label: `Mulai: ${shortDate(dateFrom)}`,
            onClear: () => setDateFrom(''),
        });
    }
    if (dateTo) {
        filterChips.push({
            key: 'date-to',
            label: `Sampai: ${shortDate(dateTo)}`,
            onClear: () => setDateTo(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setDateFrom('');
        setDateTo('');
    };

    return (
        <AuthenticatedLayout>
            <Head title="Payroll" />

            <PageHeader
                title="Payroll"
                subtitle="Draf gaji, approval Direksi, dan slip karyawan."
                breadcrumb={[{ label: 'SDM' }, { label: 'Payroll' }]}
                actions={
                    canGenerate ? (
                        <>
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={() => setGenerateOpen(true)}
                            >
                                <Calculator className="h-3.5 w-3.5" />
                                Hitung Draf
                            </button>
                            <Link
                                href={route('payroll.config')}
                                className="btn btn-soft btn-sm"
                            >
                                <Settings className="h-3.5 w-3.5" />
                                Konfigurasi
                            </Link>
                        </>
                    ) : undefined
                }
            />

            <PageTabs
                ariaLabel="Tampilan payroll"
                tabs={[
                    {
                        label: 'Daftar Payroll',
                        shortLabel: 'Daftar',
                        href: route('payroll.index'),
                        active: !!route().current('payroll.index'),
                    },
                    ...(canGenerate
                        ? [
                              {
                                  label: 'Konfigurasi',
                                  href: route('payroll.config'),
                                  active: !!route().current('payroll.config*'),
                              },
                          ]
                        : []),
                ]}
            />

            {submitted.length > 0 && (
                <div className="subcard flex flex-col justify-between gap-2 p-3.5 text-xs sm:flex-row sm:items-center">
                    <span className="t-body flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                            <span className="t-strong font-semibold">
                                {submitted.length} payroll
                            </span>{' '}
                            menunggu persetujuan Direksi.
                        </span>
                    </span>
                    <Link
                        href={route('payroll.show', submitted[0].id)}
                        className="btn btn-soft btn-sm self-start sm:self-auto"
                    >
                        Tinjau
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                    brand
                    label="Net Terbaru"
                    value={
                        <CountUp
                            value={latest?.net ?? 0}
                            format={compactRupiah}
                        />
                    }
                    icon={Wallet}
                    footer={
                        <span className="text-[11px] text-white/80">
                            {latest
                                ? `${latest.number} · ${shortDate(latest.period_end)}`
                                : 'Belum ada payroll'}
                        </span>
                    }
                />
                <StatCard
                    label="Menunggu Approval"
                    value={<CountUp value={submitted.length} />}
                    icon={ShieldCheck}
                    tone="warn"
                    footer={<span className="chip chip-warn">Direksi</span>}
                />
                <StatCard
                    label="Draf Aktif"
                    value={<CountUp value={drafts} />}
                    icon={FileText}
                    tone="info"
                    footer={
                        <span className="chip chip-info">Belum diajukan</span>
                    }
                />
                <StatCard
                    label="Total Payroll"
                    value={<CountUp value={payrolls.length} />}
                    icon={Wallet}
                    tone="default"
                    footer={
                        <span className="chip chip-neutral">
                            {canApprove
                                ? 'Termasuk approval'
                                : 'Periode tercatat'}
                        </span>
                    }
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <StatCard
                    label="Total potongan"
                    value={
                        <CountUp
                            value={totalDeduction}
                            format={compactRupiah}
                        />
                    }
                    icon={FileText}
                    tone="bad"
                    compact
                />
                <StatCard
                    label="Rata-rata net per periode"
                    value={
                        <CountUp value={averageNet} format={compactRupiah} />
                    }
                    icon={Wallet}
                    tone="ok"
                    compact
                />
            </div>

            {chartData.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <div className="mb-3">
                        <h2 className="display t-strong text-base font-bold">
                            Net per Periode
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Enam periode terakhir.
                        </p>
                    </div>
                    <ChartLine
                        data={chartData}
                        height={180}
                        format={compactRupiah}
                    />
                </section>
            )}

            <FilterCard
                title="Filter Payroll"
                description="Saring riwayat payroll berdasarkan status dan rentang periode."
                summary={`${filtered.length} dari ${payrolls.length} periode`}
                chips={filterChips}
                emptyText="Menampilkan seluruh periode payroll."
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
                        placeholder="Cari nomor atau periode…"
                    />
                    <FilterSelect
                        label="Filter status payroll"
                        value={statusFilter}
                        onChange={setStatusFilter}
                        allLabel="Semua status"
                        options={[
                            { value: 'DRAFT', label: 'Draf' },
                            {
                                value: 'SUBMITTED_FOR_APPROVAL',
                                label: 'Menunggu approval',
                            },
                            { value: 'APPROVED', label: 'Disetujui' },
                            { value: 'REJECTED', label: 'Ditolak' },
                            { value: 'PAID', label: 'Dibayar' },
                        ]}
                    />
                    <FilterDate
                        label="Periode mulai"
                        value={dateFrom}
                        onChange={setDateFrom}
                    />
                    <FilterDate
                        label="Periode sampai"
                        value={dateTo}
                        onChange={setDateTo}
                    />
                </FilterBar>
            </FilterCard>

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Riwayat Payroll
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            {filtered.length} dari {payrolls.length} periode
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
                                <th scope="col">Nomor</th>
                                <th scope="col">Periode</th>
                                <th scope="col">Pegawai</th>
                                <th scope="col" className="text-right">
                                    Bruto
                                </th>
                                <th scope="col" className="text-right">
                                    Potongan
                                </th>
                                <th scope="col" className="text-right">
                                    Net
                                </th>
                                <th scope="col">Status</th>
                                <th scope="col" className="text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.paged.map((payroll) => {
                                const status = payrollStatus[
                                    payroll.status
                                ] ?? {
                                    label: payroll.status,
                                    className: 'chip chip-neutral',
                                };
                                return (
                                    <tr key={payroll.id}>
                                        <td className="num t-strong whitespace-nowrap font-semibold">
                                            {payroll.number}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {shortDate(payroll.period_start)} –{' '}
                                            {shortDate(payroll.period_end)}
                                        </td>
                                        <td className="num">
                                            {payroll.employees}
                                        </td>
                                        <td className="num whitespace-nowrap text-right">
                                            {rupiah(payroll.gross)}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            {rupiah(payroll.deduction)}
                                        </td>
                                        <td className="num t-strong whitespace-nowrap text-right font-bold">
                                            {rupiah(payroll.net)}
                                        </td>
                                        <td>
                                            <span className={status.className}>
                                                {status.label}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            <Link
                                                href={route(
                                                    'payroll.show',
                                                    payroll.id,
                                                )}
                                                className="btn btn-soft btn-xs"
                                            >
                                                Detail
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={8}>
                                        <EmptyState
                                            icon={FileText}
                                            title="Belum ada payroll"
                                            description="Hitung draf pertama melalui tombol Hitung Draf."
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
                    label="periode"
                />
            </section>

            {canGenerate && (
                <FormDialog
                    open={generateOpen}
                    title="Hitung Draf Payroll"
                    description="Pilih rentang periode, draf dihitung dari presensi, SPK, dan kasbon."
                    submitLabel="Hitung Draf"
                    processing={form.processing}
                    onClose={closeGenerate}
                    onSubmit={submit}
                >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field
                            label="Periode mulai"
                            error={form.errors.period_start}
                        >
                            <DatePicker
                                label="Periode mulai"
                                value={form.data.period_start}
                                onChange={(value) =>
                                    form.setData('period_start', value)
                                }
                                fullWidth
                                showLabel={false}
                            />
                        </Field>
                        <Field
                            label="Periode selesai"
                            error={form.errors.period_end}
                        >
                            <DatePicker
                                label="Periode selesai"
                                value={form.data.period_end}
                                onChange={(value) =>
                                    form.setData('period_end', value)
                                }
                                fullWidth
                                showLabel={false}
                            />
                        </Field>
                    </div>
                    <UnseenErrors errors={form.errors} seen={GENERATE_FIELDS} />
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
