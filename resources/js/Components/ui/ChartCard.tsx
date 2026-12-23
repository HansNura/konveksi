import type { ReactNode } from 'react';

export default function ChartCard({
    title,
    description,
    children,
    className = '',
}: {
    title: ReactNode;
    description?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={`card relative overflow-hidden p-5 sm:p-7 ${className}`}
        >
            <div
                className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full blur-3xl"
                style={{
                    background:
                        'color-mix(in srgb, var(--brand) 6%, transparent)',
                }}
            />

            <div className="relative z-10">
                <div>
                    <h2 className="display t-strong text-lg font-bold sm:text-xl">
                        {title}
                    </h2>
                    {description && (
                        <p className="t-muted mt-1 text-xs sm:text-sm">
                            {description}
                        </p>
                    )}
                </div>

                <div className="mt-5">{children}</div>
            </div>
        </section>
    );
}
