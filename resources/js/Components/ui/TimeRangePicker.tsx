import {
    ArrowRight,
    Check,
    ChevronDown,
    Clock,
    RotateCcw,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type TimeValue = { hour: number; minute: number };

const presets: Array<{
    label: string;
    start: TimeValue;
    end: TimeValue;
}> = [
    {
        label: 'Shift Pagi',
        start: { hour: 8, minute: 0 },
        end: { hour: 17, minute: 0 },
    },
    {
        label: 'Shift Siang',
        start: { hour: 9, minute: 0 },
        end: { hour: 18, minute: 0 },
    },
    {
        label: 'Lembur Malam',
        start: { hour: 18, minute: 0 },
        end: { hour: 21, minute: 0 },
    },
];

function pad2(value: number): string {
    return String(value).padStart(2, '0');
}

function formatTime(value: TimeValue): string {
    return `${pad2(value.hour)}:${pad2(value.minute)}`;
}

function total(value: TimeValue): number {
    return value.hour * 60 + value.minute;
}

function parseTime(value?: string, fallback = '00:00'): TimeValue {
    const match =
        value?.match(/(?:[T ])?(\d{2}):(\d{2})/) ??
        fallback.match(/^(\d{2}):(\d{2})$/);

    if (!match) return { hour: 0, minute: 0 };

    return {
        hour: Math.min(23, Math.max(0, Number(match[1]))),
        minute: Math.min(59, Math.max(0, Number(match[2]))),
    };
}

function clampTime(value: TimeValue, min: TimeValue | null): TimeValue {
    return min && total(value) < total(min) ? { ...min } : value;
}

function duration(start: TimeValue, end: TimeValue): string {
    const diff = Math.max(0, total(end) - total(start));
    const hours = Math.floor(diff / 60);
    const minutes = diff % 60;

    if (hours === 0) return `${minutes} menit`;
    if (minutes === 0) return `${hours} jam`;
    return `${hours} jam ${minutes} mnt`;
}

function TimeSelectorCard({
    title,
    value,
    onChange,
    min,
    accent,
    minuteStep,
}: {
    title: string;
    value: TimeValue;
    onChange: (value: TimeValue) => void;
    min?: TimeValue | null;
    accent: 'brand' | 'ink';
    minuteStep: number;
}) {
    const [hourText, setHourText] = useState(pad2(value.hour));
    const [minuteText, setMinuteText] = useState(pad2(value.minute));
    const hourListRef = useRef<HTMLDivElement>(null);
    const minuteListRef = useRef<HTMLDivElement>(null);
    const minutes = useMemo(
        () =>
            Array.from({ length: 60 }, (_, minute) => minute).filter(
                (minute) =>
                    minute % minuteStep === 0 || minute === value.minute,
            ),
        [minuteStep, value.minute],
    );
    const activeClass =
        accent === 'brand'
            ? 'bg-gradient-to-r from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm'
            : 'bg-[var(--ink)] text-[var(--ink-text)] shadow-sm';

    useEffect(() => {
        setHourText(pad2(value.hour));
        setMinuteText(pad2(value.minute));
    }, [value.hour, value.minute]);

    useEffect(() => {
        hourListRef.current
            ?.querySelector<HTMLElement>(`[data-hour="${value.hour}"]`)
            ?.scrollIntoView({ block: 'center' });
        minuteListRef.current
            ?.querySelector<HTMLElement>(`[data-minute="${value.minute}"]`)
            ?.scrollIntoView({ block: 'center' });
    }, [value.hour, value.minute]);

    const commit = (next: TimeValue) => {
        const safe = clampTime(next, min ?? null);
        onChange(safe);
        setHourText(pad2(safe.hour));
        setMinuteText(pad2(safe.minute));
    };

    const changeHour = (raw: string) => {
        const digits = raw.replace(/\D/g, '').slice(0, 2);
        setHourText(digits);
        if (digits.length < 2) return;

        const hour = Math.min(23, Number(digits));
        const minute =
            min && hour === min.hour && value.minute < min.minute
                ? min.minute
                : value.minute;
        commit({ hour, minute });
    };

    const changeMinute = (raw: string) => {
        const digits = raw.replace(/\D/g, '').slice(0, 2);
        setMinuteText(digits);
        if (digits.length < 2) return;

        commit({ hour: value.hour, minute: Math.min(59, Number(digits)) });
    };

    const restoreText = () => {
        setHourText(pad2(value.hour));
        setMinuteText(pad2(value.minute));
    };

    return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                    <span
                        className={`grid h-6 w-6 place-items-center rounded-full text-white ${
                            accent === 'brand'
                                ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)]'
                                : 'bg-[var(--ink)]'
                        }`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-bold">{title}</span>
                </span>
                <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1">
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={hourText}
                        onChange={(event) => changeHour(event.target.value)}
                        onBlur={restoreText}
                        aria-label={`${title} jam`}
                        style={{ boxShadow: 'none' }}
                        className="num w-6 border-0 bg-transparent p-0 text-center text-xs font-bold outline-none"
                    />
                    <span className="t-muted px-0.5 text-xs font-bold">:</span>
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={minuteText}
                        onChange={(event) => changeMinute(event.target.value)}
                        onBlur={restoreText}
                        aria-label={`${title} menit`}
                        style={{ boxShadow: 'none' }}
                        className="num w-6 border-0 bg-transparent p-0 text-center text-xs font-bold outline-none"
                    />
                </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2">
                <div className="flex flex-col">
                    <span className="t-muted border-b border-[var(--border)] pb-1.5 text-center text-[10px] font-semibold">
                        Jam
                    </span>
                    <div
                        ref={hourListRef}
                        className="h-40 space-y-1 overflow-y-auto pr-0.5 pt-1.5"
                    >
                        {Array.from({ length: 24 }, (_, hour) => hour).map(
                            (hour) => {
                                const active = hour === value.hour;
                                const blocked = !!min && hour < min.hour;

                                return (
                                    <button
                                        key={hour}
                                        type="button"
                                        data-hour={hour}
                                        disabled={blocked}
                                        onClick={() =>
                                            commit({
                                                hour,
                                                minute:
                                                    min &&
                                                    hour === min.hour &&
                                                    value.minute < min.minute
                                                        ? min.minute
                                                        : value.minute,
                                            })
                                        }
                                        className={`w-full rounded-xl py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                                            active
                                                ? activeClass
                                                : 't-body hover:bg-[var(--surface-2)]'
                                        }`}
                                    >
                                        {pad2(hour)}
                                    </button>
                                );
                            },
                        )}
                    </div>
                </div>

                <div className="flex flex-col border-l border-[var(--border)] pl-2">
                    <span className="t-muted border-b border-[var(--border)] pb-1.5 text-center text-[10px] font-semibold">
                        Menit
                    </span>
                    <div
                        ref={minuteListRef}
                        className="h-40 space-y-1 overflow-y-auto pr-0.5 pt-1.5"
                    >
                        {minutes.map((minute) => {
                            const active = minute === value.minute;
                            const blocked =
                                !!min &&
                                total({ hour: value.hour, minute }) <
                                    total(min);

                            return (
                                <button
                                    key={minute}
                                    type="button"
                                    data-minute={minute}
                                    disabled={blocked}
                                    onClick={() =>
                                        commit({ hour: value.hour, minute })
                                    }
                                    className={`w-full rounded-xl py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                                        active
                                            ? activeClass
                                            : 't-body hover:bg-[var(--surface-2)]'
                                    }`}
                                >
                                    {pad2(minute)}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1">
                {[0, 15, 30, 45].map((minute) => {
                    const active = value.minute === minute;
                    const blocked =
                        !!min &&
                        total({ hour: value.hour, minute }) < total(min);

                    return (
                        <button
                            key={minute}
                            type="button"
                            disabled={blocked}
                            onClick={() => commit({ hour: value.hour, minute })}
                            className={`rounded-lg border py-1 text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                                active
                                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)]'
                                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)]'
                            }`}
                        >
                            :{pad2(minute)}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

type Props = {
    startValue?: string;
    endValue?: string;
    onChange: (start: string, end: string) => void;
    label?: string;
    dateLabel?: string;
    disabled?: boolean;
    fullWidth?: boolean;
    defaultStart?: string;
    defaultEnd?: string;
};

export default function TimeRangePicker({
    startValue,
    endValue,
    onChange,
    label = 'Jam Kerja',
    dateLabel,
    disabled = false,
    fullWidth = false,
    defaultStart = '08:00',
    defaultEnd = '17:00',
}: Props) {
    const appliedStart = parseTime(startValue, defaultStart);
    const appliedEnd = clampTime(parseTime(endValue, defaultEnd), appliedStart);
    const [open, setOpen] = useState(false);
    const [draftStart, setDraftStart] = useState(appliedStart);
    const [draftEnd, setDraftEnd] = useState(appliedEnd);
    const [minuteStep, setMinuteStep] = useState(1);
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const durationText = duration(draftStart, draftEnd);

    const openPicker = () => {
        if (disabled) return;

        if (!open) {
            setDraftStart(appliedStart);
            setDraftEnd(appliedEnd);
            setMinuteStep(1);
        }

        setOpen((current) => !current);
    };

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const previousFocus = document.activeElement as HTMLElement | null;
        const container = panelRef.current;
        const timer = window.setTimeout(() => container?.focus(), 0);
        document.body.style.overflow = 'hidden';

        const focusables = () =>
            Array.from(
                container?.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), input:not([disabled])',
                ) ?? [],
            ).filter((element) => element.offsetParent !== null);
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Node;

            if (
                rootRef.current &&
                !rootRef.current.contains(target) &&
                !panelRef.current?.contains(target)
            ) {
                setOpen(false);
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                return;
            }

            if (event.key !== 'Tab') return;

            const items = focusables();
            if (items.length === 0) {
                event.preventDefault();
                container?.focus();
                return;
            }

            const first = items[0];
            const last = items[items.length - 1];

            if (
                event.shiftKey &&
                (document.activeElement === first ||
                    document.activeElement === container)
            ) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
            previousFocus?.focus?.();
        };
    }, [open]);

    const changeStart = (next: TimeValue) => {
        const safe = clampTime(next, null);
        setDraftStart(safe);
        if (total(draftEnd) < total(safe)) setDraftEnd(safe);
    };

    const changeEnd = (next: TimeValue) => {
        setDraftEnd(clampTime(next, draftStart));
    };

    const applyPreset = (start: TimeValue, end: TimeValue) => {
        setDraftStart(start);
        setDraftEnd(end);
    };

    const reset = () => {
        setDraftStart(appliedStart);
        setDraftEnd(appliedEnd);
    };

    const apply = () => {
        onChange(formatTime(draftStart), formatTime(draftEnd));
        setOpen(false);
    };

    return (
        <div
            className={`relative text-left ${
                fullWidth ? 'block w-full' : 'inline-block'
            }`}
            ref={rootRef}
        >
            <button
                type="button"
                className={`pill flex w-full items-center justify-between text-left transition-colors hover:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:opacity-60 ${
                    fullWidth
                        ? 'gap-3 px-3.5 py-3.5'
                        : 'min-w-[240px] gap-2.5 px-2.5 py-1.5'
                }`}
                onClick={openPicker}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={`${label}: ${startValue ? formatTime(appliedStart) : '--:--'} sampai ${endValue ? formatTime(appliedEnd) : '--:--'}`}
            >
                <span className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                        <Clock className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                        <span className="t-muted block text-[10px] font-medium leading-none">
                            {label}
                        </span>
                        <span className="t-strong num mt-0.5 block truncate text-sm font-bold">
                            {startValue ? formatTime(appliedStart) : '--:--'}
                            <span className="t-muted mx-1.5">—</span>
                            {endValue ? formatTime(appliedEnd) : '--:--'}
                        </span>
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                    <span className="chip chip-brand text-[10px]">
                        {startValue && endValue
                            ? duration(appliedStart, appliedEnd)
                            : 'Rentang'}
                    </span>
                    <ChevronDown
                        className={`t-muted h-3.5 w-3.5 transition-transform ${
                            open ? 'rotate-180' : ''
                        }`}
                    />
                </span>
            </button>

            {open &&
                createPortal(
                    <div
                        className="bg-[var(--ink)]/30 fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-[2px]"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <div
                            ref={panelRef}
                            tabIndex={-1}
                            className="max-h-[calc(100dvh-2rem)] w-[min(680px,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-[26px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl outline-none sm:rounded-[30px]"
                            role="dialog"
                            aria-modal="true"
                            aria-label={label}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                                        <Clock className="h-4 w-4" />
                                    </span>
                                    <div>
                                        <h2 className="display t-strong text-base font-bold">
                                            Rentang Jam Kerja
                                        </h2>
                                        <p className="t-muted mt-0.5 text-[11px]">
                                            {dateLabel
                                                ? `Tanggal ${dateLabel} · pilih jam masuk dan keluar`
                                                : 'Pilih jam masuk dan keluar'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup pemilih jam kerja"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {presets.map((preset) => (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            className="rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--ink-text)]"
                                            onClick={() =>
                                                applyPreset(
                                                    preset.start,
                                                    preset.end,
                                                )
                                            }
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-1 rounded-full bg-[var(--surface-2)] p-1">
                                    {[1, 5].map((step) => (
                                        <button
                                            key={step}
                                            type="button"
                                            className={`rounded-full px-2.5 py-1 text-[10px] transition-colors ${
                                                minuteStep === step
                                                    ? 'bg-[var(--surface)] font-bold text-[var(--text)] shadow-sm'
                                                    : 't-muted'
                                            }`}
                                            onClick={() => setMinuteStep(step)}
                                        >
                                            Per {step} mnt
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="relative mt-3 grid gap-3 sm:grid-cols-2">
                                <TimeSelectorCard
                                    title="Jam Masuk"
                                    value={draftStart}
                                    onChange={changeStart}
                                    accent="brand"
                                    minuteStep={minuteStep}
                                />
                                <TimeSelectorCard
                                    title="Jam Keluar"
                                    value={draftEnd}
                                    onChange={changeEnd}
                                    min={draftStart}
                                    accent="ink"
                                    minuteStep={minuteStep}
                                />
                                <span className="absolute left-1/2 top-1/2 hidden h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--brand)] shadow-sm sm:grid">
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="num rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-xs font-bold">
                                        {formatTime(draftStart)} →{' '}
                                        {formatTime(draftEnd)}
                                    </span>
                                    <span className="chip chip-brand text-[10px]">
                                        {durationText}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-soft btn-sm h-9 rounded-full"
                                        onClick={reset}
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        Reset
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm h-9 rounded-full"
                                        onClick={apply}
                                    >
                                        <Check className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                                        Terapkan
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
