import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterReset } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { number, rupiah } from '@/lib/format';
import { Head, router, usePage } from '@inertiajs/react';
import { AlertCircle, PackageCheck, PackageSearch } from 'lucide-react';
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

type PartialRow = {
    received_qty: string;
    defect_qty: string;
    lot_number: string;
    color_lot: string;
    roll_serial: string;
    actual_length: string;
    actual_unit_price: string;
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
    const pageErrors = Object.entries(
        usePage().props.errors as Record<string, unknown>,
    ).reduce<Record<string, string>>((bag, [key, value]) => {
        if (typeof value === 'string') bag[key] = value;

        return bag;
    }, {});
    const [receiveWarehouse, setReceiveWarehouse] = useState(
        String(warehouses[0]?.id ?? ''),
    );
    const [partialOrder, setPartialOrder] = useState<Order | null>(null);
    const [partialRows, setPartialRows] = useState<Record<number, PartialRow>>(
        {},
    );
    const [overrideTolerance, setOverrideTolerance] = useState(false);
    const [overrideReason, setOverrideReason] = useState('');
    const [receiptDate, setReceiptDate] = useState(today());
    const [deliveryNoteRef, setDeliveryNoteRef] = useState('');
    const [grNotes, setGrNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const [receiveOrder, setReceiveOrder] = useState<Order | null>(null);
    const [partialError, setPartialError] = useState<string | null>(null);
    const [receiveAllError, setReceiveAllError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebouncedValue(query);

    const warehouseOptions = useMemo(
        () => [
            { value: '', label: 'Pilih gudang tujuan' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
            })),
        ],
        [warehouses],
    );

    const updatePartial = (id: number, key: string, value: string) => {
        setPartialRows((current) => ({
            ...current,
            [id]: { ...current[id], [key]: value },
        }));
    };

    const remainingFor = (item: OrderItem): number =>
        Math.max(0, item.ordered_qty - item.received_qty);

    const receivedFor = (item: OrderItem): number =>
        Number(partialRows[item.id]?.received_qty) || 0;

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
        setPartialError(null);
    };

    const closePartial = () => {
        if (busy) return;

        setPartialOrder(null);
        setPartialError(null);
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

    const partialTotalQty = useMemo(
        () =>
            partialOrder
                ? partialOrder.items.reduce(
                      (total, item) =>
                          total +
                          (Number(partialRows[item.id]?.received_qty) || 0),
                      0,
                  )
                : 0,
        [partialOrder, partialRows],
    );

    const partialRemainingQty = partialOrder
        ? partialOrder.items.reduce(
              (total, item) => total + remainingFor(item),
              0,
          )
        : 0;

    const submitPartial = (event: FormEvent) => {
        event.preventDefault();
        if (!partialOrder) return;

        if (!receiveWarehouse) {
            setPartialError('Pilih gudang tujuan terlebih dahulu.');

            return;
        }

        if (!receiptDate) {
            setPartialError('Tentukan tanggal penerimaan terlebih dahulu.');

            return;
        }

        if (hasRowIssues) {
            setPartialError(
                'Perbaiki qty yang melebihi sisa PO + toleransi sebelum menyimpan.',
            );

            return;
        }

        if (partialTotalQty <= 0) {
            setPartialError('Isi minimal satu qty penerimaan lebih dari 0.');

            return;
        }

        if (needsOverrideReason) {
            setPartialError(
                'Alasan override wajib diisi bila qty melewati toleransi.',
            );

            return;
        }

        setPartialError(null);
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
                    setDeliveryNoteRef('');
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    const confirmReceive = () => {
        if (!receiveOrder) return;

        if (!receiveWarehouse) {
            setReceiveAllError('Pilih gudang tujuan terlebih dahulu.');

            return;
        }

        setReceiveAllError(null);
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
                    <div className="mb-3 flex flex-col gap-2">
                        <div className="max-w-xs">
                            <TableSearch
                                value={query}
                                onChange={setQuery}
                                placeholder="Cari no. PO, GR, vendor, gudang…"
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={filterChips.length}
                            />
                        </div>
                    </div>
                </FilterCard>

                {canReceive ? (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader
                            title="Penerimaan Barang"
                            description="Pilih PO lalu tentukan cara terima: seluruh sisa atau parsial per lot. Gudang tujuan diisi di dalam form."
                        />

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
                                            <p className="t-muted num mt-0.5 text-[11px]">
                                                Sisa{' '}
                                                {number(
                                                    order.items.reduce(
                                                        (total, item) =>
                                                            total +
                                                            Math.max(
                                                                0,
                                                                item.ordered_qty -
                                                                    item.received_qty,
                                                            ),
                                                        0,
                                                    ),
                                                )}{' '}
                                                qty dari {order.items.length}{' '}
                                                item · toleransi{' '}
                                                {grTolerancePercent}%
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-soft btn-sm"
                                                onClick={() =>
                                                    openPartial(order)
                                                }
                                                disabled={busy}
                                            >
                                                Terima Parsial
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-ink btn-sm"
                                                onClick={() => {
                                                    setReceiveAllError(null);
                                                    setReceiveOrder(order);
                                                }}
                                                disabled={busy}
                                            >
                                                Terima Semua
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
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

            <FormDialog
                open={partialOrder !== null}
                size="form"
                title={
                    partialOrder
                        ? `Form Penerimaan Barang · ${partialOrder.number}`
                        : 'Form Penerimaan Barang'
                }
                description="Catat barang datang: qty aktual per item, defect, lot, dan dokumen vendor."
                submitLabel="Simpan Penerimaan"
                processing={busy}
                onClose={closePartial}
                onSubmit={submitPartial}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <PackageCheck className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Total qty diterima
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {number(partialTotalQty)}
                            </span>
                        </span>
                        <span className="chip chip-brand text-[10px]">
                            {partialOrder?.items.length ?? 0} item
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex flex-wrap items-center gap-1.5">
                        <PackageCheck className="h-3.5 w-3.5 shrink-0" />
                        Sisa PO:{' '}
                        <strong className="t-strong">
                            {number(partialRemainingQty)} qty
                        </strong>
                        <span>
                            · toleransi {grTolerancePercent}% dari sisa · gudang
                            tujuan wajib dipilih
                        </span>
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    {partialError && (
                        <div
                            className="flex items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs font-medium text-[var(--bad)]"
                            role="alert"
                        >
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{partialError}</span>
                        </div>
                    )}

                    <FormErrorSummary
                        errors={pageErrors}
                        title="Penerimaan belum dapat disimpan"
                        description="Perbaiki isian yang ditandai di bawah, lalu simpan ulang."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi, data lot dan harga boleh menyusul bila vendor belum mencantumkannya."
                        steps={[
                            {
                                title: 'Lengkapi dokumen & gudang',
                                description:
                                    'Tentukan tanggal terima, gudang tujuan, dan nomor surat jalan vendor.',
                            },
                            {
                                title: 'Isi qty diterima',
                                description:
                                    'Masukkan qty aktual per item. Sisa PO ditampilkan sebagai acuan.',
                            },
                            {
                                title: 'Lengkapi lot & harga',
                                description:
                                    'Isi nomor lot, roll, panjang aktual, dan harga beli bila ada.',
                            },
                            {
                                title: 'Catatan & override',
                                description:
                                    'Override hanya bila qty melewati toleransi, dan wajib beralasan.',
                            },
                        ]}
                        note="Stok gudang bertambah sebesar qty diterima dikurangi defect, lalu dikali rasio konversi. Status PO menjadi Diterima Sebagian atau Selesai setelah disimpan."
                    />

                    <FormSection
                        step={1}
                        title="Dokumen & Gudang"
                        description="Isi tanggal penerimaan, gudang tujuan, dan nomor surat jalan vendor."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <div className="mb-1.5 flex items-center justify-between px-1">
                                    <label className="text-xs font-semibold">
                                        Tanggal Penerimaan{' '}
                                        <span className="text-[var(--brand)]">
                                            *
                                        </span>
                                    </label>
                                    <span className="t-muted text-[10px]">
                                        dasar nomor GR
                                    </span>
                                </div>
                                <DatePicker
                                    label="Tanggal Penerimaan"
                                    value={receiptDate}
                                    onChange={setReceiptDate}
                                    fullWidth
                                    showLabel={false}
                                />
                                <p className="t-muted mt-1.5 px-1 text-[11px]">
                                    Tanggal ini dipakai sebagai tanggal dokumen
                                    penerimaan dan pergerakan stok.
                                </p>
                                {pageErrors.receipt_date && (
                                    <p
                                        className="mt-1 px-1 text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                        role="alert"
                                    >
                                        {pageErrors.receipt_date}
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-6">
                                <Field
                                    label="Gudang tujuan"
                                    htmlFor="receive-warehouse"
                                    required
                                    error={pageErrors.warehouse_id}
                                    hint="Gudang yang menampung barang datang. Stok dan lot dicatat di gudang ini."
                                >
                                    <SearchableSelect
                                        id="receive-warehouse"
                                        value={receiveWarehouse}
                                        onChange={setReceiveWarehouse}
                                        options={warehouseOptions}
                                        placeholder="Pilih gudang tujuan"
                                        searchPlaceholder="Cari gudang…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        invalid={!!pageErrors.warehouse_id}
                                        describedBy={
                                            pageErrors.warehouse_id
                                                ? 'receive-warehouse-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="md:col-span-12">
                                <Field
                                    label="No. surat jalan vendor"
                                    htmlFor="delivery-note-ref"
                                    optional
                                    error={pageErrors.delivery_note_ref}
                                    hint="Sesuai dokumen vendor, maksimal 100 karakter. Membantu pencocokan saat klaim."
                                >
                                    <input
                                        id="delivery-note-ref"
                                        className="input"
                                        maxLength={100}
                                        value={deliveryNoteRef}
                                        onChange={(e) =>
                                            setDeliveryNoteRef(e.target.value)
                                        }
                                        placeholder="cth. SJ-0091"
                                    />
                                </Field>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Qty Diterima"
                        description="Masukkan qty aktual per item. Sisa PO ditampilkan sebagai acuan."
                    >
                        <div className="flex flex-col gap-2">
                            {partialOrder?.items.map((item) => (
                                <div
                                    key={`qty-${item.id}`}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="t-strong text-xs font-semibold">
                                            {item.name ?? item.sku}
                                        </p>
                                        <p className="t-muted num text-[11px]">
                                            Sisa{' '}
                                            <span className="t-strong font-semibold">
                                                {number(remainingFor(item))}
                                            </span>{' '}
                                            {item.unit_name} · setelah input{' '}
                                            <span className="t-strong font-semibold">
                                                {number(
                                                    Math.max(
                                                        0,
                                                        remainingFor(item) -
                                                            receivedFor(item),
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
                                            required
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
                                                        ?.received_qty ?? ''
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
                                            label="Qty defect"
                                            htmlFor={`defect-${item.id}`}
                                            optional
                                            hint="Bagian dari qty diterima yang cacat. Defect tidak masuk stok."
                                        >
                                            <input
                                                id={`defect-${item.id}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={
                                                    partialRows[item.id]
                                                        ?.defect_qty ?? '0'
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
                                    </div>
                                </div>
                            ))}
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Lot & Harga"
                        description="Lengkapi nomor lot, roll, panjang aktual, dan harga beli per item."
                    >
                        <div className="flex flex-col gap-2">
                            {partialOrder?.items.map((item) => (
                                <div
                                    key={`lot-${item.id}`}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="t-strong text-xs font-semibold">
                                            {item.name ?? item.sku}
                                        </p>
                                        <p className="t-muted num text-[11px]">
                                            Harga PO: {rupiah(item.unit_price)}{' '}
                                            / {item.unit_name}
                                        </p>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label="No. lot"
                                            htmlFor={`lot-${item.id}`}
                                            optional
                                            hint="Nomor lot dari label vendor, maksimal 50 karakter."
                                        >
                                            <input
                                                id={`lot-${item.id}`}
                                                className="input"
                                                maxLength={50}
                                                value={
                                                    partialRows[item.id]
                                                        ?.lot_number ?? ''
                                                }
                                                onChange={(e) =>
                                                    updatePartial(
                                                        item.id,
                                                        'lot_number',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. LOT-A12"
                                            />
                                        </Field>
                                        <Field
                                            label="Color lot"
                                            htmlFor={`colorlot-${item.id}`}
                                            optional
                                            hint="Kode warna kain bila ada."
                                        >
                                            <input
                                                id={`colorlot-${item.id}`}
                                                className="input"
                                                maxLength={50}
                                                value={
                                                    partialRows[item.id]
                                                        ?.color_lot ?? ''
                                                }
                                                onChange={(e) =>
                                                    updatePartial(
                                                        item.id,
                                                        'color_lot',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. NAVY-02"
                                            />
                                        </Field>
                                        <Field
                                            label="Roll serial"
                                            htmlFor={`roll-${item.id}`}
                                            optional
                                            hint="Nomor roll untuk pelacakan per gulung."
                                        >
                                            <input
                                                id={`roll-${item.id}`}
                                                className="input"
                                                maxLength={50}
                                                value={
                                                    partialRows[item.id]
                                                        ?.roll_serial ?? ''
                                                }
                                                onChange={(e) =>
                                                    updatePartial(
                                                        item.id,
                                                        'roll_serial',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. R-045"
                                            />
                                        </Field>
                                        <Field
                                            label="Panjang aktual"
                                            htmlFor={`length-${item.id}`}
                                            optional
                                            hint="Hasil ukur fisik, bila berbeda dari qty."
                                        >
                                            <input
                                                id={`length-${item.id}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={
                                                    partialRows[item.id]
                                                        ?.actual_length ?? ''
                                                }
                                                onChange={(e) =>
                                                    updatePartial(
                                                        item.id,
                                                        'actual_length',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="0"
                                            />
                                        </Field>
                                        <Field
                                            label={`Harga aktual / ${item.unit_name}`}
                                            htmlFor={`actual-price-${item.id}`}
                                            optional
                                            hint={`Acuan PO: ${rupiah(item.unit_price)}. Harga ini memperbarui HPP rata-rata.`}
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
                                    </div>
                                </div>
                            ))}
                        </div>
                    </FormSection>

                    <FormSection
                        step={4}
                        title="Catatan & Override"
                        description="Gunakan override hanya bila qty melewati toleransi dan sertakan alasannya."
                        accent
                    >
                        <div>
                            <Field
                                label="Catatan penerimaan (GR)"
                                htmlFor="gr-notes"
                                optional
                                error={pageErrors.notes}
                                hint="Ikut tersimpan di dokumen penerimaan, maksimal 500 karakter. Gunakan untuk kondisi barang."
                            >
                                <textarea
                                    id="gr-notes"
                                    rows={2}
                                    className="input"
                                    maxLength={500}
                                    value={grNotes}
                                    onChange={(e) => setGrNotes(e.target.value)}
                                    placeholder="cth. 1 roll basah, diterima dengan catatan"
                                />
                            </Field>
                            <p className="t-muted num mt-1 text-right text-[10px]">
                                {grNotes.length}/500 karakter
                            </p>
                        </div>

                        {canOverrideTolerance ? (
                            <div className="mt-4 rounded-2xl border border-[color-mix(in_srgb,var(--warn)_40%,transparent)] bg-[var(--surface-2)] p-3.5">
                                <label className="flex items-start gap-2.5 text-xs font-semibold">
                                    <input
                                        type="checkbox"
                                        className="mt-0.5"
                                        checked={overrideTolerance}
                                        onChange={(e) => {
                                            setOverrideTolerance(
                                                e.target.checked,
                                            );
                                            setPartialError(null);
                                        }}
                                    />
                                    <span>
                                        Override toleransi lebih dari{' '}
                                        {grTolerancePercent}%
                                        <span className="t-muted mt-0.5 block text-[11px] font-normal">
                                            Hanya untuk Admin. Stok tetap
                                            bertambah sesuai qty yang diisi, dan
                                            alasan tercatat di catatan PO
                                            sebagai [GR OVERRIDE].
                                        </span>
                                    </span>
                                </label>

                                {overrideTolerance && (
                                    <>
                                        <Field
                                            label="Alasan override"
                                            htmlFor="override-reason"
                                            className="mt-3"
                                            required
                                            error={
                                                needsOverrideReason
                                                    ? 'Alasan override wajib diisi sebelum menyimpan.'
                                                    : pageErrors.override_reason
                                            }
                                            hint="Jelaskan dasar persetujuan, maksimal 255 karakter."
                                        >
                                            <textarea
                                                id="override-reason"
                                                rows={2}
                                                className="input"
                                                maxLength={255}
                                                value={overrideReason}
                                                onChange={(e) =>
                                                    setOverrideReason(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. Vendor mengirim susulan, disetujui Direksi"
                                            />
                                        </Field>
                                        <p className="t-muted num mt-1 text-right text-[10px]">
                                            {overrideReason.length}/255 karakter
                                        </p>
                                    </>
                                )}
                            </div>
                        ) : (
                            <p className="t-muted mt-4 text-[11px]">
                                Override toleransi hanya tersedia untuk Admin.
                                Bila qty melebihi toleransi, kurangi qty atau
                                minta Admin mencatat penerimaannya.
                            </p>
                        )}

                        {hasRowIssues && (
                            <p
                                className="mt-3 text-[11px] font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                                aria-live="polite"
                            >
                                Perbaiki qty yang melebihi sisa + toleransi
                                sebelum menyimpan.
                            </p>
                        )}
                    </FormSection>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={receiveOrder !== null}
                title="Terima seluruh sisa PO?"
                description={
                    receiveOrder
                        ? `Semua sisa item PO ${receiveOrder.number} dicatat masuk ke gudang tujuan. PO menjadi Selesai bila seluruh qty terpenuhi.`
                        : undefined
                }
                confirmLabel="Terima Semua"
                processing={busy}
                onConfirm={confirmReceive}
                onClose={() => {
                    if (busy) return;

                    setReceiveOrder(null);
                    setReceiveAllError(null);
                }}
            >
                {receiveAllError && (
                    <div
                        className="mb-3 flex items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs font-medium text-[var(--bad)]"
                        role="alert"
                    >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{receiveAllError}</span>
                    </div>
                )}

                <FormErrorSummary
                    errors={pageErrors}
                    title="Penerimaan belum dapat disimpan"
                    className="mb-3"
                />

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
                    <Field
                        label="Gudang tujuan"
                        htmlFor="receive-all-warehouse"
                        required
                        error={pageErrors.warehouse_id}
                        hint="Gudang yang menampung barang datang. Stok dan lot dicatat di gudang ini."
                    >
                        <SearchableSelect
                            id="receive-all-warehouse"
                            value={receiveWarehouse}
                            onChange={setReceiveWarehouse}
                            options={warehouseOptions}
                            placeholder="Pilih gudang tujuan"
                            searchPlaceholder="Cari gudang…"
                            emptyMessage="Gudang tidak ditemukan"
                            invalid={!!pageErrors.warehouse_id}
                            describedBy={
                                pageErrors.warehouse_id
                                    ? 'receive-all-warehouse-error'
                                    : undefined
                            }
                        />
                    </Field>
                </div>

                <div className="mb-3">
                    <DatePicker
                        label="Tanggal penerimaan"
                        value={receiptDate}
                        onChange={setReceiptDate}
                        fullWidth
                    />
                    {pageErrors.receipt_date && (
                        <p
                            className="mt-1 text-[11px] font-medium"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {pageErrors.receipt_date}
                        </p>
                    )}
                </div>

                <Field
                    label="Catatan penerimaan (GR)"
                    htmlFor="receive-all-notes"
                    optional
                    error={pageErrors.notes}
                    hint="Opsional, tersimpan di dokumen penerimaan."
                >
                    <textarea
                        id="receive-all-notes"
                        rows={2}
                        className="input"
                        maxLength={500}
                        value={grNotes}
                        onChange={(e) => setGrNotes(e.target.value)}
                        placeholder="cth. Diterima lengkap tanpa defect"
                    />
                </Field>

                <p className="t-muted mt-3 text-xs">
                    Qty diterima mengikuti sisa pesanan dan tidak memakai lot.
                    Untuk penerimaan sebagian atau pencatatan lot per roll,
                    gunakan tombol Terima Parsial.
                </p>
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
