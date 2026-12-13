import { Info, Lightbulb } from 'lucide-react';
import type { ReactNode } from 'react';

export type FormGuideStep = {
    title: string;
    description?: string;
};

const columnsClass = {
    1: 'sm:grid-cols-1',
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
} as const;

export default function FormGuide({
    title = 'Alur pengisian',
    description,
    steps,
    note,
    columns = 2,
    compact = false,
    className = '',
}: {
    title?: string;
    description?: ReactNode;
    steps: FormGuideStep[];
    note?: ReactNode;
    columns?: keyof typeof columnsClass;
    compact?: boolean;
    className?: string;
}) {
    return (
        <section
            className={`rounded-3xl border border-[var(--border)] bg-[var(--surface-2)] ${
                compact ? 'p-3 sm:p-4' : 'p-4 sm:p-5'
            } ${className}`}
            aria-label={title}
        >
            <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                    <Info className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="t-strong text-sm font-bold">{title}</h3>
                        <span className="chip chip-brand text-[10px]">
                            {steps.length} langkah
                        </span>
                    </div>
                    {description && (
                        <p className="t-muted mt-0.5 text-[11px] leading-relaxed">
                            {description}
                        </p>
                    )}
                </div>
            </div>

            <ol className={`mt-3 grid gap-2 ${columnsClass[columns]}`}>
                {steps.map((step, index) => (
                    <li
                        key={`${index}-${step.title}`}
                        className={`flex gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] ${
                            compact ? 'p-2.5' : 'p-3'
                        }`}
                    >
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-[10px] font-bold text-[var(--ink-text)]">
                            {index + 1}
                        </span>
                        <span className="min-w-0">
                            <span className="t-strong block text-[11px] font-semibold">
                                {step.title}
                            </span>
                            {step.description && (
                                <span className="t-muted mt-0.5 block text-[10px] leading-relaxed">
                                    {step.description}
                                </span>
                            )}
                        </span>
                    </li>
                ))}
            </ol>

            {note && (
                <p className="t-muted mt-3 flex items-start gap-2 border-t border-[var(--border)] pt-3 text-[10px] leading-relaxed">
                    <Lightbulb
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                        aria-hidden="true"
                    />
                    <span>{note}</span>
                </p>
            )}
        </section>
    );
}
