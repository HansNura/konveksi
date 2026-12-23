import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { number, rupiah } from '@/lib/format';
import { Boxes, History, Warehouse } from 'lucide-react';

export type MutationDetail = {
    id: number;
    item: string;
    sku?: string | null;
    base_unit?: string | null;
    category?: string | null;
    color?: string | null;
    size?: string | null;
    warehouse: string;
    type: string;
    reference: string;
    reference_type?: string | null;
    reference_id?: number | null;
    qty_in: number;
    qty_out: number;
    balance_after?: number | null;
    unit_cost?: number | null;
    value_delta?: number | null;
    created_by?: string | null;
    lot_number?: string | null;
    lot_color?: string | null;
    voided?: boolean;
    void_reason?: string | null;
    can_void?: boolean;
    notes?: string | null;
    created_at: string;
};

export const mutationTypeLabels: Record<string, string> = {
    IN: 'Masuk (IN)',
    OUT: 'Keluar (OUT)',
    VOID: 'Void',
    VOID_REVERSAL: 'Jurnal balik',
    INITIAL_BALANCE: 'Saldo awal',
    GOODS_RECEIPT: 'Penerimaan',
    TRANSFER_IN: 'Transfer masuk',
    TRANSFER_OUT: 'Transfer keluar',
    PRODUCTION_IN: 'Produksi masuk',
    PRODUCTION_OUT: 'Produksi keluar',
    PRODUCTION_RETURN: 'Retur produksi',
    DISPATCH_OUT: 'Pengiriman keluar',
    DISPATCH_CANCEL: 'Pembatalan kirim',
    DISPATCH_RETURN: 'Retur kirim',
    OPNAME_ADJUSTMENT: 'Opname',
    MANUAL_CORRECTION: 'Koreksi manual',
};

const referenceTypeLabels: Record<string, string> = {
    inventory_items: 'Master barang',
    goods_receipts: 'Penerimaan barang',
    warehouse_transfers: 'Transfer gudang',
    spk_productions: 'Produksi SPK',
    delivery_orders: 'Pengiriman barang',
    stock_opnames: 'Stock opname',
    void_transactions: 'Void transaksi',
    manual_corrections: 'Koreksi stok manual',
};

export default function MutationDetailDrawer({
    row,
    onClose,
}: {
    row: MutationDetail;
    onClose: () => void;
}) {
    const unit = row.base_unit ?? '';
    const variantLabel =
        [
            row.color ? `Warna ${row.color}` : null,
            row.size ? `Ukuran ${row.size}` : null,
        ]
            .filter(Boolean)
            .join(' · ') || '—';
    const typeLabel = mutationTypeLabels[row.type] ?? row.type;
    const qtyChange =
        row.qty_in > 0
            ? `+${number(row.qty_in)} ${unit}`
            : row.qty_out > 0
              ? `−${number(row.qty_out)} ${unit}`
              : `0 ${unit}`;
    const valueDelta = Number(row.value_delta ?? 0);
    const valueDeltaLabel =
        valueDelta > 0
            ? `+ ${rupiah(valueDelta)}`
            : valueDelta < 0
              ? `− ${rupiah(Math.abs(valueDelta))}`
              : rupiah(0);

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Mutasi Stok"
            size="lg"
            header={
                <>
                    <DrawerHeaderIcon>
                        <History className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Mutasi
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {row.reference}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {row.item} · {row.created_at}
                        </p>
                    </div>
                </>
            }
            footer={
                <button
                    type="button"
                    onClick={onClose}
                    className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                >
                    Tutup
                </button>
            }
        >
            <DrawerHero
                label={
                    row.qty_in > 0
                        ? 'Stok masuk'
                        : row.qty_out > 0
                          ? 'Stok keluar'
                          : 'Perubahan stok'
                }
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {row.voided ? 'Sudah di-void' : typeLabel}
                    </span>
                }
                value={qtyChange}
                metaLeft={row.warehouse}
                metaRight={row.created_at}
            />

            <DrawerSection
                title="Barang & Gudang"
                icon={<Boxes className="h-3.5 w-3.5" />}
            >
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow label="Nama barang" value={row.item} />
                    <InfoRow label="SKU" value={row.sku || '—'} mono />
                    <InfoRow label="Kategori" value={row.category ?? '—'} />
                    <InfoRow label="Warna / ukuran" value={variantLabel} />
                    <InfoRow label="Satuan dasar" value={unit || '—'} mono />
                    <InfoRow label="Gudang" value={row.warehouse || '—'} />
                    {row.lot_number && (
                        <InfoRow
                            label="Nomor lot"
                            value={row.lot_number}
                            mono
                        />
                    )}
                    {row.lot_color && (
                        <InfoRow label="Warna lot" value={row.lot_color} />
                    )}
                </div>
            </DrawerSection>

            <DrawerSection
                title="Detail Transaksi"
                icon={<Warehouse className="h-3.5 w-3.5" />}
            >
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow label="Jenis mutasi" value={typeLabel} />
                    <InfoRow label="Waktu" value={row.created_at} mono />
                    <InfoRow
                        label="Referensi"
                        value={row.reference || '—'}
                        mono
                    />
                    <InfoRow
                        label="Jenis referensi"
                        value={
                            row.reference_type
                                ? (referenceTypeLabels[row.reference_type] ??
                                  row.reference_type)
                                : '—'
                        }
                    />
                    <InfoRow
                        label="ID referensi"
                        value={
                            row.reference_id !== null &&
                            row.reference_id !== undefined
                                ? String(row.reference_id)
                                : '—'
                        }
                        mono
                    />
                    <InfoRow
                        label="Dicatat oleh"
                        value={row.created_by ?? '—'}
                    />
                    <InfoRow
                        label="Status transaksi"
                        value={
                            row.voided
                                ? 'Sudah di-void'
                                : row.can_void
                                  ? 'Aktif — masih bisa di-void'
                                  : 'Aktif'
                        }
                    />
                    <InfoRow label="Catatan" value={row.notes || '—'} />
                    {row.voided && row.void_reason && (
                        <InfoRow label="Alasan void" value={row.void_reason} />
                    )}
                </div>
            </DrawerSection>

            <DrawerSection title="Dampak Stok">
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow
                        label="Qty masuk"
                        value={
                            row.qty_in > 0
                                ? `${number(row.qty_in)} ${unit}`
                                : '—'
                        }
                        mono
                    />
                    <InfoRow
                        label="Qty keluar"
                        value={
                            row.qty_out > 0
                                ? `${number(row.qty_out)} ${unit}`
                                : '—'
                        }
                        mono
                    />
                    <InfoRow
                        label="Saldo setelah mutasi"
                        value={
                            row.balance_after === null ||
                            row.balance_after === undefined
                                ? '—'
                                : `${number(row.balance_after)} ${unit}`
                        }
                        mono
                    />
                    <InfoRow
                        label="Biaya satuan"
                        value={rupiah(row.unit_cost ?? 0)}
                        mono
                    />
                    <InfoRow
                        label="Nilai perubahan"
                        value={valueDeltaLabel}
                        mono
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
