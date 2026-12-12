import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.tsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', ...defaultTheme.fontFamily.sans],
                display: [
                    '"Plus Jakarta Sans"',
                    'Inter',
                    ...defaultTheme.fontFamily.sans,
                ],
            },
            colors: {
                brand: {
                    DEFAULT: 'var(--brand)',
                    light: 'var(--brand-2)',
                    soft: 'var(--brand-soft)',
                },
                canvas: 'var(--bg)',
                surface: 'var(--surface)',
                ink: 'var(--ink)',
                line: 'var(--border)',
                ok: 'var(--ok)',
                warn: 'var(--warn)',
                bad: 'var(--bad)',
                info: 'var(--info)',
                violet: 'var(--violet)',
            },
            boxShadow: {
                soft: 'var(--shadow-soft)',
                pill: 'var(--shadow-pill)',
                glow: 'var(--glow)',
            },
        },
    },

    plugins: [forms],
};
