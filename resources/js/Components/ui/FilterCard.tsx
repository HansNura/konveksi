import { Filter, X } from 'lucide-react';
import type { ReactNode } from 'react';

export type FilterChip = {
    key: string;
    label: string;
    onClear: () => void;
};

export default function FilterCard({
    title = 'Filter Data',
    description,
    summary,
    chips = [],
    emptyText = 'Menampilkan semua data pada tab ini.',
    children,
}: {
    title?: string;
    description?: string;
    summary: string;
    chips?: FilterChip[];
    emptyText?: string;
    children: ReactNode;
}) {
    return (
        <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                        style={{
                            background: 'var(--brand-soft)',
                            color: 'var(--brand)',
                        }}
                    >
                        <Filter className="h-4 w-4" />
                    </span>
                    <div>
                        <h2 className="display t-strong text-sm font-bold">
                            {title}
                        </h2>
                        {description && (
                            <p className="t-muted mt-0.5 text-xs">
                                {description}
                            </p>
                        )}
                    </div>
                </div>
                <span
                    className={
                        chips.length > 0
                            ? 'chip chip-brand'
                            : 'chip chip-neutral'
                    }
                >
                    {summary}
                </span>
            </div>

            <div className="mt-4">{children}</div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                {chips.length > 0 ? (
                    <>
                        <span className="t-muted mr-1 text-[11px] font-medium">
                            Filter aktif
                        </span>
                        {chips.map((chip) => (
                            <button
                                key={chip.key}
                                type="button"
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-medium transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)]"
                                onClick={chip.onClear}
                                aria-label={`Hapus ${chip.label}`}
                            >
                                {chip.label}
                                <X className="h-3 w-3" />
                            </button>
                        ))}
                    </>
                ) : (
                    <span className="t-muted text-[11px]">{emptyText}</span>
                )}
            </div>
        </section>
    );
}
