import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { rupiah, shortDate } from '@/lib/format';
import {
    AlertTriangle,
    ArrowUpRight,
    Pencil,
    Sliders,
} from 'lucide-react';
import {
    appliesToLabel,
    configMeta,
    displayConfigValue,
    displayValueType,
    type Config,
    type Penalty,
} from './payrollConfigMeta';

export function ParameterDetailDrawer({
    config,
    onClose,
    onEdit,
}: {
    config: Config;
    onClose: () => void;
    onEdit?: (config: Config) => void;
}) {
    const meta = configMeta(config);

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Parameter Payroll"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Sliders className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Parameter
                            </h2>
                            <span className="chip chip-neutral text-[10px]">
                                {displayValueType(config.value_type)}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {config.config_key}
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
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(config)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Ubah parameter</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Nilai aktif"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {displayValueType(config.value_type)}
                    </span>
                }
                value={displayConfigValue(config)}
                metaLeft={meta.label}
                metaRight={`Efektif ${shortDate(config.effective_date)}`}
            />

            <DrawerSection title="Parameter">
                <div className="space-y-2.5">
                    <InfoRow label="Nama" value={meta.label} />
                    <InfoRow label="Kunci" value={config.config_key} mono />
                    <InfoRow
                        label="Deskripsi"
                        value={config.description || meta.description}
                        divider
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Nilai & Rumus">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Nilai aktif"
                        value={displayConfigValue(config)}
                        mono
                    />
                    <InfoRow label="Tipe nilai" value={displayValueType(config.value_type)} />
                    <InfoRow
                        label="Tanggal efektif"
                        value={shortDate(config.effective_date)}
                        mono
                    />
                    <InfoRow
                        label="Rumus"
                        value={meta.formula}
                        divider
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}

export function PenaltyDetailDrawer({
    penalty,
    penaltyRate,
    onClose,
    onEdit,
}: {
    penalty: Penalty;
    penaltyRate: number;
    onClose: () => void;
    onEdit?: (penalty: Penalty) => void;
}) {
    const amount = Number(penalty.point_value) * penaltyRate;

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Aturan Poin"
            header={
                <>
                    <DrawerHeaderIcon>
                        <AlertTriangle className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Aturan Poin
                            </h2>
                            <span className="chip chip-neutral text-[10px]">
                                {penalty.violation_code}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {penalty.violation_name}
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
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(penalty)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Ubah aturan</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Denda per pelanggaran"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {Number(penalty.point_value)} poin
                    </span>
                }
                value={rupiah(amount)}
                metaLeft={appliesToLabel(penalty.applies_to)}
                metaRight={`Efektif ${shortDate(penalty.effective_date)}`}
            />

            <DrawerSection title="Aturan Pelanggaran">
                <div className="space-y-2.5">
                    <InfoRow label="Kode" value={penalty.violation_code} mono />
                    <InfoRow label="Nama aturan" value={penalty.violation_name} />
                    <InfoRow
                        label="Kategori"
                        value={appliesToLabel(penalty.applies_to)}
                    />
                    <InfoRow
                        label="Efek tunjangan"
                        value={
                            penalty.affects_attendance_allowance
                                ? 'Hanguskan tunjangan kehadiran'
                                : 'Hanya denda poin'
                        }
                        divider
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Poin & Masa Berlaku">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Poin pelanggaran"
                        value={`${Number(penalty.point_value)} poin`}
                        mono
                    />
                    <InfoRow
                        label="Tarif denda per poin"
                        value={rupiah(penaltyRate)}
                        mono
                    />
                    <InfoRow label="Denda" value={rupiah(amount)} mono />
                    <InfoRow
                        label="Tanggal efektif"
                        value={shortDate(penalty.effective_date)}
                        mono
                    />
                    {penalty.description && (
                        <InfoRow
                            label="Deskripsi"
                            value={penalty.description}
                            divider
                        />
                    )}
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
