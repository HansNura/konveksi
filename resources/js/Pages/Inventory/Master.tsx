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
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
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
    Info,
    Layers,
    Lock,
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
    const [itemClientError, setItemClientError] = useState<string | null>(null);
    const [deactivateAcknowledged, setDeactivateAcknowledged] = useState(false);
    const [categoryClientError, setCategoryClientError] = useState<
        string | null
    >(null);
    const [warehouseClientError, setWarehouseClientError] = useState<
        string | null
    >(null);
    const [unitClientError, setUnitClientError] = useState<string | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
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
        if (categoryForm.processing) return;

        setCategoryOpen(false);
        setEditingCategory(null);
        setCategoryClientError(null);
        categoryForm.clearErrors();
        categoryForm.reset();
    };
    const closeWarehouseForm = () => {
        if (warehouseForm.processing) return;

        setWarehouseOpen(false);
        setEditingWarehouse(null);
        setWarehouseClientError(null);
        warehouseForm.clearErrors();
        warehouseForm.reset();
    };
    const closeUnitForm = () => {
        if (unitForm.processing) return;

        setUnitOpen(false);
        setEditingUnit(null);
        setUnitClientError(null);
        unitForm.clearErrors();
        unitForm.reset();
    };
    const closeItemForm = () => {
        if (itemForm.processing) return;

        setItemOpen(false);
        setEditing(null);
        setItemClientError(null);
        setDeactivateAcknowledged(false);
        itemForm.clearErrors();
        itemForm.reset();
    };

    const openCategoryForm = () => {
        setEditingCategory(null);
        setCategoryClientError(null);
        categoryForm.clearErrors();
        categoryForm.reset();
        setCategoryOpen(true);
    };
    const openWarehouseForm = () => {
        setEditingWarehouse(null);
        setWarehouseClientError(null);
        warehouseForm.clearErrors();
        warehouseForm.reset();
        setWarehouseOpen(true);
    };
    const openUnitForm = () => {
        setEditingUnit(null);
        setUnitClientError(null);
        unitForm.clearErrors();
        unitForm.reset();
        setUnitOpen(true);
    };

    const editCategory = (category: Category) => {
        setEditingCategory(category);
        setCategoryClientError(null);
        categoryForm.clearErrors();
        categoryForm.setData({
            code: category.code,
            name: category.name,
            description: category.description ?? '',
        });
        setCategoryOpen(true);
    };

    const editWarehouse = (warehouse: Warehouse) => {
        setEditingWarehouse(warehouse);
        setWarehouseClientError(null);
        warehouseForm.clearErrors();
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
        setUnitClientError(null);
        unitForm.clearErrors();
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

        if (!categoryForm.data.code.trim()) {
            setCategoryClientError('Kode kategori wajib diisi, misalnya KAIN.');

            return;
        }

        if (!categoryForm.data.name.trim()) {
            setCategoryClientError(
                'Nama kategori wajib diisi agar mudah dipilih saat menambah barang.',
            );

            return;
        }

        setCategoryClientError(null);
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

        if (!warehouseForm.data.code.trim()) {
            setWarehouseClientError(
                'Kode gudang wajib diisi, misalnya GDG-01.',
            );

            return;
        }

        if (!warehouseForm.data.name.trim()) {
            setWarehouseClientError(
                'Nama gudang wajib diisi agar staf mengenali lokasinya.',
            );

            return;
        }

        if (!warehouseForm.data.warehouse_type) {
            setWarehouseClientError('Pilih jenis gudang terlebih dahulu.');

            return;
        }

        setWarehouseClientError(null);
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

        if (!unitForm.data.item_id) {
            setUnitClientError(
                'Pilih barang terlebih dahulu; satuan selalu menempel pada satu barang.',
            );

            return;
        }

        if (!unitForm.data.unit_name.trim()) {
            setUnitClientError('Nama satuan wajib diisi, misalnya Gulung.');

            return;
        }

        if (!(Number(unitForm.data.conversion_ratio) > 0)) {
            setUnitClientError(
                'Rasio konversi harus lebih dari 0 agar qty bisa dihitung.',
            );

            return;
        }

        setUnitClientError(null);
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

        const options = {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setDeleteProcessing(true),
            onError: (errors: Record<string, string>) => {
                const [message] = Object.values(errors);

                setDeleteError(
                    message ??
                        'Data tidak dapat dihapus. Periksa relasi yang masih memakainya.',
                );
            },
            onSuccess: () => {
                setDeleteError(null);
                setDeleteTarget(null);
            },
            onFinish: () => setDeleteProcessing(false),
        };

        if (deleteTarget.kind === 'category') {
            router.delete(
                route('inventory.categories.destroy', deleteTarget.id),
                options,
            );
        } else if (deleteTarget.kind === 'warehouse') {
            router.delete(
                route('inventory.warehouses.destroy', deleteTarget.id),
                options,
            );
        } else if (deleteTarget.kind === 'item') {
            router.delete(
                route('inventory.items.destroy', deleteTarget.id),
                options,
            );
        } else {
            router.delete(
                route('inventory.items.units.destroy', {
                    item: deleteTarget.itemId,
                    unit: deleteTarget.id,
                }),
                options,
            );
        }
    };
    const openDelete = (target: {
        kind: 'category' | 'warehouse' | 'unit' | 'item';
        id: number;
        itemId?: number;
        name: string;
    }) => {
        setDeleteError(null);
        setDeleteTarget(target);
    };
    const startEdit = (item: Item) => {
        setEditing(item);
        setItemClientError(null);
        setDeactivateAcknowledged(false);
        itemForm.clearErrors();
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
    const deactivating =
        editing?.is_active === true && !itemForm.data.is_active;
    const deactivationBlocked = deactivating && !deactivateAcknowledged;

    const submitItem = (event: FormEvent) => {
        event.preventDefault();
        if (!editing) return;

        if (!itemForm.data.name.trim()) {
            setItemClientError(
                'Nama barang wajib diisi agar tetap mudah dicari di tabel stok.',
            );

            return;
        }

        if (!itemForm.data.category_id) {
            setItemClientError('Pilih kategori barang terlebih dahulu.');

            return;
        }

        if (itemForm.data.last_purchase_price.trim() === '') {
            setItemClientError(
                'Harga beli terakhir wajib diisi. Isi 0 bila harga belum diketahui.',
            );

            return;
        }

        if (Number(itemForm.data.last_purchase_price) < 0) {
            setItemClientError('Harga beli terakhir tidak boleh negatif.');

            return;
        }

        if (
            itemForm.data.sale_price.trim() !== '' &&
            Number(itemForm.data.sale_price) < 0
        ) {
            setItemClientError('Harga jual tidak boleh negatif.');

            return;
        }

        if (
            itemForm.data.reorder_point.trim() !== '' &&
            Number(itemForm.data.reorder_point) < 0
        ) {
            setItemClientError('Reorder point tidak boleh negatif.');

            return;
        }

        if (deactivationBlocked) {
            setItemClientError(
                'Centang konfirmasi nonaktifkan barang sebelum menyimpan.',
            );

            return;
        }

        setItemClientError(null);
        itemForm.put(route('inventory.items.update', editing.id), {
            onSuccess: () => {
                setEditing(null);
                setItemOpen(false);
                setDeactivateAcknowledged(false);
                itemForm.reset();
            },
        });
    };

    const deleteKindLabel = (
        kind: 'category' | 'warehouse' | 'unit' | 'item',
    ): string => {
        if (kind === 'category') return 'Kategori';
        if (kind === 'warehouse') return 'Gudang';
        if (kind === 'unit') return 'Satuan';

        return 'Barang';
    };
    const deleteRejectionHint =
        deleteTarget?.kind === 'category'
            ? 'Kategori ditolak dihapus selama masih dipakai barang.'
            : deleteTarget?.kind === 'warehouse'
              ? 'Gudang ditolak dihapus selama masih menyimpan stok.'
              : deleteTarget?.kind === 'unit'
                ? 'Satuan dihapus dari barang terkait saja.'
                : 'Barang yang sudah punya stok atau ledger tidak bisa dihapus — nonaktifkan saja.';
    const unitTargetItem = items.find(
        (item) => String(item.id) === unitForm.data.item_id,
    );

    const categoryOptions = useMemo(
        () =>
            categories.map((category) => ({
                value: String(category.id),
                label: category.name,
                meta: category.code,
            })),
        [categories],
    );
    const categoryFilterOptions = useMemo(
        () => [
            { value: '', label: 'Semua kategori' },
            ...categories.map((category) => ({
                value: category.name,
                label: category.name,
                meta: category.code,
            })),
        ],
        [categories],
    );
    const itemOptions = useMemo(
        () =>
            items.map((item) => ({
                value: String(item.id),
                label: item.name,
                description: `Kategori ${item.category?.name ?? 'tanpa kategori'} · satuan dasar ${item.base_unit}`,
                meta: item.sku,
            })),
        [items],
    );
    const parentItemOptions = useMemo(
        () => [
            { value: '', label: '— bukan varian —' },
            ...items
                .filter((item) => item.id !== editing?.id)
                .map((item) => ({
                    value: String(item.id),
                    label: item.name,
                    description: `Kategori ${item.category?.name ?? 'tanpa kategori'} · satuan dasar ${item.base_unit}`,
                    meta: item.sku,
                })),
        ],
        [items, editing],
    );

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
                        <label
                            className="sr-only"
                            htmlFor="master-category-filter"
                        >
                            Filter kategori barang
                        </label>
                        <SearchableSelect
                            id="master-category-filter"
                            value={categoryFilter}
                            onChange={setCategoryFilter}
                            placeholder="Semua kategori"
                            searchPlaceholder="Cari kategori barang…"
                            emptyMessage="Kategori tidak ditemukan"
                            options={categoryFilterOptions}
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
                                                        aria-label={`Hapus kategori ${category.name}`}
                                                        onClick={() =>
                                                            openDelete({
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
                                                        aria-label={`Hapus gudang ${warehouse.name}`}
                                                        onClick={() =>
                                                            openDelete({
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
                                                            aria-label={`Hapus satuan ${unit.unit_name} pada ${item.name}`}
                                                            onClick={() =>
                                                                openDelete({
                                                                    kind: 'unit',
                                                                    id: unit.id,
                                                                    itemId: item.id,
                                                                    name: unit.unit_name,
                                                                })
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
                                                        openDelete({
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
                title={`Hapus ${deleteTarget ? deleteKindLabel(deleteTarget.kind) : 'data'}?`}
                description={
                    deleteTarget
                        ? `${deleteKindLabel(deleteTarget.kind)} “${deleteTarget.name}” akan dihapus permanen bila tidak sedang dipakai.`
                        : undefined
                }
                confirmLabel="Hapus Data"
                tone="danger"
                processing={deleteProcessing}
                onConfirm={deleteRecord}
                onClose={() => {
                    if (deleteProcessing) return;

                    setDeleteTarget(null);
                    setDeleteError(null);
                }}
            >
                <p className="t-muted text-xs">{deleteRejectionHint}</p>
                <p className="t-muted mt-1 text-xs">
                    Tindakan ini tidak dapat dibatalkan. Untuk data yang masih
                    dipakai, gunakan status nonaktif agar jejak stok tetap utuh.
                </p>
                <FormErrorSummary
                    errors={deleteError}
                    title="Data belum dapat dihapus"
                    description="Perbaiki relasi di atas, atau nonaktifkan data ini."
                    className="mt-3"
                />
            </ConfirmDialog>

            <FormDialog
                open={categoryOpen}
                title={
                    editingCategory
                        ? `Form Ubah Kategori ${editingCategory.code}`
                        : 'Form Tambah Kategori'
                }
                description={
                    editingCategory
                        ? 'Perbarui nama atau deskripsi kategori. Kode dipakai di laporan dan filter stok.'
                        : 'Buat pengelompokan barang agar laporan stok lebih mudah dibaca.'
                }
                submitLabel={
                    editingCategory ? 'Simpan Perubahan' : 'Tambah Kategori'
                }
                processing={categoryForm.processing}
                onClose={closeCategoryForm}
                onSubmit={submitCategory}
                footerNote={
                    editingCategory
                        ? `Kategori aktif: ${editingCategory.code} · ${editingCategory.name}`
                        : 'Kategori baru langsung bisa dipilih saat menambah barang.'
                }
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={categoryClientError ?? categoryForm.errors}
                        title="Kategori belum dapat disimpan"
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Kode kategori"
                            htmlFor="category-code"
                            required
                            hint="Singkatan unik, dipakai sebagai penanda di laporan."
                            error={categoryForm.errors.code}
                        >
                            <input
                                id="category-code"
                                className="input"
                                maxLength={30}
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
                            required
                            hint="Nama ini muncul di filter dan form barang."
                            error={categoryForm.errors.name}
                        >
                            <input
                                id="category-name"
                                className="input"
                                maxLength={100}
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
                            optional
                            className="sm:col-span-2"
                            hint="Jelaskan isi kategori agar staf baru tidak salah pilih."
                            error={categoryForm.errors.description}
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
                                placeholder="cth. Kain rajut, katun, dan bahan baku utama produksi."
                            />
                        </Field>
                    </div>
                </div>
            </FormDialog>

            <FormDialog
                open={warehouseOpen}
                title={
                    editingWarehouse
                        ? `Form Ubah Gudang ${editingWarehouse.code}`
                        : 'Form Tambah Gudang'
                }
                description={
                    editingWarehouse
                        ? 'Perbarui identitas gudang. Jenis gudang menentukan barang yang biasa disimpan.'
                        : 'Tentukan lokasi penyimpanan beserta jenis barang yang disimpan di dalamnya.'
                }
                submitLabel={
                    editingWarehouse ? 'Simpan Perubahan' : 'Tambah Gudang'
                }
                processing={warehouseForm.processing}
                onClose={closeWarehouseForm}
                onSubmit={submitWarehouse}
                footerNote={
                    editingWarehouse
                        ? `Gudang aktif: ${editingWarehouse.code} · ${editingWarehouse.name}`
                        : 'Gudang baru langsung muncul di filter stok dan form transfer.'
                }
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={warehouseClientError ?? warehouseForm.errors}
                        title="Gudang belum dapat disimpan"
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Kode gudang"
                            htmlFor="warehouse-code"
                            required
                            hint="Kode unik, maksimal 20 karakter."
                            error={warehouseForm.errors.code}
                        >
                            <input
                                id="warehouse-code"
                                className="input"
                                maxLength={20}
                                placeholder="cth. GDG-01"
                                value={warehouseForm.data.code}
                                onChange={(e) =>
                                    warehouseForm.setData(
                                        'code',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Nama gudang"
                            htmlFor="warehouse-name"
                            required
                            hint="Nama yang dikenali staf di lapangan."
                            error={warehouseForm.errors.name}
                        >
                            <input
                                id="warehouse-name"
                                className="input"
                                maxLength={100}
                                placeholder="cth. Gudang Kain Utama"
                                value={warehouseForm.data.name}
                                onChange={(e) =>
                                    warehouseForm.setData(
                                        'name',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Jenis gudang"
                            htmlFor="warehouse-type"
                            required
                            hint="Menentukan kelompok barang yang disimpan."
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
                        <div className="sm:col-span-1">
                            <span className="label block">Status gudang</span>
                            <label
                                htmlFor="warehouse-active"
                                className="t-body flex h-[42px] items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs"
                            >
                                <input
                                    id="warehouse-active"
                                    type="checkbox"
                                    checked={warehouseForm.data.is_active}
                                    onChange={(e) =>
                                        warehouseForm.setData(
                                            'is_active',
                                            e.target.checked,
                                        )
                                    }
                                />
                                Gudang aktif dipakai transaksi
                            </label>
                            <p className="t-muted mt-1 text-[11px]">
                                Gudang nonaktif tidak dipakai transaksi baru;
                                stok lama tetap tersimpan.
                            </p>
                        </div>
                    </div>
                </div>
            </FormDialog>

            <FormDialog
                open={unitOpen}
                title={
                    editingUnit
                        ? 'Form Ubah Satuan Barang'
                        : 'Form Tambah Satuan Barang'
                }
                description="Tetapkan satuan tambahan beserta rasio konversinya terhadap satuan dasar barang."
                submitLabel={editingUnit ? 'Simpan Perubahan' : 'Tambah Satuan'}
                processing={unitForm.processing}
                onClose={closeUnitForm}
                onSubmit={submitUnit}
                footerNote={
                    unitTargetItem
                        ? `${unitTargetItem.sku} · satuan dasar ${unitTargetItem.base_unit} · 1 ${
                              unitForm.data.unit_name.trim() || 'satuan'
                          } = ${unitForm.data.conversion_ratio || '0'} ${unitTargetItem.base_unit}`
                        : 'Pilih barang agar rasio konversi bisa dihitung.'
                }
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={unitClientError ?? unitForm.errors}
                        title="Satuan belum dapat disimpan"
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Barang"
                            htmlFor="unit-item"
                            required
                            className="sm:col-span-2"
                            hint="Satuan selalu menempel pada satu barang."
                            error={unitForm.errors.item_id}
                        >
                            <SearchableSelect
                                id="unit-item"
                                value={unitForm.data.item_id}
                                onChange={(value) =>
                                    unitForm.setData('item_id', value)
                                }
                                options={itemOptions}
                                placeholder="Pilih barang"
                                searchPlaceholder="Cari SKU atau nama barang…"
                                emptyMessage="Barang tidak ditemukan"
                                clearable={false}
                                invalid={!!unitForm.errors.item_id}
                                describedBy={
                                    unitForm.errors.item_id
                                        ? 'unit-item-error'
                                        : undefined
                                }
                            />
                        </Field>
                        <Field
                            label="Nama satuan"
                            htmlFor="unit-name"
                            required
                            hint="Maksimal 30 karakter, mis. Gulung atau Ball."
                            error={unitForm.errors.unit_name}
                        >
                            <input
                                id="unit-name"
                                className="input"
                                maxLength={30}
                                placeholder="cth. Gulung"
                                value={unitForm.data.unit_name}
                                onChange={(e) =>
                                    unitForm.setData(
                                        'unit_name',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Rasio konversi"
                            htmlFor="unit-ratio"
                            required
                            hint={`1 satuan ini = berapa ${unitTargetItem?.base_unit ?? 'satuan dasar'}?`}
                            error={unitForm.errors.conversion_ratio}
                        >
                            <input
                                id="unit-ratio"
                                className="input num"
                                type="number"
                                min="0.0001"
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
                        <div className="sm:col-span-2">
                            <span className="label block">
                                Pemakaian satuan
                            </span>
                            <label
                                htmlFor="unit-purchase"
                                className="t-body flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs"
                            >
                                <input
                                    id="unit-purchase"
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
                            <p className="t-muted mt-1 text-[11px]">
                                Satuan beli dipakai sebagai default qty saat
                                membuat purchase order.
                            </p>
                        </div>
                    </div>
                </div>
            </FormDialog>

            <FormDialog
                open={itemOpen && editing !== null}
                size="form"
                title={
                    editing ? `Form Ubah Barang ${editing.sku}` : 'Ubah Barang'
                }
                description="Koreksi data master barang. SKU dan satuan dasar terkunci karena sudah dipakai transaksi stok."
                submitLabel="Simpan Perubahan"
                processing={itemForm.processing}
                onClose={closeItemForm}
                onSubmit={submitItem}
                headerExtra={
                    <div className="hidden items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <Boxes className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                SKU
                            </span>
                            <span className="t-strong num block font-mono text-xs font-bold">
                                {editing?.sku ?? '-'}
                            </span>
                        </span>
                        <span
                            className="h-6 w-px"
                            style={{ background: 'var(--border)' }}
                            aria-hidden="true"
                        />
                        <span className="min-w-0">
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Nama
                            </span>
                            <span className="t-strong block max-w-[9rem] truncate text-xs font-bold">
                                {editing?.name ?? '-'}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        Barang aktif:{' '}
                        <strong className="t-strong">
                            {editing?.name ?? '-'}
                        </strong>
                        {editing ? ` (${editing.sku})` : ''}
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={itemClientError ?? itemForm.errors}
                        title="Barang belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Empat langkah koreksi. Bagian bertanda * wajib diisi, sedangkan SKU dan satuan dasar terkunci."
                        steps={[
                            {
                                title: 'Periksa identitas barang',
                                description:
                                    'SKU terkunci; hanya nama dan kategori yang bisa diubah.',
                            },
                            {
                                title: 'Sesuaikan varian & atribut',
                                description:
                                    'Atribut membantu pencarian dan pemisahan lot di gudang.',
                            },
                            {
                                title: 'Perbarui harga & reorder',
                                description:
                                    'Harga acuan mengubah nilai stok berikutnya, bukan nilai yang sudah tercatat.',
                            },
                            {
                                title: 'Tinjau satuan & status',
                                description:
                                    'Nonaktifkan barang hanya bila sudah tidak dipakai transaksi baru.',
                            },
                        ]}
                        note="Perubahan di sini tidak mengubah qty stok maupun ledger yang sudah tercatat. Saldo hanya berubah lewat penerimaan, transfer, produksi, opname, atau void."
                    />

                    <FormSection
                        step={1}
                        title="Identitas Barang"
                        description="SKU terkunci dari data awal; nama dan kategori boleh dikoreksi."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="SKU"
                                locked
                                className="md:col-span-4"
                                hint="Dipakai di ledger, transfer, dan dokumen penerimaan."
                            >
                                <div className="flex h-[42px] items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3">
                                    <Lock
                                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]"
                                        aria-hidden="true"
                                    />
                                    <span className="num t-strong min-w-0 flex-1 truncate font-mono text-sm font-bold">
                                        {editing?.sku ?? '-'}
                                    </span>
                                </div>
                            </Field>
                            <Field
                                label="Nama barang"
                                htmlFor="item-name"
                                required
                                className="md:col-span-8"
                                hint="Nama yang ditampilkan pada tabel stok dan pencarian."
                                error={itemForm.errors.name}
                            >
                                <input
                                    id="item-name"
                                    className="input"
                                    maxLength={150}
                                    value={itemForm.data.name}
                                    onChange={(e) =>
                                        itemForm.setData('name', e.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Kategori"
                                htmlFor="item-category"
                                required
                                className="md:col-span-4"
                                hint="Menentukan filter laporan dan pemisahan gudang."
                                error={itemForm.errors.category_id}
                            >
                                <SearchableSelect
                                    id="item-category"
                                    value={itemForm.data.category_id}
                                    onChange={(value) =>
                                        itemForm.setData('category_id', value)
                                    }
                                    options={categoryOptions}
                                    placeholder="Pilih kategori"
                                    searchPlaceholder="Cari kategori…"
                                    emptyMessage="Kategori tidak ditemukan"
                                    clearable={false}
                                    invalid={!!itemForm.errors.category_id}
                                    describedBy={
                                        itemForm.errors.category_id
                                            ? 'item-category-error'
                                            : undefined
                                    }
                                />
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Varian & Atribut"
                        description="Atribut membantu pencarian dan pemisahan lot di gudang."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Varian induk"
                                htmlFor="item-parent"
                                optional
                                className="md:col-span-6"
                                hint="Pilih induk bila barang ini hanya berbeda warna atau ukuran."
                                error={itemForm.errors.parent_item_id}
                            >
                                <SearchableSelect
                                    id="item-parent"
                                    value={itemForm.data.parent_item_id}
                                    onChange={(value) =>
                                        itemForm.setData(
                                            'parent_item_id',
                                            value,
                                        )
                                    }
                                    options={parentItemOptions}
                                    placeholder="Ketik atau pilih induk varian…"
                                    searchPlaceholder="Cari SKU atau nama barang…"
                                    emptyMessage="Barang tidak ditemukan"
                                    invalid={!!itemForm.errors.parent_item_id}
                                    describedBy={
                                        itemForm.errors.parent_item_id
                                            ? 'item-parent-error'
                                            : undefined
                                    }
                                />
                            </Field>
                            <Field
                                label="Warna"
                                htmlFor="item-color"
                                optional
                                className="md:col-span-3"
                                hint="Dipakai saat pencarian dan pemisahan lot."
                                error={itemForm.errors.color}
                            >
                                <input
                                    id="item-color"
                                    className="input"
                                    maxLength={50}
                                    placeholder="cth. Putih"
                                    value={itemForm.data.color}
                                    onChange={(e) =>
                                        itemForm.setData(
                                            'color',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Ukuran"
                                htmlFor="item-size"
                                optional
                                className="md:col-span-3"
                                hint="Maksimal 10 karakter, mis. M atau 2m."
                                error={itemForm.errors.size}
                            >
                                <input
                                    id="item-size"
                                    className="input"
                                    maxLength={10}
                                    placeholder="cth. M / 2m"
                                    value={itemForm.data.size}
                                    onChange={(e) =>
                                        itemForm.setData('size', e.target.value)
                                    }
                                />
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Harga & Reorder"
                        description="Harga acuan dipakai menghitung nilai stok berikutnya dan penanda stok menipis."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Harga beli terakhir"
                                htmlFor="item-price"
                                required
                                className="md:col-span-4"
                                hint="Harga per satuan dasar. Isi 0 bila belum ada pembelian."
                                error={itemForm.errors.last_purchase_price}
                            >
                                <input
                                    id="item-price"
                                    className="input num"
                                    type="number"
                                    min="0"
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
                                label="Harga jual"
                                htmlFor="item-sale-price"
                                optional
                                className="md:col-span-4"
                                hint="Acuan harga jual; kosongkan bila tidak dijual."
                                error={itemForm.errors.sale_price}
                            >
                                <input
                                    id="item-sale-price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="input num"
                                    placeholder="Kosongkan bila tidak dijual"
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
                                label="Reorder point"
                                htmlFor="item-reorder"
                                optional
                                className="md:col-span-4"
                                hint="Batas qty yang memunculkan penanda stok menipis."
                                error={itemForm.errors.reorder_point}
                            >
                                <input
                                    id="item-reorder"
                                    className="input num"
                                    type="number"
                                    min="0"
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
                        </div>
                    </FormSection>

                    <FormSection
                        step={4}
                        title="Satuan & Status"
                        description="Satuan dasar dan metode valuasi terkunci; status menentukan barang masih dipakai atau tidak."
                        accent
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Satuan dasar"
                                locked
                                className="md:col-span-4"
                                hint="Mengubah satuan dasar akan merusak konversi stok yang sudah ada."
                            >
                                <div className="flex h-[42px] items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3">
                                    <Ruler
                                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]"
                                        aria-hidden="true"
                                    />
                                    <span className="t-strong min-w-0 flex-1 truncate text-sm font-bold">
                                        {editing?.base_unit ?? '-'}
                                    </span>
                                    <span className="chip chip-neutral text-[10px]">
                                        {editing?.units.length ?? 0} satuan
                                    </span>
                                </div>
                            </Field>
                            <Field
                                label="Metode valuasi"
                                htmlFor="item-valuation"
                                locked
                                className="md:col-span-4"
                                hint="Sistem hanya memakai rata-rata bergerak agar nilai stok konsisten."
                            >
                                <select
                                    id="item-valuation"
                                    className="select"
                                    disabled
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
                            <div className="md:col-span-4">
                                <span className="label block">
                                    Status barang
                                </span>
                                <label
                                    htmlFor="item-active"
                                    className="t-body flex h-[42px] items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs"
                                >
                                    <input
                                        id="item-active"
                                        type="checkbox"
                                        checked={itemForm.data.is_active}
                                        onChange={(e) => {
                                            itemForm.setData(
                                                'is_active',
                                                e.target.checked,
                                            );

                                            if (e.target.checked) {
                                                setDeactivateAcknowledged(
                                                    false,
                                                );
                                            }
                                        }}
                                    />
                                    Barang aktif
                                </label>
                                <p className="t-muted mt-1 text-[11px]">
                                    Barang nonaktif tidak muncul di pilihan
                                    transaksi baru.
                                </p>
                            </div>
                        </div>

                        {deactivating && (
                            <div
                                className="mt-3 rounded-2xl border p-3"
                                style={{
                                    borderColor:
                                        'color-mix(in srgb, var(--warn) 35%, transparent)',
                                    background: 'var(--warn-bg)',
                                }}
                            >
                                <p
                                    className="flex items-start gap-2 text-[11px] font-semibold"
                                    style={{ color: 'var(--warn)' }}
                                >
                                    <Info
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    Barang akan dinonaktifkan, bukan dihapus.
                                </p>
                                <p className="t-muted mt-1 text-[11px] leading-relaxed">
                                    Stok dan riwayat ledger tetap tersimpan,
                                    tetapi barang tidak bisa dipilih pada
                                    penerimaan, transfer, atau produksi baru.
                                    Aktifkan kembali kapan saja bila masih
                                    dibutuhkan.
                                </p>
                                <label className="t-body mt-2 flex items-start gap-2 text-[11px]">
                                    <input
                                        type="checkbox"
                                        checked={deactivateAcknowledged}
                                        onChange={(e) =>
                                            setDeactivateAcknowledged(
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    Saya paham barang ini akan nonaktif dan
                                    tidak muncul di transaksi baru.
                                </label>
                            </div>
                        )}
                    </FormSection>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
