import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { rupiah, shortDate } from '@/lib/format';
import {
    ArrowUpRight,
    Building2,
    History,
    Layers,
    Pencil,
} from 'lucide-react';

export type SalaryLevelDetail = {
    id: number;
    code: string;
    name: string;
    level_type: string;
    monthly_amount: number;
    effective_date?: string;
    is_active?: boolean;
    employee_count?: number;
};

export type DivisionAllowanceDetail = {
    id: number;
    code: string;
    name: string;
    rates: Record<
        string,
        { id?: number; amount: number; effective_date?: string }
    >;
    employee_count?: number;
    employee_pjspv_count?: number;
    employee_staff_count?: number;
};

function DrawerFooter({
    onClose,
    onEdit,
    editLabel,
}: {
    onClose: () => void;
    onEdit?: () => void;
    editLabel: string;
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
            {onEdit && (
                <button
                    type="button"
                    onClick={onEdit}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                >
                    <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                    <span>{editLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </button>
            )}
        </>
    );
}

export function SalaryLevelDetailDrawer({
    level,
    canManage,
    onClose,
    onEdit,
    onEditDetails,
}: {
    level: SalaryLevelDetail;
    canManage: boolean;
    onClose: () => void;
    onEdit?: (level: SalaryLevelDetail) => void;
    onEditDetails?: (level: SalaryLevelDetail) => void;
}) {
    const typeLabel = level.level_type === 'STAGE' ? 'Stage' : 'Grade';

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Jenjang / Grade"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Layers className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Jenjang / Grade
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {level.code}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {level.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={
                        canManage && onEditDetails
                            ? () => onEditDetails(level)
                            : undefined
                    }
                    editLabel="Ubah data"
                />
            }
        >
            <DrawerHero
                label="Nominal Bulanan"
                badge={
                    <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            level.level_type === 'STAGE'
                                ? 'bg-violet-50 text-violet-700'
                                : 'bg-emerald-50 text-emerald-700'
                        }`}
                    >
                        {typeLabel}
                    </span>
                }
                value={rupiah(level.monthly_amount)}
                metaLeft={
                    <>
                        <History className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            {level.effective_date
                                ? `Efektif ${shortDate(level.effective_date)}`
                                : 'Belum ada tanggal efektif'}
                        </span>
                    </>
                }
                metaRight={`ID #${level.id}`}
            />

            <DrawerSection title="Informasi Jenjang">
                <div className="space-y-2.5">
                    <InfoRow label="Kode" value={level.code} mono />
                    <InfoRow label="Nama" value={level.name} />
                    <InfoRow label="Tipe" value={typeLabel} />
                    <InfoRow
                        label="Status"
                        value={level.is_active === false ? 'Nonaktif' : 'Aktif'}
                    />
                    <InfoRow
                        label="Pegawai aktif"
                        value={`${level.employee_count ?? 0} pegawai`}
                        mono
                        divider
                    />
                </div>
            </DrawerSection>

            <DrawerSection
                title="Nominal & Masa Berlaku"
                action={
                    canManage && onEdit ? (
                        <button
                            type="button"
                            onClick={() => onEdit(level)}
                            className="t-brand inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)]"
                        >
                            <Pencil className="h-3 w-3" />
                            Ubah nominal
                        </button>
                    ) : undefined
                }
            >
                <div className="space-y-2.5">
                    <InfoRow
                        label="Nominal bulanan"
                        value={rupiah(level.monthly_amount)}
                        mono
                    />
                    <InfoRow
                        label="Tanggal efektif"
                        value={
                            level.effective_date
                                ? shortDate(level.effective_date)
                                : '—'
                        }
                        mono
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}

export function DivisionAllowanceDetailDrawer({
    division,
    canManage,
    onClose,
    onEdit,
    onEditRate,
}: {
    division: DivisionAllowanceDetail;
    canManage: boolean;
    onClose: () => void;
    onEdit?: (division: DivisionAllowanceDetail) => void;
    onEditRate?: (
        division: DivisionAllowanceDetail,
        positionLevel: 'PJ_SPV' | 'STAFF',
    ) => void;
}) {
    const supervisor = division.rates.PJ_SPV ?? { amount: 0 };
    const staff = division.rates.STAFF ?? { amount: 0 };

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Tunjangan Divisi"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Building2 className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Tunjangan Divisi
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {division.code}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {division.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={
                        canManage && onEdit
                            ? () => onEdit(division)
                            : undefined
                    }
                    editLabel="Atur tarif"
                />
            }
        >
            <DrawerHero
                label="Tunjangan Staf / bulan"
                badge={
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        Staf
                    </span>
                }
                value={rupiah(staff.amount)}
                metaLeft={
                    <>
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Per divisi</span>
                    </>
                }
                metaRight={
                    staff.effective_date
                        ? `Efektif ${shortDate(staff.effective_date)}`
                        : 'Belum ada tarif'
                }
            />

            <DrawerSection title="Tarif Tunjangan">
                <div className="space-y-2.5">
                    {(
                        [
                            ['PJ_SPV', 'PJ/SPV', supervisor],
                            ['STAFF', 'Staf', staff],
                        ] as const
                    ).map(([key, label, rate], index) => (
                        <div
                            key={key}
                            className={`flex items-center justify-between gap-3 text-xs ${
                                index > 0
                                    ? 'border-t border-[var(--border)] pt-2.5'
                                    : ''
                            }`}
                        >
                            <span className="t-muted">{label}</span>
                            <span className="flex items-center gap-2">
                                <span className="t-strong num text-right font-semibold">
                                    {rupiah(rate.amount)}
                                </span>
                                {canManage && rate.id && onEditRate && (
                                    <button
                                        type="button"
                                        title={`Ubah tarif ${label}`}
                                        aria-label={`Ubah tarif ${label}`}
                                        onClick={() =>
                                            onEditRate(division, key)
                                        }
                                        className="t-brand grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--brand-soft)] transition-colors hover:bg-[var(--surface-3)]"
                                    >
                                        <Pencil className="h-3 w-3" />
                                    </button>
                                )}
                            </span>
                        </div>
                    ))}
                </div>
            </DrawerSection>

            <DrawerSection title="Pegawai di Divisi">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Total pegawai aktif"
                        value={`${division.employee_count ?? 0} pegawai`}
                        mono
                    />
                    <InfoRow
                        label="PJ/SPV"
                        value={`${division.employee_pjspv_count ?? 0} pegawai`}
                        mono
                    />
                    <InfoRow
                        label="Staf"
                        value={`${division.employee_staff_count ?? 0} pegawai`}
                        mono
                        divider
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Masa Berlaku">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Efektif PJ/SPV"
                        value={
                            supervisor.effective_date
                                ? shortDate(supervisor.effective_date)
                                : '—'
                        }
                        mono
                    />
                    <InfoRow
                        label="Efektif Staf"
                        value={
                            staff.effective_date
                                ? shortDate(staff.effective_date)
                                : '—'
                        }
                        mono
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
