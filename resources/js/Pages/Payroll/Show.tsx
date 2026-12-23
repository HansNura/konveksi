import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PdfPreviewDialog from '@/Components/ui/PdfPreviewDialog';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { compactRupiah, percent, rupiah, shortDate } from '@/lib/format';
import { payrollStatus } from '@/lib/payrollStatus';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Clock,
    Coins,
    Download,
    Eye,
    FileText,
    Pencil,
    Send,
    TrendingDown,
    TrendingUp,
    Upload,
    Wallet,
    X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import PayrollItemDetailDrawer, {
    type PayrollItemDetail,
    type PayrollRates,
} from './Partials/PayrollItemDetailDrawer';

type Item = PayrollItemDetail;

type Payroll = {
    id: number;
    public_token: string;
    number: string;
    period_start: string;
    period_end: string;
    status: string;
    gross: number;
    deduction: number;
    net: number;
    rejection_notes?: string | null;
    rates: PayrollRates;
    items: Item[];
};

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export default function PayrollShow({
    payroll,
    canApprove,
    canMarkPaid,
    variance,
}: {
    payroll: Payroll;
    canApprove: boolean;
    canMarkPaid: boolean;
    variance: {
        previous_number?: string | null;
        previous_period?: string | null;
        new_employees: number;
        left_employees: number;
        grade_changes: number;
        position_allowance_delta: number;
        absence_deduction_delta: number;
        net_delta: number;
        net_delta_percent: number;
    };
}) {
    const [rejecting, setRejecting] = useState(false);
    const [rejectError, setRejectError] = useState<string | null>(null);
    const [adjustingItem, setAdjustingItem] = useState<Item | null>(null);
    const [adjustError, setAdjustError] = useState<string | null>(null);
    const adjustForm = useForm({
        adjustment_amount: '',
        adjustment_note: '',
    });
    const [proof, setProof] = useState<File | null>(null);
    const [confirmAction, setConfirmAction] = useState<
        'submit' | 'approve' | 'paid' | null
    >(null);
    const [processing, setProcessing] = useState<
        'submit' | 'approve' | 'paid' | null
    >(null);
    const rejectForm = useForm({ rejection_notes: '' });
    const [query, setQuery] = useState('');
    const [divisionFilter, setDivisionFilter] = useState('');
    const [levelFilter, setLevelFilter] = useState('');
    const [negativeOnly, setNegativeOnly] = useState(false);
    const [carryOnly, setCarryOnly] = useState(false);
    const [detailItem, setDetailItem] = useState<Item | null>(null);
    const [slipPreview, setSlipPreview] = useState<{
        previewUrl: string;
        downloadUrl: string;
        title: string;
        subtitle: string;
        downloadLabel: string;
        loadingMessage: string;
        downloadingMessage: string;
    } | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);

    const divisions = useMemo(
        () =>
            [...new Set(payroll.items.map((item) => item.division))]
                .filter((value): value is string => Boolean(value))
                .sort(),
        [payroll.items],
    );
    const levels = useMemo(
        () =>
            [...new Set(payroll.items.map((item) => item.salary_level))]
                .filter((value): value is string => Boolean(value))
                .sort(),
        [payroll.items],
    );
    const debouncedQuery = useDebouncedValue(query);
    const filteredItems = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return payroll.items.filter((item) => {
            if (
                needle &&
                ![item.employee, item.nip].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (divisionFilter && item.division !== divisionFilter) {
                return false;
            }
            if (levelFilter && item.salary_level !== levelFilter) return false;
            if (negativeOnly && item.net_salary >= 0) return false;
            if (carryOnly && item.carry_forward_debt <= 0) return false;

            return true;
        });
    }, [
        payroll.items,
        debouncedQuery,
        divisionFilter,
        levelFilter,
        negativeOnly,
        carryOnly,
    ]);
    const pagination = usePagination(filteredItems);
    const totalOvertime = payroll.items.reduce(
        (total, item) => total + item.overtime_amount,
        0,
    );
    const totalPieceRate = payroll.items.reduce(
        (total, item) => total + item.piece_rate_amount,
        0,
    );
    const totalCashAdvance = payroll.items.reduce(
        (total, item) => total + item.cash_advance_deduction,
        0,
    );
    const totalCarryForward = payroll.items.reduce(
        (total, item) => total + item.carry_forward_debt,
        0,
    );
    const negativeCount = payroll.items.filter(
        (item) => item.net_salary < 0,
    ).length;
    const divisionChart = divisions.map((division) => ({
        label: division,
        values: [
            {
                value: payroll.items
                    .filter((item) => item.division === division)
                    .reduce((total, item) => total + item.net_salary, 0),
                kind: 'brand' as const,
            },
        ],
    }));
    const activeAdvancedFilters = [
        divisionFilter,
        levelFilter,
        negativeOnly ? 'negative' : '',
        carryOnly ? 'carry' : '',
    ].filter(Boolean).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (divisionFilter) {
        filterChips.push({
            key: 'division',
            label: `Divisi: ${divisionFilter}`,
            tone: 'violet',
            onClear: () => setDivisionFilter(''),
        });
    }
    if (levelFilter) {
        filterChips.push({
            key: 'level',
            label: `Grade: ${levelFilter}`,
            tone: 'info',
            onClear: () => setLevelFilter(''),
        });
    }
    if (negativeOnly) {
        filterChips.push({
            key: 'negative-only',
            label: 'Gaji minus',
            tone: 'brand',
            onClear: () => setNegativeOnly(false),
        });
    }
    if (carryOnly) {
        filterChips.push({
            key: 'carry-only',
            label: 'Hutang bawa',
            tone: 'info',
            onClear: () => setCarryOnly(false),
        });
    }

    const resetAdvancedFilters = () => {
        setDivisionFilter('');
        setLevelFilter('');
        setNegativeOnly(false);
        setCarryOnly(false);
    };

    const resetFilters = () => {
        setQuery('');
        setDivisionFilter('');
        setLevelFilter('');
        setNegativeOnly(false);
        setCarryOnly(false);
    };

    const status = payrollStatus[payroll.status] ?? {
        label: payroll.status,
        className: 'chip chip-neutral',
    };
    const canSeeSlips = ['APPROVED', 'PAID'].includes(payroll.status);

    const submit = () => {
        setProcessing('submit');
        router.post(
            route('payroll.submit', payroll.public_token),
            {},
            {
                onSuccess: () => setConfirmAction(null),
                onFinish: () => setProcessing(null),
            },
        );
    };

    const approve = () => {
        setProcessing('approve');
        router.post(
            route('payroll.approve', payroll.public_token),
            {},
            {
                onSuccess: () => setConfirmAction(null),
                onFinish: () => setProcessing(null),
            },
        );
    };

    const markPaid = () => {
        setProcessing('paid');
        router.post(
            route('payroll.paid', payroll.public_token),
            { payment_proof: proof },
            {
                forceFormData: true,
                onSuccess: () => setConfirmAction(null),
                onFinish: () => setProcessing(null),
            },
        );
    };

    const closeReject = () => {
        if (rejectForm.processing) return;

        setRejecting(false);
        setRejectError(null);
        rejectForm.reset();
    };

    const openReject = () => {
        setRejectError(null);
        setRejecting(true);
    };

    const reject = (event: FormEvent) => {
        event.preventDefault();

        if (!rejectForm.data.rejection_notes.trim()) {
            setRejectError(
                'Alasan penolakan wajib diisi agar Admin tahu bagian yang harus diperbaiki.',
            );
            return;
        }

        setRejectError(null);
        rejectForm.post(route('payroll.reject', payroll.public_token), {
            preserveScroll: true,
            onSuccess: () => {
                setRejecting(false);
                rejectForm.reset();
            },
        });
    };

    const openAdjust = (item: Item) => {
        setDetailItem(null);
        setAdjustError(null);
        setAdjustingItem(item);
        adjustForm.setData({
            adjustment_amount: String(item.adjustment_amount ?? 0),
            adjustment_note: item.adjustment_note ?? '',
        });
    };

    const openSlipPreview = (item: Item) => {
        setSlipPreview({
            previewUrl: item.slip_preview_url || item.slip_url,
            downloadUrl: item.slip_url,
            title: 'Preview Slip Gaji',
            subtitle: `${item.employee} · ${item.nip} · ${payroll.number}`,
            downloadLabel: 'Download Slip PDF',
            loadingMessage: 'Menyiapkan slip gaji pegawai…',
            downloadingMessage: `Sedang mengunduh slip gaji ${item.employee}…`,
        });
    };

    const openAllSlipsPreview = () => {
        setSlipPreview({
            previewUrl: route('payroll.slips.all', {
                payroll: payroll.public_token,
                preview: 1,
            }),
            downloadUrl: route('payroll.slips.all', payroll.public_token),
            title: 'Preview Semua Slip Gaji',
            subtitle: `${payroll.number} · ${payroll.items.length} pegawai`,
            downloadLabel: 'Download Semua Slip',
            loadingMessage: `Menyusun ${payroll.items.length} slip pegawai…`,
            downloadingMessage: `Sedang menyusun & mengunduh ${payroll.items.length} slip pegawai…`,
        });
    };

    const isRowSelected = (id: number) =>
        detailItem?.id === id || openRowId === id;
    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) => {
            if (open) return id;

            return current === id ? null : current;
        });

    const closeAdjust = () => {
        if (adjustForm.processing) return;

        setAdjustingItem(null);
        setAdjustError(null);
        adjustForm.reset();
    };

    const submitAdjust = (event: FormEvent) => {
        event.preventDefault();
        if (!adjustingItem) return;

        if (adjustForm.data.adjustment_amount.trim() === '') {
            setAdjustError(
                'Nominal penyesuaian wajib diisi. Gunakan nilai negatif untuk potongan, mis. -150000.',
            );
            return;
        }

        if (!Number.isFinite(Number(adjustForm.data.adjustment_amount))) {
            setAdjustError(
                'Nominal penyesuaian harus berupa angka, tanpa titik atau koma.',
            );
            return;
        }

        if (adjustForm.data.adjustment_note.trim() === '') {
            setAdjustError(
                'Alasan penyesuaian wajib diisi agar perubahan mudah diaudit.',
            );
            return;
        }

        setAdjustError(null);
        adjustForm.post(
            route('payroll.items.adjust', [payroll.public_token, adjustingItem.id]),
            {
                preserveScroll: true,
                onSuccess: () => {
                    setAdjustingItem(null);
                    setAdjustError(null);
                    adjustForm.reset();
                },
            },
        );
    };

    const adjustPreview = adjustingItem
        ? (() => {
              const savedAdjustment = Number(
                  adjustingItem.adjustment_amount ?? 0,
              );
              const baseNet = adjustingItem.net_salary - savedAdjustment;
              const draftAmount = Number(adjustForm.data.adjustment_amount);
              const nextNet = Number.isFinite(draftAmount)
                  ? Math.round((baseNet + draftAmount) * 100) / 100
                  : baseNet;

              return {
                  savedAdjustment,
                  baseNet,
                  nextNet,
                  delta: nextNet - adjustingItem.net_salary,
                  carryForward: Math.max(0, -nextNet),
              };
          })()
        : null;

    return (
        <AuthenticatedLayout>
            <Head title={`Payroll ${payroll.number}`} />

            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-2">
                        {payroll.number}
                        <span className={status.className}>{status.label}</span>
                    </span>
                }
                subtitle={`${shortDate(payroll.period_start)} – ${shortDate(payroll.period_end)} · ${payroll.items.length} pegawai`}
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Payroll', href: route('payroll.index') },
                    { label: payroll.number },
                ]}
                actions={
                    <>
                        <Link
                            href={route('payroll.index')}
                            className="btn btn-soft btn-sm"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Kembali
                        </Link>
                        <a
                            href={route('payroll.export', payroll.public_token)}
                            className="btn btn-soft btn-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            CSV
                        </a>
                        <a
                            href={route('payroll.export.xlsx', payroll.public_token)}
                            className="btn btn-soft btn-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            XLSX
                        </a>
                        {canSeeSlips && (
                            <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={openAllSlipsPreview}
                            >
                                <FileText className="h-3.5 w-3.5" />
                                Preview Semua Slip
                            </button>
                        )}
                        {payroll.status === 'DRAFT' && (
                            <button
                                type="button"
                                onClick={() => setConfirmAction('submit')}
                                className="btn btn-ink btn-sm"
                                disabled={processing === 'submit'}
                            >
                                <Send className="h-3.5 w-3.5" />
                                Ajukan ke Direksi
                            </button>
                        )}
                        {payroll.status === 'SUBMITTED_FOR_APPROVAL' &&
                            canApprove && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setConfirmAction('approve')
                                        }
                                        className="btn btn-ink btn-sm"
                                        disabled={processing === 'approve'}
                                    >
                                        <Check className="h-3.5 w-3.5" />
                                        Setujui &amp; Kunci
                                    </button>
                                    <button
                                        type="button"
                                        onClick={openReject}
                                        className="btn btn-danger btn-sm"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        Tolak
                                    </button>
                                </>
                            )}
                        {payroll.status === 'APPROVED' && canMarkPaid && (
                            <>
                                <label className="btn btn-soft btn-sm cursor-pointer">
                                    <Upload className="h-3.5 w-3.5" />
                                    {proof ? 'Ganti bukti' : 'Bukti bayar'}
                                    <input
                                        className="sr-only"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={(event) =>
                                            setProof(
                                                event.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setConfirmAction('paid')}
                                    className="btn btn-ink btn-sm"
                                    disabled={processing === 'paid'}
                                >
                                    <Check className="h-3.5 w-3.5" />
                                    Tandai Dibayar
                                </button>
                            </>
                        )}
                    </>
                }
            />

            {payroll.rejection_notes && (
                <div
                    className="card mt-4 p-4 text-xs"
                    style={{ color: 'var(--bad)' }}
                    role="alert"
                >
                    <span className="font-semibold">Catatan penolakan:</span>{' '}
                    {payroll.rejection_notes}
                </div>
            )}

            {variance.previous_number && (
                <div className="card mt-4 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="t-strong text-xs font-semibold">
                            Varians vs {variance.previous_number}
                        </p>
                        <span
                            className={
                                variance.net_delta >= 0
                                    ? 'chip chip-ok'
                                    : 'chip chip-bad'
                            }
                        >
                            {variance.net_delta >= 0 ? '↑' : '↓'}{' '}
                            {percent(variance.net_delta_percent)}
                        </span>
                    </div>
                    <p className="t-muted mt-0.5 text-[11px]">
                        {variance.previous_period}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Pegawai baru
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {variance.new_employees}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Pegawai keluar
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {variance.left_employees}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Perubahan gaji
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {variance.grade_changes}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Δ Tunjangan jabatan
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {rupiah(variance.position_allowance_delta)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Δ Potongan absen
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {rupiah(variance.absence_deduction_delta)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Selisih net
                            </p>
                            <p
                                className="num mt-1 text-sm font-bold"
                                style={{
                                    color:
                                        variance.net_delta >= 0
                                            ? 'var(--ok)'
                                            : 'var(--bad)',
                                }}
                            >
                                {rupiah(variance.net_delta)}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="mt-5 flex flex-col gap-5">
                <KpiGrid columns={3}>
                    <StatCard
                        label="Bruto"
                        value={
                            <CountUp value={payroll.gross} format={rupiah} />
                        }
                        icon={Wallet}
                        tone="default"
                        hint="sebelum potongan"
                    />
                    <StatCard
                        label="Potongan"
                        value={
                            <CountUp
                                value={payroll.deduction}
                                format={rupiah}
                            />
                        }
                        icon={TrendingDown}
                        tone="bad"
                        hint="absen, denda & kasbon"
                    />
                    <StatCard
                        label="Net"
                        value={<CountUp value={payroll.net} format={rupiah} />}
                        icon={TrendingUp}
                        tone="ok"
                        hint="take home pay"
                    />
                </KpiGrid>

                <KpiGrid columns={4}>
                    <StatCard
                        label="Total lembur"
                        value={
                            <CountUp
                                value={totalOvertime}
                                format={compactRupiah}
                            />
                        }
                        icon={Clock}
                        tone="info"
                        compact
                        hint="periode ini"
                    />
                    <StatCard
                        label="Total borongan"
                        value={
                            <CountUp
                                value={totalPieceRate}
                                format={compactRupiah}
                            />
                        }
                        icon={Coins}
                        tone="violet"
                        compact
                        hint="periode ini"
                    />
                    <StatCard
                        label="Kasbon dipotong"
                        value={
                            <CountUp
                                value={totalCashAdvance}
                                format={compactRupiah}
                            />
                        }
                        icon={Wallet}
                        tone="warn"
                        compact
                        hint="potongan payroll"
                    />
                    <StatCard
                        label="Hutang bawa"
                        value={
                            <CountUp
                                value={totalCarryForward}
                                format={compactRupiah}
                            />
                        }
                        icon={TrendingDown}
                        tone={totalCarryForward > 0 ? 'bad' : 'ok'}
                        compact
                        hint={`${negativeCount} gaji minus`}
                    />
                </KpiGrid>

                {divisionChart.length > 0 && (
                    <ChartCard
                        title="Net per Divisi"
                        description="Kontribusi take home pay periode ini."
                    >
                        <ChartBars
                            data={divisionChart}
                            height={170}
                            format={compactRupiah}
                        />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Rincian Gaji"
                    description="Saring rincian gaji pegawai pada payroll ini."
                    summary={`${filteredItems.length} dari ${payroll.items.length} pegawai`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh pegawai pada payroll ini."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama atau NIP…"
                            label="Cari rincian gaji"
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Divisi"
                                value={divisionFilter}
                                onChange={setDivisionFilter}
                                allLabel="Semua divisi"
                                options={divisions.map((division) => ({
                                    value: division,
                                    label: division,
                                }))}
                            />
                            <FilterSelect
                                label="Grade"
                                value={levelFilter}
                                onChange={setLevelFilter}
                                allLabel="Semua grade"
                                options={levels.map((level) => ({
                                    value: level,
                                    label: level,
                                }))}
                            />
                            <FilterCheck
                                label="Gaji minus"
                                checked={negativeOnly}
                                onChange={setNegativeOnly}
                                className="self-end"
                            />
                            <FilterCheck
                                label="Hutang bawa"
                                checked={carryOnly}
                                onChange={setCarryOnly}
                                className="self-end"
                            />
                        </>
                    }
                />

                <TableCard
                    title="Rincian Gaji per Pegawai"
                    description={`${filteredItems.length} dari ${payroll.items.length} pegawai · semua nominal dalam rupiah`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail gaji pegawai."
                    footer={
                        <TablePagination
                            page={pagination.page}
                            pageCount={pagination.pageCount}
                            total={pagination.total}
                            perPage={pagination.perPage}
                            start={pagination.start}
                            onPageChange={pagination.setPage}
                            onPerPageChange={pagination.setPerPage}
                            label="pegawai"
                        />
                    }
                >
                    {filteredItems.length === 0 ? (
                        <EmptyState
                            icon={Wallet}
                            title="Belum ada item payroll"
                            description="Payroll ini belum memiliki rincian gaji pegawai yang cocok dengan filter."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Pegawai</th>
                                        <th scope="col">Grade</th>
                                        <th scope="col" className="text-right">
                                            Hadir
                                        </th>
                                        <th scope="col" className="text-right">
                                            Pokok
                                        </th>
                                        <th scope="col" className="text-right">
                                            Tunjangan
                                        </th>
                                        <th scope="col" className="text-right">
                                            Lembur
                                        </th>
                                        <th scope="col" className="text-right">
                                            Jabatan
                                        </th>
                                        <th scope="col" className="text-right">
                                            Borongan
                                        </th>
                                        <th scope="col" className="text-right">
                                            Absen
                                        </th>
                                        <th scope="col" className="text-right">
                                            Denda
                                        </th>
                                        <th scope="col" className="text-right">
                                            Kasbon
                                        </th>
                                        <th scope="col" className="text-right">
                                            Net
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((item) => (
                                        <tr
                                            key={item.id}
                                            onClick={() =>
                                                setDetailItem(item)
                                            }
                                            className={`cursor-pointer ${
                                                isRowSelected(item.id)
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td className="whitespace-nowrap">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="avatar avatar-info h-8 w-8">
                                                        {initials(
                                                            item.employee ??
                                                                '?',
                                                        )}
                                                    </span>
                                                    <span>
                                                        <span className="t-strong block font-semibold">
                                                            {item.employee}
                                                        </span>
                                                        <span className="t-muted block text-[11px]">
                                                            {item.nip} ·{' '}
                                                            {item.division ??
                                                                '—'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {item.salary_level}
                                                </span>
                                            </td>
                                            <td className="num text-right">
                                                {item.attendance_days}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(item.base_salary)}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(item.daily_allowance)}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(item.overtime_amount)}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(
                                                    item.position_allowance,
                                                )}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(
                                                    item.piece_rate_amount,
                                                )}
                                            </td>
                                            <td
                                                className="num whitespace-nowrap text-right"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                {rupiah(
                                                    item.absence_deduction,
                                                )}
                                            </td>
                                            <td
                                                className="num whitespace-nowrap text-right"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                {rupiah(
                                                    item.penalty_deduction,
                                                )}
                                            </td>
                                            <td
                                                className="num whitespace-nowrap text-right"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                {rupiah(
                                                    item.cash_advance_deduction,
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap text-right">
                                                <span className="t-strong num block font-bold">
                                                    {rupiah(item.net_salary)}
                                                </span>
                                                {item.net_salary < 0 && (
                                                    <span
                                                        className="mt-1 block text-[10px]"
                                                        style={{
                                                            color: 'var(--bad)',
                                                        }}
                                                    >
                                                        Gaji bersih minus
                                                    </span>
                                                )}
                                                {item.carry_forward_debt > 0 && (
                                                    <span
                                                        className="mt-1 block text-[10px]"
                                                        style={{
                                                            color: 'var(--bad)',
                                                        }}
                                                    >
                                                        Hutang bawa{' '}
                                                        {rupiah(
                                                            item.carry_forward_debt,
                                                        )}
                                                    </span>
                                                )}
                                                {item.adjustment_amount !==
                                                    0 && (
                                                    <span className="t-muted mt-1 block text-[10px]">
                                                        Penyesuaian{' '}
                                                        {rupiah(
                                                            item.adjustment_amount,
                                                        )}
                                                        {item.adjustment_note
                                                            ? ` · ${item.adjustment_note}`
                                                            : ''}
                                                    </span>
                                                )}
                                            </td>
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi gaji ${item.employee}`}
                                                    headerMeta={item.nip}
                                                    onOpenChange={menuOpenChange(
                                                        item.id,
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
                                                                setDetailItem(
                                                                    item,
                                                                ),
                                                        },
                                                        ...(payroll.status ===
                                                        'DRAFT'
                                                            ? [
                                                                  {
                                                                      key: 'adjust',
                                                                      label: 'Sesuaikan',
                                                                      icon: (
                                                                          <Pencil className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                      onClick:
                                                                          () =>
                                                                              openAdjust(
                                                                                  item,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                        ...(canSeeSlips
                                                            ? [
                                                                  {
                                                                      key: 'slip',
                                                                      label: 'Preview slip',
                                                                      icon: (
                                                                          <FileText className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--violet-bg)] text-[var(--violet)]',
                                                                      dividerBefore:
                                                                          payroll.status ===
                                                                          'DRAFT',
                                                                      onClick:
                                                                          () =>
                                                                              openSlipPreview(
                                                                                  item,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detailItem && (
                <PayrollItemDetailDrawer
                    item={detailItem}
                    rates={payroll.rates}
                    payrollNumber={payroll.number}
                    canSeeSlips={canSeeSlips}
                    canAdjust={payroll.status === 'DRAFT'}
                    onClose={() => setDetailItem(null)}
                    onAdjust={(item) => openAdjust(item)}
                    onPreviewSlip={(item) => {
                        setDetailItem(null);
                        openSlipPreview(item);
                    }}
                />
            )}

            {slipPreview && (
                <PdfPreviewDialog
                    {...slipPreview}
                    onClose={() => setSlipPreview(null)}
                />
            )}

            <FormDialog
                open={rejecting}
                size="sm"
                title="Tolak Payroll"
                description="Payroll kembali ke draf Admin beserta alasan penolakan."
                submitLabel="Kirim Penolakan"
                processing={rejectForm.processing}
                onClose={closeReject}
                onSubmit={reject}
                footerNote={
                    <span>
                        Payroll {payroll.number} ·{' '}
                        {shortDate(payroll.period_start)} –{' '}
                        {shortDate(payroll.period_end)}
                    </span>
                }
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={[
                            ...Object.values(rejectForm.errors),
                            ...(rejectError ? [rejectError] : []),
                        ]}
                        title="Penolakan belum dapat dikirim"
                        description="Lengkapi alasan penolakan terlebih dahulu."
                    />

                    <FormGuide
                        compact
                        columns={1}
                        title="Panduan singkat"
                        description="Dua langkah. Alasan penolakan wajib diisi."
                        steps={[
                            {
                                title: 'Tulis alasan penolakan',
                                description:
                                    'Sebutkan bagian yang salah agar Admin bisa langsung memperbaiki.',
                            },
                            {
                                title: 'Kirim penolakan',
                                description:
                                    'Status kembali ke DRAF dan Admin menerima notifikasi.',
                            },
                        ]}
                        note="Payroll yang ditolak tidak terkunci, sehingga masih bisa dihitung ulang dan disesuaikan sebelum diajukan lagi."
                    />

                    <FormSection
                        step={1}
                        title="Alasan Penolakan"
                        description="Jelaskan bagian yang perlu diperbaiki, bukan hanya menolak."
                    >
                        <Field
                            label="Alasan penolakan"
                            htmlFor="payroll-rejection-notes"
                            required
                            error={rejectForm.errors.rejection_notes}
                            hint="Contoh: Potongan kasbon pegawai Aji dobel, mohon dicek ulang."
                        >
                            <textarea
                                id="payroll-rejection-notes"
                                className="input"
                                rows={3}
                                placeholder="Tulis alasan penolakan, mis. nominal lembur belum masuk…"
                                value={rejectForm.data.rejection_notes}
                                onChange={(event) => {
                                    rejectForm.setData(
                                        'rejection_notes',
                                        event.target.value,
                                    );
                                    setRejectError(null);
                                }}
                            />
                        </Field>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Akibat Penolakan"
                        description="Yang terjadi setelah penolakan dikirim."
                    >
                        <ul className="t-muted space-y-1 text-[11px] leading-relaxed">
                            <li>
                                Status payroll kembali ke <strong>DRAF</strong>{' '}
                                dan periode tidak dikunci.
                            </li>
                            <li>
                                Alasan penolakan tampil di halaman ini untuk
                                Admin.
                            </li>
                            <li>
                                Admin dapat menghitung ulang atau menyesuaikan
                                nominal sebelum mengajukan kembali.
                            </li>
                        </ul>
                    </FormSection>
                </div>
            </FormDialog>


            <FormDialog
                open={!!adjustingItem}
                size="md"
                title="Form Penyesuaian Gaji"
                description="Tambahkan atau kurangi net gaji pegawai untuk periode yang masih DRAF."
                submitLabel="Simpan Penyesuaian"
                processing={adjustForm.processing}
                onClose={closeAdjust}
                onSubmit={submitAdjust}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <Wallet className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Net Setelah
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {adjustPreview
                                    ? rupiah(adjustPreview.nextNet)
                                    : '—'}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex items-start gap-1.5">
                        <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {adjustingItem
                            ? `Pegawai aktif: ${adjustingItem.employee} (${adjustingItem.nip}) · payroll ${payroll.number}`
                            : 'Penyesuaian tercatat di audit trail.'}
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={[
                            ...Object.values(adjustForm.errors),
                            ...(adjustError ? [adjustError] : []),
                        ]}
                        title="Penyesuaian belum dapat disimpan"
                        description="Perbaiki isian bertanda di bawah, lalu simpan lagi."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Tiga langkah, selesai. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Periksa pegawai & periode',
                                description:
                                    'Pegawai, grade, dan periode terkunci dari baris payroll.',
                            },
                            {
                                title: 'Isi nominal penyesuaian',
                                description:
                                    'Nilai positif menambah net, nilai negatif memotong net pegawai.',
                            },
                            {
                                title: 'Tulis alasan & simpan',
                                description:
                                    'Alasan wajib agar perubahan mudah diaudit Direksi.',
                            },
                        ]}
                        note="Penyesuaian hanya bisa dilakukan saat payroll DRAF. Net dan hutang bawa dihitung ulang server setelah disimpan."
                    />

                    <FormSection
                        step={1}
                        title="Pegawai & Periode"
                        description="Data diambil dari baris payroll dan tidak dapat diubah di sini."
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Pegawai
                                </p>
                                <p className="t-strong mt-1 truncate text-sm font-bold">
                                    {adjustingItem?.employee ?? '-'}
                                </p>
                                <p className="t-muted num mt-0.5 text-[11px]">
                                    {adjustingItem?.nip ?? '—'} ·{' '}
                                    {adjustingItem?.division ?? 'Tanpa divisi'}
                                </p>
                                <span className="chip chip-neutral mt-2 inline-flex text-[10px]">
                                    Dari baris payroll
                                </span>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Periode & grade
                                </p>
                                <p className="t-strong mt-1 text-sm font-bold">
                                    {shortDate(payroll.period_start)} –{' '}
                                    {shortDate(payroll.period_end)}
                                </p>
                                <p className="t-muted num mt-0.5 text-[11px]">
                                    {adjustingItem?.salary_level ?? '—'} ·{' '}
                                    {adjustingItem?.attendance_days ?? 0} hari
                                    hadir
                                </p>
                                <span className="chip chip-ok mt-2 inline-flex text-[10px]">
                                    Payroll Draf
                                </span>
                            </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-3">
                            <span className="t-muted text-[11px]">
                                Net gaji saat ini
                            </span>
                            <span className="t-strong num text-sm font-bold">
                                {adjustingItem
                                    ? rupiah(adjustingItem.net_salary)
                                    : '—'}
                            </span>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Nominal Penyesuaian"
                        description="Gunakan nilai positif untuk tambahan dan negatif untuk potongan."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Nominal penyesuaian"
                                    htmlFor="payroll-adjustment-amount"
                                    required
                                    error={adjustForm.errors.adjustment_amount}
                                    hint="Contoh: 150000 untuk bonus, -150000 untuk potongan."
                                >
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                        <span className="t-muted num shrink-0 text-xs font-semibold">
                                            Rp
                                        </span>
                                        <input
                                            id="payroll-adjustment-amount"
                                            type="number"
                                            step="0.01"
                                            value={
                                                adjustForm.data
                                                    .adjustment_amount
                                            }
                                            onChange={(event) => {
                                                adjustForm.setData(
                                                    'adjustment_amount',
                                                    event.target.value,
                                                );
                                                setAdjustError(null);
                                            }}
                                            placeholder="0"
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none placeholder:text-[var(--text-3)]"
                                        />
                                        <span className="chip chip-neutral shrink-0 text-[10px]">
                                            Rupiah
                                        </span>
                                    </div>
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Net setelah penyesuaian
                                    </p>
                                    <p
                                        className="display num mt-1 text-lg font-bold"
                                        style={{
                                            color:
                                                adjustPreview &&
                                                adjustPreview.nextNet < 0
                                                    ? 'var(--bad)'
                                                    : 'var(--text)',
                                        }}
                                    >
                                        {adjustPreview
                                            ? rupiah(adjustPreview.nextNet)
                                            : '—'}
                                    </p>
                                    <p className="t-muted mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                        <span>Selisih dari net saat ini:</span>
                                        <span
                                            className="num font-semibold"
                                            style={{
                                                color:
                                                    adjustPreview &&
                                                    adjustPreview.delta < 0
                                                        ? 'var(--bad)'
                                                        : 'var(--ok)',
                                            }}
                                        >
                                            {adjustPreview
                                                ? rupiah(adjustPreview.delta)
                                                : '—'}
                                        </span>
                                    </p>
                                    {adjustPreview &&
                                        adjustPreview.savedAdjustment !== 0 && (
                                            <p className="t-muted mt-1 text-[10px]">
                                                Penyesuaian tersimpan:{' '}
                                                {rupiah(
                                                    adjustPreview.savedAdjustment,
                                                )}{' '}
                                                (diganti dengan nilai baru).
                                            </p>
                                        )}
                                    {adjustPreview &&
                                        adjustPreview.carryForward > 0 && (
                                            <p
                                                className="mt-1 text-[10px] font-medium"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                Gaji minus:{' '}
                                                {rupiah(
                                                    adjustPreview.carryForward,
                                                )}{' '}
                                                menjadi hutang bawa ke periode
                                                berikutnya.
                                            </p>
                                        )}
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Alasan"
                        description="Jelaskan dasar penyesuaian agar mudah diaudit."
                        accent
                    >
                        <Field
                            label="Alasan penyesuaian"
                            htmlFor="payroll-adjustment-note"
                            required
                            error={adjustForm.errors.adjustment_note}
                            hint="Maksimal 255 karakter. Contoh: koreksi lembur 3 jam yang belum masuk."
                        >
                            <textarea
                                id="payroll-adjustment-note"
                                rows={3}
                                className="input"
                                placeholder="Tulis alasan penyesuaian, mis. bonus borongan yang belum terhitung…"
                                value={adjustForm.data.adjustment_note}
                                onChange={(event) => {
                                    adjustForm.setData(
                                        'adjustment_note',
                                        event.target.value,
                                    );
                                    setAdjustError(null);
                                }}
                            />
                        </Field>
                    </FormSection>

                    <div className="t-muted flex items-start gap-2 text-[11px]">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Penyesuaian direkap ulang ke total net payroll setelah
                        disimpan dan tercatat di audit trail.
                    </div>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={confirmAction === 'submit'}
                title="Ajukan payroll ke Direksi?"
                description={`${payroll.items.length} pegawai pada periode ${shortDate(payroll.period_start)} – ${shortDate(payroll.period_end)} akan dikirim untuk approval.`}
                confirmLabel="Ajukan ke Direksi"
                processing={processing === 'submit'}
                onConfirm={submit}
                onClose={() => setConfirmAction(null)}
            >
                <ul className="t-muted space-y-1 text-[11px] leading-relaxed">
                    <li>
                        Nominal masih bisa disesuaikan sampai Direksi
                        menyetujui; setelah disetujui periode terkunci.
                    </li>
                    <li>
                        Direksi menerima notifikasi dan dapat menyetujui atau
                        menolak dengan alasan.
                    </li>
                    <li>
                        Slip PDF baru dapat diunduh setelah payroll disetujui.
                    </li>
                </ul>
            </ConfirmDialog>

            <ConfirmDialog
                open={confirmAction === 'approve'}
                title="Setujui & kunci payroll?"
                description="Setelah disetujui, periode terkunci dan slip dapat dicetak. Anda mungkin diminta konfirmasi sandi."
                confirmLabel="Setujui & Kunci"
                processing={processing === 'approve'}
                onConfirm={approve}
                onClose={() => setConfirmAction(null)}
            />

            <ConfirmDialog
                open={confirmAction === 'paid'}
                title="Tandai payroll dibayar?"
                description="Status berubah menjadi PAID. Bukti pembayaran bersifat opsional."
                confirmLabel="Tandai Dibayar"
                processing={processing === 'paid'}
                onConfirm={markPaid}
                onClose={() => setConfirmAction(null)}
            >
                <p className="t-muted text-xs">
                    {proof
                        ? `Bukti terlampir: ${proof.name}`
                        : 'Belum ada bukti pembayaran yang dilampirkan.'}
                </p>
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
