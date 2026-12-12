import type { ReactNode } from 'react';

export default function Field({
    label,
    htmlFor,
    error,
    hint,
    className,
    children,
}: {
    label?: ReactNode;
    htmlFor?: string;
    error?: string;
    hint?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    const errorId = htmlFor ? `${htmlFor}-error` : undefined;

    return (
        <div className={className}>
            {label && (
                <label htmlFor={htmlFor} className="label">
                    {label}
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
