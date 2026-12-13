import AppRail from '@/Components/shell/AppRail';
import AppSubnav from '@/Components/shell/AppSubnav';
import AppTopbar from '@/Components/shell/AppTopbar';
import CommandPalette from '@/Components/shell/CommandPalette';
import MobileDock from '@/Components/shell/MobileDock';
import MobileSheet from '@/Components/shell/MobileSheet';
import ToastHost from '@/Components/ui/ToastHost';
import { buildNavigation, menuIsActive } from '@/lib/navigation';
import {
    armReveal,
    isDark,
    isMotionOn,
    toggleDark,
    toggleMotion,
} from '@/lib/theme';
import type { User } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Clock } from 'lucide-react';
import { PropsWithChildren, useEffect, useMemo, useRef, useState } from 'react';

export default function Authenticated({ children }: PropsWithChildren) {
    const page = usePage();
    const user = page.props.auth.user as User;
    const roles = user.roles ?? [];
    const roleKey = roles.join(',');

    const nav = useMemo(
        () => buildNavigation(roleKey ? roleKey.split(',') : []),
        [roleKey],
    );

    const [dark, setDark] = useState<boolean>(() => isDark());
    const [motion, setMotion] = useState<boolean>(() => isMotionOn());
    const [searchOpen, setSearchOpen] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState<string | null>(null);
    const openMenu = nav.menus.find((menu) => menu.key === menuOpen);
    const previousUrl = useRef(page.url);
    const mainRef = useRef<HTMLElement>(null);

    useEffect(() => {
        if (previousUrl.current === page.url) return;
        previousUrl.current = page.url;

        if (menuOpen) {
            const menu = nav.menus.find((item) => item.key === menuOpen);
            if (!menu || !menuIsActive(menu)) setMenuOpen(null);
        }
    }, [page.url, menuOpen, nav]);

    useEffect(() => {
        if (!menuOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (target.closest('[data-subnav]') || target.closest('#rail')) {
                return;
            }
            setMenuOpen(null);
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [menuOpen]);

    const shared = page.props as unknown as {
        notifications_unread?: number;
        session_expires_at?: number;
    };
    const unread = Number(shared.notifications_unread ?? 0);
    const sessionExpiresAt = Number(shared.session_expires_at ?? 0);
    const [sessionRemaining, setSessionRemaining] = useState(0);

    useEffect(() => {
        document.body.classList.add('has-dock');
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => armReveal(), 40);
        return () => window.clearTimeout(timer);
    }, [page.url, motion]);

    useEffect(() => {
        const el = mainRef.current;
        if (!el) return;
        el.classList.remove('fade-up');
        void el.offsetWidth;
        el.classList.add('fade-up');
    }, [page.url]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setMenuOpen(null);
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setSearchOpen((value) => !value);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (!sessionExpiresAt) return;
        const tick = () =>
            setSessionRemaining(
                Math.max(0, sessionExpiresAt - Math.floor(Date.now() / 1000)),
            );
        tick();
        const timer = window.setInterval(tick, 30000);
        return () => window.clearInterval(timer);
    }, [sessionExpiresAt]);

    const handleToggleDark = () => setDark(toggleDark());

    const handleToggleMotion = () => {
        const next = toggleMotion();
        setMotion(next);
        if (next) window.setTimeout(() => armReveal(), 60);
    };

    return (
        <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col gap-5 p-3 sm:gap-6 sm:p-5 lg:p-6">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-sm focus:text-[var(--ink-text)]"
            >
                Lewati ke konten
            </a>

            <AppTopbar
                user={user}
                unread={unread}
                dark={dark}
                onToggleDark={handleToggleDark}
                onSearch={() => setSearchOpen(true)}
            />

            <div className="flex flex-col items-start gap-5 sm:gap-6 md:flex-row">
                <AppRail
                    nav={nav}
                    motion={motion}
                    dark={dark}
                    openKey={menuOpen}
                    onToggleMotion={handleToggleMotion}
                    onToggleDark={handleToggleDark}
                    onOpenMenu={(menu) =>
                        setMenuOpen((current) =>
                            current === menu.key ? null : menu.key,
                        )
                    }
                    onCloseMenu={() => setMenuOpen(null)}
                />

                {openMenu && (
                    <AppSubnav
                        menu={openMenu}
                        onClose={() => setMenuOpen(null)}
                    />
                )}

                <main
                    id="main-content"
                    tabIndex={-1}
                    ref={mainRef}
                    className="fade-up flex w-full min-w-0 flex-1 flex-col gap-5 sm:gap-6"
                >
                    {sessionRemaining > 0 && sessionRemaining <= 900 && (
                        <div className="subcard flex flex-col justify-between gap-2 p-3 text-xs sm:flex-row sm:items-center">
                            <span className="t-body flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                Sesi berakhir dalam{' '}
                                {Math.ceil(sessionRemaining / 60)} menit.
                            </span>
                            <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={() =>
                                    router.post(route('session.extend'))
                                }
                            >
                                Perpanjang Sesi
                            </button>
                        </div>
                    )}

                    {children}
                </main>
            </div>

            <MobileDock nav={nav} onOpenSheet={() => setSheetOpen(true)} />

            <MobileSheet
                open={sheetOpen}
                onClose={() => setSheetOpen(false)}
                nav={nav}
                dark={dark}
                motion={motion}
                onToggleDark={handleToggleDark}
                onToggleMotion={handleToggleMotion}
                onSearch={() => setSearchOpen(true)}
            />

            <CommandPalette
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                nav={nav}
            />

            <ToastHost />
        </div>
    );
}
