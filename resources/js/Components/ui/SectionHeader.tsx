import type { ReactNode } from 'react';

export default function SectionHeader({
    title,
    description,
    action,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={`mb-4 flex flex-wrap items-start justify-between gap-3 ${className ?? ''}`}
        >
            <div className="min-w-0">
                <h2 className="display t-strong text-base font-bold">
                    {title}
                </h2>
                {description && (
                    <p className="t-muted mt-0.5 text-xs">{description}</p>
                )}
            </div>
            {action && (
                <div className="flex flex-wrap items-center gap-2">
                    {action}
                </div>
            )}
        </div>
    );
}
