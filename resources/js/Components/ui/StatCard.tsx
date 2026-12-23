import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'default' | 'brand' | 'ok' | 'warn' | 'bad' | 'info' | 'violet';

const toneColor: Record<Tone, string> = {
    default: 'var(--text-3)',
    brand: 'var(--brand)',
    ok: 'var(--ok)',
    warn: 'var(--warn)',
    bad: 'var(--bad)',
    info: 'var(--info)',
    violet: 'var(--violet)',
};

export default function StatCard({
    label,
    value,
    icon: Icon,
    hint,
    footer,
    tone = 'default',
    brand = false,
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
            <div className="card-brand relative flex h-full flex-col overflow-hidden p-4">
                <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
                <div className="flex items-start justify-between gap-2">
                    <span className="flex min-w-0 items-start gap-1.5 text-[10px] font-semibold uppercase leading-snug tracking-wide text-white/85 sm:text-[11px]">
                        {Icon && (
                            <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="break-words">{label}</span>
                    </span>
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" />
                </div>
                <div className="display num my-2.5 break-words text-xl font-bold tracking-tight text-white sm:text-2xl xl:text-[26px]">
                    {value}
                </div>
                {footer}
            </div>
        );
    }

    return (
        <div className="card flex h-full flex-col p-4">
            <div className="flex items-start justify-between gap-2">
                <span className="t-muted flex min-w-0 items-start gap-1.5 text-[10px] font-semibold uppercase leading-snug tracking-wide sm:text-[11px]">
                    {Icon && (
                        <Icon
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                    <span className="break-words">{label}</span>
                </span>
                <span
                    className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: toneColor[tone] }}
                />
            </div>
            <div className="display t-strong num mt-2 break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl xl:text-[26px]">
                {value}
            </div>
            {footer ??
                (hint ? (
                    <p className="t-muted mt-0.5 text-[11px]">{hint}</p>
                ) : null)}
        </div>
    );
}
