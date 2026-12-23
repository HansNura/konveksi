import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { compactRupiah, number, rupiah } from '@/lib/format';
import { ClipboardList, Package } from 'lucide-react';

type OpnameItemDetail = {
    id: number;
    item_id: number;
    name?: string | null;
    sku?: string | null;
    base_unit?: string | null;
    color?: string | null;
    size?: string | null;
    system: number;
    physical: number;
    difference: number;
    reason: string;
    unit_cost: number;
    valuation: number;
};

export type OpnameDetail = {
    id: number;
    number: string;
    warehouse?: string;
    date: string;
    status: string;
    valuation: number;
    conducted_by?: string | null;
    approved_by?: string | null;
    approved_at?: string | null;
    rejection_notes?: string | null;
    created_at?: string | null;
    items_count: number;
    total_difference: number;
    items: OpnameItemDetail[];
};

export const opnameStatusMeta: Record<
    string,
    { label: string; className: string }
> = {
    WAITING_APPROVAL: {
        label: 'Menunggu persetujuan',
        className: 'chip chip-warn',
    },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
};

const reasonLabels: Record<string, string> = {
    KOREKSI: 'Koreksi hitung',
    SUSUT: 'Susut',
    CACAT: 'Cacat',
    RUSAK: 'Rusak',
    HILANG: 'Hilang',
};

const dateLabel = (value: string): string => {
    const [year, month, day] = value.slice(0, 10).split('-');

    return year && month && day ? `${day}/${month}/${year}` : value;
};

export default function OpnameDetailDrawer({
    opname,
    onClose,
}: {
    opname: OpnameDetail;
    onClose: () => void;
}) {
    const status = opnameStatusMeta[opname.status] ?? {
        label: opname.status,
        className: 'chip chip-neutral',
    };

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Stock Opname"
            size="lg"
            header={
                <>
                    <DrawerHeaderIcon>
                        <ClipboardList className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Opname
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {opname.number}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {opname.warehouse ?? '—'} · {dateLabel(opname.date)}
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
                label="Valuasi selisih"
                badge={
                    <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            opname.status === 'APPROVED'
                                ? 'bg-white/20'
                                : opname.status === 'REJECTED'
                                  ? 'bg-black/20'
                                  : 'bg-white/20'
                        }`}
                    >
                        {status.label}
                    </span>
                }
                value={compactRupiah(opname.valuation)}
                metaLeft={`${opname.items_count} baris dihitung`}
                metaRight={dateLabel(opname.date)}
            />

            <DrawerSection title="Informasi Sesi">
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow label="No. opname" value={opname.number} mono />
                    <InfoRow label="Gudang" value={opname.warehouse ?? '—'} />
                    <InfoRow
                        label="Tanggal opname"
                        value={dateLabel(opname.date)}
                        mono
                    />
                    <InfoRow label="Status" value={status.label} />
                    <InfoRow
                        label="Diajukan oleh"
                        value={opname.conducted_by ?? '—'}
                    />
                    <InfoRow
                        label="Waktu pengajuan"
                        value={opname.created_at ?? '—'}
                        mono
                    />
                    <InfoRow
                        label="Disetujui oleh"
                        value={opname.approved_by ?? '—'}
                    />
                    <InfoRow
                        label="Waktu persetujuan"
                        value={opname.approved_at ?? '—'}
                        mono
                    />
                    <InfoRow
                        label="Total qty selisih"
                        value={number(opname.total_difference)}
                        mono
                    />
                    <InfoRow
                        label="Valuasi selisih"
                        value={rupiah(opname.valuation)}
                        mono
                    />
                    {opname.rejection_notes && (
                        <InfoRow
                            label="Alasan penolakan"
                            value={opname.rejection_notes}
                        />
                    )}
                </div>
            </DrawerSection>

            <DrawerSection
                title="Rincian Hitung Fisik"
                icon={<Package className="h-3.5 w-3.5" />}
            >
                <div className="space-y-2">
                    {opname.items.map((item) => {
                        const variant = [
                            item.color ? `Warna ${item.color}` : null,
                            item.size ? `Ukuran ${item.size}` : null,
                        ]
                            .filter(Boolean)
                            .join(' · ');
                        const changed = Math.abs(item.difference) > 0.001;

                        return (
                            <div
                                key={item.id}
                                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="t-strong truncate text-xs font-semibold">
                                            {item.name ?? '—'}
                                        </p>
                                        <p className="t-muted num mt-0.5 truncate font-mono text-[10px]">
                                            {item.sku ?? '—'}
                                            {variant ? ` · ${variant}` : ''}
                                        </p>
                                    </div>
                                    <span
                                        className={
                                            !changed
                                                ? 'chip chip-neutral'
                                                : item.difference > 0
                                                  ? 'chip chip-ok'
                                                  : 'chip chip-bad'
                                        }
                                    >
                                        {changed
                                            ? `${item.difference > 0 ? '+' : '−'}${number(
                                                  Math.abs(item.difference),
                                              )} ${item.base_unit ?? ''}`
                                            : 'Sesuai'}
                                    </span>
                                </div>
                                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                                    <div>
                                        <p className="t-muted text-[10px]">
                                            Stok sistem
                                        </p>
                                        <p className="num t-strong font-semibold">
                                            {number(item.system)}{' '}
                                            {item.base_unit ?? ''}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="t-muted text-[10px]">
                                            Stok fisik
                                        </p>
                                        <p className="num t-strong font-semibold">
                                            {number(item.physical)}{' '}
                                            {item.base_unit ?? ''}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="t-muted text-[10px]">
                                            Alasan
                                        </p>
                                        <p className="t-strong font-semibold">
                                            {reasonLabels[item.reason] ??
                                                item.reason ??
                                                '—'}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="t-muted text-[10px]">
                                            Nilai selisih
                                        </p>
                                        <p className="num t-strong font-semibold">
                                            {rupiah(item.valuation)}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
