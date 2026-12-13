import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { number } from '@/lib/format';
import { Head, useForm } from '@inertiajs/react';
import { ArrowLeftRight, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Warehouse = { id: number; code: string; name: string };
type Item = { id: number; sku: string; name: string; base_unit?: string };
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
type Stock = { item_id: number; warehouse_id: number; qty: number };
type TransferLine = { item_id: string; qty: string; lot_id: string };
type TransferFormData = {
    from_warehouse_id: string;
    to_warehouse_id: string;
    transfer_date: string;
    items: TransferLine[];
    notes: string;
};

const emptyLine = (): TransferLine => ({ item_id: '', qty: '', lot_id: '' });

/** Normalisasi pesan error server: string, array (mis. `items`), atau bag bersarang. */
const errorText = (value: unknown): string | undefined => {
    if (value === null || value === undefined) return undefined;

    if (typeof value === 'string') {
        const text = value.trim();

        return text === '' ? undefined : text;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (Array.isArray(value)) {
        const messages = value
            .map((item) => errorText(item))
            .filter((item): item is string => !!item);

        return messages.length > 0 ? messages.join(' ') : undefined;
    }

    if (typeof value === 'object') {
        const messages = Object.values(value as Record<string, unknown>)
            .map((item) => errorText(item))
            .filter((item): item is string => !!item);

        return messages.length > 0 ? messages.join(' ') : undefined;
    }

    return undefined;
};

export default function InventoryTransfers({
    warehouses,
    items,
    transfers,
    lots,
    stocks,
    canManage,
}: {
    warehouses: Warehouse[];
    items: Item[];
    transfers: Transfer[];
    lots: Lot[];
    stocks: Stock[];
    canManage: boolean;
}) {
    const [transferOpen, setTransferOpen] = useState(false);

    const transferForm = useForm<TransferFormData>({
        from_warehouse_id: String(warehouses[0]?.id ?? ''),
        to_warehouse_id: String(
            warehouses.find((warehouse) => warehouse.id !== warehouses[0]?.id)
                ?.id ??
                warehouses[1]?.id ??
                '',
        ),
        transfer_date: today(),
        items: [emptyLine()],
        notes: '',
    });

    const fromWarehouse = transferForm.data.from_warehouse_id;
    const toWarehouse = transferForm.data.to_warehouse_id;

    const stockIndex = useMemo(() => {
        const index = new Map<string, number>();

        stocks.forEach((stock) => {
            index.set(`${stock.warehouse_id}:${stock.item_id}`, stock.qty);
        });

        return index;
    }, [stocks]);

    const availableQty = (
        itemId: string,
        warehouseId: string,
    ): number | null => {
        if (!itemId || !warehouseId) return null;

        return stockIndex.get(`${warehouseId}:${itemId}`) ?? 0;
    };

    const itemUnit = (itemId: string): string =>
        items.find((item) => String(item.id) === itemId)?.base_unit ?? 'satuan';

    const lotsForLine = (line: TransferLine): Lot[] =>
        line.item_id
            ? lots.filter(
                  (lot) =>
                      String(lot.item_id) === line.item_id &&
                      String(lot.warehouse_id) === fromWarehouse,
              )
            : [];

    const lineIssue = (line: TransferLine): string | undefined => {
        if (!line.item_id) return 'Pilih barang untuk baris ini.';

        const qty = Number(line.qty);

        if (!Number.isFinite(qty) || qty <= 0) {
            return 'Qty harus lebih dari 0.';
        }

        const available = availableQty(line.item_id, fromWarehouse);

        if (available !== null && qty > available + 0.0001) {
            return `Qty melebihi stok gudang asal (tersedia ${number(available)} ${itemUnit(line.item_id)}).`;
        }

        if (line.lot_id) {
            const lot = lots.find((row) => String(row.id) === line.lot_id);

            if (lot && qty > Number(lot.remaining_qty) + 0.0001) {
                return `Qty melebihi sisa lot (${number(Number(lot.remaining_qty))}).`;
            }
        }

        return undefined;
    };

    const fieldError = (key: string): string | undefined =>
        errorText((transferForm.errors as Record<string, unknown>)[key]);

    const errorMessages = useMemo(() => {
        const seen = new Set<string>();
        const list: string[] = [];

        Object.values(transferForm.errors as Record<string, unknown>).forEach(
            (value) => {
                const text = errorText(value);

                if (text && !seen.has(text)) {
                    seen.add(text);
                    list.push(text);
                }
            },
        );

        return list;
    }, [transferForm.errors]);

    const updateLine = (index: number, patch: Partial<TransferLine>) => {
        transferForm.setData(
            'items',
            transferForm.data.items.map((line, position) =>
                position === index ? { ...line, ...patch } : line,
            ),
        );
    };

    const addLine = () => {
        transferForm.setData('items', [
            ...transferForm.data.items,
            emptyLine(),
        ]);
    };

    const removeLine = (index: number) => {
        if (transferForm.data.items.length <= 1) return;

        transferForm.setData(
            'items',
            transferForm.data.items.filter((_, position) => position !== index),
        );
    };

    const changeFromWarehouse = (value: string) => {
        const nextToWarehouse =
            value === toWarehouse
                ? String(
                      warehouses.find(
                          (warehouse) => String(warehouse.id) !== value,
                      )?.id ?? '',
                  )
                : toWarehouse;

        transferForm.setData({
            ...transferForm.data,
            from_warehouse_id: value,
            to_warehouse_id: nextToWarehouse,
            items: transferForm.data.items.map((line) => ({
                ...line,
                lot_id: '',
            })),
        });
    };

    const closeTransferForm = () => {
        setTransferOpen(false);
        transferForm.reset();
        transferForm.clearErrors();
    };

    const submitTransfer = (event: FormEvent) => {
        event.preventDefault();
        transferForm.clearErrors();

        if (!transferForm.data.from_warehouse_id) {
            transferForm.setError('from_warehouse_id', 'Pilih gudang asal.');

            return;
        }

        if (!transferForm.data.to_warehouse_id) {
            transferForm.setError('to_warehouse_id', 'Pilih gudang tujuan.');

            return;
        }

        if (
            transferForm.data.from_warehouse_id ===
            transferForm.data.to_warehouse_id
        ) {
            transferForm.setError(
                'to_warehouse_id',
                'Gudang tujuan harus berbeda dari gudang asal.',
            );

            return;
        }

        if (!transferForm.data.transfer_date) {
            transferForm.setError(
                'transfer_date',
                'Tanggal transfer wajib diisi.',
            );

            return;
        }

        if (
            transferForm.data.items.some(
                (line) => lineIssue(line) !== undefined,
            )
        ) {
            transferForm.setError(
                'items',
                'Lengkapi baris barang: pilih barang dan isi qty yang valid.',
            );

            return;
        }

        transferForm.post(route('inventory.transfer'), {
            preserveScroll: true,
            onSuccess: () => {
                setTransferOpen(false);
                transferForm.setData({
                    ...transferForm.data,
                    transfer_date: today(),
                    items: [emptyLine()],
                    notes: '',
                });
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
                    description="Pindahkan saldo antar gudang. Satu baris untuk satu barang."
                    submitLabel="Simpan Transfer"
                    processing={transferForm.processing}
                    size="lg"
                    footerNote={`${transferForm.data.items.length} baris barang · ${fromWarehouse && toWarehouse ? 'gudang asal ≠ tujuan' : 'lengkapi gudang'}`}
                    onClose={closeTransferForm}
                    onSubmit={submitTransfer}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Dari gudang"
                            htmlFor="transfer-from"
                            error={fieldError('from_warehouse_id')}
                        >
                            <select
                                id="transfer-from"
                                className="select"
                                value={fromWarehouse}
                                onChange={(e) =>
                                    changeFromWarehouse(e.target.value)
                                }
                            >
                                <option value="">Pilih gudang asal</option>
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
                            error={fieldError('to_warehouse_id')}
                            hint="Gudang asal otomatis tidak bisa dipilih."
                        >
                            <select
                                id="transfer-to"
                                className="select"
                                value={toWarehouse}
                                onChange={(e) =>
                                    transferForm.setData({
                                        ...transferForm.data,
                                        to_warehouse_id: e.target.value,
                                    })
                                }
                            >
                                <option value="">Pilih gudang tujuan</option>
                                {warehouses.map((warehouse) => {
                                    const isOrigin =
                                        String(warehouse.id) === fromWarehouse;

                                    return (
                                        <option
                                            key={warehouse.id}
                                            value={warehouse.id}
                                            disabled={isOrigin}
                                        >
                                            {warehouse.name}
                                            {isOrigin ? ' (gudang asal)' : ''}
                                        </option>
                                    );
                                })}
                            </select>
                        </Field>
                        <div className="sm:col-span-2">
                            <DatePicker
                                label="Tanggal transfer"
                                value={transferForm.data.transfer_date}
                                onChange={(value) =>
                                    transferForm.setData('transfer_date', value)
                                }
                                fullWidth
                            />
                            {fieldError('transfer_date') && (
                                <p
                                    className="mt-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {fieldError('transfer_date')}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="mb-2 mt-5 flex flex-wrap items-center justify-between gap-2">
                        <p className="t-strong text-xs font-semibold">
                            Baris barang
                        </p>
                        <p className="t-muted text-[11px]">
                            {transferForm.data.items.length} baris · lot
                            mengikuti gudang asal.
                        </p>
                    </div>

                    <div className="flex flex-col gap-2">
                        {transferForm.data.items.map((line, index) => {
                            const available = availableQty(
                                line.item_id,
                                fromWarehouse,
                            );
                            const lotOptions = lotsForLine(line);
                            const issue = lineIssue(line);

                            return (
                                <div
                                    key={`transfer-line-${index}`}
                                    className="subcard p-3"
                                >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <p className="t-muted text-[11px] font-semibold">
                                            Baris {index + 1}
                                        </p>
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-xs"
                                            onClick={() => removeLine(index)}
                                            disabled={
                                                transferForm.data.items
                                                    .length <= 1
                                            }
                                            aria-label={`Hapus baris ${index + 1}`}
                                        >
                                            <Trash2
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Hapus
                                        </button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-6">
                                        <Field
                                            label="Barang"
                                            htmlFor={`transfer-item-${index}`}
                                            className="sm:col-span-3"
                                            error={fieldError(
                                                `items.${index}.item_id`,
                                            )}
                                        >
                                            <select
                                                id={`transfer-item-${index}`}
                                                className="select"
                                                value={line.item_id}
                                                onChange={(e) =>
                                                    updateLine(index, {
                                                        item_id: e.target.value,
                                                        lot_id: '',
                                                    })
                                                }
                                            >
                                                <option value="">
                                                    Pilih barang
                                                </option>
                                                {items.map((item) => (
                                                    <option
                                                        key={item.id}
                                                        value={item.id}
                                                    >
                                                        {item.name} ({item.sku})
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                        <Field
                                            label="Qty"
                                            htmlFor={`transfer-qty-${index}`}
                                            className="sm:col-span-2"
                                            hint={
                                                available === null
                                                    ? 'Pilih barang & gudang asal untuk melihat stok.'
                                                    : `Stok gudang asal: ${number(available)} ${itemUnit(line.item_id)}`
                                            }
                                            error={fieldError(
                                                `items.${index}.qty`,
                                            )}
                                        >
                                            <input
                                                id={`transfer-qty-${index}`}
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                className="input"
                                                value={line.qty}
                                                onChange={(e) =>
                                                    updateLine(index, {
                                                        qty: e.target.value,
                                                    })
                                                }
                                                placeholder="0"
                                            />
                                        </Field>
                                        <Field
                                            label="Lot"
                                            htmlFor={`transfer-lot-${index}`}
                                            className="sm:col-span-1"
                                            error={fieldError(
                                                `items.${index}.lot_id`,
                                            )}
                                        >
                                            <select
                                                id={`transfer-lot-${index}`}
                                                className="select"
                                                value={line.lot_id}
                                                disabled={
                                                    !line.item_id ||
                                                    lotOptions.length === 0
                                                }
                                                onChange={(e) =>
                                                    updateLine(index, {
                                                        lot_id: e.target.value,
                                                    })
                                                }
                                            >
                                                <option value="">
                                                    {lotOptions.length === 0
                                                        ? 'Tidak ada lot'
                                                        : 'Tanpa lot'}
                                                </option>
                                                {lotOptions.map((lot) => (
                                                    <option
                                                        key={lot.id}
                                                        value={lot.id}
                                                    >
                                                        {lot.lot_number ??
                                                            `Lot ${lot.id}`}
                                                        {lot.color_lot
                                                            ? ` · ${lot.color_lot}`
                                                            : ''}{' '}
                                                        (sisa{' '}
                                                        {number(
                                                            lot.remaining_qty,
                                                        )}
                                                        )
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                    </div>
                                    {issue && (
                                        <p
                                            className="mt-2 text-[11px] font-medium"
                                            style={{ color: 'var(--bad)' }}
                                            role="alert"
                                        >
                                            {issue}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        className="btn btn-soft btn-sm mt-3 w-full"
                        onClick={addLine}
                    >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Baris
                    </button>

                    <Field
                        label="Catatan"
                        htmlFor="transfer-notes"
                        className="mt-3"
                        error={fieldError('notes')}
                    >
                        <textarea
                            id="transfer-notes"
                            rows={2}
                            className="input"
                            value={transferForm.data.notes}
                            onChange={(e) =>
                                transferForm.setData('notes', e.target.value)
                            }
                            placeholder="cth. Kirim untuk SPK #123"
                        />
                    </Field>

                    {errorMessages.length > 0 && (
                        <div
                            className="mt-3 flex flex-col gap-1"
                            role="alert"
                            aria-live="polite"
                        >
                            {errorMessages.map((message) => (
                                <p
                                    key={message}
                                    className="text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                >
                                    {message}
                                </p>
                            ))}
                        </div>
                    )}
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
