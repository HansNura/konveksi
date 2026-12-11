import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Warehouse = { id: number; name: string };
type Item = {
    id: number;
    name: string;
    sku: string;
    base_unit: string;
    stocks: { warehouse_id: number; qty: number }[];
    reorder_point: number;
};
type Opname = {
    id: number;
    number: string;
    warehouse?: string;
    date: string;
    status: string;
    valuation: number;
    items: {
        name?: string;
        sku?: string;
        system: number;
        physical: number;
        difference: number;
        reason: string;
    }[];
};

export default function OpnameIndex({
    warehouses,
    items,
    opnames,
    canApprove,
    canCreate,
}: {
    warehouses: Warehouse[];
    items: Item[];
    opnames: Opname[];
    canApprove: boolean;
    canCreate: boolean;
}) {
    const [warehouseId, setWarehouseId] = useState(
        String(warehouses[0]?.id ?? ''),
    );
    const [physical, setPhysical] = useState<Record<number, string>>({});
    const [reasons, setReasons] = useState<Record<number, string>>({});
    const [date, setDate] = useState(today());

    const stockFor = (item: Item) =>
        item.stocks.find((stock) => stock.warehouse_id === Number(warehouseId))
            ?.qty ?? 0;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const rows = Object.entries(physical)
            .filter(([, value]) => value !== '')
            .map(([id, value]) => ({
                item_id: Number(id),
                physical_stock_qty: value,
                reason: reasons[Number(id)] ?? 'KOREKSI',
            }));

        if (rows.length === 0) {
            alert('Isi minimal satu stok fisik.');
            return;
        }

        router.post(route('opname.store'), {
            warehouse_id: warehouseId,
            opname_date: date,
            items: rows,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Stock Opname
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Blind count per gudang; approval Direksi menerapkan
                        delta.
                    </p>
                </div>
            }
        >
            <Head title="Stock Opname" />

            {canCreate && (
                <form
                    onSubmit={submit}
                    className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                >
                    <div className="mb-4 flex flex-wrap gap-3">
                        <select
                            className="input max-w-[220px]"
                            value={warehouseId}
                            onChange={(e) => {
                                setWarehouseId(e.target.value);
                                setPhysical({});
                            }}
                        >
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                        <input
                            type="date"
                            className="input max-w-[180px]"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                        />
                        <button className="btn-primary">Ajukan Opname</button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="text-left text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="py-2 pe-3">SKU</th>
                                    <th className="py-2 pe-3">Barang</th>
                                    <th className="py-2 pe-3">Stok Sistem</th>
                                    <th className="py-2 pe-3">Fisik</th>
                                    <th className="py-2">Alasan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td className="py-2 pe-3 font-mono text-xs">
                                            {item.sku}
                                        </td>
                                        <td className="py-2 pe-3">
                                            {item.name}
                                        </td>
                                        <td className="py-2 pe-3">
                                            {stockFor(item)} {item.base_unit}
                                        </td>
                                        <td className="py-2 pe-3">
                                            <input
                                                className="input max-w-[120px]"
                                                type="number"
                                                step="0.01"
                                                value={physical[item.id] ?? ''}
                                                onChange={(e) =>
                                                    setPhysical({
                                                        ...physical,
                                                        [item.id]:
                                                            e.target.value,
                                                    })
                                                }
                                            />
                                        </td>
                                        <td className="py-2">
                                            <select
                                                className="input max-w-[160px]"
                                                value={
                                                    reasons[item.id] ??
                                                    'KOREKSI'
                                                }
                                                onChange={(e) =>
                                                    setReasons({
                                                        ...reasons,
                                                        [item.id]:
                                                            e.target.value,
                                                    })
                                                }
                                            >
                                                <option value="KOREKSI">
                                                    Koreksi Hitung
                                                </option>
                                                <option value="SUSUT">
                                                    Susut
                                                </option>
                                                <option value="CACAT">
                                                    Cacat
                                                </option>
                                                <option value="RUSAK">
                                                    Rusak
                                                </option>
                                                <option value="HILANG">
                                                    Hilang
                                                </option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </form>
            )}

            <div className="mt-6 space-y-3">
                {opnames.map((opname) => (
                    <section
                        key={opname.id}
                        className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="font-mono text-xs text-slate-500">
                                    {opname.number}
                                </p>
                                <p className="font-semibold text-slate-800">
                                    {opname.warehouse} · {opname.date}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                                    {opname.status}
                                </span>
                                {canApprove &&
                                    opname.status === 'WAITING_APPROVAL' && (
                                        <>
                                            <button
                                                className="btn-primary"
                                                onClick={() =>
                                                    router.post(
                                                        route(
                                                            'opname.approve',
                                                            opname.id,
                                                        ),
                                                    )
                                                }
                                            >
                                                Setujui
                                            </button>
                                            <button
                                                className="btn-secondary text-red-600"
                                                onClick={() => {
                                                    const note =
                                                        prompt(
                                                            'Alasan penolakan:',
                                                        );
                                                    if (note) {
                                                        router.post(
                                                            route(
                                                                'opname.reject',
                                                                opname.id,
                                                            ),
                                                            {
                                                                rejection_notes:
                                                                    note,
                                                            },
                                                        );
                                                    }
                                                }}
                                            >
                                                Tolak
                                            </button>
                                        </>
                                    )}
                            </div>
                        </div>
                        <div className="mt-2 text-xs text-slate-500">
                            {opname.items.map((item, index) => (
                                <div key={index}>
                                    {item.sku}: sistem {item.system} → fisik{' '}
                                    {item.physical} ({item.difference}) ·{' '}
                                    {item.reason}
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </AuthenticatedLayout>
    );
}
