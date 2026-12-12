import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'default' | 'brand' | 'ok' | 'warn' | 'bad' | 'info' | 'violet';

const iconTone: Record<Tone, string> = {
    default: 'bg-[var(--surface-2)] text-[var(--text-2)]',
    brand: 'bg-[var(--brand-soft)] text-[var(--brand)]',
    ok: 'bg-[var(--ok-bg)] text-[var(--ok)]',
    warn: 'bg-[var(--warn-bg)] text-[var(--warn)]',
    bad: 'bg-[var(--bad-bg)] text-[var(--bad)]',
    info: 'bg-[var(--info-bg)] text-[var(--info)]',
    violet: 'bg-[var(--violet-bg)] text-[var(--violet)]',
};

export default function StatCard({
    label,
    value,
    icon: Icon,
    hint,
    footer,
    tone = 'default',
    brand = false,
    compact = false,
}: {
    label: ReactNode;
    value: ReactNode;
    icon?: LucideIcon;
    hint?: ReactNode;
    footer?: ReactNode;
    tone?: Tone;
    brand?: boolean;
    compact?: boolean;
}) {
    if (brand) {
        return (
            <div
                className={`card-brand relative flex flex-col justify-between overflow-hidden ${
                    compact ? 'min-h-0 p-4' : 'min-h-[150px] p-4 sm:p-5'
                }`}
            >
                <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-white/90 sm:text-xs">
                        {label}
                    </span>
                    {Icon && (
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/20">
                            <Icon className="h-3.5 w-3.5 text-white" />
                        </span>
                    )}
                </div>
                <div
                    className={`display num my-3 font-bold tracking-tight ${
                        compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                    }`}
                >
                    {value}
                </div>
                {footer}
            </div>
        );
    }

    return (
        <div
            className={`card flex flex-col justify-between ${
                compact ? 'p-4' : 'min-h-[150px] p-4 sm:p-5'
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="t-body text-[11px] font-medium sm:text-xs">
                    {label}
                </span>
                {Icon && (
                    <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${iconTone[tone]}`}
                    >
                        <Icon className="h-3.5 w-3.5" />
                    </span>
                )}
            </div>
            <div
                className={`display num t-strong my-3 font-bold tracking-tight ${
                    compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
            >
                {value}
            </div>
            {footer ??
                (hint ? <p className="t-muted text-[11px]">{hint}</p> : null)}
        </div>
    );
}
