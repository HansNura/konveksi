import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Warehouse = {
    id: number;
    code: string;
    name: string;
    warehouse_type: string;
};
type Category = { id: number; code: string; name: string };
type Stock = { warehouse_id: number; warehouse: string; qty: number };
type Item = {
    id: number;
    sku: string;
    name: string;
    category: string;
    base_unit: string;
    reorder_point: number;
    stocks: Stock[];
};
type Transfer = {
    id: number;
    transfer_number: string;
    from_warehouse: string;
    to_warehouse: string;
    transfer_date: string;
};
type LedgerRow = {
    id: number;
    item: string;
    warehouse: string;
    type: string;
    reference: string;
    qty_in: number;
    qty_out: number;
    created_at: string;
};

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function InventoryIndex({
    warehouses,
    categories,
    items,
    transfers,
    canManage,
    canVoid,
    ledger,
}: {
    warehouses: Warehouse[];
    categories: Category[];
    items: Item[];
    transfers: Transfer[];
    canManage: boolean;
    canVoid: boolean;
    ledger: LedgerRow[];
}) {
    const itemForm = useForm({
        sku: '',
        name: '',
        category_id: String(categories[0]?.id ?? ''),
        base_unit: 'METER',
        purchase_unit: 'ROLL',
        conversion_ratio: '100',
        last_purchase_price: '',
        reorder_point: '50',
        initial_qty: '0',
        warehouse_id: String(warehouses[0]?.id ?? ''),
    });

    const transferForm = useForm({
        from_warehouse_id: String(warehouses[0]?.id ?? ''),
        to_warehouse_id: String(warehouses[1]?.id ?? ''),
        transfer_date: today(),
        items: [{ item_id: '', qty: '' }],
        notes: '',
    });

    const submitItem = (event: FormEvent) => {
        event.preventDefault();
        itemForm.post(route('inventory.items.store'), {
            onSuccess: () =>
                itemForm.reset('sku', 'name', 'last_purchase_price'),
        });
    };

    const submitTransfer = (event: FormEvent) => {
        event.preventDefault();
        transferForm.post(route('inventory.transfer'), {
            preserveScroll: true,
            onSuccess: () =>
                transferForm.setData('items', [{ item_id: '', qty: '' }]),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Inventori
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tiga gudang, saldo per gudang, dan transfer stok.
                    </p>
                </div>
            }
        >
            <Head title="Inventori" />

            <section className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">SKU / Barang</th>
                            <th className="px-4 py-3">Kategori</th>
                            {warehouses.map((warehouse) => (
                                <th key={warehouse.id} className="px-4 py-3">
                                    {warehouse.name}
                                </th>
                            ))}
                            <th className="px-4 py-3">Reorder</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {items.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3">
                                    <p className="font-medium text-slate-800">
                                        {item.name}
                                    </p>
                                    <p className="font-mono text-xs text-slate-500">
                                        {item.sku}
                                    </p>
                                </td>
                                <td className="px-4 py-3">{item.category}</td>
                                {warehouses.map((warehouse) => {
                                    const stock = item.stocks.find(
                                        (row) =>
                                            row.warehouse_id === warehouse.id,
                                    );
                                    return (
                                        <td
                                            key={warehouse.id}
                                            className="px-4 py-3"
                                        >
                                            <span
                                                className={
                                                    stock &&
                                                    stock.qty <=
                                                        item.reorder_point
                                                        ? 'font-medium text-amber-600'
                                                        : ''
                                                }
                                            >
                                                {number(stock?.qty ?? 0)}{' '}
                                                {item.base_unit}
                                            </span>
                                        </td>
                                    );
                                })}
                                <td className="px-4 py-3">
                                    {number(item.reorder_point)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            {canManage && (
                <div className="mt-6 grid gap-6 xl:grid-cols-2">
                    <form
                        onSubmit={submitItem}
                        className="grid gap-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2"
                    >
                        <h3 className="font-semibold text-slate-800 sm:col-span-2">
                            Tambah Barang
                        </h3>
                        <input
                            className="input"
                            placeholder="SKU"
                            value={itemForm.data.sku}
                            onChange={(e) =>
                                itemForm.setData('sku', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Nama barang"
                            value={itemForm.data.name}
                            onChange={(e) =>
                                itemForm.setData('name', e.target.value)
                            }
                        />
                        <select
                            className="input"
                            value={itemForm.data.category_id}
                            onChange={(e) =>
                                itemForm.setData('category_id', e.target.value)
                            }
                        >
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="input"
                            value={itemForm.data.base_unit}
                            onChange={(e) =>
                                itemForm.setData('base_unit', e.target.value)
                            }
                        >
                            {['METER', 'PCS', 'BUAH', 'KG', 'PACK'].map(
                                (unit) => (
                                    <option key={unit} value={unit}>
                                        {unit}
                                    </option>
                                ),
                            )}
                        </select>
                        <input
                            className="input"
                            placeholder="Satuan beli (ROLL)"
                            value={itemForm.data.purchase_unit}
                            onChange={(e) =>
                                itemForm.setData(
                                    'purchase_unit',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="number"
                            placeholder="Rasio konversi"
                            value={itemForm.data.conversion_ratio}
                            onChange={(e) =>
                                itemForm.setData(
                                    'conversion_ratio',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="number"
                            placeholder="Harga beli"
                            value={itemForm.data.last_purchase_price}
                            onChange={(e) =>
                                itemForm.setData(
                                    'last_purchase_price',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="number"
                            placeholder="Reorder point"
                            value={itemForm.data.reorder_point}
                            onChange={(e) =>
                                itemForm.setData(
                                    'reorder_point',
                                    e.target.value,
                                )
                            }
                        />
                        <select
                            className="input"
                            value={itemForm.data.warehouse_id}
                            onChange={(e) =>
                                itemForm.setData('warehouse_id', e.target.value)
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
                            placeholder="Qty awal"
                            value={itemForm.data.initial_qty}
                            onChange={(e) =>
                                itemForm.setData('initial_qty', e.target.value)
                            }
                        />
                        <button
                            className="btn-primary sm:col-span-2"
                            disabled={itemForm.processing}
                        >
                            Simpan Barang
                        </button>
                        {Object.values(itemForm.errors).map((error) => (
                            <p
                                key={error}
                                className="text-xs text-red-600 sm:col-span-2"
                            >
                                {error}
                            </p>
                        ))}
                    </form>

                    <form
                        onSubmit={submitTransfer}
                        className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                    >
                        <h3 className="font-semibold text-slate-800">
                            Transfer Stok
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <select
                                className="input"
                                value={transferForm.data.from_warehouse_id}
                                onChange={(e) =>
                                    transferForm.setData(
                                        'from_warehouse_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                    >
                                        Dari: {warehouse.name}
                                    </option>
                                ))}
                            </select>
                            <select
                                className="input"
                                value={transferForm.data.to_warehouse_id}
                                onChange={(e) =>
                                    transferForm.setData(
                                        'to_warehouse_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                    >
                                        Ke: {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <input
                            type="date"
                            className="input"
                            value={transferForm.data.transfer_date}
                            onChange={(e) =>
                                transferForm.setData(
                                    'transfer_date',
                                    e.target.value,
                                )
                            }
                        />
                        <select
                            className="input"
                            value={transferForm.data.items[0].item_id}
                            onChange={(e) =>
                                transferForm.setData('items', [
                                    {
                                        item_id: e.target.value,
                                        qty: transferForm.data.items[0].qty,
                                    },
                                ])
                            }
                        >
                            <option value="">Pilih barang</option>
                            {items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name} ({item.sku})
                                </option>
                            ))}
                        </select>
                        <input
                            type="number"
                            step="0.01"
                            className="input"
                            placeholder="Qty"
                            value={transferForm.data.items[0].qty}
                            onChange={(e) =>
                                transferForm.setData('items', [
                                    {
                                        item_id:
                                            transferForm.data.items[0].item_id,
                                        qty: e.target.value,
                                    },
                                ])
                            }
                        />
                        <input
                            className="input"
                            placeholder="Catatan"
                            value={transferForm.data.notes}
                            onChange={(e) =>
                                transferForm.setData('notes', e.target.value)
                            }
                        />
                        <button
                            className="btn-primary w-full"
                            disabled={transferForm.processing}
                        >
                            Simpan Transfer
                        </button>
                        {Object.values(transferForm.errors).map((error) => (
                            <p key={error} className="text-xs text-red-600">
                                {error}
                            </p>
                        ))}
                    </form>
                </div>
            )}

            <section className="mt-6 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h3 className="mb-3 font-semibold text-slate-800">
                    Transfer Terakhir
                </h3>
                {transfers.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Belum ada transfer.
                    </p>
                ) : (
                    <ul className="divide-y divide-slate-100 text-sm">
                        {transfers.map((transfer) => (
                            <li
                                key={transfer.id}
                                className="flex justify-between py-2"
                            >
                                <span className="font-mono text-xs">
                                    {transfer.transfer_number}
                                </span>
                                <span>
                                    {transfer.from_warehouse} →{' '}
                                    {transfer.to_warehouse}
                                </span>
                                <span className="text-slate-500">
                                    {transfer.transfer_date}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="mt-6 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h3 className="mb-3 font-semibold text-slate-800">
                    Ledger Terakhir
                </h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="text-left text-xs uppercase text-slate-500">
                            <tr>
                                <th className="py-2 pe-3">Waktu</th>
                                <th className="py-2 pe-3">Item</th>
                                <th className="py-2 pe-3">Gudang</th>
                                <th className="py-2 pe-3">Tipe</th>
                                <th className="py-2 pe-3">Ref</th>
                                <th className="py-2 pe-3">In</th>
                                <th className="py-2 pe-3">Out</th>
                                <th className="py-2" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {ledger.map((row) => (
                                <tr key={row.id}>
                                    <td className="py-2 pe-3 text-xs">
                                        {row.created_at}
                                    </td>
                                    <td className="py-2 pe-3">{row.item}</td>
                                    <td className="py-2 pe-3">
                                        {row.warehouse}
                                    </td>
                                    <td className="py-2 pe-3">{row.type}</td>
                                    <td className="py-2 pe-3 font-mono text-xs">
                                        {row.reference}
                                    </td>
                                    <td className="py-2 pe-3">
                                        {number(row.qty_in)}
                                    </td>
                                    <td className="py-2 pe-3">
                                        {number(row.qty_out)}
                                    </td>
                                    <td className="py-2 text-right">
                                        {canVoid &&
                                            row.type !== 'VOID_REVERSAL' && (
                                                <button
                                                    className="text-xs font-medium text-red-600"
                                                    onClick={() => {
                                                        const reason =
                                                            prompt(
                                                                'Alasan void:',
                                                            );
                                                        if (reason) {
                                                            router.post(
                                                                route(
                                                                    'inventory.void',
                                                                    row.id,
                                                                ),
                                                                { reason },
                                                            );
                                                        }
                                                    }}
                                                >
                                                    Void
                                                </button>
                                            )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </AuthenticatedLayout>
    );
}
