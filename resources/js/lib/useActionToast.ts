import { useCallback, useEffect, useRef, useState } from 'react';

export type ActionToastTone = 'info' | 'ok' | 'bad';

export type ActionToastInput = {
    tone?: ActionToastTone;
    title: string;
    message: string;
    duration?: number | null;
};

export type ActionToastNotice = {
    id: number;
    tone: ActionToastTone;
    title: string;
    message: string;
    duration?: number | null;
};

function defaultDuration(tone: ActionToastTone): number | null {
    if (tone === 'ok') return 3600;
    if (tone === 'bad') return 6000;
    return null;
}

export function useActionToast() {
    const [notice, setNotice] = useState<ActionToastNotice | null>(null);
    const sequence = useRef(0);

    useEffect(() => {
        if (!notice) return;

        const timeout =
            notice.duration === undefined
                ? defaultDuration(notice.tone)
                : notice.duration;

        if (timeout === null || timeout <= 0) return;

        const timer = window.setTimeout(() => {
            setNotice((current) => (current?.id === notice.id ? null : current));
        }, timeout);

        return () => window.clearTimeout(timer);
    }, [notice]);

    const show = useCallback((input: ActionToastInput) => {
        const id = ++sequence.current;

        setNotice({
            id,
            tone: input.tone ?? 'info',
            title: input.title,
            message: input.message,
            duration: input.duration,
        });

        return id;
    }, []);

    const clear = useCallback(() => setNotice(null), []);

    return { notice, show, clear };
}
