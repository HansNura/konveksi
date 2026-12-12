import { TOAST_EVENT, ToastKind, ToastPayload } from '@/lib/toast';
import { usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Item = { id: number; message: string; kind: ToastKind; out?: boolean };

let sequence = 0;

export default function ToastHost() {
    const [items, setItems] = useState<Item[]>([]);
    const page = usePage();
    const lastFlash = useRef('');
    const flash = page.props.flash as
        { success?: string | null; error?: string | null } | undefined;

    const push = useCallback((message: string, kind: ToastKind = 'info') => {
        const id = ++sequence;
        setItems((prev) => [...prev, { id, message, kind }]);
        window.setTimeout(() => {
            setItems((prev) =>
                prev.map((item) =>
                    item.id === id ? { ...item, out: true } : item,
                ),
            );
            window.setTimeout(() => {
                setItems((prev) => prev.filter((item) => item.id !== id));
            }, 200);
        }, 3200);
    }, []);

    useEffect(() => {
        const handler = (event: Event) => {
            const detail = (event as CustomEvent<ToastPayload>).detail;
            if (detail?.message) {
                push(detail.message, detail.kind ?? 'info');
            }
        };
        window.addEventListener(TOAST_EVENT, handler);
        return () => window.removeEventListener(TOAST_EVENT, handler);
    }, [push]);

    useEffect(() => {
        const message = flash?.error || flash?.success;
        if (!message) {
            lastFlash.current = '';
            return;
        }
        const key = `${page.url}|${message}`;
        if (lastFlash.current === key) return;
        lastFlash.current = key;
        push(message, flash?.error ? 'bad' : 'ok');
    }, [flash?.error, flash?.success, page.url, push]);

    return (
        <div
            id="toastStack"
            className="no-print fixed bottom-5 right-5 z-[90] flex flex-col items-end gap-2"
            aria-live="polite"
            aria-atomic="false"
        >
            {items.map((item) => (
                <div
                    key={item.id}
                    className={`toast ${item.out ? 'out' : ''}`}
                    data-kind={item.kind}
                    role="status"
                >
                    <span className="dot" />
                    <span>{item.message}</span>
                </div>
            ))}
        </div>
    );
}
