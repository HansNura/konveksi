import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import {
    presenceStatusMeta,
    punctualityStatusMeta,
} from '@/lib/attendance';
import { dateTime, number } from '@/lib/format';
import { toast } from '@/lib/toast';
import {
    ArrowUpRight,
    CalendarDays,
    Check,
    Copy,
    FileText,
    Info,
    Lock,
    Pencil,
    UserRound,
} from 'lucide-react';

export type AttendanceDetailRow = {
    id: string;
    employee: string;
    nip: string;
    division?: string;
    log_date: string;
    scan_in?: string;
    scan_out?: string;
    presence_status: string;
    punctuality_status?: string;
    late_minutes: number;
    penalty_points: number;
    overtime_hours: number;
    absence_weight: number;
    custom_point_override?: number | null;
    custom_point_note?: string | null;
    correction_reason?: string | null;
    is_locked: boolean;
    presence_source?: string | null;
    raw_scan_count?: number | null;
    is_inferred?: boolean | null;
    corrected_at?: string | null;
    corrected_by_name?: string | null;
    hasLog?: boolean;
};

const heroBadgeTone: Record<string, string> = {
    HADIR: 'bg-emerald-50 text-emerald-700',
    IZIN: 'bg-blue-50 text-blue-700',
    SAKIT: 'bg-violet-50 text-violet-700',
    SAKIT_SURAT: 'bg-violet-50 text-violet-700',
    SAKIT_TANPA_SURAT: 'bg-violet-50 text-violet-700',
    DINAS_LUAR: 'bg-orange-50 text-[#F15A29]',
    ALPA: 'bg-red-50 text-red-600',
    UNRECORDED: 'bg-amber-50 text-amber-600',
};

function timeOf(value?: string | null): string {
    if (!value) return '—';

    const match = value.match(/[T ](\d{2}):(\d{2})/);

    return match ? `${match[1]}:${match[2]}` : value;
}

function workDuration(start?: string | null, end?: string | null): string {
    if (!start || !end) return '—';

    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    if (
        Number.isNaN(startTime) ||
        Number.isNaN(endTime) ||
        endTime < startTime
    ) {
        return '—';
    }

    const minutes = Math.round((endTime - startTime) / 60000);

    return `${Math.floor(minutes / 60)} jam ${minutes % 60} menit`;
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

function sourceLabel(row: AttendanceDetailRow): string {
    if (row.hasLog === false) return '—';
    if (row.is_inferred) return 'Otomatis sistem';
    if (row.presence_source === 'MANUAL') return 'Manual';
    if (row.presence_source === 'IMPORT') return 'Impor mesin';

    return row.presence_source ?? '—';
}

export default function AttendanceDetailDrawer({
    row,
    onClose,
    onEdit,
    canEdit = true,
}: {
    row: AttendanceDetailRow;
    onClose: () => void;
    onEdit?: (row: AttendanceDetailRow) => void;
    canEdit?: boolean;
}) {
    const statusLabel =
        presenceStatusMeta[row.presence_status]?.label ??
        row.presence_status;
    const statusTone =
        heroBadgeTone[row.presence_status] ?? 'bg-white text-[#F15A29]';
    const punctual = row.punctuality_status
        ? punctualityStatusMeta[row.punctuality_status]
        : null;
    const hasOverride =
        row.custom_point_override !== null &&
        row.custom_point_override !== undefined;
    const hasOvertime = Number(row.overtime_hours) > 0;
    const workRange =
        row.scan_in || row.scan_out
            ? `${timeOf(row.scan_in)} – ${timeOf(row.scan_out)}`
            : '—';
    const corrected = row.corrected_at
        ? `${dateTime(row.corrected_at)}${
              row.corrected_by_name ? ` · ${row.corrected_by_name}` : ''
          }`
        : '—';

    const notes: { label: string; value: string }[] = [];
    if (row.correction_reason) {
        notes.push({
            label: 'Alasan koreksi',
            value: row.correction_reason,
        });
    }
    if (hasOverride && row.custom_point_note) {
        notes.push({
            label: 'Catatan override',
            value: row.custom_point_note,
        });
    }

    const timeline: { title: string; time: string; done: boolean }[] =
        row.hasLog === false
            ? [{ title: 'Belum ada catatan presensi', time: '-', done: false }]
            : [
                  {
                      title: 'Presensi tercatat',
                      time: row.scan_in ? timeOf(row.scan_in) : 'Manual',
                      done: true,
                  },
                  {
                      title: 'Scan keluar tercatat',
                      time: timeOf(row.scan_out),
                      done: Boolean(row.scan_out),
                  },
                  ...(row.corrected_at
                      ? [
                            {
                                title: row.corrected_by_name
                                    ? `Dikoreksi oleh ${row.corrected_by_name}`
                                    : 'Dikoreksi manual',
                                time: dateTime(row.corrected_at),
                                done: true,
                            },
                        ]
                      : []),
                  ...(row.is_locked
                      ? [
                            {
                                title: 'Terkunci oleh payroll',
                                time: '-',
                                done: true,
                            },
                        ]
                      : []),
              ];

    const copyNip = () => {
        navigator.clipboard?.writeText(row.nip).catch(() => {});
        toast(`NIP ${row.nip} disalin`);
    };

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Presensi Pegawai"
            header={
                <>
                    <DrawerHeaderIcon>
                        <CalendarDays className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Presensi
                            </h2>
                            <button
                                type="button"
                                onClick={copyNip}
                                className="t-body inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                                title="Salin NIP"
                            >
                                {row.nip}
                                <Copy className="h-2.5 w-2.5" />
                            </button>
                            {Boolean(row.is_locked) && (
                                <span className="chip chip-neutral inline-flex items-center gap-1 text-[10px]">
                                    <Lock className="h-3 w-3" />
                                    Terkunci
                                </span>
                            )}
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {row.employee}
                            {row.division ? ` · ${row.division}` : ''}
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
                    {canEdit && (
                        <button
                            type="button"
                            disabled={row.is_locked}
                            onClick={() => {
                                if (row.is_locked) return;
                                onEdit?.(row);
                                onClose();
                            }}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Pencil className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>
                                {row.is_locked
                                    ? 'Terkunci payroll'
                                    : row.hasLog === false
                                      ? 'Catat'
                                      : 'Koreksi'}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Jam Kerja"
                badge={
                    <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone}`}
                    >
                        {statusLabel}
                    </span>
                }
                value={workRange}
                metaLeft={
                    <>
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                            {longDate(row.log_date)}
                        </span>
                    </>
                }
                metaRight={
                    row.hasLog === false
                        ? 'Belum tercatat'
                        : sourceLabel(row)
                }
            />

                    {row.hasLog === false && (
                        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--info)]" />
                            <p className="t-body">
                                <span className="t-strong font-semibold">
                                    Belum ada catatan presensi.
                                </span>{' '}
                                Pegawai ini belum absen pada tanggal tersebut,
                                sehingga belum ada jam masuk, poin, atau lembur
                                yang tercatat.
                            </p>
                        </div>
                    )}

                    <DrawerSection title="Rincian Kehadiran">
                        <div className="space-y-2.5">
                            <InfoRow
                                label="Jam masuk"
                                value={timeOf(row.scan_in)}
                                mono
                            />
                            <InfoRow
                                label="Jam keluar"
                                value={timeOf(row.scan_out)}
                                mono
                            />
                            <InfoRow
                                label="Durasi kerja"
                                value={workDuration(
                                    row.scan_in,
                                    row.scan_out,
                                )}
                                mono
                            />
                            <InfoRow
                                label="Ketepatan"
                                value={punctual?.label ?? '—'}
                            />
                            <InfoRow
                                label="Telat"
                                value={`${row.late_minutes} menit`}
                                mono
                            />
                            <InfoRow
                                label="Poin penalti"
                                value={number(row.penalty_points)}
                                mono
                            />
                            <InfoRow
                                label="Bobot absensi"
                                value={`${number(row.absence_weight)} hari`}
                                mono
                            />
                            <InfoRow
                                label="Lembur"
                                value={
                                    hasOvertime
                                        ? `${number(row.overtime_hours)} jam`
                                        : '—'
                                }
                                mono
                                divider
                            />
                            {hasOverride && (
                                <InfoRow
                                    label="Override poin"
                                    value={`${number(
                                        row.custom_point_override ?? 0,
                                    )} poin`}
                                    mono
                                    divider
                                />
                            )}
                            <InfoRow
                                label="Sumber data"
                                value={sourceLabel(row)}
                                divider
                            />
                            <InfoRow
                                label="Scan mentah"
                                value={`${row.raw_scan_count ?? 0}×`}
                                mono
                            />
                            <InfoRow
                                label="Dikoreksi"
                                value={corrected}
                                divider={Boolean(corrected !== '—')}
                            />
                        </div>
                    </DrawerSection>

                    <DrawerSection title="Identitas Pegawai">
                        <div className="space-y-2.5">
                            <div className="flex items-center gap-2.5">
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                    <UserRound className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0">
                                    <p className="t-strong truncate text-xs font-bold">
                                        {row.employee}
                                    </p>
                                    <p className="t-muted truncate text-[11px]">
                                        {row.division ?? 'Tanpa divisi'}
                                    </p>
                                </div>
                            </div>
                            <div className="t-body flex items-center gap-2.5 text-[11px]">
                                <span className="t-muted grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--surface-2)]">
                                    <FileText className="h-3.5 w-3.5" />
                                </span>
                                <span className="truncate">
                                    NIP {row.nip}
                                </span>
                            </div>
                        </div>
                    </DrawerSection>

                    <DrawerSection
                        title="Catatan & Koreksi"
                        icon={
                            <FileText className="h-3.5 w-3.5 text-[var(--brand)]" />
                        }
                    >
                        {notes.length === 0 ? (
                            <p className="t-muted text-xs">
                                Belum ada catatan untuk presensi ini.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {notes.map((note) => (
                                    <div key={note.label}>
                                        <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                            {note.label}
                                        </p>
                                        <p className="t-body mt-0.5 text-xs leading-relaxed">
                                            {note.value}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </DrawerSection>

                    <DrawerSection title="Riwayat Aktivitas">
                        <div className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[var(--border)]">
                            {timeline.map((step, idx) => (
                                <div
                                    key={idx}
                                    className="relative flex items-start justify-between gap-2 text-xs"
                                >
                                    <span
                                        className={`absolute -left-5 top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full ring-4 ring-[var(--surface)] ${
                                            step.done
                                                ? 'bg-[var(--ok)] text-white'
                                                : 'bg-[var(--surface-3)] text-[var(--text-3)]'
                                        }`}
                                    >
                                        {step.done && (
                                            <Check className="h-2.5 w-2.5" />
                                        )}
                                    </span>
                                    <span
                                        className={`font-semibold ${
                                            step.done ? 't-strong' : 't-muted'
                                        }`}
                                    >
                                        {step.title}
                                    </span>
                                    <span className="t-muted whitespace-nowrap text-[10px] tabular-nums">
                                        {step.time}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </DrawerSection>
        </DetailDrawer>
    );
}
