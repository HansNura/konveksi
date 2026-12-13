import { usePage } from '@inertiajs/react';

export function usePageTab<T extends string>(
    allowed: readonly T[],
    fallback: T,
): T {
    const value = new URL(
        usePage().url,
        window.location.origin,
    ).searchParams.get('tab');

    return allowed.includes(value as T) ? (value as T) : fallback;
}
