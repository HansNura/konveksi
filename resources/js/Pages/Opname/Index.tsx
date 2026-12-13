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
import { compactRupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    ClipboardList,
    ClipboardX,
    Plus,
    Scale,
    ShieldCheck,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Warehouse = { id: number; name: string };
type Item = {
    id: number;
    name: string;
    sku: string;
    base_unit: string;
    warehouse_ids: number[];
    stocks: { warehouse_id: number; qty: number }[];
    reorder_point: number;
};
type Opname = {
    id: number;
    number: string;
    warehouse?: string;
    date: string;
    status: string;
    valuation: number;
    items: {
        name?: string;
        sku?: string;
        system: number;
        physical: number;
        difference: number;
        reason: string;
    }[];
};

const opnameStatus: Record<string, { label: string; className: string }> = {
    WAITING_APPROVAL: {
        label: 'Menunggu persetujuan',
        className: 'chip chip-warn',
    },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
};

export default function OpnameIndex({
    warehouses,
    items,
    opnames,
    canApprove,
    canCreate,
    showSystemStock,
}: {
    warehouses: Warehouse[];
    items: Item[];
    opnames: Opname[];
    canApprove: boolean;
    canCreate: boolean;
    showSystemStock: boolean;
}) {
    const [warehouseId, setWarehouseId] = useState(
        String(warehouses[0]?.id ?? ''),
    );
    const [physical, setPhysical] = useState<Record<number, string>>({});
    const [reasons, setReasons] = useState<Record<number, string>>({});
    const [date, setDate] = useState(today());
    const [submitErrors, setSubmitErrors] = useState<string[]>([]);
    const [opnameOpen, setOpnameOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [rejectTarget, setRejectTarget] = useState<Opname | null>(null);
    const [rejectionNotes, setRejectionNotes] = useState('');
    const [rejectError, setRejectError] = useState(false);
    const [approveTarget, setApproveTarget] = useState<Opname | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [warehouseFilter, setWarehouseFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const debouncedQuery = useDebouncedValue(query);
    const filteredOpnames = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return opnames.filter((opname) => {
            if (
                needle &&
                ![opname.number, opname.warehouse]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter && opname.status !== statusFilter) return false;
            if (warehouseFilter && opname.warehouse !== warehouseFilter) {
                return false;
            }
            if (dateFrom && opname.date < dateFrom) return false;
            if (dateTo && opname.date > dateTo) return false;

            return true;
        });
    }, [
        opnames,
        debouncedQuery,
        statusFilter,
        warehouseFilter,
        dateFrom,
        dateTo,
    ]);
    const pagination = usePagination(filteredOpnames);
    const waitingCount = opnames.filter(
        (opname) => opname.status === 'WAITING_APPROVAL',
    ).length;
    const approvedCount = opnames.filter(
        (opname) => opname.status === 'APPROVED',
    ).length;
    const totalValuation = opnames.reduce(
        (total, opname) => total + opname.valuation,
        0,
    );
    const totalDifference = opnames.reduce(
        (total, opname) =>
            total +
            opname.items.reduce(
                (sum, item) => sum + Math.abs(item.difference),
                0,
            ),
        0,
    );
    const chartData = [...opnames]
        .slice(0, 8)
        .reverse()
        .map((opname) => ({
            label: opname.number.split('/').pop() ?? opname.date,
            values: [{ value: opname.valuation, kind: 'brand' as const }],
        }));
    const activeFilters = [
        query.trim(),
        statusFilter,
        warehouseFilter,
        dateFrom,
        dateTo,
    ].filter(Boolean).length;

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setWarehouseFilter('');
        setDateFrom('');
        setDateTo('');
    };

    const opnameChips: FilterChip[] = [];

    if (query.trim()) {
        opnameChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        opnameChips.push({
            key: 'status',
            label: `Status: ${
                opnameStatus[statusFilter]?.label ?? statusFilter
            }`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (warehouseFilter) {
        opnameChips.push({
            key: 'warehouse',
            label: `Gudang: ${warehouseFilter}`,
            onClear: () => setWarehouseFilter(''),
        });
    }
    if (dateFrom) {
        opnameChips.push({
            key: 'date-from',
            label: `Dari: ${dateFrom}`,
            onClear: () => setDateFrom(''),
        });
    }
    if (dateTo) {
        opnameChips.push({
            key: 'date-to',
            label: `Sampai: ${dateTo}`,
            onClear: () => setDateTo(''),
        });
    }

    const stockFor = (item: Item) =>
        item.stocks.find((stock) => stock.warehouse_id === Number(warehouseId))
            ?.qty ?? 0;

    const warehouseItems = useMemo(
        () =>
            items.filter((item) =>
                item.warehouse_ids.includes(Number(warehouseId)),
            ),
        [items, warehouseId],
    );

    const changeWarehouse = (value: string) => {
        setWarehouseId(value);
        setPhysical({});
        setReasons({});
        setSubmitErrors([]);
    };

    const closeOpnameForm = () => {
        setOpnameOpen(false);
        setPhysical({});
        setReasons({});
        setSubmitErrors([]);
        setDate(today());
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const rows = Object.entries(physical)
            .filter(([, value]) => value !== '')
            .map(([id, value]) => ({
                item_id: Number(id),
                physical_stock_qty: value,
                reason: reasons[Number(id)] ?? '',
            }));

        if (rows.length === 0) {
            setSubmitErrors(['Isi minimal satu stok fisik.']);
            return;
        }

        if (showSystemStock) {
            const missingReason = rows.find((row) => {
                const item = items.find(
                    (candidate) => candidate.id === row.item_id,
                );

                return (
                    item &&
                    Math.abs(Number(row.physical_stock_qty) - stockFor(item)) >
                        0.001 &&
                    !row.reason
                );
            });

            if (missingReason) {
                setSubmitErrors([
                    'Setiap baris dengan selisih wajib memilih alasan.',
                ]);
                return;
            }
        }

        setSubmitErrors([]);
        setSubmitting(true);

        router.post(
            route('opname.store'),
            {
                warehouse_id: warehouseId,
                opname_date: date,
                items: rows,
            },
            {
                onSuccess: () => closeOpnameForm(),
                onError: (errors) => {
                    // Semua pesan server ditampilkan, termasuk `idempotency`
                    // dan error baris (`items.0.reason`, dst.).
                    const messages = Object.values(errors)
                        .flatMap((message) => String(message).split('\n'))
                        .map((message) => message.trim())
                        .filter(Boolean);

                    setSubmitErrors(
                        messages.length > 0
                            ? messages
                            : ['Opname gagal disimpan. Periksa kembali isian.'],
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const cancelReject = () => {
        setRejectTarget(null);
        setRejectionNotes('');
        setRejectError(false);
    };

    const approveOpname = () => {
        if (!approveTarget) return;

        router.post(route('opname.approve', approveTarget.id));
        setApproveTarget(null);
    };

    const rejectOpname = () => {
        if (!rejectTarget) return;

        if (rejectionNotes.trim() === '') {
            setRejectError(true);
            return;
        }

        router.post(route('opname.reject', rejectTarget.id), {
            rejection_notes: rejectionNotes,
        });

        cancelReject();
    };

    return (
        <AuthenticatedLayout>
            <Head title="Stock Opname" />

            <PageHeader
                title="Stock Opname"
                subtitle="Blind count per gudang; approval Direksi menerapkan delta."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Stock Opname' }]}
                actions={
                    canCreate && (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={() => setOpnameOpen(true)}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Buat Opname
                        </button>
                    )
                }
            />

            <KpiGrid>
                <StatCard
                    label="Total sesi"
                    value={<CountUp value={opnames.length} />}
                    icon={ClipboardList}
                    tone="brand"
                />
                <StatCard
                    label="Menunggu approval"
                    value={<CountUp value={waitingCount} />}
                    icon={ShieldCheck}
                    tone="warn"
                    hint={`${approvedCount} disetujui`}
                />
                <StatCard
                    label="Total valuasi selisih"
                    value={
                        <CountUp
                            value={totalValuation}
                            format={compactRupiah}
                        />
                    }
                    icon={Scale}
                    tone="bad"
                />
                <StatCard
                    label="Total qty selisih"
                    value={<CountUp value={totalDifference} />}
                    icon={ClipboardX}
                    tone="info"
                />
            </KpiGrid>

            {chartData.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Valuasi Selisih per Sesi"
                        description="Delapan sesi terbaru."
                    />
                    <ChartBars
                        data={chartData}
                        height={170}
                        format={compactRupiah}
                    />
                </section>
            )}

            <FilterCard
                title="Filter Opname"
                description="Saring sesi stock opname pada tabel di bawah."
                summary={`${filteredOpnames.length} dari ${opnames.length} opname`}
                chips={opnameChips}
                emptyText="Menampilkan semua sesi opname yang tercatat."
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
                        placeholder="Cari nomor atau gudang…"
                    />
                    <FilterSelect
                        label="Filter status opname"
                        value={statusFilter}
                        onChange={setStatusFilter}
                        allLabel="Semua status"
                        options={Object.entries(opnameStatus).map(
                            ([value, meta]) => ({
                                value,
                                label: meta.label,
                            }),
                        )}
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
                        label="Tanggal opname mulai"
                        value={dateFrom}
                        onChange={setDateFrom}
                    />
                    <FilterDate
                        label="Tanggal opname sampai"
                        value={dateTo}
                        onChange={setDateTo}
                    />
                </FilterBar>
            </FilterCard>

            <section className="card p-5 sm:p-6">
                <SectionHeader
                    title="Sesi Opname"
                    description={`${filteredOpnames.length} dari ${opnames.length} sesi tercatat · approval Direksi menerapkan selisih`}
                />

                {filteredOpnames.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title="Belum ada sesi opname"
                        description={
                            canCreate
                                ? 'Ajukan hitung fisik pertama lewat tombol Buat Opname di kanan atas.'
                                : 'Belum ada sesi stock opname yang tercatat.'
                        }
                    />
                ) : (
                    <div className="space-y-3">
                        {pagination.paged.map((opname) => {
                            const status = opnameStatus[opname.status] ?? {
                                label: opname.status,
                                className: 'chip chip-neutral',
                            };

                            return (
                                <div key={opname.id} className="subcard p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="num t-muted font-mono text-xs">
                                                {opname.number}
                                            </p>
                                            <p className="t-strong font-semibold">
                                                {opname.warehouse} ·{' '}
                                                <span className="num">
                                                    {opname.date}
                                                </span>
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                            <span className={status.className}>
                                                {status.label}
                                            </span>
                                            {canApprove &&
                                                opname.status ===
                                                    'WAITING_APPROVAL' && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ink btn-xs"
                                                            aria-label={`Setujui opname ${opname.number}`}
                                                            onClick={() =>
                                                                setApproveTarget(
                                                                    opname,
                                                                )
                                                            }
                                                        >
                                                            Setujui
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger btn-xs"
                                                            aria-label={`Tolak opname ${opname.number}`}
                                                            onClick={() => {
                                                                setRejectTarget(
                                                                    opname,
                                                                );
                                                                setRejectionNotes(
                                                                    '',
                                                                );
                                                                setRejectError(
                                                                    false,
                                                                );
                                                            }}
                                                        >
                                                            Tolak
                                                        </button>
                                                    </>
                                                )}
                                        </div>
                                    </div>

                                    <div className="t-muted mt-2 space-y-0.5 text-xs">
                                        {opname.items.map((item, index) => (
                                            <div key={index}>
                                                {item.sku}:{' '}
                                                <span className="num">
                                                    {showSystemStock &&
                                                        `sistem ${item.system} → `}
                                                    fisik {item.physical} (
                                                    {item.difference})
                                                </span>{' '}
                                                · {item.reason ?? '—'}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                <TablePagination
                    page={pagination.page}
                    pageCount={pagination.pageCount}
                    total={pagination.total}
                    perPage={pagination.perPage}
                    start={pagination.start}
                    onPageChange={pagination.setPage}
                    onPerPageChange={pagination.setPerPage}
                    label="sesi"
                />
            </section>

            {canCreate && (
                <FormDialog
                    open={opnameOpen}
                    title="Hitung Fisik"
                    description="Masukkan hasil hitung fisik per barang pada gudang terpilih."
                    submitLabel="Ajukan Opname"
                    size="xl"
                    onClose={closeOpnameForm}
                    onSubmit={submit}
                    processing={submitting}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Gudang" htmlFor="opname-warehouse">
                            <select
                                id="opname-warehouse"
                                className="select"
                                value={warehouseId}
                                onChange={(e) =>
                                    changeWarehouse(e.target.value)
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

                        <Field label="Tanggal opname">
                            <DatePicker
                                label="Tanggal opname"
                                value={date}
                                onChange={setDate}
                                fullWidth
                                showLabel={false}
                            />
                        </Field>
                    </div>

                    {submitErrors.length > 0 && (
                        <div
                            className="mt-3 space-y-1 rounded-2xl border px-4 py-3 text-xs font-medium"
                            style={{
                                borderColor:
                                    'color-mix(in srgb, var(--bad) 35%, transparent)',
                                background: 'var(--bad-bg)',
                                color: 'var(--bad)',
                            }}
                            role="alert"
                        >
                            {submitErrors.map((message, index) => (
                                <p key={index}>{message}</p>
                            ))}
                        </div>
                    )}

                    <div className="mt-4">
                        {items.length === 0 ? (
                            <EmptyState
                                icon={ClipboardList}
                                title="Belum ada barang"
                                description="Belum ada barang yang dapat dihitung pada gudang ini."
                            />
                        ) : (
                            <>
                                <p className="table-hint">
                                    Geser ke samping untuk kolom lain →
                                </p>
                                <div className="table-wrap">
                                    <table className="data">
                                        <thead>
                                            <tr>
                                                <th scope="col">SKU</th>
                                                <th scope="col">Barang</th>
                                                {showSystemStock && (
                                                    <th
                                                        scope="col"
                                                        className="text-right"
                                                    >
                                                        Stok Sistem
                                                    </th>
                                                )}
                                                <th scope="col">Fisik</th>
                                                <th scope="col">Alasan</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {warehouseItems.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="num t-muted whitespace-nowrap">
                                                        {item.sku}
                                                    </td>
                                                    <td className="t-strong">
                                                        {item.name}
                                                    </td>
                                                    {showSystemStock && (
                                                        <td className="num whitespace-nowrap text-right">
                                                            {stockFor(item)}{' '}
                                                            {item.base_unit}
                                                        </td>
                                                    )}
                                                    <td>
                                                        <input
                                                            className="input num max-w-[120px]"
                                                            type="number"
                                                            step="0.01"
                                                            aria-label={`Stok fisik ${item.sku}`}
                                                            value={
                                                                physical[
                                                                    item.id
                                                                ] ?? ''
                                                            }
                                                            onChange={(e) =>
                                                                setPhysical({
                                                                    ...physical,
                                                                    [item.id]:
                                                                        e.target
                                                                            .value,
                                                                })
                                                            }
                                                        />
                                                    </td>
                                                    <td>
                                                        <select
                                                            className="select max-w-[160px]"
                                                            aria-label={`Alasan penyesuaian ${item.sku}`}
                                                            value={
                                                                reasons[
                                                                    item.id
                                                                ] ?? ''
                                                            }
                                                            onChange={(e) =>
                                                                setReasons({
                                                                    ...reasons,
                                                                    [item.id]:
                                                                        e.target
                                                                            .value,
                                                                })
                                                            }
                                                        >
                                                            <option value="">
                                                                — pilih alasan —
                                                            </option>
                                                            <option value="KOREKSI">
                                                                Koreksi Hitung
                                                            </option>
                                                            <option value="SUSUT">
                                                                Susut
                                                            </option>
                                                            <option value="CACAT">
                                                                Cacat
                                                            </option>
                                                            <option value="RUSAK">
                                                                Rusak
                                                            </option>
                                                            <option value="HILANG">
                                                                Hilang
                                                            </option>
                                                        </select>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>
                </FormDialog>
            )}

            <ConfirmDialog
                open={approveTarget !== null}
                title="Setujui opname?"
                description={
                    approveTarget
                        ? `${approveTarget.number} · ${approveTarget.items.length} baris · valuasi selisih ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(approveTarget.valuation)}. Stok akan disesuaikan permanen.`
                        : undefined
                }
                confirmLabel="Setujui & Sesuaikan Stok"
                onConfirm={approveOpname}
                onClose={() => setApproveTarget(null)}
            >
                <p className="t-muted text-xs">
                    Tindakan ini tercatat di audit trail dan tidak dapat
                    dibatalkan.
                </p>
            </ConfirmDialog>

            <ConfirmDialog
                open={rejectTarget !== null}
                title="Tolak opname?"
                description={
                    rejectTarget
                        ? `Sesi ${rejectTarget.number} akan ditolak dan dikembalikan ke gudang.`
                        : undefined
                }
                confirmLabel="Tolak opname"
                tone="danger"
                onConfirm={rejectOpname}
                onClose={cancelReject}
            >
                <Field
                    label="Alasan penolakan"
                    htmlFor="rejection-notes"
                    error={
                        rejectError
                            ? 'Alasan penolakan wajib diisi.'
                            : undefined
                    }
                    hint="Alasan dikirim ke Admin Gudang melalui notifikasi."
                >
                    <textarea
                        id="rejection-notes"
                        className="input"
                        rows={3}
                        value={rejectionNotes}
                        onChange={(e) => {
                            setRejectionNotes(e.target.value);
                            setRejectError(false);
                        }}
                    />
                </Field>
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
