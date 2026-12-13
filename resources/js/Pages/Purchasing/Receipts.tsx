import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, { FilterReset } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SectionHeader from '@/Components/ui/SectionHeader';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { number, rupiah } from '@/lib/format';
import { Head, router } from '@inertiajs/react';
import { PackageCheck, PackageSearch, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Warehouse = { id: number; name: string };
type OrderItem = {
    id: number;
    name?: string;
    sku?: string;
    unit_name: string;
    ordered_qty: number;
    received_qty: number;
    unit_price: number;
};
type Order = {
    id: number;
    number: string;
    vendor?: string;
    warehouse?: string;
    total_amount: number;
    status: string;
    items: OrderItem[];
};
type Receipt = {
    id: number;
    gr_number: string;
    purchase_order?: { po_number: string };
    warehouse?: { name: string };
};

export default function PurchasingReceipts({
    orders,
    warehouses,
    receipts,
    canReceive,
    canOverrideTolerance,
    grTolerancePercent = 5,
}: {
    orders: Order[];
    warehouses: Warehouse[];
    receipts: Receipt[];
    canReceive: boolean;
    canOverrideTolerance: boolean;
    grTolerancePercent?: number;
}) {
    const [receiveWarehouse, setReceiveWarehouse] = useState(
        String(warehouses[0]?.id ?? ''),
    );
    const [partialOrder, setPartialOrder] = useState<Order | null>(null);
    const [partialRows, setPartialRows] = useState<
        Record<
            number,
            {
                received_qty: string;
                defect_qty: string;
                lot_number: string;
                color_lot: string;
                roll_serial: string;
                actual_length: string;
                actual_unit_price: string;
            }
        >
    >({});
    const [overrideTolerance, setOverrideTolerance] = useState(false);
    const [overrideReason, setOverrideReason] = useState('');
    const [receiptDate, setReceiptDate] = useState(today());
    const [deliveryNoteRef, setDeliveryNoteRef] = useState('');
    const [grNotes, setGrNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const [receiveOrder, setReceiveOrder] = useState<Order | null>(null);
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebouncedValue(query);

    const updatePartial = (id: number, key: string, value: string) => {
        setPartialRows((current) => ({
            ...current,
            [id]: { ...current[id], [key]: value },
        }));
    };

    const openPartial = (order: Order) => {
        setPartialOrder(order);
        setPartialRows(
            Object.fromEntries(
                order.items.map((item) => [
                    item.id,
                    {
                        received_qty: String(
                            Math.max(0, item.ordered_qty - item.received_qty),
                        ),
                        defect_qty: '0',
                        lot_number: '',
                        color_lot: '',
                        roll_serial: '',
                        actual_length: '',
                        actual_unit_price: String(item.unit_price),
                    },
                ]),
            ),
        );
        setOverrideTolerance(false);
        setOverrideReason('');
    };

    const toleranceRatio = (Number(grTolerancePercent) || 0) / 100;

    const rowIssues = useMemo(() => {
        const issues: Record<number, string> = {};

        partialOrder?.items.forEach((item) => {
            const row = partialRows[item.id];

            if (!row) return;

            const remaining = Math.max(0, item.ordered_qty - item.received_qty);
            const received = Number(row.received_qty) || 0;
            const defect = Number(row.defect_qty) || 0;

            if (received < 0 || defect < 0) {
                issues[item.id] = 'Qty tidak boleh negatif.';

                return;
            }

            if (defect > received + 0.0001) {
                issues[item.id] =
                    'Qty defect tidak boleh melebihi qty diterima.';

                return;
            }

            const limit = remaining * (1 + toleranceRatio);

            if (received + defect > limit + 0.0001 && !overrideTolerance) {
                issues[item.id] =
                    `Qty diterima + defect (${number(received + defect)}) ` +
                    `melebihi sisa ${number(remaining)} + toleransi ` +
                    `${grTolerancePercent}% (maks ${number(limit)}).`;
            }
        });

        return issues;
    }, [
        partialOrder,
        partialRows,
        overrideTolerance,
        toleranceRatio,
        grTolerancePercent,
    ]);

    const hasRowIssues = Object.keys(rowIssues).length > 0;
    const needsOverrideReason =
        overrideTolerance && overrideReason.trim() === '';
    const canSubmitPartial =
        !!partialOrder && !hasRowIssues && !needsOverrideReason;

    const remainingFor = (item: OrderItem): number =>
        Math.max(0, item.ordered_qty - item.received_qty);

    const receivedFor = (item: OrderItem): number =>
        Number(partialRows[item.id]?.received_qty) || 0;

    const submitPartial = (event: FormEvent) => {
        event.preventDefault();
        if (!partialOrder || !canSubmitPartial) return;

        setBusy(true);
        router.post(
            route('purchasing.receive', partialOrder.id),
            {
                warehouse_id: receiveWarehouse,
                receipt_date: receiptDate,
                delivery_note_ref: deliveryNoteRef || null,
                notes: grNotes || null,
                items: Object.entries(partialRows).map(([id, row]) => ({
                    po_item_id: Number(id),
                    received_qty: row.received_qty,
                    defect_qty: row.defect_qty,
                    lot_number: row.lot_number || null,
                    color_lot: row.color_lot || null,
                    roll_serial: row.roll_serial || null,
                    actual_length: row.actual_length || null,
                    actual_unit_price: row.actual_unit_price || null,
                })),
                override_tolerance: overrideTolerance,
                override_reason: overrideTolerance ? overrideReason : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setPartialOrder(null);
                    setGrNotes('');
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    const confirmReceive = () => {
        if (!receiveOrder) return;

        setBusy(true);
        router.post(
            route('purchasing.receive', receiveOrder.id),
            {
                warehouse_id: receiveWarehouse,
                receipt_date: receiptDate,
                notes: grNotes || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReceiveOrder(null);
                    setGrNotes('');
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    const receivable = orders.filter(
        (order) =>
            ![
                'COMPLETED',
                'CANCELLED',
                'PENDING_APPROVAL',
                'REJECTED',
            ].includes(order.status),
    );

    const filteredReceivable = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        if (!needle) return receivable;

        return receivable.filter((order) =>
            [order.number, order.vendor]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(needle)),
        );
    }, [receivable, debouncedQuery]);

    const filteredReceipts = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        if (!needle) return receipts;

        return receipts.filter((receipt) =>
            [
                receipt.gr_number,
                receipt.purchase_order?.po_number,
                receipt.warehouse?.name,
            ]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(needle)),
        );
    }, [receipts, debouncedQuery]);

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }

    const resetFilters = () => setQuery('');

    return (
        <AuthenticatedLayout>
            <Head title="Penerimaan Barang" />

            <PageHeader
                title="Penerimaan Barang"
                subtitle="Terima seluruh sisa PO atau catat penerimaan parsial per lot."
                breadcrumb={[{ label: 'Pengadaan' }, { label: 'Penerimaan' }]}
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan pengadaan"
                    tabs={[
                        {
                            label: 'Purchase Order',
                            href: route('purchasing.index'),
                            active: !!route().current('purchasing.index'),
                        },
                        {
                            label: 'Penerimaan',
                            href: route('purchasing.receipts'),
                            active: !!route().current('purchasing.receipts'),
                        },
                    ]}
                />
            </div>

            <div className="flex min-w-0 flex-col gap-5">
                <FilterCard
                    title="Filter Penerimaan"
                    description={`Cari PO siap terima atau dokumen penerimaan. ${filteredReceivable.length} dari ${receivable.length} PO siap terima.`}
                    summary={`${filteredReceipts.length} dari ${receipts.length} penerimaan`}
                    chips={filterChips}
                    emptyText="Menampilkan semua PO siap terima dan riwayat penerimaan."
                >
                    <FilterBar
                        columns={2}
                        action={
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={filterChips.length}
                            />
                        }
                    >
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari no. PO, GR, vendor, gudang…"
                        />
                    </FilterBar>
                </FilterCard>

                {canReceive ? (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader
                            title="Penerimaan Barang"
                            description="Terima seluruh sisa PO atau catat penerimaan parsial per lot."
                        />

                        <Field
                            label="Gudang tujuan"
                            htmlFor="receive-warehouse"
                            className="mb-4 sm:max-w-xs"
                            hint="Gudang yang menampung barang datang."
                        >
                            <select
                                id="receive-warehouse"
                                className="select"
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
                        </Field>

                        {filteredReceivable.length === 0 ? (
                            <EmptyState
                                icon={PackageCheck}
                                title={
                                    receivable.length === 0
                                        ? 'Tidak ada PO siap terima'
                                        : 'Tidak ada PO yang cocok'
                                }
                                description={
                                    receivable.length === 0
                                        ? 'PO yang sudah disetujui dan belum selesai akan muncul di sini.'
                                        : 'Ubah kata kunci pencarian atau reset filter untuk melihat semua PO siap terima.'
                                }
                            />
                        ) : (
                            <div className="flex flex-col gap-2">
                                {filteredReceivable.map((order) => (
                                    <div
                                        key={order.id}
                                        className="subcard flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="min-w-0">
                                            <p className="num t-strong font-mono text-xs font-semibold">
                                                {order.number}
                                            </p>
                                            <p className="t-muted mt-0.5 text-[11px]">
                                                {order.vendor} ·{' '}
                                                <span className="num">
                                                    {rupiah(order.total_amount)}
                                                </span>
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-soft btn-sm"
                                                onClick={() =>
                                                    openPartial(order)
                                                }
                                            >
                                                Parsial
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-ink btn-sm"
                                                onClick={() =>
                                                    setReceiveOrder(order)
                                                }
                                                disabled={busy}
                                            >
                                                Terima Semua
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {partialOrder && (
                            <form
                                onSubmit={submitPartial}
                                className="subcard mt-4 p-3"
                            >
                                <div className="mb-3 flex items-start justify-between gap-3">
                                    <div>
                                        <p className="display t-strong text-sm font-bold">
                                            Terima Parsial ·{' '}
                                            {partialOrder.number}
                                        </p>
                                        <p className="t-muted mt-0.5 text-[11px]">
                                            Isi qty diterima per item beserta
                                            data lot dan defect.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="icon-btn"
                                        aria-label="Tutup formulir penerimaan parsial"
                                        onClick={() => setPartialOrder(null)}
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>

                                <div className="mb-3 grid gap-2 sm:grid-cols-2">
                                    <div>
                                        <DatePicker
                                            label="Tanggal penerimaan"
                                            value={receiptDate}
                                            onChange={setReceiptDate}
                                            fullWidth
                                        />
                                    </div>
                                    <Field
                                        label="No. surat jalan vendor"
                                        htmlFor="delivery-note-ref"
                                        hint="Opsional, sesuai dokumen vendor."
                                    >
                                        <input
                                            id="delivery-note-ref"
                                            className="input"
                                            value={deliveryNoteRef}
                                            onChange={(e) =>
                                                setDeliveryNoteRef(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="cth. SJ-0091"
                                        />
                                    </Field>
                                    <Field
                                        label="Catatan penerimaan (GR)"
                                        htmlFor="gr-notes"
                                        className="sm:col-span-2"
                                        hint="Ikut tersimpan di dokumen penerimaan."
                                    >
                                        <textarea
                                            id="gr-notes"
                                            rows={2}
                                            className="input"
                                            value={grNotes}
                                            onChange={(e) =>
                                                setGrNotes(e.target.value)
                                            }
                                            placeholder="cth. 1 roll basah, diterima dengan catatan"
                                        />
                                    </Field>
                                </div>

                                <div className="flex flex-col gap-3">
                                    {partialOrder.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="subcard rounded-2xl p-3"
                                        >
                                            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                                <p className="t-strong text-xs font-semibold">
                                                    {item.name ?? item.sku}
                                                </p>
                                                <p className="t-muted num text-[11px]">
                                                    Sisa{' '}
                                                    <span className="t-strong font-semibold">
                                                        {number(
                                                            remainingFor(item),
                                                        )}
                                                    </span>{' '}
                                                    {item.unit_name} · setelah
                                                    input{' '}
                                                    <span className="t-strong font-semibold">
                                                        {number(
                                                            Math.max(
                                                                0,
                                                                remainingFor(
                                                                    item,
                                                                ) -
                                                                    receivedFor(
                                                                        item,
                                                                    ),
                                                            ),
                                                        )}
                                                    </span>{' '}
                                                    {item.unit_name}
                                                </p>
                                            </div>
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                <Field
                                                    label="Qty diterima"
                                                    htmlFor={`received-${item.id}`}
                                                    error={rowIssues[item.id]}
                                                    hint={`Maks ${number(remainingFor(item) * (1 + toleranceRatio))} ${item.unit_name} (sisa + toleransi ${grTolerancePercent}%)`}
                                                >
                                                    <input
                                                        id={`received-${item.id}`}
                                                        className="input"
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.received_qty ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'received_qty',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label={`Harga aktual / ${item.unit_name}`}
                                                    htmlFor={`actual-price-${item.id}`}
                                                    hint={`Acuan PO: ${item.unit_price}`}
                                                >
                                                    <input
                                                        id={`actual-price-${item.id}`}
                                                        className="input"
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.actual_unit_price ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'actual_unit_price',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="Qty defect"
                                                    htmlFor={`defect-${item.id}`}
                                                    hint="Bagian dari qty diterima yang cacat."
                                                >
                                                    <input
                                                        id={`defect-${item.id}`}
                                                        className="input"
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.defect_qty ??
                                                            '0'
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'defect_qty',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="No. lot"
                                                    htmlFor={`lot-${item.id}`}
                                                >
                                                    <input
                                                        id={`lot-${item.id}`}
                                                        className="input"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.lot_number ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'lot_number',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="Color lot"
                                                    htmlFor={`colorlot-${item.id}`}
                                                >
                                                    <input
                                                        id={`colorlot-${item.id}`}
                                                        className="input"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.color_lot ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'color_lot',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="Roll serial"
                                                    htmlFor={`roll-${item.id}`}
                                                >
                                                    <input
                                                        id={`roll-${item.id}`}
                                                        className="input"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.roll_serial ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'roll_serial',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="Panjang aktual"
                                                    htmlFor={`length-${item.id}`}
                                                >
                                                    <input
                                                        id={`length-${item.id}`}
                                                        className="input"
                                                        type="number"
                                                        step="0.01"
                                                        value={
                                                            partialRows[item.id]
                                                                ?.actual_length ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            updatePartial(
                                                                item.id,
                                                                'actual_length',
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </Field>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {canOverrideTolerance && (
                                    <label
                                        className="mt-3 flex items-center gap-2 text-[11px] font-medium"
                                        style={{ color: 'var(--warn)' }}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={overrideTolerance}
                                            onChange={(e) =>
                                                setOverrideTolerance(
                                                    e.target.checked,
                                                )
                                            }
                                        />
                                        Override toleransi &gt;
                                        {grTolerancePercent}% (Admin) — alasan
                                        wajib diisi
                                    </label>
                                )}
                                {canOverrideTolerance && overrideTolerance && (
                                    <Field
                                        label="Alasan override"
                                        htmlFor="override-reason"
                                        error={
                                            needsOverrideReason
                                                ? 'Alasan override wajib diisi.'
                                                : undefined
                                        }
                                        hint="Tercatat pada catatan PO sebagai [GR OVERRIDE]."
                                    >
                                        <textarea
                                            id="override-reason"
                                            rows={2}
                                            className="input mt-2"
                                            value={overrideReason}
                                            onChange={(e) =>
                                                setOverrideReason(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="cth. Vendor mengirim susulan, disetujui Direksi"
                                        />
                                    </Field>
                                )}

                                {hasRowIssues && (
                                    <p
                                        className="mt-2 text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                        role="alert"
                                        aria-live="polite"
                                    >
                                        Perbaiki qty yang melebihi sisa +
                                        toleransi sebelum menyimpan.
                                    </p>
                                )}

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <button
                                        type="submit"
                                        className="btn btn-ink btn-sm"
                                        disabled={busy || !canSubmitPartial}
                                    >
                                        {busy
                                            ? 'Menyimpan…'
                                            : 'Simpan Penerimaan'}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-soft btn-sm"
                                        onClick={() => setPartialOrder(null)}
                                        disabled={busy}
                                    >
                                        Batal
                                    </button>
                                    <p className="t-muted text-[11px]">
                                        Toleransi {grTolerancePercent}% dari
                                        sisa PO.
                                    </p>
                                </div>
                            </form>
                        )}
                    </section>
                ) : (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader title="Akses lihat saja" />
                        <p className="t-muted text-sm">
                            Peran Anda dapat melihat dokumen penerimaan, tetapi
                            tidak dapat mencatat barang masuk.
                        </p>
                    </section>
                )}

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Penerimaan Terakhir"
                        description={`${filteredReceipts.length} dari ${receipts.length} dokumen penerimaan.`}
                    />
                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data" style={{ minWidth: 480 }}>
                            <thead>
                                <tr>
                                    <th scope="col">No. Penerimaan</th>
                                    <th scope="col">PO</th>
                                    <th scope="col">Gudang</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredReceipts.map((receipt) => (
                                    <tr key={receipt.id}>
                                        <td className="num t-strong whitespace-nowrap font-mono text-[11px] font-semibold">
                                            {receipt.gr_number}
                                        </td>
                                        <td className="num t-muted whitespace-nowrap font-mono text-[11px]">
                                            {receipt.purchase_order
                                                ?.po_number ?? '—'}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {receipt.warehouse?.name ?? '—'}
                                        </td>
                                    </tr>
                                ))}
                                {filteredReceipts.length === 0 && (
                                    <tr>
                                        <td colSpan={3}>
                                            <EmptyState
                                                icon={PackageSearch}
                                                title={
                                                    receipts.length === 0
                                                        ? 'Belum ada penerimaan'
                                                        : 'Tidak ada penerimaan yang cocok'
                                                }
                                                description={
                                                    receipts.length === 0
                                                        ? 'Dokumen GR akan terbit setelah PO diterima.'
                                                        : 'Ubah kata kunci pencarian atau reset filter untuk melihat semua dokumen penerimaan.'
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <ConfirmDialog
                open={receiveOrder !== null}
                title="Terima seluruh sisa PO?"
                description={
                    receiveOrder
                        ? `Semua sisa item PO ${receiveOrder.number} dicatat masuk ke gudang tujuan.`
                        : undefined
                }
                confirmLabel="Terima Semua"
                processing={busy}
                onConfirm={confirmReceive}
                onClose={() => setReceiveOrder(null)}
            >
                {receiveOrder && (
                    <ul className="mb-3 flex flex-col gap-1 text-[11px]">
                        {receiveOrder.items.map((item) => (
                            <li
                                key={item.id}
                                className="flex items-baseline justify-between gap-2"
                            >
                                <span className="t-muted truncate">
                                    {item.name ?? item.sku ?? '—'}
                                </span>
                                <span className="num t-strong shrink-0 font-semibold">
                                    {number(remainingFor(item))} /{' '}
                                    {number(item.ordered_qty)} {item.unit_name}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
                <div className="mb-3">
                    <DatePicker
                        label="Tanggal penerimaan"
                        value={receiptDate}
                        onChange={setReceiptDate}
                        fullWidth
                    />
                </div>
                <Field
                    label="Catatan penerimaan (GR)"
                    htmlFor="receive-all-notes"
                    hint="Opsional, tersimpan di dokumen penerimaan."
                >
                    <textarea
                        id="receive-all-notes"
                        rows={2}
                        className="input mb-3"
                        value={grNotes}
                        onChange={(e) => setGrNotes(e.target.value)}
                        placeholder="cth. Diterima lengkap tanpa defect"
                    />
                </Field>
                <p className="t-muted text-xs">
                    Qty diterima mengikuti sisa pesanan. Untuk penerimaan
                    sebagian atau pencatatan lot, gunakan tombol Parsial.
                </p>
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
