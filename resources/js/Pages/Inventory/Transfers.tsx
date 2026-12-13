import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { number } from '@/lib/format';
import { Head, useForm } from '@inertiajs/react';
import { ArrowLeftRight, Info, Plus, Trash2 } from 'lucide-react';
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

    const fromWarehouseOptions = useMemo(
        () => [
            { value: '', label: 'Pilih gudang asal' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                meta: warehouse.code,
            })),
        ],
        [warehouses],
    );

    const toWarehouseOptions = useMemo(
        () => [
            { value: '', label: 'Pilih gudang tujuan' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                meta: warehouse.code,
                description:
                    String(warehouse.id) === fromWarehouse
                        ? 'Gudang asal — pilih gudang lain'
                        : undefined,
                disabled: String(warehouse.id) === fromWarehouse,
            })),
        ],
        [warehouses, fromWarehouse],
    );

    const itemOptions = useMemo(
        () => [
            { value: '', label: 'Pilih barang' },
            ...items.map((item) => {
                const available =
                    stockIndex.get(`${fromWarehouse}:${item.id}`) ?? 0;

                return {
                    value: String(item.id),
                    label: item.name,
                    description: `Stok gudang asal: ${number(available)} ${
                        item.base_unit ?? 'satuan'
                    }`,
                    meta: item.sku,
                };
            }),
        ],
        [items, fromWarehouse, stockIndex],
    );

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

    const totalQty = transferForm.data.items.reduce((total, line) => {
        const qty = Number(line.qty);

        return Number.isFinite(qty) && qty > 0 ? total + qty : total;
    }, 0);
    const itemName = (itemId: string): string =>
        items.find((item) => String(item.id) === itemId)?.name ?? 'Barang';
    const linesWithItem = transferForm.data.items
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => Boolean(line.item_id));

    const openTransferForm = () => {
        transferForm.clearErrors();
        setTransferOpen(true);
    };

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
                            onClick={openTransferForm}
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
                    size="form"
                    title="Form Transfer Stok"
                    description="Pindahkan satu atau beberapa barang antar gudang dengan lot yang jelas."
                    submitLabel="Simpan Transfer"
                    processing={transferForm.processing}
                    onClose={closeTransferForm}
                    onSubmit={submitTransfer}
                    headerExtra={
                        <div className="hidden items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <ArrowLeftRight
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Baris
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {transferForm.data.items.length}
                                </span>
                            </span>
                            <span
                                className="h-6 w-px"
                                style={{ background: 'var(--border)' }}
                                aria-hidden="true"
                            />
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Total Qty
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {number(totalQty)}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-start gap-1.5">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            Stok langsung berpindah dari gudang asal ke gudang
                            tujuan dan tidak bisa dibatalkan dari form ini.
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={errorMessages}
                            title="Transfer belum dapat disimpan"
                            description="Periksa gudang, barang, dan qty pada baris yang ditandai."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah, selesai. Bagian bertanda * wajib diisi."
                            steps={[
                                {
                                    title: 'Pilih asal & tujuan',
                                    description:
                                        'Gudang asal dan tujuan tidak boleh sama, dan stok diambil dari gudang asal.',
                                },
                                {
                                    title: 'Tambahkan barang & qty',
                                    description:
                                        'Satu baris untuk satu barang. Qty tidak boleh melebihi stok gudang asal.',
                                },
                                {
                                    title: 'Lengkapi lot & catatan',
                                    description:
                                        'Pilih lot bila barang dilacak per roll, lalu tambahkan catatan bila perlu.',
                                },
                            ]}
                            note="Saat disimpan, stok berkurang di gudang asal dan bertambah di gudang tujuan dalam satu transaksi. Transfer yang sudah tersimpan tidak bisa dibatalkan dari form ini; koreksi dilakukan lewat transfer balik atau void di halaman Mutasi."
                        />

                        <FormSection
                            step={1}
                            title="Asal & Tujuan"
                            description="Pilih gudang asal dan tujuan. Keduanya tidak boleh sama."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Dari gudang"
                                    htmlFor="transfer-from"
                                    required
                                    className="md:col-span-5"
                                    hint="Stok diambil dari gudang ini."
                                    error={fieldError('from_warehouse_id')}
                                >
                                    <SearchableSelect
                                        id="transfer-from"
                                        value={fromWarehouse}
                                        onChange={changeFromWarehouse}
                                        options={fromWarehouseOptions}
                                        placeholder="Pilih gudang asal"
                                        searchPlaceholder="Cari gudang asal…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        invalid={
                                            !!fieldError('from_warehouse_id')
                                        }
                                        describedBy={
                                            fieldError('from_warehouse_id')
                                                ? 'transfer-from-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Ke gudang"
                                    htmlFor="transfer-to"
                                    required
                                    className="md:col-span-4"
                                    hint="Gudang asal otomatis tidak bisa dipilih."
                                    error={fieldError('to_warehouse_id')}
                                >
                                    <SearchableSelect
                                        id="transfer-to"
                                        value={toWarehouse}
                                        onChange={(value) =>
                                            transferForm.setData({
                                                ...transferForm.data,
                                                to_warehouse_id: value,
                                            })
                                        }
                                        options={toWarehouseOptions}
                                        placeholder="Pilih gudang tujuan"
                                        searchPlaceholder="Cari gudang tujuan…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        invalid={
                                            !!fieldError('to_warehouse_id')
                                        }
                                        describedBy={
                                            fieldError('to_warehouse_id')
                                                ? 'transfer-to-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Tanggal transfer"
                                    required
                                    className="md:col-span-3"
                                    hint="Tanggal ini dipakai pada nomor dokumen transfer."
                                    error={fieldError('transfer_date')}
                                >
                                    <DatePicker
                                        label="Tanggal transfer"
                                        value={transferForm.data.transfer_date}
                                        onChange={(value) =>
                                            transferForm.setData(
                                                'transfer_date',
                                                value,
                                            )
                                        }
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>
                            </div>

                            <p className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                <Info
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
                                    aria-hidden="true"
                                />
                                <span>
                                    Arah perpindahan:{' '}
                                    <strong className="t-strong">
                                        {warehouses.find(
                                            (warehouse) =>
                                                String(warehouse.id) ===
                                                fromWarehouse,
                                        )?.name ?? 'gudang asal belum dipilih'}
                                    </strong>{' '}
                                    →{' '}
                                    <strong className="t-strong">
                                        {warehouses.find(
                                            (warehouse) =>
                                                String(warehouse.id) ===
                                                toWarehouse,
                                        )?.name ??
                                            'gudang tujuan belum dipilih'}
                                    </strong>
                                    . Kedua gudang harus berbeda.
                                </span>
                            </p>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Barang & Qty"
                            description="Tambahkan baris barang yang dipindahkan beserta jumlahnya."
                        >
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <p className="t-strong text-xs font-semibold">
                                    {transferForm.data.items.length} baris
                                </p>
                                <span className="chip chip-neutral text-[10px]">
                                    Total {number(totalQty)} qty
                                </span>
                            </div>

                            <div className="flex flex-col gap-2">
                                {transferForm.data.items.map((line, index) => {
                                    const available = availableQty(
                                        line.item_id,
                                        fromWarehouse,
                                    );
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
                                                    onClick={() =>
                                                        removeLine(index)
                                                    }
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
                                                    required
                                                    className="sm:col-span-4"
                                                    error={fieldError(
                                                        `items.${index}.item_id`,
                                                    )}
                                                >
                                                    <SearchableSelect
                                                        id={`transfer-item-${index}`}
                                                        value={line.item_id}
                                                        onChange={(value) =>
                                                            updateLine(index, {
                                                                item_id: value,
                                                                lot_id: '',
                                                            })
                                                        }
                                                        options={itemOptions}
                                                        placeholder="Pilih barang"
                                                        searchPlaceholder="Cari SKU atau nama barang…"
                                                        emptyMessage="Barang tidak ditemukan"
                                                        invalid={
                                                            !!fieldError(
                                                                `items.${index}.item_id`,
                                                            )
                                                        }
                                                        describedBy={
                                                            fieldError(
                                                                `items.${index}.item_id`,
                                                            )
                                                                ? `transfer-item-${index}-error`
                                                                : undefined
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="Qty"
                                                    htmlFor={`transfer-qty-${index}`}
                                                    required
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
                                                        className="input num"
                                                        value={line.qty}
                                                        onChange={(e) =>
                                                            updateLine(index, {
                                                                qty: e.target
                                                                    .value,
                                                            })
                                                        }
                                                        placeholder="0"
                                                    />
                                                </Field>
                                            </div>
                                            {issue && (
                                                <p
                                                    className="mt-2 text-[11px] font-medium"
                                                    style={{
                                                        color: 'var(--bad)',
                                                    }}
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
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Tambah Baris
                            </button>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Lot & Catatan"
                            description="Pilih lot bila barang dilacak per roll, lalu tambahkan catatan bila perlu."
                        >
                            {linesWithItem.length === 0 ? (
                                <p className="t-muted rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] p-3 text-[11px]">
                                    Pilih barang pada langkah 2 untuk melihat
                                    lot yang tersedia di gudang asal.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {linesWithItem.map(({ line, index }) => {
                                        const availableLots = lotsForLine(line);
                                        const noLotLabel =
                                            availableLots.length === 0
                                                ? 'Tidak ada lot'
                                                : 'Tanpa lot';
                                        const lotChoices = availableLots.map(
                                            (lot) => ({
                                                value: String(lot.id),
                                                label:
                                                    lot.lot_number ??
                                                    `Lot ${lot.id}`,
                                                description: lot.color_lot
                                                    ? `Warna ${lot.color_lot}`
                                                    : 'Tanpa warna lot',
                                                meta: `Sisa ${number(lot.remaining_qty)}`,
                                            }),
                                        );

                                        return (
                                            <Field
                                                key={`transfer-lot-${index}`}
                                                label={`Lot baris ${index + 1} · ${itemName(line.item_id)}`}
                                                htmlFor={`transfer-lot-${index}`}
                                                optional
                                                hint={
                                                    availableLots.length === 0
                                                        ? 'Barang ini tidak memiliki lot di gudang asal, jadi transfer memakai stok tanpa lot.'
                                                        : 'Pilih lot bila qty diambil dari roll tertentu. Sisa lot tampil di pilihan.'
                                                }
                                                error={fieldError(
                                                    `items.${index}.lot_id`,
                                                )}
                                            >
                                                <SearchableSelect
                                                    id={`transfer-lot-${index}`}
                                                    value={line.lot_id}
                                                    onChange={(value) =>
                                                        updateLine(index, {
                                                            lot_id: value,
                                                        })
                                                    }
                                                    options={[
                                                        {
                                                            value: '',
                                                            label: noLotLabel,
                                                        },
                                                        ...lotChoices,
                                                    ]}
                                                    placeholder={noLotLabel}
                                                    searchPlaceholder="Cari nomor lot…"
                                                    emptyMessage="Lot tidak ditemukan"
                                                    disabled={
                                                        availableLots.length ===
                                                        0
                                                    }
                                                    invalid={
                                                        !!fieldError(
                                                            `items.${index}.lot_id`,
                                                        )
                                                    }
                                                    describedBy={
                                                        fieldError(
                                                            `items.${index}.lot_id`,
                                                        )
                                                            ? `transfer-lot-${index}-error`
                                                            : undefined
                                                    }
                                                />
                                            </Field>
                                        );
                                    })}
                                </div>
                            )}

                            <Field
                                label="Catatan"
                                htmlFor="transfer-notes"
                                optional
                                className="mt-4"
                                hint="Contoh: kirim untuk SPK #123 atau permintaan gudang jahit."
                                error={fieldError('notes')}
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
                                    placeholder="cth. Kirim untuk SPK #123"
                                />
                            </Field>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
