import { number } from '@/lib/format';
import type { CSSProperties } from 'react';

export type ChartSeriesValue = {
    value: number;
    kind: 'brand' | 'ink';
    name?: string;
};

export type ChartPoint = {
    label: string;
    values: ChartSeriesValue[];
};

export default function ChartBars({
    data,
    height = 176,
    format = number,
}: {
    data: ChartPoint[];
    height?: number;
    format?: (value: number) => string;
}) {
    const max = Math.max(
        1,
        ...data.flatMap((point) => point.values.map((value) => value.value)),
    );
    const plotHeight = Math.max(60, height - 26);
    const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];

    return (
        <div className="flex items-end gap-3" style={{ height }}>
            <div className="t-muted num flex h-full flex-col justify-between pb-5 text-[10px] font-medium">
                {ticks.map((tick, index) => (
                    <span key={index}>{format(tick)}</span>
                ))}
            </div>
            <div
                className="relative grid h-full flex-1 items-end gap-2"
                style={{
                    gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
                }}
            >
                <div
                    className="absolute inset-x-0 top-0 border-b border-dashed"
                    style={{ borderColor: 'var(--border)' }}
                />
                <div
                    className="absolute inset-x-0 top-1/4 border-b border-dashed"
                    style={{ borderColor: 'var(--border)' }}
                />
                <div
                    className="absolute inset-x-0 top-2/4 border-b border-dashed"
                    style={{ borderColor: 'var(--border)' }}
                />
                <div
                    className="absolute inset-x-0 top-3/4 border-b border-dashed"
                    style={{ borderColor: 'var(--border)' }}
                />

                {data.map((point, pointIndex) => (
                    <div
                        key={point.label}
                        className="chart-col z-10 flex h-full flex-col items-center justify-end"
                        style={
                            {
                                '--bar-delay': `${pointIndex * 55}ms`,
                            } as CSSProperties
                        }
                    >
                        <div className="flex w-full max-w-[26px] items-end justify-center gap-[3px]">
                            {point.values.map((value, index) => (
                                <div
                                    key={`${point.label}-${index}`}
                                    className={
                                        value.kind === 'brand'
                                            ? 'bar bar-brand w-[10px]'
                                            : 'bar bar-ink w-[10px]'
                                    }
                                    style={{
                                        height: `${Math.max(
                                            2,
                                            Math.round(
                                                (value.value / max) *
                                                    plotHeight,
                                            ),
                                        )}px`,
                                    }}
                                    title={`${point.label} · ${
                                        value.name ?? ''
                                    } ${format(value.value)}`}
                                />
                            ))}
                        </div>
                        <span className="t-muted mt-2 text-[10px]">
                            {point.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
