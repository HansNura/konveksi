import { InputHTMLAttributes } from 'react';

export default function Checkbox({
    className = '',
    ...props
}: InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded border-[var(--border)] text-[var(--brand)] accent-[var(--brand)] shadow-sm focus:ring-[var(--brand)] ' +
                className
            }
        />
    );
}
