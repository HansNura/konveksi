import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    CheckCircle2,
    ClipboardList,
    ClipboardX,
    Eye,
    Lock,
    Plus,
    Scale,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import OpnameDetailDrawer, {
    opnameStatusMeta as opnameStatus,
    type OpnameDetail,
} from './Partials/OpnameDetailDrawer';

type Warehouse = { id: number; name: string };
type Item = {
    id: number;
    name: string;
    sku: string;
    base_unit: string;
    color?: string | null;
    size?: string | null;
    warehouse_ids: number[];
    stocks: { warehouse_id: number; qty: number }[];
    reorder_point: number;
};
type Opname = OpnameDetail;

const reasonOptions = [
    { value: 'KOREKSI', label: 'Koreksi hitung' },
    { value: 'SUSUT', label: 'Susut' },
    { value: 'CACAT', label: 'Cacat' },
    { value: 'RUSAK', label: 'Rusak' },
    { value: 'HILANG', label: 'Hilang' },
];

const qtyFormat = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
});

const qty = (value: number): string => qtyFormat.format(Number(value) || 0);

const dateLabel = (value: string): string => {
    const [year, month, day] = value.slice(0, 10).split('-');

    return year && month && day ? `${day}/${month}/${year}` : value;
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
    const [rejectError, setRejectError] = useState<string | null>(null);
    const [rejectProcessing, setRejectProcessing] = useState(false);
    const [approveTarget, setApproveTarget] = useState<Opname | null>(null);
    const [approveError, setApproveError] = useState<string | null>(null);
    const [approveProcessing, setApproveProcessing] = useState(false);
    const [detail, setDetail] = useState<Opname | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [warehouseFilter, setWarehouseFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const debouncedQuery = useDebouncedValue(query);

    const warehouseOptions = useMemo(
        () =>
            warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
            })),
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
    const filteredOpnames = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return opnames.filter((opname) => {
            if (
                needle &&
                ![
                    opname.number,
                    opname.warehouse ?? '',
                    ...opname.items.flatMap((item) => [
                        item.sku ?? '',
                        item.name ?? '',
                    ]),
                ]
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
            fullLabel: `${opname.number} · ${opname.warehouse ?? ''}`,
            values: [
                {
                    value: opname.valuation,
                    kind: 'brand' as const,
                    name: 'Valuasi selisih',
                },
            ],
        }));
    const activeAdvancedFilters = [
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

    const resetAdvancedFilters = () => {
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
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        opnameChips.push({
            key: 'status',
            label: `Status: ${
                opnameStatus[statusFilter]?.label ?? statusFilter
            }`,
            tone: 'info',
            onClear: () => setStatusFilter(''),
        });
    }
    if (warehouseFilter) {
        opnameChips.push({
            key: 'warehouse',
            label: `Gudang: ${warehouseFilter}`,
            tone: 'violet',
            onClear: () => setWarehouseFilter(''),
        });
    }
    if (dateFrom) {
        opnameChips.push({
            key: 'date-from',
            label: `Dari: ${dateFrom}`,
            tone: 'neutral',
            onClear: () => setDateFrom(''),
        });
    }
    if (dateTo) {
        opnameChips.push({
            key: 'date-to',
            label: `Sampai: ${dateTo}`,
            tone: 'neutral',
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

    const physicalOf = (item: Item) => physical[item.id] ?? '';
    const differenceOf = (item: Item) =>
        Number(physicalOf(item) || 0) - stockFor(item);

    const selectedWarehouse = warehouses.find(
        (warehouse) => String(warehouse.id) === warehouseId,
    );

    const filledItems = useMemo(
        () => warehouseItems.filter((item) => (physical[item.id] ?? '') !== ''),
        [physical, warehouseItems],
    );

    const differenceRows = useMemo(() => {
        if (!showSystemStock) return filledItems;

        return filledItems.filter((item) => {
            const system =
                item.stocks.find(
                    (stock) => stock.warehouse_id === Number(warehouseId),
                )?.qty ?? 0;

            return Math.abs(Number(physical[item.id] ?? 0) - system) > 0.001;
        });
    }, [filledItems, physical, showSystemStock, warehouseId]);

    const netDifference = useMemo(() => {
        if (!showSystemStock) return null;

        return filledItems.reduce((total, item) => {
            const system =
                item.stocks.find(
                    (stock) => stock.warehouse_id === Number(warehouseId),
                )?.qty ?? 0;

            return total + (Number(physical[item.id] ?? 0) - system);
        }, 0);
    }, [filledItems, physical, showSystemStock, warehouseId]);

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

        if (!warehouseId) {
            setSubmitErrors(['Pilih gudang yang dihitung terlebih dahulu.']);
            return;
        }

        const rows = Object.entries(physical)
            .filter(([, value]) => String(value).trim() !== '')
            .map(([id, value]) => ({
                item_id: Number(id),
                physical_stock_qty: value,
                reason: reasons[Number(id)] ?? '',
            }));

        if (rows.length === 0) {
            setSubmitErrors([
                'Isi minimal satu baris stok fisik. Baris kosong tidak dikirim.',
            ]);
            return;
        }

        const invalid = rows.find(
            (row) =>
                !Number.isFinite(Number(row.physical_stock_qty)) ||
                Number(row.physical_stock_qty) < 0,
        );

        if (invalid) {
            setSubmitErrors([
                'Stok fisik harus berupa angka 0 atau lebih. Perbaiki baris yang ditandai.',
            ]);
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
                    'Setiap baris dengan selisih wajib diberi alasan penyesuaian.',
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
                            : ['Opname gagal diajukan. Periksa kembali isian.'],
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const openReject = (opname: Opname) => {
        setRejectTarget(opname);
        setRejectionNotes('');
        setRejectError(null);
    };

    const cancelReject = () => {
        setRejectTarget(null);
        setRejectionNotes('');
        setRejectError(null);
    };

    const openApprove = (opname: Opname) => {
        setApproveTarget(opname);
        setApproveError(null);
    };

    const closeApprove = () => {
        if (approveProcessing) return;

        setApproveTarget(null);
        setApproveError(null);
    };

    const approveOpname = () => {
        if (!approveTarget || approveProcessing) return;

        setApproveProcessing(true);
        setApproveError(null);

        router.post(route('opname.approve', approveTarget.id), undefined, {
            preserveScroll: true,
            onSuccess: () => setApproveTarget(null),
            onError: (errors) =>
                setApproveError(
                    errors.status ??
                        errors.items ??
                        'Opname gagal disetujui. Coba lagi setelah memeriksa stok.',
                ),
            onFinish: () => setApproveProcessing(false),
        });
    };

    const rejectOpname = () => {
        if (!rejectTarget || rejectProcessing) return;

        if (rejectionNotes.trim() === '') {
            setRejectError('Alasan penolakan wajib diisi.');
            return;
        }

        setRejectProcessing(true);
        setRejectError(null);

        router.post(
            route('opname.reject', rejectTarget.id),
            { rejection_notes: rejectionNotes },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectTarget(null);
                    setRejectionNotes('');
                },
                onError: (errors) =>
                    setRejectError(
                        errors.rejection_notes ??
                            errors.status ??
                            'Opname gagal ditolak. Coba lagi.',
                    ),
                onFinish: () => setRejectProcessing(false),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Stock Opname" />

            <PageHeader
                title="Stock Opname"
                subtitle="Hitung fisik stok per gudang; selisih diterapkan setelah approval Direksi."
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
                    hint={`${approvedCount} disetujui`}
                />
                <StatCard
                    label="Menunggu approval"
                    value={<CountUp value={waitingCount} />}
                    icon={ShieldCheck}
                    tone="warn"
                    hint="perlu keputusan Direksi"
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
                    hint="akumulasi nilai selisih"
                />
                <StatCard
                    label="Total qty selisih"
                    value={<CountUp value={totalDifference} />}
                    icon={ClipboardX}
                    tone="info"
                    hint="akumulasi selisih fisik"
                />
            </KpiGrid>

            {chartData.length > 0 && (
                <ChartCard
                    title="Valuasi Selisih per Sesi"
                    description="Delapan sesi terbaru, diurutkan dari yang paling lama."
                >
                    <ChartBars
                        data={chartData}
                        height={170}
                        format={compactRupiah}
                    />
                </ChartCard>
            )}

            <FilterCard
                title="Filter Opname"
                description="Saring sesi stock opname pada tabel di bawah."
                summary={`${filteredOpnames.length} dari ${opnames.length} opname`}
                chips={opnameChips}
                emptyText="Menampilkan semua sesi opname yang tercatat."
                search={
                    <TableSearch
                        value={query}
                        onChange={setQuery}
                        placeholder="Cari nomor, gudang, SKU, atau barang…"
                        label="Cari opname"
                    />
                }
                advancedActiveCount={activeAdvancedFilters}
                onClearAdvanced={resetAdvancedFilters}
                onReset={resetFilters}
                advanced={
                    <>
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
                        <label
                            className="sr-only"
                            htmlFor="opname-warehouse-filter"
                        >
                            Filter gudang
                        </label>
                        <SearchableSelect
                            id="opname-warehouse-filter"
                            value={warehouseFilter}
                            onChange={setWarehouseFilter}
                            placeholder="Semua gudang"
                            searchPlaceholder="Cari gudang…"
                            emptyMessage="Gudang tidak ditemukan"
                            options={warehouseFilterOptions}
                        />
                        <DateRangePicker
                            label="Rentang tanggal opname"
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
                title="Sesi Opname"
                description={`${filteredOpnames.length} dari ${opnames.length} sesi tercatat · approval Direksi menerapkan selisih`}
                hint="Klik baris atau ikon ⋯ di kolom Aksi untuk melihat rincian hitung fisik."
                footer={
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
                }
            >
                {filteredOpnames.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title="Belum ada sesi opname"
                        description={
                            canCreate
                                ? 'Ajukan hitung fisik pertama lewat tombol Buat Opname di kanan atas.'
                                : 'Belum ada sesi stock opname yang tercatat. Sesi muncul setelah gudang mengajukan hitung fisik.'
                        }
                    />
                ) : (
                    <div className="table-wrap">
                        <table
                            className="data table-refined"
                            style={{ minWidth: 1020 }}
                        >
                            <thead>
                                <tr>
                                    <th scope="col">No. Opname</th>
                                    <th scope="col">Tanggal</th>
                                    <th scope="col">Gudang</th>
                                    <th scope="col">Barang</th>
                                    <th scope="col" className="text-right">
                                        Selisih
                                    </th>
                                    <th scope="col" className="text-right">
                                        Valuasi
                                    </th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagination.paged.map((opname) => {
                                    const status = opnameStatus[
                                        opname.status
                                    ] ?? {
                                        label: opname.status,
                                        className: 'chip chip-neutral',
                                    };

                                    return (
                                        <tr
                                            key={opname.id}
                                            onClick={() => setDetail(opname)}
                                            className={`cursor-pointer ${
                                                detail?.id === opname.id ||
                                                openRowId === opname.id
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td className="whitespace-nowrap">
                                                <p className="num t-strong font-mono text-[11px] font-semibold">
                                                    {opname.number}
                                                </p>
                                                <p className="t-muted text-[11px]">
                                                    {opname.conducted_by ?? '—'}
                                                </p>
                                            </td>
                                            <td className="num t-muted whitespace-nowrap">
                                                {dateLabel(opname.date)}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {opname.warehouse ?? '—'}
                                            </td>
                                            <td>
                                                <p className="t-strong font-semibold">
                                                    {opname.items_count} baris
                                                </p>
                                                <p className="t-muted num max-w-[220px] truncate font-mono text-[11px]">
                                                    {opname.items
                                                        .slice(0, 2)
                                                        .map(
                                                            (item) =>
                                                                item.sku ?? '',
                                                        )
                                                        .filter(Boolean)
                                                        .join(', ')}
                                                    {opname.items_count > 2
                                                        ? ` +${
                                                              opname.items_count -
                                                              2
                                                          }`
                                                        : ''}
                                                </p>
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {opname.total_difference > 0
                                                    ? qty(
                                                          opname.total_difference,
                                                      )
                                                    : '—'}
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {compactRupiah(
                                                    opname.valuation,
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={status.className}
                                                >
                                                    {status.label}
                                                </span>
                                            </td>
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi opname ${opname.number}`}
                                                    headerMeta={opname.number}
                                                    onOpenChange={(open) =>
                                                        setOpenRowId(
                                                            (current) => {
                                                                if (open) {
                                                                    return opname.id;
                                                                }

                                                                return current ===
                                                                    opname.id
                                                                    ? null
                                                                    : current;
                                                            },
                                                        )
                                                    }
                                                    items={[
                                                        {
                                                            key: 'detail',
                                                            label: 'Detail opname',
                                                            icon: (
                                                                <Eye className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--info-bg)] text-[var(--info)]',
                                                            onClick: () =>
                                                                setDetail(
                                                                    opname,
                                                                ),
                                                        },
                                                        ...(canApprove &&
                                                        opname.status ===
                                                            'WAITING_APPROVAL'
                                                            ? [
                                                                  {
                                                                      key: 'approve',
                                                                      label: 'Setujui opname',
                                                                      icon: (
                                                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--ok-bg)] text-[var(--ok)]',
                                                                      dividerBefore: true,
                                                                      onClick:
                                                                          () =>
                                                                              openApprove(
                                                                                  opname,
                                                                              ),
                                                                  },
                                                                  {
                                                                      key: 'reject',
                                                                      label: 'Tolak opname',
                                                                      icon: (
                                                                          <XCircle className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                      tone: 'danger' as const,
                                                                      onClick:
                                                                          () =>
                                                                              openReject(
                                                                                  opname,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                    ]}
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

            {detail && (
                <OpnameDetailDrawer
                    opname={detail}
                    onClose={() => {
                        setDetail(null);
                        setOpenRowId(null);
                    }}
                />
            )}

            {canCreate && (
                <FormDialog
                    open={opnameOpen}
                    size="xl"
                    title="Form Hitung Fisik Opname"
                    description="Hitung stok fisik per varian barang, lalu ajukan hasilnya ke Direksi untuk disetujui."
                    submitLabel="Ajukan Opname"
                    processing={submitting}
                    onClose={closeOpnameForm}
                    onSubmit={submit}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <ClipboardList
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    {filledItems.length} baris terisi
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {netDifference === null
                                        ? 'Selisih disembunyikan'
                                        : `Selisih ${netDifference > 0 ? '+' : ''}${qty(netDifference)}`}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-center gap-1.5">
                            <ShieldCheck
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            Gudang:{' '}
                            <strong className="t-strong">
                                {selectedWarehouse?.name ?? '-'}
                            </strong>
                            {' · '}
                            Status setelah diajukan: menunggu persetujuan
                            Direksi
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={submitErrors}
                            title="Opname belum dapat diajukan"
                            description="Perbaiki isian di bawah, lalu ajukan ulang."
                        />

                        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-[11px]">
                            <span className="chip chip-brand text-[10px]">
                                Alur opname
                            </span>
                            <span className="t-muted">
                                1. Pilih gudang &amp; tanggal
                            </span>
                            <span className="t-muted">→</span>
                            <span className="t-muted">2. Isi stok fisik</span>
                            <span className="t-muted">→</span>
                            <span className="t-muted">3. Alasan selisih</span>
                            <span className="t-muted">→</span>
                            <span className="t-muted">
                                4. Ajukan ke Direksi
                            </span>
                        </div>

                        <FormSection
                            step={1}
                            title="Gudang & Tanggal"
                            description="Tentukan gudang yang dihitung dan tanggal pelaksanaan hitung fisik."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-7">
                                    <Field
                                        label="Gudang"
                                        htmlFor="opname-warehouse"
                                        required
                                        hint="Daftar barang dan stok sistem mengikuti gudang ini."
                                    >
                                        <SearchableSelect
                                            id="opname-warehouse"
                                            value={warehouseId}
                                            onChange={changeWarehouse}
                                            options={warehouseOptions}
                                            placeholder="Pilih gudang"
                                            searchPlaceholder="Cari gudang…"
                                            emptyMessage="Gudang tidak ditemukan"
                                            clearable={false}
                                        />
                                    </Field>
                                </div>

                                <div className="md:col-span-5">
                                    <p className="label">
                                        <span>Tanggal Opname</span>
                                        <span
                                            className="text-[var(--brand)]"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </p>
                                    <DatePicker
                                        label="Tanggal Opname"
                                        value={date}
                                        onChange={setDate}
                                        fullWidth
                                        showLabel={false}
                                    />
                                    <p className="t-muted mt-1.5 px-1 text-[11px]">
                                        Tanggal ini dipakai pada nomor dan arsip
                                        sesi opname.
                                    </p>
                                </div>
                            </div>

                            <div className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                {showSystemStock ? (
                                    <ClipboardList
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Lock
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                        aria-hidden="true"
                                    />
                                )}
                                <span>
                                    {showSystemStock
                                        ? 'Stok sistem ditampilkan sebagai pembanding. Selisih dihitung otomatis saat Anda mengisi stok fisik.'
                                        : 'Blind count aktif: stok sistem disembunyikan. Isi angka hasil hitung apa adanya, tanpa menyesuaikan ke sistem.'}
                                </span>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Hitung Fisik"
                            description="Masukkan hasil hitung aktual per barang. Baris yang dikosongkan tidak ikut dikirim."
                        >
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="chip chip-neutral inline-flex items-center gap-1.5 text-[10px]">
                                    <ClipboardList
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                    />
                                    {warehouseItems.length} barang di gudang ini
                                </span>
                                <span className="t-muted text-[10px]">
                                    {filledItems.length} baris terisi
                                </span>
                            </div>

                            {warehouseItems.length === 0 ? (
                                <EmptyState
                                    icon={ClipboardList}
                                    title="Belum ada barang di gudang ini"
                                    description="Pilih gudang lain, atau catat penerimaan stok lebih dulu agar barang bisa dihitung."
                                />
                            ) : (
                                <>
                                    <p className="table-hint">
                                        Geser ke samping untuk kolom lain →
                                    </p>
                                    <div className="table-wrap">
                                        <table
                                            className="data table-refined"
                                            style={{ minWidth: 680 }}
                                        >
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
                                                    <th scope="col">
                                                        Stok Fisik{' '}
                                                        <span className="text-[var(--brand)]">
                                                            *
                                                        </span>
                                                    </th>
                                                    {showSystemStock && (
                                                        <th scope="col">
                                                            Selisih
                                                        </th>
                                                    )}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {warehouseItems.map((item) => {
                                                    const value =
                                                        physicalOf(item);
                                                    const difference =
                                                        differenceOf(item);
                                                    const hasDifference =
                                                        Math.abs(difference) >
                                                        0.001;
                                                    const variant = [
                                                        item.color
                                                            ? `Warna ${item.color}`
                                                            : null,
                                                        item.size
                                                            ? `Ukuran ${item.size}`
                                                            : null,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ');

                                                    return (
                                                        <tr key={item.id}>
                                                            <td className="num t-muted whitespace-nowrap">
                                                                {item.sku}
                                                            </td>
                                                            <td className="t-strong">
                                                                <p className="font-semibold">
                                                                    {item.name}
                                                                </p>
                                                                {variant && (
                                                                    <p className="t-muted text-[11px] font-normal">
                                                                        {
                                                                            variant
                                                                        }
                                                                    </p>
                                                                )}
                                                            </td>
                                                            {showSystemStock && (
                                                                <td className="num whitespace-nowrap text-right">
                                                                    {qty(
                                                                        stockFor(
                                                                            item,
                                                                        ),
                                                                    )}{' '}
                                                                    {
                                                                        item.base_unit
                                                                    }
                                                                </td>
                                                            )}
                                                            <td>
                                                                <input
                                                                    className="input num max-w-[130px]"
                                                                    type="number"
                                                                    min={0}
                                                                    step="0.01"
                                                                    inputMode="decimal"
                                                                    aria-label={`Stok fisik ${item.sku}`}
                                                                    value={
                                                                        value
                                                                    }
                                                                    onChange={(
                                                                        event,
                                                                    ) =>
                                                                        setPhysical(
                                                                            {
                                                                                ...physical,
                                                                                [item.id]:
                                                                                    event
                                                                                        .target
                                                                                        .value,
                                                                            },
                                                                        )
                                                                    }
                                                                />
                                                            </td>
                                                            {showSystemStock && (
                                                                <td>
                                                                    {value ===
                                                                    '' ? (
                                                                        <span className="t-muted text-xs">
                                                                            Belum
                                                                            diisi
                                                                        </span>
                                                                    ) : hasDifference ? (
                                                                        <span
                                                                            className={
                                                                                difference >
                                                                                0
                                                                                    ? 'chip chip-ok'
                                                                                    : 'chip chip-bad'
                                                                            }
                                                                        >
                                                                            {difference >
                                                                            0
                                                                                ? '+'
                                                                                : '−'}
                                                                            {qty(
                                                                                Math.abs(
                                                                                    difference,
                                                                                ),
                                                                            )}{' '}
                                                                            {
                                                                                item.base_unit
                                                                            }
                                                                        </span>
                                                                    ) : (
                                                                        <span className="chip chip-neutral">
                                                                            Sesuai
                                                                        </span>
                                                                    )}
                                                                </td>
                                                            )}
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}

                            <p className="t-muted mt-2 flex items-start gap-2 text-[11px]">
                                <AlertCircle
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                    aria-hidden="true"
                                />
                                Isi 0 bila barang memang habis. Baris kosong
                                dianggap belum dihitung dan tidak dikirim.
                            </p>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Alasan Selisih"
                            description="Alasan hanya relevan saat fisik berbeda dari stok sistem, dan wajib agar penyesuaian dapat diaudit."
                            accent
                        >
                            {!showSystemStock && (
                                <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                    <Lock
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                        aria-hidden="true"
                                    />
                                    <span className="t-muted">
                                        Blind count aktif: Anda tidak melihat
                                        stok sistem, jadi alasan bersifat
                                        opsional di sini. Bila server menemukan
                                        selisih tanpa alasan, pengajuan akan
                                        ditolak.
                                    </span>
                                </div>
                            )}

                            {differenceRows.length === 0 ? (
                                <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                    <Check
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ok)]"
                                        aria-hidden="true"
                                    />
                                    <span className="t-muted">
                                        {showSystemStock
                                            ? 'Belum ada baris berselisih. Alasan tidak diperlukan selama fisik sama dengan stok sistem.'
                                            : 'Belum ada baris terisi. Isi stok fisik lebih dulu bila ada selisih yang perlu dijelaskan.'}
                                    </span>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {differenceRows.map((item) => (
                                        <Field
                                            key={item.id}
                                            label={`${item.sku} — ${item.name}`}
                                            htmlFor={`opname-reason-${item.id}`}
                                            required={showSystemStock}
                                            optional={!showSystemStock}
                                            hint={
                                                showSystemStock
                                                    ? `Selisih ${differenceOf(item) > 0 ? '+' : '−'}${qty(Math.abs(differenceOf(item)))} ${item.base_unit} dari stok sistem.`
                                                    : 'Isi bila Anda mengetahui penyebab selisih baris ini.'
                                            }
                                        >
                                            <select
                                                id={`opname-reason-${item.id}`}
                                                className="select"
                                                aria-label={`Alasan penyesuaian ${item.sku}`}
                                                value={reasons[item.id] ?? ''}
                                                onChange={(event) =>
                                                    setReasons({
                                                        ...reasons,
                                                        [item.id]:
                                                            event.target.value,
                                                    })
                                                }
                                            >
                                                <option value="">
                                                    — pilih alasan —
                                                </option>
                                                {reasonOptions.map((option) => (
                                                    <option
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                    ))}
                                </div>
                            )}
                        </FormSection>

                        <div className="t-muted flex items-start gap-2 text-[11px]">
                            <ShieldCheck
                                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            Opname diajukan ke Direksi. Stok hanya disesuaikan
                            setelah disetujui, dan sesi yang ditolak
                            dikembalikan ke gudang tanpa mengubah stok.
                        </div>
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
                tone="danger"
                processing={approveProcessing}
                onConfirm={approveOpname}
                onClose={closeApprove}
            >
                <div className="space-y-2">
                    <p className="t-muted text-xs">
                        Selisih tiap baris langsung diposting ke stok gudang dan
                        ledger. Tindakan ini tercatat di audit trail dan tidak
                        dapat dibatalkan.
                    </p>
                    {approveError && (
                        <p
                            className="text-xs font-medium"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {approveError}
                        </p>
                    )}
                </div>
            </ConfirmDialog>

            <ConfirmDialog
                open={rejectTarget !== null}
                title="Tolak opname?"
                description={
                    rejectTarget
                        ? `Sesi ${rejectTarget.number} akan ditolak dan dikembalikan ke gudang. Stok tidak berubah.`
                        : undefined
                }
                confirmLabel="Tolak opname"
                tone="danger"
                processing={rejectProcessing}
                onConfirm={rejectOpname}
                onClose={cancelReject}
            >
                <Field
                    label="Alasan penolakan"
                    htmlFor="rejection-notes"
                    required
                    error={rejectError ?? undefined}
                    hint="Alasan dikirim ke Admin Gudang melalui notifikasi dan menjadi dasar hitung ulang."
                >
                    <textarea
                        id="rejection-notes"
                        className="input"
                        rows={3}
                        maxLength={500}
                        value={rejectionNotes}
                        onChange={(event) => {
                            setRejectionNotes(event.target.value);
                            setRejectError(null);
                        }}
                        placeholder="Jelaskan bagian yang perlu dihitung ulang, misalnya barang tertukar atau satuan salah…"
                    />
                </Field>
                <p className="t-muted mt-1 text-[10px]">
                    {rejectionNotes.length}/500 karakter. Sesi yang ditolak
                    harus diajukan ulang dari gudang.
                </p>
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
