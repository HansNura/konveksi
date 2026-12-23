import { Loader2 } from 'lucide-react';

export type PreviewSkeletonProps = {
    message?: string;
    className?: string;
};

export default function PreviewSkeleton({
    message = 'Menyiapkan preview…',
    className = '',
}: PreviewSkeletonProps) {
    return (
        <div
            className={`skeleton-preview skeleton-enter relative min-h-[68vh] overflow-hidden rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-8 ${className}`}
        >
            <div className="skeleton-accent absolute inset-x-0 top-0 h-1.5" />
            <div className="skeleton-progress-track absolute inset-x-0 top-1.5 h-[3px] overflow-hidden">
                <div className="skeleton-progress-indicator h-full" />
            </div>

            <div className="animate-pulse">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                        <div className="h-2 w-24 rounded-full bg-slate-200" />
                        <div className="h-5 w-52 rounded-lg bg-slate-200" />
                        <div className="h-2 w-40 rounded-full bg-slate-100" />
                    </div>
                    <div className="space-y-2 text-right">
                        <div className="ml-auto h-5 w-28 rounded-lg bg-slate-200" />
                        <div className="ml-auto h-2 w-36 rounded-full bg-slate-100" />
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[0, 1, 2, 3].map((box) => (
                        <div
                            key={box}
                            className="h-14 rounded-xl bg-slate-100 p-3"
                        >
                            <div className="h-2 w-16 rounded-full bg-slate-200" />
                            <div className="mt-2 h-3 w-24 rounded-full bg-slate-200" />
                        </div>
                    ))}
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {[0, 1].map((panel) => (
                        <div
                            key={panel}
                            className="overflow-hidden rounded-xl border border-slate-200"
                        >
                            <div className="h-7 bg-slate-100" />
                            {[0, 1, 2, 3, 4].map((row) => (
                                <div
                                    key={row}
                                    className="flex items-center justify-between gap-4 border-b border-slate-100 px-3 py-2.5"
                                >
                                    <div className="h-2.5 w-24 rounded-full bg-slate-200 sm:w-32" />
                                    <div className="h-2.5 w-16 rounded-full bg-slate-200" />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 p-3">
                    <div>
                        <div className="h-2 w-16 rounded-full bg-slate-200" />
                        <div className="mt-2 h-4 w-24 rounded-lg bg-slate-200" />
                    </div>
                    <div className="rounded-lg bg-slate-100 p-2">
                        <div className="h-2 w-20 rounded-full bg-slate-200" />
                        <div className="mt-2 h-5 w-28 rounded-lg bg-slate-200" />
                    </div>
                    <div>
                        <div className="h-2 w-16 rounded-full bg-slate-200" />
                        <div className="mt-2 h-4 w-20 rounded-lg bg-slate-200" />
                    </div>
                </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-xs font-semibold text-slate-700 shadow-lg">
                    <span className="relative grid h-5 w-5 shrink-0 place-items-center">
                        <span className="skeleton-ping absolute inset-0 rounded-full bg-[var(--brand)]/25" />
                        <span className="relative grid h-5 w-5 place-items-center rounded-full bg-[var(--brand-soft)]">
                            <Loader2 className="skeleton-spin h-3.5 w-3.5 text-[var(--brand)]" />
                        </span>
                    </span>
                    <span>{message}</span>
                    <span
                        className="inline-flex items-center gap-0.5"
                        aria-hidden="true"
                    >
                        {[0, 1, 2].map((dot) => (
                            <span
                                key={dot}
                                className="skeleton-dot h-1 w-1 rounded-full bg-[var(--brand)]"
                                style={{ animationDelay: `${dot * 0.16}s` }}
                            />
                        ))}
                    </span>
                </div>
            </div>
        </div>
    );
}
