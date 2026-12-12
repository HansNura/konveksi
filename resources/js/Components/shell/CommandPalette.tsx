import { flatNavigation, type Navigation } from '@/lib/navigation';
import { router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export default function CommandPalette({
    open,
    onClose,
    nav,
}: {
    open: boolean;
    onClose: () => void;
    nav: Navigation;
}) {
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const items = flatNavigation(nav);
    const filtered = items.filter((item) =>
        item.label.toLowerCase().includes(query.trim().toLowerCase()),
    );

    useEffect(() => {
        if (!open) return;
        setQuery('');
        setActiveIndex(0);
        const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
        document.body.classList.add('modal-open');
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKey);
            document.body.classList.remove('modal-open');
        };
    }, [open, onClose]);

    if (!open) return null;

    const visit = (index: number) => {
        const item = filtered[index];
        if (!item) return;
        onClose();
        router.visit(route(item.routeName));
    };

    return (
        <div
            className="modal open"
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian cepat"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                className="modal-panel"
                style={{ maxWidth: '32rem', padding: '1rem' }}
            >
                <div
                    className="flex items-center gap-2.5 rounded-2xl px-3 py-2"
                    style={{
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                    }}
                >
                    <Search className="t-muted h-4 w-4" />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'ArrowDown') {
                                event.preventDefault();
                                setActiveIndex((index) =>
                                    Math.min(index + 1, filtered.length - 1),
                                );
                            } else if (event.key === 'ArrowUp') {
                                event.preventDefault();
                                setActiveIndex((index) =>
                                    Math.max(index - 1, 0),
                                );
                            } else if (event.key === 'Enter') {
                                event.preventDefault();
                                visit(activeIndex);
                            }
                        }}
                        className="t-strong flex-1 border-0 bg-transparent text-base outline-none sm:text-sm"
                        placeholder="Cari modul atau halaman…"
                        autoComplete="off"
                        aria-label="Cari modul"
                    />
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onClose}
                        aria-label="Tutup"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>

                <div className="no-scrollbar mt-2 max-h-[60vh] overflow-y-auto">
                    <p className="t-muted px-3 py-2 text-[11px] font-bold uppercase tracking-wide">
                        Navigasi
                    </p>
                    {filtered.length === 0 && (
                        <p className="t-muted px-3 py-4 text-xs">
                            Tidak ada hasil untuk “{query}”.
                        </p>
                    )}
                    {filtered.map((item, index) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => visit(index)}
                                className={`menu-item w-full text-left ${index === activeIndex ? 't-strong bg-[var(--surface-2)]' : ''}`}
                            >
                                <Icon className="h-4 w-4" />
                                {item.label}
                            </button>
                        );
                    })}
                </div>
                <p className="t-muted px-3 pb-1 pt-2 text-[11px]">
                    ↑ ↓ untuk memilih · Enter untuk membuka · Esc untuk menutup
                </p>
            </div>
        </div>
    );
}
