import {
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type MonthYear = { year: number; month: number };
export type MonthRangeValue = { start: string; end: string | null };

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

function toIndex(value: MonthYear): number {
    return value.year * 12 + value.month;
}

function fromIndex(index: number): MonthYear {
    return {
        year: Math.floor(index / 12),
        month: ((index % 12) + 12) % 12,
    };
}

function formatLong(value: MonthYear | null): string {
    return value ? `${monthNames[value.month]} ${value.year}` : '-';
}

function formatShort(value: MonthYear | null): string {
    return value ? `${shortMonthNames[value.month]} ${value.year}` : '-';
}

function toMonthValue(value: MonthYear): string {
    return `${value.year}-${String(value.month + 1).padStart(2, '0')}`;
}

function parseMonthValue(value: string | null | undefined): MonthYear {
    const match = value?.match(/^(\d{4})-(\d{2})$/);

    if (!match) {
        const now = new Date();
        return { year: now.getFullYear(), month: now.getMonth() };
    }

    return {
        year: Number(match[1]),
        month: Math.min(11, Math.max(0, Number(match[2]) - 1)),
    };
}

function formatSlash(value: MonthYear | null): string {
    return value
        ? `${String(value.month + 1).padStart(2, '0')}/${value.year}`
        : '';
}

function parseSlash(value: string): MonthYear | null {
    const match = value.trim().match(/^(\d{2})\/(\d{4})$/);

    if (!match) return null;

    const month = Number(match[1]) - 1;
    const year = Number(match[2]);

    if (month < 0 || month > 11 || year < 1900 || year > 2100) {
        return null;
    }

    return { year, month };
}

function maskSlash(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 6);

    return digits.length >= 3
        ? `${digits.slice(0, 2)}/${digits.slice(2)}`
        : digits;
}

function StepBadge({
    index,
    label,
    active,
    done,
}: {
    index: number;
    label: string;
    active: boolean;
    done: boolean;
}) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                active
                    ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm'
                    : done
                      ? 'border border-[var(--brand)] bg-[var(--surface)] text-[var(--brand)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-3)]'
            }`}
        >
            <span
                className={`grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold ${
                    active
                        ? 'bg-white/25 text-white'
                        : done
                          ? 'bg-[var(--brand)] text-white'
                          : 'bg-[var(--surface)] text-[var(--text-3)]'
                }`}
            >
                {done ? <Check className="h-2.5 w-2.5" /> : index}
            </span>
            {label}
        </span>
    );
}

type BaseProps = {
    label?: string;
    className?: string;
    disabled?: boolean;
};

type SingleProps = BaseProps & {
    mode?: 'single';
    value: string;
    onChange: (value: string) => void;
};

type RangeProps = BaseProps & {
    mode: 'range';
    value: MonthRangeValue;
    onChange: (value: MonthRangeValue) => void;
};

export default function MonthPicker(props: SingleProps | RangeProps) {
    const { label = 'Bulan & Tahun', className = '', disabled = false } = props;
    const isRangeMode = props.mode === 'range';
    const appliedStart = parseMonthValue(
        isRangeMode ? props.value.start : props.value,
    );
    const appliedEnd =
        isRangeMode && props.value.end
            ? parseMonthValue(props.value.end)
            : null;
    const [open, setOpen] = useState(false);
    const [yearOpen, setYearOpen] = useState(false);
    const [start, setStart] = useState(appliedStart);
    const [end, setEnd] = useState<MonthYear | null>(appliedEnd);
    const [viewYear, setViewYear] = useState(appliedStart.year);
    const [activeSlot, setActiveSlot] = useState<'start' | 'end'>('start');
    const [hover, setHover] = useState<MonthYear | null>(null);
    const [startText, setStartText] = useState(formatSlash(appliedStart));
    const [endText, setEndText] = useState(formatSlash(appliedEnd));
    const [startError, setStartError] = useState(false);
    const [endError, setEndError] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const yearRef = useRef<HTMLDivElement>(null);
    const startInputRef = useRef<HTMLInputElement>(null);
    const endInputRef = useRef<HTMLInputElement>(null);
    const today = new Date();
    const current: MonthYear = {
        year: today.getFullYear(),
        month: today.getMonth(),
    };
    const yearOptions = useMemo(() => {
        const years = new Set<number>();

        for (let year = current.year - 10; year <= current.year + 10; year++) {
            years.add(year);
        }

        years.add(appliedStart.year);
        years.add(viewYear);

        return [...years].sort((a, b) => a - b);
    }, [appliedStart.year, current.year, viewYear]);
    const selectedMonths =
        isRangeMode && appliedEnd
            ? Math.abs(toIndex(appliedEnd) - toIndex(appliedStart)) + 1
            : 1;
    const triggerText = isRangeMode
        ? appliedEnd
            ? `${formatShort(appliedStart)} — ${formatShort(appliedEnd)}`
            : formatLong(appliedStart)
        : formatLong(appliedStart);

    const openPicker = () => {
        if (disabled) return;

        if (!open) {
            setStart(appliedStart);
            setEnd(appliedEnd);
            setViewYear(appliedStart.year);
            setActiveSlot('start');
            setHover(null);
            setStartText(formatSlash(appliedStart));
            setEndText(formatSlash(appliedEnd));
            setStartError(false);
            setEndError(false);
        }

        setYearOpen(false);
        setOpen((value) => !value);
    };

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Node;

            if (
                rootRef.current &&
                !rootRef.current.contains(target) &&
                !panelRef.current?.contains(target) &&
                !yearRef.current?.contains(target)
            ) {
                setOpen(false);
                setYearOpen(false);
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            if (yearOpen) setYearOpen(false);
            else setOpen(false);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open, yearOpen]);

    useEffect(() => {
        if (!open || yearOpen) return;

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
    }, [open, yearOpen]);

    useEffect(() => {
        if (!yearOpen) return;

        const previousOverflow = document.body.style.overflow;
        const container = yearRef.current;
        const timer = window.setTimeout(() => container?.focus(), 0);
        document.body.style.overflow = 'hidden';
        const focusables = () =>
            Array.from(
                container?.querySelectorAll<HTMLElement>(
                    'button:not([disabled])',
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
        };
    }, [yearOpen]);

    const focusSlot = (slot: 'start' | 'end') => {
        const target = isRangeMode ? slot : 'start';
        setActiveSlot(target);
        window.setTimeout(() => {
            if (target === 'start') startInputRef.current?.focus();
            else endInputRef.current?.focus();
        }, 0);
    };

    const selectMonth = (month: number) => {
        const picked = { year: viewYear, month };

        if (!isRangeMode) {
            setStart(picked);
            setStartText(formatSlash(picked));
            setHover(null);
            return;
        }

        if (activeSlot === 'start') {
            setStart(picked);
            setStartText(formatSlash(picked));
            setEnd(null);
            setEndText('');
            setHover(null);
            setActiveSlot('end');
            return;
        }

        if (toIndex(picked) < toIndex(start)) {
            setStart(picked);
            setEnd({ ...start });
            setStartText(formatSlash(picked));
            setEndText(formatSlash(start));
        } else {
            setEnd(picked);
            setEndText(formatSlash(picked));
        }

        setHover(null);
        setActiveSlot('start');
    };

    const changeTyped = (slot: 'start' | 'end', raw: string) => {
        const masked = maskSlash(raw);

        if (slot === 'start') {
            setStartText(masked);
            if (masked.length < 7) {
                setStartError(false);
                return;
            }
            const parsed = parseSlash(masked);
            if (!parsed) {
                setStartError(true);
                return;
            }
            setStartError(false);
            setStart(parsed);
            setViewYear(parsed.year);
            if (isRangeMode && end && toIndex(parsed) > toIndex(end)) {
                setEnd(null);
                setEndText('');
            }
            return;
        }

        setEndText(masked);
        if (masked.length < 7) {
            setEndError(false);
            return;
        }
        const parsed = parseSlash(masked);
        if (!parsed) {
            setEndError(true);
            return;
        }
        setEndError(false);
        if (toIndex(parsed) < toIndex(start)) {
            setStart(parsed);
            setEnd({ ...start });
            setStartText(formatSlash(parsed));
            setEndText(formatSlash(start));
        } else {
            setEnd(parsed);
        }
        setViewYear(parsed.year);
    };

    const apply = () => {
        if (props.mode === 'range') {
            const finalEnd = end ?? { ...start };
            props.onChange({
                start: toMonthValue(start),
                end: toMonthValue(finalEnd),
            });
        } else {
            props.onChange(toMonthValue(start));
        }

        setOpen(false);
    };

    const quickSelect = (type: 'current' | 'previous') => {
        const picked =
            type === 'current'
                ? { ...current }
                : fromIndex(toIndex(current) - 1);

        setStart(picked);
        setEnd(isRangeMode ? { ...picked } : null);
        setStartText(formatSlash(picked));
        setEndText(isRangeMode ? formatSlash(picked) : '');
        setViewYear(picked.year);
        setActiveSlot('start');
        setHover(null);
    };

    const { minIndex, maxIndex } = useMemo(() => {
        if (!isRangeMode) {
            return { minIndex: toIndex(start), maxIndex: null };
        }

        const effectiveEnd = activeSlot === 'end' && hover ? hover : end;

        if (!effectiveEnd) {
            return { minIndex: toIndex(start), maxIndex: null };
        }

        return {
            minIndex: Math.min(toIndex(start), toIndex(effectiveEnd)),
            maxIndex: Math.max(toIndex(start), toIndex(effectiveEnd)),
        };
    }, [activeSlot, end, hover, isRangeMode, start]);

    return (
        <div
            className={`relative inline-block text-left ${className}`}
            ref={rootRef}
        >
            <button
                type="button"
                className="pill flex min-w-[210px] items-center justify-between gap-2.5 px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-2)] disabled:cursor-not-allowed disabled:opacity-60 sm:py-1.5"
                onClick={openPicker}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={`${label}: ${triggerText}`}
            >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white shadow-sm"
                        style={{
                            background:
                                'linear-gradient(135deg, var(--brand-2), var(--brand))',
                        }}
                    >
                        <CalendarDays className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0">
                        <span className="t-muted block truncate text-[10px] font-medium leading-none">
                            {label}
                        </span>
                        <span className="t-strong num mt-0.5 block truncate text-xs font-bold">
                            {triggerText}
                        </span>
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                    <span className="chip chip-neutral text-[10px]">
                        {selectedMonths} Bulan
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
                            className="max-h-[calc(100dvh-2rem)] w-[min(360px,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-[26px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl outline-none sm:rounded-[30px]"
                            role="dialog"
                            aria-modal="true"
                            aria-label={label}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="chip chip-brand">
                                    {isRangeMode ? 'Rentang' : '1 Bulan'}
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)]"
                                        onClick={() => quickSelect('previous')}
                                    >
                                        Bulan Lalu
                                    </button>
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)]"
                                        onClick={() => quickSelect('current')}
                                    >
                                        Bulan Ini
                                    </button>
                                </div>
                            </div>

                            <div className="mt-2.5 grid grid-cols-[32px_1fr_32px] items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1.5">
                                <button
                                    type="button"
                                    className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)] shadow-sm transition-colors hover:bg-[var(--ink)] hover:text-[var(--ink-text)]"
                                    onClick={() =>
                                        setViewYear((year) => year - 1)
                                    }
                                    aria-label="Tahun sebelumnya"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    className="flex h-8 cursor-pointer select-none items-center justify-center gap-1.5 rounded-xl transition-colors hover:bg-[var(--surface)]"
                                    onClick={() => setYearOpen(true)}
                                    aria-haspopup="dialog"
                                    aria-expanded={yearOpen}
                                    aria-label={`Pilih tahun, sekarang ${viewYear}`}
                                >
                                    <span className="t-muted text-[9px] font-semibold uppercase tracking-[0.14em]">
                                        Tahun
                                    </span>
                                    <span className="num t-strong text-sm font-bold">
                                        {viewYear}
                                    </span>
                                    <ChevronDown className="t-muted h-3 w-3" />
                                </button>
                                <button
                                    type="button"
                                    className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)] shadow-sm transition-colors hover:bg-[var(--ink)] hover:text-[var(--ink-text)]"
                                    onClick={() =>
                                        setViewYear((year) => year + 1)
                                    }
                                    aria-label="Tahun berikutnya"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>

                            {isRangeMode && (
                                <div className="mt-3 flex items-center gap-2">
                                    <StepBadge
                                        index={1}
                                        label="Mulai"
                                        active={activeSlot === 'start'}
                                        done={activeSlot === 'end'}
                                    />
                                    <span
                                        className={`flex-1 border-t border-dashed ${
                                            activeSlot === 'end'
                                                ? 'border-[var(--brand)]/40'
                                                : 'border-[var(--border)]'
                                        }`}
                                    />
                                    <StepBadge
                                        index={2}
                                        label="Akhir"
                                        active={activeSlot === 'end'}
                                        done={end !== null}
                                    />
                                </div>
                            )}

                            <div className="mt-2.5 grid select-none grid-cols-3 gap-1.5">
                                {shortMonthNames.map((month, index) => {
                                    const cellIndex = viewYear * 12 + index;
                                    const isCurrent =
                                        viewYear === current.year &&
                                        index === current.month;
                                    const isStartCell = cellIndex === minIndex;
                                    const isEndCell =
                                        isRangeMode &&
                                        maxIndex !== null &&
                                        cellIndex === maxIndex;
                                    const isInRange =
                                        isRangeMode &&
                                        maxIndex !== null &&
                                        cellIndex > minIndex &&
                                        cellIndex < maxIndex;
                                    const isHover =
                                        isRangeMode &&
                                        activeSlot === 'end' &&
                                        hover !== null &&
                                        cellIndex === toIndex(hover) &&
                                        cellIndex !== toIndex(start);

                                    return (
                                        <button
                                            key={month}
                                            type="button"
                                            className={`relative flex h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                                                isHover
                                                    ? 'border-2 border-dashed border-[var(--brand)] bg-[var(--surface)] text-[var(--brand)]'
                                                    : isStartCell || isEndCell
                                                      ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-md'
                                                      : isInRange
                                                        ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]'
                                                        : isCurrent
                                                          ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                          : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)] hover:bg-[var(--surface-3)]'
                                            }`}
                                            onClick={() => selectMonth(index)}
                                            onMouseEnter={() => {
                                                if (
                                                    isRangeMode &&
                                                    activeSlot === 'end'
                                                ) {
                                                    setHover({
                                                        year: viewYear,
                                                        month: index,
                                                    });
                                                }
                                            }}
                                        >
                                            {month}
                                            {isCurrent &&
                                                !isStartCell &&
                                                !isEndCell && (
                                                    <span className="mt-0.5 h-1 w-1 rounded-full bg-[var(--brand-2)]" />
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
                                                : isRangeMode &&
                                                    activeSlot === 'start'
                                                  ? 'border-[var(--brand)]/50 bg-[var(--surface)] focus-within:border-[var(--brand)]'
                                                  : 'border-[var(--border)] bg-[var(--surface-2)] focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]'
                                        }`}
                                        onClick={() => focusSlot('start')}
                                    >
                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                                        <input
                                            ref={startInputRef}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={7}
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
                                            onBlur={() => {
                                                setStartText(
                                                    formatSlash(start),
                                                );
                                                setStartError(false);
                                            }}
                                            placeholder="MM/YYYY"
                                            aria-label="Bulan mulai MM/YYYY"
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-semibold tracking-wide outline-none"
                                        />
                                    </div>
                                    {isRangeMode && (
                                        <>
                                            <span className="t-muted text-xs">
                                                →
                                            </span>
                                            <div
                                                className={`flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border px-3 transition-colors ${
                                                    endError
                                                        ? 'border-[var(--bad)] bg-[var(--bad-bg)]'
                                                        : activeSlot === 'end'
                                                          ? 'border-[var(--brand)]/50 bg-[var(--surface)] focus-within:border-[var(--brand)]'
                                                          : 'border-[var(--border)] bg-[var(--surface-2)] focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]'
                                                }`}
                                                onClick={() => focusSlot('end')}
                                            >
                                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink)]" />
                                                <input
                                                    ref={endInputRef}
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={7}
                                                    value={endText}
                                                    onFocus={() =>
                                                        setActiveSlot('end')
                                                    }
                                                    onChange={(event) =>
                                                        changeTyped(
                                                            'end',
                                                            event.target.value,
                                                        )
                                                    }
                                                    onBlur={() => {
                                                        setEndText(
                                                            formatSlash(end),
                                                        );
                                                        setEndError(false);
                                                    }}
                                                    placeholder="MM/YYYY"
                                                    aria-label="Bulan akhir MM/YYYY"
                                                    style={{
                                                        boxShadow: 'none',
                                                    }}
                                                    className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-semibold tracking-wide outline-none"
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>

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

            {yearOpen &&
                createPortal(
                    <div
                        ref={yearRef}
                        className="bg-[var(--ink)]/25 fixed inset-0 z-[110] flex items-center justify-center p-4 backdrop-blur-[2px]"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setYearOpen(false);
                            }
                        }}
                    >
                        <div
                            className="w-[min(340px,calc(100vw-2rem))] rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl"
                            role="dialog"
                            aria-modal="true"
                            aria-label="Pilih tahun"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="t-muted text-[9px] font-semibold uppercase tracking-[0.14em]">
                                        Pilih periode
                                    </p>
                                    <h3 className="display t-strong mt-0.5 text-lg font-bold">
                                        Tahun
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    className="grid h-8 w-8 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                                    onClick={() => setYearOpen(false)}
                                    aria-label="Tutup pilih tahun"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-3 grid max-h-[264px] grid-cols-3 gap-2 overflow-y-auto pr-1">
                                {yearOptions.map((year) => {
                                    const selected = year === viewYear;
                                    const isCurrent = year === current.year;

                                    return (
                                        <button
                                            key={year}
                                            type="button"
                                            className={`relative flex h-10 items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                                                selected
                                                    ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-md'
                                                    : isCurrent
                                                      ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                      : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)] hover:bg-[var(--surface-3)]'
                                            }`}
                                            onClick={() => {
                                                setViewYear(year);
                                                setYearOpen(false);
                                            }}
                                            autoFocus={selected}
                                            aria-pressed={selected}
                                        >
                                            {year}
                                            {isCurrent && !selected && (
                                                <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[var(--brand-2)]" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <p className="t-muted mt-3 text-[10px]">
                                Pilih tahun, lalu pilih bulan pada kalender.
                            </p>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
