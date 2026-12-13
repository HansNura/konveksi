import SearchableSelect from '@/Components/ui/SearchableSelect';
import type { ReactNode } from 'react';

const columnClasses = {
    2: 'lg:grid-cols-2',
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4',
    5: 'lg:grid-cols-5',
} as const;

export default function FilterBar({
    columns = 4,
    action,
    children,
}: {
    columns?: keyof typeof columnClasses;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="mb-3 flex flex-col gap-2">
            <div
                className={`grid gap-2 sm:grid-cols-2 ${columnClasses[columns]}`}
            >
                {children}
            </div>
            {action && (
                <div className="flex flex-wrap items-center gap-2">
                    {action}
                </div>
            )}
        </div>
    );
}

export function FilterSelect({
    label,
    value,
    onChange,
    options,
    allLabel,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
    allLabel: string;
}) {
    if (options.length > 8) {
        return (
            <SearchableSelect
                value={value}
                onChange={onChange}
                placeholder={allLabel}
                searchPlaceholder={`Cari ${label.toLowerCase()}…`}
                emptyMessage={`${label} tidak ditemukan`}
                options={[{ value: '', label: allLabel }, ...options]}
            />
        );
    }

    return (
        <select
            className="select"
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
        >
            <option value="">{allLabel}</option>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}

export function FilterReset({
    onClick,
    activeCount = 0,
}: {
    onClick: () => void;
    activeCount?: number;
}) {
    return (
        <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={onClick}
            disabled={activeCount === 0}
        >
            Reset filter
            {activeCount > 0 && (
                <span className="chip chip-neutral">{activeCount}</span>
            )}
        </button>
    );
}
