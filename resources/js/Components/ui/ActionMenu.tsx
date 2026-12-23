import { MoreHorizontal } from 'lucide-react';
import {
    Fragment,
    ReactNode,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';

export type ActionMenuItem = {
    key: string;
    label: string;
    icon?: ReactNode;
    iconClass?: string;
    hint?: string;
    onClick: () => void;
    disabled?: boolean;
    tone?: 'default' | 'danger';
    dividerBefore?: boolean;
};

const MENU_WIDTH = 208;

export default function ActionMenu({
    items,
    ariaLabel,
    headerLabel = 'Aksi',
    headerMeta,
    onOpenChange,
}: {
    items: ActionMenuItem[];
    ariaLabel?: string;
    headerLabel?: string;
    headerMeta?: string;
    onOpenChange?: (open: boolean) => void;
}) {
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    const label = ariaLabel ?? headerLabel;

    const close = useCallback(() => {
        setOpen(false);
        onOpenChange?.(false);
    }, [onOpenChange]);

    const toggle = () => {
        if (open) {
            close();

            return;
        }

        const trigger = triggerRef.current;
        if (!trigger) return;

        const rect = trigger.getBoundingClientRect();
        setPosition({
            top: rect.bottom + 6,
            left: Math.min(
                Math.max(8, rect.right - MENU_WIDTH),
                Math.max(8, window.innerWidth - MENU_WIDTH - 8),
            ),
        });
        setOpen(true);
        onOpenChange?.(true);
    };

    useLayoutEffect(() => {
        if (!open || !menuRef.current || !triggerRef.current) return;

        const trigger = triggerRef.current.getBoundingClientRect();
        const menu = menuRef.current.getBoundingClientRect();
        let top = trigger.bottom + 6;

        if (top + menu.height > window.innerHeight - 8) {
            top = Math.max(8, trigger.top - menu.height - 6);
        }

        const left = Math.min(
            Math.max(8, trigger.right - menu.width),
            Math.max(8, window.innerWidth - menu.width - 8),
        );

        menuRef.current.style.top = `${top}px`;
        menuRef.current.style.left = `${left}px`;
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const focusTimer = window.setTimeout(() => {
            menuRef.current
                ?.querySelector<HTMLButtonElement>(
                    '[role="menuitem"]:not(:disabled)',
                )
                ?.focus({ preventScroll: true });
        }, 20);

        const onPointerDown = (event: MouseEvent | TouchEvent) => {
            const target = event.target as Node;
            if (
                menuRef.current?.contains(target) ||
                triggerRef.current?.contains(target)
            ) {
                return;
            }
            close();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                close();
                triggerRef.current?.focus({ preventScroll: true });
            }
        };
        const onViewportChange = () => close();

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('touchstart', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, true);

        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('touchstart', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('resize', onViewportChange);
            window.removeEventListener('scroll', onViewportChange, true);
        };
    }, [open, close]);

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                className={`group ml-auto grid h-9 w-9 cursor-pointer place-items-center rounded-full border shadow-sm transition-all duration-200 active:scale-95 ${
                    open
                        ? 'border-transparent bg-[var(--ink)] text-[var(--ink-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)] hover:-translate-y-0.5 hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] hover:shadow-md'
                }`}
                title={label}
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
            >
                <MoreHorizontal
                    className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                />
            </button>
            {open &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="menu"
                        aria-label={label}
                        className="fade-up fixed z-[130] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[0_20px_40px_-10px_rgba(24,24,27,0.16),0_0_0_1px_rgba(24,24,27,0.03)]"
                        style={{
                            top: position.top,
                            left: position.left,
                            width: MENU_WIDTH,
                        }}
                    >
                        <div className="mb-1 flex items-center justify-between border-b border-[var(--border)] px-2.5 py-1.5">
                            <span className="t-muted text-[10px] font-bold uppercase tracking-wider">
                                {headerLabel}
                            </span>
                            {headerMeta && (
                                <span className="t-body num text-[10px] font-semibold">
                                    {headerMeta}
                                </span>
                            )}
                        </div>

                        {items.map((item) => (
                            <Fragment key={item.key}>
                                {item.dividerBefore && (
                                    <div className="my-1.5 border-t border-[var(--border)]" />
                                )}
                                <button
                                    type="button"
                                    role="menuitem"
                                    disabled={item.disabled}
                                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40 ${
                                        item.tone === 'danger'
                                            ? 'hover:bg-[var(--bad-bg)]'
                                            : 't-body hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                                    }`}
                                    style={
                                        item.tone === 'danger'
                                            ? { color: 'var(--bad)' }
                                            : undefined
                                    }
                                    onClick={() => {
                                        if (item.disabled) return;
                                        close();
                                        item.onClick();
                                    }}
                                >
                                    {item.icon && (
                                        <span
                                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg ${
                                                item.iconClass ??
                                                'bg-[var(--surface-2)] text-[var(--text-2)]'
                                            }`}
                                            aria-hidden="true"
                                        >
                                            {item.icon}
                                        </span>
                                    )}
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate">
                                            {item.label}
                                        </span>
                                        {item.hint && (
                                            <span className="t-muted mt-0.5 block text-[10px] font-normal">
                                                {item.hint}
                                            </span>
                                        )}
                                    </span>
                                </button>
                            </Fragment>
                        ))}
                    </div>,
                    document.body,
                )}
        </>
    );
}
