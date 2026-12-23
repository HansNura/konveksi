import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import CountUp from '@/Components/ui/CountUp';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Boxes,
    Layers,
    Ruler,
    Tags,
    Warehouse,
} from 'lucide-react';

type Category = {
    id: number;
    code: string;
    name: string;
    group_type: string;
};

type Group = {
    key: string;
    type: string;
    label: string;
    description: string;
    subcategory_count: number;
    item_count: number;
    active_item_count: number;
    variant_count: number;
    categories: Category[];
};

export default function InventoryCatalog({
    groups,
}: {
    groups: Group[];
    canManage: boolean;
}) {
    const totalSubcategories = groups.reduce(
        (total, group) => total + group.subcategory_count,
        0,
    );
    const totalItems = groups.reduce(
        (total, group) => total + group.item_count,
        0,
    );
    const totalVariants = groups.reduce(
        (total, group) => total + group.variant_count,
        0,
    );
    const chartData = groups.map((group) => ({
        label: group.label,
        fullLabel: group.description,
        values: [
            {
                value: group.item_count,
                kind: 'brand' as const,
                name: 'Barang',
            },
        ],
    }));

    return (
        <AuthenticatedLayout>
            <Head title="Master Inventori · Data Barang" />

            <PageHeader
                title="Master Inventori · Data Barang"
                subtitle="Pilih kategori utama untuk masuk ke daftar barang sesuai kelompoknya."
                breadcrumb={[
                    { label: 'Inventori' },
                    { label: 'Master Inventori · Data Barang' },
                ]}
                actions={
                    <Link
                        href={route('inventory.master.categories')}
                        className="btn btn-soft btn-sm"
                    >
                        <Tags className="h-3.5 w-3.5" />
                        Kelola Subkategori
                    </Link>
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan master inventori"
                    tabs={[
                        {
                            label: 'Data Barang',
                            href: route('inventory.master.items'),
                            active: true,
                        },
                        {
                            label: 'Kategori',
                            href: route('inventory.master.categories'),
                            active: false,
                        },
                        {
                            label: 'Gudang',
                            href: route('inventory.master.warehouses'),
                            active: false,
                        },
                    ]}
                />
            </div>

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Kategori utama"
                        value={<CountUp value={groups.length} />}
                        icon={Layers}
                        tone="brand"
                        hint="Bahan baku & barang jadi"
                    />
                    <StatCard
                        label="Subkategori"
                        value={<CountUp value={totalSubcategories} />}
                        icon={Tags}
                        tone="violet"
                        hint="bisa diatur di tab Kategori"
                    />
                    <StatCard
                        label="Total barang"
                        value={<CountUp value={totalItems} />}
                        icon={Boxes}
                        tone="info"
                        hint="produk utama per kategori"
                    />
                    <StatCard
                        label="Varian"
                        value={<CountUp value={totalVariants} />}
                        icon={Ruler}
                        tone="ok"
                        hint="punya SKU masing-masing"
                    />
                </KpiGrid>

                {chartData.length > 0 && (
                    <ChartCard
                        title="Barang per Kategori Utama"
                        description="Jumlah produk utama pada kelompok bahan baku dan barang jadi."
                    >
                        <ChartBars data={chartData} height={170} />
                    </ChartCard>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                    {groups.map((group) => (
                        <Link
                            key={group.key}
                            href={route(
                                'inventory.master.items.group',
                                group.key,
                            )}
                            className="card hover:border-[var(--brand)]/50 group flex flex-col justify-between gap-4 p-5 text-left transition-colors sm:p-6"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                                            {group.type === 'BAHAN_BAKU' ? (
                                                <Boxes className="h-5 w-5" />
                                            ) : (
                                                <Warehouse className="h-5 w-5" />
                                            )}
                                        </span>
                                        <div>
                                            <h2 className="display t-strong text-base font-bold">
                                                {group.label}
                                            </h2>
                                            <p className="t-muted mt-0.5 text-[11px]">
                                                {group.subcategory_count}{' '}
                                                subkategori · {group.item_count}{' '}
                                                barang
                                            </p>
                                        </div>
                                    </div>
                                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-2)] transition-transform group-hover:translate-x-0.5" />
                                </div>
                                <p className="t-body mt-3 text-xs leading-relaxed">
                                    {group.description}
                                </p>

                                <div className="mt-4 flex flex-wrap gap-1.5">
                                    {group.categories.length === 0 ? (
                                        <span className="t-muted rounded-full border border-dashed border-[var(--border)] px-2.5 py-1 text-[10px]">
                                            Belum ada subkategori
                                        </span>
                                    ) : (
                                        group.categories.map((category) => (
                                            <span
                                                key={category.id}
                                                className="chip chip-neutral"
                                            >
                                                {category.name}
                                            </span>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-4">
                                <div>
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Barang aktif
                                    </p>
                                    <p className="num t-strong mt-0.5 text-sm font-bold">
                                        {group.active_item_count}
                                    </p>
                                </div>
                                <div>
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Varian
                                    </p>
                                    <p className="num t-strong mt-0.5 text-sm font-bold">
                                        {group.variant_count}
                                    </p>
                                </div>
                                <div>
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Subkategori
                                    </p>
                                    <p className="num t-strong mt-0.5 text-sm font-bold">
                                        {group.subcategory_count}
                                    </p>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
