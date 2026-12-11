import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Rate = {
    id: number;
    name: string;
    operation: string;
    item_id?: number;
    size?: string;
    rate_per_pcs: number;
    reject_deduction_rate: number;
    effective_date: string;
    is_active: boolean;
};
type Item = { id: number; sku: string; name: string };

export default function PieceRatesIndex({
    rates,
    items,
    operations,
    canManage,
}: {
    rates: Rate[];
    items: Item[];
    operations: string[];
    canManage: boolean;
}) {
    const [editing, setEditing] = useState<Rate | null>(null);
    const form = useForm({
        name: '',
        operation: operations[0] ?? 'JAHIT',
        item_id: '',
        size: '',
        rate_per_pcs: '',
        reject_deduction_rate: '0',
        effective_date: today(),
        is_active: true,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            form.put(route('piece-rates.update', editing.id), {
                onSuccess: () => {
                    setEditing(null);
                    form.reset();
                },
            });
        } else {
            form.post(route('piece-rates.store'), {
                onSuccess: () => form.reset('name', 'rate_per_pcs'),
            });
        }
    };

    const startEdit = (rate: Rate) => {
        setEditing(rate);
        form.setData({
            name: rate.name,
            operation: rate.operation,
            item_id: String(rate.item_id ?? ''),
            size: rate.size ?? '',
            rate_per_pcs: String(rate.rate_per_pcs),
            reject_deduction_rate: String(rate.reject_deduction_rate),
            effective_date: rate.effective_date,
            is_active: rate.is_active,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Tarif Borongan
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tarif per operasi, model, dan ukuran.
                    </p>
                </div>
            }
        >
            <Head title="Tarif Borongan" />
            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
                <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Nama</th>
                                <th className="px-4 py-3">Operasi</th>
                                <th className="px-4 py-3">Tarif</th>
                                <th className="px-4 py-3">Reject</th>
                                <th className="px-4 py-3">Efektif</th>
                                <th className="px-4 py-3" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rates.map((rate) => (
                                <tr key={rate.id}>
                                    <td className="px-4 py-3">{rate.name}</td>
                                    <td className="px-4 py-3">
                                        {rate.operation}
                                    </td>
                                    <td className="px-4 py-3">
                                        Rp{' '}
                                        {Number(
                                            rate.rate_per_pcs,
                                        ).toLocaleString('id-ID')}
                                    </td>
                                    <td className="px-4 py-3">
                                        Rp{' '}
                                        {Number(
                                            rate.reject_deduction_rate,
                                        ).toLocaleString('id-ID')}
                                    </td>
                                    <td className="px-4 py-3">
                                        {rate.effective_date}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {canManage && (
                                            <button
                                                className="text-sm text-indigo-600"
                                                onClick={() => startEdit(rate)}
                                            >
                                                Ubah
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {canManage && (
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                    >
                        <h3 className="font-semibold text-slate-800">
                            {editing ? 'Ubah Tarif' : 'Tambah Tarif'}
                        </h3>
                        <input
                            className="input"
                            placeholder="Nama tarif"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                        />
                        <select
                            className="input"
                            value={form.data.operation}
                            onChange={(e) =>
                                form.setData('operation', e.target.value)
                            }
                        >
                            {operations.map((operation) => (
                                <option key={operation} value={operation}>
                                    {operation}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={form.data.item_id}
                            onChange={(e) =>
                                form.setData('item_id', e.target.value)
                            }
                        >
                            <option value="">Semua model</option>
                            {items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.sku} · {item.name}
                                </option>
                            ))}
                        </select>
                        <input
                            className="input"
                            placeholder="Ukuran (opsional)"
                            value={form.data.size}
                            onChange={(e) =>
                                form.setData('size', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            type="number"
                            placeholder="Tarif per pcs"
                            value={form.data.rate_per_pcs}
                            onChange={(e) =>
                                form.setData('rate_per_pcs', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            type="number"
                            placeholder="Potongan reject"
                            value={form.data.reject_deduction_rate}
                            onChange={(e) =>
                                form.setData(
                                    'reject_deduction_rate',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="date"
                            value={form.data.effective_date}
                            onChange={(e) =>
                                form.setData('effective_date', e.target.value)
                            }
                        />
                        <button
                            className="btn-primary w-full"
                            disabled={form.processing}
                        >
                            {editing ? 'Simpan' : 'Tambah'}
                        </button>
                        {Object.values(form.errors).map((error) => (
                            <p key={error} className="text-xs text-red-600">
                                {error}
                            </p>
                        ))}
                    </form>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
