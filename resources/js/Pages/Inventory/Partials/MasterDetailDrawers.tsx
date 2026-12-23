import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { rupiah } from '@/lib/format';
import { Link } from '@inertiajs/react';
import { Boxes, Layers, Ruler, Tags, Warehouse } from 'lucide-react';

type Category = {
    id: number;
    code: string;
    name: string;
    group_type?: string;
    description?: string | null;
};

type WarehouseRow = {
    id: number;
    public_token?: string | null;
    code: string;
    name: string;
    warehouse_type: string;
    is_active: boolean;
};

type Unit = {
    id: number;
    unit_name: string;
    conversion_ratio: number;
    is_purchase_unit: boolean;
};

type Item = {
    id: number;
    sku: string;
    name: string;
    category?: { name: string };
    base_unit: string;
    last_purchase_price: number;
    sale_price: number | null;
    reorder_point: number;
    color: string | null;
    size: string | null;
    valuation_method: string;
    is_active: boolean;
    units: Unit[];
};

const warehouseTypeLabel = (type: string) => {
    if (type === 'AKSESORIS') return 'Aksesoris';
    if (type === 'BARANG_JADI') return 'Barang Jadi';
    if (type === 'KAIN') return 'Kain';

    return type;
};

function DrawerFooter({
    onClose,
    onEdit,
    onDelete,
}: {
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <>
            <button
                type="button"
                onClick={onClose}
                className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
            >
                Tutup
            </button>
            <button
                type="button"
                onClick={onEdit}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
            >
                Ubah
            </button>
            <button
                type="button"
                onClick={onDelete}
                className="inline-flex cursor-pointer items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--bad-bg)]"
                style={{ color: 'var(--bad)' }}
            >
                Hapus
            </button>
        </>
    );
}

export function ItemMasterDrawer({
    item,
    onClose,
    onEdit,
    onDelete,
}: {
    item: Item;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Barang"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Boxes className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Barang
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {item.sku}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {item.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            }
        >
            <DrawerHero
                label="Harga beli terakhir"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                }
                value={rupiah(item.last_purchase_price)}
                metaLeft={item.category?.name ?? 'Tanpa kategori'}
                metaRight={`Satuan dasar ${item.base_unit}`}
            />

            <DrawerSection title="Informasi Barang">
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow label="Nama barang" value={item.name} />
                    <InfoRow label="SKU" value={item.sku} mono />
                    <InfoRow
                        label="Kategori"
                        value={item.category?.name ?? '—'}
                    />
                    <InfoRow label="Satuan dasar" value={item.base_unit} mono />
                    <InfoRow
                        label="Harga beli terakhir"
                        value={rupiah(item.last_purchase_price)}
                        mono
                    />
                    <InfoRow
                        label="Harga jual"
                        value={
                            item.sale_price !== null
                                ? rupiah(item.sale_price)
                                : '—'
                        }
                        mono
                    />
                    <InfoRow
                        label="Reorder point"
                        value={`${item.reorder_point} ${item.base_unit}`}
                        mono
                    />
                    <InfoRow
                        label="Metode valuasi"
                        value={
                            item.valuation_method === 'MOVING_AVERAGE'
                                ? 'Rata-rata bergerak'
                                : item.valuation_method
                        }
                    />
                    <InfoRow label="Warna" value={item.color ?? '—'} />
                    <InfoRow label="Ukuran" value={item.size ?? '—'} />
                    <InfoRow
                        label="Status"
                        value={item.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                    <InfoRow
                        label="Jumlah satuan"
                        value={`${item.units.length} satuan`}
                        mono
                    />
                </div>
            </DrawerSection>

            <DrawerSection
                title="Satuan Tambahan"
                icon={<Layers className="h-3.5 w-3.5" />}
            >
                {item.units.length === 0 ? (
                    <p className="t-muted rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-3 text-center text-[11px]">
                        Belum ada satuan tambahan untuk barang ini.
                    </p>
                ) : (
                    <div className="space-y-2">
                        {item.units.map((unit) => (
                            <div
                                key={unit.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-xs"
                            >
                                <div>
                                    <p className="t-strong font-semibold">
                                        {unit.unit_name}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        1 {unit.unit_name} ={' '}
                                        {unit.conversion_ratio} {item.base_unit}
                                        {unit.is_purchase_unit
                                            ? ' · satuan beli'
                                            : ''}
                                    </p>
                                </div>
                                <span className="num font-semibold">
                                    ×{unit.conversion_ratio}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </DrawerSection>
        </DetailDrawer>
    );
}

export function CategoryMasterDrawer({
    category,
    itemCount,
    onClose,
    onEdit,
    onDelete,
}: {
    category: Category;
    itemCount: number;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Kategori"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Tags className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Kategori
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {category.code}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {category.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            }
        >
            <DrawerHero
                label="Kategori barang"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {itemCount > 0 ? 'Terpakai' : 'Kosong'}
                    </span>
                }
                value={category.name}
                metaLeft={category.code}
                metaRight={`${itemCount} barang`}
            />

            <DrawerSection title="Informasi Kategori">
                <div className="space-y-2.5">
                    <InfoRow label="Kode" value={category.code} mono />
                    <InfoRow label="Nama kategori" value={category.name} />
                    <InfoRow
                        label="Kategori utama"
                        value={
                            category.group_type === 'BARANG_JADI'
                                ? 'Barang Jadi'
                                : 'Bahan Baku'
                        }
                    />
                    <InfoRow
                        label="Jumlah barang"
                        value={`${itemCount} barang`}
                        mono
                    />
                    <InfoRow
                        label="Deskripsi"
                        value={category.description?.trim() || '—'}
                        divider
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}

export function WarehouseMasterDrawer({
    warehouse,
    onClose,
    onEdit,
    onDelete,
}: {
    warehouse: WarehouseRow;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Gudang"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Warehouse className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Gudang
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {warehouse.code}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {warehouse.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            }
        >
            <DrawerHero
                label="Gudang penyimpanan"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {warehouse.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                }
                value={warehouse.name}
                metaLeft={warehouse.code}
                metaRight={warehouseTypeLabel(warehouse.warehouse_type)}
            />

            <DrawerSection title="Informasi Gudang">
                <div className="space-y-2.5">
                    <InfoRow label="Kode" value={warehouse.code} mono />
                    <InfoRow label="Nama gudang" value={warehouse.name} />
                    <InfoRow
                        label="Jenis gudang"
                        value={warehouseTypeLabel(warehouse.warehouse_type)}
                    />
                    <InfoRow
                        label="Status"
                        value={warehouse.is_active ? 'Aktif' : 'Nonaktif'}
                        divider
                    />
                </div>
            </DrawerSection>

            {warehouse.public_token && (
                <Link
                    href={route(
                        'inventory.warehouses.stock',
                        warehouse.public_token,
                    )}
                    className="btn btn-soft btn-sm w-full"
                >
                    <Warehouse className="h-3.5 w-3.5" />
                    Buka halaman stok gudang
                </Link>
            )}
        </DetailDrawer>
    );
}

export function UnitMasterDrawer({
    item,
    unit,
    onClose,
    onEdit,
    onDelete,
}: {
    item: Item;
    unit: Unit;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Satuan"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Ruler className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Satuan
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {unit.unit_name}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {item.sku} · {item.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            }
        >
            <DrawerHero
                label="Rasio konversi"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {unit.is_purchase_unit ? 'Satuan beli' : 'Bukan beli'}
                    </span>
                }
                value={`1 ${unit.unit_name} = ${unit.conversion_ratio} ${item.base_unit}`}
                metaLeft={item.sku}
                metaRight={item.category?.name ?? 'Tanpa kategori'}
            />

            <DrawerSection title="Informasi Satuan">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Barang"
                        value={`${item.sku} · ${item.name}`}
                    />
                    <InfoRow
                        label="Satuan dasar barang"
                        value={item.base_unit}
                        mono
                    />
                    <InfoRow label="Nama satuan" value={unit.unit_name} mono />
                    <InfoRow
                        label="Rasio konversi"
                        value={`${unit.conversion_ratio} ${item.base_unit}`}
                        mono
                    />
                    <InfoRow
                        label="Satuan pembelian"
                        value={unit.is_purchase_unit ? 'Ya' : 'Tidak'}
                        divider
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
