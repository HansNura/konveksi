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
    values: ChartSeriesValue[];
};

type TooltipPosition = { left: number; top: number };

export default function ChartBars({
    data,
    height = 176,
    format = number,
}: {
    data: ChartPoint[];
    height?: number;
    format?: (value: number) => string;
}) {
    const [active, setActive] = useState<number | null>(null);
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
        name: value.name ?? `Seri ${index + 1}`,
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

    const activePoint = active !== null ? data[active] : null;
    const activeValues = activePoint ? visibleValues(activePoint) : [];
    const activeTotal = activePoint ? pointTotal(activePoint) : 0;
    const net =
        activeValues.length === 2
            ? activeValues[0].value - activeValues[1].value
            : null;

    return (
        <div
            className="relative rounded-2xl border p-4 sm:p-5"
            style={{
                background: 'var(--surface-2)',
                borderColor: 'var(--border)',
            }}
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                {hasLegend ? (
                    <div
                        className="inline-flex items-center rounded-full border p-1"
                        style={{
                            background: 'var(--surface)',
                            borderColor: 'var(--border)',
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
                                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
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
                    <div className="flex items-center gap-2">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: 'var(--brand)' }}
                        />
                        <span className="t-strong text-xs font-semibold">
                            Analitik
                        </span>
                    </div>
                )}

                {hasLegend && (
                    <div className="flex flex-wrap items-center gap-3 text-[11px]">
                        {series.map((item) => {
                            const isHidden = hiddenSeries.has(item.index);

                            return (
                                <button
                                    key={item.index}
                                    type="button"
                                    className={`flex items-center gap-1.5 rounded-full px-2 py-1 font-medium transition-opacity hover:opacity-80 ${
                                        isHidden
                                            ? 'opacity-40'
                                            : 't-strong opacity-100'
                                    }`}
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

            <div className="flex items-end gap-3 sm:gap-5" style={{ height }}>
                <div className="t-muted num flex h-full flex-col justify-between pb-7 pr-1 text-right text-[10px] font-medium">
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
                                    borderColor: 'var(--border)',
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
                            const isActive = active === pointIndex;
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
                                        if (touch) {
                                            showTooltip(
                                                pointIndex,
                                                touch.clientX,
                                                touch.clientY,
                                            );
                                        }
                                    }}
                                >
                                    <div
                                        className="pointer-events-none absolute inset-x-0 bottom-7 top-0 rounded-2xl transition-colors duration-200"
                                        style={{
                                            background: isActive
                                                ? 'color-mix(in srgb, var(--ink) 8%, transparent)'
                                                : 'transparent',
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
                                        className={`flex h-7 items-center text-[11px] transition-colors ${
                                            isActive
                                                ? 't-strong font-bold'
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

            <div className="t-muted mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="flex items-center gap-1.5">
                    <MousePointerClick
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                    />
                    Arahkan kursor atau sentuh batang untuk melihat detail.
                </span>
                {activePoint && activeValues.length > 1 && (
                    <span className="num">Total {format(activeTotal)}</span>
                )}
            </div>

            {activePoint &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="pointer-events-none fixed z-50 min-w-[175px] rounded-2xl border border-white/10 p-3.5 text-white shadow-2xl"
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
                                {activePoint.label}
                            </span>
                            <span className="num text-[10px] text-gray-300">
                                {format(activeTotal)}
                            </span>
                        </div>
                        <div className="space-y-1.5 text-[11px]">
                            {activeValues.map((value, index) => (
                                <div
                                    key={`${activePoint.label}-value-${index}`}
                                    className="flex items-center justify-between gap-4"
                                >
                                    <span className="flex items-center gap-1.5 text-gray-300">
                                        <span
                                            className={
                                                value.kind === 'brand'
                                                    ? 'swatch swatch-brand'
                                                    : 'swatch swatch-ink'
                                            }
                                        />
                                        {value.name ?? 'Nilai'}
                                    </span>
                                    <span className="num font-bold text-white">
                                        {format(value.value)}
                                    </span>
                                </div>
                            ))}
                            {net !== null && (
                                <div className="mt-1 flex items-center justify-between gap-4 border-t border-white/10 pt-1.5">
                                    <span className="text-[10px] text-gray-400">
                                        Selisih
                                    </span>
                                    <span
                                        className="num font-bold"
                                        style={{
                                            color:
                                                net >= 0
                                                    ? 'var(--ok)'
                                                    : 'var(--brand-2)',
                                        }}
                                    >
                                        {net >= 0 ? '+' : '−'}
                                        {format(Math.abs(net))}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
