import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { rupiah, shortDate } from '@/lib/format';
import { ArrowUpRight, Coins, Pencil } from 'lucide-react';

export type PieceRateDetail = {
    id: number;
    name: string;
    operation: string;
    item_id?: number | null;
    size?: string | null;
    rate_per_pcs: number;
    reject_deduction_rate: number;
    effective_date: string;
    is_active: boolean;
};

export default function PieceRateDetailDrawer({
    rate,
    modelLabel,
    canManage,
    onClose,
    onEdit,
}: {
    rate: PieceRateDetail;
    modelLabel: string;
    canManage: boolean;
    onClose: () => void;
    onEdit?: (rate: PieceRateDetail) => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Tarif Borongan"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Coins className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Tarif Borongan
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {rate.operation}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {rate.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                    >
                        Tutup
                    </button>
                    {canManage && onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(rate)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Ubah tarif</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Tarif per pcs"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {rate.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                }
                value={rupiah(rate.rate_per_pcs)}
                metaLeft={rate.operation}
                metaRight={`Efektif ${shortDate(rate.effective_date)}`}
            />

            <DrawerSection title="Cakupan Tarif">
                <div className="space-y-2.5">
                    <InfoRow label="Operasi" value={rate.operation} mono />
                    <InfoRow label="Model" value={modelLabel} />
                    <InfoRow
                        label="Ukuran"
                        value={
                            rate.size ? `Ukuran ${rate.size}` : 'Semua ukuran'
                        }
                        mono={!!rate.size}
                    />
                    <InfoRow
                        label="Status"
                        value={rate.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                    <InfoRow label="Nama tarif" value={rate.name} divider />
                </div>
            </DrawerSection>

            <DrawerSection title="Nominal & Masa Berlaku">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Tarif per pcs"
                        value={rupiah(rate.rate_per_pcs)}
                        mono
                    />
                    <InfoRow
                        label="Potongan reject"
                        value={rupiah(rate.reject_deduction_rate)}
                        mono
                    />
                    <InfoRow
                        label="Tanggal efektif"
                        value={shortDate(rate.effective_date)}
                        mono
                        divider
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
