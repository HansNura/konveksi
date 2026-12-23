import { X } from 'lucide-react';
import { ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function DetailDrawer({
    open = true,
    onClose,
    ariaLabel,
    header,
    footer,
    size = 'md',
    children,
}: {
    open?: boolean;
    onClose: () => void;
    ariaLabel: string;
    header: ReactNode;
    footer?: ReactNode;
    size?: 'md' | 'lg' | 'xl';
    children: ReactNode;
}) {
    const widthClass =
        size === 'xl'
            ? 'max-w-[820px]'
            : size === 'lg'
              ? 'max-w-[640px]'
              : 'max-w-[460px]';

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);

        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [open, onClose]);

    if (!open) return null;

    return createPortal(
        <div className="fixed inset-0 z-[110] flex justify-end">
            <div
                className="detail-drawer-backdrop fixed inset-0 bg-[#18181B]/30 backdrop-blur-[4px]"
                onClick={onClose}
            />

            <aside
                className={`detail-drawer-panel relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-[-20px_0_50px_-12px_rgba(24,24,27,0.18)]`}
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel}
            >
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-6 sm:py-5">
                    <div className="flex min-w-0 items-center gap-3">
                        {header}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                        aria-label="Tutup drawer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[color-mix(in_srgb,var(--surface-2)_60%,transparent)] p-5 sm:space-y-5 sm:p-6">
                    {children}
                </div>

                {footer && (
                    <div className="flex items-center gap-2.5 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-4 sm:px-6">
                        {footer}
                    </div>
                )}
            </aside>
        </div>,
        document.body,
    );
}

export function DrawerHeaderIcon({ children }: { children: ReactNode }) {
    return (
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
            {children}
        </div>
    );
}

export function DrawerHero({
    label,
    badge,
    value,
    metaLeft,
    metaRight,
}: {
    label: ReactNode;
    badge?: ReactNode;
    value: ReactNode;
    metaLeft?: ReactNode;
    metaRight?: ReactNode;
}) {
    return (
        <div className="rounded-3xl bg-gradient-to-br from-[#FF784E] via-[#F15A29] to-[#D94314] p-5 text-white shadow-[0_12px_28px_-8px_rgba(241,90,41,0.38)]">
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white/85">
                    {label}
                </span>
                {badge}
            </div>
            <p className="num mt-2 text-3xl font-bold tracking-tight">
                {value}
            </p>
            {(metaLeft || metaRight) && (
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/20 pt-3 text-[11px] text-white/90">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                        {metaLeft}
                    </span>
                    <span className="truncate font-semibold">{metaRight}</span>
                </div>
            )}
        </div>
    );
}

export function DrawerSection({
    title,
    icon,
    action,
    children,
}: {
    title: string;
    icon?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between gap-2">
                <h3 className="t-strong flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                    {icon}
                    {title}
                </h3>
                {action}
            </div>
            {children}
        </section>
    );
}

export function InfoRow({
    label,
    value,
    mono = false,
    divider = false,
}: {
    label: string;
    value: ReactNode;
    mono?: boolean;
    divider?: boolean;
}) {
    return (
        <div
            className={`flex items-center justify-between gap-3 text-xs ${
                divider ? 'border-t border-[var(--border)] pt-2.5' : ''
            }`}
        >
            <span className="t-muted">{label}</span>
            <span
                className={`t-strong min-w-0 truncate text-right font-semibold ${
                    mono ? 'num' : ''
                }`}
            >
                {value}
            </span>
        </div>
    );
}
