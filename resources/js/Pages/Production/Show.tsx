import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Item = { id: number; sku: string; name: string };
type Warehouse = { id: number; name: string; warehouse_type: string };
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
    materials: {
        name?: string;
        warehouse?: string;
        qty: number;
        issued_at: string;
    }[];
    returns: {
        name?: string;
        warehouse?: string;
        qty: number;
        condition: string;
    }[];
};

export default function ProductionShow({
    spk,
    items,
    warehouses,
    canIssue,
    canOutput,
    canReturn,
    canClose,
}: {
    spk: Spk;
    items: Item[];
    warehouses: Warehouse[];
    canIssue: boolean;
    canOutput: boolean;
    canReturn: boolean;
    canClose: boolean;
}) {
    const kainWarehouse =
        warehouses.find((w) => w.warehouse_type === 'KAIN') ?? warehouses[0];
    const jadiWarehouse =
        warehouses.find((w) => w.warehouse_type === 'BARANG_JADI') ??
        warehouses[0];

    const materialForm = useForm({
        item_id: String(items[0]?.id ?? ''),
        warehouse_id: String(kainWarehouse?.id ?? ''),
        qty: '',
    });
    const outputForm = useForm({
        spk_item_id: String(spk.items[0]?.id ?? ''),
        warehouse_id: String(jadiWarehouse?.id ?? ''),
        operation: 'JAHIT',
        qty_good: '',
        qty_reject: '0',
    });
    const returnForm = useForm({
        item_id: String(items[0]?.id ?? ''),
        warehouse_id: String(kainWarehouse?.id ?? ''),
        qty: '',
        condition: 'BAIK',
    });

    const submitMaterial = (event: FormEvent) => {
        event.preventDefault();
        materialForm.post(route('spk.material', spk.id), {
            preserveScroll: true,
        });
    };
    const submitOutput = (event: FormEvent) => {
        event.preventDefault();
        outputForm.post(route('spk.output', spk.id), { preserveScroll: true });
    };
    const submitReturn = (event: FormEvent) => {
        event.preventDefault();
        returnForm.post(route('spk.return', spk.id), { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-slate-800">
                            {spk.number}
                        </h2>
                        <p className="text-sm text-slate-500">
                            {spk.model} · {spk.status}
                        </p>
                        <a
                            href={route('spk.pdf', spk.id)}
                            className="mt-1 inline-block text-xs text-indigo-600"
                        >
                            Cetak PDF
                        </a>
                    </div>
                    {spk.status !== 'CLOSED' && canClose && (
                        <button
                            className="btn-primary"
                            onClick={() => {
                                if (
                                    confirm(
                                        'Tutup SPK dan hitung rekonsiliasi?',
                                    )
                                ) {
                                    router.post(route('spk.close', spk.id));
                                }
                            }}
                        >
                            Tutup SPK
                        </button>
                    )}
                </div>
            }
        >
            <Head title={`SPK ${spk.number}`} />

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    <h3 className="mb-3 font-semibold text-slate-800">
                        Target & Hasil per Ukuran
                    </h3>
                    <table className="min-w-full text-sm">
                        <thead className="text-left text-xs uppercase text-slate-500">
                            <tr>
                                <th className="py-2">SKU</th>
                                <th className="py-2">Size</th>
                                <th className="py-2">Target</th>
                                <th className="py-2">Good</th>
                                <th className="py-2">Reject</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {spk.items.map((item) => (
                                <tr key={item.id}>
                                    <td className="py-2">{item.name}</td>
                                    <td className="py-2">{item.size}</td>
                                    <td className="py-2">{item.target}</td>
                                    <td className="py-2 text-emerald-700">
                                        {item.good}
                                    </td>
                                    <td className="py-2 text-red-600">
                                        {item.reject}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div className="mt-3 text-sm text-slate-600">
                        Varians rekonsiliasi:{' '}
                        <span
                            className={
                                spk.variance === 0
                                    ? 'text-emerald-700'
                                    : 'font-semibold text-red-600'
                            }
                        >
                            {spk.variance}
                        </span>
                    </div>
                </section>

                <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    <h3 className="mb-3 font-semibold text-slate-800">
                        Kain Keluar & Retur
                    </h3>
                    <ul className="divide-y divide-slate-100 text-sm">
                        {spk.materials.map((material, index) => (
                            <li
                                key={index}
                                className="flex justify-between py-2"
                            >
                                <span>
                                    {material.name} · {material.warehouse}
                                </span>
                                <span className="font-medium">
                                    {material.qty}
                                </span>
                            </li>
                        ))}
                        {spk.returns.map((ret, index) => (
                            <li
                                key={`r-${index}`}
                                className="flex justify-between py-2 text-indigo-700"
                            >
                                <span>
                                    Retur {ret.name} ({ret.condition})
                                </span>
                                <span className="font-medium">{ret.qty}</span>
                            </li>
                        ))}
                        {spk.materials.length === 0 &&
                            spk.returns.length === 0 && (
                                <li className="py-2 text-slate-500">
                                    Belum ada mutasi kain.
                                </li>
                            )}
                    </ul>
                </section>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
                {canIssue && (
                    <form
                        onSubmit={submitMaterial}
                        className="space-y-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                    >
                        <h4 className="font-semibold text-slate-800">
                            Keluarkan Kain
                        </h4>
                        <select
                            className="input"
                            value={materialForm.data.item_id}
                            onChange={(e) =>
                                materialForm.setData('item_id', e.target.value)
                            }
                        >
                            {items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.sku} · {item.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={materialForm.data.warehouse_id}
                            onChange={(e) =>
                                materialForm.setData(
                                    'warehouse_id',
                                    e.target.value,
                                )
                            }
                        >
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                        <input
                            className="input"
                            type="number"
                            step="0.01"
                            placeholder="Qty (Meter)"
                            value={materialForm.data.qty}
                            onChange={(e) =>
                                materialForm.setData('qty', e.target.value)
                            }
                        />
                        <button
                            className="btn-primary w-full"
                            disabled={materialForm.processing}
                        >
                            Simpan Pengeluaran
                        </button>
                    </form>
                )}

                {canOutput && (
                    <form
                        onSubmit={submitOutput}
                        className="space-y-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                    >
                        <h4 className="font-semibold text-slate-800">
                            Catat Hasil Jahit
                        </h4>
                        <select
                            className="input"
                            value={outputForm.data.operation}
                            onChange={(e) =>
                                outputForm.setData('operation', e.target.value)
                            }
                        >
                            {['POTONG', 'JAHIT', 'FINISHING', 'QC'].map(
                                (operation) => (
                                    <option key={operation} value={operation}>
                                        {operation}
                                    </option>
                                ),
                            )}
                        </select>
                        <select
                            className="input"
                            value={outputForm.data.spk_item_id}
                            onChange={(e) =>
                                outputForm.setData(
                                    'spk_item_id',
                                    e.target.value,
                                )
                            }
                        >
                            {spk.items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name} · {item.size}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={outputForm.data.warehouse_id}
                            onChange={(e) =>
                                outputForm.setData(
                                    'warehouse_id',
                                    e.target.value,
                                )
                            }
                        >
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                className="input"
                                type="number"
                                placeholder="Good"
                                value={outputForm.data.qty_good}
                                onChange={(e) =>
                                    outputForm.setData(
                                        'qty_good',
                                        e.target.value,
                                    )
                                }
                            />
                            <input
                                className="input"
                                type="number"
                                placeholder="Reject"
                                value={outputForm.data.qty_reject}
                                onChange={(e) =>
                                    outputForm.setData(
                                        'qty_reject',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                        <button
                            className="btn-primary w-full"
                            disabled={outputForm.processing}
                        >
                            Simpan Hasil
                        </button>
                    </form>
                )}

                {canReturn && (
                    <form
                        onSubmit={submitReturn}
                        className="space-y-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                    >
                        <h4 className="font-semibold text-slate-800">
                            Retur Sisa Kain
                        </h4>
                        <select
                            className="input"
                            value={returnForm.data.item_id}
                            onChange={(e) =>
                                returnForm.setData('item_id', e.target.value)
                            }
                        >
                            {items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.sku} · {item.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={returnForm.data.warehouse_id}
                            onChange={(e) =>
                                returnForm.setData(
                                    'warehouse_id',
                                    e.target.value,
                                )
                            }
                        >
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                        <input
                            className="input"
                            type="number"
                            step="0.01"
                            placeholder="Qty"
                            value={returnForm.data.qty}
                            onChange={(e) =>
                                returnForm.setData('qty', e.target.value)
                            }
                        />
                        <select
                            className="input"
                            value={returnForm.data.condition}
                            onChange={(e) =>
                                returnForm.setData('condition', e.target.value)
                            }
                        >
                            <option value="BAIK">Baik</option>
                            <option value="CACAT">Cacat</option>
                        </select>
                        <button
                            className="btn-secondary w-full"
                            disabled={returnForm.processing}
                        >
                            Simpan Retur
                        </button>
                    </form>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
