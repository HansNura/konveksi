import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { firstOfMonth, today } from '@/lib/date';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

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

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

const statusColor: Record<string, string> = {
    DRAFT: 'bg-slate-100 text-slate-700',
    SUBMITTED_FOR_APPROVAL: 'bg-amber-50 text-amber-700',
    APPROVED: 'bg-emerald-50 text-emerald-700',
    REJECTED: 'bg-red-50 text-red-700',
    PAID: 'bg-indigo-50 text-indigo-700',
};

export default function PayrollIndex({
    payrolls,
    canGenerate,
}: {
    payrolls: Row[];
    canApprove: boolean;
    canGenerate: boolean;
}) {
    const form = useForm({
        period_start: firstOfMonth(),
        period_end: today(),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('payroll.generate'));
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Payroll
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Draf gaji, approval Direksi, dan slip.
                    </p>
                </div>
            }
        >
            <Head title="Payroll" />

            {canGenerate && (
                <form
                    onSubmit={submit}
                    className="mb-6 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                >
                    <label className="text-sm">
                        <span className="mb-1 block font-medium text-slate-600">
                            Periode Mulai
                        </span>
                        <input
                            type="date"
                            className="input"
                            value={form.data.period_start}
                            onChange={(e) =>
                                form.setData('period_start', e.target.value)
                            }
                        />
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block font-medium text-slate-600">
                            Periode Selesai
                        </span>
                        <input
                            type="date"
                            className="input"
                            value={form.data.period_end}
                            onChange={(e) =>
                                form.setData('period_end', e.target.value)
                            }
                        />
                    </label>
                    <button className="btn-primary" disabled={form.processing}>
                        Hitung Draf Payroll
                    </button>
                    {Object.values(form.errors).map((error) => (
                        <p key={error} className="w-full text-xs text-red-600">
                            {error}
                        </p>
                    ))}
                </form>
            )}

            <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">Nomor</th>
                            <th className="px-4 py-3">Periode</th>
                            <th className="px-4 py-3">Pegawai</th>
                            <th className="px-4 py-3">Bruto</th>
                            <th className="px-4 py-3">Potongan</th>
                            <th className="px-4 py-3">Net</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {payrolls.map((payroll) => (
                            <tr key={payroll.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-mono text-xs">
                                    {payroll.number}
                                </td>
                                <td className="px-4 py-3">
                                    {payroll.period_start} s/d{' '}
                                    {payroll.period_end}
                                </td>
                                <td className="px-4 py-3">
                                    {payroll.employees}
                                </td>
                                <td className="px-4 py-3">
                                    {rupiah(payroll.gross)}
                                </td>
                                <td className="px-4 py-3 text-red-600">
                                    {rupiah(payroll.deduction)}
                                </td>
                                <td className="px-4 py-3 font-medium">
                                    {rupiah(payroll.net)}
                                </td>
                                <td className="px-4 py-3">
                                    <span
                                        className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor[payroll.status] ?? 'bg-slate-100'}`}
                                    >
                                        {payroll.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <Link
                                        href={route('payroll.show', payroll.id)}
                                        className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                                    >
                                        Detail
                                    </Link>
                                </td>
                            </tr>
                        ))}
                        {payrolls.length === 0 && (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="px-4 py-10 text-center text-slate-500"
                                >
                                    Belum ada payroll. Hitung draf pertama di
                                    atas.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </AuthenticatedLayout>
    );
}
