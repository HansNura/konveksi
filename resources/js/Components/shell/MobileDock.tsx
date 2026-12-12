import { menuIsActive, type Navigation } from '@/lib/navigation';
import { Link } from '@inertiajs/react';
import { Menu } from 'lucide-react';

export default function MobileDock({
    nav,
    onOpenSheet,
}: {
    nav: Navigation;
    onOpenSheet: () => void;
}) {
    const preferred = ['dashboard', 'sdm', 'inventori', 'pengadaan'];
    const chosen = preferred
        .map((key) => nav.menus.find((menu) => menu.key === key))
        .filter((menu): menu is NonNullable<typeof menu> => Boolean(menu));
    const rest = nav.menus.filter((menu) => !preferred.includes(menu.key));
    const menus = [...chosen, ...rest].slice(0, 4);
    const moreActive = menus.every((menu) => !menuIsActive(menu));

    return (
        <nav className="dock no-print" aria-label="Navigasi seluler">
            {menus.map((menu) => {
                const Icon = menu.icon;
                const active = menuIsActive(menu);
                return (
                    <Link
                        key={menu.key}
                        href={route(menu.items[0].routeName)}
                        className={`dock-item ${active ? 'active' : ''}`}
                        aria-label={menu.label}
                        aria-current={active ? 'page' : undefined}
                    >
                        <Icon />
                        <span>{menu.label}</span>
                    </Link>
                );
            })}
            <button
                type="button"
                className={`dock-item ${moreActive ? 'active' : ''}`}
                onClick={onOpenSheet}
                aria-label="Menu modul lainnya"
                aria-haspopup="dialog"
                aria-expanded={false}
            >
                <Menu />
                <span>Lainnya</span>
            </button>
        </nav>
    );
}
