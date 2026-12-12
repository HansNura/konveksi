import type { LucideIcon } from 'lucide-react';
import {
    BadgeDollarSign,
    Boxes,
    Building2,
    CalendarCheck,
    ClipboardCheck,
    Clock,
    Contact,
    CreditCard,
    Handshake,
    LayoutGrid,
    Scissors,
    Settings,
    ShieldCheck,
    ShoppingCart,
    Tag,
    Truck,
    Upload,
    UserCog,
    Users,
    Wallet,
} from 'lucide-react';

export type NavItem = {
    key: string;
    label: string;
    routeName: string;
    icon: LucideIcon;
    pattern: string;
    show: (roles: string[]) => boolean;
    /** Halaman yang sudah punya tab sendiri di dalam halaman (tidak tampil di submenu topbar). */
    inSubnav?: boolean;
};

export type NavMenu = {
    key: string;
    label: string;
    icon: LucideIcon;
    items: NavItem[];
};

export type Navigation = {
    menus: NavMenu[];
};

const any = (roles: string[], allowed: string[]) =>
    roles.includes('SUPER_ADMIN') ||
    allowed.some((role) => roles.includes(role));

const always = () => true;

export function buildNavigation(roles: string[]): Navigation {
    const item = (
        key: string,
        label: string,
        routeName: string,
        icon: LucideIcon,
        pattern: string,
        show: (r: string[]) => boolean = always,
        inSubnav = true,
    ): NavItem => ({
        key,
        label,
        routeName,
        icon,
        pattern,
        show,
        inSubnav,
    });

    const menus: NavMenu[] = [
        {
            key: 'dashboard',
            label: 'Dashboard',
            icon: LayoutGrid,
            items: [
                item(
                    'dashboard',
                    'Dashboard',
                    'dashboard',
                    LayoutGrid,
                    'dashboard',
                ),
            ],
        },
        {
            key: 'sdm',
            label: 'SDM',
            icon: Users,
            items: [
                item(
                    'attendance',
                    'Presensi',
                    'attendance.index',
                    CalendarCheck,
                    'attendance.*',
                    (r) => any(r, ['ADMIN', 'ADMIN_ABSENSI']),
                ),
                item(
                    'attendance-import',
                    'Impor Presensi',
                    'attendance.import',
                    Upload,
                    'attendance.import',
                    (r) => any(r, ['ADMIN', 'ADMIN_ABSENSI']),
                    false,
                ),
                item(
                    'overtime',
                    'Lembur',
                    'attendance.overtime.index',
                    Clock,
                    'attendance.overtime.*',
                    (r) => any(r, ['ADMIN', 'ADMIN_ABSENSI', 'MANDOR']),
                    false,
                ),
                item(
                    'employees',
                    'Pegawai',
                    'employees.index',
                    Users,
                    'employees.*',
                    (r) =>
                        any(r, [
                            'ADMIN',
                            'ADMIN_GUDANG',
                            'ADMIN_ABSENSI',
                            'MANDOR',
                            'DIREKSI',
                        ]),
                ),
                item(
                    'employee-master',
                    'Master HR',
                    'employees.master',
                    Contact,
                    'employees.master',
                    (r) => any(r, ['ADMIN']),
                ),
                item(
                    'salary-levels',
                    'Jenjang & Gaji',
                    'salary-levels.index',
                    BadgeDollarSign,
                    'salary-levels.*',
                    (r) => any(r, ['ADMIN', 'MANDOR', 'DIREKSI']),
                ),
                item(
                    'piece-rates',
                    'Tarif Borongan',
                    'piece-rates.index',
                    Tag,
                    'piece-rates.*',
                    (r) => any(r, ['ADMIN', 'MANDOR', 'DIREKSI']),
                ),
                item(
                    'payroll',
                    'Payroll',
                    'payroll.index',
                    Wallet,
                    'payroll.*',
                    (r) => any(r, ['ADMIN', 'DIREKSI']),
                ),
                item(
                    'payroll-config',
                    'Konfigurasi Payroll',
                    'payroll.config',
                    Settings,
                    'payroll.config*',
                    (r) => any(r, ['ADMIN']),
                    false,
                ),
                item(
                    'cash-advances',
                    'Kasbon',
                    'cash-advances.index',
                    CreditCard,
                    'cash-advances.*',
                    (r) => any(r, ['ADMIN']),
                ),
                item(
                    'users',
                    'Pengguna',
                    'users.index',
                    UserCog,
                    'users.*',
                    (r) => any(r, ['ADMIN']),
                ),
            ],
        },
        {
            key: 'inventori',
            label: 'Inventori',
            icon: Boxes,
            items: [
                item(
                    'inventory',
                    'Inventori',
                    'inventory.index',
                    Boxes,
                    'inventory.*',
                    (r) =>
                        any(r, ['ADMIN', 'ADMIN_GUDANG', 'GUDANG', 'DIREKSI']),
                ),
                item(
                    'inventory-master',
                    'Master Inventori',
                    'inventory.master',
                    Building2,
                    'inventory.master',
                    (r) => any(r, ['ADMIN', 'ADMIN_GUDANG']),
                ),
                item(
                    'opname',
                    'Stock Opname',
                    'opname.index',
                    ClipboardCheck,
                    'opname.*',
                    (r) =>
                        any(r, ['ADMIN', 'ADMIN_GUDANG', 'GUDANG', 'DIREKSI']),
                ),
                item(
                    'partners',
                    'Mitra',
                    'partners.index',
                    Handshake,
                    'partners.*',
                    (r) =>
                        any(r, ['ADMIN', 'ADMIN_GUDANG', 'GUDANG', 'DIREKSI']),
                ),
            ],
        },
        {
            key: 'pengadaan',
            label: 'Pengadaan',
            icon: ShoppingCart,
            items: [
                item(
                    'purchasing',
                    'Purchase Order',
                    'purchasing.index',
                    ShoppingCart,
                    'purchasing.*',
                    (r) =>
                        any(r, ['ADMIN', 'ADMIN_GUDANG', 'GUDANG', 'DIREKSI']),
                ),
            ],
        },
        {
            key: 'produksi',
            label: 'Produksi',
            icon: Scissors,
            items: [
                item(
                    'production',
                    'SPK Produksi',
                    'spk.index',
                    Scissors,
                    'spk.*',
                    (r) =>
                        any(r, ['ADMIN', 'ADMIN_GUDANG', 'GUDANG', 'MANDOR']),
                ),
            ],
        },
        {
            key: 'pengiriman',
            label: 'Pengiriman',
            icon: Truck,
            items: [
                item(
                    'delivery',
                    'Surat Jalan',
                    'delivery.index',
                    Truck,
                    'delivery.*',
                    (r) => any(r, ['ADMIN', 'ADMIN_GUDANG', 'GUDANG']),
                ),
            ],
        },
        {
            key: 'sistem',
            label: 'Sistem',
            icon: Settings,
            items: [
                item(
                    'audit',
                    'Jejak Audit',
                    'audit.index',
                    ShieldCheck,
                    'audit.*',
                    (r) => any(r, ['ADMIN', 'DIREKSI']),
                ),
                item(
                    'settings',
                    'Brand & Identitas',
                    'settings.index',
                    Settings,
                    'settings.*',
                    (r) => any(r, ['ADMIN']),
                ),
            ],
        },
    ];

    return {
        menus: menus
            .map((menu) => ({
                ...menu,
                items: menu.items.filter((entry) => entry.show(roles)),
            }))
            .filter((menu) => menu.items.length > 0),
    };
}

export function flatNavigation(nav: Navigation): NavItem[] {
    return nav.menus.flatMap((menu) => menu.items);
}

export function menuIsActive(menu: NavMenu): boolean {
    return menu.items.some((item) => route().current(item.pattern));
}

export function subnavItems(menu: NavMenu): NavItem[] {
    return menu.items.filter((item) => item.inSubnav !== false);
}

const literalScore = (pattern: string) => pattern.replace(/[*?]/g, '').length;

export function activeItemOf(items: NavItem[]): NavItem | undefined {
    return items
        .filter((item) => route().current(item.pattern))
        .sort((a, b) => literalScore(b.pattern) - literalScore(a.pattern))[0];
}
