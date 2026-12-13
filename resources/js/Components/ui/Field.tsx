import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';

export default function Field({
    label,
    htmlFor,
    error,
    hint,
    required = false,
    optional = false,
    locked = false,
    className,
    children,
}: {
    label?: ReactNode;
    htmlFor?: string;
    error?: string;
    hint?: ReactNode;
    required?: boolean;
    optional?: boolean;
    locked?: boolean;
    className?: string;
    children: ReactNode;
}) {
    const errorId = htmlFor ? `${htmlFor}-error` : undefined;

    return (
        <div className={className}>
            {label && (
                <label
                    htmlFor={htmlFor}
                    className="label flex flex-wrap items-center gap-1.5"
                >
                    <span>{label}</span>
                    {required && (
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    )}
                    {optional && (
                        <span className="chip chip-neutral text-[9px]">
                            Opsional
                        </span>
                    )}
                    {locked && (
                        <span className="chip chip-neutral inline-flex items-center gap-1 text-[9px]">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            Terkunci
                        </span>
                    )}
                </label>
            )}
            {children}
            {error ? (
                <p
                    id={errorId}
                    className="mt-1 text-[11px] font-medium"
                    style={{ color: 'var(--bad)' }}
                    role="alert"
                >
                    {error}
                </p>
            ) : (
                hint && <p className="t-muted mt-1 text-[11px]">{hint}</p>
            )}
        </div>
    );
}
