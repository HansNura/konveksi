import SearchableSelect from '@/Components/ui/SearchableSelect';
import type { ReactNode } from 'react';

function displayFilterLabel(label: string): string {
    const stripped = label.replace(/^Filter\s+/i, '').trim();

    return stripped
        ? stripped.charAt(0).toUpperCase() + stripped.slice(1)
        : label;
}

export function FilterSelect({
    label,
    value,
    onChange,
    options,
    allLabel,
    icon,
    className = '',
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
    allLabel: string;
    icon?: ReactNode;
    className?: string;
}) {
    const content =
        options.length > 8 ? (
            <SearchableSelect
                value={value}
                onChange={onChange}
                placeholder={allLabel}
                searchPlaceholder={`Cari ${displayFilterLabel(label).toLowerCase()}…`}
                emptyMessage={`${displayFilterLabel(label)} tidak ditemukan`}
                options={[{ value: '', label: allLabel }, ...options]}
            />
        ) : (
            <select
                className="select font-semibold"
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

    return (
        <div className={`space-y-1.5 ${className}`}>
            <span className="t-body inline-flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                {icon && <span className="shrink-0">{icon}</span>}
                {displayFilterLabel(label)}
            </span>
            {content}
        </div>
    );
}

export function FilterCheck({
    label,
    checked,
    onChange,
    icon,
    className = '',
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    icon?: ReactNode;
    className?: string;
}) {
    return (
        <button
            type="button"
            aria-pressed={checked}
            onClick={() => onChange(!checked)}
            className={`inline-flex min-h-[2.875rem] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:border-[var(--border-strong)] focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_srgb,var(--brand)_14%,transparent)] sm:min-h-[2.6rem] sm:gap-2 sm:px-4 sm:text-xs ${
                checked
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-3)]'
            } ${className}`}
        >
            {icon && (
                <span
                    className={
                        checked ? 'text-[var(--brand)]' : 't-muted'
                    }
                >
                    {icon}
                </span>
            )}
            <span>{label}</span>
            <span
                className={`hidden h-2 w-2 shrink-0 rounded-full transition-colors sm:block ${
                    checked
                        ? 'bg-[var(--brand)]'
                        : 'bg-[var(--border-strong)]'
                }`}
            />
        </button>
    );
}
