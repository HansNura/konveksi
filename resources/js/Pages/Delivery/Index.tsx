import ChartBars from '@/Components/ui/ChartBars';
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
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, FileText, Plus, Truck, Undo2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Customer = { id: number; name: string };
type Warehouse = { id: number; name: string };
type Item = { id: number; sku: string; name: string };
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

type FormErrors = Record<string, string | undefined>;

/** Field yang errornya sudah tampil inline di dalam form. */
const INLINE_ERROR_FIELDS = ['delivery_date', 'driver_name', 'notes'];

/**
 * Error server yang belum terlihat, mis. `idempotency`, `items.0.qty`,
 * atau pesan global lain.
 */
function unseenErrors(errors: FormErrors) {
    return Object.entries(errors).filter(
        ([key]) => !INLINE_ERROR_FIELDS.includes(key),
    );
}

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
    const [statusTarget, setStatusTarget] = useState<{
        delivery: Delivery;
        status: string;
    } | null>(null);
    const [statusReason, setStatusReason] = useState('');
    const [statusProcessing, setStatusProcessing] = useState(false);
    const [statusError, setStatusError] = useState<string | null>(null);
    const [deliveryOpen, setDeliveryOpen] = useState(false);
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

    const form = useForm({
        customer_id: String(customers[0]?.id ?? ''),
        warehouse_id: String(warehouses[0]?.id ?? ''),
        delivery_date: today(),
        destination_address: '',
        expedition_name: '',
        vehicle_plate_number: '',
        driver_name: '',
        notes: '',
        items: [{ item_id: '', size: 'M', qty: '' }],
    });

    const closeDeliveryForm = () => {
        setDeliveryOpen(false);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('delivery.store'), {
            onSuccess: () => {
                setDeliveryOpen(false);
                form.setData('items', [{ item_id: '', size: 'M', qty: '' }]);
            },
        });
    };

    const cancelDelivery = () => {
        if (!cancelTarget) return;
        router.post(route('delivery.cancel', cancelTarget.id));
        setCancelTarget(null);
    };

    const openStatusTransition = (delivery: Delivery, status: string) => {
        setStatusTarget({ delivery, status });
        setStatusReason('');
        setStatusError(null);
    };

    const confirmStatusTransition = () => {
        if (!statusTarget) return;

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
                        <FilterSelect
                            label="Filter pelanggan"
                            value={customerFilter}
                            onChange={setCustomerFilter}
                            allLabel="Semua pelanggan"
                            options={customers.map((customer) => ({
                                value: customer.name,
                                label: customer.name,
                            }))}
                        />
                        <FilterDate
                            label="Tanggal kirim mulai"
                            value={dateFrom}
                            onChange={setDateFrom}
                        />
                        <FilterDate
                            label="Tanggal kirim sampai"
                            value={dateTo}
                            onChange={setDateTo}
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
                                    : 'Belum ada surat jalan yang tercatat.'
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
                    title="Buat Surat Jalan"
                    description="Tujuan, ekspedisi, dan baris barang yang dikirim."
                    submitLabel="Terbitkan Surat Jalan"
                    processing={form.processing}
                    size="lg"
                    onClose={closeDeliveryForm}
                    onSubmit={submit}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Pelanggan" htmlFor="customer_id">
                            <select
                                id="customer_id"
                                name="customer_id"
                                className="select"
                                value={form.data.customer_id}
                                onChange={(e) =>
                                    form.setData('customer_id', e.target.value)
                                }
                            >
                                {customers.map((customer) => (
                                    <option
                                        key={customer.id}
                                        value={customer.id}
                                    >
                                        {customer.name}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Gudang asal" htmlFor="warehouse_id">
                            <select
                                id="warehouse_id"
                                name="warehouse_id"
                                className="select"
                                value={form.data.warehouse_id}
                                onChange={(e) =>
                                    form.setData('warehouse_id', e.target.value)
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

                        <Field
                            label="Tanggal kirim"
                            error={form.errors.delivery_date}
                        >
                            <DatePicker
                                label="Tanggal kirim"
                                value={form.data.delivery_date}
                                onChange={(value) =>
                                    form.setData('delivery_date', value)
                                }
                                fullWidth
                                showLabel={false}
                            />
                        </Field>

                        <Field
                            label="Alamat tujuan"
                            htmlFor="destination_address"
                        >
                            <textarea
                                id="destination_address"
                                name="destination_address"
                                className="input"
                                rows={2}
                                value={form.data.destination_address}
                                onChange={(e) =>
                                    form.setData(
                                        'destination_address',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field label="Ekspedisi" htmlFor="expedition_name">
                            <input
                                id="expedition_name"
                                name="expedition_name"
                                className="input"
                                value={form.data.expedition_name}
                                onChange={(e) =>
                                    form.setData(
                                        'expedition_name',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Nama Pengemudi"
                            htmlFor="driver_name"
                            error={form.errors.driver_name}
                        >
                            <input
                                id="driver_name"
                                className="input"
                                value={form.data.driver_name}
                                onChange={(e) =>
                                    form.setData('driver_name', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="No. polisi"
                            htmlFor="vehicle_plate_number"
                        >
                            <input
                                id="vehicle_plate_number"
                                name="vehicle_plate_number"
                                className="input"
                                value={form.data.vehicle_plate_number}
                                onChange={(e) =>
                                    form.setData(
                                        'vehicle_plate_number',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Catatan"
                            htmlFor="delivery_notes"
                            error={form.errors.notes}
                            className="sm:col-span-2"
                        >
                            <textarea
                                id="delivery_notes"
                                rows={2}
                                className="input"
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                            />
                        </Field>

                        <div className="space-y-2 sm:col-span-2">
                            <p className="label mb-0">Barang dikirim</p>
                            {form.data.items.map((line, index) => (
                                <div
                                    key={index}
                                    className="subcard grid gap-3 p-3 sm:grid-cols-3"
                                >
                                    <Field
                                        label="Barang"
                                        htmlFor={`items-${index}-item_id`}
                                    >
                                        <select
                                            id={`items-${index}-item_id`}
                                            className="select"
                                            value={line.item_id}
                                            onChange={(e) => {
                                                const next =
                                                    form.data.items.map(
                                                        (row, i) =>
                                                            i === index
                                                                ? {
                                                                      ...row,
                                                                      item_id:
                                                                          e
                                                                              .target
                                                                              .value,
                                                                  }
                                                                : row,
                                                    );
                                                form.setData('items', next);
                                            }}
                                        >
                                            <option value="">Pilih SKU</option>
                                            {items.map((item) => (
                                                <option
                                                    key={item.id}
                                                    value={item.id}
                                                >
                                                    {item.sku}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    <Field
                                        label="Ukuran"
                                        htmlFor={`items-${index}-size`}
                                    >
                                        <input
                                            id={`items-${index}-size`}
                                            className="input"
                                            value={line.size}
                                            onChange={(e) => {
                                                const next =
                                                    form.data.items.map(
                                                        (row, i) =>
                                                            i === index
                                                                ? {
                                                                      ...row,
                                                                      size: e
                                                                          .target
                                                                          .value,
                                                                  }
                                                                : row,
                                                    );
                                                form.setData('items', next);
                                            }}
                                        />
                                    </Field>

                                    <Field
                                        label="Qty"
                                        htmlFor={`items-${index}-qty`}
                                    >
                                        <input
                                            id={`items-${index}-qty`}
                                            className="input num"
                                            type="number"
                                            value={line.qty}
                                            onChange={(e) => {
                                                const next =
                                                    form.data.items.map(
                                                        (row, i) =>
                                                            i === index
                                                                ? {
                                                                      ...row,
                                                                      qty: e
                                                                          .target
                                                                          .value,
                                                                  }
                                                                : row,
                                                    );
                                                form.setData('items', next);
                                            }}
                                        />
                                    </Field>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            className="btn btn-soft btn-sm sm:col-span-2"
                            onClick={() =>
                                form.setData('items', [
                                    ...form.data.items,
                                    { item_id: '', size: 'M', qty: '' },
                                ])
                            }
                        >
                            + Tambah Baris
                        </button>
                    </div>

                    {unseenErrors(form.errors).length > 0 && (
                        <div
                            className="mt-3 space-y-1 rounded-2xl border px-4 py-3 text-xs"
                            style={{
                                borderColor:
                                    'color-mix(in srgb, var(--bad) 35%, transparent)',
                                background: 'var(--bad-bg)',
                                color: 'var(--bad)',
                            }}
                            role="alert"
                            aria-live="polite"
                        >
                            {unseenErrors(form.errors).map(([key, error]) => (
                                <p key={key}>{error}</p>
                            ))}
                        </div>
                    )}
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
                            ? `Stok ${statusTarget.delivery.items.reduce(
                                  (total, item) => total + item.qty,
                                  0,
                              )} unit akan dikembalikan ke gudang. Isi alasan retur.`
                            : `${statusTarget.delivery.number} → ${deliveryStatus[statusTarget.status]?.label ?? statusTarget.status}.`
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
                    <Field
                        label="Alasan retur"
                        htmlFor="delivery-status-reason"
                        error={statusError ?? undefined}
                    >
                        <textarea
                            id="delivery-status-reason"
                            rows={3}
                            className="input"
                            value={statusReason}
                            onChange={(event) =>
                                setStatusReason(event.target.value)
                            }
                            placeholder="Alasan barang diretur, mis. alamat salah atau barang cacat."
                        />
                    </Field>
                )}
                {statusTarget?.status !== 'RETURNED' && statusError && (
                    <p
                        className="text-xs"
                        style={{ color: 'var(--bad)' }}
                        role="alert"
                    >
                        {statusError}
                    </p>
                )}
            </ConfirmDialog>

            <ConfirmDialog
                open={cancelTarget !== null}
                title="Batalkan surat jalan?"
                description={
                    cancelTarget
                        ? `Surat jalan ${cancelTarget.number} akan dibatalkan dan stok dikembalikan ke gudang asal.`
                        : undefined
                }
                confirmLabel="Batalkan surat jalan"
                tone="danger"
                onConfirm={cancelDelivery}
                onClose={() => setCancelTarget(null)}
            />
        </AuthenticatedLayout>
    );
}
