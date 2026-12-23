import { Check, ChevronDown, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type SearchableSelectOption = {
    value: string;
    label: string;
    description?: string;
    group?: string;
    meta?: string;
    icon?: ReactNode;
    disabled?: boolean;
};

type Props = {
    value: string;
    onChange: (value: string) => void;
    options: SearchableSelectOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    disabled?: boolean;
    clearable?: boolean;
    id?: string;
    name?: string;
    className?: string;
    invalid?: boolean;
    describedBy?: string;
};

function HighlightMatch({ text, query }: { text: string; query: string }) {
    const trimmed = query.trim();

    if (!trimmed) return <>{text}</>;

    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

    return (
        <>
            {parts.map((part, index) =>
                part.toLowerCase() === trimmed.toLowerCase() ? (
                    <mark
                        key={index}
                        className="rounded bg-[var(--brand-soft)] px-0.5 text-[var(--brand-dark)]"
                    >
                        {part}
                    </mark>
                ) : (
                    <span key={index}>{part}</span>
                ),
            )}
        </>
    );
}

export default function SearchableSelect({
    value,
    onChange,
    options,
    placeholder = 'Ketik atau pilih…',
    searchPlaceholder = 'Cari…',
    emptyMessage = 'Tidak ada hasil',
    disabled = false,
    clearable = true,
    id,
    name,
    className = '',
    invalid = false,
    describedBy,
}: Props) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const [position, setPosition] = useState({
        top: 0 as number | null,
        bottom: null as number | null,
        left: 0,
        width: 0,
        maxHeight: 320,
    });
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const selected = options.find((option) => option.value === value);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();

        if (!needle) return options;

        return options.filter((option) =>
            [option.label, option.description, option.group, option.meta].some(
                (part) => part?.toLowerCase().includes(needle),
            ),
        );
    }, [options, query]);

    const grouped = useMemo(() => {
        const map = new Map<
            string,
            Array<{ option: SearchableSelectOption; index: number }>
        >();

        filtered.forEach((option, index) => {
            const group = option.group ?? '';
            const rows = map.get(group) ?? [];
            rows.push({ option, index });
            map.set(group, rows);
        });

        return [...map.entries()];
    }, [filtered]);

    const updatePosition = () => {
        const trigger = triggerRef.current;

        if (!trigger) return;

        const rect = trigger.getBoundingClientRect();
        const margin = 12;
        const gap = 6;
        const width = Math.min(
            Math.max(rect.width, 240),
            window.innerWidth - margin * 2,
        );
        const left = Math.max(
            margin,
            Math.min(rect.left, window.innerWidth - width - margin),
        );
        const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
        const spaceAbove = rect.top - gap - margin;
        const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;
        const available = openUp ? spaceAbove : spaceBelow;
        const maxHeight = Math.min(320, Math.max(140, available - 42));

        setPosition({
            top: openUp ? null : rect.bottom + gap,
            bottom: openUp ? window.innerHeight - rect.top + gap : null,
            left,
            width,
            maxHeight,
        });
    };

    const openPanel = () => {
        if (disabled) return;

        updatePosition();
        setOpen(true);
        setQuery('');
        setActiveIndex(0);
        window.setTimeout(() => inputRef.current?.focus(), 0);
    };

    const closePanel = (restoreFocus = false) => {
        setOpen(false);
        setQuery('');

        if (restoreFocus) {
            triggerRef.current?.focus();
        }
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
                closePanel();
            }
        };
        const onViewportChange = () => updatePosition();
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closePanel(true);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, true);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('resize', onViewportChange);
            window.removeEventListener('scroll', onViewportChange, true);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const container = panelRef.current;
        const active = container?.querySelector<HTMLElement>(
            `[data-option-index="${activeIndex}"]`,
        );

        active?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, open]);

    const choose = (option: SearchableSelectOption) => {
        if (option.disabled) return;

        onChange(option.value);
        closePanel(true);
    };

    const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((index) =>
                filtered.length === 0 ? 0 : (index + 1) % filtered.length,
            );
            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex((index) =>
                filtered.length === 0
                    ? 0
                    : (index - 1 + filtered.length) % filtered.length,
            );
            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            const option = filtered[activeIndex];
            if (option) choose(option);
            return;
        }

        if (event.key === 'Escape') {
            event.preventDefault();
            closePanel(true);
            return;
        }

        if (event.key === 'Tab') {
            closePanel();
        }
    };

    return (
        <div className={`relative w-full ${className}`} ref={rootRef}>
            <div
                ref={triggerRef}
                tabIndex={disabled ? -1 : 0}
                role="combobox"
                aria-expanded={open}
                aria-controls={id ? `${id}-listbox` : undefined}
                aria-haspopup="listbox"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className={`flex min-h-[2.75rem] w-full cursor-text items-center gap-2 rounded-full border bg-[var(--surface-2)] px-4 py-2.5 text-left transition-colors sm:min-h-[2.6rem] sm:py-2 ${
                    invalid
                        ? 'border-[var(--bad)]'
                        : open
                          ? 'border-[var(--brand)] bg-[var(--surface)]'
                          : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                } ${disabled ? 'cursor-not-allowed opacity-50 saturate-0' : ''}`}
                onClick={() => {
                    if (open) inputRef.current?.focus();
                    else openPanel();
                }}
                onKeyDown={(event) => {
                    if (disabled || event.target !== event.currentTarget) {
                        return;
                    }

                    if (event.key === 'Enter' || event.key === 'ArrowDown') {
                        event.preventDefault();
                        openPanel();
                    }
                }}
            >
                <Search
                    className={`h-3.5 w-3.5 shrink-0 ${
                        open ? 'text-[var(--brand)]' : 'text-[var(--text-3)]'
                    }`}
                    aria-hidden="true"
                />

                <div className="relative min-w-0 flex-1">
                    <input
                        ref={inputRef}
                        id={id}
                        name={name}
                        type="text"
                        role="searchbox"
                        autoComplete="off"
                        disabled={disabled}
                        value={query}
                        aria-autocomplete="list"
                        aria-controls={id ? `${id}-listbox` : undefined}
                        aria-activedescendant={
                            open && filtered[activeIndex] && id
                                ? `${id}-option-${filtered[activeIndex].value}`
                                : undefined
                        }
                        placeholder={
                            selected
                                ? ''
                                : open
                                  ? searchPlaceholder
                                  : placeholder
                        }
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                            if (!open) openPanel();
                        }}
                        onFocus={() => {
                            if (!open) openPanel();
                        }}
                        onKeyDown={onInputKeyDown}
                        className="w-full border-0 bg-transparent p-0 text-base font-semibold text-[var(--text)] outline-none placeholder:text-[var(--text-3)] focus-visible:shadow-none sm:text-sm"
                        style={{ boxShadow: 'none' }}
                    />

                    {selected && query === '' && (
                        <span
                            className={`pointer-events-none absolute inset-0 flex select-none items-center gap-2 truncate text-base sm:text-sm ${
                                open
                                    ? 'font-medium text-[var(--text-3)]'
                                    : 'font-semibold text-[var(--text)]'
                            }`}
                            aria-hidden="true"
                        >
                            <span className="truncate">{selected.label}</span>
                            {selected.meta && (
                                <span className="ml-auto hidden shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-2)] sm:inline">
                                    {selected.meta}
                                </span>
                            )}
                        </span>
                    )}
                </div>

                <span className="flex shrink-0 items-center gap-1">
                    {clearable && value !== '' && !disabled && (
                        <button
                            type="button"
                            className="grid h-6 w-6 place-items-center rounded-full text-[var(--text-3)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                            onClick={(event) => {
                                event.stopPropagation();
                                onChange('');
                                setQuery('');
                                closePanel(true);
                            }}
                            aria-label="Kosongkan pilihan"
                        >
                            <X className="h-3 w-3" />
                        </button>
                    )}
                    <ChevronDown
                        className={`h-3.5 w-3.5 text-[var(--text-3)] transition-transform ${
                            open ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                    />
                </span>
            </div>

            {open &&
                createPortal(
                    <div
                        ref={panelRef}
                        id={id ? `${id}-listbox` : undefined}
                        role="listbox"
                        aria-label={placeholder}
                        className="fixed z-[130] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
                        style={{
                            top: position.top ?? undefined,
                            bottom: position.bottom ?? undefined,
                            left: position.left,
                            width: position.width,
                        }}
                    >
                        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[10px]">
                            <span className="text-[var(--text-3)]">
                                {filtered.length} opsi
                            </span>
                            <span className="t-muted hidden sm:inline">
                                ↑↓ pilih · Enter · Esc
                            </span>
                        </div>

                        <div
                            className="overflow-y-auto overscroll-contain p-1.5"
                            style={{ maxHeight: position.maxHeight }}
                        >
                            {filtered.length === 0 ? (
                                <div className="px-3 py-8 text-center">
                                    <p className="text-xs font-semibold text-[var(--text)]">
                                        {emptyMessage}
                                    </p>
                                    <p className="t-muted mt-1 text-[10px]">
                                        Periksa ejaan atau gunakan kata kunci
                                        lain.
                                    </p>
                                </div>
                            ) : (
                                grouped.map(([group, rows]) => (
                                    <div
                                        key={group || 'flat'}
                                        className="mb-1 last:mb-0"
                                    >
                                        {group && (
                                            <p className="px-2.5 pb-1 pt-2 text-[9px] font-bold uppercase tracking-wider text-[var(--text-3)]">
                                                {group}
                                            </p>
                                        )}
                                        {rows.map(({ option, index }) => {
                                            const isSelected =
                                                option.value === value;
                                            const isActive =
                                                index === activeIndex;

                                            return (
                                                <button
                                                    key={option.value}
                                                    type="button"
                                                    id={
                                                        id
                                                            ? `${id}-option-${option.value}`
                                                            : undefined
                                                    }
                                                    data-option-index={index}
                                                    role="option"
                                                    aria-selected={isSelected}
                                                    disabled={option.disabled}
                                                    onMouseEnter={() =>
                                                        setActiveIndex(index)
                                                    }
                                                    onClick={() =>
                                                        choose(option)
                                                    }
                                                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                                        isSelected
                                                            ? 'bg-[var(--brand-soft)]'
                                                            : isActive
                                                              ? 'bg-[var(--surface-2)]'
                                                              : 'hover:bg-[var(--surface-2)]'
                                                    }`}
                                                >
                                                    <span className="flex min-w-0 items-center gap-2">
                                                        {option.icon && (
                                                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                                {option.icon}
                                                            </span>
                                                        )}
                                                        <span className="min-w-0">
                                                            <span
                                                                className={`block truncate text-xs font-semibold ${
                                                                    isSelected
                                                                        ? 'text-[var(--brand-dark)]'
                                                                        : 'text-[var(--text)]'
                                                                }`}
                                                            >
                                                                <HighlightMatch
                                                                    text={
                                                                        option.label
                                                                    }
                                                                    query={
                                                                        query
                                                                    }
                                                                />
                                                            </span>
                                                            {option.description && (
                                                                <span className="t-muted mt-0.5 block truncate text-[10px]">
                                                                    <HighlightMatch
                                                                        text={
                                                                            option.description
                                                                        }
                                                                        query={
                                                                            query
                                                                        }
                                                                    />
                                                                </span>
                                                            )}
                                                        </span>
                                                    </span>
                                                    <span className="flex shrink-0 items-center gap-1.5">
                                                        {option.meta && (
                                                            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-2)]">
                                                                {option.meta}
                                                            </span>
                                                        )}
                                                        <span
                                                            className={`grid h-4 w-4 place-items-center rounded-full ${
                                                                isSelected
                                                                    ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                                    : 'border border-[var(--border)] text-transparent'
                                                            }`}
                                                        >
                                                            <Check className="h-2.5 w-2.5" />
                                                        </span>
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
