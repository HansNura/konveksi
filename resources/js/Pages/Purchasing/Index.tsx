import ActionMenu, { type ActionMenuItem } from '@/Components/ui/ActionMenu';
import ActionToast from '@/Components/ui/ActionToast';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { number, rupiah } from '@/lib/format';
import { useActionToast } from '@/lib/useActionToast';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    Ban,
    CheckCircle2,
    ClipboardList,
    Download,
    Eye,
    FileDown,
    PackageCheck,
    PackageSearch,
    Plus,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { downloadPurchaseOrderPdf } from './Partials/download';
import PurchaseOrderDetailDrawer from './Partials/PurchaseOrderDetailDrawer';
import PurchaseOrderFormDialog from './Partials/PurchaseOrderFormDialog';
import ReceiveAllDialog from './Partials/ReceiveAllDialog';
import ReceivePartialDialog from './Partials/ReceivePartialDialog';
import {
    dateLabel,
    isCancellable,
    isReceivable,
    poStatus,
    qtyNumber,
    receiptStatusLabel,
    statusMeta,
    type Item,
    type Order,
    type Vendor,
    type Warehouse,
} from './Partials/types';

const defaultApprovalThreshold = 5_000_000;

const statusShortLabels: Record<string, string> = {
    PENDING_APPROVAL: 'Menunggu',
    ORDERED: 'Dipesan',
    APPROVED: 'Disetujui',
    PARTIALLY_RECEIVED: 'Sebagian',
    COMPLETED: 'Selesai',
    REJECTED: 'Ditolak',
    CANCELLED: 'Dibatalkan',
};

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
    canReceive,
    canOverrideTolerance,
    poApprovalThreshold = defaultApprovalThreshold,
    grTolerancePercent = 5,
}: {
    orders: Order[];
    vendors: Vendor[];
    warehouses: Warehouse[];
    items: Item[];
    canCreate: boolean;
    canApprove: boolean;
    canReceive: boolean;
    canOverrideTolerance: boolean;
    poApprovalThreshold?: number;
    grTolerancePercent?: number;
}) {
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [downloadingOrderId, setDownloadingOrderId] = useState<number | null>(
        null,
    );
    const { notice: downloadNotice, show: showDownloadNotice } =
        useActionToast();
    const [poOpen, setPoOpen] = useState(false);
    const [approveOrder, setApproveOrder] = useState<Order | null>(null);
    const [rejectOrder, setRejectOrder] = useState<Order | null>(null);
    const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
    const [receiveAllOrder, setReceiveAllOrder] = useState<Order | null>(null);
    const [receivePartialOrder, setReceivePartialOrder] =
        useState<Order | null>(null);
    const [detailOrder, setDetailOrder] = useState<Order | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [rejectAttempted, setRejectAttempted] = useState(false);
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
            if (needle) {
                const haystack = [
                    order.number,
                    order.vendor,
                    order.vendor_code,
                    order.warehouse,
                    order.notes,
                    ...order.items.flatMap((item) => [
                        item.sku,
                        item.name,
                        item.category,
                        item.color,
                        item.size,
                    ]),
                    ...order.receipts.flatMap((receipt) => [
                        receipt.gr_number,
                        receipt.delivery_note_ref,
                        receipt.warehouse,
                    ]),
                ]
                    .filter(Boolean)
                    .map((value) => String(value).toLowerCase());

                if (!haystack.some((value) => value.includes(needle))) {
                    return false;
                }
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

    const vendorFilterOptions = useMemo(() => {
        const names = new Set<string>();

        vendors.forEach((vendor) => names.add(vendor.name));
        orders.forEach((order) => {
            if (order.vendor) names.add(order.vendor);
        });

        return [
            { value: '', label: 'Semua vendor' },
            ...[...names]
                .sort((a, b) => a.localeCompare(b))
                .map((name) => ({ value: name, label: name })),
        ];
    }, [orders, vendors]);

    const warehouseFilterOptions = useMemo(() => {
        const names = new Set<string>();

        warehouses.forEach((warehouse) => names.add(warehouse.name));
        orders.forEach((order) => {
            if (order.warehouse) names.add(order.warehouse);
        });

        return [
            { value: '', label: 'Semua gudang' },
            ...[...names]
                .sort((a, b) => a.localeCompare(b))
                .map((name) => ({ value: name, label: name })),
        ];
    }, [orders, warehouses]);

    const filteredValue = filteredOrders.reduce(
        (total, order) => total + order.total_amount,
        0,
    );
    const pendingApprovalCount = filteredOrders.filter(
        (order) => order.status === 'PENDING_APPROVAL',
    ).length;
    const receivableCount = filteredOrders.filter(isReceivable).length;
    const receiptCount = filteredOrders.reduce(
        (total, order) => total + order.receipt_count,
        0,
    );

    const progressSummary = useMemo(() => {
        const lines = filteredOrders
            .filter(
                (order) => !['CANCELLED', 'REJECTED'].includes(order.status),
            )
            .flatMap((order) => order.items);
        const total = lines.length;

        if (total === 0) {
            return { percent: 0, done: 0, total: 0 };
        }

        const done = lines.filter(
            (line) => line.received_qty >= line.ordered_qty - 0.0001,
        ).length;
        const percent = Math.round(
            lines.reduce(
                (sum, line) => sum + Math.min(100, Number(line.progress) || 0),
                0,
            ) / total,
        );

        return { percent, done, total };
    }, [filteredOrders]);

    const statusChart = useMemo(
        () =>
            Object.entries(poStatus)
                .map(([value, meta]) => {
                    const count = filteredOrders.filter(
                        (order) => order.status === value,
                    ).length;

                    return {
                        label: statusShortLabels[value] ?? meta.label,
                        fullLabel: `${meta.label} · ${count} PO`,
                        values: [
                            {
                                value: count,
                                kind: 'brand' as const,
                                name: 'PO',
                            },
                        ],
                    };
                })
                .filter((point) => point.values[0].value > 0),
        [filteredOrders],
    );

    const activeAdvancedFilters = [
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
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusMeta(statusFilter).label}`,
            tone: 'info',
            onClear: () => setStatusFilter(''),
        });
    }
    if (vendorFilter) {
        filterChips.push({
            key: 'vendor',
            label: `Vendor: ${vendorFilter}`,
            tone: 'violet',
            onClear: () => setVendorFilter(''),
        });
    }
    if (warehouseFilter) {
        filterChips.push({
            key: 'warehouse',
            label: `Gudang: ${warehouseFilter}`,
            tone: 'ok',
            onClear: () => setWarehouseFilter(''),
        });
    }
    if (dateFrom) {
        filterChips.push({
            key: 'date-from',
            label: `Dari: ${dateLabel(dateFrom)}`,
            tone: 'neutral',
            onClear: () => setDateFrom(''),
        });
    }
    if (dateTo) {
        filterChips.push({
            key: 'date-to',
            label: `Sampai: ${dateLabel(dateTo)}`,
            tone: 'neutral',
            onClear: () => setDateTo(''),
        });
    }

    const resetAdvancedFilters = () => {
        setStatusFilter('');
        setVendorFilter('');
        setWarehouseFilter('');
        setDateFrom('');
        setDateTo('');
    };

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setVendorFilter('');
        setWarehouseFilter('');
        setDateFrom('');
        setDateTo('');
    };

    const openApprove = (order: Order) => {
        setActionError(null);
        setApproveOrder(order);
    };

    const openReject = (order: Order) => {
        setActionError(null);
        setRejectReason('');
        setRejectAttempted(false);
        setRejectOrder(order);
    };

    const openCancel = (order: Order) => {
        setActionError(null);
        setCancelOrder(order);
    };

    const closeApprove = () => {
        if (busy) return;
        setApproveOrder(null);
        setActionError(null);
    };

    const closeCancel = () => {
        if (busy) return;
        setCancelOrder(null);
        setActionError(null);
    };

    const closeReject = () => {
        if (busy) return;
        setRejectOrder(null);
        setRejectReason('');
        setRejectAttempted(false);
        setActionError(null);
    };

    const approve = () => {
        if (!approveOrder || busy) return;

        setBusy(true);
        setActionError(null);
        router.post(
            route('purchasing.approve', approveOrder.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setApproveOrder(null);
                    setActionError(null);
                },
                onError: (errors) =>
                    setActionError(
                        errorText(errors.status) ??
                            'PO gagal disetujui. Periksa status lalu coba lagi.',
                    ),
                onFinish: () => setBusy(false),
            },
        );
    };

    const confirmCancel = () => {
        if (!cancelOrder || busy) return;

        setBusy(true);
        setActionError(null);
        router.post(
            route('purchasing.cancel', cancelOrder.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCancelOrder(null);
                    setActionError(null);
                },
                onError: (errors) =>
                    setActionError(
                        errorText(errors.status) ??
                            'PO gagal dibatalkan. Coba lagi.',
                    ),
                onFinish: () => setBusy(false),
            },
        );
    };

    const downloadPdf = async (order: Order) => {
        if (downloadingOrderId === order.id) return;

        setDownloadingOrderId(order.id);
        showDownloadNotice({
            tone: 'info',
            title: 'Sedang memproses download…',
            message: `Menyiapkan PDF ${order.number}…`,
        });

        try {
            const fileName = await downloadPurchaseOrderPdf(
                order.pdf_url,
                order.number,
            );
            showDownloadNotice({
                tone: 'ok',
                title: 'Download selesai',
                message: `${fileName} sudah disimpan ke perangkat.`,
            });
        } catch (error) {
            showDownloadNotice({
                tone: 'bad',
                title: 'Download gagal',
                message:
                    error instanceof Error
                        ? error.message
                        : 'Terjadi kesalahan saat mengunduh PDF PO.',
            });
        } finally {
            setDownloadingOrderId(null);
        }
    };

    const confirmReject = () => {
        if (!rejectOrder || busy) return;

        if (rejectReason.trim() === '') {
            setRejectAttempted(true);

            return;
        }

        setBusy(true);
        setActionError(null);
        router.post(
            route('purchasing.reject', rejectOrder.id),
            { reason: rejectReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectOrder(null);
                    setRejectReason('');
                    setRejectAttempted(false);
                    setActionError(null);
                },
                onError: (errors) =>
                    setActionError(
                        errorText(errors.reason) ??
                            errorText(errors.status) ??
                            'PO gagal ditolak. Coba lagi.',
                    ),
                onFinish: () => setBusy(false),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Purchase Order" />

            <PageHeader
                title="Purchase Order"
                subtitle="Buat PO vendor, setujui PO di atas ambang, lalu catat penerimaan gudang di satu tabel."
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
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Buat PO
                            </button>
                        )}
                        <a
                            href={route('purchasing.export')}
                            className="btn btn-soft btn-sm"
                            title="Ekspor seluruh PO ke Excel"
                        >
                            <Download
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Ekspor PO
                        </a>
                    </>
                }
            />

            <div className="flex min-w-0 flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Nilai PO terfilter"
                        value={
                            <CountUp value={filteredValue} format={rupiah} />
                        }
                        icon={ClipboardList}
                        tone="brand"
                        hint={`${filteredOrders.length} dari ${orders.length} PO`}
                    />
                    <StatCard
                        label="Menunggu approval"
                        value={<CountUp value={pendingApprovalCount} />}
                        icon={ShieldCheck}
                        tone="warn"
                        hint={
                            canApprove
                                ? 'perlu keputusan Anda'
                                : 'perlu keputusan Direksi'
                        }
                    />
                    <StatCard
                        label="Siap diterima"
                        value={<CountUp value={receivableCount} />}
                        icon={PackageSearch}
                        tone="info"
                        hint="PO boleh masuk gudang"
                    />
                    <StatCard
                        label="Progres penerimaan"
                        value={`${progressSummary.percent}%`}
                        icon={PackageCheck}
                        tone="ok"
                        hint={`${progressSummary.done}/${progressSummary.total} baris selesai · ${receiptCount} GR`}
                    />
                </KpiGrid>

                {statusChart.length > 0 && (
                    <ChartCard
                        title="Status Purchase Order"
                        description="Sebaran jumlah PO per status berdasarkan filter aktif."
                    >
                        <ChartBars
                            data={statusChart}
                            height={170}
                            format={number}
                            unit="PO"
                        />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Purchase Order"
                    description="Saring PO berdasarkan nomor, vendor, gudang, status, barang, dokumen penerimaan, dan tanggal."
                    summary={`${filteredOrders.length} dari ${orders.length} PO`}
                    chips={filterChips}
                    emptyText="Menampilkan semua purchase order dan penerimaannya."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari PO, vendor, gudang, barang, GR…"
                            label="Cari purchase order"
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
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
                            <div className="space-y-1.5">
                                <span className="t-body inline-flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                                    Vendor
                                </span>
                                <SearchableSelect
                                    id="po-vendor-filter"
                                    value={vendorFilter}
                                    onChange={setVendorFilter}
                                    placeholder="Semua vendor"
                                    searchPlaceholder="Cari vendor…"
                                    emptyMessage="Vendor tidak ditemukan"
                                    options={vendorFilterOptions}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <span className="t-body inline-flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                                    Gudang
                                </span>
                                <SearchableSelect
                                    id="po-warehouse-filter"
                                    value={warehouseFilter}
                                    onChange={setWarehouseFilter}
                                    placeholder="Semua gudang"
                                    searchPlaceholder="Cari gudang…"
                                    emptyMessage="Gudang tidak ditemukan"
                                    options={warehouseFilterOptions}
                                />
                            </div>
                            <DateRangePicker
                                label="Rentang tanggal PO"
                                value={{ start: dateFrom, end: dateTo }}
                                onChange={({ start, end }) => {
                                    setDateFrom(start);
                                    setDateTo(end);
                                }}
                                fullWidth
                            />
                        </>
                    }
                />

                <TableCard
                    title="Daftar Purchase Order & Penerimaan"
                    description={`${filteredOrders.length} dari ${orders.length} PO tercatat · progres barang dan riwayat penerimaan dalam satu baris.`}
                    hint="Klik baris atau ikon ⋯ pada kolom Aksi untuk detail, approval, penerimaan, unduh PDF, atau pembatalan."
                    footer={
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
                    }
                >
                    {filteredOrders.length === 0 ? (
                        <EmptyState
                            icon={ClipboardList}
                            title={
                                orders.length === 0
                                    ? 'Belum ada Purchase Order'
                                    : 'Tidak ada PO yang cocok'
                            }
                            description={
                                orders.length === 0
                                    ? canCreate
                                        ? 'Buat PO pertama lewat tombol "Buat PO" di atas.'
                                        : 'Belum ada purchase order yang tercatat.'
                                    : 'Ubah kata kunci atau reset filter untuk melihat semua PO.'
                            }
                        />
                    ) : (
                        <div className="table-wrap">
                            <table
                                className="data table-refined"
                                style={{ minWidth: 1160 }}
                            >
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
                                        <th scope="col">Penerimaan</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((order) => {
                                        const status = statusMeta(order.status);
                                        const progress = Math.min(
                                            100,
                                            Math.max(
                                                0,
                                                Number(
                                                    order.progress_percent,
                                                ) || 0,
                                            ),
                                        );
                                        const latestReceipt =
                                            order.receipts[0] ?? null;
                                        const unfinishedCount =
                                            order.items_count -
                                            order.items_fully_received;
                                        const inactive = [
                                            'CANCELLED',
                                            'REJECTED',
                                        ].includes(order.status);
                                        const menuItems: ActionMenuItem[] = [
                                            {
                                                key: 'detail',
                                                label: 'Detail PO',
                                                icon: (
                                                    <Eye className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--info-bg)] text-[var(--info)]',
                                                onClick: () =>
                                                    setDetailOrder(order),
                                            },
                                        ];

                                        if (
                                            canApprove &&
                                            order.status === 'PENDING_APPROVAL'
                                        ) {
                                            menuItems.push({
                                                key: 'approve',
                                                label: 'Setujui PO',
                                                icon: (
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--ok-bg)] text-[var(--ok)]',
                                                onClick: () =>
                                                    openApprove(order),
                                            });
                                            menuItems.push({
                                                key: 'reject',
                                                label: 'Tolak PO',
                                                icon: (
                                                    <XCircle className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                tone: 'danger',
                                                onClick: () =>
                                                    openReject(order),
                                            });
                                        }

                                        if (canReceive && isReceivable(order)) {
                                            menuItems.push({
                                                key: 'receive-all',
                                                label: 'Terima Semua Sisa',
                                                icon: (
                                                    <PackageCheck className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                hint: `${unfinishedCount} baris belum selesai`,
                                                onClick: () =>
                                                    setReceiveAllOrder(order),
                                            });
                                            menuItems.push({
                                                key: 'receive-partial',
                                                label: 'Terima Parsial / Lot',
                                                icon: (
                                                    <PackageSearch className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--info-bg)] text-[var(--info)]',
                                                hint: 'Qty aktual, defect, lot, harga',
                                                onClick: () =>
                                                    setReceivePartialOrder(
                                                        order,
                                                    ),
                                            });
                                        }

                                        menuItems.push({
                                            key: 'pdf',
                                            label: 'Unduh PDF PO',
                                            hint:
                                                downloadingOrderId === order.id
                                                    ? 'Sedang menyiapkan PDF…'
                                                    : undefined,
                                            disabled:
                                                downloadingOrderId === order.id,
                                            icon: (
                                                <FileDown className="h-3.5 w-3.5" />
                                            ),
                                            iconClass:
                                                'bg-[var(--surface-2)] text-[var(--text-2)]',
                                            onClick: () => {
                                                void downloadPdf(order);
                                            },
                                        });

                                        if (canCreate && isCancellable(order)) {
                                            menuItems.push({
                                                key: 'cancel',
                                                label: 'Batalkan PO',
                                                icon: (
                                                    <Ban className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                tone: 'danger',
                                                dividerBefore: true,
                                                onClick: () =>
                                                    openCancel(order),
                                            });
                                        }

                                        return (
                                            <tr
                                                key={order.id}
                                                onClick={() =>
                                                    setDetailOrder(order)
                                                }
                                                className={`cursor-pointer ${
                                                    detailOrder?.id ===
                                                        order.id ||
                                                    openRowId === order.id
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td className="whitespace-nowrap">
                                                    <p className="num t-strong font-mono text-xs font-semibold">
                                                        {order.number}
                                                    </p>
                                                    <p className="t-muted num mt-0.5 text-[11px]">
                                                        {dateLabel(
                                                            order.order_date,
                                                        )}
                                                    </p>
                                                    {order.expected_delivery_date && (
                                                        <p className="t-muted num mt-0.5 text-[11px]">
                                                            ETA{' '}
                                                            {dateLabel(
                                                                order.expected_delivery_date,
                                                            )}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <p className="t-strong font-semibold">
                                                        {order.vendor ?? '—'}
                                                    </p>
                                                    {order.vendor_term && (
                                                        <p className="t-muted mt-0.5 text-[11px]">
                                                            {order.vendor_term}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {order.warehouse ??
                                                        'Belum ditentukan'}
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            status.className
                                                        }
                                                    >
                                                        {status.label}
                                                    </span>
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {rupiah(order.total_amount)}
                                                </td>
                                                <td className="min-w-[150px]">
                                                    {inactive ? (
                                                        <span className="t-muted text-[11px]">
                                                            Tidak diproses
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <div className="flex items-baseline justify-between gap-2 text-[11px]">
                                                                <span className="num t-strong font-semibold">
                                                                    {Math.round(
                                                                        progress,
                                                                    )}
                                                                    %
                                                                </span>
                                                                <span className="t-muted num">
                                                                    {
                                                                        order.items_fully_received
                                                                    }
                                                                    /
                                                                    {
                                                                        order.items_count
                                                                    }{' '}
                                                                    item
                                                                </span>
                                                            </div>
                                                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                                                                <div
                                                                    className="h-full rounded-full"
                                                                    style={{
                                                                        width: `${progress}%`,
                                                                        background:
                                                                            progress >=
                                                                            100
                                                                                ? 'var(--ok)'
                                                                                : 'var(--brand)',
                                                                    }}
                                                                />
                                                            </div>
                                                            <p className="t-muted mt-1 text-[10px]">
                                                                {unfinishedCount >
                                                                0
                                                                    ? `${unfinishedCount} baris tersisa`
                                                                    : 'Semua baris selesai'}
                                                            </p>
                                                        </>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {latestReceipt ? (
                                                        <>
                                                            <p className="num t-strong font-mono text-[11px] font-semibold">
                                                                {
                                                                    latestReceipt.gr_number
                                                                }
                                                            </p>
                                                            <p className="t-muted mt-0.5 text-[11px]">
                                                                {receiptStatusLabel(
                                                                    latestReceipt.status,
                                                                )}{' '}
                                                                ·{' '}
                                                                {dateLabel(
                                                                    order.last_receipt_date,
                                                                )}
                                                            </p>
                                                            {order.receipt_count >
                                                                1 && (
                                                                <p className="t-muted mt-0.5 text-[10px]">
                                                                    +
                                                                    {order.receipt_count -
                                                                        1}{' '}
                                                                    penerimaan
                                                                    lain
                                                                </p>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <span className="t-muted text-[11px]">
                                                            Belum ada penerimaan
                                                        </span>
                                                    )}
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi ${order.number}`}
                                                        headerMeta={
                                                            order.number
                                                        }
                                                        onOpenChange={(open) =>
                                                            setOpenRowId(
                                                                (current) => {
                                                                    if (open) {
                                                                        return order.id;
                                                                    }

                                                                    return current ===
                                                                        order.id
                                                                        ? null
                                                                        : current;
                                                                },
                                                            )
                                                        }
                                                        items={menuItems}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            <PurchaseOrderFormDialog
                open={poOpen}
                onClose={() => setPoOpen(false)}
                vendors={vendors}
                warehouses={warehouses}
                items={items}
                poApprovalThreshold={poApprovalThreshold}
            />

            {receiveAllOrder && (
                <ReceiveAllDialog
                    key={receiveAllOrder.id}
                    order={receiveAllOrder}
                    warehouses={warehouses}
                    onClose={() => setReceiveAllOrder(null)}
                />
            )}

            {receivePartialOrder && (
                <ReceivePartialDialog
                    key={receivePartialOrder.id}
                    order={receivePartialOrder}
                    warehouses={warehouses}
                    canOverrideTolerance={canOverrideTolerance}
                    grTolerancePercent={grTolerancePercent}
                    onClose={() => setReceivePartialOrder(null)}
                />
            )}

            {detailOrder && (
                <PurchaseOrderDetailDrawer
                    order={detailOrder}
                    onClose={() => {
                        setDetailOrder(null);
                        setOpenRowId(null);
                    }}
                />
            )}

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
                onClose={closeApprove}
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
                                    {dateLabel(approveOrder.order_date)}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Perkiraan datang</dt>
                                <dd className="num t-strong font-semibold">
                                    {dateLabel(
                                        approveOrder.expected_delivery_date,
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
                                                {qtyNumber(item.ordered_qty)}
                                            </td>
                                            <td className="num text-right">
                                                {rupiah(item.unit_price)}
                                            </td>
                                            <td className="num text-right">
                                                {rupiah(item.subtotal)}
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
                        {actionError && (
                            <p
                                className="mt-2 text-xs font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                            >
                                {actionError}
                            </p>
                        )}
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
                onClose={closeCancel}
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
                                    {qtyNumber(
                                        cancelOrder.items.reduce(
                                            (total, item) =>
                                                total + item.received_qty,
                                            0,
                                        ),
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
                        {actionError && (
                            <p
                                className="mt-2 text-xs font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                            >
                                {actionError}
                            </p>
                        )}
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
                {actionError && (
                    <p
                        className="mt-2 text-xs font-medium"
                        style={{ color: 'var(--bad)' }}
                        role="alert"
                    >
                        {actionError}
                    </p>
                )}
            </ConfirmDialog>
            <ActionToast notice={downloadNotice} />
        </AuthenticatedLayout>
    );
}
