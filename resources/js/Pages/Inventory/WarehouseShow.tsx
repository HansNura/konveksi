import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { compactRupiah, rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Boxes,
    CheckCircle2,
    Eye,
    History,
    PackageSearch,
    Pencil,
    TriangleAlert,
    Wallet,
    Warehouse,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import StockCorrectionDialog from './Partials/StockCorrectionDialog';
import StockItemDetailDrawer, {
    type StockItemDetail,
} from './Partials/StockItemDetailDrawer';

type WarehouseInfo = {
    id: number;
    public_token: string;
    code: string;
    name: string;
    warehouse_type: string;
};

const qtyNumber = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

const shortCategory = (category: string) =>
    category.replace(/^Barang Jadi\s+/i, '').replace(/^Bahan Baku\s+/i, '') ||
    category;

export default function WarehouseStockShow({
    warehouse,
    items,
    canCorrect,
}: {
    warehouse: WarehouseInfo;
    items: StockItemDetail[];
    canCorrect: boolean;
}) {
    const [query, setQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [unitFilter, setUnitFilter] = useState('');
    const [lowOnly, setLowOnly] = useState(false);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [detailItem, setDetailItem] = useState<StockItemDetail | null>(null);
    const [correctionRow, setCorrectionRow] = useState<{
        item: StockItemDetail;
        qty: number;
        avgCost: number;
    } | null>(null);
    const debouncedQuery = useDebouncedValue(query);
    const isFinishedWarehouse = warehouse.warehouse_type === 'BARANG_JADI';

    const rows = useMemo(
        () =>
            items
                .map((item) => {
                    const stock = item.stocks.find(
                        (row) => row.warehouse_id === warehouse.id,
                    );
                    const qty = stock?.qty ?? 0;
                    const avgCost = stock?.avg_cost || item.avg_cost || 0;

                    return {
                        item,
                        qty,
                        avgCost,
                        value: qty * avgCost,
                        low: qty > 0 && qty <= item.reorder_point,
                    };
                })
                .filter((row) => row.qty > 0)
                .sort((a, b) => a.item.name.localeCompare(b.item.name)),
        [items, warehouse.id],
    );

    const filteredRows = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return rows.filter((row) => {
            if (
                needle &&
                ![
                    row.item.name,
                    row.item.sku,
                    row.item.category ?? '',
                    row.item.color ?? '',
                    row.item.size ?? '',
                ].some((value) => value.toLowerCase().includes(needle))
            ) {
                return false;
            }
            if (
                categoryFilter &&
                (row.item.category ?? '') !== categoryFilter
            ) {
                return false;
            }
            if (unitFilter && row.item.base_unit !== unitFilter) {
                return false;
            }
            if (lowOnly && !row.low) return false;

            return true;
        });
    }, [rows, debouncedQuery, categoryFilter, unitFilter, lowOnly]);

    const pagination = usePagination(filteredRows);
    const totalValue = rows.reduce((total, row) => total + row.value, 0);
    const lowRows = rows.filter((row) => row.low);
    const safeRows = rows.filter((row) => !row.low);
    const categoryOptions = useMemo(
        () =>
            [
                ...new Set(
                    rows
                        .map((row) => row.item.category)
                        .filter((value): value is string => Boolean(value)),
                ),
            ].sort(),
        [rows],
    );
    const unitOptions = useMemo(
        () => [...new Set(rows.map((row) => row.item.base_unit))].sort(),
        [rows],
    );
    const categoryChart = useMemo(() => {
        const groups = new Map<string, number>();

        rows.forEach((row) => {
            const key = row.item.category ?? 'Tanpa kategori';
            groups.set(key, (groups.get(key) ?? 0) + row.value);
        });

        return [...groups.entries()]
            .sort(([, a], [, b]) => b - a)
            .map(([category, value]) => ({
                label: shortCategory(category),
                fullLabel: category,
                values: [
                    {
                        value,
                        kind: 'brand' as const,
                        name: 'Nilai stok',
                    },
                ],
            }));
    }, [rows]);

    const activeAdvancedFilters = [categoryFilter, unitFilter].filter(
        Boolean,
    ).length;
    const chips: FilterChip[] = [];

    if (query.trim()) {
        chips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (categoryFilter) {
        chips.push({
            key: 'category',
            label: `Kategori: ${categoryFilter}`,
            tone: 'violet',
            onClear: () => setCategoryFilter(''),
        });
    }
    if (unitFilter) {
        chips.push({
            key: 'unit',
            label: `Satuan: ${unitFilter}`,
            tone: 'info',
            onClear: () => setUnitFilter(''),
        });
    }
    if (lowOnly) {
        chips.push({
            key: 'low',
            label: 'Hanya stok menipis',
            tone: 'brand',
            onClear: () => setLowOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setCategoryFilter('');
        setUnitFilter('');
        setLowOnly(false);
    };

    const resetAdvancedFilters = () => {
        setCategoryFilter('');
        setUnitFilter('');
    };

    const openDetail = (row: StockItemDetail) => {
        setDetailItem(row);
        setOpenRowId(row.id);
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Stok ${warehouse.name}`} />

            <PageHeader
                title={warehouse.name}
                subtitle="Saldo stok dan nilai persediaan gudang."
                breadcrumb={[
                    { label: 'Inventori' },
                    { label: 'Stok', href: route('inventory.index') },
                    { label: warehouse.name },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {rows.length} varian
                        </span>
                        <Link
                            href={route('inventory.index')}
                            className="btn btn-soft btn-sm"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Kembali
                        </Link>
                    </>
                }
            />

            <div className="mt-5 flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Varian berisi stok"
                        value={<CountUp value={rows.length} />}
                        icon={Boxes}
                        tone="brand"
                        hint={warehouse.name}
                    />
                    <StatCard
                        label="Varian menipis"
                        value={<CountUp value={lowRows.length} />}
                        icon={TriangleAlert}
                        tone="warn"
                        hint="qty ≤ reorder point"
                    />
                    <StatCard
                        label="Varian aman"
                        value={<CountUp value={safeRows.length} />}
                        icon={CheckCircle2}
                        tone="ok"
                        hint="stok di atas reorder"
                    />
                    <StatCard
                        label="Nilai stok"
                        value={
                            <CountUp
                                value={totalValue}
                                format={compactRupiah}
                            />
                        }
                        icon={Wallet}
                        tone="info"
                        hint="qty × biaya rata-rata"
                    />
                </KpiGrid>

                {categoryChart.length > 1 && (
                    <ChartCard
                        title="Nilai Stok per Kategori"
                        description="Sebaran nilai persediaan di gudang ini berdasarkan kategori barang."
                    >
                        <ChartBars
                            data={categoryChart}
                            height={170}
                            format={compactRupiah}
                        />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Isi Gudang"
                    description={`Saring barang yang tersedia di ${warehouse.name}.`}
                    summary={`${filteredRows.length} dari ${rows.length} varian`}
                    chips={chips}
                    emptyText="Menampilkan semua varian berisi stok di gudang ini."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama, SKU, warna, atau kategori…"
                            label="Cari barang"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya stok menipis"
                            checked={lowOnly}
                            onChange={setLowOnly}
                            icon={<TriangleAlert className="h-3.5 w-3.5" />}
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Kategori barang"
                                value={categoryFilter}
                                onChange={setCategoryFilter}
                                allLabel="Semua kategori"
                                icon={
                                    <Boxes className="h-3.5 w-3.5 text-[var(--violet)]" />
                                }
                                options={categoryOptions.map((category) => ({
                                    value: category,
                                    label: category,
                                }))}
                            />
                            <FilterSelect
                                label="Satuan"
                                value={unitFilter}
                                onChange={setUnitFilter}
                                allLabel="Semua satuan"
                                icon={
                                    <PackageSearch className="h-3.5 w-3.5 text-[var(--info)]" />
                                }
                                options={unitOptions.map((unit) => ({
                                    value: unit,
                                    label: unit,
                                }))}
                            />
                        </>
                    }
                />

                <TableCard
                    title={`Isi ${warehouse.name}`}
                    description={`${filteredRows.length} dari ${rows.length} varian berisi stok · status Menipis jika qty ≤ reorder point.`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk melihat detail barang dan saldo antar gudang."
                    footer={
                        <TablePagination
                            page={pagination.page}
                            pageCount={pagination.pageCount}
                            total={pagination.total}
                            perPage={pagination.perPage}
                            start={pagination.start}
                            onPageChange={pagination.setPage}
                            onPerPageChange={pagination.setPerPage}
                            label="varian"
                        />
                    }
                >
                    {filteredRows.length === 0 ? (
                        <EmptyState
                            icon={Warehouse}
                            title="Gudang belum berisi barang"
                            description={
                                rows.length === 0
                                    ? 'Belum ada varian yang memiliki saldo stok di gudang ini.'
                                    : 'Tidak ada barang yang cocok dengan filter yang aktif.'
                            }
                        />
                    ) : (
                        <div className="table-wrap">
                            <table
                                className="data table-refined"
                                style={{ minWidth: 880 }}
                            >
                                <thead>
                                    <tr>
                                        <th scope="col">Barang</th>
                                        <th scope="col">Kategori</th>
                                        <th scope="col" className="text-right">
                                            {isFinishedWarehouse
                                                ? 'Harga jual'
                                                : 'Harga beli'}
                                        </th>
                                        <th scope="col" className="text-right">
                                            Stok
                                        </th>
                                        <th scope="col" className="text-right">
                                            Reorder
                                        </th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Nilai stok
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((row) => (
                                        <tr
                                            key={row.item.id}
                                            onClick={() => openDetail(row.item)}
                                            className={`cursor-pointer ${
                                                detailItem?.id ===
                                                    row.item.id ||
                                                openRowId === row.item.id
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td>
                                                <p className="t-strong font-semibold">
                                                    {row.item.name}
                                                </p>
                                                <p className="t-muted num font-mono text-[11px]">
                                                    {row.item.sku}
                                                </p>
                                                {[
                                                    row.item.color
                                                        ? `Warna ${row.item.color}`
                                                        : null,
                                                    row.item.size
                                                        ? `Ukuran ${row.item.size}`
                                                        : null,
                                                ].some(Boolean) && (
                                                    <p className="t-muted text-[11px]">
                                                        {[
                                                            row.item.color
                                                                ? `Warna ${row.item.color}`
                                                                : null,
                                                            row.item.size
                                                                ? `Ukuran ${row.item.size}`
                                                                : null,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' · ')}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {row.item.category ?? '—'}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {isFinishedWarehouse ? (
                                                    row.item.sale_price !=
                                                    null ? (
                                                        rupiah(
                                                            row.item.sale_price,
                                                        )
                                                    ) : (
                                                        <span className="t-muted">
                                                            —
                                                        </span>
                                                    )
                                                ) : (
                                                    rupiah(
                                                        row.item
                                                            .last_purchase_price,
                                                    )
                                                )}
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {qtyNumber(row.qty)}{' '}
                                                {row.item.base_unit}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {qtyNumber(
                                                    row.item.reorder_point,
                                                )}{' '}
                                                {row.item.base_unit}
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        row.low
                                                            ? 'chip chip-warn'
                                                            : 'chip chip-ok'
                                                    }
                                                >
                                                    {row.low
                                                        ? 'Menipis'
                                                        : 'Aman'}
                                                </span>
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(row.value)}
                                            </td>
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi barang ${row.item.name}`}
                                                    headerMeta={row.item.sku}
                                                    onOpenChange={(open) =>
                                                        setOpenRowId(
                                                            (current) => {
                                                                if (open) {
                                                                    return row
                                                                        .item
                                                                        .id;
                                                                }

                                                                return current ===
                                                                    row.item.id
                                                                    ? null
                                                                    : current;
                                                            },
                                                        )
                                                    }
                                                    items={[
                                                        {
                                                            key: 'detail',
                                                            label: 'Detail barang',
                                                            icon: (
                                                                <Eye className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--info-bg)] text-[var(--info)]',
                                                            onClick: () =>
                                                                openDetail(
                                                                    row.item,
                                                                ),
                                                        },
                                                        ...(canCorrect
                                                            ? [
                                                                  {
                                                                      key: 'correct',
                                                                      label: 'Koreksi stok',
                                                                      icon: (
                                                                          <Pencil className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                      onClick:
                                                                          () =>
                                                                              setCorrectionRow(
                                                                                  {
                                                                                      item: row.item,
                                                                                      qty: row.qty,
                                                                                      avgCost:
                                                                                          row.avgCost,
                                                                                  },
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                        {
                                                            key: 'movements',
                                                            label: 'Lihat mutasi',
                                                            icon: (
                                                                <History className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--ok-bg)] text-[var(--ok)]',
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
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detailItem && (
                <StockItemDetailDrawer
                    item={detailItem}
                    warehouseId={warehouse.id}
                    warehouseName={warehouse.name}
                    onClose={() => {
                        setDetailItem(null);
                        setOpenRowId(null);
                    }}
                    onCorrect={
                        canCorrect
                            ? () => {
                                  const current = detailItem;
                                  const stock = current.stocks.find(
                                      (row) =>
                                          row.warehouse_id === warehouse.id,
                                  );
                                  setDetailItem(null);
                                  setOpenRowId(null);
                                  setCorrectionRow({
                                      item: current,
                                      qty: stock?.qty ?? 0,
                                      avgCost:
                                          stock?.avg_cost ||
                                          current.avg_cost ||
                                          0,
                                  });
                              }
                            : undefined
                    }
                />
            )}

            {correctionRow && (
                <StockCorrectionDialog
                    warehouseToken={warehouse.public_token}
                    warehouseName={warehouse.name}
                    item={correctionRow.item}
                    currentQty={correctionRow.qty}
                    avgCost={correctionRow.avgCost}
                    onClose={() => setCorrectionRow(null)}
                />
            )}
        </AuthenticatedLayout>
    );
}
