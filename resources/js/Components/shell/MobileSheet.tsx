import { activeItemOf, subnavItems, type Navigation } from '@/lib/navigation';
import { Link } from '@inertiajs/react';
import { Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import { useEffect } from 'react';

export default function MobileSheet({
    open,
    onClose,
    nav,
    dark,
    motion,
    onToggleDark,
    onToggleMotion,
    onSearch,
}: {
    open: boolean;
    onClose: () => void;
    nav: Navigation;
    dark: boolean;
    motion: boolean;
    onToggleDark: () => void;
    onToggleMotion: () => void;
    onSearch: () => void;
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        document.body.classList.add('modal-open');
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.classList.remove('modal-open');
        };
    }, [open, onClose]);

    const groups = nav.menus
        .map((menu) => ({ ...menu, items: subnavItems(menu) }))
        .filter((menu) => menu.items.length > 0);

    return (
        <div
            className={`sheet no-print ${open ? 'open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label="Semua modul"
            aria-hidden={!open}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="sheet-panel">
                <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                        <h2 className="display t-strong text-lg font-bold">
                            Semua Modul
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">Navigasi cepat</p>
                    </div>
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onClose}
                        aria-label="Tutup"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {groups.map((group) => (
                    <div key={group.key} className="mb-4">
                        <p className="t-muted mb-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wide">
                            {group.label}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active =
                                    activeItemOf(group.items)?.key === item.key;
                                return (
                                    <Link
                                        key={item.key}
                                        href={route(item.routeName)}
                                        className={`sheet-link ${active ? 'is-active' : ''}`}
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                        onClick={onClose}
                                    >
                                        <span className="sheet-icon">
                                            <Icon className="h-4 w-4" />
                                        </span>
                                        <span className="t-strong text-[12px] font-semibold">
                                            {item.label}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}

                <div className="mt-4 grid grid-cols-3 gap-2">
                    <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={onToggleDark}
                        aria-pressed={dark}
                    >
                        {dark ? (
                            <Sun className="h-4 w-4" />
                        ) : (
                            <Moon className="h-4 w-4" />
                        )}
                        Tema
                    </button>
                    <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={onToggleMotion}
                        aria-pressed={motion}
                    >
                        <Sparkles className="h-4 w-4" />
                        Animasi
                    </button>
                    <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => {
                            onClose();
                            onSearch();
                        }}
                    >
                        <Search className="h-4 w-4" />
                        Cari
                    </button>
                </div>
                <p className="t-muted mt-3 text-[10px]">
                    Prototipe · data operasional
                </p>
            </div>
        </div>
    );
}
