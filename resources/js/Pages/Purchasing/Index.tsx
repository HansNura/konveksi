import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterReset, FilterSelect } from '@/Components/ui/FilterBar';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    ClipboardList,
    Download,
    PackageCheck,
    PackageSearch,
    Plus,
    X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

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
    pdf_url: string;
    items: OrderItem[];
};
type Receipt = {
    id: number;
    gr_number: string;
    purchase_order?: { po_number: string };
    warehouse?: { name: string };
};

const poStatus: Record<string, { label: string; className: string }> = {
    PENDING_APPROVAL: {
        label: 'Menunggu Approval',
        className: 'chip chip-warn',
    },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    ORDERED: { label: 'Dipesan', className: 'chip chip-neutral' },
    PARTIALLY_RECEIVED: {
        label: 'Diterima Sebagian',
        className: 'chip chip-warn',
    },
    COMPLETED: { label: 'Selesai', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
};

const statusMeta = (status: string) =>
    poStatus[status] ?? { label: status, className: 'chip chip-neutral' };

export default function PurchasingIndex({
    orders,
    vendors,
    warehouses,
    items,
    receipts,
    canCreate,
    canApprove,
    canReceive,
    canOverrideTolerance,
}: {
    orders: Order[];
    vendors: Vendor[];
    warehouses: Warehouse[];
    items: Item[];
    receipts: Receipt[];
    canCreate: boolean;
    canApprove: boolean;
    canReceive: boolean;
    canOverrideTolerance: boolean;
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
    const [busy, setBusy] = useState(false);
    const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [vendorFilter, setVendorFilter] = useState('');
    const [warehouseFilter, setWarehouseFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const debouncedQuery = useDebouncedValue(query);
    const filteredOrders = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return orders.filter((order) => {
            if (
                needle &&
                ![order.number, order.vendor, order.warehouse]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter && order.status !== statusFilter) return false;
            if (vendorFilter && order.vendor !== vendorFilter) return false;
            if (warehouseFilter && order.warehouse !== warehouseFilter) {
                return false;
            }
            if (dateFrom && order.order_date < dateFrom) return false;
            if (dateTo && order.order_date > dateTo) return false;

            return true;
        });
    }, [
        orders,
        debouncedQuery,
        statusFilter,
        vendorFilter,
        warehouseFilter,
        dateFrom,
        dateTo,
    ]);
    const pagination = usePagination(filteredOrders);
    const [receiveOrder, setReceiveOrder] = useState<Order | null>(null);
    const [rejectOrder, setRejectOrder] = useState<Order | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [poOpen, setPoOpen] = useState(false);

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

    const resetItems = () =>
        form.setData('items', [
            {
                item_id: '',
                unit_name: 'METER',
                conversion_ratio: '1',
                qty: '',
                unit_price: '',
            },
        ]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('purchasing.store'), {
            onSuccess: () => {
                setPoOpen(false);
                resetItems();
            },
        });
    };

    const closeForm = () => {
        setPoOpen(false);
        resetItems();
    };

    const updateLine = (index: number, key: string, value: string) => {
        const next = form.data.items.map((line, i) =>
            i === index ? { ...line, [key]: value } : line,
        );
        form.setData('items', next);
    };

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
    };

    const submitPartial = (event: FormEvent) => {
        event.preventDefault();
        if (!partialOrder) return;

        setBusy(true);
        router.post(
            route('purchasing.receive', partialOrder.id),
            {
                warehouse_id: receiveWarehouse,
                receipt_date: today(),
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
                override_reason: overrideTolerance
                    ? 'Override toleransi GR oleh Admin'
                    : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => setPartialOrder(null),
                onFinish: () => setBusy(false),
            },
        );
    };

    const approve = (order: Order) => {
        setBusy(true);
        router.post(
            route('purchasing.approve', order.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
            },
        );
    };

    const confirmCancel = () => {
        if (!cancelOrder) return;

        setBusy(true);
        router.post(
            route('purchasing.cancel', cancelOrder.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelOrder(null),
                onFinish: () => setBusy(false),
            },
        );
    };

    const confirmReject = () => {
        if (!rejectOrder || rejectReason.trim() === '') return;

        setBusy(true);
        router.post(
            route('purchasing.reject', rejectOrder.id),
            { reason: rejectReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectOrder(null);
                    setRejectReason('');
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
                receipt_date: today(),
            },
            {
                preserveScroll: true,
                onSuccess: () => setReceiveOrder(null),
                onFinish: () => setBusy(false),
            },
        );
    };

    const pendingApproval = orders.filter(
        (order) => order.status === 'PENDING_APPROVAL',
    );
    const receivable = orders.filter(
        (order) =>
            ![
                'COMPLETED',
                'CANCELLED',
                'PENDING_APPROVAL',
                'REJECTED',
            ].includes(order.status),
    );
    const filteredValue = filteredOrders.reduce(
        (total, order) => total + order.total_amount,
        0,
    );
    const orderedQty = filteredOrders.reduce(
        (total, order) =>
            total +
            order.items.reduce((sum, item) => sum + item.ordered_qty, 0),
        0,
    );
    const receivedQty = filteredOrders.reduce(
        (total, order) =>
            total +
            order.items.reduce((sum, item) => sum + item.received_qty, 0),
        0,
    );
    const completion = orderedQty
        ? Math.round((receivedQty / orderedQty) * 100)
        : 0;
    const activeFilters = [
        query.trim(),
        statusFilter,
        vendorFilter,
        warehouseFilter,
        dateFrom,
        dateTo,
    ].filter(Boolean).length;
    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setVendorFilter('');
        setWarehouseFilter('');
        setDateFrom('');
        setDateTo('');
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengadaan" />

            <PageHeader
                title="Purchase Order"
                subtitle="Buat PO vendor, setujui, lalu terima barang per gudang."
                breadcrumb={[
                    { label: 'Pengadaan' },
                    { label: 'Purchase Order' },
                ]}
                actions={
                    <>
                        {canCreate && (
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={() => setPoOpen(true)}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Buat PO
                            </button>
                        )}
                        <a
                            href={route('purchasing.export')}
                            className="btn btn-soft btn-sm"
                        >
                            <Download className="h-3.5 w-3.5" />
                            Ekspor PO
                        </a>
                    </>
                }
            />

            <div className="flex min-w-0 flex-col gap-5">
                {canApprove && pendingApproval.length > 0 && (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader
                            title="Menunggu Approval PO"
                            description={`${pendingApproval.length} PO perlu keputusan Direksi sebelum diterima gudang.`}
                        />

                        <div className="flex flex-col gap-2">
                            {pendingApproval.map((order) => (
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
                                            className="btn btn-ink btn-sm"
                                            onClick={() => approve(order)}
                                            disabled={busy}
                                        >
                                            Setujui
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            onClick={() =>
                                                setRejectOrder(order)
                                            }
                                            disabled={busy}
                                        >
                                            Tolak
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <KpiGrid>
                    <StatCard
                        label="Nilai PO terfilter"
                        value={
                            <CountUp value={filteredValue} format={rupiah} />
                        }
                        icon={ClipboardList}
                        tone="brand"
                    />
                    <StatCard
                        label="Menunggu approval"
                        value={<CountUp value={pendingApproval.length} />}
                        icon={ClipboardList}
                        tone="warn"
                    />
                    <StatCard
                        label="Belum diterima"
                        value={<CountUp value={receivable.length} />}
                        icon={PackageSearch}
                        tone="info"
                    />
                    <StatCard
                        label="Completion"
                        value={`${completion}%`}
                        icon={PackageCheck}
                        tone="ok"
                        hint={`${receivedQty} / ${orderedQty} qty`}
                    />
                </KpiGrid>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Purchase Order"
                        description={`${filteredOrders.length} dari ${orders.length} PO tercatat · progres penerimaan per item.`}
                    />

                    <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nomor PO / vendor…"
                        />
                        <select
                            className="select"
                            aria-label="Filter status PO"
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                        >
                            <option value="">Semua status</option>
                            {Object.entries(poStatus).map(([value, meta]) => (
                                <option key={value} value={value}>
                                    {meta.label}
                                </option>
                            ))}
                        </select>
                        <select
                            className="select"
                            aria-label="Filter vendor"
                            value={vendorFilter}
                            onChange={(event) =>
                                setVendorFilter(event.target.value)
                            }
                        >
                            <option value="">Semua vendor</option>
                            {vendors.map((vendor) => (
                                <option key={vendor.id} value={vendor.name}>
                                    {vendor.name}
                                </option>
                            ))}
                        </select>
                        <input
                            className="input"
                            type="date"
                            aria-label="Tanggal PO dari"
                            value={dateFrom}
                            onChange={(event) =>
                                setDateFrom(event.target.value)
                            }
                        />
                        <input
                            className="input"
                            type="date"
                            aria-label="Tanggal PO sampai"
                            value={dateTo}
                            onChange={(event) => setDateTo(event.target.value)}
                        />
                        <FilterSelect
                            label="Filter gudang"
                            value={warehouseFilter}
                            onChange={setWarehouseFilter}
                            allLabel="Semua gudang"
                            options={warehouses.map((warehouse) => ({
                                value: warehouse.name,
                                label: warehouse.name,
                            }))}
                        />
                    </div>
                    <FilterReset
                        onClick={resetFilters}
                        activeCount={activeFilters}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data" style={{ minWidth: 860 }}>
                            <thead>
                                <tr>
                                    <th scope="col">PO</th>
                                    <th scope="col">Vendor</th>
                                    <th scope="col">Gudang</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Total
                                    </th>
                                    <th scope="col">Progres</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagination.paged.map((order) => {
                                    const status = statusMeta(order.status);

                                    return (
                                        <tr key={order.id}>
                                            <td className="whitespace-nowrap">
                                                <p className="num t-strong font-mono text-xs font-semibold">
                                                    {order.number}
                                                </p>
                                                <p className="t-muted num mt-0.5 text-[11px]">
                                                    {order.order_date}
                                                </p>
                                                <a
                                                    href={order.pdf_url}
                                                    className="t-brand text-[11px] font-semibold hover:underline"
                                                >
                                                    PDF
                                                </a>
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {order.vendor ?? '—'}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {order.warehouse ?? '—'}
                                            </td>
                                            <td>
                                                <span
                                                    className={status.className}
                                                >
                                                    {status.label}
                                                </span>
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {rupiah(order.total_amount)}
                                            </td>
                                            <td className="t-muted num text-[11px]">
                                                {order.items.map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="whitespace-nowrap"
                                                    >
                                                        {item.sku}:{' '}
                                                        {item.received_qty}/
                                                        {item.ordered_qty}{' '}
                                                        {item.unit_name}
                                                    </div>
                                                ))}
                                            </td>
                                            <td className="whitespace-nowrap text-right">
                                                {canCreate &&
                                                    ![
                                                        'COMPLETED',
                                                        'CANCELLED',
                                                    ].includes(
                                                        order.status,
                                                    ) && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger btn-xs"
                                                            onClick={() =>
                                                                setCancelOrder(
                                                                    order,
                                                                )
                                                            }
                                                            disabled={busy}
                                                        >
                                                            Batalkan
                                                        </button>
                                                    )}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {orders.length === 0 && (
                                    <tr>
                                        <td colSpan={7}>
                                            <EmptyState
                                                icon={ClipboardList}
                                                title="Belum ada PO"
                                                description={
                                                    canCreate
                                                        ? 'Buat PO pertama lewat tombol "Buat PO" di atas.'
                                                        : 'Belum ada purchase order yang tercatat.'
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={pagination.page}
                        pageCount={pagination.pageCount}
                        total={pagination.total}
                        perPage={pagination.perPage}
                        start={pagination.start}
                        onPageChange={pagination.setPage}
                        onPerPageChange={pagination.setPerPage}
                        label="PO"
                    />
                </section>

                {canReceive && (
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

                        {receivable.length === 0 ? (
                            <EmptyState
                                icon={PackageCheck}
                                title="Tidak ada PO siap terima"
                                description="PO yang sudah disetujui dan belum selesai akan muncul di sini."
                            />
                        ) : (
                            <div className="flex flex-col gap-2">
                                {receivable.map((order) => (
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
                                                    {item.ordered_qty -
                                                        item.received_qty}{' '}
                                                    {item.unit_name}
                                                </p>
                                            </div>
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                <Field
                                                    label="Qty diterima"
                                                    htmlFor={`received-${item.id}`}
                                                >
                                                    <input
                                                        id={`received-${item.id}`}
                                                        className="input"
                                                        type="number"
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
                                                >
                                                    <input
                                                        id={`defect-${item.id}`}
                                                        className="input"
                                                        type="number"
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
                                        Override toleransi &gt;5% (Admin)
                                    </label>
                                )}

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <button
                                        type="submit"
                                        className="btn btn-ink btn-sm"
                                        disabled={busy}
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
                                </div>
                            </form>
                        )}

                        <div className="mt-4">
                            <SectionHeader
                                title="Penerimaan Terakhir"
                                description={`${receipts.length} dokumen penerimaan.`}
                            />
                            <p className="table-hint">
                                Geser ke samping untuk kolom lain →
                            </p>
                            <div className="table-wrap">
                                <table
                                    className="data"
                                    style={{ minWidth: 480 }}
                                >
                                    <thead>
                                        <tr>
                                            <th scope="col">No. Penerimaan</th>
                                            <th scope="col">PO</th>
                                            <th scope="col">Gudang</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {receipts.map((receipt) => (
                                            <tr key={receipt.id}>
                                                <td className="num t-strong whitespace-nowrap font-mono text-[11px] font-semibold">
                                                    {receipt.gr_number}
                                                </td>
                                                <td className="num t-muted whitespace-nowrap font-mono text-[11px]">
                                                    {receipt.purchase_order
                                                        ?.po_number ?? '—'}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {receipt.warehouse?.name ??
                                                        '—'}
                                                </td>
                                            </tr>
                                        ))}
                                        {receipts.length === 0 && (
                                            <tr>
                                                <td colSpan={3}>
                                                    <EmptyState
                                                        icon={PackageSearch}
                                                        title="Belum ada penerimaan"
                                                        description="Dokumen GR akan terbit setelah PO diterima."
                                                    />
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                )}
            </div>

            <ConfirmDialog
                open={cancelOrder !== null}
                title="Batalkan purchase order?"
                description={
                    cancelOrder
                        ? `PO ${cancelOrder.number} akan berstatus dibatalkan dan tidak bisa diterima.`
                        : undefined
                }
                confirmLabel="Batalkan PO"
                tone="danger"
                processing={busy}
                onConfirm={confirmCancel}
                onClose={() => setCancelOrder(null)}
            />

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
                <p className="t-muted text-xs">
                    Qty diterima mengikuti sisa pesanan. Untuk penerimaan
                    sebagian atau pencatatan lot, gunakan tombol Parsial.
                </p>
            </ConfirmDialog>

            <ConfirmDialog
                open={rejectOrder !== null}
                title="Tolak purchase order?"
                description={
                    rejectOrder
                        ? `PO ${rejectOrder.number} akan ditolak dan tidak dapat diproses lagi.`
                        : undefined
                }
                confirmLabel="Tolak PO"
                tone="danger"
                processing={busy}
                onConfirm={confirmReject}
                onClose={() => {
                    setRejectOrder(null);
                    setRejectReason('');
                }}
            >
                <Field
                    label="Alasan penolakan"
                    htmlFor="reject-reason"
                    hint="Alasan wajib diisi agar vendor dapat menindaklanjuti."
                >
                    <textarea
                        id="reject-reason"
                        rows={3}
                        className="input"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="cth. Harga di atas kesepakatan"
                    />
                </Field>
                {rejectReason.trim() === '' && (
                    <p
                        className="mt-2 text-[11px] font-medium"
                        style={{ color: 'var(--bad)' }}
                        role="alert"
                    >
                        Alasan penolakan belum diisi.
                    </p>
                )}
            </ConfirmDialog>

            <FormDialog
                open={poOpen}
                title="Buat Purchase Order"
                description="Vendor, gudang tujuan, dan baris barang."
                submitLabel="Simpan PO"
                processing={form.processing}
                size="xl"
                onClose={closeForm}
                onSubmit={submit}
            >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field
                        label="Vendor"
                        htmlFor="po-vendor"
                        error={form.errors.vendor_id}
                    >
                        <select
                            id="po-vendor"
                            className="select"
                            value={form.data.vendor_id}
                            onChange={(e) =>
                                form.setData('vendor_id', e.target.value)
                            }
                        >
                            {vendors.map((vendor) => (
                                <option key={vendor.id} value={vendor.id}>
                                    {vendor.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label="Gudang tujuan"
                        htmlFor="po-warehouse"
                        error={form.errors.warehouse_id}
                    >
                        <select
                            id="po-warehouse"
                            className="select"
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
                    </Field>
                    <Field
                        label="Tanggal PO"
                        htmlFor="po-order-date"
                        error={form.errors.order_date}
                    >
                        <input
                            id="po-order-date"
                            type="date"
                            className="input"
                            value={form.data.order_date}
                            onChange={(e) =>
                                form.setData('order_date', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Perkiraan datang"
                        htmlFor="po-expected-date"
                        error={form.errors.expected_delivery_date}
                    >
                        <input
                            id="po-expected-date"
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
                    </Field>
                </div>

                <div className="mb-2 mt-5 flex flex-wrap items-center justify-between gap-2">
                    <p className="t-strong text-xs font-semibold">
                        Baris barang
                    </p>
                    <p className="t-muted text-[11px]">
                        {form.data.items.length} baris · isi barang, qty, dan
                        harga satuan.
                    </p>
                </div>

                <div className="flex flex-col gap-2">
                    {form.data.items.map((line, index) => (
                        <div key={index} className="subcard p-3">
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <p className="t-muted text-[11px] font-semibold">
                                    Baris {index + 1}
                                </p>
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-xs"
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
                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                <Field
                                    label="Barang"
                                    htmlFor={`po-line-item-${index}`}
                                    className="sm:col-span-2 lg:col-span-4"
                                >
                                    <select
                                        id={`po-line-item-${index}`}
                                        className="select"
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
                                </Field>
                                <Field
                                    label="Satuan"
                                    htmlFor={`po-line-unit-${index}`}
                                >
                                    <input
                                        id={`po-line-unit-${index}`}
                                        className="input"
                                        value={line.unit_name}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'unit_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="cth. ROLL"
                                    />
                                </Field>
                                <Field
                                    label="Rasio konversi"
                                    htmlFor={`po-line-ratio-${index}`}
                                >
                                    <input
                                        id={`po-line-ratio-${index}`}
                                        className="input"
                                        type="number"
                                        value={line.conversion_ratio}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'conversion_ratio',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Qty"
                                    htmlFor={`po-line-qty-${index}`}
                                >
                                    <input
                                        id={`po-line-qty-${index}`}
                                        className="input"
                                        type="number"
                                        value={line.qty}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'qty',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Harga satuan"
                                    htmlFor={`po-line-price-${index}`}
                                >
                                    <input
                                        id={`po-line-price-${index}`}
                                        className="input"
                                        type="number"
                                        value={line.unit_price}
                                        onChange={(e) =>
                                            updateLine(
                                                index,
                                                'unit_price',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    className="btn btn-soft btn-sm mt-3 w-full"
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

                {Object.entries(form.errors).length > 0 && (
                    <div className="mt-3 flex flex-col gap-1" role="alert">
                        {Object.entries(form.errors).map(([key, error]) => (
                            <p
                                key={key}
                                className="text-[11px] font-medium"
                                style={{ color: 'var(--bad)' }}
                            >
                                {error}
                            </p>
                        ))}
                    </div>
                )}
            </FormDialog>
        </AuthenticatedLayout>
    );
}
