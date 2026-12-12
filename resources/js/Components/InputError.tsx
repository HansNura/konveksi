import { HTMLAttributes } from 'react';

export default function InputError({
    message,
    className = '',
    ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string }) {
    return message ? (
        <p
            {...props}
            role="alert"
            className={`mt-1 text-[11px] font-medium ${className}`}
            style={{ color: 'var(--bad)' }}
        >
            {message}
        </p>
    ) : null;
}
