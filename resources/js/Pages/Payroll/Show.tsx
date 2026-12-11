import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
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
    rejection_notes?: string;
    items: Item[];
};

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

export default function PayrollShow({
    payroll,
    canApprove,
}: {
    payroll: Payroll;
    canApprove: boolean;
}) {
    const [rejecting, setRejecting] = useState(false);
    const rejectForm = useForm({ rejection_notes: '' });

    const submit = () => router.post(route('payroll.submit', payroll.id));
    const approve = () => {
        if (confirm('Setujui dan kunci payroll ini?')) {
            router.post(route('payroll.approve', payroll.id));
        }
    };
    const reject = () => {
        rejectForm.post(route('payroll.reject', payroll.id), {
            onSuccess: () => setRejecting(false),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-semibold text-slate-800">
                            {payroll.number}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {payroll.period_start} s/d {payroll.period_end} ·{' '}
                            {payroll.status}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <a
                            href={route('payroll.export', payroll.id)}
                            className="btn-secondary"
                        >
                            Ekspor CSV
                        </a>
                        {payroll.status === 'DRAFT' && (
                            <button onClick={submit} className="btn-primary">
                                Ajukan ke Direksi
                            </button>
                        )}
                        {payroll.status === 'SUBMITTED_FOR_APPROVAL' &&
                            canApprove && (
                                <>
                                    <button
                                        onClick={approve}
                                        className="btn-primary"
                                    >
                                        Setujui & Kunci
                                    </button>
                                    <button
                                        onClick={() => setRejecting(true)}
                                        className="btn-secondary text-red-600"
                                    >
                                        Tolak
                                    </button>
                                </>
                            )}
                    </div>
                </div>
            }
        >
            <Head title={`Payroll ${payroll.number}`} />

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <Summary label="Bruto" value={rupiah(payroll.gross)} />
                <Summary
                    label="Potongan"
                    value={rupiah(payroll.deduction)}
                    accent="text-red-600"
                />
                <Summary
                    label="Net"
                    value={rupiah(payroll.net)}
                    accent="text-emerald-700"
                />
            </div>

            {payroll.rejection_notes && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    Catatan penolakan: {payroll.rejection_notes}
                </div>
            )}

            {rejecting && (
                <div className="mb-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                    <textarea
                        className="input"
                        rows={3}
                        placeholder="Alasan penolakan wajib diisi"
                        value={rejectForm.data.rejection_notes}
                        onChange={(e) =>
                            rejectForm.setData(
                                'rejection_notes',
                                e.target.value,
                            )
                        }
                    />
                    <div className="mt-2 flex gap-2">
                        <button
                            onClick={reject}
                            className="btn-primary bg-red-600 hover:bg-red-700"
                        >
                            Kirim Penolakan
                        </button>
                        <button
                            onClick={() => setRejecting(false)}
                            className="btn-secondary"
                        >
                            Batal
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-3 py-3">Pegawai</th>
                            <th className="px-3 py-3">Grade</th>
                            <th className="px-3 py-3">Hadir</th>
                            <th className="px-3 py-3">Pokok</th>
                            <th className="px-3 py-3">Tunjangan</th>
                            <th className="px-3 py-3">Lembur</th>
                            <th className="px-3 py-3">Jabatan</th>
                            <th className="px-3 py-3">Borongan</th>
                            <th className="px-3 py-3">Absen</th>
                            <th className="px-3 py-3">Denda</th>
                            <th className="px-3 py-3">Kasbon</th>
                            <th className="px-3 py-3">Net</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {payroll.items.map((item) => (
                            <tr
                                key={item.id}
                                className={
                                    item.take_home_pay <= 0
                                        ? 'bg-red-50/60'
                                        : ''
                                }
                            >
                                <td className="px-3 py-3">
                                    <p className="font-medium text-slate-800">
                                        {item.employee}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {item.nip} · {item.division}
                                    </p>
                                </td>
                                <td className="px-3 py-3 font-mono text-xs">
                                    {item.salary_level}
                                </td>
                                <td className="px-3 py-3">
                                    {item.attendance_days}
                                </td>
                                <td className="px-3 py-3">
                                    {rupiah(item.base_salary)}
                                </td>
                                <td className="px-3 py-3">
                                    {rupiah(item.daily_allowance)}
                                </td>
                                <td className="px-3 py-3">
                                    {rupiah(item.overtime_amount)}
                                </td>
                                <td className="px-3 py-3">
                                    {rupiah(item.position_allowance)}
                                </td>
                                <td className="px-3 py-3">
                                    {rupiah(item.piece_rate_amount)}
                                </td>
                                <td className="px-3 py-3 text-red-600">
                                    {rupiah(item.absence_deduction)}
                                </td>
                                <td className="px-3 py-3 text-red-600">
                                    {rupiah(item.penalty_deduction)}
                                </td>
                                <td className="px-3 py-3 text-red-600">
                                    {rupiah(item.cash_advance_deduction)}
                                </td>
                                <td className="px-3 py-3 font-semibold">
                                    {rupiah(item.net_salary)}
                                    {item.carry_forward_debt > 0 && (
                                        <p className="text-xs text-red-600">
                                            Hutang bawa:{' '}
                                            {rupiah(item.carry_forward_debt)}
                                        </p>
                                    )}
                                    {['APPROVED', 'PAID'].includes(
                                        payroll.status,
                                    ) && (
                                        <Link
                                            href={route('payroll.slip', [
                                                payroll.id,
                                                item.id,
                                            ])}
                                            className="mt-1 block text-xs text-indigo-600"
                                        >
                                            Slip PDF
                                        </Link>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AuthenticatedLayout>
    );
}

function Summary({
    label,
    value,
    accent = 'text-slate-800',
}: {
    label: string;
    value: string;
    accent?: string;
}) {
    return (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {label}
            </p>
            <p className={`mt-2 text-2xl font-semibold ${accent}`}>{value}</p>
        </div>
    );
}
