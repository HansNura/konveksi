import type { ReactNode } from 'react';

export default function FormSection({
    step,
    title,
    description,
    accent = false,
    className = '',
    children,
}: {
    step: number;
    title: string;
    description: string;
    accent?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section
            className={`rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5 ${className}`}
        >
            <div className="flex items-center gap-2.5">
                <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                        accent
                            ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white'
                            : 'bg-[var(--ink)] text-[var(--ink-text)]'
                    }`}
                    aria-hidden="true"
                >
                    {step}
                </span>
                <div className="min-w-0">
                    <h3 className="t-strong text-sm font-bold">{title}</h3>
                    <p className="t-muted text-[11px]">{description}</p>
                </div>
            </div>
            <div className="mt-4">{children}</div>
        </section>
    );
}
