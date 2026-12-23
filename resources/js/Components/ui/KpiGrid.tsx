import type { ReactNode } from 'react';

const columnClasses = {
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4',
    5: 'lg:grid-cols-5',
    6: 'lg:grid-cols-6',
} as const;

export default function KpiGrid({
    columns = 4,
    children,
}: {
    columns?: keyof typeof columnClasses;
    children: ReactNode;
}) {
    return (
        <div
            className={`grid grid-cols-2 gap-3 sm:gap-4 ${columnClasses[columns]}`}
        >
            {children}
        </div>
    );
}
