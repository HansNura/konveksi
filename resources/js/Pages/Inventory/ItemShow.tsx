import ActionMenu from '@/Components/ui/ActionMenu';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { rupiah } from '@/lib/format';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Boxes,
    Coins,
    Layers,
    Pencil,
    Plus,
    Trash2,
    Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Group = {
    key: string;
    type: string;
    label: string;
    description: string;
};

type Item = {
    id: number;
    sku: string;
    name: string;
    category_id: number;
    category?: string | null;
    category_group?: string | null;
    base_unit: string;
    color?: string | null;
    size?: string | null;
    last_purchase_price: number;
    avg_cost: number;
    sale_price: number | null;
    reorder_point: number;
    is_active: boolean;
    units: {
        id: number;
        unit_name: string;
        conversion_ratio: number;
        is_purchase_unit: boolean;
    }[];
};

type Variant = {
    id: number;
    sku: string;
    color?: string | null;
    size?: string | null;
    last_purchase_price: number;
    avg_cost: number;
    sale_price: number | null;
    reorder_point: number;
    is_active: boolean;
};

type MaterialRow = {
    id: number;
    item_id: number;
    material_item_id: number;
    material_name?: string | null;
    material_sku?: string | null;
    material_unit?: string | null;
    material_cost: number;
    qty_per_pcs: number;
    waste_percent: number;
    notes?: string | null;
};

type RawMaterial = {
    id: number;
    sku: string;
    name: string;
    category?: string | null;
    base_unit: string;
    avg_cost: number;
    last_purchase_price: number;
};

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

const variantLabel = (variant: Variant) =>
    [variant.color, variant.size].filter(Boolean).join(' · ') || variant.sku;

type VariantMaterialInput = {
    material_item_id: string;
    qty_per_pcs: string;
    waste_percent: string;
    notes: string;
};

export default function InventoryItemShow({
    group,
    item,
    variants,
    materials,
    rawMaterials,
}: {
    group: Group;
    item: Item;
    variants: Variant[];
    materials: MaterialRow[];
    rawMaterials: RawMaterial[];
}) {
    const isFinished = group.type === 'BARANG_JADI';
    const [variantOpen, setVariantOpen] = useState(false);
    const [editingVariant, setEditingVariant] = useState<Variant | null>(null);
    const [variantClientError, setVariantClientError] = useState<string | null>(
        null,
    );
    const variantForm = useForm({
        sku: '',
        color: '',
        size: '',
        last_purchase_price: '',
        sale_price: '',
        reorder_point: '',
        is_active: true,
        materials: [] as VariantMaterialInput[],
    });

    const [deleteTarget, setDeleteTarget] = useState<{
        id: number;
        name: string;
    } | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const materialCost = (material: MaterialRow) =>
        material.qty_per_pcs *
        (1 + material.waste_percent / 100) *
        material.material_cost;

    const variantHpp = (variant: Variant) =>
        materials
            .filter((material) => material.item_id === variant.id)
            .reduce((total, material) => total + materialCost(material), 0);
    const variantBomHpps = variants
        .map((variant) =>
            materials.filter((material) => material.item_id === variant.id),
        )
        .filter((rows) => rows.length > 0)
        .map((rows) =>
            rows.reduce((total, material) => total + materialCost(material), 0),
        );
    const hppKpiValue =
        variantBomHpps.length === 0
            ? '—'
            : Math.min(...variantBomHpps) === Math.max(...variantBomHpps)
              ? rupiah(Math.min(...variantBomHpps))
              : `${rupiah(Math.min(...variantBomHpps))} – ${rupiah(Math.max(...variantBomHpps))}`;
    const priceRange = (values: number[]) => {
        const list = values.filter((value) => Number.isFinite(value));
        if (list.length === 0) return '—';

        const min = Math.min(...list);
        const max = Math.max(...list);

        return min === max ? rupiah(min) : `${rupiah(min)} – ${rupiah(max)}`;
    };
    const purchaseRange = priceRange(
        variants.map((variant) => variant.last_purchase_price),
    );
    const saleRange = priceRange(
        variants
            .map((variant) => variant.sale_price)
            .filter((value): value is number => value !== null),
    );
    const marginRange = priceRange(
        variants
            .map((variant) => {
                const own = materials.filter(
                    (material) => material.item_id === variant.id,
                );
                if (own.length === 0 || variant.sale_price === null) {
                    return null;
                }

                return variant.sale_price - variantHpp(variant);
            })
            .filter((value): value is number => value !== null),
    );
    const variantFormModal = variantForm.data.materials.reduce((total, row) => {
        const raw = rawMaterials.find(
            (material) => String(material.id) === row.material_item_id,
        );
        const qty = Number(row.qty_per_pcs) || 0;
        const waste = Number(row.waste_percent) || 0;

        return total + qty * (1 + waste / 100) * (raw?.avg_cost ?? 0);
    }, 0);
    const rawOptions = useMemo(
        () =>
            rawMaterials.map((raw) => ({
                value: String(raw.id),
                label: `${raw.sku} · ${raw.name}`,
                description: `${raw.category ?? 'Bahan baku'} · ${rupiah(raw.avg_cost)} / ${raw.base_unit}`,
            })),
        [rawMaterials],
    );

    const addVariantMaterialRow = () => {
        variantForm.setData('materials', [
            ...variantForm.data.materials,
            {
                material_item_id: '',
                qty_per_pcs: '',
                waste_percent: '0',
                notes: '',
            },
        ]);
    };

    const updateVariantMaterialRow = (
        index: number,
        key: keyof VariantMaterialInput,
        value: string,
    ) => {
        variantForm.setData(
            'materials',
            variantForm.data.materials.map((row, rowIndex) =>
                rowIndex === index ? { ...row, [key]: value } : row,
            ),
        );
    };

    const removeVariantMaterialRow = (index: number) => {
        variantForm.setData(
            'materials',
            variantForm.data.materials.filter(
                (_, rowIndex) => rowIndex !== index,
            ),
        );
    };

    const openCreateVariant = () => {
        setEditingVariant(null);
        setVariantClientError(null);
        variantForm.clearErrors();
        variantForm.setData({
            sku: '',
            color: '',
            size: '',
            last_purchase_price: isFinished
                ? '0'
                : String(item.last_purchase_price),
            sale_price:
                isFinished && item.sale_price !== null
                    ? String(item.sale_price)
                    : '',
            reorder_point: String(item.reorder_point),
            is_active: true,
            materials: [],
        });
        setVariantOpen(true);
    };

    const openEditVariant = (variant: Variant) => {
        setEditingVariant(variant);
        setVariantClientError(null);
        variantForm.clearErrors();
        variantForm.setData({
            sku: variant.sku,
            color: variant.color ?? '',
            size: variant.size ?? '',
            last_purchase_price: isFinished
                ? '0'
                : String(variant.last_purchase_price),
            sale_price:
                isFinished && variant.sale_price !== null
                    ? String(variant.sale_price)
                    : '',
            reorder_point: String(variant.reorder_point),
            is_active: variant.is_active,
            materials: materials
                .filter((material) => material.item_id === variant.id)
                .map((material) => ({
                    material_item_id: String(material.material_item_id),
                    qty_per_pcs: String(material.qty_per_pcs),
                    waste_percent: String(material.waste_percent),
                    notes: material.notes ?? '',
                })),
        });
        setVariantOpen(true);
    };

    const closeVariantForm = () => {
        if (variantForm.processing) return;

        setVariantOpen(false);
        setEditingVariant(null);
        setVariantClientError(null);
        variantForm.clearErrors();
    };

    const submitVariant = (event: FormEvent) => {
        event.preventDefault();
        if (!variantForm.data.sku.trim()) {
            setVariantClientError('SKU varian wajib diisi.');

            return;
        }
        if (isFinished) {
            if (variantForm.data.sale_price.trim() === '') {
                setVariantClientError(
                    'Harga jual wajib diisi untuk varian barang jadi.',
                );

                return;
            }
        } else if (variantForm.data.last_purchase_price.trim() === '') {
            setVariantClientError('Harga beli terakhir wajib diisi.');

            return;
        }

        if (isFinished) {
            const seenMaterials = new Set<string>();
            for (const [index, row] of variantForm.data.materials.entries()) {
                if (!row.material_item_id) {
                    setVariantClientError(
                        `Pilih bahan baku pada baris ${index + 1}.`,
                    );

                    return;
                }
                if (seenMaterials.has(row.material_item_id)) {
                    setVariantClientError(
                        'Bahan baku yang sama tidak boleh dipilih dua kali.',
                    );

                    return;
                }
                if (!(Number(row.qty_per_pcs) > 0)) {
                    setVariantClientError(
                        `Qty per pcs baris ${index + 1} harus lebih dari 0.`,
                    );

                    return;
                }
                seenMaterials.add(row.material_item_id);
            }

            if (
                variantFormModal > 0 &&
                Number(variantForm.data.sale_price) < variantFormModal
            ) {
                setVariantClientError(
                    `Harga jual tidak boleh kurang dari harga modal (${rupiah(variantFormModal)}).`,
                );

                return;
            }
        }

        setVariantClientError(null);
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setVariantOpen(false);
                setEditingVariant(null);
                variantForm.reset();
            },
        };

        if (editingVariant) {
            variantForm.put(
                route('inventory.items.variants.update', [
                    item.id,
                    editingVariant.id,
                ]),
                options,
            );

            return;
        }

        variantForm.post(
            route('inventory.items.variants.store', item.id),
            options,
        );
    };

    const deleteRecord = () => {
        if (!deleteTarget || deleteProcessing) return;

        setDeleteProcessing(true);
        setDeleteError(null);

        router.delete(
            route('inventory.items.variants.destroy', [
                item.id,
                deleteTarget.id,
            ]),
            {
                preserveScroll: true,
                onError: (errors) => {
                    const [message] = Object.values(errors);
                    setDeleteError(
                        message ?? 'Data tidak dapat dihapus saat ini.',
                    );
                },
                onSuccess: () => setDeleteTarget(null),
                onFinish: () => setDeleteProcessing(false),
            },
        );
    };

    const renderBomRows = (rows: MaterialRow[]) => (
        <div className="table-wrap">
            <table className="data table-refined min-w-[560px]">
                <thead>
                    <tr>
                        <th scope="col">Bahan</th>
                        <th scope="col" className="text-right">
                            Qty / pcs
                        </th>
                        <th scope="col" className="text-right">
                            Waste
                        </th>
                        <th scope="col" className="text-right">
                            Estimasi biaya
                        </th>
                        <th scope="col">Catatan</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((material) => (
                        <tr key={material.id}>
                            <td>
                                <p className="t-strong font-medium">
                                    {material.material_name ?? '—'}
                                </p>
                                <p className="t-muted num font-mono text-[11px]">
                                    {material.material_sku} ·{' '}
                                    {rupiah(material.material_cost)}/
                                    {material.material_unit ?? 'satuan'}
                                </p>
                            </td>
                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                {number(material.qty_per_pcs)}{' '}
                                {material.material_unit ?? ''}
                            </td>
                            <td className="num whitespace-nowrap text-right">
                                {number(material.waste_percent)}%
                            </td>
                            <td className="num whitespace-nowrap text-right font-semibold">
                                {rupiah(materialCost(material))}
                            </td>
                            <td className="t-muted max-w-[220px] truncate">
                                {material.notes ?? '—'}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    return (
        <AuthenticatedLayout>
            <Head title={`${item.name}${item.sku ? ` · ${item.sku}` : ''}`} />

            <PageHeader
                title={item.name}
                subtitle={`${item.sku ? `${item.sku} · ` : ''}${item.category ?? '—'} · ${group.label}`}
                breadcrumb={[
                    { label: 'Inventori' },
                    {
                        label: 'Master Inventori',
                        href: route('inventory.master.items'),
                    },
                    {
                        label: group.label,
                        href: route('inventory.master.items.group', group.key),
                    },
                    { label: item.sku || item.name },
                ]}
                actions={
                    <>
                        {item.sku && (
                            <span className="chip chip-brand">{item.sku}</span>
                        )}
                        <Link
                            href={route(
                                'inventory.master.items.group',
                                group.key,
                            )}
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
                        label="Varian"
                        value={<CountUp value={variants.length} />}
                        icon={Layers}
                        tone="brand"
                        hint="SKU masing-masing varian"
                    />
                    {isFinished ? (
                        <>
                            <StatCard
                                label="Estimasi HPP"
                                value={hppKpiValue}
                                icon={Boxes}
                                tone="warn"
                                hint="estimasi modal dari BOM tiap varian"
                            />
                            <StatCard
                                label="Harga jual"
                                value={saleRange}
                                icon={Wallet}
                                tone="ok"
                                hint="rentang harga jual varian"
                            />
                            <StatCard
                                label="Margin kotor"
                                value={marginRange}
                                icon={Coins}
                                tone="info"
                                hint="harga jual − estimasi HPP"
                            />
                        </>
                    ) : (
                        <>
                            <StatCard
                                label="Harga beli"
                                value={
                                    purchaseRange !== '—'
                                        ? purchaseRange
                                        : rupiah(item.last_purchase_price)
                                }
                                icon={Coins}
                                tone="info"
                                hint="rentang harga beli bahan baku"
                            />
                            <StatCard
                                label="Biaya rata-rata"
                                value={rupiah(item.avg_cost)}
                                icon={Boxes}
                                tone="warn"
                                hint="nilai bahan baku"
                            />
                            <StatCard
                                label="Penjualan"
                                value="—"
                                icon={Wallet}
                                tone="ok"
                                hint="bahan baku tidak dijual langsung"
                            />
                        </>
                    )}
                </KpiGrid>

                <section className="card p-5 sm:p-6">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
                        {[
                            ['SKU barang', item.sku || '—'],
                            ['Kategori', item.category ?? '—'],
                            ['Kategori utama', group.label],
                            ['Satuan dasar', item.base_unit],
                            [
                                'Reorder point',
                                `${number(item.reorder_point)} ${item.base_unit}`,
                            ],
                            ['Status', item.is_active ? 'Aktif' : 'Nonaktif'],
                        ].map(([label, value]) => (
                            <div key={label}>
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    {label}
                                </p>
                                <p className="t-strong num mt-0.5 text-xs font-semibold">
                                    {value}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                <TableCard
                    title={
                        isFinished
                            ? 'Varian & Kebutuhan Bahan'
                            : 'Varian Produk'
                    }
                    description={
                        isFinished
                            ? `${variants.length} varian terdaftar · tiap varian punya SKU, harga jual, dan kebutuhan bahannya sendiri.`
                            : `${variants.length} varian terdaftar · tiap varian punya SKU, harga beli, dan stok sendiri.`
                    }
                    hint={
                        isFinished
                            ? 'Kebutuhan bahan diisi sekalian di form Tambah/Ubah Varian dan bersifat opsional. Harga jual tidak boleh di bawah estimasi modal BOM.'
                            : 'Harga beli bahan baku dikelola per varian; bahan baku tidak dijual langsung.'
                    }
                    action={
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreateVariant}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Varian
                        </button>
                    }
                >
                    {isFinished ? (
                        <div className="space-y-3">
                            {variants.length === 0 ? (
                                <EmptyState
                                    icon={Layers}
                                    title="Belum ada varian"
                                    description="Tambahkan varian seperti warna/ukuran bila produk ini memiliki pilihan; kebutuhan bahannya bisa langsung diisi sekalian di form varian."
                                />
                            ) : (
                                variants.map((variant) => {
                                    const ownMaterials = materials.filter(
                                        (material) =>
                                            material.item_id === variant.id,
                                    );

                                    return (
                                        <div
                                            key={variant.id}
                                            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="chip chip-violet">
                                                            Varian
                                                        </span>
                                                        <span className="num t-strong font-mono text-[11px]">
                                                            {variant.sku}
                                                        </span>
                                                        <span className="t-strong font-medium">
                                                            {variantLabel(
                                                                variant,
                                                            )}
                                                        </span>
                                                        <span
                                                            className={
                                                                variant.is_active
                                                                    ? 'status status-ok'
                                                                    : 'status status-muted'
                                                            }
                                                        >
                                                            <span className="dot" />
                                                            {variant.is_active
                                                                ? 'Aktif'
                                                                : 'Nonaktif'}
                                                        </span>
                                                    </div>
                                                    <p className="t-muted mt-1 text-[11px]">
                                                        Harga jual{' '}
                                                        {variant.sale_price !==
                                                        null
                                                            ? rupiah(
                                                                  variant.sale_price,
                                                              )
                                                            : '—'}{' '}
                                                        · Estimasi HPP{' '}
                                                        {ownMaterials.length > 0
                                                            ? rupiah(
                                                                  variantHpp(
                                                                      variant,
                                                                  ),
                                                              )
                                                            : '—'}
                                                        {ownMaterials.length >
                                                            0 &&
                                                        variant.sale_price !==
                                                            null
                                                            ? ` · Margin ${rupiah(variant.sale_price - variantHpp(variant))}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <ActionMenu
                                                        ariaLabel={`Aksi varian ${variant.sku}`}
                                                        headerMeta={variant.sku}
                                                        items={[
                                                            {
                                                                key: 'edit',
                                                                label: 'Ubah varian & bahan',
                                                                icon: (
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                onClick: () =>
                                                                    openEditVariant(
                                                                        variant,
                                                                    ),
                                                            },
                                                            {
                                                                key: 'delete',
                                                                label: 'Hapus varian',
                                                                icon: (
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                tone: 'danger',
                                                                dividerBefore: true,
                                                                onClick: () =>
                                                                    setDeleteTarget(
                                                                        {
                                                                            id: variant.id,
                                                                            name: variant.sku,
                                                                        },
                                                                    ),
                                                            },
                                                        ]}
                                                    />
                                                </div>
                                            </div>
                                            <div className="mt-3">
                                                {ownMaterials.length > 0 ? (
                                                    renderBomRows(ownMaterials)
                                                ) : (
                                                    <div className="t-muted rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-xs">
                                                        Belum ada kebutuhan
                                                        bahan untuk varian ini.
                                                        Klik “Ubah varian &
                                                        bahan” untuk
                                                        menambahkannya.
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    ) : variants.length === 0 ? (
                        <EmptyState
                            icon={Layers}
                            title="Belum ada varian"
                            description="Tambahkan varian seperti warna/ukuran bila produk ini memiliki pilihan. Varian boleh juga tetap kosong bila barang hanya satu bentuk."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined min-w-[600px]">
                                <thead>
                                    <tr>
                                        <th scope="col">SKU Varian</th>
                                        <th scope="col">Varian</th>
                                        <th scope="col" className="text-right">
                                            Harga beli
                                        </th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {variants.map((variant) => (
                                        <tr
                                            key={variant.id}
                                            onClick={() =>
                                                openEditVariant(variant)
                                            }
                                            className="cursor-pointer"
                                        >
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {variant.sku}
                                            </td>
                                            <td>
                                                <p className="t-strong font-medium">
                                                    {variantLabel(variant)}
                                                </p>
                                                <p className="t-muted text-[11px]">
                                                    {[
                                                        variant.color,
                                                        variant.size,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ') ||
                                                        'Tanpa atribut'}
                                                </p>
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {rupiah(
                                                    variant.last_purchase_price,
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        variant.is_active
                                                            ? 'status status-ok'
                                                            : 'status status-muted'
                                                    }
                                                >
                                                    <span className="dot" />
                                                    {variant.is_active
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
                                                    ariaLabel={`Aksi varian ${variant.sku}`}
                                                    headerMeta={variant.sku}
                                                    items={[
                                                        {
                                                            key: 'edit',
                                                            label: 'Ubah varian',
                                                            icon: (
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                            onClick: () =>
                                                                openEditVariant(
                                                                    variant,
                                                                ),
                                                        },
                                                        {
                                                            key: 'delete',
                                                            label: 'Hapus varian',
                                                            icon: (
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                            tone: 'danger',
                                                            dividerBefore: true,
                                                            onClick: () =>
                                                                setDeleteTarget(
                                                                    {
                                                                        id: variant.id,
                                                                        name: variant.sku,
                                                                    },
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

            <FormDialog
                open={variantOpen}
                size="xl"
                title={
                    editingVariant
                        ? `Ubah Varian ${editingVariant.sku}`
                        : 'Tambah Varian Produk'
                }
                description={
                    isFinished
                        ? 'Varian barang jadi: tentukan SKU, harga jual, dan kebutuhan bahan (opsional).'
                        : 'Varian bahan baku: tentukan SKU, warna/ukuran, dan harga beli.'
                }
                submitLabel={editingVariant ? 'Simpan Varian' : 'Tambah Varian'}
                processing={variantForm.processing}
                onClose={closeVariantForm}
                onSubmit={submitVariant}
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={variantClientError ?? variantForm.errors}
                        title="Periksa isian varian"
                    />
                    <FormSection
                        step={1}
                        title="Identitas Varian"
                        description="SKU wajib unik. Isi warna/ukuran sesuai pilihan produk."
                    >
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field
                                label="SKU varian"
                                htmlFor="variant-sku"
                                required
                                hint={`SKU unik varian, mis. ${item.sku ? `${item.sku}-L-HITAM` : 'JDI-001-L-HITAM'}.`}
                                error={variantForm.errors.sku}
                            >
                                <input
                                    id="variant-sku"
                                    className="input num"
                                    maxLength={50}
                                    placeholder="cth. JDI-001-L-HITAM"
                                    value={variantForm.data.sku}
                                    onChange={(event) =>
                                        variantForm.setData(
                                            'sku',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Warna"
                                htmlFor="variant-color"
                                optional
                                error={variantForm.errors.color}
                            >
                                <input
                                    id="variant-color"
                                    className="input"
                                    maxLength={50}
                                    placeholder="cth. Hitam"
                                    value={variantForm.data.color}
                                    onChange={(event) =>
                                        variantForm.setData(
                                            'color',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Ukuran"
                                htmlFor="variant-size"
                                optional
                                hint="Maks. 10 karakter."
                                error={variantForm.errors.size}
                            >
                                <input
                                    id="variant-size"
                                    className="input"
                                    maxLength={10}
                                    placeholder="cth. L"
                                    value={variantForm.data.size}
                                    onChange={(event) =>
                                        variantForm.setData(
                                            'size',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </FormSection>
                    <FormSection
                        step={2}
                        title={
                            isFinished
                                ? 'Harga Jual & Stok'
                                : 'Harga Beli & Stok'
                        }
                        description={
                            isFinished
                                ? 'Harga jual tidak boleh kurang dari estimasi modal BOM (bila BOM diisi).'
                                : 'Harga beli dipakai untuk bahan baku; bahan baku tidak dijual langsung.'
                        }
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            {isFinished ? (
                                <Field
                                    label="Harga jual"
                                    htmlFor="variant-sale-price"
                                    required
                                    hint={
                                        variantFormModal > 0
                                            ? `Minimal ${rupiah(variantFormModal)} (estimasi modal dari BOM).`
                                            : 'BOM opsional; batas minimal modal aktif bila BOM diisi.'
                                    }
                                    error={variantForm.errors.sale_price}
                                >
                                    <input
                                        id="variant-sale-price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="input num"
                                        placeholder="cth. 195000"
                                        value={variantForm.data.sale_price}
                                        onChange={(event) =>
                                            variantForm.setData(
                                                'sale_price',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            ) : (
                                <Field
                                    label="Harga beli terakhir"
                                    htmlFor="variant-purchase-price"
                                    required
                                    error={
                                        variantForm.errors.last_purchase_price
                                    }
                                >
                                    <input
                                        id="variant-purchase-price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="input num"
                                        placeholder="cth. 45000"
                                        value={
                                            variantForm.data.last_purchase_price
                                        }
                                        onChange={(event) =>
                                            variantForm.setData(
                                                'last_purchase_price',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            )}
                            <Field
                                label="Reorder point"
                                htmlFor="variant-reorder"
                                optional
                                error={variantForm.errors.reorder_point}
                            >
                                <input
                                    id="variant-reorder"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="input num"
                                    value={variantForm.data.reorder_point}
                                    onChange={(event) =>
                                        variantForm.setData(
                                            'reorder_point',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                        <label className="t-body mt-3 flex items-center gap-2 text-xs">
                            <input
                                type="checkbox"
                                checked={variantForm.data.is_active}
                                onChange={(event) =>
                                    variantForm.setData(
                                        'is_active',
                                        event.target.checked,
                                    )
                                }
                            />
                            Varian aktif dan dapat dipilih di transaksi.
                        </label>
                    </FormSection>
                    {isFinished && (
                        <FormSection
                            step={3}
                            title="Kebutuhan Bahan (Opsional)"
                            description="Bisa sekalian isi bahan yang dipakai varian ini; boleh kosong bila tidak ada kebutuhan bahan."
                        >
                            <div className="space-y-2">
                                {variantForm.data.materials.length === 0 ? (
                                    <p className="t-muted rounded-xl border border-dashed border-[var(--border)] px-3 py-3 text-xs">
                                        Belum ada bahan untuk varian ini.
                                    </p>
                                ) : (
                                    variantForm.data.materials.map(
                                        (row, index) => (
                                            <div
                                                key={index}
                                                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                                        Bahan {index + 1}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs text-[var(--bad)]"
                                                        onClick={() =>
                                                            removeVariantMaterialRow(
                                                                index,
                                                            )
                                                        }
                                                        aria-label={`Hapus bahan ${index + 1}`}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                                <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1.8fr)_140px_120px_minmax(0,1.2fr)]">
                                                    <div className="space-y-1">
                                                        <span className="label text-[10px]">
                                                            Bahan baku
                                                        </span>
                                                        <SearchableSelect
                                                            id={`variant-material-${index}`}
                                                            value={
                                                                row.material_item_id
                                                            }
                                                            onChange={(value) =>
                                                                updateVariantMaterialRow(
                                                                    index,
                                                                    'material_item_id',
                                                                    value,
                                                                )
                                                            }
                                                            options={rawOptions}
                                                            placeholder="Pilih bahan baku"
                                                            searchPlaceholder="Cari bahan baku…"
                                                            emptyMessage="Bahan baku tidak ditemukan"
                                                            clearable={false}
                                                            invalid={false}
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="label text-[10px]">
                                                            Qty / pcs
                                                        </span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            step="any"
                                                            className="input num"
                                                            placeholder="cth. 1.5"
                                                            value={
                                                                row.qty_per_pcs
                                                            }
                                                            onChange={(event) =>
                                                                updateVariantMaterialRow(
                                                                    index,
                                                                    'qty_per_pcs',
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="label text-[10px]">
                                                            Waste %
                                                        </span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="100"
                                                            step="0.1"
                                                            className="input num"
                                                            value={
                                                                row.waste_percent
                                                            }
                                                            onChange={(event) =>
                                                                updateVariantMaterialRow(
                                                                    index,
                                                                    'waste_percent',
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="label text-[10px]">
                                                            Catatan
                                                        </span>
                                                        <input
                                                            type="text"
                                                            className="input"
                                                            placeholder="opsional"
                                                            maxLength={255}
                                                            value={row.notes}
                                                            onChange={(event) =>
                                                                updateVariantMaterialRow(
                                                                    index,
                                                                    'notes',
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ),
                                    )
                                )}
                            </div>
                            <button
                                type="button"
                                className="btn btn-soft btn-sm mt-3"
                                onClick={addVariantMaterialRow}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tambah baris bahan
                            </button>
                            <div className="t-muted mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs">
                                <span>
                                    {variantFormModal > 0
                                        ? 'Estimasi modal varian (dari BOM)'
                                        : 'Belum ada BOM — estimasi modal Rp 0'}
                                </span>
                                <strong className="num t-strong font-semibold">
                                    {rupiah(variantFormModal)}
                                </strong>
                            </div>
                        </FormSection>
                    )}
                </div>
            </FormDialog>

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Hapus varian ini?"
                description={
                    deleteTarget
                        ? `Varian “${deleteTarget.name}” akan dihapus.`
                        : undefined
                }
                confirmLabel="Hapus"
                tone="danger"
                processing={deleteProcessing}
                onConfirm={deleteRecord}
                onClose={() => {
                    if (deleteProcessing) return;

                    setDeleteTarget(null);
                    setDeleteError(null);
                }}
            >
                <FormErrorSummary
                    errors={deleteError}
                    title="Data belum dapat dihapus"
                />
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
