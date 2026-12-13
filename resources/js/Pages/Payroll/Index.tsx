import ChartLine from '@/Components/ui/ChartLine';
import CountUp from '@/Components/ui/CountUp';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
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
    AlertTriangle,
    Calculator,
    CalendarDays,
    FileText,
    Settings,
    ShieldCheck,
    Users,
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

const BLOCKING_STATUSES = ['SUBMITTED_FOR_APPROVAL', 'APPROVED', 'PAID'];

/**
 * Jumlah hari kalender pada rentang periode, termasuk Sabtu dan Minggu.
 * `null` berarti rentang belum lengkap atau terbalik.
 */
function dayCount(start: string, end: string): number | null {
    if (!start || !end) return null;

    const from = new Date(`${start}T00:00:00`).getTime();
    const to = new Date(`${end}T00:00:00`).getTime();

    if (Number.isNaN(from) || Number.isNaN(to)) return null;

    const diff = Math.round((to - from) / 86400000);

    return diff < 0 ? null : diff + 1;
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
    const [formError, setFormError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const form = useForm({
        period_start: firstOfMonth(),
        period_end: today(),
    });

    const latest = payrolls[0];
    const submitted = payrolls.filter(
        (payroll) => payroll.status === 'SUBMITTED_FOR_APPROVAL',
    );
    const drafts = payrolls.filter(
        (payroll) => payroll.status === 'DRAFT',
    ).length;

    const periodDays = dayCount(form.data.period_start, form.data.period_end);
    const overlapping = payrolls.filter(
        (payroll) =>
            periodDays !== null &&
            payroll.period_start <= form.data.period_end &&
            payroll.period_end >= form.data.period_start,
    );
    const blockingOverlaps = overlapping.filter((payroll) =>
        BLOCKING_STATUSES.includes(payroll.status),
    );
    const draftOverlap = overlapping.find(
        (payroll) => payroll.status === 'DRAFT',
    );
    const employeeEstimate = draftOverlap
        ? {
              count: draftOverlap.employees,
              source: `draf ${draftOverlap.number} yang akan dihitung ulang`,
          }
        : latest
          ? {
                count: latest.employees,
                source: `payroll terakhir ${latest.number}`,
            }
          : null;

    const openGenerate = () => {
        setFormError(null);
        setGenerateOpen(true);
    };

    const closeGenerate = () => {
        setGenerateOpen(false);
        setFormError(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.period_start || !form.data.period_end) {
            setFormError(
                'Lengkapi tanggal periode mulai dan periode selesai terlebih dahulu.',
            );
            return;
        }

        if (form.data.period_end < form.data.period_start) {
            setFormError(
                'Periode selesai tidak boleh lebih awal dari periode mulai. Pilih tanggal setelah atau sama dengan periode mulai.',
            );
            return;
        }

        if (blockingOverlaps.length > 0) {
            setFormError(
                `Rentang ini bertabrakan dengan ${blockingOverlaps
                    .map((payroll) => payroll.number)
                    .join(
                        ', ',
                    )} yang sudah diajukan atau disetujui. Pilih rentang tanggal lain.`,
            );
            return;
        }

        setFormError(null);
        form.post(route('payroll.generate'), {
            onSuccess: () => {
                setGenerateOpen(false);
                setFormError(null);
                form.reset();
            },
        });
    };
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
                                onClick={openGenerate}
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
                    columns={3}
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
                    <DateRangePicker
                        label="Rentang periode payroll"
                        value={{ start: dateFrom, end: dateTo }}
                        onChange={({ start, end }) => {
                            setDateFrom(start);
                            setDateTo(end);
                        }}
                        fullWidth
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
                    size="form"
                    title="Hitung Draf Payroll"
                    description="Tetapkan rentang periode; draf dihitung dari presensi, SPK borongan, dan kasbon."
                    submitLabel="Hitung Draf"
                    processing={form.processing}
                    onClose={closeGenerate}
                    onSubmit={submit}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <CalendarDays className="h-4 w-4" />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Panjang Periode
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {periodDays === null
                                        ? '—'
                                        : `${periodDays} hari`}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-start gap-1.5">
                            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            Anti-duplikat: rentang yang sudah punya draf akan
                            dihitung ulang (item lama diganti), bukan ditambah
                            menjadi draf baru.
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={[
                                ...Object.values(form.errors),
                                ...(formError ? [formError] : []),
                            ]}
                            title="Draf payroll belum dapat dihitung"
                            description="Perbaiki isian bertanda di bawah, lalu tekan Hitung Draf lagi."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah, selesai. Bagian bertanda * wajib diisi."
                            steps={[
                                {
                                    title: 'Tentukan rentang periode',
                                    description:
                                        'Satu rentang menetapkan tanggal mulai dan tanggal selesai yang dihitung ke gaji pegawai.',
                                },
                                {
                                    title: 'Periksa urutan tanggal',
                                    description:
                                        'Tanggal selesai harus sama atau setelah tanggal mulai. Satu periode umumnya satu bulan.',
                                },
                                {
                                    title: 'Periksa ringkasan & hitung',
                                    description:
                                        'Pastikan jumlah hari dan perkiraan pegawai terdampak sudah benar.',
                                },
                            ]}
                            note="Hari kerja tanpa catatan presensi dihitung Alpa dan menambah potongan. Periode yang sudah diajukan, disetujui, atau dibayar tidak dapat dihitung ulang; pilih rentang lain."
                        />

                        <FormSection
                            step={1}
                            title="Periode Penggajian"
                            description="Pilih rentang tanggal yang dihitung ke gaji. Tanggal mulai dan tanggal selesai wajib diisi."
                        >
                            <DateRangePicker
                                label="Rentang periode penggajian"
                                value={{
                                    start: form.data.period_start,
                                    end: form.data.period_end,
                                }}
                                onChange={({ start, end }) => {
                                    form.setData('period_start', start);
                                    form.setData('period_end', end);
                                    setFormError(null);
                                }}
                                fullWidth
                                required
                                error={Boolean(
                                    form.errors.period_start ??
                                    form.errors.period_end,
                                )}
                            />

                            <div className="t-muted mt-3 flex items-start gap-2 text-[11px]">
                                <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>
                                    {periodDays === null
                                        ? 'Periode belum valid — periksa urutan tanggal.'
                                        : `Rentang terpilih ${shortDate(form.data.period_start)} – ${shortDate(form.data.period_end)} (${periodDays} hari kalender).`}
                                </span>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Ringkasan Perhitungan"
                            description="Periksa dampak rentang ini sebelum draf dihitung."
                        >
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Hari dalam periode
                                    </p>
                                    <p className="display num t-strong mt-1 text-xl font-bold">
                                        {periodDays === null
                                            ? '—'
                                            : `${periodDays} hari`}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        Termasuk Sabtu dan Minggu.
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Estimasi pegawai terdampak
                                    </p>
                                    <p className="display num t-strong mt-1 text-xl font-bold">
                                        {employeeEstimate
                                            ? `${employeeEstimate.count} pegawai`
                                            : 'Belum ada data'}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        {employeeEstimate
                                            ? `Perkiraan dari ${employeeEstimate.source}.`
                                            : 'Belum ada payroll sebelumnya. Hitung draf pertama akan memakai seluruh pegawai aktif.'}
                                    </p>
                                </div>
                            </div>

                            {blockingOverlaps.length > 0 ? (
                                <div
                                    className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-3.5 py-3 text-[11px] text-[var(--bad)]"
                                    role="alert"
                                >
                                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span>
                                        Rentang ini bertabrakan dengan{' '}
                                        <strong>
                                            {blockingOverlaps
                                                .map(
                                                    (payroll) => payroll.number,
                                                )
                                                .join(', ')}
                                        </strong>{' '}
                                        yang sudah diajukan atau disetujui.
                                        Pilih rentang tanggal lain.
                                    </span>
                                </div>
                            ) : draftOverlap ? (
                                <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-3 text-[11px]">
                                    <Users className="t-muted mt-0.5 h-4 w-4 shrink-0" />
                                    <span className="t-muted">
                                        Draf{' '}
                                        <strong className="t-strong">
                                            {draftOverlap.number}
                                        </strong>{' '}
                                        pada rentang ini akan dihitung ulang —
                                        rincian gaji lamanya diganti, bukan
                                        ditambah.
                                    </span>
                                </div>
                            ) : null}

                            <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                <p className="t-strong flex items-center gap-1.5 text-[11px] font-semibold">
                                    <FileText className="h-3.5 w-3.5" />
                                    Hasil: draf berstatus DRAF
                                </p>
                                <p className="t-muted mt-1 text-[11px] leading-relaxed">
                                    Gaji tiap pegawai masih bisa disesuaikan per
                                    baris dan belum masuk slip. Slip baru
                                    tersedia setelah draf diajukan ke Direksi
                                    dan disetujui, dan pada tahap itu periode
                                    terkunci.
                                </p>
                            </div>
                        </FormSection>

                        <div className="t-muted flex items-start gap-2 text-[11px]">
                            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            Perhitungan akhir dilakukan server setelah tombol
                            Hitung Draf ditekan.
                        </div>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
