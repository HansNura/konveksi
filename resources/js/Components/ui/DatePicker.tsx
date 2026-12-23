import {
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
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

function normalize(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseISO(value?: string): Date {
    const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!match) return normalize(new Date());

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
    );

    return Number.isNaN(date.getTime()) ? normalize(new Date()) : date;
}

function formatISO(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatSlash(date: Date): string {
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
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

function shortDate(date: Date): string {
    return `${date.getDate()} ${shortMonthNames[date.getMonth()]} ${date.getFullYear()}`;
}

function sameDay(a: Date | null, b: Date | null): boolean {
    return !!a && !!b && a.getTime() === b.getTime();
}

type Props = {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    min?: string;
    max?: string;
    className?: string;
    disabled?: boolean;
    fullWidth?: boolean;
    showLabel?: boolean;
    placeholder?: string;
    clearable?: boolean;
};

export default function DatePicker({
    value,
    onChange,
    label = 'Tanggal',
    min,
    max,
    className = '',
    disabled = false,
    fullWidth = false,
    showLabel = true,
    placeholder = 'Pilih tanggal',
    clearable = false,
}: Props) {
    const hasValue = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const selected = hasValue ? parseISO(value) : normalize(new Date());
    const minDate = min ? parseISO(min) : null;
    const maxDate = max ? parseISO(max) : null;
    const today = normalize(new Date());
    const yesterday = new Date(today.getTime() - 86400000);
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(selected);
    const [viewYear, setViewYear] = useState(selected.getFullYear());
    const [viewMonth, setViewMonth] = useState(selected.getMonth());
    const [text, setText] = useState(formatSlash(selected));
    const [error, setError] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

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

    const openPicker = () => {
        if (disabled) return;

        if (!open) {
            setDraft(selected);
            setText(formatSlash(selected));
            setViewYear(selected.getFullYear());
            setViewMonth(selected.getMonth());
            setError(false);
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

        setDraft(date);
        setText(formatSlash(date));
        setError(false);
    };

    const pickPreset = (date: Date) => {
        const picked = normalize(date);
        if (!inBounds(picked)) return;

        setDraft(picked);
        setText(formatSlash(picked));
        setViewYear(picked.getFullYear());
        setViewMonth(picked.getMonth());
        setError(false);
    };

    const changeTyped = (raw: string) => {
        const masked = maskSlash(raw);
        setText(masked);

        if (masked.length < 10) {
            setError(false);
            return;
        }

        const parsed = parseSlash(masked);

        if (!parsed || !inBounds(parsed)) {
            setError(true);
            return;
        }

        setError(false);
        setDraft(parsed);
        setViewYear(parsed.getFullYear());
        setViewMonth(parsed.getMonth());
    };

    const apply = () => {
        onChange(formatISO(draft));
        setOpen(false);
    };

    const badge = sameDay(draft, today)
        ? 'Hari Ini'
        : sameDay(draft, yesterday)
          ? 'Kemarin'
          : 'Terpilih';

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
                    fullWidth ? 'w-full' : 'min-w-[210px]'
                } gap-2.5 px-2.5 py-2 sm:py-1.5`}
                onClick={openPicker}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={`${label}: ${
                    hasValue ? shortDate(selected) : placeholder
                }`}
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
                        {showLabel && (
                            <span className="t-muted block truncate text-[10px] font-medium leading-none">
                                {label}
                            </span>
                        )}
                        <span
                            className={`block truncate font-bold ${
                                showLabel ? 'mt-0.5' : ''
                            } text-xs ${
                                hasValue ? 't-strong' : 't-muted'
                            }`}
                        >
                            {hasValue ? shortDate(selected) : placeholder}
                        </span>
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                    {hasValue && (
                        <span className="chip chip-brand text-[10px]">
                            {badge}
                        </span>
                    )}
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
                                    Satu Tanggal
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                    {clearable && hasValue && (
                                        <button
                                            type="button"
                                            className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)]"
                                            onClick={() => {
                                                onChange('');
                                                setOpen(false);
                                                setError(false);
                                            }}
                                        >
                                            Semua tanggal
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
                                        onClick={() => pickPreset(today)}
                                        disabled={!inBounds(today)}
                                    >
                                        Hari Ini
                                    </button>
                                    <button
                                        type="button"
                                        className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] transition-colors hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
                                        onClick={() => pickPreset(yesterday)}
                                        disabled={!inBounds(yesterday)}
                                    >
                                        Kemarin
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

                                    const isSelected = sameDay(date, draft);
                                    const isToday = sameDay(date, today);
                                    const isDisabled = !inBounds(date);

                                    return (
                                        <button
                                            key={date.toISOString()}
                                            type="button"
                                            className={`relative flex h-9 items-center justify-center rounded-full text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-25 ${
                                                isSelected
                                                    ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-md'
                                                    : isToday
                                                      ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                      : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                            }`}
                                            onClick={() => selectDate(date)}
                                            disabled={isDisabled}
                                            aria-pressed={isSelected}
                                        >
                                            {date.getDate()}
                                            {isToday && !isSelected && (
                                                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--brand-2)]" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="mt-3 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                                <div
                                    className={`flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border px-3 transition-colors ${
                                        error
                                            ? 'border-[var(--bad)] bg-[var(--bad-bg)]'
                                            : 'border-[var(--border)] bg-[var(--surface-2)] focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]'
                                    }`}
                                >
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={text}
                                        onChange={(event) =>
                                            changeTyped(event.target.value)
                                        }
                                        onBlur={() => {
                                            setText(formatSlash(draft));
                                            setError(false);
                                        }}
                                        placeholder="DD/MM/YYYY"
                                        aria-label="Tanggal DD/MM/YYYY"
                                        style={{ boxShadow: 'none' }}
                                        className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-semibold tracking-wide outline-none"
                                    />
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
        </div>
    );
}
