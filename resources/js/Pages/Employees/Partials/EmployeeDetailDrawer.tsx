import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { shortDate } from '@/lib/format';
import { toast } from '@/lib/toast';
import {
    ArrowUpRight,
    Briefcase,
    CalendarDays,
    Copy,
    Pencil,
    UserRound,
} from 'lucide-react';

export type EmployeeDetailRow = {
    id: number;
    nip: string;
    full_name: string;
    fingerprint_pin: string;
    division?: string;
    job_role?: string;
    position_level?: string;
    salary_level?: string;
    employment_status: string;
    pay_scheme: string;
    hire_date: string;
    termination_date?: string;
    phone?: string;
    work_schedule_id?: number;
    individual_base_salary?: number;
    daily_rate?: number;
    is_active: boolean;
    salary_histories: {
        effective_date: string;
        salary_level?: string;
        employment_status: string;
    }[];
};

type WorkScheduleOption = {
    id: number;
    name: string;
    standard_in_time?: string;
    standard_out_time?: string;
};

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

function longDate(value: string): string {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value || '—';

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
    );

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
}

function rupiah(value?: number): string {
    if (value === null || value === undefined) return 'Standar grade';

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

export default function EmployeeDetailDrawer({
    employee,
    workSchedules,
    canManage,
    onClose,
    onEdit,
}: {
    employee: EmployeeDetailRow;
    workSchedules: WorkScheduleOption[];
    canManage: boolean;
    onClose: () => void;
    onEdit: (employee: EmployeeDetailRow) => void;
}) {
    const schedule = workSchedules.find(
        (item) => item.id === employee.work_schedule_id,
    );
    const scheduleLabel = schedule
        ? schedule.standard_in_time && schedule.standard_out_time
            ? `${schedule.name} · ${schedule.standard_in_time}–${schedule.standard_out_time}`
            : schedule.name
        : '—';
    const copyNip = () => {
        navigator.clipboard?.writeText(employee.nip).catch(() => {});
        toast(`NIP ${employee.nip} disalin`);
    };

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Pegawai"
            header={
                <>
                    <DrawerHeaderIcon>
                        <UserRound className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Pegawai
                            </h2>
                            <button
                                type="button"
                                onClick={copyNip}
                                className="t-body inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                                title="Salin NIP"
                            >
                                {employee.nip}
                                <Copy className="h-2.5 w-2.5" />
                            </button>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {employee.full_name}
                            {employee.division
                                ? ` · ${employee.division}`
                                : ''}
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
                    {canManage && (
                        <button
                            type="button"
                            onClick={() => onEdit(employee)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Ubah</span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Skema Bayar"
                badge={
                    <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            employee.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                        }`}
                    >
                        {employee.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                }
                value={employee.pay_scheme}
                metaLeft={
                    <>
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            Masuk {longDate(employee.hire_date)}
                        </span>
                    </>
                }
                metaRight={`Grade ${employee.salary_level ?? '—'}`}
            />

            <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-xs font-bold text-[var(--text-2)]">
                    {initials(employee.full_name)}
                </span>
                <div className="min-w-0">
                    <p className="t-strong truncate text-xs font-bold sm:text-sm">
                        {employee.full_name}
                    </p>
                    <p className="t-muted mt-0.5 truncate text-[11px]">
                        {employee.job_role ?? '—'} ·{' '}
                        {employee.division ?? 'Tanpa divisi'}
                    </p>
                </div>
                <span className="chip chip-brand ml-auto shrink-0 text-[10px]">
                    {employee.employment_status}
                </span>
            </div>

            <DrawerSection title="Informasi Pribadi">
                <div className="space-y-2.5">
                    <InfoRow label="NIP" value={employee.nip} mono />
                    <InfoRow
                        label="PIN Fingerprint"
                        value={employee.fingerprint_pin}
                        mono
                    />
                    <InfoRow label="Nama lengkap" value={employee.full_name} />
                    <InfoRow
                        label="Telepon"
                        value={employee.phone || '—'}
                        mono
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Penempatan & Jabatan">
                <div className="space-y-2.5">
                    <InfoRow label="Divisi" value={employee.division ?? '—'} />
                    <InfoRow label="Jabatan" value={employee.job_role ?? '—'} />
                    <InfoRow
                        label="Tingkat"
                        value={
                            employee.position_level === 'PJ_SPV'
                                ? 'PJ / SPV'
                                : employee.position_level
                                  ? 'Staf'
                                  : '—'
                        }
                    />
                    <InfoRow
                        label="Grade"
                        value={employee.salary_level ?? '—'}
                    />
                    <InfoRow
                        label="Status kerja"
                        value={employee.employment_status}
                    />
                    <InfoRow
                        label="Jadwal kerja"
                        value={scheduleLabel}
                        divider
                    />
                    <InfoRow
                        label="Tanggal keluar"
                        value={
                            employee.termination_date
                                ? shortDate(employee.termination_date)
                                : '—'
                        }
                        mono
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Penggajian">
                <div className="space-y-2.5">
                    <InfoRow label="Skema bayar" value={employee.pay_scheme} />
                    <InfoRow
                        label="Gaji pokok individu"
                        value={rupiah(employee.individual_base_salary)}
                        mono
                    />
                    <InfoRow
                        label="Tarif harian"
                        value={
                            employee.daily_rate !== null &&
                            employee.daily_rate !== undefined
                                ? `${rupiah(employee.daily_rate)} / hari`
                                : 'Standar grade'
                        }
                        mono
                    />
                </div>
            </DrawerSection>

            <DrawerSection
                title="Riwayat Grade & Status"
                icon={<Briefcase className="h-3.5 w-3.5" />}
            >
                {employee.salary_histories.length === 0 ? (
                    <p className="t-muted text-xs">
                        Belum ada riwayat perubahan grade atau status.
                    </p>
                ) : (
                    <div className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[var(--border)]">
                        {employee.salary_histories.map((history, index) => (
                            <div
                                key={`${history.effective_date}-${history.salary_level}-${index}`}
                                className="relative flex items-start justify-between gap-2 text-xs"
                            >
                                <span className="absolute -left-5 top-0.5 h-3.5 w-3.5 rounded-full bg-[var(--ok)] ring-4 ring-[var(--surface)]" />
                                <span className="min-w-0">
                                    <span className="t-strong block truncate font-semibold">
                                        {history.salary_level ?? '—'} ·{' '}
                                        {history.employment_status}
                                    </span>
                                    <span className="t-muted num block text-[10px]">
                                        Efektif{' '}
                                        {shortDate(history.effective_date)}
                                    </span>
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </DrawerSection>
        </DetailDrawer>
    );
}
