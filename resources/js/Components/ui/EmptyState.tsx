import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export default function EmptyState({
    title,
    description,
    icon: Icon,
    action,
}: {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            {Icon && (
                <span className="t-muted mb-3 grid h-16 w-16 place-items-center rounded-full bg-[var(--surface-2)]">
                    <Icon className="h-8 w-8" />
                </span>
            )}
            <p className="t-strong text-sm font-semibold">{title}</p>
            {description && (
                <p className="t-muted mt-1 max-w-sm text-xs">{description}</p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
