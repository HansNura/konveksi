import ApplicationLogo from '@/Components/ApplicationLogo';
import Dropdown from '@/Components/Dropdown';
import NavLink from '@/Components/NavLink';
import ResponsiveNavLink from '@/Components/ResponsiveNavLink';
import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useState } from 'react';

export default function Authenticated({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const page = usePage();
    const user = page.props.auth.user;
    const flash = page.props.flash as { success?: string; error?: string };
    const unreadNotifications =
        (page.props.notifications_unread as number) ?? 0;
    const roles = user.roles ?? [];
    const isAdmin = roles.includes('ADMIN');
    const isDireksi = roles.includes('DIREKSI');
    const isGudang = roles.includes('GUDANG');
    const isAdminGudang = roles.includes('ADMIN_GUDANG');
    const isMandor = roles.includes('MANDOR');
    const canAttendance = isAdmin || roles.includes('ADMIN_ABSENSI');
    const canEmployees =
        isAdmin ||
        isAdminGudang ||
        roles.includes('ADMIN_ABSENSI') ||
        isMandor ||
        isDireksi;
    const canInventory = isAdmin || isAdminGudang || isGudang || isDireksi;
    const canPurchasing = isAdmin || isAdminGudang || isGudang || isDireksi;
    const canProduction = isAdmin || isAdminGudang || isGudang || isMandor;
    const canOpname = isAdmin || isAdminGudang || isGudang || isDireksi;
    const canDelivery = isAdmin || isAdminGudang || isGudang;

    const [showingNavigationDropdown, setShowingNavigationDropdown] =
        useState(false);

    const links = [
        { name: 'Dashboard', routeName: 'dashboard', show: true },
        { name: 'Pengguna', routeName: 'users.index', show: isAdmin },
        { name: 'Pegawai', routeName: 'employees.index', show: canEmployees },
        {
            name: 'Jenjang & Gaji',
            routeName: 'salary-levels.index',
            show: isAdmin,
        },
        {
            name: 'Presensi',
            routeName: 'attendance.index',
            show: canAttendance,
        },
        {
            name: 'Payroll',
            routeName: 'payroll.index',
            show: isAdmin || isDireksi,
        },
        { name: 'Kasbon', routeName: 'cash-advances.index', show: isAdmin },
        {
            name: 'Tarif Borongan',
            routeName: 'piece-rates.index',
            show: isAdmin || isMandor || isDireksi,
        },
        { name: 'Inventori', routeName: 'inventory.index', show: canInventory },
        { name: 'Mitra', routeName: 'partners.index', show: canPurchasing },
        {
            name: 'Pengadaan',
            routeName: 'purchasing.index',
            show: canPurchasing,
        },
        { name: 'Produksi', routeName: 'spk.index', show: canProduction },
        { name: 'Opname', routeName: 'opname.index', show: canOpname },
        { name: 'Pengiriman', routeName: 'delivery.index', show: canDelivery },
        { name: 'Audit', routeName: 'audit.index', show: isAdmin || isDireksi },
    ].filter((link) => link.show);

    return (
        <div className="min-h-screen bg-slate-100">
            <nav className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 justify-between">
                        <div className="flex">
                            <div className="flex shrink-0 items-center gap-2">
                                <Link
                                    href="/"
                                    className="flex items-center gap-2"
                                >
                                    <ApplicationLogo className="block h-8 w-auto fill-current text-indigo-700" />
                                    <span className="hidden text-sm font-semibold text-slate-800 sm:block">
                                        Konveksi
                                    </span>
                                </Link>
                            </div>

                            <div className="hidden space-x-6 sm:-my-px sm:ms-10 sm:flex">
                                {links.map((link) => (
                                    <NavLink
                                        key={link.routeName}
                                        href={route(link.routeName)}
                                        active={route().current(
                                            link.routeName.replace(
                                                '.index',
                                                '*',
                                            ),
                                        )}
                                    >
                                        {link.name}
                                    </NavLink>
                                ))}
                            </div>
                        </div>

                        <div className="hidden sm:ms-6 sm:flex sm:items-center">
                            <Link
                                href={route('notifications.index')}
                                className="me-3 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600"
                            >
                                Notifikasi
                                {unreadNotifications > 0 && (
                                    <span className="ms-1 rounded-full bg-red-600 px-1.5 text-white">
                                        {unreadNotifications}
                                    </span>
                                )}
                            </Link>
                            <span className="me-3 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                                {roles.join(', ') || 'USER'}
                            </span>
                            <div className="relative ms-3">
                                <Dropdown>
                                    <Dropdown.Trigger>
                                        <span className="inline-flex rounded-md">
                                            <button
                                                type="button"
                                                className="inline-flex items-center rounded-md border border-transparent bg-white px-3 py-2 text-sm font-medium leading-4 text-gray-500 transition hover:text-gray-700 focus:outline-none"
                                            >
                                                {user.name}
                                                <svg
                                                    className="-me-0.5 ms-2 h-4 w-4"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 20 20"
                                                    fill="currentColor"
                                                >
                                                    <path
                                                        fillRule="evenodd"
                                                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                                                        clipRule="evenodd"
                                                    />
                                                </svg>
                                            </button>
                                        </span>
                                    </Dropdown.Trigger>
                                    <Dropdown.Content>
                                        <Dropdown.Link
                                            href={route('profile.edit')}
                                        >
                                            Profil
                                        </Dropdown.Link>
                                        <Dropdown.Link
                                            href={route('logout')}
                                            method="post"
                                            as="button"
                                        >
                                            Keluar
                                        </Dropdown.Link>
                                    </Dropdown.Content>
                                </Dropdown>
                            </div>
                        </div>

                        <div className="-me-2 flex items-center sm:hidden">
                            <button
                                onClick={() =>
                                    setShowingNavigationDropdown(
                                        (prev) => !prev,
                                    )
                                }
                                className="inline-flex items-center justify-center rounded-md p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-500 focus:outline-none"
                            >
                                <svg
                                    className="h-6 w-6"
                                    stroke="currentColor"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        className={
                                            !showingNavigationDropdown
                                                ? 'inline-flex'
                                                : 'hidden'
                                        }
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M4 6h16M4 12h16M4 18h16"
                                    />
                                    <path
                                        className={
                                            showingNavigationDropdown
                                                ? 'inline-flex'
                                                : 'hidden'
                                        }
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                <div
                    className={
                        (showingNavigationDropdown ? 'block' : 'hidden') +
                        ' sm:hidden'
                    }
                >
                    <div className="space-y-1 pb-3 pt-2">
                        {links.map((link) => (
                            <ResponsiveNavLink
                                key={link.routeName}
                                href={route(link.routeName)}
                                active={route().current(
                                    link.routeName.replace('.index', '*'),
                                )}
                            >
                                {link.name}
                            </ResponsiveNavLink>
                        ))}
                    </div>
                    <div className="border-t border-gray-200 pb-1 pt-4">
                        <div className="px-4">
                            <div className="text-base font-medium text-gray-800">
                                {user.name}
                            </div>
                            <div className="text-sm font-medium text-gray-500">
                                {user.username}
                            </div>
                        </div>
                        <div className="mt-3 space-y-1">
                            <ResponsiveNavLink
                                href={route('notifications.index')}
                            >
                                Notifikasi{' '}
                                {unreadNotifications > 0
                                    ? `(${unreadNotifications})`
                                    : ''}
                            </ResponsiveNavLink>
                            <ResponsiveNavLink href={route('profile.edit')}>
                                Profil
                            </ResponsiveNavLink>
                            <ResponsiveNavLink
                                method="post"
                                href={route('logout')}
                                as="button"
                            >
                                Keluar
                            </ResponsiveNavLink>
                        </div>
                    </div>
                </div>
            </nav>

            {header && (
                <header className="bg-white shadow-sm">
                    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                        {header}
                    </div>
                </header>
            )}

            <main>
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                            {flash.error}
                        </div>
                    )}
                    {children}
                </div>
            </main>
        </div>
    );
}
