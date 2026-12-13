import type { PageProps, User } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    LogOut,
    Moon,
    Scissors,
    Search,
    Settings,
    Sun,
    UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

function ProfileMenu({ user }: { user: User }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="pill flex items-center gap-1.5 py-1 pl-1 pr-1.5 sm:gap-2 sm:py-1.5 sm:pl-1.5 sm:pr-2.5"
                aria-haspopup="true"
                aria-expanded={open}
            >
                <span className="avatar avatar-brand h-8 w-8">
                    {initials(user.name)}
                </span>
                <span className="hidden text-left leading-tight md:block">
                    <span className="t-strong block text-[12px] font-bold">
                        {user.name}
                    </span>
                    <span className="t-muted block text-[10px]">
                        {user.roles?.join(', ') || 'USER'}
                    </span>
                </span>
                <ChevronDown
                    className={`t-muted h-3.5 w-3.5 transition-transform duration-200 ${
                        open ? 'rotate-180' : ''
                    }`}
                />
            </button>

            <div
                className={`menu ${open ? 'open' : ''}`}
                role="menu"
                aria-label="Menu akun"
            >
                <div className="px-2.5 py-2">
                    <p className="t-strong text-[12px] font-bold">
                        {user.name}
                    </p>
                    <p className="t-muted text-[11px]">
                        @{user.username} · {user.roles?.join(', ') || 'USER'}
                    </p>
                </div>
                <div className="menu-sep" />
                <Link
                    href={route('profile.edit')}
                    className="menu-item"
                    onClick={() => setOpen(false)}
                >
                    <UserRound className="h-4 w-4" />
                    Profil saya
                </Link>
                <Link
                    href={route('notifications.index')}
                    className="menu-item"
                    onClick={() => setOpen(false)}
                >
                    <Settings className="h-4 w-4" />
                    Notifikasi &amp; pengaturan
                </Link>
                <div className="menu-sep" />
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="menu-item w-full text-left"
                    style={{ color: 'var(--bad)' }}
                >
                    <LogOut className="h-4 w-4" />
                    Keluar
                </Link>
            </div>
        </div>
    );
}

export default function AppTopbar({
    user,
    unread,
    dark,
    onToggleDark,
    onSearch,
}: {
    user: User;
    unread: number;
    dark: boolean;
    onToggleDark: () => void;
    onSearch: () => void;
}) {
    const { branding } = usePage<PageProps>().props;
    const siteName = branding?.site_name || 'WildShell';

    return (
        <header className="flex items-center justify-between gap-2 sm:gap-2.5">
            <div className="pill flex min-w-0 items-center gap-2 px-2.5 py-1.5 sm:gap-2.5 sm:px-3 sm:py-2 sm:pr-4">
                <Link
                    href={route('dashboard')}
                    className="flex min-w-0 items-center gap-2 sm:gap-2.5"
                    aria-label={`${siteName} — beranda`}
                >
                    {branding?.logo_url ? (
                        <img
                            src={branding.logo_url}
                            alt={siteName}
                            className="h-8 w-8 shrink-0 rounded-full object-contain sm:h-9 sm:w-9"
                        />
                    ) : (
                        <span
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white shadow-sm sm:h-9 sm:w-9"
                            style={{
                                background:
                                    'linear-gradient(135deg,#E64819,#FF7648)',
                            }}
                        >
                            <Scissors className="h-4 w-4" />
                        </span>
                    )}
                    <span className="topbar-wordmark min-w-0 leading-none">
                        <span className="display t-strong block truncate text-[15px] font-bold tracking-tight sm:text-[17px]">
                            {siteName}
                        </span>
                        <span className="t-muted mt-0.5 hidden text-[10px] sm:block">
                            {branding?.tagline || 'ERP Operasional'}
                        </span>
                    </span>
                </Link>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div className="pill flex items-center gap-0 p-1 sm:gap-0.5 sm:p-1.5">
                    <button
                        type="button"
                        onClick={onSearch}
                        className="icon-btn topbar-action"
                        aria-label="Cari"
                        data-tip="Cari"
                    >
                        <Search className="h-4 w-4" />
                    </button>

                    <Link
                        href={route('notifications.index')}
                        className="icon-btn topbar-action relative"
                        aria-label={
                            unread > 0
                                ? `Notifikasi, ${unread} belum dibaca`
                                : 'Notifikasi'
                        }
                        data-tip={
                            unread > 0
                                ? `${unread} notifikasi baru`
                                : 'Notifikasi'
                        }
                    >
                        <Bell className="h-4 w-4" />
                        {unread > 0 && (
                            <span
                                className="dot-pulse absolute right-1.5 top-1.5 h-2 w-2 rounded-full"
                                style={{
                                    background: 'var(--brand)',
                                    boxShadow: '0 0 0 2px var(--surface)',
                                }}
                            />
                        )}
                    </Link>

                    <button
                        type="button"
                        onClick={onToggleDark}
                        className="icon-btn topbar-action"
                        aria-label={dark ? 'Mode terang' : 'Mode gelap'}
                        aria-pressed={dark}
                        data-tip={dark ? 'Mode terang' : 'Mode gelap'}
                    >
                        <Sun className="theme-icon-sun h-4 w-4" />
                        <Moon className="theme-icon-moon h-4 w-4" />
                    </button>
                </div>

                <ProfileMenu user={user} />
            </div>
        </header>
    );
}
