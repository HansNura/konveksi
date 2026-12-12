import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export type Crumb = { label: string; href?: string };

export default function PageHeader({
    title,
    subtitle,
    breadcrumb,
    actions,
}: {
    title: ReactNode;
    subtitle?: ReactNode;
    breadcrumb?: Crumb[];
    actions?: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
                {breadcrumb && breadcrumb.length > 0 && (
                    <div className="t-muted mb-2 flex flex-wrap items-center gap-2 text-xs">
                        {breadcrumb.map((crumb, index) => (
                            <span
                                key={`${crumb.label}-${index}`}
                                className="flex items-center gap-2"
                            >
                                {index > 0 && <span>/</span>}
                                {crumb.href ? (
                                    <Link
                                        href={crumb.href}
                                        className="transition-colors hover:underline"
                                    >
                                        {crumb.label}
                                    </Link>
                                ) : (
                                    <span className="t-body">
                                        {crumb.label}
                                    </span>
                                )}
                            </span>
                        ))}
                    </div>
                )}
                <h1 className="display t-strong text-2xl font-bold sm:text-3xl">
                    {title}
                </h1>
                {subtitle && <p className="t-muted mt-1 text-sm">{subtitle}</p>}
            </div>
            {actions && (
                <div className="page-header-actions flex flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}
