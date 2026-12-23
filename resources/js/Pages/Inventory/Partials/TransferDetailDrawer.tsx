import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { number } from '@/lib/format';
import { ArrowLeftRight, Package } from 'lucide-react';

type TransferItem = {
    id: number;
    item_id: number;
    sku?: string | null;
    name?: string | null;
    color?: string | null;
    size?: string | null;
    base_unit?: string | null;
    qty: number;
};

export type TransferDetail = {
    id: number;
    transfer_number: string;
    from_warehouse: string;
    to_warehouse: string;
    transfer_date: string;
    status: string;
    notes?: string | null;
    items_count: number;
    total_qty: number;
    items: TransferItem[];
};

const dateLabel = (value: string): string => {
    const [year, month, day] = value.slice(0, 10).split('-');

    return year && month && day ? `${day}/${month}/${year}` : value;
};

export default function TransferDetailDrawer({
    transfer,
    onClose,
}: {
    transfer: TransferDetail;
    onClose: () => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Transfer Stok"
            size="lg"
            header={
                <>
                    <DrawerHeaderIcon>
                        <ArrowLeftRight className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Transfer
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {transfer.transfer_number}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {dateLabel(transfer.transfer_date)}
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
                label="Total qty dipindahkan"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {transfer.status === 'COMPLETED'
                            ? 'Selesai'
                            : transfer.status}
                    </span>
                }
                value={number(transfer.total_qty)}
                metaLeft={`${transfer.items_count} baris barang`}
                metaRight={dateLabel(transfer.transfer_date)}
            />

            <DrawerSection title="Rute Transfer">
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow
                        label="No. transfer"
                        value={transfer.transfer_number}
                        mono
                    />
                    <InfoRow
                        label="Tanggal"
                        value={dateLabel(transfer.transfer_date)}
                    />
                    <InfoRow
                        label="Gudang asal"
                        value={transfer.from_warehouse}
                    />
                    <InfoRow
                        label="Gudang tujuan"
                        value={transfer.to_warehouse}
                    />
                    <InfoRow
                        label="Status"
                        value={
                            transfer.status === 'COMPLETED'
                                ? 'Selesai'
                                : transfer.status
                        }
                    />
                    <InfoRow label="Catatan" value={transfer.notes || '—'} />
                </div>
            </DrawerSection>

            <DrawerSection
                title="Barang Dipindahkan"
                icon={<Package className="h-3.5 w-3.5" />}
            >
                {transfer.items.length === 0 ? (
                    <p className="t-muted text-xs">
                        Tidak ada baris barang pada transfer ini.
                    </p>
                ) : (
                    <div className="space-y-2">
                        {transfer.items.map((line) => (
                            <div
                                key={line.id}
                                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)]">
                                        <Package className="h-3.5 w-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="t-strong truncate text-xs font-semibold">
                                            {line.name ?? '—'}
                                        </p>
                                        <p className="t-muted num mt-0.5 truncate font-mono text-[10px]">
                                            {line.sku ?? '—'}
                                            {(line.color || line.size) &&
                                                ` · ${[
                                                    line.color
                                                        ? `Warna ${line.color}`
                                                        : null,
                                                    line.size
                                                        ? `Ukuran ${line.size}`
                                                        : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}`}
                                        </p>
                                    </div>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="num t-strong text-xs font-bold">
                                        {number(line.qty)}{' '}
                                        {line.base_unit ?? ''}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        {transfer.from_warehouse} →{' '}
                                        {transfer.to_warehouse}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </DrawerSection>
        </DetailDrawer>
    );
}
