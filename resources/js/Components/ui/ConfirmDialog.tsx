import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Ya, lanjutkan',
    tone = 'default',
    processing = false,
    onConfirm,
    onClose,
    children,
}: {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel?: string;
    tone?: 'default' | 'danger';
    processing?: boolean;
    onConfirm: () => void;
    onClose: () => void;
    children?: ReactNode;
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
            aria-label={title}
            onClick={(event) => {
                if (event.target === event.currentTarget) close();
            }}
        >
            <div className="modal-panel">
                <div className="mb-4 flex items-start justify-between gap-4">
                    <div>
                        <h3 className="display t-strong text-lg font-bold">
                            {title}
                        </h3>
                        {description && (
                            <p className="t-muted mt-0.5 text-xs">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={close}
                        aria-label="Tutup"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {children}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <button
                        type="button"
                        className="btn btn-soft btn-sm w-full sm:w-auto"
                        onClick={close}
                        disabled={processing}
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-ink'} btn-sm w-full sm:w-auto`}
                        onClick={onConfirm}
                        disabled={processing}
                    >
                        {processing ? 'Memproses…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
