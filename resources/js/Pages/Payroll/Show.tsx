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
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { compactRupiah, percent, rupiah, shortDate } from '@/lib/format';
import { payrollStatus } from '@/lib/payrollStatus';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Check,
    Clock,
    Coins,
    Download,
    FileArchive,
    FileText,
    Send,
    TrendingDown,
    TrendingUp,
    Upload,
    Wallet,
    X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Item = {
    id: number;
    employee: string;
    nip: string;
    division?: string;
    salary_level: string;
    attendance_days: number;
    base_salary: number;
    daily_allowance: number;
    overtime_amount: number;
    position_allowance: number;
    piece_rate_amount: number;
    absence_deduction: number;
    penalty_deduction: number;
    cash_advance_deduction: number;
    adjustment_amount: number;
    adjustment_note?: string | null;
    net_salary: number;
    take_home_pay: number;
    carry_forward_debt: number;
    slip_url: string;
};

type Payroll = {
    id: number;
    number: string;
    period_start: string;
    period_end: string;
    status: string;
    gross: number;
    deduction: number;
    net: number;
    rejection_notes?: string | null;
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
    const [adjustingItem, setAdjustingItem] = useState<Item | null>(null);
    const adjustForm = useForm({
        adjustment_amount: '',
        adjustment_note: '',
    });
    const [proof, setProof] = useState<File | null>(null);
    const [confirmAction, setConfirmAction] = useState<
        'approve' | 'paid' | null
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
    const activeFilters = [
        query.trim(),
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
            onClear: () => setQuery(''),
        });
    }
    if (divisionFilter) {
        filterChips.push({
            key: 'division',
            label: `Divisi: ${divisionFilter}`,
            onClear: () => setDivisionFilter(''),
        });
    }
    if (levelFilter) {
        filterChips.push({
            key: 'level',
            label: `Grade: ${levelFilter}`,
            onClear: () => setLevelFilter(''),
        });
    }
    if (negativeOnly) {
        filterChips.push({
            key: 'negative-only',
            label: 'Gaji minus',
            onClear: () => setNegativeOnly(false),
        });
    }
    if (carryOnly) {
        filterChips.push({
            key: 'carry-only',
            label: 'Hutang bawa',
            onClear: () => setCarryOnly(false),
        });
    }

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
            route('payroll.submit', payroll.id),
            {},
            { onFinish: () => setProcessing(null) },
        );
    };

    const approve = () => {
        setProcessing('approve');
        router.post(
            route('payroll.approve', payroll.id),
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
            route('payroll.paid', payroll.id),
            { payment_proof: proof },
            {
                forceFormData: true,
                onSuccess: () => setConfirmAction(null),
                onFinish: () => setProcessing(null),
            },
        );
    };

    const reject = () => {
        rejectForm.post(route('payroll.reject', payroll.id), {
            onSuccess: () => setRejecting(false),
        });
    };

    const openAdjust = (item: Item) => {
        setAdjustingItem(item);
        adjustForm.setData({
            adjustment_amount: String(item.adjustment_amount ?? 0),
            adjustment_note: item.adjustment_note ?? '',
        });
    };

    const closeAdjust = () => {
        if (adjustForm.processing) return;
        setAdjustingItem(null);
        adjustForm.reset();
    };

    const submitAdjust = (event: FormEvent) => {
        event.preventDefault();
        if (!adjustingItem) return;

        adjustForm.post(
            route('payroll.items.adjust', [payroll.id, adjustingItem.id]),
            {
                preserveScroll: true,
                onSuccess: () => closeAdjust(),
            },
        );
    };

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
                        <a
                            href={route('payroll.export', payroll.id)}
                            className="btn btn-soft btn-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            CSV
                        </a>
                        <a
                            href={route('payroll.export.xlsx', payroll.id)}
                            className="btn btn-soft btn-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            XLSX
                        </a>
                        {canSeeSlips && (
                            <a
                                href={route('payroll.slips.zip', payroll.id)}
                                className="btn btn-soft btn-sm"
                            >
                                <FileArchive className="h-3.5 w-3.5" />
                                Slip ZIP
                            </a>
                        )}
                        {payroll.status === 'DRAFT' && (
                            <button
                                type="button"
                                onClick={submit}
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
                                        onClick={() => setRejecting(true)}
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
                    className="subcard p-4 text-xs"
                    style={{ color: 'var(--bad)' }}
                    role="alert"
                >
                    <span className="font-semibold">Catatan penolakan:</span>{' '}
                    {payroll.rejection_notes}
                </div>
            )}

            {variance.previous_number && (
                <div className="subcard p-4">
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
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                        <div className="subcard p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Pegawai baru
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {variance.new_employees}
                            </p>
                        </div>
                        <div className="subcard p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Pegawai keluar
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {variance.left_employees}
                            </p>
                        </div>
                        <div className="subcard p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Perubahan gaji
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {variance.grade_changes}
                            </p>
                        </div>
                        <div className="subcard p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Δ Tunjangan jabatan
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {rupiah(variance.position_allowance_delta)}
                            </p>
                        </div>
                        <div className="subcard p-3">
                            <p className="t-muted text-[10px] uppercase tracking-wide">
                                Δ Potongan absen
                            </p>
                            <p className="t-strong num mt-1 text-sm font-bold">
                                {rupiah(variance.absence_deduction_delta)}
                            </p>
                        </div>
                        <div className="subcard p-3">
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatCard
                    label="Bruto"
                    value={<CountUp value={payroll.gross} format={rupiah} />}
                    icon={Wallet}
                    tone="default"
                    footer={
                        <span className="chip chip-neutral">
                            Sebelum potongan
                        </span>
                    }
                />
                <StatCard
                    label="Potongan"
                    value={
                        <CountUp value={payroll.deduction} format={rupiah} />
                    }
                    icon={TrendingDown}
                    tone="bad"
                    footer={
                        <span className="chip chip-bad">Absen &amp; denda</span>
                    }
                />
                <StatCard
                    label="Net"
                    value={<CountUp value={payroll.net} format={rupiah} />}
                    icon={TrendingUp}
                    tone="ok"
                    footer={<span className="chip chip-ok">Take home pay</span>}
                />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard
                    label="Total lembur"
                    value={
                        <CountUp value={totalOvertime} format={compactRupiah} />
                    }
                    icon={Clock}
                    tone="info"
                    compact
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
            </div>

            {divisionChart.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <div className="mb-3">
                        <h2 className="display t-strong text-base font-bold">
                            Net per Divisi
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Kontribusi take home pay periode ini.
                        </p>
                    </div>
                    <ChartBars
                        data={divisionChart}
                        height={170}
                        format={compactRupiah}
                    />
                </section>
            )}

            {rejecting && (
                <div className="card space-y-3 p-5">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Tolak Payroll
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Tulis alasan penolakan agar Admin bisa memperbaiki.
                        </p>
                    </div>
                    <Field
                        label="Alasan penolakan"
                        htmlFor="payroll-rejection-notes"
                        error={rejectForm.errors.rejection_notes}
                    >
                        <textarea
                            id="payroll-rejection-notes"
                            className="input"
                            rows={3}
                            placeholder="Alasan penolakan wajib diisi"
                            value={rejectForm.data.rejection_notes}
                            onChange={(event) =>
                                rejectForm.setData(
                                    'rejection_notes',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={reject}
                            className="btn btn-danger btn-sm"
                            disabled={rejectForm.processing}
                        >
                            <X className="h-3.5 w-3.5" />
                            Kirim Penolakan
                        </button>
                        <button
                            type="button"
                            onClick={() => setRejecting(false)}
                            className="btn btn-soft btn-sm"
                            disabled={rejectForm.processing}
                        >
                            Batal
                        </button>
                    </div>
                    {Object.entries(rejectForm.errors).map(([key, error]) => (
                        <p
                            key={key}
                            className="text-xs"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {error}
                        </p>
                    ))}
                </div>
            )}

            <FilterCard
                title="Filter Rincian Gaji"
                description="Saring rincian gaji pegawai pada payroll ini."
                summary={`${filteredItems.length} dari ${payroll.items.length} pegawai`}
                chips={filterChips}
                emptyText="Menampilkan seluruh pegawai pada payroll ini."
            >
                <FilterBar
                    columns={5}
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
                        label="Filter divisi"
                        value={divisionFilter}
                        onChange={setDivisionFilter}
                        allLabel="Semua divisi"
                        options={divisions.map((division) => ({
                            value: division,
                            label: division,
                        }))}
                    />
                    <FilterSelect
                        label="Filter grade"
                        value={levelFilter}
                        onChange={setLevelFilter}
                        allLabel="Semua grade"
                        options={levels.map((level) => ({
                            value: level,
                            label: level,
                        }))}
                    />
                    <label className="flex items-center gap-2 px-2 text-xs">
                        <input
                            type="checkbox"
                            checked={negativeOnly}
                            onChange={(event) =>
                                setNegativeOnly(event.target.checked)
                            }
                        />
                        Gaji minus
                    </label>
                    <label className="flex items-center gap-2 px-2 text-xs">
                        <input
                            type="checkbox"
                            checked={carryOnly}
                            onChange={(event) =>
                                setCarryOnly(event.target.checked)
                            }
                        />
                        Hutang bawa
                    </label>
                </FilterBar>
            </FilterCard>

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Rincian Gaji per Pegawai
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Semua nominal dalam rupiah
                        </p>
                    </div>
                    <span className="chip chip-neutral">
                        {filteredItems.length} dari {payroll.items.length}{' '}
                        pegawai
                    </span>
                </div>

                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th scope="col">Pegawai</th>
                                <th scope="col">Grade</th>
                                <th scope="col">Hadir</th>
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
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.paged.map((item) => (
                                <tr key={item.id}>
                                    <td className="whitespace-nowrap">
                                        <div className="flex items-center gap-2.5">
                                            <span className="avatar avatar-info h-8 w-8">
                                                {initials(item.employee ?? '?')}
                                            </span>
                                            <span>
                                                <span className="t-strong block font-semibold">
                                                    {item.employee}
                                                </span>
                                                <span className="t-muted block text-[11px]">
                                                    {item.nip} ·{' '}
                                                    {item.division ?? '—'}
                                                </span>
                                            </span>
                                        </div>
                                    </td>
                                    <td>
                                        <span className="chip chip-neutral">
                                            {item.salary_level}
                                        </span>
                                    </td>
                                    <td className="num">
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
                                        {rupiah(item.position_allowance)}
                                    </td>
                                    <td className="num whitespace-nowrap text-right">
                                        {rupiah(item.piece_rate_amount)}
                                    </td>
                                    <td
                                        className="num whitespace-nowrap text-right"
                                        style={{ color: 'var(--bad)' }}
                                    >
                                        {rupiah(item.absence_deduction)}
                                    </td>
                                    <td
                                        className="num whitespace-nowrap text-right"
                                        style={{ color: 'var(--bad)' }}
                                    >
                                        {rupiah(item.penalty_deduction)}
                                    </td>
                                    <td
                                        className="num whitespace-nowrap text-right"
                                        style={{ color: 'var(--bad)' }}
                                    >
                                        {rupiah(item.cash_advance_deduction)}
                                    </td>
                                    <td className="whitespace-nowrap text-right">
                                        <span className="t-strong num block font-bold">
                                            {rupiah(item.net_salary)}
                                        </span>
                                        {item.net_salary < 0 && (
                                            <span
                                                className="mt-1 block text-[10px]"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                Gaji bersih minus (
                                                {rupiah(item.net_salary)}).
                                                Evaluasi plafon kasbon/denda.
                                            </span>
                                        )}
                                        {item.carry_forward_debt > 0 && (
                                            <span
                                                className="mt-1 block text-[10px]"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                Hutang bawa:{' '}
                                                {rupiah(
                                                    item.carry_forward_debt,
                                                )}
                                            </span>
                                        )}
                                        {item.adjustment_amount !== 0 && (
                                            <span className="t-muted mt-1 block text-[10px]">
                                                Penyesuaian:{' '}
                                                {rupiah(item.adjustment_amount)}{' '}
                                                {item.adjustment_note
                                                    ? `· ${item.adjustment_note}`
                                                    : ''}
                                            </span>
                                        )}
                                        {payroll.status === 'DRAFT' && (
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-xs mt-1"
                                                onClick={() => openAdjust(item)}
                                            >
                                                Sesuaikan
                                            </button>
                                        )}
                                        {canSeeSlips && (
                                            <a
                                                href={item.slip_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                aria-label={`Buka slip PDF ${item.employee}`}
                                                className="btn btn-ghost btn-xs t-brand mt-1"
                                            >
                                                <FileText className="h-3 w-3" />
                                                Slip PDF
                                            </a>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {filteredItems.length === 0 && (
                                <tr>
                                    <td colSpan={12}>
                                        <EmptyState
                                            icon={Wallet}
                                            title="Belum ada item payroll"
                                            description="Payroll ini belum memiliki rincian gaji pegawai."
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
                    label="pegawai"
                />
            </section>

            <FormDialog
                open={!!adjustingItem}
                size="sm"
                title="Penyesuaian Gaji"
                description={
                    adjustingItem
                        ? `${adjustingItem.employee} · net saat ini ${rupiah(adjustingItem.net_salary)}`
                        : 'Nominal tambah/kurang dan alasan.'
                }
                submitLabel="Simpan Penyesuaian"
                processing={adjustForm.processing}
                onClose={closeAdjust}
                onSubmit={submitAdjust}
            >
                <div className="space-y-3">
                    <Field
                        label="Nominal penyesuaian (Rp)"
                        htmlFor="payroll-adjustment-amount"
                        error={adjustForm.errors.adjustment_amount}
                        hint="Gunakan nilai negatif untuk potongan, positif untuk tambahan."
                    >
                        <input
                            id="payroll-adjustment-amount"
                            type="number"
                            step="0.01"
                            className="input num"
                            value={adjustForm.data.adjustment_amount}
                            onChange={(event) =>
                                adjustForm.setData(
                                    'adjustment_amount',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Alasan penyesuaian"
                        htmlFor="payroll-adjustment-note"
                        error={adjustForm.errors.adjustment_note}
                    >
                        <textarea
                            id="payroll-adjustment-note"
                            rows={3}
                            className="input"
                            value={adjustForm.data.adjustment_note}
                            onChange={(event) =>
                                adjustForm.setData(
                                    'adjustment_note',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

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
