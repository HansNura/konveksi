import { number } from '@/lib/format';
import { MousePointerClick } from 'lucide-react';
import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ChartPoint } from './ChartBars';

export type { ChartPoint } from './ChartBars';

type Coordinate = { x: number; y: number };
type TooltipPosition = { left: number; top: number };

function buildPath(points: Coordinate[], mode: 'smooth' | 'linear'): string {
    if (points.length === 0) return '';
    if (points.length === 1) {
        return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    }

    if (mode === 'linear') {
        return points
            .map(
                (point, index) =>
                    `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
            )
            .join(' ');
    }

    const count = points.length;
    const dx = new Array<number>(count - 1);
    const dy = new Array<number>(count - 1);
    const slopes = new Array<number>(count - 1);

    for (let index = 0; index < count - 1; index += 1) {
        dx[index] = points[index + 1].x - points[index].x;
        dy[index] = points[index + 1].y - points[index].y;
        slopes[index] = dy[index] / dx[index];
    }

    const tangents = new Array<number>(count);
    tangents[0] = slopes[0];
    tangents[count - 1] = slopes[count - 2];

    for (let index = 1; index < count - 1; index += 1) {
        if (slopes[index - 1] * slopes[index] <= 0) {
            tangents[index] = 0;
        } else {
            tangents[index] = (slopes[index - 1] + slopes[index]) / 2;
        }
    }

    for (let index = 0; index < count - 1; index += 1) {
        if (Math.abs(slopes[index]) < 1e-6) {
            tangents[index] = 0;
            tangents[index + 1] = 0;
        } else {
            const alpha = tangents[index] / slopes[index];
            const beta = tangents[index + 1] / slopes[index];
            const distance = Math.hypot(alpha, beta);

            if (distance > 3) {
                const tau = 3 / distance;
                tangents[index] = tau * alpha * slopes[index];
                tangents[index + 1] = tau * beta * slopes[index];
            }
        }
    }

    let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

    for (let index = 0; index < count - 1; index += 1) {
        const segment = dx[index] / 3;
        const controlOneX = points[index].x + segment;
        const controlOneY = points[index].y + tangents[index] * segment;
        const controlTwoX = points[index + 1].x - segment;
        const controlTwoY = points[index + 1].y - tangents[index + 1] * segment;

        path += ` C ${controlOneX.toFixed(2)} ${controlOneY.toFixed(2)}, ${controlTwoX.toFixed(2)} ${controlTwoY.toFixed(2)}, ${points[index + 1].x.toFixed(2)} ${points[index + 1].y.toFixed(2)}`;
    }

    return path;
}

export default function ChartLine({
    data,
    height = 190,
    format = number,
    unit,
    defaultIndex,
}: {
    data: ChartPoint[];
    height?: number;
    format?: (value: number) => string;
    unit?: string;
    defaultIndex?: number;
}) {
    const gradientId = useId().replace(/:/g, '');
    const [lineStyle, setLineStyle] = useState<'smooth' | 'linear'>('smooth');
    const [hiddenSeries, setHiddenSeries] = useState<Set<number>>(new Set());
    const [selected, setSelected] = useState<number | null>(null);
    const [tooltipOpen, setTooltipOpen] = useState(false);
    const [tooltip, setTooltip] = useState<TooltipPosition>({
        left: 0,
        top: 0,
    });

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
    const visibleSeries = series.filter(
        (item) => !hiddenSeries.has(item.index),
    );
    const hasLegend = series.length > 1;
    const max = Math.max(
        1,
        ...data.flatMap((point) =>
            visibleSeries.map((item) => point.values[item.index]?.value ?? 0),
        ),
    );
    const canvasHeight = Math.max(120, height - 32);
    const topY = 10;
    const baseY = canvasHeight - 8;
    const plotHeight = baseY - topY;
    const ticks = [0, 1, 2, 3, 4, 5].map((index) => max * (1 - index / 5));
    const formatAxis = (tick: number) =>
        max >= 10 ? format(Math.round(tick)) : format(tick);
    const activeIndex =
        selected === null
            ? Math.min(defaultIndex ?? data.length - 1, data.length - 1)
            : Math.min(selected, data.length - 1);
    const activePoint = data[activeIndex];
    const activeValues = visibleSeries.map((item) => ({
        ...item,
        value: activePoint.values[item.index]?.value ?? 0,
    }));
    const activeTotal = activeValues.reduce(
        (sum, value) => sum + value.value,
        0,
    );
    const dataKey = data
        .map(
            (point) =>
                `${point.label}:${point.values.map((value) => value.value).join(',')}`,
        )
        .join('|');
    const animationKey = `${lineStyle}-${visibleSeries
        .map((item) => item.index)
        .join('-')}-${dataKey}`;

    const pointsFor = (seriesIndex: number) =>
        data.map((point, index) => ({
            x: ((index + 0.5) / data.length) * 1000,
            y:
                topY +
                (1 - (point.values[seriesIndex]?.value ?? 0) / max) *
                    plotHeight,
        }));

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
        setSelected(pointIndex);
        setTooltipOpen(true);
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

    const seriesColor = (kind: 'brand' | 'ink') =>
        kind === 'brand' ? 'var(--brand)' : 'var(--ink)';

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
                <div
                    className="inline-flex items-center rounded-full border p-1"
                    style={{
                        background: 'var(--surface)',
                        borderColor: 'var(--border)',
                        boxShadow: 'var(--shadow-pill)',
                    }}
                    role="group"
                    aria-label="Gaya garis grafik"
                >
                    {(
                        [
                            ['smooth', 'Smooth Curve'],
                            ['linear', 'Linear'],
                        ] as const
                    ).map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                                lineStyle === value
                                    ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                    : 't-muted hover:text-[var(--text)]'
                            }`}
                            aria-pressed={lineStyle === value}
                            onClick={() => setLineStyle(value)}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {hasLegend ? (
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
                                        className="h-1 w-3 rounded-full"
                                        style={{
                                            background:
                                                item.kind === 'brand'
                                                    ? 'linear-gradient(90deg, var(--brand), var(--brand-2))'
                                                    : 'var(--ink)',
                                        }}
                                    />
                                    {item.name}
                                </button>
                            );
                        })}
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
                            className="h-1 w-3 rounded-full"
                            style={{
                                background: seriesColor(
                                    series[0]?.kind ?? 'brand',
                                ),
                            }}
                        />
                        {series[0]?.name ?? 'Data'}
                    </span>
                )}
            </div>

            <div
                className="relative z-10 flex items-stretch gap-3"
                style={{ height }}
            >
                <div
                    className="t-muted num flex shrink-0 flex-col justify-between border-r pr-2.5 text-right text-[10px] font-medium sm:pr-3"
                    style={{
                        height: canvasHeight,
                        borderColor: 'var(--border)',
                    }}
                >
                    {ticks.map((tick, index) => (
                        <span key={index}>{formatAxis(tick)}</span>
                    ))}
                </div>

                <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
                    <div
                        className="flex flex-col"
                        style={{
                            minWidth: `${Math.max(
                                260,
                                data.length *
                                    (data.length > 20
                                        ? 18
                                        : data.length > 14
                                          ? 30
                                          : 48),
                            )}px`,
                        }}
                    >
                        <div
                            className="relative"
                            style={{ height: canvasHeight }}
                        >
                            <svg
                                className="absolute inset-0 h-full w-full overflow-visible"
                                viewBox={`0 0 1000 ${canvasHeight}`}
                                preserveAspectRatio="none"
                                aria-hidden="true"
                            >
                                <defs>
                                    <linearGradient
                                        id={`${gradientId}-brand`}
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            style={{
                                                stopColor: 'var(--brand)',
                                                stopOpacity: 0.2,
                                            }}
                                        />
                                        <stop
                                            offset="65%"
                                            style={{
                                                stopColor: 'var(--brand-2)',
                                                stopOpacity: 0.04,
                                            }}
                                        />
                                        <stop
                                            offset="100%"
                                            style={{
                                                stopColor: 'var(--surface-2)',
                                                stopOpacity: 0,
                                            }}
                                        />
                                    </linearGradient>
                                    <linearGradient
                                        id={`${gradientId}-ink`}
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            style={{
                                                stopColor: 'var(--ink)',
                                                stopOpacity: 0.08,
                                            }}
                                        />
                                        <stop
                                            offset="80%"
                                            style={{
                                                stopColor: 'var(--ink)',
                                                stopOpacity: 0.01,
                                            }}
                                        />
                                        <stop
                                            offset="100%"
                                            style={{
                                                stopColor: 'var(--surface-2)',
                                                stopOpacity: 0,
                                            }}
                                        />
                                    </linearGradient>
                                </defs>

                                {[0, 1, 2, 3, 4].map((index) => (
                                    <line
                                        key={index}
                                        x1="0"
                                        x2="1000"
                                        y1={topY + (index / 5) * plotHeight}
                                        y2={topY + (index / 5) * plotHeight}
                                        stroke="color-mix(in srgb, var(--text) 12%, transparent)"
                                        strokeDasharray="4 4"
                                        strokeWidth="1"
                                        vectorEffect="non-scaling-stroke"
                                    />
                                ))}
                                <line
                                    x1="0"
                                    x2="1000"
                                    y1={baseY}
                                    y2={baseY}
                                    stroke="var(--border-strong)"
                                    strokeWidth="1"
                                    vectorEffect="non-scaling-stroke"
                                />

                                {[...visibleSeries]
                                    .reverse()
                                    .map((item) => {
                                    const points = pointsFor(item.index);
                                    const line = buildPath(points, lineStyle);
                                    const first = points[0];
                                    const last = points[points.length - 1];
                                    const area = `${line} L ${last.x.toFixed(2)} ${baseY} L ${first.x.toFixed(2)} ${baseY} Z`;

                                    return (
                                        <g
                                            key={`${item.index}-${animationKey}`}
                                        >
                                            <path
                                                d={area}
                                                fill={`url(#${gradientId}-${item.kind})`}
                                                className="chart-line-area"
                                            />
                                            <path
                                                d={line}
                                                fill="none"
                                                style={{
                                                    stroke: seriesColor(
                                                        item.kind,
                                                    ),
                                                }}
                                                strokeWidth={
                                                    item.kind === 'brand'
                                                        ? 3.2
                                                        : 2.5
                                                }
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                vectorEffect="non-scaling-stroke"
                                                className={`chart-line-path ${
                                                    item.kind === 'brand'
                                                        ? 'chart-line-path-brand'
                                                        : ''
                                                }`}
                                            />
                                        </g>
                                    );
                                })}
                            </svg>

                            {selected !== null && (
                                <span
                                    className="pointer-events-none absolute top-0 z-[5] border-l border-dashed"
                                    style={{
                                        left: `${((activeIndex + 0.5) / data.length) * 100}%`,
                                        height: plotHeight,
                                        borderColor: 'var(--brand)',
                                        opacity: 0.5,
                                    }}
                                />
                            )}

                            {data.map((point, pointIndex) => (
                                <button
                                    key={point.label}
                                    type="button"
                                    className="absolute top-0 z-10 h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand)]"
                                    style={{
                                        left: `${(pointIndex / data.length) * 100}%`,
                                        width: `${100 / data.length}%`,
                                    }}
                                    aria-label={`${point.label}: ${visibleSeries
                                        .map(
                                            (item) =>
                                                `${item.name} ${format(point.values[item.index]?.value ?? 0)}`,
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
                                    onMouseLeave={() => setTooltipOpen(false)}
                                    onFocus={(event) => {
                                        const rect =
                                            event.currentTarget.getBoundingClientRect();
                                        showTooltip(
                                            pointIndex,
                                            rect.right,
                                            rect.top + 40,
                                        );
                                    }}
                                    onBlur={() => setTooltipOpen(false)}
                                    onClick={() => {
                                        setSelected(pointIndex);
                                        setTooltipOpen(false);
                                    }}
                                >
                                    {selected !== null &&
                                        activeIndex === pointIndex && (
                                            <span
                                                className="pointer-events-none absolute inset-y-0 left-1/2 w-[68%] -translate-x-1/2 rounded-2xl transition-all"
                                                style={{
                                                    background:
                                                        'color-mix(in srgb, var(--brand) 7%, transparent)',
                                                    boxShadow:
                                                        'inset 0 0 0 1px color-mix(in srgb, var(--brand) 16%, transparent)',
                                                }}
                                            />
                                        )}

                                    {[...visibleSeries]
                                        .reverse()
                                        .map((item) => {
                                        const coordinate = pointsFor(
                                            item.index,
                                        )[pointIndex];
                                        const isActive =
                                            activeIndex === pointIndex;
                                        const color = seriesColor(item.kind);

                                        return (
                                            <span
                                                key={item.index}
                                                className="chart-node pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all duration-200"
                                                style={{
                                                    top: coordinate.y,
                                                    width: isActive ? 10 : 7,
                                                    height: isActive ? 10 : 7,
                                                    background: isActive
                                                        ? color
                                                        : 'var(--surface)',
                                                    borderColor: color,
                                                    boxShadow: isActive
                                                        ? `0 0 0 6px color-mix(in srgb, ${color} 18%, transparent)`
                                                        : undefined,
                                                    animationDelay: `${pointIndex * 45 + item.index * 15}ms`,
                                                }}
                                            />
                                        );
                                    })}
                                </button>
                            ))}
                        </div>

                        <div
                            className={`grid h-8 items-center text-center ${
                                data.length > 20
                                    ? 'text-[10px]'
                                    : 'text-[11px]'
                            }`}
                            style={{
                                gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
                            }}
                        >
                            {data.map((point, pointIndex) => (
                                <button
                                    key={point.label}
                                    type="button"
                                    className={`cursor-pointer truncate rounded-full py-1 transition-all ${
                                        data.length > 20
                                            ? 'px-0.5'
                                            : 'px-1'
                                    } ${
                                        activeIndex === pointIndex
                                            ? 'bg-[var(--brand-soft)] font-bold text-[var(--brand)]'
                                            : 't-muted font-medium hover:text-[var(--text)]'
                                    }`}
                                    aria-label={`Pilih ${point.label}`}
                                    onClick={() => {
                                        setSelected(pointIndex);
                                        setTooltipOpen(false);
                                    }}
                                >
                                    {point.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="t-muted relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="flex items-center gap-1.5">
                    <MousePointerClick
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                    />
                    Arahkan kursor atau ketuk titik untuk melihat detail.
                </span>
                <span className="flex items-center gap-2">
                    {activeValues.length > 1 && (
                        <span className="num">Total {format(activeTotal)}</span>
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
                            Ketuk titik untuk detail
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
                        {activeValues.map((item) => (
                            <div key={item.index}>
                                <span className="t-muted flex items-center gap-1 text-[10px]">
                                    <span
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{
                                            background: seriesColor(item.kind),
                                        }}
                                    />
                                    {item.name}
                                </span>
                                <span className="t-strong num mt-0.5 block text-xs font-bold">
                                    {format(item.value)}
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
                            {activeValues.map((value) => (
                                <div
                                    key={value.index}
                                    className="flex items-center justify-between gap-4"
                                >
                                    <span className="flex items-center gap-2 text-gray-300">
                                        <span
                                            className="h-1.5 w-1.5 rounded-full"
                                            style={{
                                                background: seriesColor(
                                                    value.kind,
                                                ),
                                            }}
                                        />
                                        {value.name}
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
