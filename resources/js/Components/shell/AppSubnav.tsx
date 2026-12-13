import { activeItemOf, subnavItems, type NavMenu } from '@/lib/navigation';
import { Link } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export default function AppSubnav({
    menu,
    onClose,
}: {
    menu: NavMenu;
    onClose: () => void;
}) {
    const items = subnavItems(menu);
    const active = activeItemOf(items);
    const MenuIcon = menu.icon;
    const navRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const target =
            navRef.current?.querySelector<HTMLElement>(
                '[aria-current="page"]',
            ) ?? navRef.current?.querySelector<HTMLElement>('a');
        target?.focus({ preventScroll: true });
    }, [menu.key]);

    return (
        <>
            <div
                className="flyout-backdrop no-print fixed inset-0 z-20 hidden bg-black/35 backdrop-blur-[3px] dark:bg-black/60 md:block"
                aria-hidden="true"
            />
            <aside
                data-subnav
                className="flyout no-print fixed left-[96px] top-[96px] z-40 hidden max-h-[calc(100vh-7rem)] w-[232px] flex-col md:flex lg:left-[104px] lg:top-[104px] lg:max-h-[calc(100vh-8rem)]"
                aria-label={`Submenu ${menu.label}`}
            >
                <div
                    className="card flex min-h-0 flex-1 flex-col overflow-hidden"
                    style={{
                        boxShadow:
                            '0 32px 80px -24px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.08)',
                    }}
                >
                    <div
                        className="flex items-center gap-2.5 border-b px-3.5 py-2.5"
                        style={{ borderColor: 'var(--border)' }}
                    >
                        <span
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                            style={{
                                background: 'var(--brand-soft)',
                                color: 'var(--brand)',
                            }}
                        >
                            <MenuIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1 leading-tight">
                            <p className="t-strong truncate text-[13px] font-bold">
                                {menu.label}
                            </p>
                            <p className="t-muted text-[10px]">
                                {items.length} halaman
                            </p>
                        </div>
                        <button
                            type="button"
                            className="icon-btn -mr-1 h-7 w-7"
                            onClick={onClose}
                            aria-label="Tutup submenu"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>

                    <nav
                        ref={navRef}
                        className="no-scrollbar flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2"
                        aria-label={`Navigasi ${menu.label}`}
                    >
                        {items.map((item) => {
                            const Icon = item.icon;
                            const isActive = active?.key === item.key;
                            return (
                                <Link
                                    key={item.key}
                                    href={route(item.routeName)}
                                    className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-1 text-[12.5px] font-medium transition-colors ${
                                        isActive
                                            ? 'bg-[var(--ink)] text-[var(--ink-text)] shadow-sm'
                                            : 't-body hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                    }`}
                                    aria-current={isActive ? 'page' : undefined}
                                >
                                    <span
                                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg transition-colors ${
                                            isActive
                                                ? 'bg-white/15'
                                                : 'bg-[var(--surface-2)] group-hover:bg-[var(--surface-3)]'
                                        }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="truncate">
                                        {item.label}
                                    </span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>
            </aside>
        </>
    );
}
