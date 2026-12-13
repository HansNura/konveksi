import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, useForm } from '@inertiajs/react';
import { ArrowLeftRight, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Warehouse = { id: number; code: string; name: string };
type Item = { id: number; sku: string; name: string };
type Transfer = {
    id: number;
    transfer_number: string;
    from_warehouse: string;
    to_warehouse: string;
    transfer_date: string;
};
type Lot = {
    id: number;
    item_id: number;
    warehouse_id: number;
    lot_number: string | null;
    color_lot: string | null;
    remaining_qty: number;
};

export default function InventoryTransfers({
    warehouses,
    items,
    transfers,
    lots,
    canManage,
}: {
    warehouses: Warehouse[];
    items: Item[];
    transfers: Transfer[];
    lots: Lot[];
    canManage: boolean;
}) {
    const [transferOpen, setTransferOpen] = useState(false);

    const transferForm = useForm({
        from_warehouse_id: String(warehouses[0]?.id ?? ''),
        to_warehouse_id: String(warehouses[1]?.id ?? ''),
        transfer_date: today(),
        items: [{ item_id: '', qty: '', lot_id: '' }],
        notes: '',
    });

    const closeTransferForm = () => {
        setTransferOpen(false);
        transferForm.reset();
    };

    const submitTransfer = (event: FormEvent) => {
        event.preventDefault();
        transferForm.post(route('inventory.transfer'), {
            preserveScroll: true,
            onSuccess: () => {
                setTransferOpen(false);
                transferForm.setData('items', [
                    { item_id: '', qty: '', lot_id: '' },
                ]);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Transfer Stok" />

            <PageHeader
                title="Transfer Stok"
                subtitle="Pindahkan saldo antar gudang dan tinjau transfer terakhir."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Transfer' }]}
                actions={
                    canManage && (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={() => setTransferOpen(true)}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Transfer Stok
                        </button>
                    )
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan inventori"
                    tabs={[
                        {
                            label: 'Stok',
                            href: route('inventory.index'),
                            active: !!route().current('inventory.index'),
                        },
                        {
                            label: 'Mutasi',
                            href: route('inventory.movements'),
                            active: !!route().current('inventory.movements'),
                        },
                        {
                            label: 'Transfer',
                            href: route('inventory.transfers'),
                            active: !!route().current('inventory.transfers'),
                        },
                    ]}
                />
            </div>

            <section className="card p-5 sm:p-6">
                <SectionHeader
                    title="Transfer Terakhir"
                    description={`${transfers.length} transfer terbaru antar gudang.`}
                />

                {transfers.length === 0 ? (
                    <EmptyState
                        icon={ArrowLeftRight}
                        title="Belum ada transfer"
                        description="Transfer stok antar gudang akan tercatat di sini."
                    />
                ) : (
                    <ul className="flex flex-col gap-2">
                        {transfers.map((transfer) => (
                            <li key={transfer.id} className="subcard p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="num t-strong font-mono text-[11px] font-semibold">
                                        {transfer.transfer_number}
                                    </span>
                                    <span className="num t-muted text-[11px]">
                                        {transfer.transfer_date}
                                    </span>
                                </div>
                                <p className="t-body mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                                    <span>{transfer.from_warehouse}</span>
                                    <ArrowLeftRight
                                        className="h-3 w-3 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{transfer.to_warehouse}</span>
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {canManage && (
                <FormDialog
                    open={transferOpen}
                    title="Transfer Stok"
                    description="Pindahkan saldo antar gudang."
                    submitLabel="Simpan Transfer"
                    processing={transferForm.processing}
                    onClose={closeTransferForm}
                    onSubmit={submitTransfer}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Dari gudang"
                            htmlFor="transfer-from"
                            error={transferForm.errors.from_warehouse_id}
                        >
                            <select
                                id="transfer-from"
                                className="select"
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
                                        {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Ke gudang"
                            htmlFor="transfer-to"
                            error={transferForm.errors.to_warehouse_id}
                        >
                            <select
                                id="transfer-to"
                                className="select"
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
                                        {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Tanggal transfer"
                            htmlFor="transfer-date"
                            className="sm:col-span-2"
                            error={transferForm.errors.transfer_date}
                        >
                            <input
                                id="transfer-date"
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
                        </Field>
                        <Field
                            label="Barang"
                            htmlFor="transfer-item"
                            className="sm:col-span-2"
                            error={transferForm.errors.items}
                        >
                            <select
                                id="transfer-item"
                                className="select"
                                value={transferForm.data.items[0].item_id}
                                onChange={(e) =>
                                    transferForm.setData('items', [
                                        {
                                            item_id: e.target.value,
                                            qty: transferForm.data.items[0].qty,
                                            lot_id: '',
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
                        </Field>
                        <Field
                            label="Qty"
                            htmlFor="transfer-qty"
                            className="sm:col-span-2"
                            hint="Dalam satuan dasar barang."
                        >
                            <input
                                id="transfer-qty"
                                type="number"
                                step="0.01"
                                className="input"
                                value={transferForm.data.items[0].qty}
                                onChange={(e) =>
                                    transferForm.setData('items', [
                                        {
                                            item_id:
                                                transferForm.data.items[0]
                                                    .item_id,
                                            qty: e.target.value,
                                            lot_id: transferForm.data.items[0]
                                                .lot_id,
                                        },
                                    ])
                                }
                            />
                        </Field>
                        <Field
                            label="Lot (opsional)"
                            htmlFor="transfer-lot"
                            error={transferForm.errors.items}
                        >
                            <select
                                id="transfer-lot"
                                className="select"
                                value={transferForm.data.items[0].lot_id}
                                onChange={(e) =>
                                    transferForm.setData('items', [
                                        {
                                            item_id:
                                                transferForm.data.items[0]
                                                    .item_id,
                                            qty: transferForm.data.items[0].qty,
                                            lot_id: e.target.value,
                                        },
                                    ])
                                }
                            >
                                <option value="">Tanpa lot</option>
                                {lots
                                    .filter(
                                        (lot) =>
                                            String(lot.item_id) ===
                                                transferForm.data.items[0]
                                                    .item_id &&
                                            String(lot.warehouse_id) ===
                                                transferForm.data
                                                    .from_warehouse_id,
                                    )
                                    .map((lot) => (
                                        <option key={lot.id} value={lot.id}>
                                            {lot.lot_number ?? `Lot ${lot.id}`}
                                            {lot.color_lot
                                                ? ` · ${lot.color_lot}`
                                                : ''}{' '}
                                            ({lot.remaining_qty})
                                        </option>
                                    ))}
                            </select>
                        </Field>
                        <Field
                            label="Catatan"
                            htmlFor="transfer-notes"
                            className="sm:col-span-2"
                            error={transferForm.errors.notes}
                        >
                            <textarea
                                id="transfer-notes"
                                rows={2}
                                className="input"
                                value={transferForm.data.notes}
                                onChange={(e) =>
                                    transferForm.setData(
                                        'notes',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>

                    {Object.entries(transferForm.errors).length > 0 && (
                        <div className="mt-3 flex flex-col gap-1" role="alert">
                            {Object.entries(transferForm.errors).map(
                                ([key, error]) => (
                                    <p
                                        key={key}
                                        className="text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                    >
                                        {error}
                                    </p>
                                ),
                            )}
                        </div>
                    )}
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
