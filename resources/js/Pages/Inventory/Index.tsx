import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import { Head, useForm } from '@inertiajs/react';
import { Boxes, PackageSearch, Plus, TriangleAlert } from 'lucide-react';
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

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function InventoryIndex({
    warehouses,
    categories,
    items,
    canManage,
}: {
    warehouses: Warehouse[];
    categories: Category[];
    items: Item[];
    canManage: boolean;
}) {
    const [stockQuery, setStockQuery] = useState('');
    const [stockCategory, setStockCategory] = useState('');
    const [lowOnly, setLowOnly] = useState(false);
    const [itemOpen, setItemOpen] = useState(false);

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

    const stockChips: FilterChip[] = [];

    if (stockQuery.trim()) {
        stockChips.push({
            key: 'stock-query',
            label: `Cari: “${stockQuery.trim()}”`,
            onClear: () => setStockQuery(''),
        });
    }
    if (stockCategory) {
        stockChips.push({
            key: 'stock-category',
            label: `Kategori: ${stockCategory}`,
            onClear: () => setStockCategory(''),
        });
    }
    if (lowOnly) {
        stockChips.push({
            key: 'stock-low-only',
            label: 'Hanya di bawah reorder',
            onClear: () => setLowOnly(false),
        });
    }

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

    const closeItemForm = () => {
        setItemOpen(false);
        itemForm.reset();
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

    return (
        <AuthenticatedLayout>
            <Head title="Stok Inventori" />

            <PageHeader
                title="Stok Inventori"
                subtitle="Saldo stok tiap gudang dengan penanda reorder."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Stok' }]}
                actions={
                    canManage && (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={() => setItemOpen(true)}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Tambah Barang
                        </button>
                    )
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
                </KpiGrid>

                <FilterCard
                    title="Filter Stok"
                    description="Saring saldo stok barang pada tabel di bawah."
                    summary={`${filteredItems.length} dari ${items.length} barang`}
                    chips={stockChips}
                    emptyText="Menampilkan semua barang pada semua gudang."
                >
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
                </FilterCard>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Stok per Gudang"
                        description={`${filteredItems.length} dari ${items.length} barang pada ${warehouses.length} gudang · penanda kuning berarti di bawah reorder point.`}
                    />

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
        </AuthenticatedLayout>
    );
}
