import { CalendarDays, Check, ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function YearPicker({
    value,
    onChange,
    label = 'Tahun',
    years,
    className = '',
}: {
    value: number;
    onChange: (year: number) => void;
    label?: string;
    years?: number[];
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const options = useMemo(() => {
        if (years && years.length > 0) {
            return [...new Set([...years, value])].sort((a, b) => b - a);
        }

        const currentYear = new Date().getFullYear();

        return Array.from({ length: 7 }, (_, index) => currentYear + 1 - index);
    }, [years, value]);

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (event: MouseEvent | TouchEvent) => {
            if (
                wrapperRef.current?.contains(event.target as Node)
            ) {
                return;
            }
            setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('touchstart', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('touchstart', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div ref={wrapperRef} className={`relative ${className}`}>
            <button
                type="button"
                aria-label={`Pilih ${label.toLowerCase()}`}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((current) => !current)}
                className="t-body inline-flex min-h-[2.25rem] cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:border-[var(--border-strong)] focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_srgb,var(--brand)_14%,transparent)]"
            >
                <CalendarDays className="h-3.5 w-3.5 text-[var(--brand)]" />
                <span className="t-muted font-medium">{label}</span>
                <span className="num t-strong font-bold">{value}</span>
                <ChevronDown
                    className={`t-muted h-3.5 w-3.5 transition-transform ${
                        open ? 'rotate-180' : ''
                    }`}
                />
            </button>

            {open && (
                <div
                    role="listbox"
                    aria-label={`Pilih ${label.toLowerCase()}`}
                    className="fade-up absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-2xl"
                >
                    <p className="t-muted px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider">
                        Pilih {label}
                    </p>
                    {options.map((year) => {
                        const active = year === value;

                        return (
                            <button
                                key={year}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => {
                                    onChange(year);
                                    setOpen(false);
                                }}
                                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                                    active
                                        ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                                        : 't-body hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                }`}
                            >
                                <span className="num">{year}</span>
                                {active && (
                                    <Check className="h-3.5 w-3.5 text-[var(--brand)]" />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
