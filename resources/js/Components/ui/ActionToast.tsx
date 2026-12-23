import type { ActionToastNotice } from '@/lib/useActionToast';
import { CheckCircle2, Loader2, TriangleAlert } from 'lucide-react';
import { createPortal } from 'react-dom';

export type ActionToastProps = {
    notice: ActionToastNotice | null;
    className?: string;
};

export default function ActionToast({
    notice,
    className = '',
}: ActionToastProps) {
    if (!notice) return null;

    const style =
        notice.tone === 'ok'
            ? { background: 'var(--ok-bg)', color: 'var(--ok)' }
            : notice.tone === 'bad'
              ? { background: 'var(--bad-bg)', color: 'var(--bad)' }
              : {
                    background: 'var(--brand-soft)',
                    color: 'var(--brand)',
                };

    return createPortal(
        <div
            className={`pointer-events-none fixed right-4 top-4 z-[150] w-[min(360px,calc(100vw-2rem))] ${className}`}
        >
            <div
                key={notice.id}
                role="status"
                aria-live="polite"
                className="action-toast flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[0_20px_40px_-12px_rgba(24,24,27,0.28)]"
            >
                <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                    style={style}
                >
                    {notice.tone === 'ok' && (
                        <CheckCircle2 className="h-4 w-4" />
                    )}
                    {notice.tone === 'bad' && (
                        <TriangleAlert className="h-4 w-4" />
                    )}
                    {notice.tone === 'info' && (
                        <Loader2 className="skeleton-spin h-4 w-4" />
                    )}
                </span>
                <div className="min-w-0">
                    <p className="t-strong text-xs font-bold">{notice.title}</p>
                    <p className="t-muted mt-0.5 text-[11px] leading-relaxed">
                        {notice.message}
                    </p>
                </div>
            </div>
        </div>,
        document.body,
    );
}
