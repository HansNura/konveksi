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
import { number } from '@/lib/format';
import { useActionToast } from '@/lib/useActionToast';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    Ban,
    CheckCircle2,
    Eye,
    FileDown,
    Plus,
    Send,
    Truck,
    Undo2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import DeliveryDetailDrawer from './Partials/DeliveryDetailDrawer';
import DeliveryFormDialog from './Partials/DeliveryFormDialog';
import { downloadDeliveryPdf } from './Partials/download';
import {
    dateLabel,
    deliveryStatus,
    qtyNumber,
    statusMeta,
    statusTransitions,
    transitionHint,
    transitionLabel,
    type Customer,
    type Delivery,
    type Item,
    type Warehouse,
} from './Partials/types';

const statusShortLabels: Record<string, string> = {
    PREPARED: 'Disiapkan',
    IN_TRANSIT: 'Perjalanan',
    DELIVERED: 'Terkirim',
    RETURNED: 'Retur',
    CANCELLED: 'Batal',
};

export default function DeliveryIndex({
    deliveries,
    customers,
    warehouses,
    items,
    canCreate,
    canManage,
}: {
    deliveries: Delivery[];
    customers: Customer[];
    warehouses: Warehouse[];
    items: Item[];
    canCreate: boolean;
    canManage: boolean;
}) {
    const [deliveryOpen, setDeliveryOpen] = useState(false);
    const [detail, setDetail] = useState<Delivery | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [statusTarget, setStatusTarget] = useState<{
        delivery: Delivery;
        status: string;
    } | null>(null);
    const [statusReason, setStatusReason] = useState('');
    const [statusProcessing, setStatusProcessing] = useState(false);
    const [statusError, setStatusError] = useState<string | null>(null);
    const [cancelTarget, setCancelTarget] = useState<Delivery | null>(null);
    const [cancelProcessing, setCancelProcessing] = useState(false);
    const [cancelError, setCancelError] = useState<string | null>(null);
    const [downloadingId, setDownloadingId] = useState<number | null>(null);
    const { notice: downloadNotice, show: showDownloadNotice } =
        useActionToast();
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [customerFilter, setCustomerFilter] = useState('');
    const [warehouseFilter, setWarehouseFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const debouncedQuery = useDebouncedValue(query);

    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return deliveries.filter((delivery) => {
            if (needle) {
                const haystack = [
                    delivery.number,
                    delivery.customer,
                    delivery.customer_code,
                    delivery.customer_pic,
                    delivery.customer_phone,
                    delivery.warehouse,
                    delivery.warehouse_code,
                    delivery.destination_address,
                    delivery.expedition_name,
                    delivery.vehicle_plate_number,
                    delivery.driver_name,
                    delivery.notes,
                    delivery.return_reason,
                    ...delivery.items.flatMap((line) => [
                        line.sku,
                        line.name,
                        line.color,
                        line.size,
                        line.category,
                    ]),
                ]
                    .filter(Boolean)
                    .map((value) => String(value).toLowerCase());

                if (!haystack.some((value) => value.includes(needle))) {
                    return false;
                }
            }
            if (statusFilter && delivery.status !== statusFilter) return false;
            if (customerFilter && delivery.customer !== customerFilter) {
                return false;
            }
            if (warehouseFilter && delivery.warehouse !== warehouseFilter) {
                return false;
            }
            if (dateFrom && delivery.date < dateFrom) return false;
            if (dateTo && delivery.date > dateTo) return false;

            return true;
        });
    }, [
        deliveries,
        debouncedQuery,
        statusFilter,
        customerFilter,
        warehouseFilter,
        dateFrom,
        dateTo,
    ]);
    const pagination = usePagination(filtered);

    const customerFilterOptions = useMemo(() => {
        const names = new Set<string>();

        customers.forEach((customer) => names.add(customer.name));
        deliveries.forEach((delivery) => {
            if (delivery.customer) names.add(delivery.customer);
        });

        return [
            { value: '', label: 'Semua pelanggan' },
            ...[...names]
                .sort((a, b) => a.localeCompare(b))
                .map((name) => ({ value: name, label: name })),
        ];
    }, [customers, deliveries]);

    const warehouseFilterOptions = useMemo(() => {
        const names = new Set<string>();

        warehouses.forEach((warehouse) => names.add(warehouse.name));
        deliveries.forEach((delivery) => {
            if (delivery.warehouse) names.add(delivery.warehouse);
        });

        return [
            { value: '', label: 'Semua gudang' },
            ...[...names]
                .sort((a, b) => a.localeCompare(b))
                .map((name) => ({ value: name, label: name })),
        ];
    }, [deliveries, warehouses]);

    const totalQty = deliveries.reduce(
        (total, delivery) => total + delivery.total_qty,
        0,
    );
    const uniqueCustomers = new Set(
        deliveries.map((delivery) => delivery.customer).filter(Boolean),
    ).size;
    const preparedCount = deliveries.filter(
        (delivery) => delivery.status === 'PREPARED',
    ).length;
    const inTransitCount = deliveries.filter(
        (delivery) => delivery.status === 'IN_TRANSIT',
    ).length;
    const deliveredCount = deliveries.filter(
        (delivery) => delivery.status === 'DELIVERED',
    ).length;
    const returnedCount = deliveries.filter(
        (delivery) => delivery.status === 'RETURNED',
    ).length;
    const qtyForStatus = (status: string): number =>
        deliveries
            .filter((delivery) => delivery.status === status)
            .reduce((total, delivery) => total + delivery.total_qty, 0);

    const statusChart = useMemo(
        () =>
            Object.entries(deliveryStatus)
                .map(([value, meta]) => {
                    const count = filtered.filter(
                        (delivery) => delivery.status === value,
                    ).length;

                    return {
                        label: statusShortLabels[value] ?? meta.label,
                        fullLabel: `${meta.label} · ${count} surat jalan`,
                        values: [
                            {
                                value: count,
                                kind:
                                    value === 'DELIVERED'
                                        ? ('ink' as const)
                                        : ('brand' as const),
                                name: 'Surat jalan',
                            },
                        ],
                    };
                })
                .filter((point) => point.values[0].value > 0),
        [filtered],
    );

    const activeAdvancedFilters = [
        statusFilter,
        customerFilter,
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
    if (customerFilter) {
        filterChips.push({
            key: 'customer',
            label: `Pelanggan: ${customerFilter}`,
            tone: 'violet',
            onClear: () => setCustomerFilter(''),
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
        setCustomerFilter('');
        setWarehouseFilter('');
        setDateFrom('');
        setDateTo('');
    };

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setCustomerFilter('');
        setWarehouseFilter('');
        setDateFrom('');
        setDateTo('');
    };

    const openStatusTransition = (delivery: Delivery, status: string) => {
        setStatusTarget({ delivery, status });
        setStatusReason('');
        setStatusError(null);
    };

    const closeStatusTransition = () => {
        if (statusProcessing) return;

        setStatusTarget(null);
        setStatusReason('');
        setStatusError(null);
    };

    const confirmStatusTransition = () => {
        if (!statusTarget || statusProcessing) return;

        if (statusTarget.status === 'RETURNED' && !statusReason.trim()) {
            setStatusError('Alasan retur wajib diisi.');
            return;
        }

        setStatusProcessing(true);
        setStatusError(null);
        router.post(
            route('delivery.status', statusTarget.delivery.id),
            {
                status: statusTarget.status,
                reason:
                    statusTarget.status === 'RETURNED'
                        ? statusReason.trim()
                        : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setStatusTarget(null);
                    setStatusReason('');
                    setStatusError(null);
                },
                onError: (errors) =>
                    setStatusError(
                        errors.reason ??
                            errors.status ??
                            'Status pengiriman gagal diperbarui.',
                    ),
                onFinish: () => setStatusProcessing(false),
            },
        );
    };

    const openCancel = (delivery: Delivery) => {
        setCancelError(null);
        setCancelTarget(delivery);
    };

    const closeCancel = () => {
        if (cancelProcessing) return;

        setCancelTarget(null);
        setCancelError(null);
    };

    const confirmCancel = () => {
        if (!cancelTarget || cancelProcessing) return;

        setCancelProcessing(true);
        setCancelError(null);
        router.post(route('delivery.cancel', cancelTarget.id), undefined, {
            preserveScroll: true,
            onSuccess: () => {
                setCancelTarget(null);
                setCancelError(null);
            },
            onError: (errors) =>
                setCancelError(
                    errors.status ??
                        'Surat jalan gagal dibatalkan. Hanya status Disiapkan yang dapat dibatalkan.',
                ),
            onFinish: () => setCancelProcessing(false),
        });
    };

    const downloadPdf = async (delivery: Delivery) => {
        if (downloadingId === delivery.id) return;

        setDownloadingId(delivery.id);
        showDownloadNotice({
            tone: 'info',
            title: 'Sedang memproses download…',
            message: `Menyiapkan PDF ${delivery.number}…`,
        });

        try {
            const fileName = await downloadDeliveryPdf(
                delivery.pdf_url,
                delivery.number,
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
                        : 'Terjadi kesalahan saat mengunduh PDF Surat Jalan.',
            });
        } finally {
            setDownloadingId(null);
        }
    };

    const unitFor = (delivery: Delivery): string =>
        delivery.items[0]?.unit_name ?? 'PCS';

    return (
        <AuthenticatedLayout>
            <Head title="Pengiriman Barang Jadi" />

            <PageHeader
                title="Pengiriman Barang Jadi"
                subtitle="Kelola Surat Jalan, status logistik, dan retur pelanggan dari gudang barang jadi."
                breadcrumb={[{ label: 'Pengiriman' }, { label: 'Surat Jalan' }]}
                actions={
                    canCreate && (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={() => setDeliveryOpen(true)}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Buat Surat Jalan
                        </button>
                    )
                }
            />

            <div className="flex min-w-0 flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total surat jalan"
                        value={<CountUp value={deliveries.length} />}
                        icon={Truck}
                        tone="brand"
                        hint={`${qtyNumber(totalQty)} unit · ${uniqueCustomers} pelanggan`}
                    />
                    <StatCard
                        label="Dalam perjalanan"
                        value={<CountUp value={inTransitCount} />}
                        icon={Send}
                        tone="warn"
                        hint={`${qtyNumber(qtyForStatus('IN_TRANSIT'))} unit belum tiba`}
                    />
                    <StatCard
                        label="Terkirim"
                        value={<CountUp value={deliveredCount} />}
                        icon={CheckCircle2}
                        tone="ok"
                        hint={`${qtyNumber(qtyForStatus('DELIVERED'))} unit sampai pelanggan`}
                    />
                    <StatCard
                        label="Retur pelanggan"
                        value={<CountUp value={returnedCount} />}
                        icon={Undo2}
                        tone="bad"
                        hint={`${qtyNumber(qtyForStatus('RETURNED'))} unit kembali ke stok`}
                    />
                </KpiGrid>

                {statusChart.length > 0 && (
                    <ChartCard
                        title="Status Pengiriman"
                        description="Sebaran surat jalan per status berdasarkan filter aktif."
                    >
                        <ChartBars
                            data={statusChart}
                            height={170}
                            format={number}
                            unit="SJ"
                        />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Surat Jalan"
                    description="Saring berdasarkan nomor, pelanggan, gudang, ekspedisi, tujuan, barang, status, dan tanggal kirim."
                    summary={`${filtered.length} dari ${deliveries.length} surat jalan`}
                    chips={filterChips}
                    emptyText="Menampilkan semua surat jalan yang tercatat."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari surat jalan, pelanggan, tujuan, ekspedisi…"
                            label="Cari surat jalan"
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Filter status pengiriman"
                                value={statusFilter}
                                onChange={setStatusFilter}
                                allLabel="Semua status"
                                options={Object.entries(deliveryStatus).map(
                                    ([value, meta]) => ({
                                        value,
                                        label: meta.label,
                                    }),
                                )}
                            />
                            <div className="space-y-1.5">
                                <span className="t-body inline-flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                                    Pelanggan
                                </span>
                                <SearchableSelect
                                    id="delivery-customer-filter"
                                    value={customerFilter}
                                    onChange={setCustomerFilter}
                                    placeholder="Semua pelanggan"
                                    searchPlaceholder="Cari pelanggan…"
                                    emptyMessage="Pelanggan tidak ditemukan"
                                    options={customerFilterOptions}
                                />
                            </div>
                            <FilterSelect
                                label="Filter gudang asal"
                                value={warehouseFilter}
                                onChange={setWarehouseFilter}
                                allLabel="Semua gudang"
                                options={warehouseFilterOptions.filter(
                                    (option) => option.value !== '',
                                )}
                            />
                            <DateRangePicker
                                label="Rentang tanggal kirim"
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
                    title="Daftar Surat Jalan"
                    description={`${filtered.length} dari ${deliveries.length} surat jalan · ${preparedCount} disiapkan · status logistik dan qty kirim per dokumen.`}
                    hint="Klik baris atau ikon ⋯ pada kolom Aksi untuk detail, ubah status logistik, retur pelanggan, unduh PDF, atau batalkan."
                    footer={
                        <TablePagination
                            page={pagination.page}
                            pageCount={pagination.pageCount}
                            total={pagination.total}
                            perPage={pagination.perPage}
                            start={pagination.start}
                            onPageChange={pagination.setPage}
                            onPerPageChange={pagination.setPerPage}
                            label="surat jalan"
                        />
                    }
                >
                    {filtered.length === 0 ? (
                        <EmptyState
                            icon={Truck}
                            title={
                                deliveries.length === 0
                                    ? 'Belum ada Surat Jalan'
                                    : 'Tidak ada surat jalan yang cocok'
                            }
                            description={
                                deliveries.length === 0
                                    ? canCreate
                                        ? 'Terbitkan surat jalan pertama lewat tombol "Buat Surat Jalan" di atas.'
                                        : 'Belum ada surat jalan yang tercatat.'
                                    : 'Ubah kata kunci atau reset filter untuk melihat semua surat jalan.'
                            }
                        />
                    ) : (
                        <div className="table-wrap">
                            <table
                                className="data table-refined"
                                style={{ minWidth: 1200 }}
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">Surat Jalan</th>
                                        <th scope="col">Pelanggan</th>
                                        <th scope="col">Gudang</th>
                                        <th scope="col">Ekspedisi</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Qty Kirim
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((delivery) => {
                                        const status = statusMeta(
                                            delivery.status,
                                        );
                                        const transitions =
                                            statusTransitions[
                                                delivery.status
                                            ] ?? [];
                                        const unit = unitFor(delivery);
                                        const menuItems: ActionMenuItem[] = [
                                            {
                                                key: 'detail',
                                                label: 'Detail Surat Jalan',
                                                icon: (
                                                    <Eye className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--info-bg)] text-[var(--info)]',
                                                onClick: () =>
                                                    setDetail(delivery),
                                            },
                                        ];

                                        if (canManage) {
                                            transitions.forEach((target) => {
                                                const isReturn =
                                                    target === 'RETURNED';

                                                menuItems.push({
                                                    key: `status-${target}`,
                                                    label:
                                                        transitionLabel[
                                                            target
                                                        ] ?? target,
                                                    hint: transitionHint[
                                                        target
                                                    ],
                                                    icon:
                                                        target ===
                                                        'IN_TRANSIT' ? (
                                                            <Send className="h-3.5 w-3.5" />
                                                        ) : target ===
                                                          'DELIVERED' ? (
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                        ) : (
                                                            <Undo2 className="h-3.5 w-3.5" />
                                                        ),
                                                    iconClass: isReturn
                                                        ? 'bg-[var(--bad-bg)] text-[var(--bad)]'
                                                        : target === 'DELIVERED'
                                                          ? 'bg-[var(--ok-bg)] text-[var(--ok)]'
                                                          : 'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                    tone: isReturn
                                                        ? 'danger'
                                                        : undefined,
                                                    onClick: () =>
                                                        openStatusTransition(
                                                            delivery,
                                                            target,
                                                        ),
                                                });
                                            });
                                        }

                                        menuItems.push({
                                            key: 'pdf',
                                            label: 'Unduh PDF Surat Jalan',
                                            hint:
                                                downloadingId === delivery.id
                                                    ? 'Sedang menyiapkan PDF…'
                                                    : undefined,
                                            disabled:
                                                downloadingId === delivery.id,
                                            icon: (
                                                <FileDown className="h-3.5 w-3.5" />
                                            ),
                                            iconClass:
                                                'bg-[var(--surface-2)] text-[var(--text-2)]',
                                            onClick: () => {
                                                void downloadPdf(delivery);
                                            },
                                        });

                                        if (
                                            canManage &&
                                            delivery.status === 'PREPARED'
                                        ) {
                                            menuItems.push({
                                                key: 'cancel',
                                                label: 'Batalkan Surat Jalan',
                                                icon: (
                                                    <Ban className="h-3.5 w-3.5" />
                                                ),
                                                iconClass:
                                                    'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                tone: 'danger',
                                                dividerBefore: true,
                                                onClick: () =>
                                                    openCancel(delivery),
                                            });
                                        }

                                        return (
                                            <tr
                                                key={delivery.id}
                                                onClick={() =>
                                                    setDetail(delivery)
                                                }
                                                className={`cursor-pointer ${
                                                    detail?.id ===
                                                        delivery.id ||
                                                    openRowId === delivery.id
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td className="whitespace-nowrap">
                                                    <p className="num t-strong font-mono text-xs font-semibold">
                                                        {delivery.number}
                                                    </p>
                                                    <p className="t-muted num mt-0.5 text-[11px]">
                                                        {dateLabel(
                                                            delivery.date,
                                                        )}
                                                    </p>
                                                    {delivery.created_by && (
                                                        <p className="t-muted mt-0.5 text-[10px]">
                                                            {
                                                                delivery.created_by
                                                            }
                                                        </p>
                                                    )}
                                                </td>
                                                <td>
                                                    <p className="t-strong truncate font-semibold">
                                                        {delivery.customer ??
                                                            '—'}
                                                    </p>
                                                    {delivery.customer_pic && (
                                                        <p className="t-muted mt-0.5 truncate text-[11px]">
                                                            {
                                                                delivery.customer_pic
                                                            }
                                                            {delivery.customer_phone
                                                                ? ` · ${delivery.customer_phone}`
                                                                : ''}
                                                        </p>
                                                    )}
                                                    <p
                                                        className="t-muted mt-0.5 line-clamp-1 max-w-[220px] text-[11px]"
                                                        title={
                                                            delivery.destination_address ??
                                                            undefined
                                                        }
                                                    >
                                                        {delivery.destination_address ||
                                                            'Alamat belum diisi'}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <p className="t-strong">
                                                        {delivery.warehouse ??
                                                            '—'}
                                                    </p>
                                                    {delivery.warehouse_code && (
                                                        <p className="t-muted num mt-0.5 font-mono text-[10px]">
                                                            {
                                                                delivery.warehouse_code
                                                            }
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {delivery.expedition_name ||
                                                    delivery.vehicle_plate_number ||
                                                    delivery.driver_name ? (
                                                        <>
                                                            <p className="t-strong">
                                                                {delivery.expedition_name ||
                                                                    'Armada sendiri'}
                                                            </p>
                                                            <p className="t-muted mt-0.5 text-[11px]">
                                                                {[
                                                                    delivery.vehicle_plate_number,
                                                                    delivery.driver_name,
                                                                ]
                                                                    .filter(
                                                                        Boolean,
                                                                    )
                                                                    .join(
                                                                        ' · ',
                                                                    ) ||
                                                                    'Tanpa kendaraan'}
                                                            </p>
                                                        </>
                                                    ) : (
                                                        <span className="t-muted text-[11px]">
                                                            Belum diatur
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            status.className
                                                        }
                                                    >
                                                        {status.label}
                                                    </span>
                                                    {delivery.status ===
                                                        'RETURNED' &&
                                                        delivery.return_reason && (
                                                            <p
                                                                className="t-muted mt-1 line-clamp-2 max-w-[170px] text-[10px]"
                                                                title={
                                                                    delivery.return_reason
                                                                }
                                                            >
                                                                Retur:{' '}
                                                                {
                                                                    delivery.return_reason
                                                                }
                                                            </p>
                                                        )}
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {qtyNumber(
                                                        delivery.total_qty,
                                                    )}{' '}
                                                    <span className="t-muted text-[11px] font-normal">
                                                        {unit}
                                                    </span>
                                                    <p className="t-muted mt-0.5 text-[11px] font-normal">
                                                        {delivery.items_count}{' '}
                                                        baris
                                                    </p>
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi ${delivery.number}`}
                                                        headerMeta={
                                                            delivery.number
                                                        }
                                                        onOpenChange={(open) =>
                                                            setOpenRowId(
                                                                (current) => {
                                                                    if (open) {
                                                                        return delivery.id;
                                                                    }

                                                                    return current ===
                                                                        delivery.id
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

            <DeliveryFormDialog
                open={deliveryOpen}
                onClose={() => setDeliveryOpen(false)}
                customers={customers}
                warehouses={warehouses}
                items={items}
            />

            {detail && (
                <DeliveryDetailDrawer
                    delivery={detail}
                    onClose={() => {
                        setDetail(null);
                        setOpenRowId(null);
                    }}
                />
            )}

            <ConfirmDialog
                open={statusTarget !== null}
                title={
                    statusTarget?.status === 'RETURNED'
                        ? 'Retur pelanggan?'
                        : `${transitionLabel[statusTarget?.status ?? ''] ?? 'Ubah status'}?`
                }
                description={
                    statusTarget
                        ? statusTarget.status === 'RETURNED'
                            ? `Seluruh ${qtyNumber(statusTarget.delivery.total_qty)} ${unitFor(statusTarget.delivery)} pada ${statusTarget.delivery.number} dikembalikan ke stok gudang asal dan status menjadi Diretur.`
                            : `${statusTarget.delivery.number} → ${
                                  statusMeta(statusTarget.status).label
                              }. Stok tidak berubah.`
                        : undefined
                }
                confirmLabel={
                    statusTarget?.status === 'RETURNED'
                        ? 'Retur & kembalikan stok'
                        : (transitionLabel[statusTarget?.status ?? ''] ??
                          'Ubah status')
                }
                tone={
                    statusTarget?.status === 'RETURNED' ? 'danger' : 'default'
                }
                processing={statusProcessing}
                onConfirm={confirmStatusTransition}
                onClose={closeStatusTransition}
            >
                {statusTarget && (
                    <div className="space-y-3">
                        <div className="rounded-xl border p-3 text-[11px]">
                            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                <div className="min-w-0">
                                    <dt className="t-muted">Pelanggan</dt>
                                    <dd className="t-strong truncate font-semibold">
                                        {statusTarget.delivery.customer ?? '—'}
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="t-muted">Total qty</dt>
                                    <dd className="num t-strong font-semibold">
                                        {qtyNumber(
                                            statusTarget.delivery.total_qty,
                                        )}{' '}
                                        {unitFor(statusTarget.delivery)}
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="t-muted">Status saat ini</dt>
                                    <dd>
                                        <span
                                            className={
                                                statusMeta(
                                                    statusTarget.delivery
                                                        .status,
                                                ).className
                                            }
                                        >
                                            {
                                                statusMeta(
                                                    statusTarget.delivery
                                                        .status,
                                                ).label
                                            }
                                        </span>
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="t-muted">Gudang asal</dt>
                                    <dd className="t-strong truncate font-semibold">
                                        {statusTarget.delivery.warehouse ?? '—'}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {statusTarget.status === 'RETURNED' ? (
                            <div className="space-y-2">
                                <Field
                                    label="Alasan retur"
                                    htmlFor="delivery-status-reason"
                                    required
                                    error={statusError ?? undefined}
                                    hint="Maks 255 karakter. Alasan tersimpan terpisah dari catatan surat jalan."
                                >
                                    <textarea
                                        id="delivery-status-reason"
                                        rows={3}
                                        className="input"
                                        maxLength={255}
                                        value={statusReason}
                                        onChange={(event) =>
                                            setStatusReason(event.target.value)
                                        }
                                        placeholder="Alasan barang diretur, mis. alamat salah, barang cacat, atau pelanggan menolak…"
                                    />
                                </Field>
                                <p className="t-muted num text-[10px]">
                                    {statusReason.length}/255 karakter. Retur
                                    mengembalikan stok ke gudang asal dan
                                    tercatat di audit trail; status tidak dapat
                                    diubah lagi setelah diretur.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <p className="t-muted text-xs">
                                    Perubahan status tercatat di audit trail.
                                    Stok tidak berubah pada langkah ini.
                                    {statusTarget.status === 'DELIVERED'
                                        ? ' Setelah ditandai terkirim, hanya retur pelanggan yang tersedia.'
                                        : ''}
                                </p>
                                {statusError && (
                                    <p
                                        className="text-xs font-medium"
                                        style={{ color: 'var(--bad)' }}
                                        role="alert"
                                    >
                                        {statusError}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </ConfirmDialog>

            <ConfirmDialog
                open={cancelTarget !== null}
                title="Batalkan surat jalan?"
                description={
                    cancelTarget
                        ? `Surat jalan ${cancelTarget.number} akan dibatalkan dan ${qtyNumber(cancelTarget.total_qty)} ${unitFor(cancelTarget)} dikembalikan ke gudang asal.`
                        : undefined
                }
                confirmLabel="Batalkan Surat Jalan"
                tone="danger"
                processing={cancelProcessing}
                onConfirm={confirmCancel}
                onClose={closeCancel}
            >
                {cancelTarget && (
                    <div className="space-y-2">
                        <div className="rounded-xl border p-3 text-[11px]">
                            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                <div className="min-w-0">
                                    <dt className="t-muted">Pelanggan</dt>
                                    <dd className="t-strong truncate font-semibold">
                                        {cancelTarget.customer ?? '—'}
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="t-muted">Total qty</dt>
                                    <dd className="num t-strong font-semibold">
                                        {qtyNumber(cancelTarget.total_qty)}{' '}
                                        {unitFor(cancelTarget)}
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="t-muted">Gudang asal</dt>
                                    <dd className="t-strong truncate font-semibold">
                                        {cancelTarget.warehouse ?? '—'}
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="t-muted">Status</dt>
                                    <dd>
                                        <span
                                            className={
                                                statusMeta(cancelTarget.status)
                                                    .className
                                            }
                                        >
                                            {
                                                statusMeta(cancelTarget.status)
                                                    .label
                                            }
                                        </span>
                                    </dd>
                                </div>
                            </dl>
                        </div>
                        <p className="t-muted text-xs">
                            Stok kembali ke gudang asal dan status menjadi
                            Dibatalkan. Hanya surat jalan berstatus Disiapkan
                            yang dapat dibatalkan, dan tindakan ini tercatat di
                            audit trail.
                        </p>
                        {cancelError && (
                            <p
                                className="text-xs font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                            >
                                {cancelError}
                            </p>
                        )}
                    </div>
                )}
            </ConfirmDialog>

            <ActionToast notice={downloadNotice} />
        </AuthenticatedLayout>
    );
}
