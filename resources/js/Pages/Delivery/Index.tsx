import ChartBars from '@/Components/ui/ChartBars';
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
import SearchableSelect from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    FileText,
    MapPin,
    Package,
    Plus,
    Trash2,
    Truck,
    Undo2,
    Warehouse as WarehouseIcon,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Customer = { id: number; name: string };
type Warehouse = { id: number; name: string; warehouse_type?: string };
type Item = {
    id: number;
    sku: string;
    name: string;
    category?: { code?: string };
};
type Delivery = {
    id: number;
    number: string;
    customer?: string;
    warehouse?: string;
    date: string;
    status: string;
    pdf_url: string;
    items: { name?: string; sku?: string; size?: string; qty: number }[];
};

type Line = { item_id: string; size: string; qty: string };
type LineErrors = { item?: string; size?: string; qty?: string };

const deliveryStatus: Record<string, { label: string; className: string }> = {
    PREPARED: { label: 'Disiapkan', className: 'chip chip-neutral' },
    IN_TRANSIT: { label: 'Dalam perjalanan', className: 'chip chip-warn' },
    DELIVERED: { label: 'Terkirim', className: 'chip chip-ok' },
    RETURNED: { label: 'Diretur', className: 'chip chip-bad' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-neutral' },
};

const statusTransitions: Record<string, string[]> = {
    PREPARED: ['IN_TRANSIT'],
    IN_TRANSIT: ['DELIVERED', 'RETURNED'],
    DELIVERED: ['RETURNED'],
};

const transitionLabel: Record<string, string> = {
    IN_TRANSIT: 'Kirim',
    DELIVERED: 'Tandai terkirim',
    RETURNED: 'Retur',
};

const qtyFormat = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
});

const qty = (value: number): string => qtyFormat.format(Number(value) || 0);

function slashDate(value: string): string {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    return match ? `${match[3]}/${match[2]}/${match[1]}` : value || '-';
}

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
    const [cancelTarget, setCancelTarget] = useState<Delivery | null>(null);
    const [cancelProcessing, setCancelProcessing] = useState(false);
    const [cancelError, setCancelError] = useState<string | null>(null);
    const [statusTarget, setStatusTarget] = useState<{
        delivery: Delivery;
        status: string;
    } | null>(null);
    const [statusReason, setStatusReason] = useState('');
    const [statusProcessing, setStatusProcessing] = useState(false);
    const [statusError, setStatusError] = useState<string | null>(null);
    const [deliveryOpen, setDeliveryOpen] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [lineErrors, setLineErrors] = useState<Record<number, LineErrors>>(
        {},
    );
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [customerFilter, setCustomerFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return deliveries.filter((delivery) => {
            if (
                needle &&
                ![delivery.number, delivery.customer, delivery.warehouse]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter && delivery.status !== statusFilter) return false;
            if (customerFilter && delivery.customer !== customerFilter) {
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
        dateFrom,
        dateTo,
    ]);
    const pagination = usePagination(filtered);
    const totalShipped = deliveries.reduce(
        (total, delivery) =>
            total + delivery.items.reduce((sum, item) => sum + item.qty, 0),
        0,
    );
    const delivered = deliveries.filter(
        (delivery) => delivery.status === 'DELIVERED',
    ).length;
    const returned = deliveries.filter(
        (delivery) => delivery.status === 'RETURNED',
    ).length;
    const uniqueCustomers = new Set(
        deliveries.map((delivery) => delivery.customer),
    ).size;
    const chartData = Object.entries(deliveryStatus).map(([status, meta]) => ({
        label: meta.label,
        values: [
            {
                value: deliveries.filter(
                    (delivery) => delivery.status === status,
                ).length,
                kind:
                    status === 'DELIVERED'
                        ? ('ink' as const)
                        : ('brand' as const),
            },
        ],
    }));
    const activeFilters = [
        query.trim(),
        statusFilter,
        customerFilter,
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
            label: `Status: ${
                deliveryStatus[statusFilter]?.label ?? statusFilter
            }`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (customerFilter) {
        filterChips.push({
            key: 'customer',
            label: `Pelanggan: ${customerFilter}`,
            onClear: () => setCustomerFilter(''),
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
        setCustomerFilter('');
        setDateFrom('');
        setDateTo('');
    };

    // Server hanya mengirim gudang BARANG_JADI dan item kategori JDI; filter
    // ini menjaga form tetap benar bila payload berubah.
    const finishedGoodsWarehouses = useMemo(
        () =>
            warehouses.filter((warehouse) => {
                const type = warehouse.warehouse_type;

                return !type || type === 'BARANG_JADI';
            }),
        [warehouses],
    );
    const finishedGoods = useMemo(
        () =>
            items.filter((item) => {
                const code = item.category?.code;

                return !code || code === 'JDI';
            }),
        [items],
    );

    const form = useForm({
        customer_id: String(customers[0]?.id ?? ''),
        warehouse_id: String(
            finishedGoodsWarehouses[0]?.id ?? warehouses[0]?.id ?? '',
        ),
        delivery_date: today(),
        destination_address: '',
        expedition_name: '',
        vehicle_plate_number: '',
        driver_name: '',
        notes: '',
        items: [{ item_id: '', size: 'M', qty: '' }] as Line[],
    });

    const selectedWarehouse = warehouses.find(
        (warehouse) => String(warehouse.id) === form.data.warehouse_id,
    );

    const customerOptions = useMemo(
        () =>
            customers.map((customer) => ({
                value: String(customer.id),
                label: customer.name,
            })),
        [customers],
    );
    const customerFilterOptions = useMemo(
        () => [
            { value: '', label: 'Semua pelanggan' },
            ...customers.map((customer) => ({
                value: customer.name,
                label: customer.name,
            })),
        ],
        [customers],
    );
    const warehouseOptions = useMemo(
        () =>
            finishedGoodsWarehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                description: warehouse.warehouse_type
                    ? `Tipe ${warehouse.warehouse_type}`
                    : 'Gudang asal pengiriman',
            })),
        [finishedGoodsWarehouses],
    );
    const deliveryItemOptions = useMemo(
        () => [
            { value: '', label: 'Pilih SKU' },
            ...finishedGoods.map((item) => ({
                value: String(item.id),
                label: item.name,
                description: item.category?.code
                    ? `Kategori ${item.category.code}`
                    : 'Barang jadi',
                meta: item.sku,
            })),
        ],
        [finishedGoods],
    );

    const totalQty = useMemo(
        () =>
            form.data.items.reduce((total, line) => {
                const value = Number(line.qty);

                return (
                    total + (Number.isFinite(value) && value > 0 ? value : 0)
                );
            }, 0),
        [form.data.items],
    );

    const summaryErrors = useMemo(() => {
        const serverMessages = Object.values(form.errors).filter(
            (message): message is string => Boolean(message),
        );

        return formError ? [formError, ...serverMessages] : serverMessages;
    }, [formError, form.errors]);

    /** Error server per baris, mis. `items.0.qty`, dipetakan ke index baris. */
    const serverLineErrors = useMemo(() => {
        const result: Record<number, LineErrors> = {};

        Object.entries(form.errors).forEach(([key, message]) => {
            const match = key.match(/^items\.(\d+)\.(item_id|size|qty)$/);

            if (!match || !message) return;

            const index = Number(match[1]);
            const current: LineErrors = result[index] ?? {};

            if (match[2] === 'item_id') {
                current.item = message;
            } else if (match[2] === 'size') {
                current.size = message;
            } else {
                current.qty = message;
            }

            result[index] = current;
        });

        return result;
    }, [form.errors]);

    const closeDeliveryForm = () => {
        setDeliveryOpen(false);
        setFormError(null);
        setLineErrors({});
        form.reset();
        form.clearErrors();
    };

    const updateLine = (index: number, patch: Partial<Line>) => {
        form.setData(
            'items',
            form.data.items.map((row, position) =>
                position === index ? { ...row, ...patch } : row,
            ),
        );
        setLineErrors((current) => {
            if (!current[index]) return current;

            const next = { ...current };
            delete next[index];

            return next;
        });
    };

    const addLine = () => {
        form.setData('items', [
            ...form.data.items,
            { item_id: '', size: 'M', qty: '' },
        ]);
    };

    const removeLine = (index: number) => {
        form.setData(
            'items',
            form.data.items.filter((_, position) => position !== index),
        );
        setLineErrors({});
    };

    const validateLines = () => {
        const next: Record<number, LineErrors> = {};

        form.data.items.forEach((line, index) => {
            const errors: LineErrors = {};

            if (!line.item_id) {
                errors.item = 'Pilih SKU barang jadi yang dikirim.';
            }

            const value = Number(line.qty);

            if (
                String(line.qty).trim() === '' ||
                !Number.isFinite(value) ||
                value <= 0
            ) {
                errors.qty = 'Qty minimal 0,01 PCS.';
            }

            if (Object.keys(errors).length > 0) {
                next[index] = errors;
            }
        });

        return next;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const errors = validateLines();
        setLineErrors(errors);

        if (!form.data.customer_id) {
            setFormError('Pilih pelanggan penerima barang.');
            return;
        }
        if (!form.data.warehouse_id) {
            setFormError('Pilih gudang asal barang jadi.');
            return;
        }
        if (form.data.destination_address.trim() === '') {
            setFormError(
                'Alamat tujuan wajib diisi agar pengemudi tahu titik antar.',
            );
            return;
        }
        if (form.data.items.length === 0) {
            setFormError('Tambahkan minimal satu baris barang.');
            return;
        }
        if (Object.keys(errors).length > 0) {
            setFormError(
                'Lengkapi SKU dan qty pada baris barang yang ditandai.',
            );
            return;
        }

        setFormError(null);
        form.post(route('delivery.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setDeliveryOpen(false);
                setFormError(null);
                setLineErrors({});
                form.setData('items', [{ item_id: '', size: 'M', qty: '' }]);
            },
        });
    };

    const cancelDelivery = () => {
        if (!cancelTarget || cancelProcessing) return;

        setCancelProcessing(true);
        setCancelError(null);

        router.post(route('delivery.cancel', cancelTarget.id), undefined, {
            preserveScroll: true,
            onSuccess: () => setCancelTarget(null),
            onError: (errors) =>
                setCancelError(
                    errors.status ??
                        'Surat jalan gagal dibatalkan. Hanya status Disiapkan yang dapat dibatalkan.',
                ),
            onFinish: () => setCancelProcessing(false),
        });
    };

    const closeCancel = () => {
        if (cancelProcessing) return;

        setCancelTarget(null);
        setCancelError(null);
    };

    const openStatusTransition = (delivery: Delivery, status: string) => {
        setStatusTarget({ delivery, status });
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
                reason: statusReason,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setStatusTarget(null);
                    setStatusReason('');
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

    return (
        <AuthenticatedLayout>
            <Head title="Pengiriman" />

            <PageHeader
                title="Pengiriman Barang Jadi"
                subtitle="Surat Jalan, status logistik, dan retur pelanggan."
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
                    />
                    <StatCard
                        label="Terkirim"
                        value={<CountUp value={delivered} />}
                        icon={Check}
                        tone="ok"
                        hint={`${returned} diretur`}
                    />
                    <StatCard
                        label="Total qty kirim"
                        value={<CountUp value={totalShipped} />}
                        icon={Truck}
                        tone="info"
                    />
                    <StatCard
                        label="Pelanggan unik"
                        value={<CountUp value={uniqueCustomers} />}
                        icon={Undo2}
                        tone="violet"
                    />
                </KpiGrid>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Surat Jalan per Status"
                        description="Distribusi status logistik saat ini."
                    />
                    <ChartBars data={chartData} height={160} />
                </section>

                <FilterCard
                    title="Filter Surat Jalan"
                    description="Saring surat jalan berdasarkan nomor, status, pelanggan, dan tanggal kirim."
                    summary={`${filtered.length} dari ${deliveries.length} surat jalan`}
                    chips={filterChips}
                    emptyText="Menampilkan semua surat jalan yang tercatat."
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
                            placeholder="Cari nomor atau pelanggan…"
                        />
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
                        <label
                            className="sr-only"
                            htmlFor="delivery-customer-filter"
                        >
                            Filter pelanggan
                        </label>
                        <SearchableSelect
                            id="delivery-customer-filter"
                            value={customerFilter}
                            onChange={setCustomerFilter}
                            placeholder="Semua pelanggan"
                            searchPlaceholder="Cari pelanggan…"
                            emptyMessage="Pelanggan tidak ditemukan"
                            options={customerFilterOptions}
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
                    </FilterBar>
                </FilterCard>

                {pagination.paged.map((delivery) => {
                    const status = deliveryStatus[delivery.status] ?? {
                        label: delivery.status,
                        className: 'chip chip-neutral',
                    };
                    const transitions =
                        statusTransitions[delivery.status] ?? [];

                    return (
                        <section
                            key={delivery.id}
                            className="card p-4 transition hover:border-[var(--border-strong)]"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="num t-muted font-mono text-xs">
                                        {delivery.number}
                                    </p>
                                    <p className="t-strong font-semibold">
                                        {delivery.customer}
                                    </p>
                                    <p className="t-body text-sm">
                                        {delivery.warehouse} ·{' '}
                                        <span className="num">
                                            {delivery.date}
                                        </span>
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                    <span className={status.className}>
                                        {status.label}
                                    </span>
                                    <a
                                        href={delivery.pdf_url}
                                        className="btn btn-ghost btn-xs"
                                        aria-label={`Unduh PDF surat jalan ${delivery.number}`}
                                    >
                                        <FileText className="h-3 w-3" />
                                        PDF
                                    </a>
                                </div>
                            </div>

                            <div className="t-body mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                                {delivery.items.map((item, index) => (
                                    <span key={index} className="num">
                                        {item.sku} {item.size} × {item.qty}
                                    </span>
                                ))}
                            </div>

                            {canManage && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {transitions.map((target) => (
                                        <button
                                            key={target}
                                            type="button"
                                            className="btn btn-soft btn-xs"
                                            aria-label={`${transitionLabel[target] ?? target} surat jalan ${delivery.number}`}
                                            disabled={
                                                statusProcessing ||
                                                cancelProcessing
                                            }
                                            onClick={() =>
                                                openStatusTransition(
                                                    delivery,
                                                    target,
                                                )
                                            }
                                        >
                                            {transitionLabel[target] ?? target}
                                        </button>
                                    ))}
                                    {delivery.status === 'PREPARED' && (
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-xs"
                                            aria-label={`Batalkan surat jalan ${delivery.number}`}
                                            disabled={
                                                statusProcessing ||
                                                cancelProcessing
                                            }
                                            onClick={() =>
                                                setCancelTarget(delivery)
                                            }
                                        >
                                            Batalkan
                                        </button>
                                    )}
                                </div>
                            )}
                        </section>
                    );
                })}

                {filtered.length === 0 && (
                    <section className="card p-5 sm:p-6">
                        <EmptyState
                            icon={Truck}
                            title="Belum ada pengiriman"
                            description={
                                canCreate
                                    ? 'Terbitkan surat jalan pertama lewat tombol Buat Surat Jalan di kanan atas.'
                                    : 'Belum ada surat jalan yang tercatat. Surat jalan muncul setelah gudang mengirim barang jadi.'
                            }
                        />
                    </section>
                )}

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
            </div>

            {canCreate && (
                <FormDialog
                    open={deliveryOpen}
                    size="form"
                    title="Form Surat Jalan"
                    description="Terbitkan surat jalan barang jadi lengkap dengan tujuan, ekspedisi, dan rincian qty kirim."
                    submitLabel="Terbitkan Surat Jalan"
                    processing={form.processing}
                    onClose={closeDeliveryForm}
                    onSubmit={submit}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <Package
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    {form.data.items.length} baris kirim
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    Total {qty(totalQty)} unit
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-center gap-1.5">
                            <WarehouseIcon
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            Gudang:{' '}
                            <strong className="t-strong">
                                {selectedWarehouse?.name ?? '-'}
                            </strong>
                            {' · '}Tanggal kirim:{' '}
                            <strong className="num">
                                {slashDate(form.data.delivery_date)}
                            </strong>
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={summaryErrors}
                            title="Surat jalan belum dapat diterbitkan"
                            description="Perbaiki isian di bawah, lalu terbitkan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi, sisanya boleh dikosongkan."
                            steps={[
                                {
                                    title: 'Tentukan tujuan',
                                    description:
                                        'Pilih pelanggan, gudang asal barang jadi, dan alamat antar yang jelas.',
                                },
                                {
                                    title: 'Lengkapi ekspedisi',
                                    description:
                                        'Nama ekspedisi, nomor polisi, dan pengemudi membantu gudang saat serah terima.',
                                },
                                {
                                    title: 'Isi baris barang',
                                    description:
                                        'Tambahkan SKU dan qty. Qty minimal 0,01 PCS dan stok barang jadi langsung berkurang.',
                                },
                                {
                                    title: 'Periksa & terbitkan',
                                    description:
                                        'Nomor surat jalan dibuat otomatis; PDF dapat diunduh dari daftar.',
                                },
                            ]}
                            note="Stok barang jadi berkurang saat surat jalan diterbitkan. Pembatalan hanya berlaku untuk status Disiapkan dan mengembalikan stok ke gudang asal."
                        />

                        <FormSection
                            step={1}
                            title="Tujuan"
                            description="Tentukan penerima, gudang asal, tanggal kirim, dan alamat antar."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-6">
                                    <Field
                                        label="Pelanggan"
                                        htmlFor="customer_id"
                                        required
                                        error={form.errors.customer_id}
                                        hint="Penerima yang namanya tercetak pada surat jalan."
                                    >
                                        <SearchableSelect
                                            id="customer_id"
                                            name="customer_id"
                                            value={form.data.customer_id}
                                            onChange={(value) =>
                                                form.setData(
                                                    'customer_id',
                                                    value,
                                                )
                                            }
                                            options={customerOptions}
                                            placeholder="Pilih pelanggan"
                                            searchPlaceholder="Cari pelanggan…"
                                            emptyMessage="Pelanggan tidak ditemukan"
                                            clearable={false}
                                            invalid={!!form.errors.customer_id}
                                            describedBy={
                                                form.errors.customer_id
                                                    ? 'customer_id-error'
                                                    : undefined
                                            }
                                        />
                                    </Field>
                                </div>

                                <div className="md:col-span-6">
                                    <Field
                                        label="Gudang asal"
                                        htmlFor="warehouse_id"
                                        required
                                        error={form.errors.warehouse_id}
                                        hint="Hanya gudang barang jadi (BARANG_JADI) yang dapat mengirim."
                                    >
                                        <SearchableSelect
                                            id="warehouse_id"
                                            name="warehouse_id"
                                            value={form.data.warehouse_id}
                                            onChange={(value) =>
                                                form.setData(
                                                    'warehouse_id',
                                                    value,
                                                )
                                            }
                                            options={warehouseOptions}
                                            placeholder="Pilih gudang asal"
                                            searchPlaceholder="Cari gudang asal…"
                                            emptyMessage="Gudang tidak ditemukan"
                                            clearable={false}
                                            invalid={!!form.errors.warehouse_id}
                                            describedBy={
                                                form.errors.warehouse_id
                                                    ? 'warehouse_id-error'
                                                    : undefined
                                            }
                                        />
                                    </Field>
                                </div>

                                <div className="md:col-span-5">
                                    <p className="label">
                                        <span>Tanggal kirim</span>
                                        <span
                                            className="text-[var(--brand)]"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </p>
                                    <DatePicker
                                        label="Tanggal kirim"
                                        value={form.data.delivery_date}
                                        onChange={(value) =>
                                            form.setData('delivery_date', value)
                                        }
                                        fullWidth
                                        showLabel={false}
                                    />
                                    {form.errors.delivery_date ? (
                                        <p
                                            className="mt-1 px-1 text-[11px] font-medium"
                                            style={{ color: 'var(--bad)' }}
                                            role="alert"
                                        >
                                            {form.errors.delivery_date}
                                        </p>
                                    ) : (
                                        <p className="t-muted mt-1 px-1 text-[11px]">
                                            Menentukan tanggal dan nomor surat
                                            jalan.
                                        </p>
                                    )}
                                </div>

                                <div className="md:col-span-7">
                                    <Field
                                        label="Alamat tujuan"
                                        htmlFor="destination_address"
                                        required
                                        error={form.errors.destination_address}
                                        hint="Alamat lengkap agar pengemudi tidak perlu menebak lokasi antar."
                                    >
                                        <textarea
                                            id="destination_address"
                                            name="destination_address"
                                            className="input"
                                            rows={3}
                                            value={
                                                form.data.destination_address
                                            }
                                            placeholder="Jalan, nomor, kelurahan, kota, dan patokan lokasi…"
                                            onChange={(event) =>
                                                form.setData(
                                                    'destination_address',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Ekspedisi"
                            description="Isi bila pengiriman memakai ekspedisi atau pengemudi tertentu. Semua field di sini opsional."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-4">
                                    <Field
                                        label="Ekspedisi"
                                        htmlFor="expedition_name"
                                        optional
                                        error={form.errors.expedition_name}
                                        hint="Nama jasa kirim atau armada sendiri."
                                    >
                                        <input
                                            id="expedition_name"
                                            name="expedition_name"
                                            className="input"
                                            maxLength={100}
                                            value={form.data.expedition_name}
                                            placeholder="Contoh: Armada sendiri"
                                            onChange={(event) =>
                                                form.setData(
                                                    'expedition_name',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>

                                <div className="md:col-span-4">
                                    <Field
                                        label="No. polisi"
                                        htmlFor="vehicle_plate_number"
                                        optional
                                        error={form.errors.vehicle_plate_number}
                                        hint="Maks 20 karakter, mis. B 1234 XYZ."
                                    >
                                        <input
                                            id="vehicle_plate_number"
                                            name="vehicle_plate_number"
                                            className="input num"
                                            maxLength={20}
                                            value={
                                                form.data.vehicle_plate_number
                                            }
                                            onChange={(event) =>
                                                form.setData(
                                                    'vehicle_plate_number',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>

                                <div className="md:col-span-4">
                                    <Field
                                        label="Nama pengemudi"
                                        htmlFor="driver_name"
                                        optional
                                        error={form.errors.driver_name}
                                        hint="Dicatat untuk serah terima di pos gudang."
                                    >
                                        <input
                                            id="driver_name"
                                            className="input"
                                            maxLength={100}
                                            value={form.data.driver_name}
                                            onChange={(event) =>
                                                form.setData(
                                                    'driver_name',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Barang"
                            description="Tambahkan SKU barang jadi dan qty yang dikirim. Minimal satu baris."
                        >
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="chip chip-brand inline-flex items-center gap-1.5 text-[10px]">
                                    <Package
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                    />
                                    Hanya barang jadi (kategori JDI)
                                </span>
                                <span className="t-muted text-[10px]">
                                    {form.data.items.length} baris ·{' '}
                                    {qty(totalQty)} unit
                                </span>
                            </div>

                            <div className="space-y-2">
                                {form.data.items.map((line, index) => (
                                    <div
                                        key={index}
                                        className="subcard grid gap-3 p-3 md:grid-cols-12"
                                    >
                                        <div className="md:col-span-5">
                                            <Field
                                                label={`Barang ${index + 1}`}
                                                htmlFor={`items-${index}-item_id`}
                                                required
                                                error={
                                                    lineErrors[index]?.item ??
                                                    serverLineErrors[index]
                                                        ?.item
                                                }
                                            >
                                                <SearchableSelect
                                                    id={`items-${index}-item_id`}
                                                    value={line.item_id}
                                                    onChange={(value) =>
                                                        updateLine(index, {
                                                            item_id: value,
                                                        })
                                                    }
                                                    options={
                                                        deliveryItemOptions
                                                    }
                                                    placeholder="Pilih SKU"
                                                    searchPlaceholder="Cari SKU atau nama barang…"
                                                    emptyMessage="Barang jadi tidak ditemukan"
                                                    invalid={
                                                        !!(
                                                            lineErrors[index]
                                                                ?.item ??
                                                            serverLineErrors[
                                                                index
                                                            ]?.item
                                                        )
                                                    }
                                                    describedBy={
                                                        (lineErrors[index]
                                                            ?.item ??
                                                        serverLineErrors[index]
                                                            ?.item)
                                                            ? `items-${index}-item_id-error`
                                                            : undefined
                                                    }
                                                />
                                            </Field>
                                        </div>

                                        <div className="md:col-span-2">
                                            <Field
                                                label="Ukuran"
                                                htmlFor={`items-${index}-size`}
                                                optional
                                                error={
                                                    serverLineErrors[index]
                                                        ?.size
                                                }
                                            >
                                                <input
                                                    id={`items-${index}-size`}
                                                    className="input"
                                                    maxLength={10}
                                                    value={line.size}
                                                    onChange={(event) =>
                                                        updateLine(index, {
                                                            size: event.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </Field>
                                        </div>

                                        <div className="md:col-span-3">
                                            <Field
                                                label="Qty"
                                                htmlFor={`items-${index}-qty`}
                                                required
                                                error={
                                                    lineErrors[index]?.qty ??
                                                    serverLineErrors[index]?.qty
                                                }
                                                hint="Satuan PCS, minimal 0,01."
                                            >
                                                <input
                                                    id={`items-${index}-qty`}
                                                    className="input num"
                                                    type="number"
                                                    min={0.01}
                                                    step="0.01"
                                                    inputMode="decimal"
                                                    value={line.qty}
                                                    onChange={(event) =>
                                                        updateLine(index, {
                                                            qty: event.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </Field>
                                        </div>

                                        <div className="flex items-end md:col-span-2">
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-xs w-full justify-center"
                                                style={{ color: 'var(--bad)' }}
                                                aria-label={`Hapus baris ${index + 1}${line.item_id ? '' : ' (belum diisi)'}`}
                                                onClick={() =>
                                                    removeLine(index)
                                                }
                                            >
                                                <Trash2
                                                    className="h-3.5 w-3.5"
                                                    aria-hidden="true"
                                                />
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {form.data.items.length === 0 && (
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                        <AlertCircle
                                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                            aria-hidden="true"
                                        />
                                        <span className="t-muted">
                                            Belum ada baris barang. Klik Tambah
                                            Baris untuk memilih SKU barang jadi.
                                        </span>
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                className="btn btn-soft btn-sm mt-3 w-full sm:w-auto"
                                onClick={addLine}
                            >
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Tambah Baris
                            </button>

                            <p className="t-muted mt-2 flex items-start gap-2 text-[11px]">
                                <AlertCircle
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                    aria-hidden="true"
                                />
                                Stok barang jadi berkurang begitu surat jalan
                                diterbitkan. Qty melebihi stok akan ditolak
                                server.
                            </p>
                        </FormSection>

                        <FormSection
                            step={4}
                            title="Catatan"
                            description="Opsional. Tulis instruksi khusus untuk gudang atau pengemudi."
                            accent
                        >
                            <Field
                                label="Catatan surat jalan"
                                htmlFor="delivery_notes"
                                optional
                                error={form.errors.notes}
                                hint="Maks 500 karakter. Catatan tercetak di surat jalan."
                            >
                                <textarea
                                    id="delivery_notes"
                                    rows={3}
                                    className="input"
                                    maxLength={500}
                                    value={form.data.notes}
                                    placeholder="Contoh: bongkar di gudang belakang, hubungi Pak Andi sebelum tiba…"
                                    onChange={(event) =>
                                        form.setData(
                                            'notes',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <p className="t-muted mt-1 flex items-start gap-2 px-1 text-[10px]">
                                <MapPin
                                    className="mt-0.5 h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                Alamat tujuan tercetak dari section Tujuan;
                                catatan ini hanya pelengkap.
                            </p>
                        </FormSection>
                    </div>
                </FormDialog>
            )}

            <ConfirmDialog
                open={statusTarget !== null}
                title={
                    statusTarget?.status === 'RETURNED'
                        ? 'Retur surat jalan?'
                        : `${transitionLabel[statusTarget?.status ?? ''] ?? 'Ubah status'} surat jalan?`
                }
                description={
                    statusTarget
                        ? statusTarget.status === 'RETURNED'
                            ? `Seluruh ${qty(
                                  statusTarget.delivery.items.reduce(
                                      (total, item) => total + item.qty,
                                      0,
                                  ),
                              )} unit pada ${statusTarget.delivery.number} dikembalikan ke stok gudang asal dan status menjadi Diretur.`
                            : `${statusTarget.delivery.number} → ${
                                  deliveryStatus[statusTarget.status]?.label ??
                                  statusTarget.status
                              }. Stok tidak berubah.`
                        : undefined
                }
                confirmLabel={
                    statusTarget?.status === 'RETURNED'
                        ? 'Retur & kembalikan stok'
                        : 'Ubah status'
                }
                tone={
                    statusTarget?.status === 'RETURNED' ? 'danger' : 'default'
                }
                processing={statusProcessing}
                onConfirm={confirmStatusTransition}
                onClose={() => {
                    if (!statusProcessing) {
                        setStatusTarget(null);
                        setStatusError(null);
                    }
                }}
            >
                {statusTarget?.status === 'RETURNED' && (
                    <div className="space-y-2">
                        <Field
                            label="Alasan retur"
                            htmlFor="delivery-status-reason"
                            required
                            error={statusError ?? undefined}
                            hint="Maks 255 karakter. Alasan tersimpan pada catatan surat jalan."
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
                        <p className="t-muted text-[10px]">
                            {statusReason.length}/255 karakter. Retur
                            mengembalikan stok ke gudang asal dan tercatat di
                            audit trail; status tidak dapat diubah lagi setelah
                            diretur.
                        </p>
                    </div>
                )}
                {statusTarget?.status !== 'RETURNED' && (
                    <div className="space-y-2">
                        <p className="t-muted text-xs">
                            Perubahan status tercatat di audit trail. Stok tidak
                            berubah pada langkah ini.
                            {statusTarget?.status === 'DELIVERED'
                                ? ' Setelah ditandai terkirim, hanya retur yang tersedia.'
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
            </ConfirmDialog>

            <ConfirmDialog
                open={cancelTarget !== null}
                title="Batalkan surat jalan?"
                description={
                    cancelTarget
                        ? `Surat jalan ${cancelTarget.number} akan dibatalkan dan ${qty(
                              cancelTarget.items.reduce(
                                  (total, item) => total + item.qty,
                                  0,
                              ),
                          )} unit dikembalikan ke gudang asal.`
                        : undefined
                }
                confirmLabel="Batalkan surat jalan"
                tone="danger"
                processing={cancelProcessing}
                onConfirm={cancelDelivery}
                onClose={closeCancel}
            >
                <div className="space-y-2">
                    <p className="t-muted text-xs">
                        Stok kembali ke gudang asal dan status menjadi
                        Dibatalkan. Hanya surat jalan berstatus Disiapkan yang
                        dapat dibatalkan, dan tindakan ini tercatat di audit
                        trail.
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
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
