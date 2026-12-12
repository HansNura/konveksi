const THEME_KEY = 'konveksi-theme';
const MOTION_KEY = 'konveksi-motion';

export function isDark(): boolean {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
}

export function applyDark(dark: boolean): void {
    document.documentElement.classList.toggle('dark', dark);
    try {
        localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
        /* localStorage bisa diblokir */
    }
}

export function toggleDark(): boolean {
    const next = !isDark();
    applyDark(next);
    return next;
}

export function isMotionOn(): boolean {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('motion');
}

export function applyMotion(on: boolean): void {
    document.documentElement.classList.toggle('motion', on);
    try {
        localStorage.setItem(MOTION_KEY, on ? 'on' : 'off');
    } catch {
        /* ignore */
    }
}

export function toggleMotion(): boolean {
    const next = !isMotionOn();
    applyMotion(next);
    return next;
}

/** Pasang reveal bertahap pada kartu di dalam <main>. */
export function armReveal(root: ParentNode = document): void {
    if (!isMotionOn() || !('IntersectionObserver' in window)) return;

    const cards = Array.from(
        root.querySelectorAll<HTMLElement>('main .card, main .card-brand'),
    );
    if (cards.length === 0) return;

    cards.forEach((el) => {
        el.classList.add('reveal');
        const siblings = Array.from(el.parentElement?.children ?? []).filter(
            (child) => child.classList?.contains('reveal'),
        );
        const index = siblings.indexOf(el);
        const delay = Math.min(Math.max(index, 0), 6) * 45;
        el.style.transitionDelay = `${delay}ms`;
        el.dataset.revealDelay = String(delay);
    });

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target as HTMLElement;
                const delay = Number(el.dataset.revealDelay ?? 0);
                el.classList.add('reveal-in');
                observer.unobserve(el);
                window.setTimeout(() => {
                    el.classList.remove('reveal', 'reveal-in');
                    el.style.transitionDelay = '';
                    delete el.dataset.revealDelay;
                }, 700 + delay);
            });
        },
        { threshold: 0.06, rootMargin: '0px 0px -10px 0px' },
    );

    cards.forEach((el) => observer.observe(el));
}
