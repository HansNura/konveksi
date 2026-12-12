import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { percent, rupiah, shortDate } from '@/lib/format';
import { payrollStatus } from '@/lib/payrollStatus';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Check,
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
import { useState } from 'react';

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
    const [proof, setProof] = useState<File | null>(null);
    const [confirmAction, setConfirmAction] = useState<
        'approve' | 'paid' | null
    >(null);
    const [processing, setProcessing] = useState<
        'submit' | 'approve' | 'paid' | null
    >(null);
    const rejectForm = useForm({ rejection_notes: '' });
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
                        {payroll.items.length} pegawai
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
                            {payroll.items.map((item) => (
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
                            {payroll.items.length === 0 && (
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
            </section>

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
