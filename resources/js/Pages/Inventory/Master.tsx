import ConfirmDialog from '@/Components/ui/ConfirmDialog';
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
import { rupiah } from '@/lib/format';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Boxes,
    Layers,
    Plus,
    Ruler,
    Tags,
    Warehouse as WarehouseIcon,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Category = {
    id: number;
    code: string;
    name: string;
    description?: string | null;
};
type Warehouse = {
    id: number;
    code: string;
    name: string;
    warehouse_type: string;
    is_active: boolean;
};
type ItemUnit = {
    id: number;
    unit_name: string;
    conversion_ratio: number;
    is_purchase_unit: boolean;
};

type Item = {
    id: number;
    sku: string;
    name: string;
    category_id: number;
    category?: { name: string };
    base_unit: string;
    last_purchase_price: number;
    sale_price: number | null;
    reorder_point: number;
    parent_item_id: number | null;
    color: string | null;
    size: string | null;
    valuation_method: string;
    is_active: boolean;
    units: {
        id: number;
        unit_name: string;
        conversion_ratio: number;
        is_purchase_unit: boolean;
    }[];
};

const warehouseTypeLabel = (type: string) => {
    if (type === 'AKSESORIS') return 'Aksesoris';
    if (type === 'BARANG_JADI') return 'Barang Jadi';
    if (type === 'KAIN') return 'Kain';

    return type;
};

export default function InventoryMaster({
    categories,
    warehouses,
    items,
}: {
    categories: Category[];
    warehouses: Warehouse[];
    items: Item[];
}) {
    const activeTab = usePageTab(
        ['items', 'categories', 'warehouses', 'units'] as const,
        'items',
    );
    const [editing, setEditing] = useState<Item | null>(null);
    const [editingCategory, setEditingCategory] = useState<Category | null>(
        null,
    );
    const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(
        null,
    );
    const [editingUnit, setEditingUnit] = useState<{
        itemId: number;
        unitId: number;
    } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{
        kind: 'category' | 'warehouse' | 'unit' | 'item';
        id: number;
        itemId?: number;
        name: string;
    } | null>(null);
    const [categoryOpen, setCategoryOpen] = useState(false);
    const [warehouseOpen, setWarehouseOpen] = useState(false);
    const [unitOpen, setUnitOpen] = useState(false);
    const [itemOpen, setItemOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [activeFilter, setActiveFilter] = useState('');
    const [variantOnly, setVariantOnly] = useState(false);

    const debouncedQuery = useDebouncedValue(query);
    const filteredItems = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return items.filter((item) => {
            if (
                needle &&
                ![item.sku, item.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (categoryFilter && item.category?.name !== categoryFilter) {
                return false;
            }
            if (activeFilter === '1' && !item.is_active) return false;
            if (activeFilter === '0' && item.is_active) return false;
            if (variantOnly && item.parent_item_id === null) return false;

            return true;
        });
    }, [items, debouncedQuery, categoryFilter, activeFilter, variantOnly]);
    const itemPagination = usePagination(filteredItems);
    const unitRows = filteredItems.flatMap((item) =>
        item.units.map((unit) => ({ item, unit })),
    );
    const unitPagination = usePagination(unitRows);
    const filteredUnitCount = filteredItems.reduce(
        (total, item) => total + item.units.length,
        0,
    );
    const activeItemCount = items.filter((item) => item.is_active).length;
    const variantCount = items.filter(
        (item) => item.parent_item_id !== null,
    ).length;
    const noUnitCount = items.filter((item) => item.units.length === 0).length;
    const activeFilters = [
        query.trim(),
        categoryFilter,
        activeFilter,
        variantOnly ? 'variant' : '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setQuery('');
        setCategoryFilter('');
        setActiveFilter('');
        setVariantOnly(false);
    };

    const itemChips: FilterChip[] = [];

    if (query.trim()) {
        itemChips.push({
            key: 'item-query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (categoryFilter) {
        itemChips.push({
            key: 'item-category',
            label: `Kategori: ${categoryFilter}`,
            onClear: () => setCategoryFilter(''),
        });
    }
    if (activeFilter) {
        itemChips.push({
            key: 'item-active',
            label: `Status: ${activeFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            onClear: () => setActiveFilter(''),
        });
    }
    if (variantOnly) {
        itemChips.push({
            key: 'item-variant',
            label: 'Hanya varian',
            onClear: () => setVariantOnly(false),
        });
    }

    const categoryForm = useForm({ code: '', name: '', description: '' });
    const warehouseForm = useForm({
        code: '',
        name: '',
        warehouse_type: 'KAIN',
        is_active: true,
    });
    const unitForm = useForm({
        item_id: String(items[0]?.id ?? ''),
        unit_name: '',
        conversion_ratio: '1',
        is_purchase_unit: true,
    });
    const itemForm = useForm({
        name: '',
        category_id: String(categories[0]?.id ?? ''),
        base_unit: 'METER',
        last_purchase_price: '',
        sale_price: '',
        reorder_point: '',
        parent_item_id: '',
        color: '',
        size: '',
        valuation_method: 'MOVING_AVERAGE',
        is_active: true,
    });

    const closeCategoryForm = () => {
        setCategoryOpen(false);
        setEditingCategory(null);
        categoryForm.reset();
    };
    const closeWarehouseForm = () => {
        setWarehouseOpen(false);
        setEditingWarehouse(null);
        warehouseForm.reset();
    };
    const closeUnitForm = () => {
        setUnitOpen(false);
        setEditingUnit(null);
        unitForm.reset();
    };
    const closeItemForm = () => {
        setItemOpen(false);
        setEditing(null);
        itemForm.reset();
    };

    const openCategoryForm = () => {
        setEditingCategory(null);
        categoryForm.reset();
        setCategoryOpen(true);
    };
    const openWarehouseForm = () => {
        setEditingWarehouse(null);
        warehouseForm.reset();
        setWarehouseOpen(true);
    };
    const openUnitForm = () => {
        setEditingUnit(null);
        unitForm.reset();
        setUnitOpen(true);
    };

    const editCategory = (category: Category) => {
        setEditingCategory(category);
        categoryForm.setData({
            code: category.code,
            name: category.name,
            description: category.description ?? '',
        });
        setCategoryOpen(true);
    };

    const editWarehouse = (warehouse: Warehouse) => {
        setEditingWarehouse(warehouse);
        warehouseForm.setData({
            code: warehouse.code,
            name: warehouse.name,
            warehouse_type: warehouse.warehouse_type,
            is_active: warehouse.is_active,
        });
        setWarehouseOpen(true);
    };

    const editUnit = (itemId: number, unit: ItemUnit) => {
        setEditingUnit({ itemId, unitId: unit.id });
        unitForm.setData({
            item_id: String(itemId),
            unit_name: unit.unit_name,
            conversion_ratio: String(unit.conversion_ratio),
            is_purchase_unit: unit.is_purchase_unit,
        });
        setUnitOpen(true);
    };

    const submitCategory = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            onSuccess: () => {
                setCategoryOpen(false);
                setEditingCategory(null);
                categoryForm.reset();
            },
        };

        if (editingCategory) {
            categoryForm.put(
                route('inventory.categories.update', editingCategory.id),
                options,
            );
            return;
        }

        categoryForm.post(route('inventory.categories.store'), options);
    };
    const submitWarehouse = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            onSuccess: () => {
                setWarehouseOpen(false);
                setEditingWarehouse(null);
                warehouseForm.reset();
            },
        };

        if (editingWarehouse) {
            warehouseForm.put(
                route('inventory.warehouses.update', editingWarehouse.id),
                options,
            );
            return;
        }

        warehouseForm.post(route('inventory.warehouses.store'), options);
    };
    const submitUnit = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            onSuccess: () => {
                setUnitOpen(false);
                setEditingUnit(null);
                unitForm.reset();
            },
        };

        if (editingUnit) {
            unitForm.put(
                route('inventory.items.units.update', {
                    item: editingUnit.itemId,
                    unit: editingUnit.unitId,
                }),
                options,
            );
            return;
        }

        unitForm.post(
            route('inventory.items.units.store', unitForm.data.item_id),
            options,
        );
    };

    const deleteRecord = () => {
        if (!deleteTarget) return;

        if (deleteTarget.kind === 'category') {
            router.delete(
                route('inventory.categories.destroy', deleteTarget.id),
                { preserveScroll: true },
            );
        } else if (deleteTarget.kind === 'warehouse') {
            router.delete(
                route('inventory.warehouses.destroy', deleteTarget.id),
                { preserveScroll: true },
            );
        } else if (deleteTarget.kind === 'item') {
            router.delete(route('inventory.items.destroy', deleteTarget.id), {
                preserveScroll: true,
            });
        } else {
            router.delete(
                route('inventory.items.units.destroy', {
                    item: deleteTarget.itemId,
                    unit: deleteTarget.id,
                }),
                { preserveScroll: true },
            );
        }

        setDeleteTarget(null);
    };
    const startEdit = (item: Item) => {
        setEditing(item);
        itemForm.setData({
            name: item.name,
            category_id: String(item.category_id),
            base_unit: item.base_unit,
            last_purchase_price: String(item.last_purchase_price),
            sale_price: item.sale_price ? String(item.sale_price) : '',
            reorder_point: String(item.reorder_point),
            parent_item_id: item.parent_item_id
                ? String(item.parent_item_id)
                : '',
            color: item.color ?? '',
            size: item.size ?? '',
            valuation_method: item.valuation_method ?? 'MOVING_AVERAGE',
            is_active: item.is_active,
        });
        setItemOpen(true);
    };
    const submitItem = (event: FormEvent) => {
        event.preventDefault();
        if (!editing) return;
        itemForm.put(route('inventory.items.update', editing.id), {
            onSuccess: () => {
                setEditing(null);
                setItemOpen(false);
                itemForm.reset();
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Master Inventori" />

            <PageHeader
                title="Master Inventori"
                subtitle="Kelola data referensi inventori per tab agar fokus."
                breadcrumb={[
                    { label: 'Inventori' },
                    { label: 'Master Inventori' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {items.length} barang
                        </span>
                        <span className="chip chip-neutral">
                            {warehouses.length} gudang
                        </span>
                    </>
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan master inventori"
                    tabs={[
                        {
                            label: 'Data Barang',
                            href: route('inventory.master', { tab: 'items' }),
                            active: activeTab === 'items',
                        },
                        {
                            label: 'Kategori',
                            href: route('inventory.master', {
                                tab: 'categories',
                            }),
                            active: activeTab === 'categories',
                        },
                        {
                            label: 'Gudang',
                            href: route('inventory.master', {
                                tab: 'warehouses',
                            }),
                            active: activeTab === 'warehouses',
                        },
                        {
                            label: 'Satuan',
                            href: route('inventory.master', { tab: 'units' }),
                            active: activeTab === 'units',
                        },
                    ]}
                />
            </div>

            <KpiGrid>
                <StatCard
                    label="Total barang"
                    value={<CountUp value={items.length} />}
                    icon={Boxes}
                    tone="brand"
                    hint={`${activeItemCount} aktif`}
                />
                <StatCard
                    label="Varian"
                    value={<CountUp value={variantCount} />}
                    icon={Layers}
                    tone="info"
                />
                <StatCard
                    label="Tanpa satuan tambahan"
                    value={<CountUp value={noUnitCount} />}
                    icon={Ruler}
                    tone="warn"
                />
                <StatCard
                    label="Kategori"
                    value={<CountUp value={categories.length} />}
                    icon={Tags}
                    tone="violet"
                    hint={`${warehouses.length} gudang`}
                />
            </KpiGrid>

            <div hidden={activeTab !== 'items'}>
                <FilterCard
                    title="Filter Barang"
                    description="Saring data barang pada tab Data Barang."
                    summary={`${filteredItems.length} dari ${items.length} barang`}
                    chips={itemChips}
                    emptyText="Menampilkan semua barang yang terdaftar."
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
                            placeholder="Cari SKU atau nama barang…"
                        />
                        <FilterSelect
                            label="Filter kategori barang"
                            value={categoryFilter}
                            onChange={setCategoryFilter}
                            allLabel="Semua kategori"
                            options={categories.map((category) => ({
                                value: category.name,
                                label: category.name,
                            }))}
                        />
                        <FilterSelect
                            label="Filter status barang"
                            value={activeFilter}
                            onChange={setActiveFilter}
                            allLabel="Semua status"
                            options={[
                                { value: '1', label: 'Aktif' },
                                { value: '0', label: 'Nonaktif' },
                            ]}
                        />
                        <label className="flex items-center gap-2 px-2 text-xs">
                            <input
                                type="checkbox"
                                checked={variantOnly}
                                onChange={(event) =>
                                    setVariantOnly(event.target.checked)
                                }
                            />
                            Hanya varian
                        </label>
                    </FilterBar>
                </FilterCard>
            </div>

            <div className="flex flex-col gap-5">
                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'categories'}
                >
                    <SectionHeader
                        title="Kategori"
                        description="Pengelompokan barang untuk laporan stok."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {categories.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openCategoryForm}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Kategori
                                </button>
                            </>
                        }
                    />

                    {categories.length === 0 ? (
                        <EmptyState
                            icon={Tags}
                            title="Belum ada kategori"
                            description="Tambahkan kategori pertama lewat tombol Tambah Kategori."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((category) => (
                                        <tr key={category.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {category.code}
                                            </td>
                                            <td>{category.name}</td>
                                            <td className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            editCategory(
                                                                category,
                                                            )
                                                        }
                                                    >
                                                        Ubah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            setDeleteTarget({
                                                                kind: 'category',
                                                                id: category.id,
                                                                name: category.name,
                                                            })
                                                        }
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'warehouses'}
                >
                    <SectionHeader
                        title="Gudang"
                        description="Lokasi penyimpanan beserta jenisnya."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {warehouses.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openWarehouseForm}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Gudang
                                </button>
                            </>
                        }
                    />

                    {warehouses.length === 0 ? (
                        <EmptyState
                            icon={WarehouseIcon}
                            title="Belum ada gudang"
                            description="Tambahkan gudang agar stok bisa disimpan per lokasi."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Jenis</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {warehouses.map((warehouse) => (
                                        <tr key={warehouse.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {warehouse.code}
                                            </td>
                                            <td>{warehouse.name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {warehouseTypeLabel(
                                                        warehouse.warehouse_type,
                                                    )}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            editWarehouse(
                                                                warehouse,
                                                            )
                                                        }
                                                    >
                                                        Ubah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            setDeleteTarget({
                                                                kind: 'warehouse',
                                                                id: warehouse.id,
                                                                name: warehouse.name,
                                                            })
                                                        }
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'units'}
                >
                    <SectionHeader
                        title="Satuan Barang"
                        description="Satuan tambahan dan rasio konversinya."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredUnitCount} satuan
                                </span>
                                {items.length > 0 && (
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={openUnitForm}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Tambah Satuan
                                    </button>
                                )}
                            </>
                        }
                    />

                    {filteredItems.length === 0 ? (
                        <EmptyState
                            icon={Ruler}
                            title="Belum ada barang"
                            description="Satuan hanya bisa ditambahkan setelah ada data barang."
                        />
                    ) : filteredUnitCount === 0 ? (
                        <EmptyState
                            icon={Ruler}
                            title="Belum ada satuan tambahan"
                            description="Tambahkan satuan lewat tombol Tambah Satuan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Barang</th>
                                        <th scope="col">Satuan</th>
                                        <th scope="col" className="text-right">
                                            Rasio
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {unitPagination.paged.map(
                                        ({ item, unit }) => (
                                            <tr key={`${item.id}-${unit.id}`}>
                                                <td className="t-strong font-medium">
                                                    {item.sku} · {item.name}
                                                </td>
                                                <td>
                                                    <span className="chip chip-neutral">
                                                        {unit.unit_name}
                                                    </span>
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {unit.conversion_ratio}
                                                </td>
                                                <td className="text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-xs"
                                                            onClick={() =>
                                                                editUnit(
                                                                    item.id,
                                                                    unit,
                                                                )
                                                            }
                                                        >
                                                            Ubah
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-xs"
                                                            onClick={() =>
                                                                setDeleteTarget(
                                                                    {
                                                                        kind: 'unit',
                                                                        id: unit.id,
                                                                        itemId: item.id,
                                                                        name: unit.unit_name,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={unitPagination.page}
                        pageCount={unitPagination.pageCount}
                        total={unitPagination.total}
                        perPage={unitPagination.perPage}
                        start={unitPagination.start}
                        onPageChange={unitPagination.setPage}
                        onPerPageChange={unitPagination.setPerPage}
                        label="satuan"
                    />
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'items'}
                >
                    <SectionHeader
                        title="Data Barang"
                        description={`${filteredItems.length} dari ${items.length} barang beserta satuan dan harga acuan.`}
                        action={
                            <span className="chip chip-neutral">
                                {filteredItems.length} barang
                            </span>
                        }
                    />

                    {filteredItems.length === 0 ? (
                        <EmptyState
                            icon={Boxes}
                            title="Belum ada barang"
                            description="Data barang dibuat dari transaksi pembelian atau penerimaan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">SKU</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Kategori</th>
                                        <th scope="col">Satuan</th>
                                        <th scope="col" className="text-right">
                                            Harga acuan
                                        </th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {itemPagination.paged.map((item) => (
                                        <tr
                                            key={item.id}
                                            className={
                                                editing?.id === item.id
                                                    ? 'is-selected'
                                                    : undefined
                                            }
                                        >
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {item.sku}
                                            </td>
                                            <td>
                                                <span className="t-strong font-medium">
                                                    {item.name}
                                                </span>
                                                <span className="t-muted block text-[11px]">
                                                    Satuan dasar{' '}
                                                    {item.base_unit}
                                                </span>
                                            </td>
                                            <td>{item.category?.name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {item.units.length} satuan
                                                </span>
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(
                                                    item.last_purchase_price,
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        item.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {item.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    aria-label={`Ubah ${item.name}`}
                                                    onClick={() =>
                                                        startEdit(item)
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs text-[var(--bad)]"
                                                    aria-label={`Hapus ${item.name}`}
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            kind: 'item',
                                                            id: item.id,
                                                            name: item.name,
                                                        })
                                                    }
                                                >
                                                    Hapus
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={itemPagination.page}
                        pageCount={itemPagination.pageCount}
                        total={itemPagination.total}
                        perPage={itemPagination.perPage}
                        start={itemPagination.start}
                        onPageChange={itemPagination.setPage}
                        onPerPageChange={itemPagination.setPerPage}
                        label="barang"
                    />
                </section>
            </div>

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Hapus data master?"
                description={
                    deleteTarget
                        ? `${deleteTarget.name} akan dihapus permanen bila tidak sedang dipakai.`
                        : undefined
                }
                confirmLabel="Hapus"
                tone="danger"
                onConfirm={deleteRecord}
                onClose={() => setDeleteTarget(null)}
            >
                <p className="t-muted text-xs">
                    Penghapusan ditolak otomatis bila data masih memiliki relasi
                    stok atau barang.
                </p>
            </ConfirmDialog>

            <FormDialog
                open={categoryOpen}
                title={editingCategory ? 'Ubah Kategori' : 'Tambah Kategori'}
                description="Pengelompokan barang untuk laporan stok."
                submitLabel="Tambah Kategori"
                processing={categoryForm.processing}
                onClose={closeCategoryForm}
                onSubmit={submitCategory}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kode kategori"
                        htmlFor="category-code"
                        error={categoryForm.errors.code}
                    >
                        <input
                            id="category-code"
                            className="input"
                            placeholder="cth. KAIN"
                            value={categoryForm.data.code}
                            onChange={(e) =>
                                categoryForm.setData('code', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nama kategori"
                        htmlFor="category-name"
                        error={categoryForm.errors.name}
                    >
                        <input
                            id="category-name"
                            className="input"
                            placeholder="cth. Bahan Kain"
                            value={categoryForm.data.name}
                            onChange={(e) =>
                                categoryForm.setData('name', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Deskripsi"
                        htmlFor="category-description"
                        error={categoryForm.errors.description}
                        className="sm:col-span-2"
                    >
                        <textarea
                            id="category-description"
                            rows={2}
                            className="input"
                            value={categoryForm.data.description}
                            onChange={(e) =>
                                categoryForm.setData(
                                    'description',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <FormDialog
                open={warehouseOpen}
                title={editingWarehouse ? 'Ubah Gudang' : 'Tambah Gudang'}
                description="Lokasi penyimpanan beserta jenisnya."
                submitLabel="Tambah Gudang"
                processing={warehouseForm.processing}
                onClose={closeWarehouseForm}
                onSubmit={submitWarehouse}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kode gudang"
                        htmlFor="warehouse-code"
                        error={warehouseForm.errors.code}
                    >
                        <input
                            id="warehouse-code"
                            className="input"
                            placeholder="cth. GDG-01"
                            value={warehouseForm.data.code}
                            onChange={(e) =>
                                warehouseForm.setData('code', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nama gudang"
                        htmlFor="warehouse-name"
                        error={warehouseForm.errors.name}
                    >
                        <input
                            id="warehouse-name"
                            className="input"
                            placeholder="cth. Gudang Kain Utama"
                            value={warehouseForm.data.name}
                            onChange={(e) =>
                                warehouseForm.setData('name', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Jenis gudang"
                        htmlFor="warehouse-type"
                        error={warehouseForm.errors.warehouse_type}
                    >
                        <select
                            id="warehouse-type"
                            className="select"
                            value={warehouseForm.data.warehouse_type}
                            onChange={(e) =>
                                warehouseForm.setData(
                                    'warehouse_type',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="KAIN">Kain</option>
                            <option value="AKSESORIS">Aksesoris</option>
                            <option value="BARANG_JADI">Barang Jadi</option>
                        </select>
                    </Field>
                    <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={warehouseForm.data.is_active}
                            onChange={(e) =>
                                warehouseForm.setData(
                                    'is_active',
                                    e.target.checked,
                                )
                            }
                        />
                        Gudang aktif
                    </label>
                </div>
            </FormDialog>

            <FormDialog
                open={unitOpen}
                title={
                    editingUnit ? 'Ubah Satuan Barang' : 'Tambah Satuan Barang'
                }
                description="Satuan tambahan dan rasio konversinya."
                submitLabel="Simpan Satuan"
                processing={unitForm.processing}
                onClose={closeUnitForm}
                onSubmit={submitUnit}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Barang"
                        htmlFor="unit-item"
                        className="sm:col-span-2"
                        error={unitForm.errors.item_id}
                    >
                        <select
                            id="unit-item"
                            className="select"
                            value={unitForm.data.item_id}
                            onChange={(e) =>
                                unitForm.setData('item_id', e.target.value)
                            }
                        >
                            {items.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.sku} · {item.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label="Nama satuan"
                        htmlFor="unit-name"
                        error={unitForm.errors.unit_name}
                    >
                        <input
                            id="unit-name"
                            className="input"
                            placeholder="cth. Gulung"
                            value={unitForm.data.unit_name}
                            onChange={(e) =>
                                unitForm.setData('unit_name', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Rasio konversi"
                        htmlFor="unit-ratio"
                        hint="1 satuan = sekian satuan dasar."
                        error={unitForm.errors.conversion_ratio}
                    >
                        <input
                            id="unit-ratio"
                            className="input"
                            type="number"
                            step="0.0001"
                            placeholder="cth. 50"
                            value={unitForm.data.conversion_ratio}
                            onChange={(e) =>
                                unitForm.setData(
                                    'conversion_ratio',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={unitForm.data.is_purchase_unit}
                            onChange={(e) =>
                                unitForm.setData(
                                    'is_purchase_unit',
                                    e.target.checked,
                                )
                            }
                        />
                        Satuan beli (dipakai di PO)
                    </label>
                </div>
            </FormDialog>

            <FormDialog
                open={itemOpen && editing !== null}
                title={editing ? `Ubah ${editing.sku}` : 'Ubah Barang'}
                description="Perbarui atribut barang terpilih."
                submitLabel="Simpan Barang"
                processing={itemForm.processing}
                onClose={closeItemForm}
                onSubmit={submitItem}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Nama barang"
                        htmlFor="item-name"
                        className="sm:col-span-2"
                        error={itemForm.errors.name}
                    >
                        <input
                            id="item-name"
                            className="input"
                            value={itemForm.data.name}
                            onChange={(e) =>
                                itemForm.setData('name', e.target.value)
                            }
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
                                itemForm.setData('category_id', e.target.value)
                            }
                        >
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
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
                                itemForm.setData('base_unit', e.target.value)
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
                        label="Harga beli terakhir"
                        htmlFor="item-price"
                        error={itemForm.errors.last_purchase_price}
                    >
                        <input
                            id="item-price"
                            className="input"
                            type="number"
                            step="0.01"
                            placeholder="cth. 45000"
                            value={itemForm.data.last_purchase_price}
                            onChange={(e) =>
                                itemForm.setData(
                                    'last_purchase_price',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Reorder point"
                        htmlFor="item-reorder"
                        error={itemForm.errors.reorder_point}
                    >
                        <input
                            id="item-reorder"
                            className="input"
                            type="number"
                            step="0.01"
                            placeholder="cth. 100"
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
                                itemForm.setData('sale_price', e.target.value)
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
                            {items
                                .filter((item) => item.id !== editing?.id)
                                .map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.sku} · {item.name}
                                    </option>
                                ))}
                        </select>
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
                    <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={itemForm.data.is_active}
                            onChange={(e) =>
                                itemForm.setData('is_active', e.target.checked)
                            }
                        />
                        Barang aktif
                    </label>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
