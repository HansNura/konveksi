import ChartBars from '@/Components/ui/ChartBars';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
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
import {
    ArrowLeftRight,
    BookOpen,
    Boxes,
    Download,
    PackageSearch,
    Plus,
    TriangleAlert,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Warehouse = {
    id: number;
    code: string;
    name: string;
    warehouse_type: string;
};
type Category = { id: number; code: string; name: string };
type Stock = { warehouse_id: number; warehouse: string; qty: number };
type Item = {
    id: number;
    sku: string;
    name: string;
    category: string;
    base_unit: string;
    reorder_point: number;
    stocks: Stock[];
};
type Transfer = {
    id: number;
    transfer_number: string;
    from_warehouse: string;
    to_warehouse: string;
    transfer_date: string;
};
type LedgerRow = {
    id: number;
    item: string;
    category?: string;
    warehouse: string;
    type: string;
    reference: string;
    qty_in: number;
    qty_out: number;
    created_at: string;
};

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function InventoryIndex({
    warehouses,
    categories,
    items,
    transfers,
    lots,
    canManage,
    canVoid,
    ledger,
}: {
    warehouses: Warehouse[];
    categories: Category[];
    items: Item[];
    transfers: Transfer[];
    lots: {
        id: number;
        item_id: number;
        warehouse_id: number;
        lot_number: string | null;
        color_lot: string | null;
        remaining_qty: number;
    }[];
    canManage: boolean;
    canVoid: boolean;
    ledger: LedgerRow[];
}) {
    const [voidRow, setVoidRow] = useState<LedgerRow | null>(null);
    const [voidReason, setVoidReason] = useState('');
    const [voiding, setVoiding] = useState(false);
    const [ledgerCategory, setLedgerCategory] = useState('');
    const [ledgerType, setLedgerType] = useState('');
    const [ledgerFrom, setLedgerFrom] = useState('');
    const [ledgerTo, setLedgerTo] = useState('');
    const [stockQuery, setStockQuery] = useState('');
    const [stockCategory, setStockCategory] = useState('');
    const [lowOnly, setLowOnly] = useState(false);

    const debouncedStockQuery = useDebouncedValue(stockQuery);
    const filteredItems = useMemo(() => {
        const needle = debouncedStockQuery.trim().toLowerCase();

        return items.filter((item) => {
            if (
                needle &&
                ![item.sku, item.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (stockCategory && item.category !== stockCategory) return false;
            if (
                lowOnly &&
                !item.stocks.some((stock) => stock.qty <= item.reorder_point)
            ) {
                return false;
            }

            return true;
        });
    }, [items, debouncedStockQuery, stockCategory, lowOnly]);
    const stockPagination = usePagination(filteredItems);
    const lowStockCount = items.filter((item) =>
        item.stocks.some((stock) => stock.qty <= item.reorder_point),
    ).length;
    const zeroStockCount = items.filter((item) =>
        item.stocks.every((stock) => stock.qty <= 0),
    ).length;
    const activeStockFilters = [
        stockQuery.trim(),
        stockCategory,
        lowOnly ? 'low' : '',
    ].filter(Boolean).length;

    const resetStockFilters = () => {
        setStockQuery('');
        setStockCategory('');
        setLowOnly(false);
    };

    const filteredLedger = useMemo(
        () =>
            ledger.filter((row) => {
                if (ledgerCategory && row.category !== ledgerCategory) {
                    return false;
                }
                if (ledgerType && row.type !== ledgerType) return false;
                if (ledgerFrom && row.created_at.slice(0, 10) < ledgerFrom) {
                    return false;
                }
                if (ledgerTo && row.created_at.slice(0, 10) > ledgerTo) {
                    return false;
                }

                return true;
            }),
        [ledger, ledgerCategory, ledgerType, ledgerFrom, ledgerTo],
    );
    const ledgerPagination = usePagination(filteredLedger);
    const ledgerIn = filteredLedger.reduce(
        (total, row) => total + row.qty_in,
        0,
    );
    const ledgerOut = filteredLedger.reduce(
        (total, row) => total + row.qty_out,
        0,
    );
    const ledgerChart = Object.entries(
        filteredLedger.reduce<Record<string, { in: number; out: number }>>(
            (groups, row) => {
                const day = row.created_at.slice(0, 10);
                groups[day] ??= { in: 0, out: 0 };
                groups[day].in += row.qty_in;
                groups[day].out += row.qty_out;
                return groups;
            },
            {},
        ),
    )
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-7)
        .map(([day, value]) => ({
            label: day.slice(5),
            values: [
                { value: value.in, kind: 'brand' as const, name: 'Masuk' },
                { value: value.out, kind: 'ink' as const, name: 'Keluar' },
            ],
        }));
    const [itemOpen, setItemOpen] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);

    const itemForm = useForm({
        sku: '',
        name: '',
        category_id: String(categories[0]?.id ?? ''),
        base_unit: 'METER',
        purchase_unit: 'ROLL',
        conversion_ratio: '100',
        last_purchase_price: '',
        sale_price: '',
        reorder_point: '50',
        initial_qty: '0',
        warehouse_id: String(warehouses[0]?.id ?? ''),
        parent_item_id: '',
        color: '',
        size: '',
        valuation_method: 'MOVING_AVERAGE',
    });

    const transferForm = useForm({
        from_warehouse_id: String(warehouses[0]?.id ?? ''),
        to_warehouse_id: String(warehouses[1]?.id ?? ''),
        transfer_date: today(),
        items: [{ item_id: '', qty: '', lot_id: '' }],
        notes: '',
    });

    const closeItemForm = () => {
        setItemOpen(false);
        itemForm.reset();
    };

    const closeTransferForm = () => {
        setTransferOpen(false);
        transferForm.reset();
    };

    const submitItem = (event: FormEvent) => {
        event.preventDefault();
        itemForm.post(route('inventory.items.store'), {
            onSuccess: () => {
                setItemOpen(false);
                itemForm.reset('sku', 'name', 'last_purchase_price');
            },
        });
    };

    const submitTransfer = (event: FormEvent) => {
        event.preventDefault();
        transferForm.post(route('inventory.transfer'), {
            preserveScroll: true,
            onSuccess: () => {
                setTransferOpen(false);
                transferForm.setData('items', [
                    { item_id: '', qty: '', lot_id: '' },
                ]);
            },
        });
    };

    const closeVoid = () => {
        setVoidRow(null);
        setVoidReason('');
    };

    const submitVoid = () => {
        if (!voidRow || voidReason.trim() === '') return;

        setVoiding(true);
        router.post(
            route('inventory.void', voidRow.id),
            { reason: voidReason },
            {
                preserveScroll: true,
                onSuccess: () => closeVoid(),
                onFinish: () => setVoiding(false),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Inventori" />

            <PageHeader
                title="Inventori"
                subtitle="Saldo stok tiap gudang, transfer antar gudang, dan ledger mutasi terakhir."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Stok' }]}
                actions={
                    <>
                        {canManage && (
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={() => setItemOpen(true)}
                            >
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Tambah Barang
                            </button>
                        )}
                        {canManage && (
                            <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() => setTransferOpen(true)}
                            >
                                <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Transfer Stok
                            </button>
                        )}
                        <a
                            href={route('inventory.export')}
                            className="btn btn-soft btn-sm"
                        >
                            <Download
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Ekspor Ledger
                        </a>
                    </>
                }
            />

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total SKU"
                        value={<CountUp value={items.length} />}
                        icon={Boxes}
                        tone="brand"
                        hint={`${warehouses.length} gudang`}
                    />
                    <StatCard
                        label="Di bawah reorder"
                        value={<CountUp value={lowStockCount} />}
                        icon={TriangleAlert}
                        tone="warn"
                    />
                    <StatCard
                        label="Stok nol"
                        value={<CountUp value={zeroStockCount} />}
                        icon={PackageSearch}
                        tone="bad"
                    />
                    <StatCard
                        label="Mutasi difilter"
                        value={<CountUp value={filteredLedger.length} />}
                        icon={ArrowLeftRight}
                        tone="info"
                        hint={`Masuk ${number(ledgerIn)} · Keluar ${number(ledgerOut)}`}
                    />
                </KpiGrid>

                {ledgerChart.length > 0 && (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader
                            title="Mutasi 7 Hari"
                            description="Qty masuk dan keluar pada filter ledger aktif."
                        />
                        <ChartBars data={ledgerChart} height={170} />
                    </section>
                )}

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Stok per Gudang"
                        description={`${filteredItems.length} dari ${items.length} barang pada ${warehouses.length} gudang · penanda kuning berarti di bawah reorder point.`}
                    />

                    <FilterBar
                        columns={4}
                        action={
                            <FilterReset
                                onClick={resetStockFilters}
                                activeCount={activeStockFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={stockQuery}
                            onChange={setStockQuery}
                            placeholder="Cari SKU atau nama barang…"
                        />
                        <FilterSelect
                            label="Filter kategori barang"
                            value={stockCategory}
                            onChange={setStockCategory}
                            allLabel="Semua kategori"
                            options={categories.map((category) => ({
                                value: category.name,
                                label: category.name,
                            }))}
                        />
                        <label className="flex items-center gap-2 px-2 text-xs">
                            <input
                                type="checkbox"
                                checked={lowOnly}
                                onChange={(event) =>
                                    setLowOnly(event.target.checked)
                                }
                            />
                            Hanya di bawah reorder
                        </label>
                    </FilterBar>

                    <p className="table-hint">
                        Geser ke samping untuk kolom gudang lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data" style={{ minWidth: 720 }}>
                            <thead>
                                <tr>
                                    <th scope="col">SKU / Barang</th>
                                    <th scope="col">Kategori</th>
                                    {warehouses.map((warehouse) => (
                                        <th
                                            scope="col"
                                            key={warehouse.id}
                                            className="text-right"
                                        >
                                            {warehouse.name}
                                        </th>
                                    ))}
                                    <th scope="col" className="text-right">
                                        Reorder
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {stockPagination.paged.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {item.name}
                                            </p>
                                            <p className="t-muted num font-mono text-[11px]">
                                                {item.sku}
                                            </p>
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {item.category ?? '—'}
                                        </td>
                                        {warehouses.map((warehouse) => {
                                            const stock = item.stocks.find(
                                                (row) =>
                                                    row.warehouse_id ===
                                                    warehouse.id,
                                            );
                                            const qty = stock?.qty ?? 0;
                                            const low =
                                                !!stock &&
                                                qty <= item.reorder_point;

                                            return (
                                                <td
                                                    key={warehouse.id}
                                                    className="num whitespace-nowrap text-right"
                                                >
                                                    {low ? (
                                                        <span className="chip chip-warn">
                                                            {number(qty)}{' '}
                                                            {item.base_unit}
                                                        </span>
                                                    ) : (
                                                        <>
                                                            {number(qty)}{' '}
                                                            {item.base_unit}
                                                        </>
                                                    )}
                                                </td>
                                            );
                                        })}
                                        <td className="num t-body whitespace-nowrap text-right">
                                            {number(item.reorder_point)}
                                        </td>
                                    </tr>
                                ))}
                                {filteredItems.length === 0 && (
                                    <tr>
                                        <td colSpan={3 + warehouses.length}>
                                            <EmptyState
                                                icon={PackageSearch}
                                                title="Belum ada barang"
                                                description={
                                                    canManage
                                                        ? 'Tambahkan barang lewat tombol Tambah Barang di kanan atas.'
                                                        : 'Belum ada barang yang terdaftar di gudang.'
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={stockPagination.page}
                        pageCount={stockPagination.pageCount}
                        total={stockPagination.total}
                        perPage={stockPagination.perPage}
                        start={stockPagination.start}
                        onPageChange={stockPagination.setPage}
                        onPerPageChange={stockPagination.setPerPage}
                        label="barang"
                    />
                </section>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Mutasi Stok"
                        description={`${filteredLedger.length} mutasi · void membuat jurnal koreksi.`}
                    />

                    <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        <select
                            className="select"
                            aria-label="Filter kategori barang"
                            value={ledgerCategory}
                            onChange={(event) =>
                                setLedgerCategory(event.target.value)
                            }
                        >
                            <option value="">Semua kategori</option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.name}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                        <select
                            className="select"
                            aria-label="Filter jenis mutasi"
                            value={ledgerType}
                            onChange={(event) =>
                                setLedgerType(event.target.value)
                            }
                        >
                            <option value="">Semua jenis</option>
                            <option value="IN">Masuk (IN)</option>
                            <option value="OUT">Keluar (OUT)</option>
                            <option value="VOID">Void</option>
                            <option value="GOODS_RECEIPT">Penerimaan</option>
                            <option value="TRANSFER_IN">Transfer masuk</option>
                            <option value="TRANSFER_OUT">
                                Transfer keluar
                            </option>
                            <option value="PRODUCTION_IN">
                                Produksi masuk
                            </option>
                            <option value="PRODUCTION_OUT">
                                Produksi keluar
                            </option>
                            <option value="OPNAME_ADJUSTMENT">Opname</option>
                        </select>
                        <input
                            className="input"
                            type="date"
                            aria-label="Mutasi dari tanggal"
                            value={ledgerFrom}
                            onChange={(event) =>
                                setLedgerFrom(event.target.value)
                            }
                        />
                        <input
                            className="input"
                            type="date"
                            aria-label="Mutasi sampai tanggal"
                            value={ledgerTo}
                            onChange={(event) =>
                                setLedgerTo(event.target.value)
                            }
                        />
                    </div>

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data" style={{ minWidth: 860 }}>
                            <thead>
                                <tr>
                                    <th scope="col">Waktu</th>
                                    <th scope="col">Item</th>
                                    <th scope="col">Gudang</th>
                                    <th scope="col">Tipe</th>
                                    <th scope="col">Ref</th>
                                    <th scope="col" className="text-right">
                                        Masuk
                                    </th>
                                    <th scope="col" className="text-right">
                                        Keluar
                                    </th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {ledgerPagination.paged.map((row) => (
                                    <tr key={row.id}>
                                        <td className="num t-muted whitespace-nowrap text-[11px]">
                                            {row.created_at}
                                        </td>
                                        <td className="t-strong whitespace-nowrap font-semibold">
                                            {row.item}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {row.warehouse}
                                        </td>
                                        <td>
                                            <span className="chip chip-neutral">
                                                {row.type}
                                            </span>
                                        </td>
                                        <td className="num t-muted whitespace-nowrap font-mono text-[11px]">
                                            {row.reference}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--ok)' }}
                                        >
                                            {row.qty_in > 0
                                                ? number(row.qty_in)
                                                : '—'}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            {row.qty_out > 0
                                                ? number(row.qty_out)
                                                : '—'}
                                        </td>
                                        <td className="whitespace-nowrap text-right">
                                            {canVoid &&
                                                row.type !==
                                                    'VOID_REVERSAL' && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-xs"
                                                        aria-label={`Void transaksi ${row.reference}`}
                                                        onClick={() =>
                                                            setVoidRow(row)
                                                        }
                                                    >
                                                        Void
                                                    </button>
                                                )}
                                        </td>
                                    </tr>
                                ))}
                                {filteredLedger.length === 0 && (
                                    <tr>
                                        <td colSpan={8}>
                                            <EmptyState
                                                icon={BookOpen}
                                                title="Ledger masih kosong"
                                                description="Mutasi stok dari penerimaan, transfer, dan produksi akan muncul di sini."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={ledgerPagination.page}
                        pageCount={ledgerPagination.pageCount}
                        total={ledgerPagination.total}
                        perPage={ledgerPagination.perPage}
                        start={ledgerPagination.start}
                        onPageChange={ledgerPagination.setPage}
                        onPerPageChange={ledgerPagination.setPerPage}
                        label="mutasi"
                    />
                </section>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Transfer Terakhir"
                        description={`${transfers.length} transfer terbaru.`}
                    />

                    {transfers.length === 0 ? (
                        <EmptyState
                            icon={ArrowLeftRight}
                            title="Belum ada transfer"
                            description="Transfer stok antar gudang akan tercatat di sini."
                        />
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {transfers.map((transfer) => (
                                <li key={transfer.id} className="subcard p-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="num t-strong font-mono text-[11px] font-semibold">
                                            {transfer.transfer_number}
                                        </span>
                                        <span className="num t-muted text-[11px]">
                                            {transfer.transfer_date}
                                        </span>
                                    </div>
                                    <p className="t-body mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                                        <span>{transfer.from_warehouse}</span>
                                        <ArrowLeftRight
                                            className="h-3 w-3 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span>{transfer.to_warehouse}</span>
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            {canManage && (
                <FormDialog
                    open={itemOpen}
                    title="Tambah Barang"
                    description="Barang baru langsung memperoleh saldo awal di gudang terpilih."
                    submitLabel="Simpan Barang"
                    processing={itemForm.processing}
                    onClose={closeItemForm}
                    onSubmit={submitItem}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="SKU"
                            htmlFor="item-sku"
                            error={itemForm.errors.sku}
                        >
                            <input
                                id="item-sku"
                                className="input"
                                value={itemForm.data.sku}
                                onChange={(e) =>
                                    itemForm.setData('sku', e.target.value)
                                }
                                placeholder="cth. KTN-001"
                            />
                        </Field>
                        <Field
                            label="Nama barang"
                            htmlFor="item-name"
                            error={itemForm.errors.name}
                        >
                            <input
                                id="item-name"
                                className="input"
                                value={itemForm.data.name}
                                onChange={(e) =>
                                    itemForm.setData('name', e.target.value)
                                }
                                placeholder="cth. Kain Cotton Combed"
                            />
                        </Field>
                        <Field
                            label="Kategori"
                            htmlFor="item-category"
                            error={itemForm.errors.category_id}
                        >
                            <select
                                id="item-category"
                                className="select"
                                value={itemForm.data.category_id}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'category_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Satuan dasar"
                            htmlFor="item-base-unit"
                            error={itemForm.errors.base_unit}
                        >
                            <select
                                id="item-base-unit"
                                className="select"
                                value={itemForm.data.base_unit}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'base_unit',
                                        e.target.value,
                                    )
                                }
                            >
                                {['METER', 'PCS', 'BUAH', 'KG', 'PACK'].map(
                                    (unit) => (
                                        <option key={unit} value={unit}>
                                            {unit}
                                        </option>
                                    ),
                                )}
                            </select>
                        </Field>
                        <Field
                            label="Satuan beli"
                            htmlFor="item-purchase-unit"
                            error={itemForm.errors.purchase_unit}
                        >
                            <input
                                id="item-purchase-unit"
                                className="input"
                                value={itemForm.data.purchase_unit}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'purchase_unit',
                                        e.target.value,
                                    )
                                }
                                placeholder="cth. ROLL"
                            />
                        </Field>
                        <Field
                            label="Rasio konversi"
                            htmlFor="item-conversion-ratio"
                            hint="Jumlah satuan dasar per satuan beli."
                            error={itemForm.errors.conversion_ratio}
                        >
                            <input
                                id="item-conversion-ratio"
                                type="number"
                                className="input"
                                value={itemForm.data.conversion_ratio}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'conversion_ratio',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Harga beli terakhir"
                            htmlFor="item-last-price"
                            error={itemForm.errors.last_purchase_price}
                        >
                            <input
                                id="item-last-price"
                                type="number"
                                className="input"
                                value={itemForm.data.last_purchase_price}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'last_purchase_price',
                                        e.target.value,
                                    )
                                }
                                placeholder="0"
                            />
                        </Field>
                        <Field
                            label="Reorder point"
                            htmlFor="item-reorder-point"
                            error={itemForm.errors.reorder_point}
                        >
                            <input
                                id="item-reorder-point"
                                type="number"
                                className="input"
                                value={itemForm.data.reorder_point}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'reorder_point',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Harga jual"
                            htmlFor="item-sale-price"
                            error={itemForm.errors.sale_price}
                        >
                            <input
                                id="item-sale-price"
                                type="number"
                                min="0"
                                step="0.01"
                                className="input"
                                placeholder="Opsional"
                                value={itemForm.data.sale_price}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'sale_price',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Warna"
                            htmlFor="item-color"
                            error={itemForm.errors.color}
                        >
                            <input
                                id="item-color"
                                className="input"
                                placeholder="cth. Putih"
                                value={itemForm.data.color}
                                onChange={(e) =>
                                    itemForm.setData('color', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Ukuran"
                            htmlFor="item-size"
                            error={itemForm.errors.size}
                        >
                            <input
                                id="item-size"
                                className="input"
                                placeholder="cth. M / 2m"
                                value={itemForm.data.size}
                                onChange={(e) =>
                                    itemForm.setData('size', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Varian induk"
                            htmlFor="item-parent"
                            error={itemForm.errors.parent_item_id}
                        >
                            <select
                                id="item-parent"
                                className="select"
                                value={itemForm.data.parent_item_id}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'parent_item_id',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="">— bukan varian —</option>
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.sku} · {item.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Metode valuasi"
                            htmlFor="item-valuation"
                            error={itemForm.errors.valuation_method}
                        >
                            <select
                                id="item-valuation"
                                className="select"
                                value={itemForm.data.valuation_method}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'valuation_method',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="MOVING_AVERAGE">
                                    Rata-rata bergerak
                                </option>
                            </select>
                        </Field>
                        <Field
                            label="Gudang awal"
                            htmlFor="item-warehouse"
                            error={itemForm.errors.warehouse_id}
                        >
                            <select
                                id="item-warehouse"
                                className="select"
                                value={itemForm.data.warehouse_id}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'warehouse_id',
                                        e.target.value,
                                    )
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
                            label="Qty awal"
                            htmlFor="item-initial-qty"
                            error={itemForm.errors.initial_qty}
                        >
                            <input
                                id="item-initial-qty"
                                type="number"
                                className="input"
                                value={itemForm.data.initial_qty}
                                onChange={(e) =>
                                    itemForm.setData(
                                        'initial_qty',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>

                    {Object.entries(itemForm.errors).length > 0 && (
                        <div className="mt-3 flex flex-col gap-1" role="alert">
                            {Object.entries(itemForm.errors).map(
                                ([key, error]) => (
                                    <p
                                        key={key}
                                        className="text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                    >
                                        {error}
                                    </p>
                                ),
                            )}
                        </div>
                    )}
                </FormDialog>
            )}

            {canManage && (
                <FormDialog
                    open={transferOpen}
                    title="Transfer Stok"
                    description="Pindahkan saldo antar gudang."
                    submitLabel="Simpan Transfer"
                    processing={transferForm.processing}
                    onClose={closeTransferForm}
                    onSubmit={submitTransfer}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Dari gudang"
                            htmlFor="transfer-from"
                            error={transferForm.errors.from_warehouse_id}
                        >
                            <select
                                id="transfer-from"
                                className="select"
                                value={transferForm.data.from_warehouse_id}
                                onChange={(e) =>
                                    transferForm.setData(
                                        'from_warehouse_id',
                                        e.target.value,
                                    )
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
                            label="Ke gudang"
                            htmlFor="transfer-to"
                            error={transferForm.errors.to_warehouse_id}
                        >
                            <select
                                id="transfer-to"
                                className="select"
                                value={transferForm.data.to_warehouse_id}
                                onChange={(e) =>
                                    transferForm.setData(
                                        'to_warehouse_id',
                                        e.target.value,
                                    )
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
                            label="Tanggal transfer"
                            htmlFor="transfer-date"
                            className="sm:col-span-2"
                            error={transferForm.errors.transfer_date}
                        >
                            <input
                                id="transfer-date"
                                type="date"
                                className="input"
                                value={transferForm.data.transfer_date}
                                onChange={(e) =>
                                    transferForm.setData(
                                        'transfer_date',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Barang"
                            htmlFor="transfer-item"
                            className="sm:col-span-2"
                            error={transferForm.errors.items}
                        >
                            <select
                                id="transfer-item"
                                className="select"
                                value={transferForm.data.items[0].item_id}
                                onChange={(e) =>
                                    transferForm.setData('items', [
                                        {
                                            item_id: e.target.value,
                                            qty: transferForm.data.items[0].qty,
                                            lot_id: '',
                                        },
                                    ])
                                }
                            >
                                <option value="">Pilih barang</option>
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name} ({item.sku})
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Qty"
                            htmlFor="transfer-qty"
                            className="sm:col-span-2"
                            hint="Dalam satuan dasar barang."
                        >
                            <input
                                id="transfer-qty"
                                type="number"
                                step="0.01"
                                className="input"
                                value={transferForm.data.items[0].qty}
                                onChange={(e) =>
                                    transferForm.setData('items', [
                                        {
                                            item_id:
                                                transferForm.data.items[0]
                                                    .item_id,
                                            qty: e.target.value,
                                            lot_id: transferForm.data.items[0]
                                                .lot_id,
                                        },
                                    ])
                                }
                            />
                        </Field>
                        <Field
                            label="Lot (opsional)"
                            htmlFor="transfer-lot"
                            error={transferForm.errors.items}
                        >
                            <select
                                id="transfer-lot"
                                className="select"
                                value={transferForm.data.items[0].lot_id}
                                onChange={(e) =>
                                    transferForm.setData('items', [
                                        {
                                            item_id:
                                                transferForm.data.items[0]
                                                    .item_id,
                                            qty: transferForm.data.items[0].qty,
                                            lot_id: e.target.value,
                                        },
                                    ])
                                }
                            >
                                <option value="">Tanpa lot</option>
                                {lots
                                    .filter(
                                        (lot) =>
                                            String(lot.item_id) ===
                                                transferForm.data.items[0]
                                                    .item_id &&
                                            String(lot.warehouse_id) ===
                                                transferForm.data
                                                    .from_warehouse_id,
                                    )
                                    .map((lot) => (
                                        <option key={lot.id} value={lot.id}>
                                            {lot.lot_number ?? `Lot ${lot.id}`}
                                            {lot.color_lot
                                                ? ` · ${lot.color_lot}`
                                                : ''}{' '}
                                            ({lot.remaining_qty})
                                        </option>
                                    ))}
                            </select>
                        </Field>
                        <Field
                            label="Catatan"
                            htmlFor="transfer-notes"
                            className="sm:col-span-2"
                            error={transferForm.errors.notes}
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
                            />
                        </Field>
                    </div>

                    {Object.entries(transferForm.errors).length > 0 && (
                        <div className="mt-3 flex flex-col gap-1" role="alert">
                            {Object.entries(transferForm.errors).map(
                                ([key, error]) => (
                                    <p
                                        key={key}
                                        className="text-[11px] font-medium"
                                        style={{ color: 'var(--bad)' }}
                                    >
                                        {error}
                                    </p>
                                ),
                            )}
                        </div>
                    )}
                </FormDialog>
            )}

            <ConfirmDialog
                open={voidRow !== null}
                title="Void transaksi ledger?"
                description={
                    voidRow
                        ? `Transaksi ${voidRow.reference} akan dibalik dengan jurnal koreksi.`
                        : undefined
                }
                confirmLabel="Void Transaksi"
                tone="danger"
                processing={voiding}
                onConfirm={submitVoid}
                onClose={closeVoid}
            >
                <Field
                    label="Alasan void"
                    htmlFor="void-reason"
                    hint="Alasan wajib diisi dan ikut tercatat di ledger."
                >
                    <textarea
                        id="void-reason"
                        rows={3}
                        className="input"
                        value={voidReason}
                        onChange={(e) => setVoidReason(e.target.value)}
                        placeholder="cth. Salah input qty penerimaan"
                    />
                </Field>
                {voidReason.trim() === '' && (
                    <p
                        className="mt-2 text-[11px] font-medium"
                        style={{ color: 'var(--bad)' }}
                        role="alert"
                    >
                        Alasan void belum diisi.
                    </p>
                )}
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
