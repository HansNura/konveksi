import { Search } from 'lucide-react';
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
        <label className="relative block min-w-0 sm:max-w-xs">
            <span className="sr-only">{label}</span>
            <Search
                className="t-muted pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                aria-hidden="true"
            />
            <input
                className="input w-full pl-9"
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
            />
        </label>
    );
}
