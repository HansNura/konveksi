import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { number, rupiah } from '@/lib/format';
import {
    ArrowUpRight,
    CalendarDays,
    Clock,
    FileText,
    Pencil,
    TriangleAlert,
    Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type AttendancePenalty = {
    code: string;
    label: string;
    count: number;
    point_value: number;
    points: number;
    blocks_allowance: boolean;
};

export type AttendanceSummary = {
    hadir_days: number;
    dinas_luar_days: number;
    alpa_days: number;
    izin_days: number;
    sick_days: number;
    late_1_count: number;
    late_2_count: number;
    overtime_hours: number;
    penalties: AttendancePenalty[];
};

export type PayrollRates = {
    attendance_allowance_daily: number;
    overtime_rate_per_hour: number;
    absence_divisor_days: number;
    sick_days_per_penalty: number;
    penalty_rupiah_per_point: number;
    deduction_ceiling_percent: number;
};

export type PayrollItemDetail = {
    id: number;
    employee: string;
    nip: string;
    division?: string;
    salary_level: string;
    employment_status: string;
    pay_scheme: string;
    attendance_days: number;
    base_salary: number;
    daily_allowance: number;
    overtime_hours: number;
    overtime_amount: number;
    position_allowance: number;
    piece_rate_pcs: number;
    piece_rate_amount: number;
    absence_days_effective: number;
    absence_deduction: number;
    sick_days_raw: number;
    total_penalty_points: number;
    penalty_deduction: number;
    cash_advance_deduction: number;
    adjustment_amount: number;
    adjustment_note?: string | null;
    notes?: string | null;
    attendance: AttendanceSummary;
    net_salary: number;
    take_home_pay: number;
    carry_forward_debt: number;
    slip_url: string;
    slip_preview_url?: string;
};

function CalcRow({
    label,
    hint,
    value,
    tone,
    divider = false,
}: {
    label: string;
    hint?: string;
    value: string;
    tone?: 'brand' | 'bad' | 'ok';
    divider?: boolean;
}) {
    const color =
        tone === 'bad'
            ? 'var(--bad)'
            : tone === 'ok'
              ? 'var(--ok)'
              : tone === 'brand'
                ? 'var(--brand)'
                : undefined;

    return (
        <div
            className={`flex items-start justify-between gap-3 text-xs ${
                divider ? 'border-t border-[var(--border)] pt-2.5' : ''
            }`}
        >
            <div className="min-w-0">
                <span className="t-muted">{label}</span>
                {hint && (
                    <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                        {hint}
                    </p>
                )}
            </div>
            <span
                className="num t-strong shrink-0 text-right font-semibold"
                style={color ? { color } : undefined}
            >
                {value}
            </span>
        </div>
    );
}

function AttendanceTile({
    label,
    value,
    hint,
    icon,
}: {
    label: string;
    value: string;
    hint: string;
    icon: ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="flex items-center gap-1.5">
                {icon}
                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                    {label}
                </p>
            </div>
            <p className="num t-strong mt-1 text-sm font-bold">{value}</p>
            <p className="t-muted mt-0.5 text-[10px] leading-relaxed">{hint}</p>
        </div>
    );
}

export default function PayrollItemDetailDrawer({
    item,
    rates,
    payrollNumber,
    canSeeSlips,
    canAdjust,
    onClose,
    onAdjust,
    onPreviewSlip,
}: {
    item: PayrollItemDetail;
    rates: PayrollRates;
    payrollNumber: string;
    canSeeSlips: boolean;
    canAdjust: boolean;
    onClose: () => void;
    onAdjust?: (item: PayrollItemDetail) => void;
    onPreviewSlip?: (item: PayrollItemDetail) => void;
}) {
    const attendance = item.attendance;
    const totalEarnings =
        item.base_salary +
        item.daily_allowance +
        item.overtime_amount +
        item.position_allowance +
        item.piece_rate_amount;
    const totalDeduction =
        item.absence_deduction +
        item.penalty_deduction +
        item.cash_advance_deduction;
    const adjustment = item.adjustment_amount ?? 0;
    const previousDebtDeduction = Math.max(
        0,
        Math.round(
            (totalEarnings - totalDeduction + adjustment - item.net_salary) *
                100,
        ) / 100,
    );
    const lateTotal = attendance.late_1_count + attendance.late_2_count;
    const absentTotal =
        attendance.alpa_days + attendance.izin_days + attendance.sick_days;
    const allowanceBlocked = attendance.penalties.some(
        (penalty) => penalty.blocks_allowance && penalty.count > 0,
    );
    const expectedPenalty =
        item.total_penalty_points * rates.penalty_rupiah_per_point;
    const overtimeHint =
        item.overtime_hours > 0
            ? `${number(item.overtime_hours)} jam × ${rupiah(
                  rates.overtime_rate_per_hour,
              )}/jam`
            : item.pay_scheme === 'BORONGAN'
              ? 'Skema BORONGAN: lembur tidak dihitung'
              : 'Tidak ada lembur pada periode ini';
    const dailyAllowanceHint =
        item.daily_allowance > 0
            ? `${item.attendance_days} hari × ${rupiah(
                  rates.attendance_allowance_daily,
              )}`
            : item.pay_scheme !== 'BULANAN' && item.pay_scheme !== 'CAMPURAN'
              ? `Skema ${item.pay_scheme}: tunjangan hadir tidak diberikan`
              : allowanceBlocked
                ? 'Diblokir karena pelanggaran ALPA/IZIN'
                : `${item.attendance_days} hari × ${rupiah(
                      rates.attendance_allowance_daily,
                  )}`;

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Gaji Pegawai"
            size="xl"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Wallet className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Gaji Pegawai
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {item.salary_level}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {item.employee} · {item.nip}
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
                    {canAdjust && onAdjust && (
                        <button
                            type="button"
                            onClick={() => onAdjust(item)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Sesuaikan</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                    {!canAdjust && canSeeSlips && onPreviewSlip && (
                        <button
                            type="button"
                            onClick={() => onPreviewSlip(item)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <FileText className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Preview Slip</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Gaji bersih (Net)"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {item.attendance_days} hari hadir
                    </span>
                }
                value={rupiah(item.net_salary)}
                metaLeft={`Grade ${item.salary_level} · ${item.pay_scheme}`}
                metaRight={item.division ?? 'Tanpa divisi'}
            />

            <div className="grid items-start gap-4 md:grid-cols-2">
                <div className="space-y-4">
                    <DrawerSection title="Pegawai & Skema">
                        <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                            <InfoRow label="Nama" value={item.employee} />
                            <InfoRow label="NIP" value={item.nip} mono />
                            <InfoRow
                                label="Divisi"
                                value={item.division ?? '—'}
                            />
                            <InfoRow
                                label="Grade"
                                value={item.salary_level}
                                mono
                            />
                            <InfoRow
                                label="Status kepegawaian"
                                value={item.employment_status}
                            />
                            <InfoRow
                                label="Skema bayar"
                                value={item.pay_scheme}
                            />
                            <InfoRow
                                label="Payroll"
                                value={payrollNumber}
                                mono
                            />
                        </div>
                    </DrawerSection>

                    <DrawerSection
                        title="Kehadiran & Poin"
                        icon={<CalendarDays className="h-3.5 w-3.5" />}
                    >
                        <div className="grid grid-cols-2 gap-2">
                            <AttendanceTile
                                label="Hadir"
                                value={`${item.attendance_days} hari`}
                                hint={`Hadir ${attendance.hadir_days} · Dinas luar ${attendance.dinas_luar_days}`}
                                icon={<CalendarDays className="h-3.5 w-3.5" />}
                            />
                            <AttendanceTile
                                label="Tidak hadir"
                                value={`${absentTotal} hari`}
                                hint={`Alpa ${attendance.alpa_days} · Izin ${attendance.izin_days} · Sakit ${attendance.sick_days}`}
                                icon={<TriangleAlert className="h-3.5 w-3.5" />}
                            />
                            <AttendanceTile
                                label="Terlambat"
                                value={`${lateTotal}×`}
                                hint={`Telat 1: ${attendance.late_1_count}× · Telat 2: ${attendance.late_2_count}×`}
                                icon={<Clock className="h-3.5 w-3.5" />}
                            />
                            <AttendanceTile
                                label="Lembur"
                                value={`${number(attendance.overtime_hours)} jam`}
                                hint={`Tarif ${rupiah(rates.overtime_rate_per_hour)}/jam`}
                                icon={<Clock className="h-3.5 w-3.5" />}
                            />
                            <AttendanceTile
                                label="Absen efektif"
                                value={`${number(item.absence_days_effective)} hari`}
                                hint={`Sakit tercatat ${number(item.sick_days_raw)} hari · ${number(rates.sick_days_per_penalty)} hari sakit beruntun = 1 hari`}
                                icon={<TriangleAlert className="h-3.5 w-3.5" />}
                            />
                            <AttendanceTile
                                label="Poin pelanggaran"
                                value={`${number(item.total_penalty_points)} poin`}
                                hint={`${rupiah(rates.penalty_rupiah_per_point)} per poin`}
                                icon={<TriangleAlert className="h-3.5 w-3.5" />}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                Rincian poin
                            </p>
                            {attendance.penalties.length === 0 ? (
                                <p className="t-muted rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-3 text-center text-[11px]">
                                    Tidak ada poin pelanggaran pada periode ini.
                                </p>
                            ) : (
                                attendance.penalties.map((penalty) => (
                                    <div
                                        key={penalty.code}
                                        className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <p className="t-strong font-semibold">
                                                {penalty.label}
                                            </p>
                                            <p className="t-muted mt-0.5 text-[10px]">
                                                {penalty.code} · {penalty.count}
                                                ×
                                                {penalty.blocks_allowance
                                                    ? ' · memblokir tunjangan hadir'
                                                    : ''}
                                            </p>
                                        </div>
                                        <span className="num shrink-0 text-right font-bold text-[var(--bad)]">
                                            {number(penalty.points)} poin
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </DrawerSection>
                </div>

                <div className="space-y-4">
                    <DrawerSection title="Komponen Pendapatan">
                        <div className="space-y-2.5">
                            <CalcRow
                                label="Gaji pokok"
                                hint={`Grade ${item.salary_level} · skema ${item.pay_scheme}`}
                                value={rupiah(item.base_salary)}
                            />
                            <CalcRow
                                label="Tunjangan hadir"
                                hint={dailyAllowanceHint}
                                value={rupiah(item.daily_allowance)}
                            />
                            <CalcRow
                                label="Lembur"
                                hint={overtimeHint}
                                value={rupiah(item.overtime_amount)}
                            />
                            <CalcRow
                                label="Tunjangan jabatan"
                                value={rupiah(item.position_allowance)}
                            />
                            <CalcRow
                                label="Borongan"
                                hint={
                                    item.piece_rate_pcs > 0
                                        ? `${number(item.piece_rate_pcs)} pcs selesai`
                                        : 'Tidak ada hasil borongan'
                                }
                                value={rupiah(item.piece_rate_amount)}
                            />
                            <CalcRow
                                label="Total pendapatan (bruto)"
                                value={rupiah(totalEarnings)}
                                divider
                            />
                        </div>
                    </DrawerSection>

                    <DrawerSection title="Potongan">
                        <div className="space-y-2.5">
                            <CalcRow
                                label="Potongan absen"
                                hint={`${number(item.absence_days_effective)} hari efektif · ${number(item.sick_days_raw)} hari sakit tercatat · pembagi ${number(rates.absence_divisor_days)} hari`}
                                value={rupiah(item.absence_deduction)}
                            />
                            <CalcRow
                                label="Denda poin"
                                hint={
                                    `${number(item.total_penalty_points)} poin × ${rupiah(
                                        rates.penalty_rupiah_per_point,
                                    )}` +
                                    (item.penalty_deduction + 0.01 <
                                    expectedPenalty
                                        ? ` · dibatasi plafon ${number(
                                              rates.deduction_ceiling_percent,
                                          )}%`
                                        : '')
                                }
                                value={rupiah(item.penalty_deduction)}
                            />
                            <CalcRow
                                label="Kasbon"
                                hint={
                                    item.cash_advance_deduction > 0
                                        ? 'Potongan kasbon aktif pada periode ini'
                                        : 'Tidak ada potongan kasbon'
                                }
                                value={rupiah(item.cash_advance_deduction)}
                            />
                            <CalcRow
                                label="Total potongan"
                                value={rupiah(totalDeduction)}
                                divider
                            />
                        </div>
                    </DrawerSection>

                    <DrawerSection
                        title="Perhitungan Gaji Net"
                        action={
                            canSeeSlips && onPreviewSlip ? (
                                <button
                                    type="button"
                                    onClick={() => onPreviewSlip(item)}
                                    className="t-brand inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)]"
                                >
                                    <FileText className="h-3 w-3" />
                                    Preview slip
                                </button>
                            ) : undefined
                        }
                    >
                        <div className="space-y-2.5">
                            <CalcRow
                                label="Total pendapatan bruto"
                                value={rupiah(totalEarnings)}
                            />
                            <CalcRow
                                label="Total potongan"
                                hint="Absen + denda poin + kasbon"
                                value={`− ${rupiah(totalDeduction)}`}
                                tone="bad"
                            />
                            {previousDebtDeduction > 0 && (
                                <CalcRow
                                    label="Hutang bawa sebelumnya"
                                    hint="Sisa gaji minus dari payroll sebelumnya yang ikut dipotong"
                                    value={`− ${rupiah(previousDebtDeduction)}`}
                                    tone="bad"
                                />
                            )}
                            {adjustment !== 0 && (
                                <CalcRow
                                    label="Penyesuaian"
                                    hint={
                                        item.adjustment_note
                                            ? item.adjustment_note
                                            : undefined
                                    }
                                    value={`${adjustment > 0 ? '+' : '−'} ${rupiah(
                                        Math.abs(adjustment),
                                    )}`}
                                    tone={adjustment < 0 ? 'bad' : 'ok'}
                                />
                            )}
                            <CalcRow
                                label="Net gaji"
                                value={rupiah(item.net_salary)}
                                tone={item.net_salary < 0 ? 'bad' : 'brand'}
                                divider
                            />
                            <CalcRow
                                label="Take home pay"
                                value={rupiah(item.take_home_pay)}
                                tone="ok"
                            />
                            {item.carry_forward_debt > 0 && (
                                <CalcRow
                                    label="Hutang bawa baru"
                                    hint="Gaji bersih minus dibawa ke payroll berikutnya"
                                    value={rupiah(item.carry_forward_debt)}
                                    tone="bad"
                                />
                            )}
                            {item.notes && (
                                <p className="t-muted rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-[11px] leading-relaxed">
                                    Catatan: {item.notes}
                                </p>
                            )}
                        </div>
                    </DrawerSection>
                </div>
            </div>
        </DetailDrawer>
    );
}
