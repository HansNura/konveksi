import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Employee = { id: number; name: string; nip: string; base_salary: number };
type Advance = {
    id: number;
    employee: string;
    nip: string;
    principal: number;
    installment: number;
    outstanding: number;
    method: string;
    status: string;
    started_at: string;
};

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

export default function CashAdvancesIndex({
    advances,
    employees,
}: {
    advances: Advance[];
    employees: Employee[];
}) {
    const form = useForm({
        employee_id: String(employees[0]?.id ?? ''),
        principal_amount: '',
        installment_amount: '',
        payment_method: 'CICIL',
        started_at: today(),
        note: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('cash-advances.store'), {
            onSuccess: () =>
                form.reset('principal_amount', 'installment_amount', 'note'),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Kasbon
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Plafon 1x gaji pokok; cicilan maks 25%.
                    </p>
                </div>
            }
        >
            <Head title="Kasbon" />
            <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
                <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Pegawai</th>
                                <th className="px-4 py-3">Pokok</th>
                                <th className="px-4 py-3">Cicilan</th>
                                <th className="px-4 py-3">Sisa</th>
                                <th className="px-4 py-3">Metode</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {advances.map((advance) => (
                                <tr key={advance.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium">
                                            {advance.employee}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {advance.nip}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        {rupiah(advance.principal)}
                                    </td>
                                    <td className="px-4 py-3">
                                        {rupiah(advance.installment)}
                                    </td>
                                    <td className="px-4 py-3">
                                        {rupiah(advance.outstanding)}
                                    </td>
                                    <td className="px-4 py-3">
                                        {advance.method}
                                    </td>
                                    <td className="px-4 py-3">
                                        {advance.status}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {advance.status === 'ACTIVE' && (
                                            <button
                                                className="text-sm text-red-600"
                                                onClick={() =>
                                                    router.post(
                                                        route(
                                                            'cash-advances.cancel',
                                                            advance.id,
                                                        ),
                                                    )
                                                }
                                            >
                                                Batalkan
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <form
                    onSubmit={submit}
                    className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                >
                    <h3 className="font-semibold text-slate-800">
                        Tambah Kasbon
                    </h3>
                    <select
                        className="input"
                        value={form.data.employee_id}
                        onChange={(e) =>
                            form.setData('employee_id', e.target.value)
                        }
                    >
                        {employees.map((employee) => (
                            <option key={employee.id} value={employee.id}>
                                {employee.name} · {rupiah(employee.base_salary)}
                            </option>
                        ))}
                    </select>
                    <input
                        className="input"
                        type="number"
                        placeholder="Pokok pinjaman"
                        value={form.data.principal_amount}
                        onChange={(e) =>
                            form.setData('principal_amount', e.target.value)
                        }
                    />
                    <select
                        className="input"
                        value={form.data.payment_method}
                        onChange={(e) =>
                            form.setData('payment_method', e.target.value)
                        }
                    >
                        <option value="CICIL">CICIL</option>
                        <option value="LUNAS">LUNAS</option>
                    </select>
                    {form.data.payment_method === 'CICIL' && (
                        <input
                            className="input"
                            type="number"
                            placeholder="Cicilan per periode"
                            value={form.data.installment_amount}
                            onChange={(e) =>
                                form.setData(
                                    'installment_amount',
                                    e.target.value,
                                )
                            }
                        />
                    )}
                    <input
                        className="input"
                        type="date"
                        value={form.data.started_at}
                        onChange={(e) =>
                            form.setData('started_at', e.target.value)
                        }
                    />
                    <input
                        className="input"
                        placeholder="Catatan"
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                    />
                    <button
                        className="btn-primary w-full"
                        disabled={form.processing}
                    >
                        Simpan Kasbon
                    </button>
                    {Object.values(form.errors).map((error) => (
                        <p key={error} className="text-xs text-red-600">
                            {error}
                        </p>
                    ))}
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
