import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import MonthPicker from '@/Components/ui/MonthPicker';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import PdfPreviewDialog from '@/Components/ui/PdfPreviewDialog';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { number } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Boxes,
    Eye,
    History,
    Info,
    Plus,
    Printer,
    Trash2,
    TrendingUp,
    Warehouse,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import TransferDetailDrawer from './Partials/TransferDetailDrawer';

type Warehouse = { id: number; code: string; name: string };
type Item = {
    id: number;
    sku: string;
    name: string;
    base_unit?: string;
    color?: string | null;
    size?: string | null;
};
type TransferItem = {
    id: number;
    item_id: number;
    sku?: string | null;
    name?: string | null;
    color?: string | null;
    size?: string | null;
    base_unit?: string | null;
    qty: number;
};
type Transfer = {
    id: number;
    transfer_number: string;
    from_warehouse: string;
    to_warehouse: string;
    transfer_date: string;
    status: string;
    notes?: string | null;
    items_count: number;
    total_qty: number;
    items: TransferItem[];
};
type Lot = {
    id: number;
    item_id: number;
    warehouse_id: number;
    lot_number: string | null;
    color_lot: string | null;
    remaining_qty: number;
};
type Stock = { item_id: number; warehouse_id: number; qty: number };
type TransferLine = { item_id: string; qty: string; lot_id: string };
type TransferFormData = {
    from_warehouse_id: string;
    to_warehouse_id: string;
    transfer_date: string;
    items: TransferLine[];
    notes: string;
};

const emptyLine = (): TransferLine => ({ item_id: '', qty: '', lot_id: '' });

const dateLabel = (value: string): string => {
    const [year, month, day] = value.slice(0, 10).split('-');

    return year && month && day ? `${day}/${month}/${year}` : value;
};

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

export default function InventoryTransfers({
    month,
    warehouses,
    items,
    transfers,
    lots,
    stocks,
    canManage,
}: {
    month: string;
    warehouses: Warehouse[];
    items: Item[];
    transfers: Transfer[];
    lots: Lot[];
    stocks: Stock[];
    canManage: boolean;
}) {
    const [transferOpen, setTransferOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [warehouseFilter, setWarehouseFilter] = useState('');
    const [detail, setDetail] = useState<Transfer | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [pdfPreview, setPdfPreview] = useState<{
        previewUrl: string;
        downloadUrl: string;
        title: string;
        subtitle: string;
        downloadLabel: string;
        loadingMessage: string;
        downloadingMessage: string;
    } | null>(null);
    const debouncedQuery = useDebouncedValue(query);
    const monthLabel = useMemo(() => {
        const [year, monthNumber] = month.split('-').map(Number);

        return new Intl.DateTimeFormat('id-ID', {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
        }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
    }, [month]);

    const changeMonth = (value: string) => {
        router.get(
            route('inventory.transfers'),
            { month: value },
            { preserveState: true, preserveScroll: true },
        );
    };

    const openPdfPreview = () => {
        setPdfPreview({
            previewUrl: route('inventory.transfers.pdf', {
                month,
                preview: 1,
            }),
            downloadUrl: route('inventory.transfers.pdf', { month }),
            title: 'Preview Laporan Transfer Stok',
            subtitle: `Periode ${monthLabel} · ${transfers.length} transfer`,
            downloadLabel: 'Download PDF Transfer',
            loadingMessage: 'Menyusun laporan transfer stok…',
            downloadingMessage: 'Mengunduh laporan transfer stok…',
        });
    };

    const transferForm = useForm<TransferFormData>({
        from_warehouse_id: String(warehouses[0]?.id ?? ''),
        to_warehouse_id: String(
            warehouses.find((warehouse) => warehouse.id !== warehouses[0]?.id)
                ?.id ??
                warehouses[1]?.id ??
                '',
        ),
        transfer_date: today(),
        items: [emptyLine()],
        notes: '',
    });

    const fromWarehouse = transferForm.data.from_warehouse_id;
    const toWarehouse = transferForm.data.to_warehouse_id;

    const stockIndex = useMemo(() => {
        const index = new Map<string, number>();

        stocks.forEach((stock) => {
            index.set(`${stock.warehouse_id}:${stock.item_id}`, stock.qty);
        });

        return index;
    }, [stocks]);

    const availableQty = (
        itemId: string,
        warehouseId: string,
    ): number | null => {
        if (!itemId || !warehouseId) return null;

        return stockIndex.get(`${warehouseId}:${itemId}`) ?? 0;
    };

    const itemById = (itemId: string): Item | undefined =>
        items.find((item) => String(item.id) === itemId);

    const variantLabel = (item: Item): string =>
        [
            item.color ? `Warna ${item.color}` : null,
            item.size ? `Ukuran ${item.size}` : null,
        ]
            .filter(Boolean)
            .join(' · ') || 'Tanpa varian';

    const itemUnit = (itemId: string): string =>
        itemById(itemId)?.base_unit ?? 'satuan';

    const fromWarehouseName =
        warehouses.find((warehouse) => String(warehouse.id) === fromWarehouse)
            ?.name ?? '';

    const sourceItems = useMemo(
        () =>
            items.filter((item) => {
                const available =
                    stockIndex.get(`${fromWarehouse}:${item.id}`) ?? 0;

                return fromWarehouse !== '' && available > 0;
            }),
        [items, fromWarehouse, stockIndex],
    );

    const fromWarehouseOptions = useMemo(
        () => [
            { value: '', label: 'Pilih gudang asal' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                meta: warehouse.code,
            })),
        ],
        [warehouses],
    );

    const toWarehouseOptions = useMemo(
        () => [
            { value: '', label: 'Pilih gudang tujuan' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                meta: warehouse.code,
                description:
                    String(warehouse.id) === fromWarehouse
                        ? 'Gudang asal — pilih gudang lain'
                        : undefined,
                disabled: String(warehouse.id) === fromWarehouse,
            })),
        ],
        [warehouses, fromWarehouse],
    );

    const itemOptions = useMemo(
        () => [
            {
                value: '',
                label: fromWarehouse
                    ? sourceItems.length > 0
                        ? `Pilih barang di ${fromWarehouseName}`
                        : 'Tidak ada stok di gudang asal'
                    : 'Pilih gudang asal dulu',
            },
            ...sourceItems.map((item) => {
                const available =
                    stockIndex.get(`${fromWarehouse}:${item.id}`) ?? 0;

                return {
                    value: String(item.id),
                    label: item.name,
                    group: `Tersedia di ${fromWarehouseName}`,
                    description: `${variantLabel(item)} · Stok ${number(
                        available,
                    )} ${item.base_unit ?? 'satuan'}`,
                    meta: item.sku,
                    disabled: available <= 0,
                };
            }),
        ],
        [sourceItems, fromWarehouse, fromWarehouseName, stockIndex],
    );

    const lotsForLine = (line: TransferLine): Lot[] =>
        line.item_id
            ? lots.filter(
                  (lot) =>
                      String(lot.item_id) === line.item_id &&
                      String(lot.warehouse_id) === fromWarehouse,
              )
            : [];

    const lineIssue = (line: TransferLine): string | undefined => {
        if (!line.item_id) return 'Pilih barang untuk baris ini.';

        const qty = Number(line.qty);

        if (!Number.isFinite(qty) || qty <= 0) {
            return 'Qty harus lebih dari 0.';
        }

        const available = availableQty(line.item_id, fromWarehouse);

        if (available !== null && qty > available + 0.0001) {
            return `Qty melebihi stok gudang asal (tersedia ${number(available)} ${itemUnit(line.item_id)}).`;
        }

        if (line.lot_id) {
            const lot = lots.find((row) => String(row.id) === line.lot_id);

            if (lot && qty > Number(lot.remaining_qty) + 0.0001) {
                return `Qty melebihi sisa lot (${number(Number(lot.remaining_qty))}).`;
            }
        }

        return undefined;
    };

    const fieldError = (key: string): string | undefined =>
        errorText((transferForm.errors as Record<string, unknown>)[key]);

    const errorMessages = useMemo(() => {
        const seen = new Set<string>();
        const list: string[] = [];

        Object.values(transferForm.errors as Record<string, unknown>).forEach(
            (value) => {
                const text = errorText(value);

                if (text && !seen.has(text)) {
                    seen.add(text);
                    list.push(text);
                }
            },
        );

        return list;
    }, [transferForm.errors]);

    const totalQty = transferForm.data.items.reduce((total, line) => {
        const qty = Number(line.qty);

        return Number.isFinite(qty) && qty > 0 ? total + qty : total;
    }, 0);
    const itemName = (itemId: string): string =>
        items.find((item) => String(item.id) === itemId)?.name ?? 'Barang';
    const linesWithItem = transferForm.data.items
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => Boolean(line.item_id));

    const openTransferForm = () => {
        transferForm.clearErrors();
        setTransferOpen(true);
    };

    const updateLine = (index: number, patch: Partial<TransferLine>) => {
        transferForm.setData(
            'items',
            transferForm.data.items.map((line, position) =>
                position === index ? { ...line, ...patch } : line,
            ),
        );
    };

    const addLine = () => {
        transferForm.setData('items', [
            ...transferForm.data.items,
            emptyLine(),
        ]);
    };

    const removeLine = (index: number) => {
        if (transferForm.data.items.length <= 1) return;

        transferForm.setData(
            'items',
            transferForm.data.items.filter((_, position) => position !== index),
        );
    };

    const changeFromWarehouse = (value: string) => {
        const nextToWarehouse =
            value === toWarehouse
                ? String(
                      warehouses.find(
                          (warehouse) => String(warehouse.id) !== value,
                      )?.id ?? '',
                  )
                : toWarehouse;

        transferForm.setData({
            ...transferForm.data,
            from_warehouse_id: value,
            to_warehouse_id: nextToWarehouse,
            items: transferForm.data.items.map((line) => {
                if (!line.item_id) {
                    return { ...line, lot_id: '' };
                }

                const available =
                    stockIndex.get(`${value}:${line.item_id}`) ?? 0;

                return available > 0 ? { ...line, lot_id: '' } : emptyLine();
            }),
        });
    };

    const closeTransferForm = () => {
        setTransferOpen(false);
        transferForm.reset();
        transferForm.clearErrors();
    };

    const submitTransfer = (event: FormEvent) => {
        event.preventDefault();
        transferForm.clearErrors();

        if (!transferForm.data.from_warehouse_id) {
            transferForm.setError('from_warehouse_id', 'Pilih gudang asal.');

            return;
        }

        if (!transferForm.data.to_warehouse_id) {
            transferForm.setError('to_warehouse_id', 'Pilih gudang tujuan.');

            return;
        }

        if (
            transferForm.data.from_warehouse_id ===
            transferForm.data.to_warehouse_id
        ) {
            transferForm.setError(
                'to_warehouse_id',
                'Gudang tujuan harus berbeda dari gudang asal.',
            );

            return;
        }

        if (!transferForm.data.transfer_date) {
            transferForm.setError(
                'transfer_date',
                'Tanggal transfer wajib diisi.',
            );

            return;
        }

        if (
            transferForm.data.items.some(
                (line) => lineIssue(line) !== undefined,
            )
        ) {
            transferForm.setError(
                'items',
                'Lengkapi baris barang: pilih barang dan isi qty yang valid.',
            );

            return;
        }

        transferForm.post(route('inventory.transfer'), {
            preserveScroll: true,
            onSuccess: () => {
                setTransferOpen(false);
                transferForm.setData({
                    ...transferForm.data,
                    transfer_date: today(),
                    items: [emptyLine()],
                    notes: '',
                });
            },
        });
    };

    const filteredTransfers = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return transfers.filter((transfer) => {
            if (
                needle &&
                ![
                    transfer.transfer_number,
                    transfer.from_warehouse,
                    transfer.to_warehouse,
                    transfer.notes ?? '',
                    ...transfer.items.flatMap((line) => [
                        line.name ?? '',
                        line.sku ?? '',
                    ]),
                ]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }

            if (
                warehouseFilter &&
                transfer.from_warehouse !== warehouseFilter &&
                transfer.to_warehouse !== warehouseFilter
            ) {
                return false;
            }

            return true;
        });
    }, [transfers, debouncedQuery, warehouseFilter]);
    const transferPagination = usePagination(filteredTransfers);
    const totalItems = filteredTransfers.reduce(
        (sum, transfer) => sum + transfer.items_count,
        0,
    );
    const filteredQty = filteredTransfers.reduce(
        (sum, transfer) => sum + transfer.total_qty,
        0,
    );
    const involvedWarehouses = useMemo(
        () =>
            new Set(
                filteredTransfers.flatMap((transfer) => [
                    transfer.from_warehouse,
                    transfer.to_warehouse,
                ]),
            ).size,
        [filteredTransfers],
    );
    const transferChart = useMemo(() => {
        const groups = new Map<string, number>();
        filteredTransfers.forEach((transfer) => {
            const day = transfer.transfer_date.slice(0, 10);
            groups.set(day, (groups.get(day) ?? 0) + transfer.total_qty);
        });

        return [...groups.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([day, qty]) => ({
                label: day.slice(5),
                fullLabel: dateLabel(day),
                values: [
                    {
                        value: qty,
                        kind: 'brand' as const,
                        name: 'Qty transfer',
                    },
                ],
            }));
    }, [filteredTransfers]);
    const transferChips: FilterChip[] = [];
    if (query.trim()) {
        transferChips.push({
            key: 'search',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (warehouseFilter) {
        transferChips.push({
            key: 'warehouse',
            label: `Gudang: ${warehouseFilter}`,
            tone: 'violet',
            onClear: () => setWarehouseFilter(''),
        });
    }
    const resetTransferFilters = () => {
        setQuery('');
        setWarehouseFilter('');
    };
    const openDetail = (transfer: Transfer) => {
        setDetail(transfer);
        setOpenRowId(transfer.id);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Transfer Stok" />

            <PageHeader
                title="Transfer Stok"
                subtitle="Pindahkan saldo antar gudang dan tinjau riwayat transfer per periode."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Transfer' }]}
                actions={
                    <>
                        <MonthPicker
                            label="Periode"
                            value={month}
                            onChange={changeMonth}
                        />
                        <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={openPdfPreview}
                        >
                            <Printer
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Cetak PDF
                        </button>
                        {canManage && (
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={openTransferForm}
                            >
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Transfer Stok
                            </button>
                        )}
                    </>
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan inventori"
                    tabs={[
                        {
                            label: 'Stok',
                            href: route('inventory.index'),
                            active: !!route().current('inventory.index'),
                        },
                        {
                            label: 'Mutasi',
                            href: route('inventory.movements'),
                            active: !!route().current('inventory.movements'),
                        },
                        {
                            label: 'Transfer',
                            href: route('inventory.transfers'),
                            active: !!route().current('inventory.transfers'),
                        },
                    ]}
                />
            </div>

            <div className="flex flex-col gap-5">
                <KpiGrid columns={4}>
                    <StatCard
                        label="Transfer difilter"
                        value={<CountUp value={filteredTransfers.length} />}
                        icon={ArrowLeftRight}
                        tone="brand"
                        hint={`${transfers.length} transfer · ${monthLabel}`}
                    />
                    <StatCard
                        label="Baris barang"
                        value={<CountUp value={totalItems} />}
                        icon={Boxes}
                        tone="info"
                        hint="baris dipindahkan"
                    />
                    <StatCard
                        label="Total qty"
                        value={<CountUp value={filteredQty} />}
                        icon={TrendingUp}
                        tone="ok"
                        hint="qty berpindah antar gudang"
                    />
                    <StatCard
                        label="Gudang terlibat"
                        value={<CountUp value={involvedWarehouses} />}
                        icon={Warehouse}
                        tone="violet"
                        hint="gudang asal & tujuan"
                    />
                </KpiGrid>

                {transferChart.length > 0 && (
                    <ChartCard
                        title="Qty Transfer Harian"
                        description={`Total qty yang dipindahkan pada ${monthLabel} sesuai filter aktif.`}
                    >
                        <ChartBars data={transferChart} height={180} />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Transfer"
                    description={`Saring riwayat transfer periode ${monthLabel} berdasarkan nomor, gudang, barang, atau catatan.`}
                    summary={`${filteredTransfers.length} dari ${transfers.length} transfer · ${monthLabel}`}
                    chips={transferChips}
                    emptyText={`Menampilkan semua transfer pada ${monthLabel}.`}
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari no. transfer, gudang, barang, atau catatan…"
                            label="Cari transfer stok"
                        />
                    }
                    advancedActiveCount={warehouseFilter ? 1 : 0}
                    onClearAdvanced={() => setWarehouseFilter('')}
                    onReset={resetTransferFilters}
                    advanced={
                        <FilterSelect
                            label="Gudang"
                            value={warehouseFilter}
                            onChange={setWarehouseFilter}
                            allLabel="Semua gudang"
                            icon={
                                <Warehouse className="h-3.5 w-3.5 text-[var(--violet)]" />
                            }
                            options={warehouses.map((warehouse) => ({
                                value: warehouse.name,
                                label: warehouse.name,
                            }))}
                        />
                    }
                />

                <TableCard
                    title="Transfer Stok"
                    description={`${filteredTransfers.length} dari ${transfers.length} transfer · ${monthLabel} · klik baris untuk melihat rincian barang.`}
                    hint="Riwayat ditampilkan per bulan. Pilih periode di atas untuk melihat bulan lain."
                    footer={
                        <TablePagination
                            page={transferPagination.page}
                            pageCount={transferPagination.pageCount}
                            total={transferPagination.total}
                            perPage={transferPagination.perPage}
                            start={transferPagination.start}
                            onPageChange={transferPagination.setPage}
                            onPerPageChange={transferPagination.setPerPage}
                            label="transfer"
                        />
                    }
                >
                    {filteredTransfers.length === 0 ? (
                        <EmptyState
                            icon={ArrowLeftRight}
                            title="Belum ada transfer"
                            description={
                                transfers.length === 0
                                    ? `Belum ada transfer stok pada ${monthLabel}. Pilih bulan lain melalui filter periode.`
                                    : 'Tidak ada transfer yang cocok dengan filter yang aktif.'
                            }
                        />
                    ) : (
                        <div className="table-wrap">
                            <table
                                className="data table-refined"
                                style={{ minWidth: 940 }}
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">No. Transfer</th>
                                        <th scope="col">Tanggal</th>
                                        <th scope="col">Rute</th>
                                        <th scope="col">Barang</th>
                                        <th scope="col" className="text-right">
                                            Qty
                                        </th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transferPagination.paged.map(
                                        (transfer) => (
                                            <tr
                                                key={transfer.id}
                                                onClick={() =>
                                                    openDetail(transfer)
                                                }
                                                className={`cursor-pointer ${
                                                    detail?.id ===
                                                        transfer.id ||
                                                    openRowId === transfer.id
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td className="whitespace-nowrap">
                                                    <p className="num t-strong font-mono text-[11px] font-semibold">
                                                        {
                                                            transfer.transfer_number
                                                        }
                                                    </p>
                                                    {transfer.notes && (
                                                        <p className="t-muted max-w-[220px] truncate text-[11px]">
                                                            {transfer.notes}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="num t-muted whitespace-nowrap">
                                                    {dateLabel(
                                                        transfer.transfer_date,
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="t-strong font-semibold">
                                                            {
                                                                transfer.from_warehouse
                                                            }
                                                        </span>
                                                        <ArrowLeftRight
                                                            className="h-3 w-3 shrink-0 text-[var(--text-3)]"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="t-strong font-semibold">
                                                            {
                                                                transfer.to_warehouse
                                                            }
                                                        </span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <p className="t-strong font-semibold">
                                                        {transfer.items_count}{' '}
                                                        baris
                                                    </p>
                                                    <p className="t-muted max-w-[240px] truncate text-[11px]">
                                                        {transfer.items
                                                            .slice(0, 2)
                                                            .map(
                                                                (line) =>
                                                                    line.name ??
                                                                    '',
                                                            )
                                                            .filter(Boolean)
                                                            .join(', ')}
                                                        {transfer.items_count >
                                                        2
                                                            ? ` +${
                                                                  transfer.items_count -
                                                                  2
                                                              } lainnya`
                                                            : ''}
                                                    </p>
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {number(transfer.total_qty)}
                                                </td>
                                                <td>
                                                    <span className="chip chip-ok">
                                                        {transfer.status ===
                                                        'COMPLETED'
                                                            ? 'Selesai'
                                                            : transfer.status}
                                                    </span>
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi transfer ${transfer.transfer_number}`}
                                                        headerMeta={
                                                            transfer.transfer_number
                                                        }
                                                        onOpenChange={(open) =>
                                                            setOpenRowId(
                                                                (current) => {
                                                                    if (open) {
                                                                        return transfer.id;
                                                                    }

                                                                    return current ===
                                                                        transfer.id
                                                                        ? null
                                                                        : current;
                                                                },
                                                            )
                                                        }
                                                        items={[
                                                            {
                                                                key: 'detail',
                                                                label: 'Detail transfer',
                                                                icon: (
                                                                    <Eye className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--info-bg)] text-[var(--info)]',
                                                                onClick: () =>
                                                                    openDetail(
                                                                        transfer,
                                                                    ),
                                                            },
                                                            {
                                                                key: 'movements',
                                                                label: 'Lihat mutasi',
                                                                icon: (
                                                                    <History className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                dividerBefore: true,
                                                                onClick: () =>
                                                                    router.visit(
                                                                        route(
                                                                            'inventory.movements',
                                                                            {
                                                                                month: transfer.transfer_date.slice(
                                                                                    0,
                                                                                    7,
                                                                                ),
                                                                            },
                                                                        ),
                                                                    ),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <TransferDetailDrawer
                    transfer={detail}
                    onClose={() => {
                        setDetail(null);
                        setOpenRowId(null);
                    }}
                />
            )}

            {pdfPreview && (
                <PdfPreviewDialog
                    {...pdfPreview}
                    onClose={() => setPdfPreview(null)}
                />
            )}

            {canManage && (
                <FormDialog
                    open={transferOpen}
                    size="xl"
                    title="Form Transfer Stok"
                    description="Pindahkan satu atau beberapa varian barang antar gudang dengan stok yang jelas."
                    submitLabel="Simpan Transfer"
                    processing={transferForm.processing}
                    onClose={closeTransferForm}
                    onSubmit={submitTransfer}
                    headerExtra={
                        <div className="hidden items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <ArrowLeftRight
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Baris
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {transferForm.data.items.length}
                                </span>
                            </span>
                            <span
                                className="h-6 w-px"
                                style={{ background: 'var(--border)' }}
                                aria-hidden="true"
                            />
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Total Qty
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {number(totalQty)}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-start gap-1.5">
                            <Info
                                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            Stok berpindah langsung dari gudang asal ke gudang
                            tujuan. Koreksi dilakukan lewat transfer balik atau
                            void di halaman Mutasi.
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={errorMessages}
                            title="Transfer belum dapat disimpan"
                            description="Periksa gudang, barang, dan qty pada baris yang ditandai."
                        />

                        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-[11px]">
                            <span className="chip chip-brand text-[10px]">
                                Alur transfer
                            </span>
                            <span className="t-muted">
                                1. Pilih gudang &amp; tanggal
                            </span>
                            <span className="t-muted">→</span>
                            <span className="t-muted">
                                2. Pilih varian &amp; qty
                            </span>
                            <span className="t-muted">→</span>
                            <span className="t-muted">
                                3. Lot &amp; catatan
                            </span>
                        </div>

                        <FormSection
                            step={1}
                            title="Asal & Tujuan"
                            description="Pilih gudang asal dan tujuan. Keduanya tidak boleh sama."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Dari gudang"
                                    htmlFor="transfer-from"
                                    required
                                    className="md:col-span-5"
                                    hint="Stok diambil dari gudang ini."
                                    error={fieldError('from_warehouse_id')}
                                >
                                    <SearchableSelect
                                        id="transfer-from"
                                        value={fromWarehouse}
                                        onChange={changeFromWarehouse}
                                        options={fromWarehouseOptions}
                                        placeholder="Pilih gudang asal"
                                        searchPlaceholder="Cari gudang asal…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        invalid={
                                            !!fieldError('from_warehouse_id')
                                        }
                                        describedBy={
                                            fieldError('from_warehouse_id')
                                                ? 'transfer-from-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Ke gudang"
                                    htmlFor="transfer-to"
                                    required
                                    className="md:col-span-4"
                                    hint="Gudang asal otomatis tidak bisa dipilih."
                                    error={fieldError('to_warehouse_id')}
                                >
                                    <SearchableSelect
                                        id="transfer-to"
                                        value={toWarehouse}
                                        onChange={(value) =>
                                            transferForm.setData({
                                                ...transferForm.data,
                                                to_warehouse_id: value,
                                            })
                                        }
                                        options={toWarehouseOptions}
                                        placeholder="Pilih gudang tujuan"
                                        searchPlaceholder="Cari gudang tujuan…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        invalid={
                                            !!fieldError('to_warehouse_id')
                                        }
                                        describedBy={
                                            fieldError('to_warehouse_id')
                                                ? 'transfer-to-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Tanggal transfer"
                                    required
                                    className="md:col-span-3"
                                    hint="Tanggal ini dipakai pada nomor dokumen transfer."
                                    error={fieldError('transfer_date')}
                                >
                                    <DatePicker
                                        label="Tanggal transfer"
                                        value={transferForm.data.transfer_date}
                                        onChange={(value) =>
                                            transferForm.setData(
                                                'transfer_date',
                                                value,
                                            )
                                        }
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>
                            </div>

                            <p className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                                <Info
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
                                    aria-hidden="true"
                                />
                                <span>
                                    Arah perpindahan:{' '}
                                    <strong className="t-strong">
                                        {warehouses.find(
                                            (warehouse) =>
                                                String(warehouse.id) ===
                                                fromWarehouse,
                                        )?.name ?? 'gudang asal belum dipilih'}
                                    </strong>{' '}
                                    →{' '}
                                    <strong className="t-strong">
                                        {warehouses.find(
                                            (warehouse) =>
                                                String(warehouse.id) ===
                                                toWarehouse,
                                        )?.name ??
                                            'gudang tujuan belum dipilih'}
                                    </strong>
                                    . Kedua gudang harus berbeda.
                                </span>
                            </p>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Barang & Qty"
                            description={`Pilih varian yang tersedia di ${
                                fromWarehouseName || 'gudang asal'
                            } lalu isi qty yang dipindahkan.`}
                        >
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                    <span className="chip chip-brand text-[10px]">
                                        {transferForm.data.items.length} baris
                                    </span>
                                    <span className="t-muted">
                                        Total {number(totalQty)} qty
                                    </span>
                                </div>
                                {fromWarehouseName && (
                                    <span className="t-muted text-[11px]">
                                        Sumber:{' '}
                                        <strong className="t-strong font-semibold">
                                            {fromWarehouseName}
                                        </strong>
                                    </span>
                                )}
                            </div>

                            {fromWarehouse && sourceItems.length === 0 && (
                                <p className="t-muted mb-3 flex items-start gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] p-3 text-[11px]">
                                    <Info
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                                        aria-hidden="true"
                                    />
                                    Tidak ada varian dengan stok di{' '}
                                    {fromWarehouseName}. Pilih gudang asal lain.
                                </p>
                            )}

                            <div className="flex flex-col gap-3">
                                {transferForm.data.items.map((line, index) => {
                                    const selectedItem = itemById(line.item_id);
                                    const available = selectedItem
                                        ? availableQty(
                                              line.item_id,
                                              fromWarehouse,
                                          )
                                        : null;
                                    const issue =
                                        selectedItem && line.qty.trim() !== ''
                                            ? lineIssue(line)
                                            : undefined;
                                    const itemDisabled =
                                        !fromWarehouse ||
                                        sourceItems.length === 0;

                                    return (
                                        <div
                                            key={`transfer-line-${index}`}
                                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:p-4"
                                        >
                                            <div className="mb-3 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[10px] font-bold text-[var(--ink-text)]">
                                                        {index + 1}
                                                    </span>
                                                    <p className="t-strong text-xs font-semibold">
                                                        Baris {index + 1}
                                                    </p>
                                                    {selectedItem && (
                                                        <span className="chip chip-ok text-[10px]">
                                                            Terisi
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        removeLine(index)
                                                    }
                                                    disabled={
                                                        transferForm.data.items
                                                            .length <= 1
                                                    }
                                                    aria-label={`Hapus baris ${index + 1}`}
                                                >
                                                    <Trash2
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    Hapus
                                                </button>
                                            </div>

                                            <div className="grid gap-3 sm:grid-cols-12">
                                                <Field
                                                    label="Barang"
                                                    htmlFor={`transfer-item-${index}`}
                                                    required
                                                    className="sm:col-span-8"
                                                    hint={
                                                        fromWarehouse
                                                            ? `Hanya menampilkan varian yang berstok di ${fromWarehouseName}.`
                                                            : 'Pilih gudang asal terlebih dahulu.'
                                                    }
                                                    error={fieldError(
                                                        `items.${index}.item_id`,
                                                    )}
                                                >
                                                    <SearchableSelect
                                                        id={`transfer-item-${index}`}
                                                        value={line.item_id}
                                                        onChange={(value) =>
                                                            updateLine(index, {
                                                                item_id: value,
                                                                lot_id: '',
                                                            })
                                                        }
                                                        options={itemOptions}
                                                        disabled={itemDisabled}
                                                        placeholder={
                                                            itemDisabled
                                                                ? fromWarehouse
                                                                    ? 'Tidak ada stok di gudang asal'
                                                                    : 'Pilih gudang asal dulu'
                                                                : `Pilih barang di ${fromWarehouseName}`
                                                        }
                                                        searchPlaceholder={
                                                            fromWarehouse
                                                                ? `Cari barang di ${fromWarehouseName}…`
                                                                : 'Pilih gudang asal dulu'
                                                        }
                                                        emptyMessage={
                                                            fromWarehouse
                                                                ? 'Barang tidak ditemukan'
                                                                : 'Pilih gudang asal terlebih dahulu'
                                                        }
                                                        invalid={
                                                            !!fieldError(
                                                                `items.${index}.item_id`,
                                                            )
                                                        }
                                                        describedBy={
                                                            fieldError(
                                                                `items.${index}.item_id`,
                                                            )
                                                                ? `transfer-item-${index}-error`
                                                                : undefined
                                                        }
                                                    />
                                                </Field>
                                                <Field
                                                    label="Qty"
                                                    htmlFor={`transfer-qty-${index}`}
                                                    required
                                                    className="sm:col-span-4"
                                                    hint={
                                                        selectedItem &&
                                                        available !== null
                                                            ? `Tersedia ${number(
                                                                  available,
                                                              )} ${
                                                                  selectedItem.base_unit ??
                                                                  'satuan'
                                                              }`
                                                            : 'Pilih barang terlebih dahulu.'
                                                    }
                                                    error={fieldError(
                                                        `items.${index}.qty`,
                                                    )}
                                                >
                                                    <input
                                                        id={`transfer-qty-${index}`}
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        className="input num disabled:cursor-not-allowed disabled:opacity-60"
                                                        value={line.qty}
                                                        disabled={!selectedItem}
                                                        onChange={(e) =>
                                                            updateLine(index, {
                                                                qty: e.target
                                                                    .value,
                                                            })
                                                        }
                                                        placeholder="0"
                                                    />
                                                </Field>
                                            </div>

                                            {selectedItem && (
                                                <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
                                                        <span className="t-strong flex items-center gap-1.5 text-[11px] font-semibold">
                                                            <Boxes
                                                                className="h-3.5 w-3.5 text-[var(--brand)]"
                                                                aria-hidden="true"
                                                            />
                                                            Info barang terpilih
                                                        </span>
                                                        <span className="num t-muted font-mono text-[10px]">
                                                            {selectedItem.sku}
                                                        </span>
                                                    </div>
                                                    <dl className="grid gap-3 px-3 py-2.5 sm:grid-cols-3">
                                                        <div className="min-w-0">
                                                            <dt className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                                                Barang
                                                            </dt>
                                                            <dd className="t-strong mt-0.5 text-xs font-semibold">
                                                                {
                                                                    selectedItem.name
                                                                }
                                                            </dd>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <dt className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                                                Varian
                                                            </dt>
                                                            <dd className="t-strong mt-0.5 text-xs font-semibold">
                                                                {variantLabel(
                                                                    selectedItem,
                                                                )}
                                                            </dd>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <dt className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                                                Stok gudang asal
                                                            </dt>
                                                            <dd className="num mt-0.5 text-xs font-bold text-[var(--ok)]">
                                                                {number(
                                                                    available ??
                                                                        0,
                                                                )}{' '}
                                                                {selectedItem.base_unit ??
                                                                    'satuan'}
                                                            </dd>
                                                        </div>
                                                    </dl>
                                                </div>
                                            )}

                                            {issue && (
                                                <p
                                                    className="mt-2 text-[11px] font-medium"
                                                    style={{
                                                        color: 'var(--bad)',
                                                    }}
                                                    role="alert"
                                                >
                                                    {issue}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                className="btn btn-soft btn-sm mt-3 w-full"
                                onClick={addLine}
                            >
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Tambah Baris
                            </button>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Lot & Catatan"
                            description="Opsional — pilih lot bila barang dilacak per roll, lalu tambahkan catatan."
                        >
                            {linesWithItem.length === 0 ? (
                                <p className="t-muted rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] p-3 text-[11px]">
                                    Pilih barang pada langkah 2 untuk melihat
                                    lot yang tersedia di gudang asal.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {linesWithItem.map(({ line, index }) => {
                                        const availableLots = lotsForLine(line);
                                        const noLotLabel =
                                            availableLots.length === 0
                                                ? 'Tidak ada lot'
                                                : 'Tanpa lot';
                                        const lotChoices = availableLots.map(
                                            (lot) => ({
                                                value: String(lot.id),
                                                label:
                                                    lot.lot_number ??
                                                    `Lot ${lot.id}`,
                                                description: lot.color_lot
                                                    ? `Warna ${lot.color_lot}`
                                                    : 'Tanpa warna lot',
                                                meta: `Sisa ${number(lot.remaining_qty)}`,
                                            }),
                                        );

                                        return (
                                            <Field
                                                key={`transfer-lot-${index}`}
                                                label={`Lot baris ${index + 1} · ${itemName(line.item_id)}`}
                                                htmlFor={`transfer-lot-${index}`}
                                                optional
                                                hint={
                                                    availableLots.length === 0
                                                        ? 'Barang ini tidak memiliki lot di gudang asal, jadi transfer memakai stok tanpa lot.'
                                                        : 'Pilih lot bila qty diambil dari roll tertentu. Sisa lot tampil di pilihan.'
                                                }
                                                error={fieldError(
                                                    `items.${index}.lot_id`,
                                                )}
                                            >
                                                <SearchableSelect
                                                    id={`transfer-lot-${index}`}
                                                    value={line.lot_id}
                                                    onChange={(value) =>
                                                        updateLine(index, {
                                                            lot_id: value,
                                                        })
                                                    }
                                                    options={[
                                                        {
                                                            value: '',
                                                            label: noLotLabel,
                                                        },
                                                        ...lotChoices,
                                                    ]}
                                                    placeholder={noLotLabel}
                                                    searchPlaceholder="Cari nomor lot…"
                                                    emptyMessage="Lot tidak ditemukan"
                                                    disabled={
                                                        availableLots.length ===
                                                        0
                                                    }
                                                    invalid={
                                                        !!fieldError(
                                                            `items.${index}.lot_id`,
                                                        )
                                                    }
                                                    describedBy={
                                                        fieldError(
                                                            `items.${index}.lot_id`,
                                                        )
                                                            ? `transfer-lot-${index}-error`
                                                            : undefined
                                                    }
                                                />
                                            </Field>
                                        );
                                    })}
                                </div>
                            )}

                            <Field
                                label="Catatan"
                                htmlFor="transfer-notes"
                                optional
                                className="mt-4"
                                hint="Contoh: kirim untuk SPK #123 atau permintaan gudang jahit."
                                error={fieldError('notes')}
                            >
                                <textarea
                                    id="transfer-notes"
                                    rows={2}
                                    className="input"
                                    value={transferForm.data.notes}
                                    onChange={(e) =>
                                        transferForm.setData(
                                            'notes',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="cth. Kirim untuk SPK #123"
                                />
                            </Field>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
