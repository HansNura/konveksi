import {
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];
const shortMonthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];
const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

type RangeValue = { start: string; end: string };

function normalize(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseISO(value?: string | null): Date | null {
    const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!match) return null;

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
    );

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatISO(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatSlash(date: Date | null): string {
    return date
        ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`
        : '';
}

function parseSlash(value: string): Date | null {
    const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (!match) return null;

    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);

    if (month < 0 || month > 11 || year < 1900 || year > 2100) {
        return null;
    }

    const date = new Date(year, month, day);

    return date.getFullYear() === year &&
        date.getMonth() === month &&
        date.getDate() === day
        ? date
        : null;
}

function maskSlash(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 8);

    if (digits.length >= 5) {
        return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    }
    if (digits.length >= 3) {
        return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }

    return digits;
}

function shortDate(date: Date | null): string {
    return date
        ? `${date.getDate()} ${shortMonthNames[date.getMonth()]} ${date.getFullYear()}`
        : '';
}

function sameDay(a: Date | null, b: Date | null): boolean {
    return !!a && !!b && a.getTime() === b.getTime();
}

function between(date: Date, start: Date | null, end: Date | null): boolean {
    if (!start || !end) return false;

    return date >= start && date <= end;
}

type Props = {
    value: RangeValue;
    onChange: (value: RangeValue) => void;
    label?: string;
    min?: string;
    max?: string;
    className?: string;
    disabled?: boolean;
    fullWidth?: boolean;
    showLabel?: boolean;
    required?: boolean;
    error?: boolean;
};

export default function DateRangePicker({
    value,
    onChange,
    label = 'Rentang tanggal',
    min,
    max,
    className = '',
    disabled = false,
    fullWidth = false,
    showLabel = true,
    required = false,
    error = false,
}: Props) {
    const appliedStart = parseISO(value.start);
    const appliedEnd = parseISO(value.end);
    const minDate = parseISO(min);
    const maxDate = parseISO(max);
    const today = normalize(new Date());
    const [open, setOpen] = useState(false);
    const [start, setStart] = useState<Date | null>(appliedStart);
    const [end, setEnd] = useState<Date | null>(appliedEnd);
    const [hover, setHover] = useState<Date | null>(null);
    const [activeSlot, setActiveSlot] = useState<'start' | 'end'>('start');
    const [viewYear, setViewYear] = useState(
        (appliedStart ?? today).getFullYear(),
    );
    const [viewMonth, setViewMonth] = useState(
        (appliedStart ?? today).getMonth(),
    );
    const [startText, setStartText] = useState(formatSlash(appliedStart));
    const [endText, setEndText] = useState(formatSlash(appliedEnd));
    const [startError, setStartError] = useState(false);
    const [endError, setEndError] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const startInputRef = useRef<HTMLInputElement>(null);
    const endInputRef = useRef<HTMLInputElement>(null);

    const inBounds = (date: Date): boolean => {
        if (minDate && date < minDate) return false;
        if (maxDate && date > maxDate) return false;

        return true;
    };

    const viewIndex = viewYear * 12 + viewMonth;
    const minIndex = minDate
        ? minDate.getFullYear() * 12 + minDate.getMonth()
        : -Infinity;
    const maxIndex = maxDate
        ? maxDate.getFullYear() * 12 + maxDate.getMonth()
        : Infinity;

    const cells = useMemo(() => {
        const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
        const offset = (firstWeekday + 6) % 7;
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const result: Array<Date | null> = [];

        for (let index = 0; index < offset; index++) result.push(null);
        for (let day = 1; day <= daysInMonth; day++) {
            result.push(new Date(viewYear, viewMonth, day));
        }

        return result;
    }, [viewMonth, viewYear]);

    const triggerText =
        appliedStart && appliedEnd
            ? `${shortDate(appliedStart)} — ${shortDate(appliedEnd)}`
            : appliedStart
              ? `Mulai ${shortDate(appliedStart)}`
              : 'Pilih rentang tanggal';

    const openPicker = () => {
        if (disabled) return;

        if (!open) {
            setStart(appliedStart);
            setEnd(appliedEnd);
            setStartText(formatSlash(appliedStart));
            setEndText(formatSlash(appliedEnd));
            setViewYear((appliedStart ?? today).getFullYear());
            setViewMonth((appliedStart ?? today).getMonth());
            setActiveSlot(appliedStart ? 'end' : 'start');
            setHover(null);
            setStartError(false);
            setEndError(false);
        }

        setOpen((current) => !current);
    };

    useEffect(() => {
        if (!open) return;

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
            if (event.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const previous = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        const container = panelRef.current;
        const timer = window.setTimeout(() => container?.focus(), 0);
        document.body.style.overflow = 'hidden';
        const focusables = () =>
            Array.from(
                container?.querySelectorAll<HTMLElement>(
                    'button:not([disabled]), input:not([disabled])',
                ) ?? [],
            ).filter((element) => element.offsetParent !== null);
        const onKeyDown = (event: KeyboardEvent) => {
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

        document.addEventListener('keydown', onKeyDown);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
            previous?.focus?.();
        };
    }, [open]);

    const stepMonth = (step: number) => {
        const next = viewIndex + step;
        if (next < minIndex || next > maxIndex) return;

        setViewYear(Math.floor(next / 12));
        setViewMonth(((next % 12) + 12) % 12);
    };

    const selectDate = (date: Date) => {
        if (!inBounds(date)) return;

        if (activeSlot === 'start' || !start) {
            setStart(date);
            setEnd(null);
            setStartText(formatSlash(date));
            setEndText('');
            setActiveSlot('end');
            setHover(null);

            return;
        }

        if (date < start) {
            setStart(date);
            setEnd(start);
            setStartText(formatSlash(date));
            setEndText(formatSlash(start));
        } else {
            setEnd(date);
            setEndText(formatSlash(date));
        }

        setHover(null);
        setActiveSlot('start');
    };

    const changeTyped = (slot: 'start' | 'end', raw: string) => {
        const masked = maskSlash(raw);
        const parsed = masked.length === 10 ? parseSlash(masked) : null;

        if (slot === 'start') {
            setStartText(masked);
            setStartError(
                masked.length === 10 && (!parsed || !inBounds(parsed)),
            );

            if (parsed) {
                setStart(parsed);
                setViewYear(parsed.getFullYear());
                setViewMonth(parsed.getMonth());
                if (end && parsed > end) {
                    setEnd(null);
                    setEndText('');
                }
            }

            return;
        }

        setEndText(masked);
        setEndError(
            masked.length === 10 &&
                (!parsed || !inBounds(parsed) || (!!start && parsed < start)),
        );

        if (parsed) {
            setEnd(parsed);
            setViewYear(parsed.getFullYear());
            setViewMonth(parsed.getMonth());
        }
    };

    const apply = () => {
        const nextStart =
            startText.length === 10 ? parseSlash(startText) : start;
        const nextEnd = endText.length === 10 ? parseSlash(endText) : end;

        if (
            startError ||
            endError ||
            (nextStart && nextEnd && nextEnd < nextStart)
        ) {
            setStartError(!nextStart);
            setEndError(!!nextEnd && !!nextStart && nextEnd < nextStart);

            return;
        }

        onChange({
            start: nextStart ? formatISO(nextStart) : '',
            end: nextEnd ? formatISO(nextEnd) : '',
        });
        setOpen(false);
    };

    const reset = () => {
        setStart(null);
        setEnd(null);
        setStartText('');
        setEndText('');
        setStartError(false);
        setEndError(false);
        setActiveSlot('start');
        setHover(null);
    };

    const preset = (days: number) => {
        const presetEnd = normalize(today);
        const presetStart = new Date(
            presetEnd.getTime() - (days - 1) * 86400000,
        );

        setStart(presetStart);
        setEnd(presetEnd);
        setStartText(formatSlash(presetStart));
        setEndText(formatSlash(presetEnd));
        setViewYear(presetEnd.getFullYear());
        setViewMonth(presetEnd.getMonth());
        setActiveSlot('start');
        setStartError(false);
        setEndError(false);
    };

    const presetMonth = () => {
        const presetStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const presetEnd = new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0,
        );

        setStart(presetStart);
        setEnd(presetEnd);
        setStartText(formatSlash(presetStart));
        setEndText(formatSlash(presetEnd));
        setViewYear(presetEnd.getFullYear());
        setViewMonth(presetEnd.getMonth());
        setActiveSlot('start');
        setStartError(false);
        setEndError(false);
    };

    const effectiveEnd =
        activeSlot === 'end' && hover && start
            ? hover < start
                ? start
                : hover
            : end;

    return (
        <div
            className={`relative text-left ${
                fullWidth ? 'block w-full' : 'inline-block'
            } ${className}`}
            ref={rootRef}
        >
            <button
                type="button"
                className={`pill flex items-center justify-between text-left transition-colors hover:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:opacity-60 ${
                    fullWidth
                        ? 'w-full gap-3 px-3.5 py-3.5'
                        : 'min-w-[250px] gap-2.5 px-2.5 py-1.5'
                } ${error ? 'border-[var(--bad)]' : ''}`}
                onClick={openPicker}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={`${label}: ${triggerText}`}
            >
                <span
                    className={`flex min-w-0 items-center ${
                        fullWidth ? 'gap-3' : 'gap-2.5'
                    }`}
                >
                    <span
                        className={`grid shrink-0 place-items-center rounded-full text-white shadow-sm ${
                            fullWidth ? 'h-10 w-10' : 'h-7 w-7'
                        }`}
                        style={{
                            background:
                                'linear-gradient(135deg, var(--brand-2), var(--brand))',
                        }}
                    >
                        <CalendarDays
                            className={fullWidth ? 'h-4 w-4' : 'h-3.5 w-3.5'}
                        />
                    </span>
                    <span className="min-w-0">
                        {showLabel && (
                            <span className="t-muted block text-[10px] font-medium leading-none">
                                {label}
                                {required && (
                                    <span className="ml-0.5 text-[var(--brand)]">
                                        *
                                    </span>
                                )}
                            </span>
                        )}
                        <span
                            className={`block truncate font-bold ${
                                showLabel ? 'mt-0.5' : ''
                            } ${
                                appliedStart ? 't-strong num' : 't-muted'
                            } ${fullWidth ? 'text-sm' : 'text-xs'}`}
                        >
                            {triggerText}
                        </span>
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                    <span className="chip chip-neutral text-[10px]">
                        {appliedStart && appliedEnd ? 'Rentang' : 'Pilih'}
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
                            className="max-h-[calc(100dvh-2rem)] w-[min(420px,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-[26px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl outline-none sm:rounded-[30px]"
                            role="dialog"
                            aria-modal="true"
                            aria-label={label}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="chip chip-brand">
                                    Rentang Tanggal
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)]"
                                        onClick={() => preset(7)}
                                    >
                                        7 hari
                                    </button>
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)]"
                                        onClick={() => preset(30)}
                                    >
                                        30 hari
                                    </button>
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)]"
                                        onClick={presetMonth}
                                    >
                                        Bulan ini
                                    </button>
                                </div>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5">
                                <button
                                    type="button"
                                    className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)] shadow-sm transition-colors hover:bg-[var(--ink)] hover:text-[var(--ink-text)] disabled:cursor-not-allowed disabled:opacity-30"
                                    onClick={() => stepMonth(-1)}
                                    disabled={viewIndex <= minIndex}
                                    aria-label="Bulan sebelumnya"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <span className="display t-strong text-sm font-bold">
                                    {monthNames[viewMonth]} {viewYear}
                                </span>
                                <button
                                    type="button"
                                    className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)] shadow-sm transition-colors hover:bg-[var(--ink)] hover:text-[var(--ink-text)] disabled:cursor-not-allowed disabled:opacity-30"
                                    onClick={() => stepMonth(1)}
                                    disabled={viewIndex >= maxIndex}
                                    aria-label="Bulan berikutnya"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-2 flex items-center gap-2 text-[10px]">
                                <span
                                    className={`rounded-full px-2.5 py-1 font-semibold ${
                                        activeSlot === 'start'
                                            ? 'bg-gradient-to-r from-[var(--brand-2)] to-[var(--brand)] text-white'
                                            : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                                    }`}
                                >
                                    1 Mulai
                                </span>
                                <span className="t-muted">→</span>
                                <span
                                    className={`rounded-full px-2.5 py-1 font-semibold ${
                                        activeSlot === 'end'
                                            ? 'bg-gradient-to-r from-[var(--brand-2)] to-[var(--brand)] text-white'
                                            : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                                    }`}
                                >
                                    2 Akhir
                                </span>
                                <span className="t-muted ml-auto">
                                    {start
                                        ? `${shortDate(start)} — ${effectiveEnd ? shortDate(effectiveEnd) : '…'}`
                                        : 'Pilih tanggal mulai'}
                                </span>
                            </div>

                            <div className="mt-3 grid select-none grid-cols-7 text-center">
                                {weekdays.map((day, index) => (
                                    <span
                                        key={day}
                                        className={`py-1 text-[10px] font-semibold ${
                                            index >= 5
                                                ? 'text-[var(--brand)]'
                                                : 't-muted'
                                        }`}
                                    >
                                        {day}
                                    </span>
                                ))}
                            </div>

                            <div className="grid select-none grid-cols-7 gap-y-1 text-center">
                                {cells.map((date, index) => {
                                    if (!date) {
                                        return (
                                            <div
                                                key={`empty-${index}`}
                                                className="h-9"
                                            />
                                        );
                                    }

                                    const isStart = sameDay(date, start);
                                    const isEnd = sameDay(date, effectiveEnd);
                                    const isInRange = between(
                                        date,
                                        start,
                                        effectiveEnd,
                                    );
                                    const isToday = sameDay(date, today);
                                    const disabledDate = !inBounds(date);

                                    return (
                                        <button
                                            key={date.toISOString()}
                                            type="button"
                                            className={`relative flex h-9 items-center justify-center rounded-full text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-25 ${
                                                isStart || isEnd
                                                    ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-md'
                                                    : isInRange
                                                      ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]'
                                                      : isToday
                                                        ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                        : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                            }`}
                                            onClick={() => selectDate(date)}
                                            onMouseEnter={() => {
                                                if (
                                                    activeSlot === 'end' &&
                                                    start
                                                ) {
                                                    setHover(date);
                                                }
                                            }}
                                            disabled={disabledDate}
                                            aria-pressed={isStart || isEnd}
                                        >
                                            {date.getDate()}
                                            {isToday && !isStart && !isEnd && (
                                                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--brand-2)]" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="mt-3 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                    <div
                                        className={`flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border px-3 transition-colors ${
                                            startError
                                                ? 'border-[var(--bad)] bg-[var(--bad-bg)]'
                                                : activeSlot === 'start'
                                                  ? 'border-[var(--brand)]/50 bg-[var(--surface)]'
                                                  : 'border-[var(--border)] bg-[var(--surface-2)]'
                                        }`}
                                        onClick={() => {
                                            setActiveSlot('start');
                                            startInputRef.current?.focus();
                                        }}
                                    >
                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                                        <input
                                            ref={startInputRef}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={10}
                                            value={startText}
                                            onFocus={() =>
                                                setActiveSlot('start')
                                            }
                                            onChange={(event) =>
                                                changeTyped(
                                                    'start',
                                                    event.target.value,
                                                )
                                            }
                                            onBlur={() =>
                                                setStartText(formatSlash(start))
                                            }
                                            placeholder="DD/MM/YYYY"
                                            aria-label="Tanggal mulai"
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-semibold outline-none"
                                        />
                                    </div>
                                    <span className="t-muted text-xs">→</span>
                                    <div
                                        className={`flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border px-3 transition-colors ${
                                            endError
                                                ? 'border-[var(--bad)] bg-[var(--bad-bg)]'
                                                : activeSlot === 'end'
                                                  ? 'border-[var(--brand)]/50 bg-[var(--surface)]'
                                                  : 'border-[var(--border)] bg-[var(--surface-2)]'
                                        }`}
                                        onClick={() => {
                                            setActiveSlot('end');
                                            endInputRef.current?.focus();
                                        }}
                                    >
                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink)]" />
                                        <input
                                            ref={endInputRef}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={10}
                                            value={endText}
                                            onFocus={() => setActiveSlot('end')}
                                            onChange={(event) =>
                                                changeTyped(
                                                    'end',
                                                    event.target.value,
                                                )
                                            }
                                            onBlur={() =>
                                                setEndText(formatSlash(end))
                                            }
                                            placeholder="DD/MM/YYYY"
                                            aria-label="Tanggal akhir"
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-semibold outline-none"
                                        />
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="icon-btn shrink-0"
                                    onClick={reset}
                                    aria-label="Kosongkan rentang tanggal"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm h-9 shrink-0 rounded-full"
                                    onClick={apply}
                                >
                                    <Check className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                                    Terapkan
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
