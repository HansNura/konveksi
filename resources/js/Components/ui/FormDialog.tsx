import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

const widths = {
    sm: '28rem',
    md: '38rem',
    lg: '48rem',
    xl: '64rem',
    form: '51.25rem',
} as const;

export default function FormDialog({
    open,
    title,
    description,
    submitLabel = 'Simpan',
    processing = false,
    size = 'md',
    onClose,
    onSubmit,
    headerExtra,
    footerNote,
    children,
}: {
    open: boolean;
    title: ReactNode;
    description?: ReactNode;
    submitLabel?: string;
    processing?: boolean;
    size?: keyof typeof widths;
    onClose: () => void;
    onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
    headerExtra?: ReactNode;
    footerNote?: ReactNode;
    children: ReactNode;
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !processing) onClose();
        };
        document.addEventListener('keydown', onKey);
        document.body.classList.add('modal-open');
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.classList.remove('modal-open');
        };
    }, [open, onClose, processing]);

    if (!open) return null;

    const close = () => {
        if (!processing) onClose();
    };

    return createPortal(
        <div
            className="modal open"
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : 'Formulir'}
            onClick={(event) => {
                if (event.target === event.currentTarget) close();
            }}
        >
            <div
                className="modal-panel flex flex-col overflow-hidden p-0"
                style={{ maxWidth: widths[size] }}
            >
                <div
                    className="flex items-start justify-between gap-4 border-b p-5"
                    style={{ borderColor: 'var(--border)' }}
                >
                    <div className="min-w-0">
                        <h2 className="display t-strong text-lg font-bold">
                            {title}
                        </h2>
                        {description && (
                            <p className="t-muted mt-0.5 text-xs">
                                {description}
                            </p>
                        )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {headerExtra}
                        <button
                            type="button"
                            className="icon-btn"
                            onClick={close}
                            aria-label="Tutup"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 overflow-y-auto p-5">
                        {children}
                    </div>
                    <div
                        className="flex flex-col gap-2 border-t p-4 sm:flex-row sm:items-center sm:justify-between"
                        style={{ borderColor: 'var(--border)' }}
                    >
                        {footerNote && (
                            <div className="t-muted min-w-0 text-[11px]">
                                {footerNote}
                            </div>
                        )}
                        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                            <button
                                type="button"
                                className="btn btn-soft btn-sm w-full sm:w-auto"
                                onClick={close}
                                disabled={processing}
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                className="btn btn-ink btn-sm w-full sm:w-auto"
                                disabled={processing}
                            >
                                {processing ? 'Menyimpan…' : submitLabel}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>,
        document.body,
    );
}
