import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterDate,
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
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
    expected_delivery_date?: string | null;
    notes?: string | null;
    status: string;
    total_amount: number;
    pdf_url: string;
    items: OrderItem[];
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

/** Ambang approval PO (config konveksi.po_approval_threshold). */
const defaultApprovalThreshold = 5_000_000;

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

export default function PurchasingIndex({
    orders,
    vendors,
    warehouses,
    items,
    canCreate,
    canApprove,
    poApprovalThreshold = defaultApprovalThreshold,
}: {
    orders: Order[];
    vendors: Vendor[];
    warehouses: Warehouse[];
    items: Item[];
    canCreate: boolean;
    canApprove: boolean;
    poApprovalThreshold?: number;
}) {
    const [busy, setBusy] = useState(false);
    const [approveOrder, setApproveOrder] = useState<Order | null>(null);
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

    const lineSubtotal = (line: { qty: string; unit_price: string }): number =>
        (Number(line.qty) || 0) * (Number(line.unit_price) || 0);

    const formTotal = form.data.items.reduce(
        (total, line) => total + lineSubtotal(line),
        0,
    );
    const approvalLimit = Number(poApprovalThreshold) || 0;
    const needsApproval = approvalLimit > 0 && formTotal >= approvalLimit;
    const thresholdPercent = approvalLimit
        ? Math.min(100, Math.round((formTotal / approvalLimit) * 100))
        : 100;

    const fieldError = (key: string): string | undefined =>
        errorText((form.errors as Record<string, unknown>)[key]);

    const errorMessages = useMemo(() => {
        const seen = new Set<string>();
        const list: string[] = [];

        Object.values(form.errors as Record<string, unknown>).forEach(
            (value) => {
                const text = errorText(value);

                if (text && !seen.has(text)) {
                    seen.add(text);
                    list.push(text);
                }
            },
        );

        return list;
    }, [form.errors]);

    const approve = () => {
        if (!approveOrder) return;

        setBusy(true);
        router.post(
            route('purchasing.approve', approveOrder.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setApproveOrder(null),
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
    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusMeta(statusFilter).label}`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (vendorFilter) {
        filterChips.push({
            key: 'vendor',
            label: `Vendor: ${vendorFilter}`,
            onClear: () => setVendorFilter(''),
        });
    }
    if (warehouseFilter) {
        filterChips.push({
            key: 'warehouse',
            label: `Gudang: ${warehouseFilter}`,
            onClear: () => setWarehouseFilter(''),
        });
    }
    if (dateFrom) {
        filterChips.push({
            key: 'date-from',
            label: `Dari: ${dateFrom}`,
            onClear: () => setDateFrom(''),
        });
    }
    if (dateTo) {
        filterChips.push({
            key: 'date-to',
            label: `Sampai: ${dateTo}`,
            onClear: () => setDateTo(''),
        });
    }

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
                subtitle="Buat PO vendor dan setujui sebelum barang diterima gudang."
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
                                        <p className="t-muted num mt-0.5 text-[11px]">
                                            ETA{' '}
                                            {order.expected_delivery_date ??
                                                'belum ditentukan'}
                                            {order.warehouse
                                                ? ` · ${order.warehouse}`
                                                : ''}
                                        </p>
                                        {order.notes && (
                                            <p className="t-muted mt-1 line-clamp-2 text-[11px] italic">
                                                “{order.notes}”
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-ink btn-sm"
                                            onClick={() =>
                                                setApproveOrder(order)
                                            }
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

                <FilterCard
                    title="Filter Purchase Order"
                    description="Saring PO berdasarkan nomor, status, vendor, gudang, dan tanggal."
                    summary={`${filteredOrders.length} dari ${orders.length} PO`}
                    chips={filterChips}
                    emptyText="Menampilkan semua purchase order yang tercatat."
                >
                    <FilterBar
                        columns={4}
                        action={
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={activeFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nomor PO / vendor…"
                        />
                        <FilterSelect
                            label="Filter status PO"
                            value={statusFilter}
                            onChange={setStatusFilter}
                            allLabel="Semua status"
                            options={Object.entries(poStatus).map(
                                ([value, meta]) => ({
                                    value,
                                    label: meta.label,
                                }),
                            )}
                        />
                        <FilterSelect
                            label="Filter vendor"
                            value={vendorFilter}
                            onChange={setVendorFilter}
                            allLabel="Semua vendor"
                            options={vendors.map((vendor) => ({
                                value: vendor.name,
                                label: vendor.name,
                            }))}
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
                        <FilterDate
                            label="Tanggal PO dari"
                            value={dateFrom}
                            onChange={setDateFrom}
                        />
                        <FilterDate
                            label="Tanggal PO sampai"
                            value={dateTo}
                            onChange={setDateTo}
                        />
                    </FilterBar>
                </FilterCard>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Purchase Order"
                        description={`${filteredOrders.length} dari ${orders.length} PO tercatat · progres penerimaan per item.`}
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
                                                {order.expected_delivery_date && (
                                                    <p className="t-muted num mt-0.5 text-[11px]">
                                                        ETA{' '}
                                                        {
                                                            order.expected_delivery_date
                                                        }
                                                    </p>
                                                )}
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
            </div>

            <ConfirmDialog
                open={approveOrder !== null}
                title="Setujui purchase order?"
                description={
                    approveOrder
                        ? `${approveOrder.number} · ${approveOrder.vendor} · ${rupiah(approveOrder.total_amount)}`
                        : undefined
                }
                confirmLabel="Setujui PO"
                processing={busy}
                onConfirm={approve}
                onClose={() => setApproveOrder(null)}
            >
                {approveOrder && (
                    <div>
                        <dl className="mb-3 grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl border p-3 text-[11px] sm:grid-cols-3">
                            <div className="min-w-0">
                                <dt className="t-muted">Tanggal PO</dt>
                                <dd className="num t-strong font-semibold">
                                    {approveOrder.order_date}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Perkiraan datang</dt>
                                <dd className="num t-strong font-semibold">
                                    {approveOrder.expected_delivery_date ?? '—'}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Gudang tujuan</dt>
                                <dd className="t-strong truncate font-semibold">
                                    {approveOrder.warehouse ?? '—'}
                                </dd>
                            </div>
                            <div className="col-span-2 min-w-0 sm:col-span-3">
                                <dt className="t-muted">Catatan PO</dt>
                                <dd className="whitespace-pre-line">
                                    {approveOrder.notes ?? '—'}
                                </dd>
                            </div>
                        </dl>
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Barang</th>
                                        <th scope="col" className="text-right">
                                            Qty
                                        </th>
                                        <th scope="col" className="text-right">
                                            Harga
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {approveOrder.items.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                {item.name ?? item.sku} ·{' '}
                                                {item.unit_name}
                                            </td>
                                            <td className="num text-right">
                                                {item.ordered_qty}
                                            </td>
                                            <td className="num text-right">
                                                {rupiah(
                                                    item.ordered_qty *
                                                        item.unit_price,
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </ConfirmDialog>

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
                    <div>
                        <DatePicker
                            label="Tanggal PO"
                            value={form.data.order_date}
                            onChange={(value) =>
                                form.setData('order_date', value)
                            }
                            fullWidth
                        />
                        {fieldError('order_date') && (
                            <p
                                className="mt-1 text-[11px] font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                            >
                                {fieldError('order_date')}
                            </p>
                        )}
                    </div>
                    <Field
                        label="Perkiraan datang"
                        htmlFor="po-expected-date"
                        error={fieldError('expected_delivery_date')}
                        hint="Opsional, tidak lebih awal dari tanggal PO."
                    >
                        <input
                            id="po-expected-date"
                            type="date"
                            className="input"
                            min={form.data.order_date || undefined}
                            value={form.data.expected_delivery_date}
                            onChange={(e) =>
                                form.setData(
                                    'expected_delivery_date',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Catatan PO"
                        htmlFor="po-notes"
                        className="sm:col-span-2 lg:col-span-4"
                        error={fieldError('notes')}
                        hint="Ikut tercetak di PDF PO dan tampil pada kartu approval."
                    >
                        <textarea
                            id="po-notes"
                            rows={2}
                            className="input"
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            placeholder="cth. Kirim bertahap, pecah 2 pengiriman"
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
                                    error={fieldError(`items.${index}.item_id`)}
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
                                    error={fieldError(`items.${index}.qty`)}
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
                                    error={fieldError(
                                        `items.${index}.unit_price`,
                                    )}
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
                            <p className="t-muted num mt-2 text-right text-[11px]">
                                Subtotal baris:{' '}
                                <span
                                    className="t-strong font-semibold"
                                    style={{
                                        color:
                                            lineSubtotal(line) > 0
                                                ? 'var(--text)'
                                                : 'var(--text-2)',
                                    }}
                                >
                                    {rupiah(lineSubtotal(line))}
                                </span>
                            </p>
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

                <div className="subcard mt-3 p-3" aria-live="polite">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="t-muted text-[11px] font-semibold uppercase">
                                Total PO (subtotal baris)
                            </p>
                            <p className="num display t-strong text-lg font-bold">
                                {rupiah(formTotal)}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="t-muted text-[11px]">
                                Ambang approval Direksi
                            </p>
                            <p className="num t-strong text-xs font-semibold">
                                {rupiah(approvalLimit)}
                            </p>
                        </div>
                    </div>

                    <div
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ background: 'var(--surface-2)' }}
                        role="presentation"
                    >
                        <div
                            className="h-full rounded-full transition-all"
                            style={{
                                width: `${thresholdPercent}%`,
                                background: needsApproval
                                    ? 'var(--warn)'
                                    : 'var(--brand)',
                            }}
                        />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                            className={
                                needsApproval
                                    ? 'chip chip-warn'
                                    : 'chip chip-ok'
                            }
                        >
                            {needsApproval
                                ? 'Perlu approval Direksi'
                                : 'Langsung dipesan (di bawah ambang)'}
                        </span>
                        <span className="t-muted num text-[11px]">
                            {thresholdPercent}% dari ambang
                        </span>
                        {needsApproval && (
                            <span className="t-muted text-[11px]">
                                PO akan berstatus PENDING_APPROVAL setelah
                                disimpan.
                            </span>
                        )}
                    </div>
                </div>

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
        </AuthenticatedLayout>
    );
}
