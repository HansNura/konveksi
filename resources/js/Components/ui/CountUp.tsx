import { isMotionOn } from '@/lib/theme';
import { useEffect, useRef, useState } from 'react';

export default function CountUp({
    value,
    format = (current) => Math.round(current).toLocaleString('id-ID'),
    duration = 800,
    delay = 80,
    className,
}: {
    value: number;
    format?: (value: number) => string;
    duration?: number;
    delay?: number;
    className?: string;
}) {
    const [display, setDisplay] = useState<number>(() =>
        isMotionOn() ? 0 : value,
    );
    const fromRef = useRef<number>(display);

    useEffect(() => {
        const html = document.documentElement;
        const observation = new MutationObserver(() => {
            if (!html.classList.contains('motion')) {
                setDisplay(value);
                fromRef.current = value;
            }
        });
        observation.observe(html, {
            attributes: true,
            attributeFilter: ['class'],
        });
        return () => observation.disconnect();
    }, [value]);

    useEffect(() => {
        if (!isMotionOn()) {
            setDisplay(value);
            fromRef.current = value;
            return;
        }

        const from = fromRef.current;
        if (Math.abs(value - from) < 0.01) {
            setDisplay(value);
            fromRef.current = value;
            return;
        }

        let frame = 0;
        let timer = 0;

        timer = window.setTimeout(() => {
            const startedAt = performance.now();

            const tick = (now: number) => {
                const progress = Math.min(1, (now - startedAt) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = from + (value - from) * eased;
                fromRef.current = current;
                setDisplay(current);

                if (progress < 1) {
                    frame = requestAnimationFrame(tick);
                } else {
                    fromRef.current = value;
                    setDisplay(value);
                }
            };

            frame = requestAnimationFrame(tick);
        }, delay);

        return () => {
            window.clearTimeout(timer);
            cancelAnimationFrame(frame);
        };
    }, [value, duration, delay]);

    const final = format(value);

    return (
        <span className={className} data-countup>
            <span aria-hidden="true">{format(display)}</span>
            <span className="sr-only">{final}</span>
        </span>
    );
}
