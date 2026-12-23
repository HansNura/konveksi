import { menuIsActive, type NavMenu, type Navigation } from '@/lib/navigation';
import { Link, router } from '@inertiajs/react';
import { LogOut, Moon, Sparkles, Sun, UserRound } from 'lucide-react';

export default function AppRail({
    nav,
    motion,
    dark,
    openKey,
    onToggleMotion,
    onToggleDark,
    onOpenMenu,
    onCloseMenu,
}: {
    nav: Navigation;
    motion: boolean;
    dark: boolean;
    openKey?: string | null;
    onToggleMotion: () => void;
    onToggleDark: () => void;
    onOpenMenu: (menu: NavMenu) => void;
    onCloseMenu: () => void;
}) {
    const activate = (menu: NavMenu) => {
        if (menu.items.length === 1) {
            onCloseMenu();
            router.visit(route(menu.items[0].routeName));
            return;
        }
        onOpenMenu(menu);
    };

    return (
        <aside
            id="rail"
            className="no-print hidden shrink-0 md:sticky md:top-3 md:z-30 md:flex md:max-h-[calc(100vh-1.5rem)] md:flex-col md:items-center md:gap-3 lg:top-6 lg:max-h-[calc(100vh-3rem)]"
        >
            <div className="pill flex flex-col gap-1.5 p-1.5">
                <button
                    type="button"
                    onClick={onToggleDark}
                    className="nav-item rail-link"
                    data-label="Mode gelap / terang"
                    aria-label="Ganti tema"
                    aria-pressed={dark}
                >
                    <Sun className="theme-icon-sun nav-icon h-4 w-4" />
                    <Moon className="theme-icon-moon nav-icon h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={onToggleMotion}
                    className="nav-item rail-link"
                    data-label="Animasi"
                    aria-label="Ganti animasi"
                    aria-pressed={motion}
                >
                    <Sparkles className="nav-icon h-4 w-4" />
                </button>
            </div>

            <nav
                className="pill flex flex-col gap-1.5 p-1.5"
                aria-label="Navigasi modul"
            >
                {nav.menus.map((menu) => {
                    const Icon = menu.icon;
                    const active = menuIsActive(menu);
                    const open = openKey === menu.key;
                    return (
                        <button
                            key={menu.key}
                            type="button"
                            onClick={() => activate(menu)}
                            className={`nav-item rail-link ${active ? 'active' : ''} ${
                                open && !active
                                    ? 'bg-[var(--surface-2)] text-[var(--text)]'
                                    : ''
                            }`}
                            data-label={menu.label}
                            aria-label={menu.label}
                            aria-expanded={open}
                            aria-current={active ? 'true' : undefined}
                        >
                            <Icon className="nav-icon h-4 w-4" />
                        </button>
                    );
                })}
            </nav>

            <div className="pill flex flex-col gap-1.5 p-1.5">
                <Link
                    href={route('profile.edit')}
                    className={`nav-item rail-link ${route().current('profile.*') ? 'active' : ''}`}
                    data-label="Profil & pengaturan"
                    aria-label="Profil & pengaturan"
                >
                    <UserRound className="nav-icon h-4 w-4" />
                </Link>
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="nav-item rail-link"
                    data-label="Keluar"
                    aria-label="Keluar"
                    style={{ color: 'var(--bad)' }}
                >
                    <LogOut className="nav-icon h-4 w-4" />
                </Link>
            </div>
        </aside>
    );
}
