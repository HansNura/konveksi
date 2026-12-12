/* Tema + preferensi motion (dimuat setelah CDN Tailwind di <head>) */
(function () {
    var root = document.documentElement;
    try {
        var savedTheme = localStorage.getItem('konveksi-theme');
        if (savedTheme === 'dark') {
            root.classList.add('dark');
        }

        var savedMotion = localStorage.getItem('konveksi-motion');
        root.classList.toggle('motion', savedMotion !== 'off');
    } catch (e) {
        /* localStorage bisa diblokir — pakai default */
        root.classList.add('motion');
    }
})();

window.tailwind = window.tailwind || {};

tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'sans-serif'],
            },
            colors: {
                brand: { DEFAULT: 'var(--brand)', light: 'var(--brand-2)', soft: 'var(--brand-soft)' },
            },
            borderRadius: {
                '4xl': '2rem',
            },
            boxShadow: {
                soft: 'var(--shadow-soft)',
                pill: 'var(--shadow-pill)',
                glow: 'var(--glow)',
            },
        },
    },
};
