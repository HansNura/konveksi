import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Boxes,
    CheckCircle2,
    Coins,
    Eye,
    Info,
    Layers,
    Lock,
    Pencil,
    Plus,
    Ruler,
    Tags,
    Trash2,
    Wallet,
    Warehouse as WarehouseIcon,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    CategoryMasterDrawer,
    ItemMasterDrawer,
    UnitMasterDrawer,
    WarehouseMasterDrawer,
} from './Partials/MasterDetailDrawers';

type Category = {
    id: number;
    code: string;
    name: string;
    group_type: string;
    description?: string | null;
};
type Warehouse = {
    id: number;
    public_token?: string | null;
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
    public_token?: string | null;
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
    variants_count?: number;
    price_min?: number | null;
    price_max?: number | null;
    hpp_min?: number | null;
    hpp_max?: number | null;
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

const formatPriceRange = (min?: number | null, max?: number | null) => {
    if (min == null && max == null) return '—';
    if (min == null) return rupiah(max ?? 0);
    if (max == null || min === max) return rupiah(min);

    return `${rupiah(min)} – ${rupiah(max)}`;
};

export default function InventoryMaster({
    categories,
    warehouses,
    items,
    section,
    group,
}: {
    categories: Category[];
    warehouses: Warehouse[];
    items: Item[];
    section: 'items' | 'categories' | 'warehouses' | 'units';
    group?: {
        key: string;
        type: string;
        label: string;
        description: string;
    } | null;
}) {
    const activeTab = section;
    const isFinishedGroup = group?.type === 'BARANG_JADI';
    const sectionMeta = {
        items: {
            label: 'Data Barang',
            subtitle:
                'Kelola identitas barang, subkategori, varian, dan status.',
        },
        categories: {
            label: 'Kategori',
            subtitle:
                'Kelola pengelompokan barang untuk laporan dan filter stok.',
        },
        warehouses: {
            label: 'Gudang',
            subtitle: 'Kelola lokasi penyimpanan beserta jenis gudangnya.',
        },
        units: {
            label: 'Satuan',
            subtitle: 'Kelola satuan tambahan dan rasio konversi tiap barang.',
        },
    }[activeTab];
    const activeMeta =
        activeTab === 'items' && group
            ? {
                  label: group.label,
                  subtitle: `Data barang kategori ${group.label} · klik barang untuk mengelola varian, harga, dan kebutuhan bahan.`,
              }
            : sectionMeta;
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
    const [categoryQuery, setCategoryQuery] = useState('');
    const [categoryUsedOnly, setCategoryUsedOnly] = useState(false);
    const [categorySort, setCategorySort] = useState('');
    const [categoryDescriptionFilter, setCategoryDescriptionFilter] =
        useState('');
    const [categoryGroupFilter, setCategoryGroupFilter] = useState('');
    const [warehouseQuery, setWarehouseQuery] = useState('');
    const [warehouseTypeFilter, setWarehouseTypeFilter] = useState('');
    const [warehouseSort, setWarehouseSort] = useState('');
    const [warehouseActiveOnly, setWarehouseActiveOnly] = useState(false);
    const [unitQuery, setUnitQuery] = useState('');
    const [unitItemFilter, setUnitItemFilter] = useState('');
    const [unitNameFilter, setUnitNameFilter] = useState('');
    const [purchaseUnitOnly, setPurchaseUnitOnly] = useState(false);
    const [detailItem, setDetailItem] = useState<Item | null>(null);
    const [detailCategory, setDetailCategory] = useState<Category | null>(null);
    const [detailWarehouse, setDetailWarehouse] = useState<Warehouse | null>(
        null,
    );
    const [detailUnit, setDetailUnit] = useState<{
        item: Item;
        unit: ItemUnit;
    } | null>(null);
    const [openRowKey, setOpenRowKey] = useState<string | null>(null);

    const debouncedQuery = useDebouncedValue(query);
    const debouncedCategoryQuery = useDebouncedValue(categoryQuery);
    const debouncedWarehouseQuery = useDebouncedValue(warehouseQuery);
    const debouncedUnitQuery = useDebouncedValue(unitQuery);

    const filteredItems = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return items.filter((item) => {
            if (
                needle &&
                ![item.name, item.category?.name ?? ''].some((value) =>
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
            if (variantOnly && (item.variants_count ?? 0) === 0) return false;

            return true;
        });
    }, [items, debouncedQuery, categoryFilter, activeFilter, variantOnly]);
    const itemPagination = usePagination(filteredItems);

    const categoryRows = useMemo(
        () =>
            categories.map((category) => ({
                ...category,
                item_count: items.filter(
                    (item) => item.category_id === category.id,
                ).length,
            })),
        [categories, items],
    );
    const filteredCategories = useMemo(() => {
        const needle = debouncedCategoryQuery.trim().toLowerCase();

        const rows = categoryRows.filter((category) => {
            if (
                needle &&
                ![category.code, category.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (
                categoryGroupFilter &&
                category.group_type !== categoryGroupFilter
            ) {
                return false;
            }
            if (categoryUsedOnly && category.item_count <= 0) return false;
            if (
                categoryDescriptionFilter === 'with' &&
                !category.description?.trim()
            ) {
                return false;
            }
            if (
                categoryDescriptionFilter === 'without' &&
                category.description?.trim()
            ) {
                return false;
            }

            return true;
        });

        return [...rows].sort((a, b) => {
            if (categorySort === 'code') {
                return a.code.localeCompare(b.code);
            }
            if (categorySort === 'items_desc') {
                return (
                    b.item_count - a.item_count || a.name.localeCompare(b.name)
                );
            }

            return a.name.localeCompare(b.name);
        });
    }, [
        categoryRows,
        debouncedCategoryQuery,
        categoryUsedOnly,
        categoryDescriptionFilter,
        categoryGroupFilter,
        categorySort,
    ]);
    const categoryPagination = usePagination(filteredCategories);

    const filteredWarehouses = useMemo(() => {
        const needle = debouncedWarehouseQuery.trim().toLowerCase();

        const rows = warehouses.filter((warehouse) => {
            if (
                needle &&
                ![
                    warehouse.code,
                    warehouse.name,
                    warehouse.warehouse_type,
                ].some((value) => value.toLowerCase().includes(needle))
            ) {
                return false;
            }
            if (
                warehouseTypeFilter &&
                warehouse.warehouse_type !== warehouseTypeFilter
            ) {
                return false;
            }
            if (warehouseActiveOnly && !warehouse.is_active) return false;

            return true;
        });

        return [...rows].sort((a, b) => {
            if (warehouseSort === 'name') return a.name.localeCompare(b.name);
            if (warehouseSort === 'type') {
                return (
                    warehouseTypeLabel(a.warehouse_type).localeCompare(
                        warehouseTypeLabel(b.warehouse_type),
                    ) || a.code.localeCompare(b.code)
                );
            }

            return a.code.localeCompare(b.code);
        });
    }, [
        warehouses,
        debouncedWarehouseQuery,
        warehouseTypeFilter,
        warehouseSort,
        warehouseActiveOnly,
    ]);
    const warehousePagination = usePagination(filteredWarehouses);

    const allUnitRows = useMemo(
        () =>
            items.flatMap((item) => item.units.map((unit) => ({ item, unit }))),
        [items],
    );
    const filteredUnitRows = useMemo(() => {
        const needle = debouncedUnitQuery.trim().toLowerCase();

        return allUnitRows
            .filter(({ item, unit }) => {
                if (
                    needle &&
                    ![item.sku, item.name, unit.unit_name].some((value) =>
                        value.toLowerCase().includes(needle),
                    )
                ) {
                    return false;
                }
                if (unitItemFilter && String(item.id) !== unitItemFilter) {
                    return false;
                }
                if (unitNameFilter && unit.unit_name !== unitNameFilter) {
                    return false;
                }
                if (purchaseUnitOnly && !unit.is_purchase_unit) return false;

                return true;
            })
            .sort(
                (a, b) =>
                    a.item.name.localeCompare(b.item.name) ||
                    a.unit.unit_name.localeCompare(b.unit.unit_name),
            );
    }, [
        allUnitRows,
        debouncedUnitQuery,
        unitItemFilter,
        unitNameFilter,
        purchaseUnitOnly,
    ]);
    const unitPagination = usePagination(filteredUnitRows);
    const totalUnitCount = allUnitRows.length;
    const purchaseUnitCount = allUnitRows.filter(
        ({ unit }) => unit.is_purchase_unit,
    ).length;
    const itemsWithUnitCount = items.filter(
        (item) => item.units.length > 0,
    ).length;
    const activeItemCount = items.filter((item) => item.is_active).length;
    const variantCount = items.reduce(
        (total, item) => total + (item.variants_count ?? 0),
        0,
    );
    const overallPriceMin = items.reduce<number | null>(
        (min, item) =>
            item.price_min != null
                ? min === null
                    ? item.price_min
                    : Math.min(min, item.price_min)
                : min,
        null,
    );
    const overallPriceMax = items.reduce<number | null>(
        (max, item) =>
            item.price_max != null
                ? max === null
                    ? item.price_max
                    : Math.max(max, item.price_max)
                : max,
        null,
    );
    const overallHppMin = items.reduce<number | null>(
        (min, item) =>
            item.hpp_min != null
                ? min === null
                    ? item.hpp_min
                    : Math.min(min, item.hpp_min)
                : min,
        null,
    );
    const overallHppMax = items.reduce<number | null>(
        (max, item) =>
            item.hpp_max != null
                ? max === null
                    ? item.hpp_max
                    : Math.max(max, item.hpp_max)
                : max,
        null,
    );
    const noUnitCount = items.filter((item) => item.units.length === 0).length;
    const activeWarehouseCount = warehouses.filter(
        (warehouse) => warehouse.is_active,
    ).length;
    const inactiveWarehouseCount = warehouses.length - activeWarehouseCount;
    const usedCategoryCount = categoryRows.filter(
        (category) => category.item_count > 0,
    ).length;
    const emptyCategoryCount = categories.length - usedCategoryCount;
    const categoryChart = categoryRows
        .filter((category) => category.item_count > 0)
        .map((category) => ({
            label: category.code,
            fullLabel: category.name,
            values: [
                {
                    value: category.item_count,
                    kind: 'brand' as const,
                    name: 'Barang',
                },
            ],
        }));
    const unitChart = items
        .filter((item) => item.units.length > 0)
        .sort((a, b) => b.units.length - a.units.length)
        .slice(0, 8)
        .map((item) => ({
            label: item.sku,
            fullLabel: item.name,
            values: [
                {
                    value: item.units.length,
                    kind: 'brand' as const,
                    name: 'Satuan tambahan',
                },
            ],
        }));
    const activeAdvancedFilters = [categoryFilter, activeFilter].filter(
        Boolean,
    ).length;
    const activeCategoryAdvancedFilters = [
        categoryDescriptionFilter,
        categoryGroupFilter,
        categorySort,
    ].filter(Boolean).length;
    const activeWarehouseAdvancedFilters = [
        warehouseTypeFilter,
        warehouseSort,
    ].filter(Boolean).length;
    const activeUnitAdvancedFilters = [unitItemFilter, unitNameFilter].filter(
        Boolean,
    ).length;

    const resetFilters = () => {
        setQuery('');
        setCategoryFilter('');
        setActiveFilter('');
        setVariantOnly(false);
    };
    const resetAdvancedFilters = () => {
        setCategoryFilter('');
        setActiveFilter('');
    };
    const resetCategoryFilters = () => {
        setCategoryQuery('');
        setCategoryUsedOnly(false);
        setCategorySort('');
        setCategoryDescriptionFilter('');
        setCategoryGroupFilter('');
    };
    const resetCategoryAdvancedFilters = () => {
        setCategorySort('');
        setCategoryDescriptionFilter('');
        setCategoryGroupFilter('');
    };
    const resetWarehouseFilters = () => {
        setWarehouseQuery('');
        setWarehouseTypeFilter('');
        setWarehouseSort('');
        setWarehouseActiveOnly(false);
    };
    const resetWarehouseAdvancedFilters = () => {
        setWarehouseTypeFilter('');
        setWarehouseSort('');
    };
    const resetUnitFilters = () => {
        setUnitQuery('');
        setUnitItemFilter('');
        setUnitNameFilter('');
        setPurchaseUnitOnly(false);
    };
    const resetUnitAdvancedFilters = () => {
        setUnitItemFilter('');
        setUnitNameFilter('');
    };

    const itemChips: FilterChip[] = [];
    if (query.trim()) {
        itemChips.push({
            key: 'item-query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (categoryFilter) {
        itemChips.push({
            key: 'item-category',
            label: `Kategori: ${categoryFilter}`,
            tone: 'violet',
            onClear: () => setCategoryFilter(''),
        });
    }
    if (activeFilter) {
        itemChips.push({
            key: 'item-active',
            label: `Status: ${activeFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            tone: 'ok',
            onClear: () => setActiveFilter(''),
        });
    }
    if (variantOnly) {
        itemChips.push({
            key: 'item-variant',
            label: 'Hanya punya varian',
            tone: 'brand',
            onClear: () => setVariantOnly(false),
        });
    }

    const categoryChips: FilterChip[] = [];
    if (categoryQuery.trim()) {
        categoryChips.push({
            key: 'category-query',
            label: `Cari: “${categoryQuery.trim()}”`,
            tone: 'neutral',
            onClear: () => setCategoryQuery(''),
        });
    }
    if (categoryUsedOnly) {
        categoryChips.push({
            key: 'category-used',
            label: 'Hanya kategori terpakai',
            tone: 'brand',
            onClear: () => setCategoryUsedOnly(false),
        });
    }
    if (categoryDescriptionFilter) {
        categoryChips.push({
            key: 'category-description',
            label:
                categoryDescriptionFilter === 'with'
                    ? 'Ada deskripsi'
                    : 'Tanpa deskripsi',
            tone: 'info',
            onClear: () => setCategoryDescriptionFilter(''),
        });
    }
    if (categoryGroupFilter) {
        categoryChips.push({
            key: 'category-group',
            label: `Kategori utama: ${
                categoryGroupFilter === 'BAHAN_BAKU'
                    ? 'Bahan Baku'
                    : 'Barang Jadi'
            }`,
            tone: 'violet',
            onClear: () => setCategoryGroupFilter(''),
        });
    }
    if (categorySort) {
        categoryChips.push({
            key: 'category-sort',
            label:
                categorySort === 'code'
                    ? 'Urutan: Kode'
                    : 'Urutan: Barang terbanyak',
            tone: 'neutral',
            onClear: () => setCategorySort(''),
        });
    }

    const warehouseChips: FilterChip[] = [];
    if (warehouseQuery.trim()) {
        warehouseChips.push({
            key: 'warehouse-query',
            label: `Cari: “${warehouseQuery.trim()}”`,
            tone: 'neutral',
            onClear: () => setWarehouseQuery(''),
        });
    }
    if (warehouseTypeFilter) {
        warehouseChips.push({
            key: 'warehouse-type',
            label: `Jenis: ${warehouseTypeLabel(warehouseTypeFilter)}`,
            tone: 'violet',
            onClear: () => setWarehouseTypeFilter(''),
        });
    }
    if (warehouseActiveOnly) {
        warehouseChips.push({
            key: 'warehouse-active',
            label: 'Hanya gudang aktif',
            tone: 'ok',
            onClear: () => setWarehouseActiveOnly(false),
        });
    }
    if (warehouseSort) {
        warehouseChips.push({
            key: 'warehouse-sort',
            label: warehouseSort === 'name' ? 'Urutan: Nama' : 'Urutan: Jenis',
            tone: 'neutral',
            onClear: () => setWarehouseSort(''),
        });
    }

    const unitChips: FilterChip[] = [];
    if (unitQuery.trim()) {
        unitChips.push({
            key: 'unit-query',
            label: `Cari: “${unitQuery.trim()}”`,
            tone: 'neutral',
            onClear: () => setUnitQuery(''),
        });
    }
    if (unitItemFilter) {
        const selectedItem = items.find(
            (item) => String(item.id) === unitItemFilter,
        );
        unitChips.push({
            key: 'unit-item',
            label: `Barang: ${
                selectedItem
                    ? `${selectedItem.sku} · ${selectedItem.name}`
                    : 'Dipilih'
            }`,
            tone: 'info',
            onClear: () => setUnitItemFilter(''),
        });
    }
    if (unitNameFilter) {
        unitChips.push({
            key: 'unit-name',
            label: `Satuan: ${unitNameFilter}`,
            tone: 'violet',
            onClear: () => setUnitNameFilter(''),
        });
    }
    if (purchaseUnitOnly) {
        unitChips.push({
            key: 'unit-purchase',
            label: 'Hanya satuan beli',
            tone: 'brand',
            onClear: () => setPurchaseUnitOnly(false),
        });
    }

    const categoryForm = useForm({
        code: '',
        name: '',
        group_type: 'BAHAN_BAKU',
        description: '',
    });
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
        reorder_point: '',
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
        categoryForm.setData('group_type', 'BAHAN_BAKU');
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
    const openCreateItemForm = () => {
        setEditing(null);
        setItemClientError(null);
        setDeactivateAcknowledged(false);
        itemForm.clearErrors();
        itemForm.setData({
            name: '',
            category_id: String(categories[0]?.id ?? ''),
            base_unit: 'METER',
            reorder_point: '0',
            is_active: true,
        });
        setItemOpen(true);
    };

    const editCategory = (category: Category) => {
        setEditingCategory(category);
        setCategoryClientError(null);
        categoryForm.clearErrors();
        categoryForm.setData({
            code: category.code,
            name: category.name,
            group_type: category.group_type ?? 'BAHAN_BAKU',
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
            reorder_point: String(item.reorder_point),
            is_active: item.is_active,
        });
        setItemOpen(true);
    };
    const deactivating =
        editing?.is_active === true && !itemForm.data.is_active;
    const deactivationBlocked = deactivating && !deactivateAcknowledged;

    const submitItem = (event: FormEvent) => {
        event.preventDefault();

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

        if (!itemForm.data.base_unit) {
            setItemClientError('Pilih satuan dasar barang terlebih dahulu.');

            return;
        }

        if (
            itemForm.data.reorder_point.trim() !== '' &&
            Number(itemForm.data.reorder_point) < 0
        ) {
            setItemClientError('Reorder point tidak boleh negatif.');

            return;
        }

        if (editing && deactivationBlocked) {
            setItemClientError(
                'Centang konfirmasi nonaktifkan barang sebelum menyimpan.',
            );

            return;
        }

        setItemClientError(null);
        if (editing) {
            itemForm.put(route('inventory.items.update', editing.id), {
                onSuccess: () => {
                    setEditing(null);
                    setItemOpen(false);
                    setDeactivateAcknowledged(false);
                    itemForm.reset();
                },
            });

            return;
        }

        itemForm.post(route('inventory.items.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setEditing(null);
                setItemOpen(false);
                setDeactivateAcknowledged(false);
                itemForm.reset();
                itemForm.setData(
                    'category_id',
                    String(categories[0]?.id ?? ''),
                );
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
    return (
        <AuthenticatedLayout>
            <Head title={`Master Inventori · ${activeMeta.label}`} />

            <PageHeader
                title={`Master Inventori · ${activeMeta.label}`}
                subtitle={activeMeta.subtitle}
                breadcrumb={[
                    { label: 'Inventori' },
                    {
                        label: 'Master Inventori',
                        href: route('inventory.master.items'),
                    },
                    ...(activeTab === 'items' && !group
                        ? []
                        : [{ label: activeMeta.label }]),
                ]}
                actions={
                    group ? (
                        <>
                            <Link
                                href={route('inventory.master.items')}
                                className="btn btn-soft btn-sm"
                            >
                                Kembali
                            </Link>
                            <button
                                type="button"
                                onClick={openCreateItemForm}
                                className="btn btn-ink btn-sm"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tambah Barang
                            </button>
                        </>
                    ) : undefined
                }
            />

            {!group && (
                <div className="mb-5">
                    <PageTabs
                        ariaLabel="Tampilan master inventori"
                        tabs={[
                            {
                                label: 'Data Barang',
                                href: route('inventory.master.items'),
                                active: activeTab === 'items',
                            },
                            {
                                label: 'Kategori',
                                href: route('inventory.master.categories'),
                                active: activeTab === 'categories',
                            },
                            {
                                label: 'Gudang',
                                href: route('inventory.master.warehouses'),
                                active: activeTab === 'warehouses',
                            },
                        ]}
                    />
                </div>
            )}

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    {activeTab === 'items' && (
                        <>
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
                                hint="total varian barang"
                            />
                            <StatCard
                                label="Subkategori"
                                value={<CountUp value={categories.length} />}
                                icon={Tags}
                                tone="violet"
                                hint="pengelompokan barang"
                            />
                            {isFinishedGroup ? (
                                <StatCard
                                    label="Harga jual"
                                    value={formatPriceRange(
                                        overallPriceMin,
                                        overallPriceMax,
                                    )}
                                    icon={Wallet}
                                    tone="ok"
                                    hint={`Estimasi HPP ${formatPriceRange(overallHppMin, overallHppMax)}`}
                                />
                            ) : (
                                <StatCard
                                    label="Harga beli"
                                    value={formatPriceRange(
                                        overallPriceMin,
                                        overallPriceMax,
                                    )}
                                    icon={Coins}
                                    tone="warn"
                                    hint="rentang harga varian bahan baku"
                                />
                            )}
                        </>
                    )}
                    {activeTab === 'categories' && (
                        <>
                            <StatCard
                                label="Total kategori"
                                value={<CountUp value={categories.length} />}
                                icon={Tags}
                                tone="brand"
                                hint="pengelompokan barang"
                            />
                            <StatCard
                                label="Kategori terpakai"
                                value={<CountUp value={usedCategoryCount} />}
                                icon={CheckCircle2}
                                tone="ok"
                                hint="punya barang terdaftar"
                            />
                            <StatCard
                                label="Kategori kosong"
                                value={<CountUp value={emptyCategoryCount} />}
                                icon={Info}
                                tone="warn"
                                hint="belum ada barang"
                            />
                            <StatCard
                                label="Total barang"
                                value={<CountUp value={items.length} />}
                                icon={Boxes}
                                tone="info"
                                hint="di semua kategori"
                            />
                        </>
                    )}
                    {activeTab === 'warehouses' && (
                        <>
                            <StatCard
                                label="Total gudang"
                                value={<CountUp value={warehouses.length} />}
                                icon={WarehouseIcon}
                                tone="brand"
                                hint="lokasi penyimpanan"
                            />
                            <StatCard
                                label="Gudang aktif"
                                value={<CountUp value={activeWarehouseCount} />}
                                icon={CheckCircle2}
                                tone="ok"
                                hint="dapat dipakai transaksi"
                            />
                            <StatCard
                                label="Gudang nonaktif"
                                value={
                                    <CountUp value={inactiveWarehouseCount} />
                                }
                                icon={Info}
                                tone="bad"
                                hint="tidak dipakai transaksi"
                            />
                            <StatCard
                                label="Barang terdaftar"
                                value={<CountUp value={items.length} />}
                                icon={Boxes}
                                tone="info"
                                hint={`${categories.length} kategori`}
                            />
                        </>
                    )}
                    {activeTab === 'units' && (
                        <>
                            <StatCard
                                label="Total satuan tambahan"
                                value={<CountUp value={totalUnitCount} />}
                                icon={Ruler}
                                tone="brand"
                                hint="di semua barang"
                            />
                            <StatCard
                                label="Satuan beli"
                                value={<CountUp value={purchaseUnitCount} />}
                                icon={CheckCircle2}
                                tone="ok"
                                hint="dipakai saat pembelian"
                            />
                            <StatCard
                                label="Barang punya satuan"
                                value={<CountUp value={itemsWithUnitCount} />}
                                icon={Boxes}
                                tone="info"
                                hint={`dari ${items.length} barang`}
                            />
                            <StatCard
                                label="Barang tanpa satuan"
                                value={<CountUp value={noUnitCount} />}
                                icon={Ruler}
                                tone="warn"
                                hint="hanya satuan dasar"
                            />
                        </>
                    )}
                </KpiGrid>

                {(activeTab === 'items' || activeTab === 'categories') &&
                    categoryChart.length > 0 && (
                        <ChartCard
                            title={
                                activeTab === 'items'
                                    ? 'Barang per Subkategori'
                                    : 'Barang per Kategori'
                            }
                            description={
                                activeTab === 'items'
                                    ? 'Jumlah barang terdaftar pada setiap subkategori.'
                                    : 'Jumlah barang terdaftar pada setiap kategori barang.'
                            }
                        >
                            <ChartBars data={categoryChart} height={170} />
                        </ChartCard>
                    )}
                {activeTab === 'units' && unitChart.length > 0 && (
                    <ChartCard
                        title="Satuan Tambahan per Barang"
                        description="Delapan barang dengan satuan tambahan terbanyak."
                    >
                        <ChartBars data={unitChart} height={170} />
                    </ChartCard>
                )}

                {activeTab === 'items' && (
                    <FilterCard
                        title="Filter Barang"
                        description="Saring data barang berdasarkan nama, subkategori, status, dan ketersediaan varian."
                        summary={`${filteredItems.length} dari ${items.length} barang`}
                        chips={itemChips}
                        emptyText="Menampilkan semua barang yang terdaftar."
                        search={
                            <TableSearch
                                value={query}
                                onChange={setQuery}
                                placeholder="Cari nama barang…"
                                label="Cari barang"
                            />
                        }
                        quick={
                            <FilterCheck
                                label="Hanya punya varian"
                                checked={variantOnly}
                                onChange={setVariantOnly}
                                icon={<Layers className="h-3.5 w-3.5" />}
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
                                        <Tags className="h-3.5 w-3.5 text-[var(--violet)]" />
                                    }
                                    options={categories.map((category) => ({
                                        value: category.name,
                                        label: category.name,
                                    }))}
                                />
                                <FilterSelect
                                    label="Status barang"
                                    value={activeFilter}
                                    onChange={setActiveFilter}
                                    allLabel="Semua status"
                                    icon={
                                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />
                                    }
                                    options={[
                                        { value: '1', label: 'Aktif' },
                                        { value: '0', label: 'Nonaktif' },
                                    ]}
                                />
                            </>
                        }
                    />
                )}

                {activeTab === 'categories' && (
                    <FilterCard
                        title="Filter Kategori"
                        description="Saring kategori barang berdasarkan kode, nama, pemakaian, dan deskripsi."
                        summary={`${filteredCategories.length} dari ${categories.length} kategori`}
                        chips={categoryChips}
                        emptyText="Menampilkan semua kategori barang."
                        search={
                            <TableSearch
                                value={categoryQuery}
                                onChange={setCategoryQuery}
                                placeholder="Cari kode atau nama kategori…"
                                label="Cari kategori"
                            />
                        }
                        quick={
                            <FilterCheck
                                label="Hanya kategori terpakai"
                                checked={categoryUsedOnly}
                                onChange={setCategoryUsedOnly}
                                icon={<Tags className="h-3.5 w-3.5" />}
                            />
                        }
                        advancedActiveCount={activeCategoryAdvancedFilters}
                        onClearAdvanced={resetCategoryAdvancedFilters}
                        onReset={resetCategoryFilters}
                        advanced={
                            <>
                                <FilterSelect
                                    label="Kategori utama"
                                    value={categoryGroupFilter}
                                    onChange={setCategoryGroupFilter}
                                    allLabel="Semua kategori utama"
                                    icon={
                                        <Layers className="h-3.5 w-3.5 text-[var(--violet)]" />
                                    }
                                    options={[
                                        {
                                            value: 'BAHAN_BAKU',
                                            label: 'Bahan Baku',
                                        },
                                        {
                                            value: 'BARANG_JADI',
                                            label: 'Barang Jadi',
                                        },
                                    ]}
                                />
                                <FilterSelect
                                    label="Deskripsi"
                                    value={categoryDescriptionFilter}
                                    onChange={setCategoryDescriptionFilter}
                                    allLabel="Semua deskripsi"
                                    icon={
                                        <Info className="h-3.5 w-3.5 text-[var(--info)]" />
                                    }
                                    options={[
                                        {
                                            value: 'with',
                                            label: 'Ada deskripsi',
                                        },
                                        {
                                            value: 'without',
                                            label: 'Tanpa deskripsi',
                                        },
                                    ]}
                                />
                                <FilterSelect
                                    label="Urutan"
                                    value={categorySort}
                                    onChange={setCategorySort}
                                    allLabel="Nama A–Z"
                                    icon={
                                        <Layers className="h-3.5 w-3.5 text-[var(--violet)]" />
                                    }
                                    options={[
                                        {
                                            value: 'code',
                                            label: 'Kode A–Z',
                                        },
                                        {
                                            value: 'items_desc',
                                            label: 'Barang terbanyak',
                                        },
                                    ]}
                                />
                            </>
                        }
                    />
                )}

                {activeTab === 'warehouses' && (
                    <FilterCard
                        title="Filter Gudang"
                        description="Saring gudang berdasarkan kode, nama, jenis, dan status aktif."
                        summary={`${filteredWarehouses.length} dari ${warehouses.length} gudang`}
                        chips={warehouseChips}
                        emptyText="Menampilkan semua gudang inventori."
                        search={
                            <TableSearch
                                value={warehouseQuery}
                                onChange={setWarehouseQuery}
                                placeholder="Cari kode, nama, atau jenis gudang…"
                                label="Cari gudang"
                            />
                        }
                        quick={
                            <FilterCheck
                                label="Hanya gudang aktif"
                                checked={warehouseActiveOnly}
                                onChange={setWarehouseActiveOnly}
                                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            />
                        }
                        advancedActiveCount={activeWarehouseAdvancedFilters}
                        onClearAdvanced={resetWarehouseAdvancedFilters}
                        onReset={resetWarehouseFilters}
                        advanced={
                            <>
                                <FilterSelect
                                    label="Jenis gudang"
                                    value={warehouseTypeFilter}
                                    onChange={setWarehouseTypeFilter}
                                    allLabel="Semua jenis"
                                    icon={
                                        <WarehouseIcon className="h-3.5 w-3.5 text-[var(--violet)]" />
                                    }
                                    options={[
                                        'KAIN',
                                        'AKSESORIS',
                                        'BARANG_JADI',
                                    ].map((type) => ({
                                        value: type,
                                        label: warehouseTypeLabel(type),
                                    }))}
                                />
                                <FilterSelect
                                    label="Urutan"
                                    value={warehouseSort}
                                    onChange={setWarehouseSort}
                                    allLabel="Kode A–Z"
                                    icon={
                                        <Layers className="h-3.5 w-3.5 text-[var(--info)]" />
                                    }
                                    options={[
                                        {
                                            value: 'name',
                                            label: 'Nama A–Z',
                                        },
                                        {
                                            value: 'type',
                                            label: 'Jenis gudang',
                                        },
                                    ]}
                                />
                            </>
                        }
                    />
                )}

                {activeTab === 'units' && (
                    <FilterCard
                        title="Filter Satuan"
                        description="Saring satuan tambahan berdasarkan barang, nama satuan, dan jenis beli."
                        summary={`${filteredUnitRows.length} dari ${totalUnitCount} satuan`}
                        chips={unitChips}
                        emptyText="Menampilkan semua satuan tambahan barang."
                        search={
                            <TableSearch
                                value={unitQuery}
                                onChange={setUnitQuery}
                                placeholder="Cari SKU, barang, atau satuan…"
                                label="Cari satuan"
                            />
                        }
                        quick={
                            <FilterCheck
                                label="Hanya satuan beli"
                                checked={purchaseUnitOnly}
                                onChange={setPurchaseUnitOnly}
                                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            />
                        }
                        advancedActiveCount={activeUnitAdvancedFilters}
                        onClearAdvanced={resetUnitAdvancedFilters}
                        onReset={resetUnitFilters}
                        advanced={
                            <>
                                <FilterSelect
                                    label="Barang"
                                    value={unitItemFilter}
                                    onChange={setUnitItemFilter}
                                    allLabel="Semua barang"
                                    icon={
                                        <Boxes className="h-3.5 w-3.5 text-[var(--info)]" />
                                    }
                                    options={items.map((item) => ({
                                        value: String(item.id),
                                        label: `${item.sku} · ${item.name}`,
                                    }))}
                                />
                                <FilterSelect
                                    label="Satuan"
                                    value={unitNameFilter}
                                    onChange={setUnitNameFilter}
                                    allLabel="Semua satuan"
                                    icon={
                                        <Ruler className="h-3.5 w-3.5 text-[var(--violet)]" />
                                    }
                                    options={[
                                        ...new Set(
                                            allUnitRows.map(
                                                (row) => row.unit.unit_name,
                                            ),
                                        ),
                                    ]
                                        .sort()
                                        .map((unitName) => ({
                                            value: unitName,
                                            label: unitName,
                                        }))}
                                />
                            </>
                        }
                    />
                )}

                {activeTab === 'categories' && (
                    <TableCard
                        title="Kategori"
                        description={`${filteredCategories.length} dari ${categories.length} kategori · pengelompokan barang untuk laporan stok.`}
                        hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka detail kategori."
                        action={
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={openCategoryForm}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tambah Kategori
                            </button>
                        }
                        footer={
                            <TablePagination
                                page={categoryPagination.page}
                                pageCount={categoryPagination.pageCount}
                                total={categoryPagination.total}
                                perPage={categoryPagination.perPage}
                                start={categoryPagination.start}
                                onPageChange={categoryPagination.setPage}
                                onPerPageChange={categoryPagination.setPerPage}
                                label="kategori"
                            />
                        }
                    >
                        {filteredCategories.length === 0 ? (
                            <EmptyState
                                icon={Tags}
                                title={
                                    categories.length === 0
                                        ? 'Belum ada kategori'
                                        : 'Tidak ada kategori yang cocok'
                                }
                                description={
                                    categories.length === 0
                                        ? 'Tambahkan kategori pertama lewat tombol Tambah Kategori.'
                                        : 'Ubah filter yang aktif atau tambahkan kategori baru.'
                                }
                            />
                        ) : (
                            <div className="table-wrap">
                                <table className="data table-refined min-w-[660px]">
                                    <thead>
                                        <tr>
                                            <th scope="col">Kode</th>
                                            <th scope="col">Nama</th>
                                            <th scope="col">Kategori utama</th>
                                            <th scope="col">Deskripsi</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Barang
                                            </th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {categoryPagination.paged.map(
                                            (category) => (
                                                <tr
                                                    key={category.id}
                                                    onClick={() => {
                                                        setDetailCategory(
                                                            category,
                                                        );
                                                        setOpenRowKey(
                                                            `category-${category.id}`,
                                                        );
                                                    }}
                                                    className={`cursor-pointer ${
                                                        detailCategory?.id ===
                                                            category.id ||
                                                        openRowKey ===
                                                            `category-${category.id}`
                                                            ? 'is-selected'
                                                            : ''
                                                    }`}
                                                >
                                                    <td className="num t-strong whitespace-nowrap font-semibold">
                                                        {category.code}
                                                    </td>
                                                    <td>{category.name}</td>
                                                    <td>
                                                        <span
                                                            className={
                                                                category.group_type ===
                                                                'BARANG_JADI'
                                                                    ? 'chip chip-brand'
                                                                    : 'chip chip-info'
                                                            }
                                                        >
                                                            {category.group_type ===
                                                            'BARANG_JADI'
                                                                ? 'Barang Jadi'
                                                                : 'Bahan Baku'}
                                                        </span>
                                                    </td>
                                                    <td className="t-muted max-w-[280px] truncate">
                                                        {category.description ||
                                                            '—'}
                                                    </td>
                                                    <td className="text-right">
                                                        <span
                                                            className={
                                                                category.item_count >
                                                                0
                                                                    ? 'chip chip-ok'
                                                                    : 'chip chip-neutral'
                                                            }
                                                        >
                                                            {
                                                                category.item_count
                                                            }{' '}
                                                            barang
                                                        </span>
                                                    </td>
                                                    <td
                                                        className="text-right"
                                                        onClick={(event) =>
                                                            event.stopPropagation()
                                                        }
                                                    >
                                                        <ActionMenu
                                                            ariaLabel={`Aksi kategori ${category.name}`}
                                                            headerMeta={
                                                                category.code
                                                            }
                                                            onOpenChange={(
                                                                open,
                                                            ) =>
                                                                setOpenRowKey(
                                                                    (
                                                                        current,
                                                                    ) => {
                                                                        if (
                                                                            open
                                                                        ) {
                                                                            return `category-${category.id}`;
                                                                        }

                                                                        return current ===
                                                                            `category-${category.id}`
                                                                            ? null
                                                                            : current;
                                                                    },
                                                                )
                                                            }
                                                            items={[
                                                                {
                                                                    key: 'detail',
                                                                    label: 'Detail kategori',
                                                                    icon: (
                                                                        <Eye className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--info-bg)] text-[var(--info)]',
                                                                    onClick:
                                                                        () =>
                                                                            setDetailCategory(
                                                                                category,
                                                                            ),
                                                                },
                                                                {
                                                                    key: 'edit',
                                                                    label: 'Ubah kategori',
                                                                    icon: (
                                                                        <Pencil className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                    onClick:
                                                                        () =>
                                                                            editCategory(
                                                                                category,
                                                                            ),
                                                                },
                                                                {
                                                                    key: 'delete',
                                                                    label: 'Hapus kategori',
                                                                    icon: (
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                    tone: 'danger',
                                                                    dividerBefore: true,
                                                                    onClick:
                                                                        () =>
                                                                            openDelete(
                                                                                {
                                                                                    kind: 'category',
                                                                                    id: category.id,
                                                                                    name: category.name,
                                                                                },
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
                )}

                {activeTab === 'warehouses' && (
                    <TableCard
                        title="Gudang"
                        description={`${filteredWarehouses.length} dari ${warehouses.length} gudang · lokasi penyimpanan beserta jenisnya.`}
                        hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka detail gudang."
                        action={
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={openWarehouseForm}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tambah Gudang
                            </button>
                        }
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
                                icon={WarehouseIcon}
                                title={
                                    warehouses.length === 0
                                        ? 'Belum ada gudang'
                                        : 'Tidak ada gudang yang cocok'
                                }
                                description={
                                    warehouses.length === 0
                                        ? 'Tambahkan gudang agar stok bisa disimpan per lokasi.'
                                        : 'Ubah filter yang aktif atau tambahkan gudang baru.'
                                }
                            />
                        ) : (
                            <div className="table-wrap">
                                <table className="data table-refined min-w-[600px]">
                                    <thead>
                                        <tr>
                                            <th scope="col">Kode</th>
                                            <th scope="col">Nama</th>
                                            <th scope="col">Jenis</th>
                                            <th scope="col">Status</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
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
                                                        setDetailWarehouse(
                                                            warehouse,
                                                        )
                                                    }
                                                    className={`cursor-pointer ${
                                                        detailWarehouse?.id ===
                                                        warehouse.id
                                                            ? 'is-selected'
                                                            : ''
                                                    }`}
                                                >
                                                    <td className="num t-strong whitespace-nowrap font-semibold">
                                                        {warehouse.code}
                                                    </td>
                                                    <td className="t-strong font-medium">
                                                        {warehouse.name}
                                                    </td>
                                                    <td>
                                                        <span className="chip chip-neutral">
                                                            {warehouseTypeLabel(
                                                                warehouse.warehouse_type,
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span
                                                            className={
                                                                warehouse.is_active
                                                                    ? 'status status-ok'
                                                                    : 'status status-muted'
                                                            }
                                                        >
                                                            <span className="dot" />
                                                            {warehouse.is_active
                                                                ? 'Aktif'
                                                                : 'Nonaktif'}
                                                        </span>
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
                                                                    onClick:
                                                                        () =>
                                                                            setDetailWarehouse(
                                                                                warehouse,
                                                                            ),
                                                                },
                                                                {
                                                                    key: 'edit',
                                                                    label: 'Ubah gudang',
                                                                    icon: (
                                                                        <Pencil className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                    onClick:
                                                                        () =>
                                                                            editWarehouse(
                                                                                warehouse,
                                                                            ),
                                                                },
                                                                {
                                                                    key: 'delete',
                                                                    label: 'Hapus gudang',
                                                                    icon: (
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                    tone: 'danger',
                                                                    dividerBefore: true,
                                                                    onClick:
                                                                        () =>
                                                                            openDelete(
                                                                                {
                                                                                    kind: 'warehouse',
                                                                                    id: warehouse.id,
                                                                                    name: warehouse.name,
                                                                                },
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
                )}

                {activeTab === 'units' && (
                    <TableCard
                        title="Satuan Barang"
                        description={`${filteredUnitRows.length} dari ${totalUnitCount} satuan tambahan · rasio konversi ke satuan dasar.`}
                        hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka detail satuan."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {totalUnitCount} satuan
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
                        footer={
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
                        }
                    >
                        {allUnitRows.length === 0 ? (
                            <EmptyState
                                icon={Ruler}
                                title="Belum ada satuan"
                                description="Satuan hanya bisa ditambahkan setelah ada data barang."
                            />
                        ) : filteredUnitRows.length === 0 ? (
                            <EmptyState
                                icon={Ruler}
                                title="Tidak ada satuan yang cocok"
                                description="Ubah filter yang aktif untuk melihat satuan lainnya."
                            />
                        ) : (
                            <div className="table-wrap">
                                <table className="data table-refined">
                                    <thead>
                                        <tr>
                                            <th scope="col">Barang</th>
                                            <th scope="col">Satuan</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Rasio
                                            </th>
                                            <th scope="col">Jenis</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {unitPagination.paged.map(
                                            ({ item, unit }) => (
                                                <tr
                                                    key={`${item.id}-${unit.id}`}
                                                    onClick={() =>
                                                        setDetailUnit({
                                                            item,
                                                            unit,
                                                        })
                                                    }
                                                    className={`cursor-pointer ${
                                                        detailUnit?.unit.id ===
                                                            unit.id &&
                                                        detailUnit?.item.id ===
                                                            item.id
                                                            ? 'is-selected'
                                                            : ''
                                                    }`}
                                                >
                                                    <td>
                                                        <p className="t-strong font-medium">
                                                            {item.name}
                                                        </p>
                                                        <p className="t-muted num font-mono text-[11px]">
                                                            {item.sku} ·{' '}
                                                            {item.base_unit}
                                                        </p>
                                                    </td>
                                                    <td>
                                                        <span className="chip chip-neutral">
                                                            {unit.unit_name}
                                                        </span>
                                                    </td>
                                                    <td className="num whitespace-nowrap text-right">
                                                        {unit.conversion_ratio}{' '}
                                                        {item.base_unit}
                                                    </td>
                                                    <td>
                                                        {unit.is_purchase_unit ? (
                                                            <span className="chip chip-ok">
                                                                Satuan beli
                                                            </span>
                                                        ) : (
                                                            <span className="chip chip-neutral">
                                                                Satuan lain
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td
                                                        className="text-right"
                                                        onClick={(event) =>
                                                            event.stopPropagation()
                                                        }
                                                    >
                                                        <ActionMenu
                                                            ariaLabel={`Aksi satuan ${unit.unit_name} pada ${item.name}`}
                                                            headerMeta={
                                                                item.sku
                                                            }
                                                            items={[
                                                                {
                                                                    key: 'detail',
                                                                    label: 'Detail satuan',
                                                                    icon: (
                                                                        <Eye className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--info-bg)] text-[var(--info)]',
                                                                    onClick:
                                                                        () =>
                                                                            setDetailUnit(
                                                                                {
                                                                                    item,
                                                                                    unit,
                                                                                },
                                                                            ),
                                                                },
                                                                {
                                                                    key: 'edit',
                                                                    label: 'Ubah satuan',
                                                                    icon: (
                                                                        <Pencil className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                    onClick:
                                                                        () =>
                                                                            editUnit(
                                                                                item.id,
                                                                                unit,
                                                                            ),
                                                                },
                                                                {
                                                                    key: 'delete',
                                                                    label: 'Hapus satuan',
                                                                    icon: (
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    ),
                                                                    iconClass:
                                                                        'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                    tone: 'danger',
                                                                    dividerBefore: true,
                                                                    onClick:
                                                                        () =>
                                                                            openDelete(
                                                                                {
                                                                                    kind: 'unit',
                                                                                    id: unit.id,
                                                                                    itemId: item.id,
                                                                                    name: unit.unit_name,
                                                                                },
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
                )}

                {activeTab === 'items' && (
                    <TableCard
                        title="Data Barang"
                        description={
                            group
                                ? `${filteredItems.length} dari ${items.length} barang · ${isFinishedGroup ? 'harga jual dan estimasi HPP dari varian' : 'harga beli varian bahan baku'}.`
                                : `${filteredItems.length} dari ${items.length} barang beserta satuan dan status.`
                        }
                        hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka detail barang."
                        footer={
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
                        }
                    >
                        {filteredItems.length === 0 ? (
                            <EmptyState
                                icon={Boxes}
                                title="Belum ada barang"
                                description="Data barang belum ada atau tidak cocok dengan filter yang aktif."
                            />
                        ) : (
                            <div className="table-wrap">
                                <table
                                    className={`data table-refined ${
                                        isFinishedGroup
                                            ? 'min-w-[840px]'
                                            : 'min-w-[720px]'
                                    }`}
                                >
                                    <thead>
                                        <tr>
                                            <th scope="col">Barang</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Varian
                                            </th>
                                            <th scope="col">Satuan</th>
                                            {isFinishedGroup ? (
                                                <>
                                                    <th
                                                        scope="col"
                                                        className="text-right"
                                                    >
                                                        Harga jual
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="text-right"
                                                    >
                                                        Estimasi HPP
                                                    </th>
                                                </>
                                            ) : (
                                                <th
                                                    scope="col"
                                                    className="text-right"
                                                >
                                                    Harga beli
                                                </th>
                                            )}
                                            <th scope="col">Status</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {itemPagination.paged.map((item) => (
                                            <tr
                                                key={item.id}
                                                onClick={() =>
                                                    group
                                                        ? router.visit(
                                                              route(
                                                                  'inventory.master.items.show',
                                                                  [
                                                                      group.key,
                                                                      item.public_token ??
                                                                          item.id,
                                                                  ],
                                                              ),
                                                          )
                                                        : setDetailItem(item)
                                                }
                                                className={`cursor-pointer ${
                                                    detailItem?.id ===
                                                        item.id ||
                                                    editing?.id === item.id
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td>
                                                    <p className="t-strong font-medium">
                                                        {item.name}
                                                    </p>
                                                    <p className="t-muted text-[11px]">
                                                        {item.category?.name ??
                                                            '—'}
                                                    </p>
                                                </td>
                                                <td className="text-right">
                                                    <span className="chip chip-neutral">
                                                        {item.variants_count ??
                                                            0}{' '}
                                                        varian
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="chip chip-neutral">
                                                        {item.base_unit}
                                                    </span>
                                                </td>
                                                {isFinishedGroup ? (
                                                    <>
                                                        <td className="num whitespace-nowrap text-right">
                                                            {formatPriceRange(
                                                                item.price_min,
                                                                item.price_max,
                                                            )}
                                                        </td>
                                                        <td className="num whitespace-nowrap text-right">
                                                            {formatPriceRange(
                                                                item.hpp_min,
                                                                item.hpp_max,
                                                            )}
                                                        </td>
                                                    </>
                                                ) : (
                                                    <td className="num whitespace-nowrap text-right">
                                                        {formatPriceRange(
                                                            item.price_min,
                                                            item.price_max,
                                                        )}
                                                    </td>
                                                )}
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
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi barang ${item.name}`}
                                                        headerMeta={
                                                            item.category
                                                                ?.name ??
                                                            item.name
                                                        }
                                                        items={[
                                                            group
                                                                ? {
                                                                      key: 'variants',
                                                                      label: 'Varian & bahan',
                                                                      icon: (
                                                                          <Layers className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--violet-bg)] text-[var(--violet)]',
                                                                      onClick:
                                                                          () =>
                                                                              router.visit(
                                                                                  route(
                                                                                      'inventory.master.items.show',
                                                                                      [
                                                                                          group.key,
                                                                                          item.public_token ??
                                                                                              item.id,
                                                                                      ],
                                                                                  ),
                                                                              ),
                                                                  }
                                                                : {
                                                                      key: 'detail',
                                                                      label: 'Detail barang',
                                                                      icon: (
                                                                          <Eye className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--info-bg)] text-[var(--info)]',
                                                                      onClick:
                                                                          () =>
                                                                              setDetailItem(
                                                                                  item,
                                                                              ),
                                                                  },
                                                            {
                                                                key: 'edit',
                                                                label: 'Ubah barang',
                                                                icon: (
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                onClick: () =>
                                                                    startEdit(
                                                                        item,
                                                                    ),
                                                            },
                                                            {
                                                                key: 'delete',
                                                                label: 'Hapus barang',
                                                                icon: (
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                tone: 'danger',
                                                                dividerBefore: true,
                                                                onClick: () =>
                                                                    openDelete({
                                                                        kind: 'item',
                                                                        id: item.id,
                                                                        name: item.name,
                                                                    }),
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
                )}
            </div>

            {detailItem && (
                <ItemMasterDrawer
                    item={detailItem}
                    onClose={() => setDetailItem(null)}
                    onEdit={() => {
                        const current = detailItem;
                        setDetailItem(null);
                        startEdit(current);
                    }}
                    onDelete={() => {
                        const current = detailItem;
                        setDetailItem(null);
                        openDelete({
                            kind: 'item',
                            id: current.id,
                            name: current.name,
                        });
                    }}
                />
            )}

            {detailCategory && (
                <CategoryMasterDrawer
                    category={detailCategory}
                    itemCount={
                        categoryRows.find(
                            (category) => category.id === detailCategory.id,
                        )?.item_count ?? 0
                    }
                    onClose={() => setDetailCategory(null)}
                    onEdit={() => {
                        const current = detailCategory;
                        setDetailCategory(null);
                        editCategory(current);
                    }}
                    onDelete={() => {
                        const current = detailCategory;
                        setDetailCategory(null);
                        openDelete({
                            kind: 'category',
                            id: current.id,
                            name: current.name,
                        });
                    }}
                />
            )}

            {detailWarehouse && (
                <WarehouseMasterDrawer
                    warehouse={detailWarehouse}
                    onClose={() => setDetailWarehouse(null)}
                    onEdit={() => {
                        const current = detailWarehouse;
                        setDetailWarehouse(null);
                        editWarehouse(current);
                    }}
                    onDelete={() => {
                        const current = detailWarehouse;
                        setDetailWarehouse(null);
                        openDelete({
                            kind: 'warehouse',
                            id: current.id,
                            name: current.name,
                        });
                    }}
                />
            )}

            {detailUnit && (
                <UnitMasterDrawer
                    item={detailUnit.item}
                    unit={detailUnit.unit}
                    onClose={() => setDetailUnit(null)}
                    onEdit={() => {
                        const current = detailUnit;
                        setDetailUnit(null);
                        editUnit(current.item.id, current.unit);
                    }}
                    onDelete={() => {
                        const current = detailUnit;
                        setDetailUnit(null);
                        openDelete({
                            kind: 'unit',
                            id: current.unit.id,
                            itemId: current.item.id,
                            name: current.unit.unit_name,
                        });
                    }}
                />
            )}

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
                            hint="Jelaskan isi subkategori agar staf baru tidak salah pilih."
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
                        <Field
                            label="Kategori utama"
                            htmlFor="category-group"
                            required
                            className="sm:col-span-2"
                            hint="Menentukan subkategori ini berada di Bahan Baku atau Barang Jadi."
                            error={categoryForm.errors.group_type}
                        >
                            <select
                                id="category-group"
                                className="select"
                                value={categoryForm.data.group_type}
                                onChange={(e) =>
                                    categoryForm.setData(
                                        'group_type',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="BAHAN_BAKU">Bahan Baku</option>
                                <option value="BARANG_JADI">Barang Jadi</option>
                            </select>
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
                open={itemOpen}
                size="form"
                title={
                    editing
                        ? `Form Ubah Barang ${editing.sku || editing.name}`
                        : group
                          ? `Tambah Barang · ${group.label}`
                          : 'Form Tambah Barang'
                }
                description={
                    editing
                        ? 'Koreksi data master barang. SKU dan satuan dasar terkunci karena sudah dipakai transaksi stok.'
                        : 'Daftarkan barang baru pada kelompok ini; SKU dan harga diisi per varian.'
                }
                submitLabel={editing ? 'Simpan Perubahan' : 'Simpan Barang'}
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
                                Kelompok
                            </span>
                            <span className="t-strong num block font-mono text-xs font-bold">
                                {group?.label ??
                                    editing?.category?.name ??
                                    'Barang baru'}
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
                                {editing?.name ?? 'Barang baru'}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        {editing ? (
                            <>
                                Barang aktif:{' '}
                                <strong className="t-strong">
                                    {editing.name}
                                </strong>
                                {editing.sku ? ` (${editing.sku})` : ''}
                            </>
                        ) : (
                            'Barang baru langsung aktif; SKU & harga diatur per varian.'
                        )}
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
                        description="Tiga bagian utama: identitas barang, satuan & stok, lalu status barang."
                        steps={[
                            {
                                title: 'Identitas barang',
                                description:
                                    'Isi nama dan pilih subkategori. SKU serta harga diatur per varian.',
                            },
                            {
                                title: 'Satuan & stok',
                                description:
                                    'Satuan dasar dipakai saldo stok; reorder memicu peringatan stok menipis.',
                            },
                            {
                                title: 'Status barang',
                                description:
                                    'Barang nonaktif tidak muncul di transaksi baru; data stok tetap tersimpan.',
                            },
                        ]}
                        note="Perubahan di sini tidak mengubah qty stok maupun ledger yang sudah tercatat. Saldo hanya berubah lewat penerimaan, transfer, produksi, opname, atau void."
                    />

                    <FormSection
                        step={1}
                        title="Identitas Barang"
                        description="Isi nama barang dan pilih subkategori yang sesuai."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Nama barang"
                                htmlFor="item-name"
                                required
                                className="md:col-span-8"
                                hint="Nama ditampilkan di tabel barang dan transaksi."
                                error={itemForm.errors.name}
                            >
                                <input
                                    id="item-name"
                                    className="input"
                                    maxLength={150}
                                    placeholder="cth. Kemeja Oxford Slim"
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
                                hint="Subkategori di dalam kelompok barang ini."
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
                        title="Satuan & Stok"
                        description="Harga beli dan jual diatur per varian; di sini fokus pada satuan dan batas reorder."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Satuan dasar"
                                htmlFor="item-base-unit"
                                required
                                className="md:col-span-6"
                                hint={
                                    editing
                                        ? 'Terkunci karena sudah dipakai transaksi stok.'
                                        : 'Satuan terkecil yang dipakai saldo stok, mis. METER atau PCS.'
                                }
                                error={itemForm.errors.base_unit}
                            >
                                <select
                                    id="item-base-unit"
                                    className="select"
                                    disabled={editing !== null}
                                    value={itemForm.data.base_unit}
                                    onChange={(e) =>
                                        itemForm.setData(
                                            'base_unit',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="METER">METER</option>
                                    <option value="PCS">PCS</option>
                                    <option value="BUAH">BUAH</option>
                                    <option value="KG">KG</option>
                                    <option value="PACK">PACK</option>
                                </select>
                            </Field>
                            <Field
                                label="Reorder point"
                                htmlFor="item-reorder"
                                optional
                                className="md:col-span-6"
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
                        step={3}
                        title="Status Barang"
                        description="Tentukan barang masih dipakai di transaksi baru atau tidak."
                        accent
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-12">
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
                                    {itemForm.data.is_active
                                        ? 'Barang aktif'
                                        : 'Barang nonaktif'}
                                </label>
                                <p className="t-muted mt-1 text-[11px]">
                                    Barang nonaktif tidak muncul di pilihan
                                    transaksi baru, tetapi riwayat stok tetap
                                    tersimpan.
                                </p>
                            </div>
                        </div>

                        {editing && deactivating && (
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
