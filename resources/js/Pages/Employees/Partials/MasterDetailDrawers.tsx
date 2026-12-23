import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { shortDate } from '@/lib/format';
import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    Briefcase,
    Building2,
    CalendarOff,
    Clock,
    Pencil,
    Users,
} from 'lucide-react';
import { ReactNode } from 'react';

export type MasterEmployee = {
    id: number;
    nip: string;
    full_name: string;
    is_active: boolean;
    job_role_id: number;
    job_role?: string;
    division_id?: number;
    division?: string;
};

type DivisionDetail = {
    id: number;
    code: string;
    name: string;
    is_active: boolean;
};

type JobRoleDetail = {
    id: number;
    name: string;
    position_level: string;
    division?: { name: string };
    description?: string;
    is_active: boolean;
};

type ScheduleDetail = {
    id: number;
    name: string;
    standard_in_time: string;
    standard_out_time: string;
    grace_period_minutes: number;
    late_tier1_minutes: number;
    active_days: number[];
    is_active: boolean;
};

type CalendarDetail = {
    id: number;
    calendar_date: string;
    name: string;
    day_type: string;
    note?: string;
};

const dayLabels: Record<number, string> = {
    1: 'Sen',
    2: 'Sel',
    3: 'Rab',
    4: 'Kam',
    5: 'Jum',
    6: 'Sab',
    7: 'Min',
};

function longDate(value: string): string {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value || '—';

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
    );

    return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
}

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

function EmployeeListSection({
    title,
    employees,
    emptyText,
    linkHref,
    linkLabel,
}: {
    title: string;
    employees: MasterEmployee[];
    emptyText: string;
    linkHref: string;
    linkLabel: string;
}) {
    return (
        <>
            <DrawerSection
                title={title}
                icon={<Users className="h-3.5 w-3.5" />}
                action={
                    <span className="chip chip-neutral text-[10px]">
                        {employees.length} orang
                    </span>
                }
            >
                {employees.length === 0 ? (
                    <p className="t-muted text-xs">{emptyText}</p>
                ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {employees.map((employee) => (
                            <div
                                key={employee.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2"
                            >
                                <span className="flex min-w-0 items-center gap-2.5">
                                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--surface-3)] text-[10px] font-bold text-[var(--text-2)]">
                                        {initials(employee.full_name)}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="t-strong block truncate text-xs font-semibold">
                                            {employee.full_name}
                                        </span>
                                        <span className="t-muted num block truncate text-[10px]">
                                            {employee.nip}
                                            {employee.job_role
                                                ? ` · ${employee.job_role}`
                                                : ''}
                                        </span>
                                    </span>
                                </span>
                                <span
                                    className={`status shrink-0 text-[10px] ${
                                        employee.is_active
                                            ? 'status-ok'
                                            : 'status-muted'
                                    }`}
                                >
                                    <span className="dot" />
                                    {employee.is_active
                                        ? 'Aktif'
                                        : 'Nonaktif'}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </DrawerSection>

            <Link
                href={linkHref}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
            >
                <Users className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                <span>{linkLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </Link>
        </>
    );
}

function activeBadge(active: boolean) {
    return (
        <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
            }`}
        >
            {active ? 'Aktif' : 'Nonaktif'}
        </span>
    );
}

function DrawerFooter({
    onClose,
    onEdit,
}: {
    onClose: () => void;
    onEdit: () => void;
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
                <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                <span>Ubah</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </button>
        </>
    );
}

function DrawerTitle({
    icon,
    title,
    badge,
    subtitle,
}: {
    icon: ReactNode;
    title: string;
    badge?: [string, string];
    subtitle: string;
}) {
    return (
        <>
            <DrawerHeaderIcon>{icon}</DrawerHeaderIcon>
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="display t-strong truncate text-base font-bold">
                        {title}
                    </h2>
                    {badge && (
                        <span
                            className={`num rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge[1]}`}
                        >
                            {badge[0]}
                        </span>
                    )}
                </div>
                <p className="t-muted mt-0.5 truncate text-xs">{subtitle}</p>
            </div>
        </>
    );
}

export function DivisionDetailDrawer({
    division,
    employees,
    onClose,
    onEdit,
}: {
    division: DivisionDetail;
    employees: MasterEmployee[];
    onClose: () => void;
    onEdit: (division: DivisionDetail) => void;
}) {
    const people = employees.filter(
        (employee) => employee.division_id === division.id,
    );

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Divisi"
            header={
                <DrawerTitle
                    icon={<Building2 className="h-4 w-4" />}
                    title="Detail Divisi"
                    badge={[
                        division.code,
                        'bg-[var(--brand-soft)] text-[var(--brand)]',
                    ]}
                    subtitle={division.name}
                />
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={() => onEdit(division)}
                />
            }
        >
            <DrawerHero
                label="Kode Divisi"
                badge={activeBadge(division.is_active)}
                value={division.code}
                metaLeft={
                    <>
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Unit kerja</span>
                    </>
                }
                metaRight={`ID #${division.id}`}
            />

            <DrawerSection title="Informasi Divisi">
                <div className="space-y-2.5">
                    <InfoRow label="Kode" value={division.code} mono />
                    <InfoRow label="Nama divisi" value={division.name} />
                    <InfoRow
                        label="Status"
                        value={division.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                </div>
            </DrawerSection>

            <EmployeeListSection
                title="Pegawai di Divisi Ini"
                employees={people}
                emptyText="Belum ada pegawai di divisi ini."
                linkHref={route('employees.index', {
                    division: division.name,
                })}
                linkLabel="Lihat Pegawai di Divisi Ini"
            />
        </DetailDrawer>
    );
}

export function JobRoleDetailDrawer({
    role,
    employees,
    onClose,
    onEdit,
}: {
    role: JobRoleDetail;
    employees: MasterEmployee[];
    onClose: () => void;
    onEdit: (role: JobRoleDetail) => void;
}) {
    const people = employees.filter(
        (employee) => employee.job_role_id === role.id,
    );

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Jabatan"
            header={
                <DrawerTitle
                    icon={<Briefcase className="h-4 w-4" />}
                    title="Detail Jabatan"
                    subtitle={role.name}
                />
            }
            footer={
                <DrawerFooter onClose={onClose} onEdit={() => onEdit(role)} />
            }
        >
            <DrawerHero
                label="Tingkat Jabatan"
                badge={activeBadge(role.is_active)}
                value={role.position_level === 'PJ_SPV' ? 'PJ / SPV' : 'Staf'}
                metaLeft={
                    <>
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            {role.division?.name ?? 'Tanpa divisi'}
                        </span>
                    </>
                }
                metaRight={`ID #${role.id}`}
            />

            <DrawerSection title="Informasi Jabatan">
                <div className="space-y-2.5">
                    <InfoRow label="Nama jabatan" value={role.name} />
                    <InfoRow
                        label="Divisi"
                        value={role.division?.name ?? '—'}
                    />
                    <InfoRow
                        label="Tingkat"
                        value={
                            role.position_level === 'PJ_SPV'
                                ? 'PJ / SPV'
                                : 'Staf'
                        }
                    />
                    <InfoRow
                        label="Status"
                        value={role.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Deskripsi">
                <p className="t-body text-xs leading-relaxed">
                    {role.description?.trim() || 'Belum ada deskripsi jabatan.'}
                </p>
            </DrawerSection>

            <EmployeeListSection
                title="Pegawai di Jabatan Ini"
                employees={people}
                emptyText="Belum ada pegawai di jabatan ini."
                linkHref={route('employees.index', { role: role.name })}
                linkLabel="Lihat Pegawai di Jabatan Ini"
            />
        </DetailDrawer>
    );
}

export function WorkScheduleDetailDrawer({
    schedule,
    onClose,
    onEdit,
}: {
    schedule: ScheduleDetail;
    onClose: () => void;
    onEdit: (schedule: ScheduleDetail) => void;
}) {
    const activeDays = schedule.active_days ?? [];

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Jadwal Kerja"
            header={
                <DrawerTitle
                    icon={<Clock className="h-4 w-4" />}
                    title="Detail Jadwal Kerja"
                    subtitle={schedule.name}
                />
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={() => onEdit(schedule)}
                />
            }
        >
            <DrawerHero
                label="Jam Kerja"
                badge={activeBadge(schedule.is_active)}
                value={`${schedule.standard_in_time} – ${schedule.standard_out_time}`}
                metaLeft={
                    <>
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            Toleransi {schedule.grace_period_minutes} menit
                        </span>
                    </>
                }
                metaRight={`${activeDays.length} hari aktif`}
            />

            <DrawerSection title="Pengaturan Waktu">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Jam masuk"
                        value={schedule.standard_in_time}
                        mono
                    />
                    <InfoRow
                        label="Jam keluar"
                        value={schedule.standard_out_time}
                        mono
                    />
                    <InfoRow
                        label="Toleransi telat"
                        value={`${schedule.grace_period_minutes} menit`}
                        mono
                    />
                    <InfoRow
                        label="Telat tingkat 1"
                        value={`${schedule.late_tier1_minutes} menit`}
                        mono
                    />
                    <InfoRow
                        label="Status"
                        value={schedule.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Hari Aktif">
                <div className="flex flex-wrap gap-1.5">
                    {activeDays.length === 0 ? (
                        <p className="t-muted text-xs">Belum ada hari aktif.</p>
                    ) : (
                        activeDays.map((day) => (
                            <span
                                key={`${schedule.id}-${day}`}
                                className="chip chip-neutral"
                            >
                                {dayLabels[day] ?? day}
                            </span>
                        ))
                    )}
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}

function calendarTypeLabel(dayType: string): string {
    if (dayType === 'CUTI') return 'Cuti';
    if (dayType === 'CUTI_BERSAMA') return 'Cuti Bersama';
    if (dayType === 'MINGGU_LEMBUR') return 'Minggu Lembur';
    if (dayType === 'LIBUR') return 'Libur';

    return dayType;
}

function calendarBadgeClass(dayType: string): string {
    if (dayType === 'CUTI' || dayType === 'CUTI_BERSAMA') {
        return 'bg-blue-50 text-blue-700';
    }
    if (dayType === 'MINGGU_LEMBUR') return 'bg-amber-50 text-amber-700';

    return 'bg-slate-100 text-slate-700';
}

export function WorkCalendarDetailDrawer({
    calendar,
    onClose,
    onEdit,
}: {
    calendar: CalendarDetail;
    onClose: () => void;
    onEdit: (calendar: CalendarDetail) => void;
}) {
    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Kalender Libur"
            header={
                <DrawerTitle
                    icon={<CalendarOff className="h-4 w-4" />}
                    title="Detail Kalender Libur"
                    badge={[
                        shortDate(calendar.calendar_date),
                        'bg-[var(--surface-2)] text-[var(--text-2)]',
                    ]}
                    subtitle={calendar.name}
                />
            }
            footer={
                <DrawerFooter
                    onClose={onClose}
                    onEdit={() => onEdit(calendar)}
                />
            }
        >
            <DrawerHero
                label="Tanggal Kalender"
                badge={
                    <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${calendarBadgeClass(calendar.day_type)}`}
                    >
                        {calendarTypeLabel(calendar.day_type)}
                    </span>
                }
                value={shortDate(calendar.calendar_date)}
                metaLeft={
                    <>
                        <CalendarOff className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            {longDate(calendar.calendar_date)}
                        </span>
                    </>
                }
                metaRight={`ID #${calendar.id}`}
            />

            <DrawerSection title="Informasi Kalender">
                <div className="space-y-2.5">
                    <InfoRow
                        label="Tanggal"
                        value={calendar.calendar_date}
                        mono
                    />
                    <InfoRow label="Nama" value={calendar.name} />
                    <InfoRow
                        label="Jenis"
                        value={calendarTypeLabel(calendar.day_type)}
                    />
                </div>
            </DrawerSection>

            <DrawerSection title="Catatan">
                <p className="t-body text-xs leading-relaxed">
                    {calendar.note?.trim() || 'Belum ada catatan kalender.'}
                </p>
            </DrawerSection>
        </DetailDrawer>
    );
}
