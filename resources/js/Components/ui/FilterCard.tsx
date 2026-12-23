import { ChevronDown, Filter, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { ReactNode, useState } from 'react';

export type FilterTone = 'neutral' | 'brand' | 'ok' | 'info' | 'violet';

export type FilterChip = {
    key: string;
    label: ReactNode;
    onClear: () => void;
    tone?: FilterTone;
};

const chipToneClass: Record<FilterTone, string> = {
    neutral: 'bg-[var(--surface-2)] text-[var(--text)]',
    brand: 'bg-[var(--brand-soft)] text-[var(--brand)]',
    ok: 'bg-[var(--ok-bg)] text-[var(--ok)]',
    info: 'bg-[var(--info-bg)] text-[var(--info)]',
    violet: 'bg-[var(--violet-bg)] text-[var(--violet)]',
};

export default function FilterCard({
    title = 'Filter Data',
    description,
    summary,
    chips = [],
    emptyText = 'Menampilkan semua data pada tab ini.',
    search,
    quick,
    advanced,
    advancedActiveCount = 0,
    onClearAdvanced,
    onReset,
    footerActions,
    children,
}: {
    title?: string;
    description?: ReactNode;
    summary: ReactNode;
    chips?: FilterChip[];
    emptyText?: ReactNode;
    search?: ReactNode;
    quick?: ReactNode;
    advanced?: ReactNode;
    advancedActiveCount?: number;
    onClearAdvanced?: () => void;
    onReset?: () => void;
    footerActions?: ReactNode;
    children?: ReactNode;
}) {
    const [showAdvanced, setShowAdvanced] = useState(false);
    const hasActiveFilters = chips.length > 0 || advancedActiveCount > 0;
    const hasToolbar = Boolean(search || quick || advanced);

    return (
        <section className="card p-5 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-white shadow-[0_8px_18px_-4px_rgba(241,90,41,0.35)]"
                        style={{
                            background:
                                'linear-gradient(135deg, var(--brand-2), var(--brand))',
                        }}
                    >
                        <Filter className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="display t-strong text-base font-bold tracking-tight sm:text-lg">
                            {title}
                        </h2>
                        {description && (
                            <p className="t-muted mt-0.5 text-xs">
                                {description}
                            </p>
                        )}
                    </div>
                </div>

                <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[var(--surface-2)] px-3.5 py-2 sm:self-center">
                    <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                            hasActiveFilters
                                ? 'bg-[var(--brand)]'
                                : 'bg-[var(--ok)]'
                        }`}
                    />
                    <span className="t-muted num text-xs tabular-nums">
                        {summary}
                    </span>
                </div>
            </div>

            {hasToolbar && (
                <div className="mt-5 flex flex-col items-stretch gap-2.5 md:flex-row md:items-center">
                    <div className="min-w-0 flex-1">{search}</div>

                    {(quick || advanced) && (
                        <div className="flex flex-1 items-center gap-2 md:flex-none md:[&>*]:flex-none">
                            {quick && (
                                <div className="flex min-w-0 flex-1 items-center gap-2 [&>*]:flex-1 md:flex-none md:[&>*]:flex-none">
                                    {quick}
                                </div>
                            )}
                            {advanced && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowAdvanced((current) => !current)
                                    }
                                    aria-expanded={showAdvanced}
                                    className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:border-[var(--border-strong)] focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_srgb,var(--brand)_14%,transparent)] md:flex-none ${
                                        showAdvanced ||
                                        advancedActiveCount > 0
                                            ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--ink-text)]'
                                            : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)]'
                                    }`}
                                >
                                    <SlidersHorizontal
                                        className={`h-3.5 w-3.5 ${
                                            showAdvanced ||
                                            advancedActiveCount > 0
                                                ? 'text-[var(--brand-2)]'
                                                : 't-muted'
                                        }`}
                                    />
                                    <span>Filter Lanjutan</span>
                                    {advancedActiveCount > 0 && (
                                        <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--brand)] px-1 text-[10px] font-bold text-white">
                                            {advancedActiveCount}
                                        </span>
                                    )}
                                    <ChevronDown
                                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                            showAdvanced ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            {showAdvanced && advanced && (
                <div className="panel-anim mt-3.5 space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface-2)] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="t-muted text-[11px] font-bold uppercase tracking-wider">
                            Opsi Filter Lanjutan
                        </span>
                        {advancedActiveCount > 0 && onClearAdvanced && (
                            <button
                                type="button"
                                onClick={onClearAdvanced}
                                className="cursor-pointer text-[11px] font-semibold text-[var(--brand)] hover:underline"
                            >
                                Bersihkan filter lanjutan
                            </button>
                        )}
                    </div>
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                        {advanced}
                    </div>
                </div>
            )}

            {children && <div className="mt-4">{children}</div>}

            <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {chips.length === 0 ? (
                        <p className="t-muted text-xs">{emptyText}</p>
                    ) : (
                        <>
                            <span className="t-muted mr-1 text-[11px] font-medium">
                                Filter aktif:
                            </span>
                            {chips.map((chip) => (
                                <button
                                    key={chip.key}
                                    type="button"
                                    onClick={chip.onClear}
                                    aria-label={`Hapus filter ${chip.key}`}
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full py-1 pl-2.5 pr-1.5 text-[11px] font-semibold transition-opacity hover:opacity-85 ${
                                        chipToneClass[chip.tone ?? 'neutral']
                                    }`}
                                >
                                    {chip.label}
                                    <span className="grid h-4 w-4 place-items-center rounded-full">
                                        <X className="h-2.5 w-2.5" />
                                    </span>
                                </button>
                            ))}
                        </>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
                    {footerActions}
                    {onReset && (
                        <button
                            type="button"
                            disabled={!hasActiveFilters}
                            onClick={onReset}
                            className="t-body inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] disabled:pointer-events-none disabled:opacity-40"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset filter</span>
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}
