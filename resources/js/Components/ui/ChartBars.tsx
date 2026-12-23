import { number } from '@/lib/format';
import { MousePointerClick } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { createPortal } from 'react-dom';

export type ChartSeriesValue = {
    value: number;
    kind: 'brand' | 'ink';
    name?: string;
};

export type ChartPoint = {
    label: string;
    fullLabel?: string;
    values: ChartSeriesValue[];
};

type TooltipPosition = { left: number; top: number };

export default function ChartBars({
    data,
    height = 176,
    format = number,
    unit,
}: {
    data: ChartPoint[];
    height?: number;
    format?: (value: number) => string;
    unit?: string;
}) {
    const [active, setActive] = useState<number | null>(null);
    const [selected, setSelected] = useState<number | null>(null);
    const [tooltip, setTooltip] = useState<TooltipPosition>({
        left: 0,
        top: 0,
    });
    const [hiddenSeries, setHiddenSeries] = useState<Set<number>>(new Set());
    const [mode, setMode] = useState<'stacked' | 'grouped'>('stacked');

    if (data.length === 0) {
        return (
            <div className="t-muted grid h-40 place-items-center text-xs">
                Belum ada data grafik.
            </div>
        );
    }

    const series = data[0].values.map((value, index) => ({
        index,
        name:
            value.name ??
            (data[0].values.length === 1 ? 'Nilai' : `Seri ${index + 1}`),
        kind: value.kind,
    }));
    const hasLegend = series.length > 1;
    const visibleValues = (point: ChartPoint) =>
        point.values.filter((_, index) => !hiddenSeries.has(index));
    const pointTotal = (point: ChartPoint) =>
        visibleValues(point).reduce((sum, value) => sum + value.value, 0);
    const max = Math.max(
        1,
        ...data.flatMap((point) => {
            const values = visibleValues(point).map((value) => value.value);

            return mode === 'stacked' ? [pointTotal(point)] : values;
        }),
    );
    const plotHeight = Math.max(72, height - 28);
    const ticks = [0, 1, 2, 3, 4, 5].map((index) => max * (1 - index / 5));
    const formatAxis = (tick: number) =>
        max >= 10 ? format(Math.round(tick)) : format(tick);
    const activeIndex = Math.min(
        active ?? selected ?? data.length - 1,
        data.length - 1,
    );

    const showTooltip = (pointIndex: number, x: number, y: number) => {
        const width = 196;
        const approxHeight = 150;
        let left = x + 16;

        if (left + width > window.innerWidth - 12) {
            left = x - width - 16;
        }

        setTooltip({
            left: Math.max(12, left),
            top: Math.min(
                Math.max(12, y - 72),
                window.innerHeight - approxHeight - 12,
            ),
        });
        setActive(pointIndex);
    };

    const toggleSeries = (index: number) => {
        setHiddenSeries((current) => {
            const next = new Set(current);

            if (next.has(index)) {
                next.delete(index);
            } else if (series.length - next.size > 1) {
                next.add(index);
            }

            return next;
        });
    };

    const activePoint = data[activeIndex];
    const activeValues = visibleValues(activePoint);
    const activeTotal = pointTotal(activePoint);
    const tooltipOpen = active !== null;

    return (
        <div
            className="relative overflow-hidden rounded-3xl border p-4 sm:p-6"
            style={{
                background: 'var(--surface-2)',
                borderColor: 'var(--border)',
                boxShadow:
                    'inset 0 1px 0 0 color-mix(in srgb, var(--surface) 80%, transparent)',
            }}
        >
            <div
                className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full blur-3xl"
                style={{
                    background:
                        'color-mix(in srgb, var(--brand) 7%, transparent)',
                }}
            />

            <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2.5 sm:mb-5">
                {hasLegend ? (
                    <div
                        className="inline-flex items-center rounded-full border p-1"
                        style={{
                            background: 'var(--surface)',
                            borderColor: 'var(--border)',
                            boxShadow: 'var(--shadow-pill)',
                        }}
                        role="group"
                        aria-label="Mode tampilan grafik"
                    >
                        {(
                            [
                                ['stacked', 'Stacked'],
                                ['grouped', 'Grouped'],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                                    mode === value
                                        ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                        : 't-muted hover:text-[var(--text)]'
                                }`}
                                aria-pressed={mode === value}
                                onClick={() => setMode(value)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                ) : (
                    <span
                        className="t-strong inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium"
                        style={{
                            background: 'var(--surface)',
                            borderColor: 'var(--border)',
                            boxShadow: 'var(--shadow-pill)',
                        }}
                    >
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: 'var(--brand)' }}
                        />
                        Analitik
                    </span>
                )}

                {hasLegend && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {series.map((item) => {
                            const isHidden = hiddenSeries.has(item.index);

                            return (
                                <button
                                    key={item.index}
                                    type="button"
                                    className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 font-medium transition-all hover:-translate-y-0.5 hover:opacity-90 ${
                                        isHidden
                                            ? 'opacity-40'
                                            : 't-strong opacity-100'
                                    }`}
                                    style={{
                                        background: 'var(--surface)',
                                        borderColor: 'var(--border)',
                                        boxShadow: 'var(--shadow-pill)',
                                    }}
                                    aria-pressed={!isHidden}
                                    onClick={() => toggleSeries(item.index)}
                                >
                                    <span
                                        className={
                                            item.kind === 'brand'
                                                ? 'swatch swatch-brand'
                                                : 'swatch swatch-ink'
                                        }
                                    />
                                    {item.name}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <div
                className="relative z-10 flex items-end gap-3 sm:gap-5"
                style={{ height }}
            >
                <div
                    className="t-muted num flex h-full shrink-0 flex-col justify-between border-r pb-7 pr-2.5 text-right text-[10px] font-medium sm:pr-3"
                    style={{ borderColor: 'var(--border)' }}
                >
                    {ticks.map((tick, index) => (
                        <span key={index}>{formatAxis(tick)}</span>
                    ))}
                </div>

                <div className="no-scrollbar relative min-w-0 flex-1 overflow-x-auto">
                    <div
                        className="relative grid h-full items-end gap-2 sm:gap-3"
                        style={{
                            gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
                            minWidth: `${Math.max(260, data.length * 42)}px`,
                        }}
                        onMouseLeave={() => setActive(null)}
                    >
                        {[0, 20, 40, 60, 80].map((top) => (
                            <div
                                key={top}
                                className="pointer-events-none absolute inset-x-0 border-b border-dashed"
                                style={{
                                    borderColor:
                                        'color-mix(in srgb, var(--text) 12%, transparent)',
                                    top: `calc((100% - 1.75rem) * ${top / 100})`,
                                }}
                            />
                        ))}
                        <div
                            className="pointer-events-none absolute inset-x-0 border-b"
                            style={{
                                borderColor: 'var(--border-strong)',
                                bottom: '1.75rem',
                            }}
                        />

                        {data.map((point, pointIndex) => {
                            const isActive = activeIndex === pointIndex;
                            const values = visibleValues(point);
                            const segmentSpace = Math.max(
                                plotHeight - Math.max(0, values.length - 1) * 4,
                                1,
                            );

                            return (
                                <div
                                    key={point.label}
                                    className="chart-col relative z-10 flex h-full cursor-pointer flex-col items-center justify-end rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2"
                                    style={
                                        {
                                            '--bar-delay': `${pointIndex * 55}ms`,
                                        } as CSSProperties
                                    }
                                    tabIndex={0}
                                    role="group"
                                    aria-label={`${point.label}: ${values
                                        .map(
                                            (value) =>
                                                `${value.name ?? 'Nilai'} ${format(value.value)}`,
                                        )
                                        .join(', ')}`}
                                    onMouseEnter={(event) =>
                                        showTooltip(
                                            pointIndex,
                                            event.clientX,
                                            event.clientY,
                                        )
                                    }
                                    onMouseMove={(event) =>
                                        showTooltip(
                                            pointIndex,
                                            event.clientX,
                                            event.clientY,
                                        )
                                    }
                                    onMouseLeave={() => setActive(null)}
                                    onFocus={(event) => {
                                        const rect =
                                            event.currentTarget.getBoundingClientRect();
                                        showTooltip(
                                            pointIndex,
                                            rect.right,
                                            rect.top + 48,
                                        );
                                    }}
                                    onBlur={() => setActive(null)}
                                    onTouchStart={(event) => {
                                        const touch = event.touches[0];
                                        setSelected(pointIndex);
                                        if (touch) {
                                            showTooltip(
                                                pointIndex,
                                                touch.clientX,
                                                touch.clientY,
                                            );
                                        }
                                    }}
                                    onClick={() => setSelected(pointIndex)}
                                >
                                    <div
                                        className="pointer-events-none absolute inset-x-0 bottom-7 top-0 rounded-2xl transition-all duration-200"
                                        style={{
                                            background: isActive
                                                ? 'color-mix(in srgb, var(--brand) 8%, transparent)'
                                                : 'transparent',
                                            boxShadow: isActive
                                                ? 'inset 0 0 0 1px color-mix(in srgb, var(--brand) 18%, transparent)'
                                                : undefined,
                                        }}
                                    />

                                    <div
                                        className={
                                            mode === 'stacked'
                                                ? 'flex h-[calc(100%-1.75rem)] w-full max-w-[30px] flex-col justify-end gap-1 pb-1'
                                                : 'flex h-[calc(100%-1.75rem)] w-full max-w-[36px] items-end justify-center gap-1 pb-1'
                                        }
                                    >
                                        {values.map((value, valueIndex) => (
                                            <div
                                                key={`${point.label}-${mode}-${valueIndex}`}
                                                className={
                                                    value.kind === 'brand'
                                                        ? `chart-bar chart-bar-brand ${
                                                              mode === 'stacked'
                                                                  ? 'w-full'
                                                                  : 'min-w-0 flex-1'
                                                          }`
                                                        : `chart-bar chart-bar-ink ${
                                                              mode === 'stacked'
                                                                  ? 'w-full'
                                                                  : 'min-w-0 flex-1'
                                                          }`
                                                }
                                                style={{
                                                    height: `${Math.max(
                                                        2,
                                                        Math.round(
                                                            (value.value /
                                                                max) *
                                                                (mode ===
                                                                'stacked'
                                                                    ? segmentSpace
                                                                    : plotHeight -
                                                                      2),
                                                        ),
                                                    )}px`,
                                                    animationDelay: `${
                                                        pointIndex * 42 +
                                                        valueIndex * 16
                                                    }ms`,
                                                }}
                                            />
                                        ))}
                                        {values.length === 0 && (
                                            <div className="h-0.5 w-full rounded-full bg-[var(--border-strong)]" />
                                        )}
                                    </div>

                                    <span
                                        className={`flex h-7 items-center truncate rounded-full px-1.5 text-[11px] transition-all ${
                                            isActive
                                                ? 'bg-[var(--brand-soft)] font-bold text-[var(--brand)]'
                                                : 't-muted font-medium'
                                        }`}
                                    >
                                        {point.label}
                                    </span>

                                    {isActive && (
                                        <span className="sr-only">
                                            {format(pointTotal(point))}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="t-muted relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="flex items-center gap-1.5">
                    <MousePointerClick
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                    />
                    Arahkan kursor atau sentuh batang untuk melihat detail.
                </span>
                <span className="flex items-center gap-2">
                    {activeValues.length > 1 && (
                        <span className="num">
                            Total {format(activeTotal)}
                        </span>
                    )}
                    {unit && (
                        <span className="t-body num rounded-md bg-[var(--surface-3)] px-2 py-0.5 font-semibold">
                            {unit}
                        </span>
                    )}
                </span>
            </div>

            {activeValues.length > 0 && (
                <div className="relative z-10 mt-4 border-t border-[var(--border)] pt-4 sm:hidden">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                        <span className="t-strong text-xs font-bold">
                            {activePoint.fullLabel ?? activePoint.label}
                        </span>
                        <span className="t-muted text-[10px] font-medium">
                            Ketuk batang untuk detail
                        </span>
                    </div>
                    <div
                        className="grid gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm"
                        style={{
                            gridTemplateColumns: `repeat(${Math.min(
                                Math.max(activeValues.length, 1),
                                3,
                            )}, minmax(0, 1fr))`,
                        }}
                    >
                        {activeValues.map((value, index) => (
                            <div key={`${activePoint.label}-value-${index}`}>
                                <span className="t-muted flex items-center gap-1 text-[10px]">
                                    <span
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{
                                            background:
                                                value.kind === 'brand'
                                                    ? 'var(--brand)'
                                                    : 'var(--ink)',
                                        }}
                                    />
                                    {value.name ?? 'Nilai'}
                                </span>
                                <span className="t-strong num mt-0.5 block text-xs font-bold">
                                    {format(value.value)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activePoint &&
                tooltipOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="chart-tooltip pointer-events-none fixed z-50 min-w-[175px] rounded-2xl border border-white/10 p-3.5 text-white shadow-2xl"
                        style={{
                            left: tooltip.left,
                            top: tooltip.top,
                            background: 'rgba(24, 24, 27, 0.96)',
                            backdropFilter: 'blur(8px)',
                        }}
                        role="tooltip"
                    >
                        <div className="mb-2 flex items-center justify-between gap-3 border-b border-white/10 pb-2">
                            <span className="text-xs font-bold">
                                {activePoint.fullLabel ?? activePoint.label}
                            </span>
                        </div>
                        <div className="space-y-1.5 text-[11px]">
                            {activeValues.map((value, index) => (
                                <div
                                    key={`${activePoint.label}-value-${index}`}
                                    className="flex items-center justify-between gap-4"
                                >
                                    <span className="flex items-center gap-2 text-gray-300">
                                        <span
                                            className="h-1.5 w-1.5 rounded-full"
                                            style={{
                                                background:
                                                    value.kind === 'brand'
                                                        ? 'var(--brand)'
                                                        : 'var(--ink)',
                                            }}
                                        />
                                        {value.name ?? 'Nilai'}
                                    </span>
                                    <span className="num font-bold text-white">
                                        {format(value.value)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
