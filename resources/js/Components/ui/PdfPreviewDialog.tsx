import ActionToast from '@/Components/ui/ActionToast';
import PreviewSkeleton from '@/Components/ui/PreviewSkeleton';
import { useActionToast } from '@/lib/useActionToast';
import {
    Download,
    ExternalLink,
    FileText,
    Loader2,
    RefreshCw,
    TriangleAlert,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

function extractFileName(header?: string | null): string | null {
    if (!header) return null;

    const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1].replace(/["']/g, ''));
        } catch {
            return utf8Match[1].replace(/["']/g, '');
        }
    }

    const plainMatch = header.match(/filename="?([^";]+)"?/i);

    return plainMatch?.[1]?.trim() || null;
}

export default function PdfPreviewDialog({
    previewUrl,
    downloadUrl,
    title,
    subtitle,
    downloadLabel = 'Download PDF',
    loadingMessage = 'Menyiapkan preview PDF…',
    downloadingMessage = 'Sedang memproses download PDF…',
    onClose,
}: {
    previewUrl: string;
    downloadUrl: string;
    title: string;
    subtitle?: string;
    downloadLabel?: string;
    loadingMessage?: string;
    downloadingMessage?: string;
    onClose: () => void;
}) {
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const { notice: downloadNotice, show: showDownloadNotice } =
        useActionToast();
    const downloadAbortRef = useRef<AbortController | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [objectUrl, setObjectUrl] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(
        () => () => {
            downloadAbortRef.current?.abort();
        },
        [],
    );

    const handleDownload = async () => {
        if (downloading || !objectUrl || !downloadUrl) return;

        const controller = new AbortController();
        downloadAbortRef.current = controller;
        setDownloading(true);
        showDownloadNotice({
            tone: 'info',
            title: 'Sedang memproses download…',
            message: downloadingMessage,
        });

        try {
            const response = await fetch(downloadUrl, {
                credentials: 'same-origin',
                headers: { Accept: 'application/pdf' },
                signal: controller.signal,
            });

            if (!response.ok) {
                throw new Error(
                    response.status === 404
                        ? 'Slip belum tersedia atau payroll belum disetujui.'
                        : `Download gagal (HTTP ${response.status}).`,
                );
            }

            const blob = await response.blob();
            const fileName =
                extractFileName(
                    response.headers.get('content-disposition'),
                ) ?? 'slip-gaji.pdf';
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = fileName;
            anchor.style.display = 'none';
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 2000);

            showDownloadNotice({
                tone: 'ok',
                title: 'Download selesai',
                message: `${fileName} sudah disimpan ke perangkat.`,
            });
        } catch (downloadError: unknown) {
            if (
                downloadError instanceof DOMException &&
                downloadError.name === 'AbortError'
            ) {
                return;
            }

            showDownloadNotice({
                tone: 'bad',
                title: 'Download gagal',
                message:
                    downloadError instanceof Error
                        ? downloadError.message
                        : 'Terjadi kesalahan saat mengunduh PDF.',
            });
        } finally {
            setDownloading(false);
            downloadAbortRef.current = null;
        }
    };

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [onClose]);

    useEffect(() => {
        const controller = new AbortController();
        let createdUrl: string | null = null;

        setLoading(true);
        setError(null);
        setObjectUrl(null);

        fetch(previewUrl, {
            credentials: 'same-origin',
            headers: { Accept: 'application/pdf' },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error(
                        response.status === 404
                            ? 'Slip belum tersedia atau payroll belum disetujui.'
                            : `Gagal memuat PDF (HTTP ${response.status}).`,
                    );
                }

                const blob = await response.blob();
                createdUrl = URL.createObjectURL(blob);
                setObjectUrl(createdUrl);
                setLoading(false);
            })
            .catch((fetchError: unknown) => {
                if (
                    fetchError instanceof DOMException &&
                    fetchError.name === 'AbortError'
                ) {
                    return;
                }

                setError(
                    fetchError instanceof Error
                        ? fetchError.message
                        : 'Gagal memuat preview PDF.',
                );
                setLoading(false);
            });

        return () => {
            controller.abort();
            if (createdUrl) URL.revokeObjectURL(createdUrl);
        };
    }, [previewUrl, attempt]);

    return createPortal(
        <>
            <div
                className="fixed inset-0 z-[130] flex items-center justify-center bg-[var(--ink)]/45 p-3 backdrop-blur-sm sm:p-5"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) onClose();
                }}
            >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="flex max-h-[92vh] w-[min(1040px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                            <FileText className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="display t-strong truncate text-base font-bold sm:text-lg">
                                {title}
                            </h2>
                            {subtitle && (
                                <p className="t-muted mt-0.5 truncate text-xs">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup preview"
                        className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div
                    className="min-h-0 flex-1 overflow-y-auto bg-[var(--surface-2)] p-3 sm:p-4"
                    aria-busy={loading}
                >
                    {loading && <PreviewSkeleton message={loadingMessage} />}

                    {!loading && error && (
                        <div className="skeleton-reveal grid min-h-[68vh] place-items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                            <div className="max-w-sm text-center">
                                <span
                                    className="mx-auto grid h-12 w-12 place-items-center rounded-full"
                                    style={{
                                        background: 'var(--bad-bg)',
                                        color: 'var(--bad)',
                                    }}
                                >
                                    <TriangleAlert className="h-5 w-5" />
                                </span>
                                <p className="t-strong mt-3 text-sm font-bold">
                                    Preview belum dapat ditampilkan
                                </p>
                                <p className="t-muted mt-1 text-xs leading-relaxed">
                                    {error}
                                </p>
                                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={() =>
                                            setAttempt((current) => current + 1)
                                        }
                                    >
                                        <RefreshCw className="h-3.5 w-3.5" />
                                        Coba lagi
                                    </button>
                                    <a
                                        href={previewUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="btn btn-soft btn-sm"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                        Tab Baru
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {!loading && !error && objectUrl && (
                        <iframe
                            title={title}
                            src={objectUrl}
                            className="skeleton-reveal h-[68vh] w-full rounded-2xl border border-[var(--border)] bg-white"
                        />
                    )}
                </div>

                <div className="flex flex-col gap-2 border-t border-[var(--border)] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="t-muted text-[11px]">
                        Preview PDF. Klik Download PDF untuk menyimpan lalu
                        cetak sesuai kebutuhan.
                    </p>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-soft btn-sm"
                        >
                            Tutup
                        </button>
                        <a
                            href={previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-soft btn-sm"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Tab Baru
                        </a>
                        {loading || error || !objectUrl ? (
                            <button
                                type="button"
                                disabled
                                title={
                                    loading
                                        ? loadingMessage
                                        : 'Preview belum siap untuk diunduh'
                                }
                                className="btn btn-ink btn-sm cursor-not-allowed opacity-45"
                            >
                                {loading ? (
                                    <Loader2 className="skeleton-spin h-3.5 w-3.5" />
                                ) : (
                                    <Download className="h-3.5 w-3.5" />
                                )}
                                {downloadLabel}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={downloading}
                                title={
                                    downloading
                                        ? downloadingMessage
                                        : downloadLabel
                                }
                                className={`btn btn-ink btn-sm ${
                                    downloading
                                        ? 'cursor-wait opacity-70'
                                        : ''
                                }`}
                            >
                                {downloading ? (
                                    <Loader2 className="skeleton-spin h-3.5 w-3.5" />
                                ) : (
                                    <Download className="h-3.5 w-3.5" />
                                )}
                                {downloading ? 'Mengunduh…' : downloadLabel}
                            </button>
                        )}
                    </div>
                </div>
            </div>
            </div>

            <ActionToast notice={downloadNotice} />
        </>,
        document.body,
    );
}
