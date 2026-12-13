import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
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
    AlertCircle,
    ClipboardList,
    Download,
    PackageCheck,
    PackageSearch,
    Plus,
    Trash2,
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

/** Tanggal ISO (yyyy-mm-dd) menjadi dd/mm/yyyy untuk teks bantu. */
const readableDate = (value?: string): string => {
    if (!value) return 'belum dipilih';

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
};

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
    const [rejectAttempted, setRejectAttempted] = useState(false);
    const [poOpen, setPoOpen] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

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

    /** Validasi client, disamakan dengan aturan server PurchaseOrderController::store. */
    const orderIssue = (): string | null => {
        if (!form.data.order_date) {
            return 'Tentukan tanggal PO terlebih dahulu.';
        }

        if (!form.data.vendor_id) {
            return 'Pilih vendor pengirim terlebih dahulu.';
        }

        if (
            form.data.expected_delivery_date &&
            form.data.order_date &&
            form.data.expected_delivery_date < form.data.order_date
        ) {
            return 'Perkiraan datang tidak boleh lebih awal dari tanggal PO.';
        }

        if (form.data.items.length === 0) {
            return 'Tambahkan minimal satu baris barang sebelum menyimpan PO.';
        }

        for (let index = 0; index < form.data.items.length; index++) {
            const line = form.data.items[index];
            const label = `baris ${index + 1}`;

            if (!line.item_id) {
                return `Pilih barang pada ${label}.`;
            }

            if (line.unit_name.trim() === '') {
                return `Isi satuan pada ${label}, misalnya METER atau PACK.`;
            }

            if (!(Number(line.conversion_ratio) > 0)) {
                return `Rasio konversi ${label} harus lebih dari 0. Isi 1 bila satuan PO sama dengan satuan dasar.`;
            }

            if (!(Number(line.qty) > 0)) {
                return `Qty ${label} harus lebih dari 0.`;
            }

            if (line.unit_price.trim() === '' || Number(line.unit_price) < 0) {
                return `Isi harga satuan pada ${label}. Isi 0 bila barang gratis.`;
            }
        }

        return null;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const issue = orderIssue();

        if (issue) {
            setFormError(issue);

            return;
        }

        setFormError(null);
        form.post(route('purchasing.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setPoOpen(false);
                setFormError(null);
                resetItems();
            },
        });
    };

    const openPoForm = () => {
        setFormError(null);
        setPoOpen(true);
    };

    const closeForm = () => {
        setPoOpen(false);
        setFormError(null);
        resetItems();
    };

    const hasReceipts = (order: Order): boolean =>
        order.items.some((item) => item.received_qty > 0);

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

    const vendorOptions = useMemo(
        () => [
            { value: '', label: 'Pilih vendor' },
            ...vendors.map((vendor) => ({
                value: String(vendor.id),
                label: vendor.name,
            })),
        ],
        [vendors],
    );
    const vendorFilterOptions = useMemo(
        () => [
            { value: '', label: 'Semua vendor' },
            ...vendors.map((vendor) => ({
                value: vendor.name,
                label: vendor.name,
            })),
        ],
        [vendors],
    );
    const warehouseOptions = useMemo(
        () => [
            { value: '', label: 'Belum ditentukan' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
            })),
        ],
        [warehouses],
    );
    const warehouseFilterOptions = useMemo(
        () => [
            { value: '', label: 'Semua gudang' },
            ...warehouses.map((warehouse) => ({
                value: warehouse.name,
                label: warehouse.name,
            })),
        ],
        [warehouses],
    );
    const poItemOptions = useMemo(
        () => [
            { value: '', label: 'Pilih barang' },
            ...items.map((item) => ({
                value: String(item.id),
                label: item.name,
                description: `Satuan dasar ${item.base_unit}`,
                meta: item.sku,
            })),
        ],
        [items],
    );

    /** Ringkasan error server: array/nested dirapikan menjadi satu pesan per kunci. */
    const summaryErrors = useMemo(() => {
        const bag: Record<string, string> = {};

        Object.entries(form.errors as Record<string, unknown>).forEach(
            ([key, value]) => {
                const text = errorText(value);

                if (text) bag[key] = text;
            },
        );

        return bag;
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
        if (!cancelOrder || hasReceipts(cancelOrder)) return;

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
        if (!rejectOrder) return;

        if (rejectReason.trim() === '') {
            setRejectAttempted(true);

            return;
        }

        setBusy(true);
        router.post(
            route('purchasing.reject', rejectOrder.id),
            { reason: rejectReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectOrder(null);
                    setRejectReason('');
                    setRejectAttempted(false);
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    const closeReject = () => {
        setRejectOrder(null);
        setRejectReason('');
        setRejectAttempted(false);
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
                                onClick={openPoForm}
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
                        columns={5}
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
                        <label className="sr-only" htmlFor="po-vendor-filter">
                            Filter vendor
                        </label>
                        <SearchableSelect
                            id="po-vendor-filter"
                            value={vendorFilter}
                            onChange={setVendorFilter}
                            placeholder="Semua vendor"
                            searchPlaceholder="Cari vendor…"
                            emptyMessage="Vendor tidak ditemukan"
                            options={vendorFilterOptions}
                        />
                        <label
                            className="sr-only"
                            htmlFor="po-warehouse-filter"
                        >
                            Filter gudang
                        </label>
                        <SearchableSelect
                            id="po-warehouse-filter"
                            value={warehouseFilter}
                            onChange={setWarehouseFilter}
                            placeholder="Semua gudang"
                            searchPlaceholder="Cari gudang…"
                            emptyMessage="Gudang tidak ditemukan"
                            options={warehouseFilterOptions}
                        />
                        <DateRangePicker
                            label="Rentang tanggal PO"
                            value={{ start: dateFrom, end: dateTo }}
                            onChange={({ start, end }) => {
                                setDateFrom(start);
                                setDateTo(end);
                            }}
                            fullWidth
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
                                    const alreadyReceived = hasReceipts(order);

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
                                                        <div className="flex flex-col items-end gap-1">
                                                            <button
                                                                type="button"
                                                                className="btn btn-danger btn-xs"
                                                                onClick={() =>
                                                                    setCancelOrder(
                                                                        order,
                                                                    )
                                                                }
                                                                disabled={
                                                                    busy ||
                                                                    alreadyReceived
                                                                }
                                                                title={
                                                                    alreadyReceived
                                                                        ? 'PO sudah memiliki penerimaan — tidak dapat dibatalkan.'
                                                                        : 'Batalkan PO yang belum diterima gudang.'
                                                                }
                                                            >
                                                                Batalkan
                                                            </button>
                                                            {alreadyReceived && (
                                                                <span className="t-muted max-w-[140px] text-[10px] leading-tight">
                                                                    Sudah ada
                                                                    penerimaan
                                                                </span>
                                                            )}
                                                        </div>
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
                        <dl className="mb-3 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl border p-3 text-[11px] sm:grid-cols-3">
                            <div className="min-w-0">
                                <dt className="t-muted">Nomor PO</dt>
                                <dd className="num t-strong font-mono font-semibold">
                                    {approveOrder.number}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Vendor</dt>
                                <dd className="t-strong truncate font-semibold">
                                    {approveOrder.vendor ?? '—'}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Status saat ini</dt>
                                <dd>
                                    <span
                                        className={
                                            statusMeta(approveOrder.status)
                                                .className
                                        }
                                    >
                                        {statusMeta(approveOrder.status).label}
                                    </span>
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Tanggal PO</dt>
                                <dd className="num t-strong font-semibold">
                                    {readableDate(approveOrder.order_date)}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Perkiraan datang</dt>
                                <dd className="num t-strong font-semibold">
                                    {readableDate(
                                        approveOrder.expected_delivery_date ??
                                            undefined,
                                    )}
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
                                            Harga satuan
                                        </th>
                                        <th scope="col" className="text-right">
                                            Subtotal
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
                                                {rupiah(item.unit_price)}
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
                                <tfoot>
                                    <tr>
                                        <th scope="row" colSpan={3}>
                                            Total PO
                                        </th>
                                        <td className="num t-strong text-right font-bold">
                                            {rupiah(approveOrder.total_amount)}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        <p className="t-muted mt-3 text-[11px] leading-relaxed">
                            Setelah disetujui, PO boleh diterima gudang dan
                            persetujuan tercatat di audit trail atas nama Anda.
                            Sebelum disetujui, gudang belum dapat mencatat
                            barang masuk untuk PO ini.
                        </p>
                    </div>
                )}
            </ConfirmDialog>

            <ConfirmDialog
                open={cancelOrder !== null}
                title="Batalkan purchase order?"
                description={
                    cancelOrder
                        ? `PO ${cancelOrder.number} akan berstatus Dibatalkan dan tidak bisa diterima gudang. Tindakan ini tidak dapat dibatalkan.`
                        : undefined
                }
                confirmLabel="Batalkan PO"
                tone="danger"
                processing={busy}
                onConfirm={confirmCancel}
                onClose={() => setCancelOrder(null)}
            >
                {cancelOrder && (
                    <div className="rounded-xl border p-3 text-[11px]">
                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                            <div className="min-w-0">
                                <dt className="t-muted">Vendor</dt>
                                <dd className="t-strong truncate font-semibold">
                                    {cancelOrder.vendor ?? '—'}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Nilai PO</dt>
                                <dd className="num t-strong font-semibold">
                                    {rupiah(cancelOrder.total_amount)}
                                </dd>
                            </div>
                            <div className="col-span-2 min-w-0">
                                <dt className="t-muted">Barang</dt>
                                <dd className="num">
                                    {cancelOrder.items.length} baris ·{' '}
                                    {cancelOrder.items.reduce(
                                        (total, item) =>
                                            total + item.received_qty,
                                        0,
                                    )}{' '}
                                    qty sudah diterima
                                </dd>
                            </div>
                        </dl>
                        <p className="t-muted mt-2 leading-relaxed">
                            PO yang sudah memiliki penerimaan tidak dapat
                            dibatalkan. Gunakan penolakan atau selesaikan
                            penerimaan lebih dulu.
                        </p>
                    </div>
                )}
            </ConfirmDialog>

            <ConfirmDialog
                open={rejectOrder !== null}
                title="Tolak purchase order?"
                description={
                    rejectOrder
                        ? `PO ${rejectOrder.number} akan berstatus Ditolak, tidak dapat diproses, dan tidak dapat diterima gudang.`
                        : undefined
                }
                confirmLabel="Tolak PO"
                tone="danger"
                processing={busy}
                onConfirm={confirmReject}
                onClose={closeReject}
            >
                <Field
                    label="Alasan penolakan"
                    htmlFor="reject-reason"
                    required
                    error={
                        rejectAttempted && rejectReason.trim() === ''
                            ? 'Alasan penolakan wajib diisi sebelum menolak PO.'
                            : undefined
                    }
                    hint="Alasan tersimpan pada catatan PO agar vendor tahu bagian yang harus diperbaiki. Maksimal 255 karakter."
                >
                    <textarea
                        id="reject-reason"
                        rows={3}
                        className="input"
                        maxLength={255}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="cth. Harga di atas kesepakatan, mohon revisi penawaran"
                    />
                </Field>
                <p className="t-muted num mt-1 text-right text-[10px]">
                    {rejectReason.length}/255 karakter
                </p>
            </ConfirmDialog>

            <FormDialog
                open={poOpen}
                size="form"
                title="Form Purchase Order"
                description="Susun PO vendor baris demi baris, lalu lihat status akhir yang akan dipakai sistem begitu disimpan."
                submitLabel="Simpan PO"
                processing={form.processing}
                onClose={closeForm}
                onSubmit={submit}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <ClipboardList className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Total PO · {thresholdPercent}% ambang
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {rupiah(formTotal)}
                            </span>
                        </span>
                        <span
                            className={
                                needsApproval
                                    ? 'chip chip-warn'
                                    : 'chip chip-ok'
                            }
                        >
                            {needsApproval
                                ? 'Perlu approval'
                                : 'Di bawah ambang'}
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex flex-wrap items-center gap-1.5">
                        <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                        Status akhir:{' '}
                        <strong className="t-strong">
                            {needsApproval
                                ? 'Menunggu Approval Direksi'
                                : 'Dipesan ke vendor'}
                        </strong>
                        <span>
                            · {form.data.items.length} baris ·{' '}
                            {rupiah(formTotal)}
                        </span>
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    {formError && (
                        <div
                            className="flex items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs font-medium text-[var(--bad)]"
                            role="alert"
                        >
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{formError}</span>
                        </div>
                    )}

                    <FormErrorSummary
                        errors={summaryErrors}
                        title="PO belum dapat disimpan"
                        description="Perbaiki isian yang ditandai di bawah, lalu simpan ulang."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Ikuti lima langkah berikut. Bagian bertanda * wajib diisi, catatan dan perkiraan datang boleh dilewati."
                        steps={[
                            {
                                title: 'Pilih vendor & gudang tujuan',
                                description:
                                    'Vendor yang menerima PO dan gudang yang nanti menampung barang datang.',
                            },
                            {
                                title: 'Tentukan tanggal PO',
                                description:
                                    'Perkiraan datang opsional dan tidak boleh lebih awal dari tanggal PO.',
                            },
                            {
                                title: 'Tambahkan baris barang',
                                description:
                                    'Minimal satu baris: barang, satuan, rasio, qty, dan harga satuan.',
                            },
                            {
                                title: 'Periksa total & ambang approval',
                                description:
                                    'Total di atas ambang harus disetujui Direksi sebelum bisa diterima.',
                            },
                            {
                                title: 'Simpan & tindak lanjuti',
                                description:
                                    'PO tersimpan sebagai Dipesan atau Menunggu Approval sesuai total.',
                            },
                        ]}
                        note="Subtotal baris = qty × harga satuan. Total akhir, nomor PO, dan status approval dihitung ulang oleh server saat disimpan."
                    />

                    <FormSection
                        step={1}
                        title="Dokumen & Vendor"
                        description="Tentukan vendor pengirim, gudang tujuan, tanggal PO, dan perkiraan kedatangan."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-7">
                                <Field
                                    label="Vendor"
                                    htmlFor="po-vendor"
                                    required
                                    error={fieldError('vendor_id')}
                                    hint="Hanya vendor aktif yang tampil di daftar ini."
                                >
                                    <SearchableSelect
                                        id="po-vendor"
                                        value={form.data.vendor_id}
                                        onChange={(value) =>
                                            form.setData('vendor_id', value)
                                        }
                                        options={vendorOptions}
                                        placeholder="Pilih vendor"
                                        searchPlaceholder="Cari vendor…"
                                        emptyMessage="Vendor tidak ditemukan"
                                        invalid={!!fieldError('vendor_id')}
                                        describedBy={
                                            fieldError('vendor_id')
                                                ? 'po-vendor-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                            <div className="md:col-span-5">
                                <Field
                                    label="Gudang tujuan"
                                    htmlFor="po-warehouse"
                                    optional
                                    error={fieldError('warehouse_id')}
                                    hint="Gudang yang akan menerima barang. Boleh dikosongkan bila belum diputuskan."
                                >
                                    <SearchableSelect
                                        id="po-warehouse"
                                        value={form.data.warehouse_id}
                                        onChange={(value) =>
                                            form.setData('warehouse_id', value)
                                        }
                                        options={warehouseOptions}
                                        placeholder="Belum ditentukan"
                                        searchPlaceholder="Cari gudang tujuan…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        invalid={!!fieldError('warehouse_id')}
                                        describedBy={
                                            fieldError('warehouse_id')
                                                ? 'po-warehouse-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <div className="mb-1.5 flex items-center justify-between px-1">
                                    <label className="text-xs font-semibold">
                                        Tanggal PO{' '}
                                        <span className="text-[var(--brand)]">
                                            *
                                        </span>
                                    </label>
                                    <span className="t-muted text-[10px]">
                                        1 tanggal
                                    </span>
                                </div>
                                <DatePicker
                                    label="Tanggal PO"
                                    value={form.data.order_date}
                                    onChange={(value) =>
                                        form.setData('order_date', value)
                                    }
                                    fullWidth
                                    showLabel={false}
                                />
                                <p className="t-muted mt-1.5 flex items-center justify-between px-1 text-[11px]">
                                    <span>Format tampilan:</span>
                                    <span className="num font-semibold">
                                        {readableDate(form.data.order_date)}
                                    </span>
                                </p>
                                {fieldError('order_date') && (
                                    <p
                                        className="mt-1 px-1 text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                        role="alert"
                                    >
                                        {fieldError('order_date')}
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-6">
                                <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                                    <label className="text-xs font-semibold">
                                        Perkiraan Datang
                                    </label>
                                    {form.data.expected_delivery_date ? (
                                        <button
                                            type="button"
                                            className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                                            onClick={() =>
                                                form.setData(
                                                    'expected_delivery_date',
                                                    '',
                                                )
                                            }
                                        >
                                            Kosongkan
                                        </button>
                                    ) : (
                                        <span className="chip chip-neutral text-[10px]">
                                            Opsional
                                        </span>
                                    )}
                                </div>
                                <DatePicker
                                    label="Perkiraan Datang"
                                    value={form.data.expected_delivery_date}
                                    onChange={(value) =>
                                        form.setData(
                                            'expected_delivery_date',
                                            value,
                                        )
                                    }
                                    min={form.data.order_date || undefined}
                                    fullWidth
                                    showLabel={false}
                                />
                                <p className="t-muted mt-1 px-1 text-[11px]">
                                    Tidak boleh lebih awal dari tanggal PO.
                                    Tanggal ini menjadi ETA pada kartu approval.
                                </p>
                                {fieldError('expected_delivery_date') && (
                                    <p
                                        className="mt-1 px-1 text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                        role="alert"
                                    >
                                        {fieldError('expected_delivery_date')}
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-12">
                                <Field
                                    label="Catatan PO"
                                    htmlFor="po-notes"
                                    optional
                                    error={fieldError('notes')}
                                    hint="Ikut tercetak di PDF PO dan tampil pada kartu approval. Jelaskan misalnya pengiriman bertahap."
                                >
                                    <textarea
                                        id="po-notes"
                                        rows={2}
                                        className="input"
                                        value={form.data.notes}
                                        onChange={(e) =>
                                            form.setData(
                                                'notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="cth. Kirim bertahap, pecah 2 pengiriman"
                                    />
                                </Field>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Baris Barang"
                        description="Tambahkan minimal satu baris. Subtotal tiap baris dihitung otomatis dari qty × harga satuan."
                    >
                        <div className="flex flex-col gap-2">
                            {form.data.items.map((line, index) => (
                                <div
                                    key={`po-line-${index}`}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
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
                                            disabled={
                                                form.data.items.length <= 1
                                            }
                                            aria-label={`Hapus baris ${index + 1}`}
                                            title={
                                                form.data.items.length <= 1
                                                    ? 'PO wajib punya minimal satu baris barang.'
                                                    : `Hapus baris ${index + 1}`
                                            }
                                        >
                                            <Trash2
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Hapus
                                        </button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                        <Field
                                            label="Barang"
                                            htmlFor={`po-line-item-${index}`}
                                            className="sm:col-span-2 lg:col-span-4"
                                            required
                                            error={fieldError(
                                                `items.${index}.item_id`,
                                            )}
                                        >
                                            <SearchableSelect
                                                id={`po-line-item-${index}`}
                                                value={line.item_id}
                                                onChange={(value) =>
                                                    updateLine(
                                                        index,
                                                        'item_id',
                                                        value,
                                                    )
                                                }
                                                options={poItemOptions}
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
                                                        ? `po-line-item-${index}-error`
                                                        : undefined
                                                }
                                            />
                                        </Field>
                                        <Field
                                            label="Satuan"
                                            htmlFor={`po-line-unit-${index}`}
                                            required
                                            hint="Satuan beli, mis. ROLL atau PACK."
                                            error={fieldError(
                                                `items.${index}.unit_name`,
                                            )}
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
                                            required
                                            hint="Isi 1 bila satuan PO sama dengan satuan dasar."
                                            error={fieldError(
                                                `items.${index}.conversion_ratio`,
                                            )}
                                        >
                                            <input
                                                id={`po-line-ratio-${index}`}
                                                className="input"
                                                type="number"
                                                min="0.0001"
                                                step="0.01"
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
                                            required
                                            hint="Minimal 0,01."
                                            error={fieldError(
                                                `items.${index}.qty`,
                                            )}
                                        >
                                            <input
                                                id={`po-line-qty-${index}`}
                                                className="input"
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={line.qty}
                                                onChange={(e) =>
                                                    updateLine(
                                                        index,
                                                        'qty',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="0"
                                            />
                                        </Field>
                                        <Field
                                            label="Harga satuan"
                                            htmlFor={`po-line-price-${index}`}
                                            required
                                            hint="Isi 0 bila barang gratis."
                                            error={fieldError(
                                                `items.${index}.unit_price`,
                                            )}
                                        >
                                            <input
                                                id={`po-line-price-${index}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={line.unit_price}
                                                onChange={(e) =>
                                                    updateLine(
                                                        index,
                                                        'unit_price',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="0"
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
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Tambah Baris
                        </button>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Total & Ambang Approval"
                        description="Total dibanding ambang menentukan apakah PO perlu persetujuan Direksi sebelum diterima gudang."
                    >
                        <div
                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5"
                            aria-live="polite"
                        >
                            <div className="flex flex-wrap items-end justify-between gap-3">
                                <div>
                                    <p className="t-muted text-[11px] font-semibold uppercase">
                                        Total PO (jumlah subtotal baris)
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
                                style={{ background: 'var(--surface-3)' }}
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
                                        : 'Langsung dipesan'}
                                </span>
                                <span className="t-muted num text-[11px]">
                                    {thresholdPercent}% dari ambang
                                </span>
                            </div>

                            <p className="t-muted mt-2 text-[11px] leading-relaxed">
                                {needsApproval
                                    ? 'Setelah disimpan, PO berstatus Menunggu Approval. Gudang baru bisa mencatat barang masuk setelah Direksi menyetujui PO ini.'
                                    : 'Setelah disimpan, PO langsung berstatus Dipesan dan gudang sudah bisa mencatat barang masuk.'}{' '}
                                Total dan status dihitung ulang server dari
                                baris yang Anda isi.
                            </p>
                        </div>
                    </FormSection>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
