import { isDark, toggleDark } from '@/lib/theme';
import type { PageProps } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Check, Moon, Scissors, ShieldCheck, Sun } from 'lucide-react';
import { PropsWithChildren, useState } from 'react';

const highlights = [
    'Payroll berbasis jenjang & upah borongan',
    'Rekonsiliasi kain per SPK',
    'Jejak audit append-only',
];

const tiles = [
    { value: '3', label: 'Gudang terhubung' },
    { value: '6', label: 'Peran pengguna' },
    { value: '1', label: 'Alur data' },
];

export default function Guest({ children }: PropsWithChildren) {
    const { branding } = usePage<PageProps>().props;
    const siteName = branding?.site_name || 'WildShell';
    const [dark, setDark] = useState<boolean>(() => isDark());

    const handleToggleTheme = () => setDark(toggleDark());

    return (
        <div className="relative flex min-h-screen items-center justify-center p-4 sm:p-6">
            <button
                type="button"
                onClick={handleToggleTheme}
                className="icon-btn absolute right-4 top-4 z-10 shadow-sm sm:right-6 sm:top-6"
                style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                }}
                aria-label="Ganti tema"
                aria-pressed={dark}
            >
                <Sun className="theme-icon-sun h-4 w-4" />
                <Moon className="theme-icon-moon h-4 w-4" />
            </button>

            <main className="fade-up grid w-full max-w-5xl gap-5 lg:grid-cols-2">
                <section
                    className="auth-brand relative hidden flex-col justify-between overflow-hidden rounded-3xl p-8 text-white lg:flex"
                    style={{
                        background:
                            'linear-gradient(155deg,#26262b 0%,#141416 52%,#0b0b0d 100%)',
                    }}
                >
                    <div className="auth-grid" aria-hidden="true" />
                    <div
                        className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full"
                        style={{
                            background:
                                'radial-gradient(circle,rgba(241,90,41,.4),transparent 68%)',
                        }}
                    />
                    <div
                        className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full"
                        style={{
                            background:
                                'radial-gradient(circle,rgba(255,120,78,.2),transparent 70%)',
                        }}
                    />

                    <div className="relative">
                        <div className="flex items-center justify-between gap-3">
                            <Link
                                href="/"
                                className="flex items-center gap-3"
                                aria-label={siteName}
                            >
                                {branding?.logo_url ? (
                                    <img
                                        src={branding.logo_url}
                                        alt={siteName}
                                        className="h-10 w-10 rounded-full object-contain"
                                    />
                                ) : (
                                    <span
                                        className="grid h-10 w-10 place-items-center rounded-full shadow-sm"
                                        style={{
                                            background:
                                                'linear-gradient(135deg,#E64819,#FF7648)',
                                        }}
                                    >
                                        <Scissors className="h-4 w-4 text-white" />
                                    </span>
                                )}
                                <span className="leading-none">
                                    <span className="display block text-lg font-bold tracking-tight">
                                        {siteName}
                                    </span>
                                    <span className="mt-1 block text-[10px] text-white/50">
                                        {branding?.tagline || 'ERP Operasional'}
                                    </span>
                                </span>
                            </Link>
                            <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-white/60">
                                v1.0
                            </span>
                        </div>

                        <div className="mt-12 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/55">
                            <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ background: 'var(--brand-2)' }}
                            />
                            Sistem operasional terpusat
                        </div>

                        <h1 className="display mt-5 text-3xl font-bold leading-tight">
                            Operasional konveksi,
                            <br />
                            satu alur yang utuh.
                        </h1>
                        <p className="mt-3 max-w-sm text-sm text-white/60">
                            Presensi, payroll, inventori tiga gudang, SPK, dan
                            pengiriman — semuanya terhubung dan tercatat.
                        </p>

                        <ul className="mt-8 space-y-3 text-[13px] text-white/75">
                            {highlights.map((item) => (
                                <li
                                    key={item}
                                    className="flex items-center gap-2.5"
                                >
                                    <span
                                        className="grid h-5 w-5 place-items-center rounded-full"
                                        style={{
                                            background: 'rgba(241,90,41,.2)',
                                            color: 'var(--brand-2)',
                                        }}
                                    >
                                        <Check className="h-3 w-3" />
                                    </span>
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="relative mt-10">
                        <div className="grid grid-cols-3 gap-3">
                            {tiles.map((tile) => (
                                <div
                                    key={tile.label}
                                    className="rounded-2xl border border-white/10 bg-white/[0.06] p-3"
                                >
                                    <p className="display num text-xl font-bold">
                                        {tile.value}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-white/50">
                                        {tile.label}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <p className="mt-5 flex items-center gap-2 text-[11px] text-white/40">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Hak akses berbasis peran · jejak audit append-only
                        </p>
                    </div>
                </section>

                <section className="auth-card card flex flex-col justify-center p-6 sm:p-8">
                    <Link
                        href="/"
                        className="mb-6 flex items-center gap-2.5 lg:hidden"
                        aria-label={siteName}
                    >
                        {branding?.logo_url ? (
                            <img
                                src={branding.logo_url}
                                alt={siteName}
                                className="h-9 w-9 rounded-full object-contain"
                            />
                        ) : (
                            <span
                                className="grid h-9 w-9 place-items-center rounded-full text-white shadow-sm"
                                style={{
                                    background:
                                        'linear-gradient(135deg,#E64819,#FF7648)',
                                }}
                            >
                                <Scissors className="h-4 w-4" />
                            </span>
                        )}
                        <span className="leading-none">
                            <span className="display t-strong block text-base font-bold">
                                {siteName}
                            </span>
                            <span className="t-muted mt-0.5 block text-[10px]">
                                {branding?.tagline || 'ERP Operasional'}
                            </span>
                        </span>
                    </Link>

                    {children}
                </section>
            </main>
        </div>
    );
}
