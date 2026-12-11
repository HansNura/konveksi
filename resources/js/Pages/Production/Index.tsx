import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Employee = { id: number; full_name: string };
type Customer = { id: number; name: string };
type Item = { id: number; sku: string; name: string };
type Spk = {
    id: number;
    number: string;
    model: string;
    tailor?: string;
    customer?: string;
    issued_date: string;
    deadline_date?: string;
    status: string;
    variance: number;
    items: {
        id: number;
        name?: string;
        size: string;
        target: number;
        good: number;
        reject: number;
    }[];
    materials_total: number;
    returns_total: number;
    good_total: number;
    reject_total: number;
};

export default function ProductionIndex({
    spks,
    employees,
    customers,
    items,
    canCreate,
}: {
    spks: Spk[];
    employees: Employee[];
    customers: Customer[];
    items: Item[];
    canCreate: boolean;
}) {
    const form = useForm({
        model_name: '',
        tailor_employee_id: String(employees[0]?.id ?? ''),
        customer_id: '',
        issued_date: today(),
        deadline_date: '',
        items: [{ item_id: '', size: 'M', target_pcs: '' }],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('spk.store'), {
            onSuccess: () =>
                form.setData('items', [
                    { item_id: '', size: 'M', target_pcs: '' },
                ]),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Produksi (SPK)
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Perintah kerja, hasil jahit, retur, dan rekonsiliasi
                        kain.
                    </p>
                </div>
            }
        >
            <Head title="Produksi" />

            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
                <div className="space-y-3">
                    {spks.map((spk) => (
                        <Link
                            key={spk.id}
                            href={route('spk.show', spk.id)}
                            className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-indigo-300"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono text-xs text-slate-500">
                                        {spk.number}
                                    </p>
                                    <p className="font-semibold text-slate-800">
                                        {spk.model}
                                    </p>
                                    <p className="text-sm text-slate-500">
                                        {spk.tailor ?? '-'} · tenggat{' '}
                                        {spk.deadline_date ?? '-'}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                                        {spk.status}
                                    </span>
                                    {spk.variance !== 0 && (
                                        <p className="mt-1 text-xs font-medium text-red-600">
                                            Varians {spk.variance}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
                                <span>Kain keluar: {spk.materials_total}</span>
                                <span>Retur: {spk.returns_total}</span>
                                <span>Good: {spk.good_total}</span>
                                <span>Reject: {spk.reject_total}</span>
                            </div>
                        </Link>
                    ))}
                    {spks.length === 0 && (
                        <div className="rounded-xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">
                            Belum ada SPK.
                        </div>
                    )}
                </div>

                {canCreate && (
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                    >
                        <h3 className="font-semibold text-slate-800">
                            Terbitkan SPK
                        </h3>
                        <input
                            className="input"
                            placeholder="Model / Produk"
                            value={form.data.model_name}
                            onChange={(e) =>
                                form.setData('model_name', e.target.value)
                            }
                        />
                        <select
                            className="input"
                            value={form.data.tailor_employee_id}
                            onChange={(e) =>
                                form.setData(
                                    'tailor_employee_id',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="">Pilih penjahit/mandor</option>
                            {employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.full_name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={form.data.customer_id}
                            onChange={(e) =>
                                form.setData('customer_id', e.target.value)
                            }
                        >
                            <option value="">Tanpa pelanggan</option>
                            {customers.map((customer) => (
                                <option key={customer.id} value={customer.id}>
                                    {customer.name}
                                </option>
                            ))}
                        </select>
                        <div className="grid grid-cols-2 gap-3">
                            <input
                                type="date"
                                className="input"
                                value={form.data.issued_date}
                                onChange={(e) =>
                                    form.setData('issued_date', e.target.value)
                                }
                            />
                            <input
                                type="date"
                                className="input"
                                value={form.data.deadline_date}
                                onChange={(e) =>
                                    form.setData(
                                        'deadline_date',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                        {form.data.items.map((line, index) => (
                            <div
                                key={index}
                                className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3"
                            >
                                <select
                                    className="input"
                                    value={line.item_id}
                                    onChange={(e) => {
                                        const next = form.data.items.map(
                                            (row, i) =>
                                                i === index
                                                    ? {
                                                          ...row,
                                                          item_id:
                                                              e.target.value,
                                                      }
                                                    : row,
                                        );
                                        form.setData('items', next);
                                    }}
                                >
                                    <option value="">SKU</option>
                                    {items.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.sku}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    className="input"
                                    placeholder="Size"
                                    value={line.size}
                                    onChange={(e) => {
                                        const next = form.data.items.map(
                                            (row, i) =>
                                                i === index
                                                    ? {
                                                          ...row,
                                                          size: e.target.value,
                                                      }
                                                    : row,
                                        );
                                        form.setData('items', next);
                                    }}
                                />
                                <input
                                    className="input"
                                    type="number"
                                    placeholder="Target"
                                    value={line.target_pcs}
                                    onChange={(e) => {
                                        const next = form.data.items.map(
                                            (row, i) =>
                                                i === index
                                                    ? {
                                                          ...row,
                                                          target_pcs:
                                                              e.target.value,
                                                      }
                                                    : row,
                                        );
                                        form.setData('items', next);
                                    }}
                                />
                            </div>
                        ))}
                        <button
                            type="button"
                            className="btn-secondary w-full"
                            onClick={() =>
                                form.setData('items', [
                                    ...form.data.items,
                                    { item_id: '', size: 'M', target_pcs: '' },
                                ])
                            }
                        >
                            + Tambah Ukuran
                        </button>
                        <button
                            className="btn-primary w-full"
                            disabled={form.processing}
                        >
                            Terbitkan SPK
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
