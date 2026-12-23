import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export function useDebouncedValue<T>(value: T, delay = 400): T {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(value), delay);

        return () => window.clearTimeout(timer);
    }, [value, delay]);

    return debounced;
}

export default function TableSearch({
    value,
    onChange,
    placeholder = 'Cari…',
    label = 'Cari data',
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    label?: string;
}) {
    return (
        <label className="relative block w-full min-w-0">
            <span className="sr-only">{label}</span>
            <Search
                className="t-muted pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
            />
            <input
                className="input pl-10 pr-9 font-medium"
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    aria-label="Hapus pencarian"
                    className="t-body absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-[var(--surface-3)] transition-colors hover:text-[var(--text)]"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </label>
    );
}
