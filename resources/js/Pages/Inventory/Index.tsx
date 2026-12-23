import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { compactRupiah, rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    Boxes,
    Eye,
    History,
    TriangleAlert,
    Wallet,
    Warehouse,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type Warehouse = {
    id: number;
    public_token: string;
    code: string;
    name: string;
    warehouse_type: string;
};
type Stock = {
    warehouse_id: number;
    warehouse: string;
    qty: number;
    avg_cost: number;
};
type Item = {
    id: number;
    sku: string;
    name: string;
    category?: string | null;
    base_unit: string;
    reorder_point: number;
    avg_cost: number;
    last_purchase_price: number;
    is_active: boolean;
    stocks: Stock[];
};
type WarehouseRow = Warehouse & {
    available_skus: number;
    low_skus: number;
    stock_value: number;
};

const warehouseTypeLabel: Record<string, string> = {
    KAIN: 'Gudang Kain',
    AKSESORIS: 'Gudang Aksesoris',
    BARANG_JADI: 'Gudang Barang Jadi',
};

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function InventoryIndex({
    warehouses,
    items,
}: {
    warehouses: Warehouse[];
    items: Item[];
}) {
    const [warehouseQuery, setWarehouseQuery] = useState('');
    const [warehouseType, setWarehouseType] = useState('');
    const [stockCondition, setStockCondition] = useState('');
    const [hasStockOnly, setHasStockOnly] = useState(false);
    const debouncedWarehouseQuery = useDebouncedValue(warehouseQuery);
    const warehouseRows = useMemo<WarehouseRow[]>(
        () =>
            warehouses.map((warehouse) => {
                let availableSkus = 0;
                let lowSkus = 0;
                let stockValue = 0;

                items.forEach((item) => {
                    const stock = item.stocks.find(
                        (row) => row.warehouse_id === warehouse.id,
                    );
                    const qty = stock?.qty ?? 0;

                    if (qty <= 0) return;

                    availableSkus++;
                    stockValue += qty * (stock?.avg_cost || item.avg_cost || 0);

                    if (qty <= item.reorder_point) {
                        lowSkus++;
                    }
                });

                return {
                    ...warehouse,
                    available_skus: availableSkus,
                    low_skus: lowSkus,
                    stock_value: stockValue,
                };
            }),
        [warehouses, items],
    );
    const filteredWarehouses = useMemo(() => {
        const needle = debouncedWarehouseQuery.trim().toLowerCase();

        return warehouseRows.filter((warehouse) => {
            if (
                needle &&
                ![
                    warehouse.name,
                    warehouse.code,
                    warehouse.warehouse_type,
                ].some((value) => value.toLowerCase().includes(needle))
            ) {
                return false;
            }
            if (warehouseType && warehouse.warehouse_type !== warehouseType) {
                return false;
            }
            if (hasStockOnly && warehouse.available_skus <= 0) {
                return false;
            }
            if (stockCondition === 'LOW' && warehouse.low_skus <= 0) {
                return false;
            }
            if (stockCondition === 'SAFE' && warehouse.low_skus > 0) {
                return false;
            }

            return true;
        });
    }, [
        warehouseRows,
        debouncedWarehouseQuery,
        warehouseType,
        stockCondition,
        hasStockOnly,
    ]);
    const warehousePagination = usePagination(filteredWarehouses);
    const totalStockValue = warehouseRows.reduce(
        (total, warehouse) => total + warehouse.stock_value,
        0,
    );
    const totalAvailableSkus = warehouseRows.reduce(
        (total, warehouse) => total + warehouse.available_skus,
        0,
    );
    const totalLowSkus = warehouseRows.reduce(
        (total, warehouse) => total + warehouse.low_skus,
        0,
    );
    const lowWarehouseCount = warehouseRows.filter(
        (warehouse) => warehouse.low_skus > 0,
    ).length;
    const variantCount = useMemo(
        () => items.filter((item) => item.sku.trim() !== '').length,
        [items],
    );
    const warehouseChart = warehouseRows.map((warehouse) => ({
        label: (
            warehouseTypeLabel[warehouse.warehouse_type] ?? warehouse.code
        ).replace(/^Gudang\s+/i, ''),
        fullLabel: warehouse.name,
        values: [
            {
                value: warehouse.stock_value,
                kind: 'brand' as const,
                name: 'Nilai stok',
            },
        ],
    }));
    const activeAdvancedFilters = [warehouseType, stockCondition].filter(
        Boolean,
    ).length;

    const resetWarehouseFilters = () => {
        setWarehouseQuery('');
        setWarehouseType('');
        setStockCondition('');
        setHasStockOnly(false);
    };

    const resetAdvancedFilters = () => {
        setWarehouseType('');
        setStockCondition('');
    };

    const warehouseChips: FilterChip[] = [];

    if (warehouseQuery.trim()) {
        warehouseChips.push({
            key: 'warehouse-query',
            label: `Cari: “${warehouseQuery.trim()}”`,
            tone: 'neutral',
            onClear: () => setWarehouseQuery(''),
        });
    }
    if (warehouseType) {
        warehouseChips.push({
            key: 'warehouse-type',
            label: `Tipe: ${
                warehouseTypeLabel[warehouseType] ?? warehouseType
            }`,
            tone: 'violet',
            onClear: () => setWarehouseType(''),
        });
    }
    if (stockCondition) {
        warehouseChips.push({
            key: 'warehouse-condition',
            label:
                stockCondition === 'LOW'
                    ? 'Ada stok menipis'
                    : 'Semua stok aman',
            tone: stockCondition === 'LOW' ? 'brand' : 'neutral',
            onClear: () => setStockCondition(''),
        });
    }
    if (hasStockOnly) {
        warehouseChips.push({
            key: 'warehouse-has-stock',
            label: 'Hanya gudang berisi stok',
            tone: 'info',
            onClear: () => setHasStockOnly(false),
        });
    }

    return (
        <AuthenticatedLayout>
            <Head title="Stok Inventori" />

            <PageHeader
                title="Stok Inventori"
                subtitle="Saldo stok tiap gudang dengan penanda reorder."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Stok' }]}
                actions={
                    <span className="chip chip-brand">
                        {variantCount} varian
                    </span>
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
                <KpiGrid>
                    <StatCard
                        label="Total gudang"
                        value={<CountUp value={warehouses.length} />}
                        icon={Warehouse}
                        tone="brand"
                        hint={`${variantCount} varian terdaftar`}
                    />
                    <StatCard
                        label="Penempatan stok"
                        value={<CountUp value={totalAvailableSkus} />}
                        icon={Boxes}
                        tone="info"
                        hint="Varian berisi stok di seluruh gudang"
                    />
                    <StatCard
                        label="Gudang menipis"
                        value={<CountUp value={lowWarehouseCount} />}
                        icon={TriangleAlert}
                        tone="warn"
                        hint={`${totalLowSkus} varian di bawah reorder`}
                    />
                    <StatCard
                        label="Nilai stok"
                        value={
                            <CountUp
                                value={totalStockValue}
                                format={compactRupiah}
                            />
                        }
                        icon={Wallet}
                        tone="ok"
                        hint="qty × biaya rata-rata"
                    />
                </KpiGrid>

                {warehouses.length > 0 && (
                    <ChartCard
                        title="Nilai Stok per Gudang"
                        description="Nilai persediaan berdasarkan qty × biaya rata-rata tiap gudang."
                    >
                        <ChartBars
                            data={warehouseChart}
                            height={170}
                            format={compactRupiah}
                        />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Gudang"
                    description="Saring daftar gudang berdasarkan nama, tipe, dan kondisi stok."
                    summary={`${filteredWarehouses.length} dari ${warehouses.length} gudang`}
                    chips={warehouseChips}
                    emptyText="Menampilkan semua varian berisi stok pada tiap gudang."
                    search={
                        <TableSearch
                            value={warehouseQuery}
                            onChange={setWarehouseQuery}
                            placeholder="Cari nama, kode, atau tipe gudang…"
                            label="Cari gudang"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya gudang berisi stok"
                            checked={hasStockOnly}
                            onChange={setHasStockOnly}
                            icon={<Boxes className="h-3.5 w-3.5" />}
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetWarehouseFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Tipe gudang"
                                value={warehouseType}
                                onChange={setWarehouseType}
                                allLabel="Semua tipe"
                                icon={
                                    <Warehouse className="h-3.5 w-3.5 text-[var(--violet)]" />
                                }
                                options={Object.entries(warehouseTypeLabel).map(
                                    ([value, label]) => ({
                                        value,
                                        label,
                                    }),
                                )}
                            />
                            <FilterSelect
                                label="Kondisi stok"
                                value={stockCondition}
                                onChange={setStockCondition}
                                allLabel="Semua kondisi"
                                icon={
                                    <TriangleAlert className="h-3.5 w-3.5 text-[var(--warn)]" />
                                }
                                options={[
                                    {
                                        value: 'LOW',
                                        label: 'Ada stok menipis',
                                    },
                                    {
                                        value: 'SAFE',
                                        label: 'Semua stok aman',
                                    },
                                ]}
                            />
                        </>
                    }
                />

                <TableCard
                    title="Daftar Gudang"
                    description={`${filteredWarehouses.length} dari ${warehouses.length} gudang · klik gudang untuk melihat isi stok lengkap.`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka rincian isi gudang dan nilai persediaannya."
                    footer={
                        <TablePagination
                            page={warehousePagination.page}
                            pageCount={warehousePagination.pageCount}
                            total={warehousePagination.total}
                            perPage={warehousePagination.perPage}
                            start={warehousePagination.start}
                            onPageChange={warehousePagination.setPage}
                            onPerPageChange={warehousePagination.setPerPage}
                            label="gudang"
                        />
                    }
                >
                    {filteredWarehouses.length === 0 ? (
                        <EmptyState
                            icon={Warehouse}
                            title="Belum ada gudang"
                            description="Belum ada gudang yang cocok dengan filter, atau belum ada gudang terdaftar."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table
                                className="data table-refined"
                                style={{ minWidth: 720 }}
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">Gudang</th>
                                        <th scope="col">Tipe</th>
                                        <th scope="col" className="text-right">
                                            Varian tersedia
                                        </th>
                                        <th scope="col" className="text-right">
                                            Menipis
                                        </th>
                                        <th scope="col" className="text-right">
                                            Nilai stok
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {warehousePagination.paged.map(
                                        (warehouse) => (
                                            <tr
                                                key={warehouse.id}
                                                onClick={() =>
                                                    router.visit(
                                                        route(
                                                            'inventory.warehouses.stock',
                                                            warehouse.public_token,
                                                        ),
                                                    )
                                                }
                                                className="cursor-pointer"
                                            >
                                                <td>
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                            <Warehouse className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span>
                                                            <span className="t-strong block font-semibold">
                                                                {warehouse.name}
                                                            </span>
                                                            <span className="t-muted num block font-mono text-[11px]">
                                                                {warehouse.code}
                                                            </span>
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {warehouseTypeLabel[
                                                        warehouse.warehouse_type
                                                    ] ??
                                                        warehouse.warehouse_type}
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {number(
                                                        warehouse.available_skus,
                                                    )}{' '}
                                                    varian
                                                </td>
                                                <td className="whitespace-nowrap text-right">
                                                    {warehouse.low_skus > 0 ? (
                                                        <span className="chip chip-warn">
                                                            {number(
                                                                warehouse.low_skus,
                                                            )}{' '}
                                                            varian
                                                        </span>
                                                    ) : (
                                                        <span className="t-muted num">
                                                            0
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {rupiah(
                                                        warehouse.stock_value,
                                                    )}
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi gudang ${warehouse.name}`}
                                                        headerMeta={
                                                            warehouse.code
                                                        }
                                                        items={[
                                                            {
                                                                key: 'detail',
                                                                label: 'Detail gudang',
                                                                icon: (
                                                                    <Eye className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--info-bg)] text-[var(--info)]',
                                                                onClick: () =>
                                                                    router.visit(
                                                                        route(
                                                                            'inventory.warehouses.stock',
                                                                            warehouse.public_token,
                                                                        ),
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
        </AuthenticatedLayout>
    );
}
