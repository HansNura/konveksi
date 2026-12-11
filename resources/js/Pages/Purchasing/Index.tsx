import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Vendor = { id: number; name: string };
type Warehouse = { id: number; name: string };
type Item = { id: number; sku: string; name: string; base_unit: string };
type OrderItem = {
    id: number;
    name?: string;
    sku?: string;
    unit_name: string;
    ordered_qty: number;
    received_qty: number;
    conversion_ratio: number;
    unit_price: number;
};
type Order = {
    id: number;
    number: string;
    vendor?: string;
    warehouse?: string;
    order_date: string;
    status: string;
    total_amount: number;
    items: OrderItem[];
};
type Receipt = {
    id: number;
    gr_number: string;
    purchase_order?: { po_number: string };
    warehouse?: { name: string };
};

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

export default function PurchasingIndex({
    orders,
    vendors,
    warehouses,
    items,
    receipts,
    canCreate,
    canApprove,
    canReceive,
}: {
    orders: Order[];
    vendors: Vendor[];
    warehouses: Warehouse[];
    items: Item[];
    receipts: Receipt[];
    canCreate: boolean;
    canApprove: boolean;
    canReceive: boolean;
}) {
    const [receiveWarehouse, setReceiveWarehouse] = useState(
        String(warehouses[0]?.id ?? ''),
    );
    const form = useForm({
        vendor_id: String(vendors[0]?.id ?? ''),
        warehouse_id: String(warehouses[0]?.id ?? ''),
        order_date: today(),
        expected_delivery_date: '',
        notes: '',
        items: [
            {
                item_id: '',
                unit_name: 'METER',
                conversion_ratio: '1',
                qty: '',
                unit_price: '',
            },
        ],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('purchasing.store'), {
            onSuccess: () =>
                form.setData('items', [
                    {
                        item_id: '',
                        unit_name: 'METER',
                        conversion_ratio: '1',
                        qty: '',
                        unit_price: '',
                    },
                ]),
        });
    };

    const updateLine = (index: number, key: string, value: string) => {
        const next = form.data.items.map((line, i) =>
            i === index ? { ...line, [key]: value } : line,
        );
        form.setData('items', next);
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Pengadaan
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        PO vendor dan penerimaan barang per gudang.
                    </p>
                </div>
            }
        >
            <Head title="Pengadaan" />

            <section className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">PO</th>
                            <th className="px-4 py-3">Vendor</th>
                            <th className="px-4 py-3">Gudang</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Total</th>
                            <th className="px-4 py-3">Progres</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {orders.map((order) => (
                            <tr key={order.id}>
                                <td className="px-4 py-3 font-mono text-xs">
                                    {order.number}
                                    <p className="text-slate-500">
                                        {order.order_date}
                                    </p>
                                    <a
                                        href={route('purchasing.pdf', order.id)}
                                        className="text-indigo-600"
                                    >
                                        PDF
                                    </a>
                                </td>
                                <td className="px-4 py-3">{order.vendor}</td>
                                <td className="px-4 py-3">
                                    {order.warehouse ?? '-'}
                                </td>
                                <td className="px-4 py-3">
                                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    {rupiah(order.total_amount)}
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-500">
                                    {order.items.map((item) => (
                                        <div key={item.id}>
                                            {item.sku}: {item.received_qty}/
                                            {item.ordered_qty} {item.unit_name}
                                        </div>
                                    ))}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <div className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    <h3 className="font-semibold text-slate-800">Buat PO</h3>
                    {canCreate ? (
                        <form onSubmit={submit} className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <select
                                    className="input"
                                    value={form.data.vendor_id}
                                    onChange={(e) =>
                                        form.setData(
                                            'vendor_id',
                                            e.target.value,
                                        )
                                    }
                                >
                                    {vendors.map((vendor) => (
                                        <option
                                            key={vendor.id}
                                            value={vendor.id}
                                        >
                                            {vendor.name}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    className="input"
                                    value={form.data.warehouse_id}
                                    onChange={(e) =>
                                        form.setData(
                                            'warehouse_id',
                                            e.target.value,
                                        )
                                    }
                                >
                                    {warehouses.map((warehouse) => (
                                        <option
                                            key={warehouse.id}
                                            value={warehouse.id}
                                        >
                                            {warehouse.name}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="date"
                                    className="input"
                                    value={form.data.order_date}
                                    onChange={(e) =>
                                        form.setData(
                                            'order_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                <input
                                    type="date"
                                    className="input"
                                    value={form.data.expected_delivery_date}
                                    onChange={(e) =>
                                        form.setData(
                                            'expected_delivery_date',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            {form.data.items.map((line, index) => (
                                <div
                                    key={index}
                                    className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3"
                                >
                                    <select
                                        className="input"
                                        value={line.item_id}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'item_id',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="">Pilih barang</option>
                                        {items.map((item) => (
                                            <option
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {item.name} ({item.sku})
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        className="input"
                                        placeholder="Satuan (ROLL)"
                                        value={line.unit_name}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'unit_name',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <input
                                        className="input"
                                        type="number"
                                        placeholder="Rasio"
                                        value={line.conversion_ratio}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'conversion_ratio',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <input
                                        className="input"
                                        type="number"
                                        placeholder="Qty"
                                        value={line.qty}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'qty',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <input
                                        className="input"
                                        type="number"
                                        placeholder="Harga satuan"
                                        value={line.unit_price}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'unit_price',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={() =>
                                            form.setData(
                                                'items',
                                                form.data.items.filter(
                                                    (_, i) => i !== index,
                                                ),
                                            )
                                        }
                                    >
                                        Hapus Baris
                                    </button>
                                </div>
                            ))}
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() =>
                                    form.setData('items', [
                                        ...form.data.items,
                                        {
                                            item_id: '',
                                            unit_name: 'METER',
                                            conversion_ratio: '1',
                                            qty: '',
                                            unit_price: '',
                                        },
                                    ])
                                }
                            >
                                + Tambah Baris
                            </button>
                            <button
                                className="btn-primary w-full"
                                disabled={form.processing}
                            >
                                Simpan PO
                            </button>
                            {Object.values(form.errors).map((error) => (
                                <p key={error} className="text-xs text-red-600">
                                    {error}
                                </p>
                            ))}
                        </form>
                    ) : (
                        <p className="text-sm text-slate-500">
                            Hanya Admin dan Admin Gudang yang dapat membuat PO.
                        </p>
                    )}
                </div>

                <div className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    {canApprove &&
                        orders.some(
                            (order) => order.status === 'PENDING_APPROVAL',
                        ) && (
                            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                <h3 className="font-semibold text-amber-900">
                                    Menunggu Approval PO
                                </h3>
                                {orders
                                    .filter(
                                        (order) =>
                                            order.status === 'PENDING_APPROVAL',
                                    )
                                    .map((order) => (
                                        <div
                                            key={order.id}
                                            className="rounded-lg bg-white p-2 text-sm"
                                        >
                                            <p className="font-mono text-xs">
                                                {order.number}
                                            </p>
                                            <p className="text-slate-600">
                                                {order.vendor} ·{' '}
                                                {rupiah(order.total_amount)}
                                            </p>
                                            <div className="mt-2 flex gap-2">
                                                <button
                                                    className="btn-primary"
                                                    onClick={() =>
                                                        router.post(
                                                            route(
                                                                'purchasing.approve',
                                                                order.id,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    Setujui
                                                </button>
                                                <button
                                                    className="btn-secondary text-red-600"
                                                    onClick={() => {
                                                        const reason =
                                                            prompt(
                                                                'Alasan penolakan:',
                                                            );
                                                        if (reason)
                                                            router.post(
                                                                route(
                                                                    'purchasing.reject',
                                                                    order.id,
                                                                ),
                                                                { reason },
                                                            );
                                                    }}
                                                >
                                                    Tolak
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        )}
                    {canReceive && (
                        <>
                            <h3 className="font-semibold text-slate-800">
                                Penerimaan Barang
                            </h3>
                            <label className="block text-sm">
                                <span className="mb-1 block font-medium text-slate-600">
                                    Gudang Tujuan
                                </span>
                                <select
                                    className="input"
                                    value={receiveWarehouse}
                                    onChange={(e) =>
                                        setReceiveWarehouse(e.target.value)
                                    }
                                >
                                    {warehouses.map((warehouse) => (
                                        <option
                                            key={warehouse.id}
                                            value={warehouse.id}
                                        >
                                            {warehouse.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <div className="space-y-2">
                                {orders
                                    .filter(
                                        (order) =>
                                            ![
                                                'COMPLETED',
                                                'CANCELLED',
                                                'PENDING_APPROVAL',
                                                'REJECTED',
                                            ].includes(order.status),
                                    )
                                    .map((order) => (
                                        <div
                                            key={order.id}
                                            className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm"
                                        >
                                            <div>
                                                <p className="font-mono text-xs">
                                                    {order.number}
                                                </p>
                                                <p className="text-slate-500">
                                                    {order.vendor}
                                                </p>
                                            </div>
                                            <button
                                                className="btn-primary"
                                                onClick={() =>
                                                    router.post(
                                                        route(
                                                            'purchasing.receive',
                                                            order.id,
                                                        ),
                                                        {
                                                            warehouse_id:
                                                                receiveWarehouse,
                                                            receipt_date:
                                                                today(),
                                                        },
                                                    )
                                                }
                                            >
                                                Terima Semua
                                            </button>
                                        </div>
                                    ))}
                            </div>
                            <div>
                                <h4 className="mb-2 text-sm font-medium text-slate-600">
                                    Penerimaan Terakhir
                                </h4>
                                {receipts.map((receipt) => (
                                    <p
                                        key={receipt.id}
                                        className="text-xs text-slate-500"
                                    >
                                        {receipt.gr_number} ·{' '}
                                        {receipt.purchase_order?.po_number} ·{' '}
                                        {receipt.warehouse?.name}
                                    </p>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
