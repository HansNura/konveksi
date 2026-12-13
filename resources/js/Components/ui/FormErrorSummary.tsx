import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';

type ErrorBag = Record<string, string | string[] | undefined> | undefined;

function collectErrors(errors: ErrorBag | string[] | string | null): string[] {
    if (!errors) return [];
    if (typeof errors === 'string') return [errors];
    if (Array.isArray(errors)) {
        return errors.filter((message): message is string => Boolean(message));
    }

    return Object.values(errors).flatMap((value) => {
        if (Array.isArray(value)) {
            return value.filter((message): message is string =>
                Boolean(message),
            );
        }

        return value ? [value] : [];
    });
}

export default function FormErrorSummary({
    errors,
    title = 'Periksa isian berikut',
    description,
    className = '',
}: {
    errors: ErrorBag | string[] | string | null;
    title?: ReactNode;
    description?: ReactNode;
    className?: string;
}) {
    const messages = [...new Set(collectErrors(errors))];

    if (messages.length === 0) return null;

    return (
        <div
            className={`flex items-start gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs text-[var(--bad)] ${className}`}
            role="alert"
            aria-live="assertive"
        >
            <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
                <p className="font-semibold">{title}</p>
                {description && <p className="opacity-80">{description}</p>}
                {messages.length === 1 ? (
                    <p>{messages[0]}</p>
                ) : (
                    <ul className="list-disc space-y-0.5 pl-4">
                        {messages.map((message) => (
                            <li key={message}>{message}</li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
