import type { ReactNode } from 'react';
import SectionHeader from './SectionHeader';

export default function TableCard({
    title,
    description,
    action,
    hint,
    scrollHint = true,
    hidden = false,
    children,
    footer,
}: {
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    hint?: ReactNode;
    scrollHint?: boolean;
    hidden?: boolean;
    children: ReactNode;
    footer?: ReactNode;
}) {
    return (
        <section
            className="card min-w-0 p-5 sm:p-6"
            hidden={hidden}
        >
            <SectionHeader
                title={title}
                description={description}
                action={action}
            />

            {hint && (
                <p className="t-muted -mt-2 mb-3 text-[11px]">{hint}</p>
            )}

            {scrollHint && (
                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
            )}

            {children}

            {footer}
        </section>
    );
}
