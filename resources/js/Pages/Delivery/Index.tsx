import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Customer = { id: number; name: string };
type Warehouse = { id: number; name: string };
type Item = { id: number; sku: string; name: string };
type Delivery = {
    id: number;
    number: string;
    customer?: string;
    warehouse?: string;
    date: string;
    status: string;
    items: { name?: string; sku?: string; size?: string; qty: number }[];
};

export default function DeliveryIndex({
    deliveries,
    customers,
    warehouses,
    items,
    canCreate,
}: {
    deliveries: Delivery[];
    customers: Customer[];
    warehouses: Warehouse[];
    items: Item[];
    canCreate: boolean;
}) {
    const form = useForm({
        customer_id: String(customers[0]?.id ?? ''),
        warehouse_id: String(warehouses[0]?.id ?? ''),
        delivery_date: today(),
        destination_address: '',
        expedition_name: '',
        vehicle_plate_number: '',
        driver_name: '',
        items: [{ item_id: '', size: 'M', qty: '' }],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('delivery.store'), {
            onSuccess: () =>
                form.setData('items', [{ item_id: '', size: 'M', qty: '' }]),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Pengiriman Barang Jadi
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Surat Jalan, status logistik, dan retur pelanggan.
                    </p>
                </div>
            }
        >
            <Head title="Pengiriman" />

            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
                <div className="space-y-3">
                    {deliveries.map((delivery) => (
                        <section
                            key={delivery.id}
                            className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono text-xs text-slate-500">
                                        {delivery.number}
                                    </p>
                                    <p className="font-semibold text-slate-800">
                                        {delivery.customer}
                                    </p>
                                    <p className="text-sm text-slate-500">
                                        {delivery.warehouse} · {delivery.date}
                                    </p>
                                </div>
                                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                                    {delivery.status}
                                </span>
                                <a
                                    href={route('delivery.pdf', delivery.id)}
                                    className="text-xs text-indigo-600"
                                >
                                    PDF
                                </a>
                            </div>
                            <div className="mt-2 text-xs text-slate-600">
                                {delivery.items.map((item, index) => (
                                    <span key={index} className="me-3">
                                        {item.sku} {item.size} × {item.qty}
                                    </span>
                                ))}
                            </div>
                            <div className="mt-3 flex gap-2">
                                {['IN_TRANSIT', 'DELIVERED', 'RETURNED'].map(
                                    (status) => (
                                        <button
                                            key={status}
                                            className="btn-secondary text-xs"
                                            onClick={() =>
                                                router.post(
                                                    route(
                                                        'delivery.status',
                                                        delivery.id,
                                                    ),
                                                    { status },
                                                )
                                            }
                                        >
                                            {status}
                                        </button>
                                    ),
                                )}
                            </div>
                        </section>
                    ))}
                    {deliveries.length === 0 && (
                        <div className="rounded-xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">
                            Belum ada pengiriman.
                        </div>
                    )}
                </div>

                {canCreate && (
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                    >
                        <h3 className="font-semibold text-slate-800">
                            Buat Surat Jalan
                        </h3>
                        <select
                            className="input"
                            value={form.data.customer_id}
                            onChange={(e) =>
                                form.setData('customer_id', e.target.value)
                            }
                        >
                            {customers.map((customer) => (
                                <option key={customer.id} value={customer.id}>
                                    {customer.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={form.data.warehouse_id}
                            onChange={(e) =>
                                form.setData('warehouse_id', e.target.value)
                            }
                        >
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                        <input
                            type="date"
                            className="input"
                            value={form.data.delivery_date}
                            onChange={(e) =>
                                form.setData('delivery_date', e.target.value)
                            }
                        />
                        <textarea
                            className="input"
                            rows={2}
                            placeholder="Alamat tujuan"
                            value={form.data.destination_address}
                            onChange={(e) =>
                                form.setData(
                                    'destination_address',
                                    e.target.value,
                                )
                            }
                        />
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                className="input"
                                placeholder="Ekspedisi"
                                value={form.data.expedition_name}
                                onChange={(e) =>
                                    form.setData(
                                        'expedition_name',
                                        e.target.value,
                                    )
                                }
                            />
                            <input
                                className="input"
                                placeholder="No. polisi"
                                value={form.data.vehicle_plate_number}
                                onChange={(e) =>
                                    form.setData(
                                        'vehicle_plate_number',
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
                                    placeholder="Qty"
                                    value={line.qty}
                                    onChange={(e) => {
                                        const next = form.data.items.map(
                                            (row, i) =>
                                                i === index
                                                    ? {
                                                          ...row,
                                                          qty: e.target.value,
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
                                    { item_id: '', size: 'M', qty: '' },
                                ])
                            }
                        >
                            + Tambah Baris
                        </button>
                        <button
                            className="btn-primary w-full"
                            disabled={form.processing}
                        >
                            Terbitkan Surat Jalan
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
