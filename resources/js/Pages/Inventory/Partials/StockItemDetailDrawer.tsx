import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { rupiah } from '@/lib/format';
import { Boxes, Pencil, Warehouse } from 'lucide-react';

type Stock = {
    warehouse_id: number;
    warehouse: string;
    qty: number;
    avg_cost: number;
};

export type StockItemDetail = {
    id: number;
    sku: string;
    name: string;
    category?: string | null;
    group_type?: string | null;
    color?: string | null;
    size?: string | null;
    base_unit: string;
    reorder_point: number;
    avg_cost: number;
    last_purchase_price: number;
    sale_price?: number | null;
    is_active: boolean;
    stocks: Stock[];
};

const qtyNumber = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function StockItemDetailDrawer({
    item,
    warehouseId,
    warehouseName,
    onClose,
    onCorrect,
}: {
    item: StockItemDetail;
    warehouseId: number;
    warehouseName: string;
    onClose: () => void;
    onCorrect?: () => void;
}) {
    const currentStock = item.stocks.find(
        (stock) => stock.warehouse_id === warehouseId,
    );
    const qty = currentStock?.qty ?? 0;
    const avgCost = currentStock?.avg_cost || item.avg_cost || 0;
    const low = qty > 0 && qty <= item.reorder_point;
    const isFinished = item.group_type === 'BARANG_JADI';
    const variantLabel =
        [
            item.color ? `Warna ${item.color}` : null,
            item.size ? `Ukuran ${item.size}` : null,
        ]
            .filter(Boolean)
            .join(' · ') || '—';
    const statusLabel = qty <= 0 ? 'Habis' : low ? 'Menipis' : 'Aman';
    const statusClass =
        qty <= 0
            ? 'bg-[var(--bad-bg)] text-[var(--bad)]'
            : low
              ? 'bg-[var(--warn-bg)] text-[var(--warn)]'
              : 'bg-[var(--ok-bg)] text-[var(--ok)]';
    const orderedStocks = [...item.stocks].sort((a, b) => {
        if (a.warehouse_id === warehouseId) return -1;
        if (b.warehouse_id === warehouseId) return 1;

        return a.warehouse.localeCompare(b.warehouse);
    });

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Barang"
            size="lg"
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
                <div className="flex w-full items-center gap-2">
                    {onCorrect && (
                        <button
                            type="button"
                            onClick={onCorrect}
                            className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-opacity hover:opacity-90"
                        >
                            <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Koreksi stok
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                    >
                        Tutup
                    </button>
                </div>
            }
        >
            <DrawerHero
                label={`Saldo di ${warehouseName}`}
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {statusLabel}
                    </span>
                }
                value={`${qtyNumber(qty)} ${item.base_unit}`}
                metaLeft={item.category ?? 'Tanpa kategori'}
                metaRight={`Reorder ${qtyNumber(item.reorder_point)} ${item.base_unit}`}
            />

            <DrawerSection title="Informasi Varian">
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow label="Nama barang" value={item.name} />
                    <InfoRow label="SKU" value={item.sku} mono />
                    <InfoRow label="Kategori" value={item.category ?? '—'} />
                    <InfoRow label="Warna / ukuran" value={variantLabel} />
                    <InfoRow label="Satuan dasar" value={item.base_unit} mono />
                    <InfoRow
                        label="Reorder point"
                        value={`${qtyNumber(item.reorder_point)} ${item.base_unit}`}
                        mono
                    />
                    <InfoRow
                        label="Status barang"
                        value={item.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                    {isFinished ? (
                        <>
                            <InfoRow
                                label="Harga jual"
                                value={
                                    item.sale_price !== null &&
                                    item.sale_price !== undefined
                                        ? rupiah(item.sale_price)
                                        : '—'
                                }
                                mono
                            />
                            <InfoRow
                                label="Estimasi HPP"
                                value={rupiah(item.avg_cost)}
                                mono
                            />
                        </>
                    ) : (
                        <>
                            <InfoRow
                                label="Harga beli terakhir"
                                value={rupiah(item.last_purchase_price)}
                                mono
                            />
                            <InfoRow
                                label="Biaya rata-rata"
                                value={rupiah(item.avg_cost)}
                                mono
                            />
                        </>
                    )}
                    <InfoRow
                        label="Nilai stok di gudang ini"
                        value={rupiah(qty * avgCost)}
                        mono
                    />
                    <div className="flex items-center justify-end">
                        <span className={`chip ${statusClass}`}>
                            {statusLabel}
                        </span>
                    </div>
                </div>
            </DrawerSection>

            <DrawerSection
                title="Saldo Antar Gudang"
                icon={<Warehouse className="h-3.5 w-3.5" />}
            >
                <div className="space-y-2">
                    {orderedStocks.map((stock) => {
                        const stockQty = stock.qty ?? 0;
                        const stockAvg = stock.avg_cost || item.avg_cost || 0;
                        const stockLow =
                            stockQty > 0 && stockQty <= item.reorder_point;
                        const current = stock.warehouse_id === warehouseId;

                        return (
                            <div
                                key={stock.warehouse_id}
                                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                                    current
                                        ? 'border-[var(--brand)]/50 bg-[var(--brand-soft)]'
                                        : 'border-[var(--border)] bg-[var(--surface-2)]'
                                }`}
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)]">
                                        <Warehouse className="h-3.5 w-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="t-strong truncate text-xs font-semibold">
                                            {stock.warehouse}
                                            {current ? ' · Gudang ini' : ''}
                                        </p>
                                        <p className="t-muted mt-0.5 truncate text-[10px]">
                                            Nilai {rupiah(stockQty * stockAvg)}
                                        </p>
                                    </div>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="num t-strong text-xs font-bold">
                                        {qtyNumber(stockQty)} {item.base_unit}
                                    </p>
                                    <span
                                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                            stockQty <= 0
                                                ? 'bg-[var(--bad-bg)] text-[var(--bad)]'
                                                : stockLow
                                                  ? 'bg-[var(--warn-bg)] text-[var(--warn)]'
                                                  : 'bg-[var(--ok-bg)] text-[var(--ok)]'
                                        }`}
                                    >
                                        {stockQty <= 0
                                            ? 'Kosong'
                                            : stockLow
                                              ? 'Menipis'
                                              : 'Aman'}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
