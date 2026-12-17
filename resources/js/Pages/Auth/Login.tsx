import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff, Lock, UserRound } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword?: boolean;
}) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        username: '',
        password: '',
        remember: false as boolean,
    });

    const showDemo =
        import.meta.env.DEV ||
        (typeof window !== 'undefined' &&
            ['localhost', '127.0.0.1'].includes(window.location.hostname));
    const demoAccounts = [
        'superadmin',
        'admin_konveksi',
        'admin_gudang',
        'admin_absensi',
        'mandor',
        'direksi',
    ];

    const fillDemo = (username: string) => {
        setData('username', username);
        setData('password', 'password');
        setShowPassword(false);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout>
            <Head title="Masuk" />

            <div>
                <p className="t-brand mb-1 text-[10px] font-bold uppercase tracking-wide">
                    Akses internal
                </p>
                <h1 className="display t-strong text-2xl font-bold">
                    Masuk ke akun
                </h1>
                <p className="t-muted mt-1 text-sm">
                    Gunakan akun yang diberikan admin.
                </p>
            </div>

            {status && (
                <div
                    className="chip chip-ok mt-4 w-full justify-center"
                    role="status"
                >
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <FormErrorSummary
                    errors={errors}
                    title="Belum bisa masuk"
                    description="Pesan di bawah menyebut penyebabnya: sandi salah, akun dinonaktifkan, akun terkunci sementara, atau percobaan terlalu sering."
                />

                <div>
                    <label htmlFor="username" className="label">
                        Nama pengguna{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </label>
                    <div className="relative">
                        <UserRound
                            className="t-muted pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
                            aria-hidden="true"
                        />
                        <input
                            id="username"
                            type="text"
                            name="username"
                            value={data.username}
                            className="input pl-11"
                            autoComplete="username"
                            autoFocus
                            maxLength={50}
                            disabled={processing}
                            placeholder="admin_konveksi"
                            aria-required="true"
                            aria-invalid={!!errors.username}
                            aria-describedby={
                                errors.username
                                    ? 'username-error username-help'
                                    : 'username-help'
                            }
                            onChange={(e) =>
                                setData('username', e.target.value)
                            }
                        />
                    </div>
                    <p id="username-help" className="t-muted mt-1 text-[11px]">
                        Nama pengguna internal (bukan email), mis.
                        admin_konveksi.
                    </p>
                    <InputError id="username-error" message={errors.username} />
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <label htmlFor="password" className="label">
                            Kata sandi{' '}
                            <span
                                className="text-[var(--brand)]"
                                aria-hidden="true"
                            >
                                *
                            </span>
                            <span className="sr-only">(wajib diisi)</span>
                        </label>
                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                className="t-brand mb-1 text-[11px] font-semibold hover:underline"
                            >
                                Lupa sandi?
                            </Link>
                        )}
                    </div>
                    <div className="relative">
                        <Lock
                            className="t-muted pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2"
                            aria-hidden="true"
                        />
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            className="input pl-11 pr-14"
                            autoComplete="current-password"
                            disabled={processing}
                            placeholder="••••••••"
                            aria-required="true"
                            aria-invalid={!!errors.password}
                            aria-describedby={
                                errors.password
                                    ? 'password-error password-help'
                                    : 'password-help'
                            }
                            onChange={(e) =>
                                setData('password', e.target.value)
                            }
                        />
                        <div className="absolute right-1.5 top-1/2 z-10 -translate-y-1/2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword((value) => !value)
                                }
                                className="icon-btn"
                                aria-label={
                                    showPassword
                                        ? 'Sembunyikan kata sandi'
                                        : 'Tampilkan kata sandi'
                                }
                                aria-pressed={showPassword}
                                aria-controls="password"
                            >
                                {showPassword ? (
                                    <EyeOff
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Eye
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </div>
                    </div>
                    <p id="password-help" className="t-muted mt-1 text-[11px]">
                        Sandi peka huruf besar/kecil. Setelah 5 kali gagal, akun
                        terkunci sementara 15 menit — hubungi admin bila perlu
                        dibuka lebih cepat.
                    </p>
                    <InputError id="password-error" message={errors.password} />
                </div>

                <label className="t-body flex min-h-[44px] cursor-pointer items-center gap-2 text-[12px]">
                    <Checkbox
                        name="remember"
                        checked={data.remember}
                        onChange={(e) =>
                            setData(
                                'remember',
                                (e.target.checked || false) as false,
                            )
                        }
                    />
                    Ingat saya di perangkat ini
                </label>

                <button
                    type="submit"
                    className="btn btn-ink min-h-[44px] w-full"
                    disabled={processing}
                    aria-busy={processing}
                >
                    {processing ? 'Memproses…' : 'Masuk'}
                </button>
            </form>

            {showDemo && (
                <div className="mt-5">
                    <div className="flex items-center gap-3">
                        <span className="divider flex-1" />
                        <span className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                            Akun demo
                        </span>
                        <span className="divider flex-1" />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {demoAccounts.map((username) => (
                            <button
                                key={username}
                                type="button"
                                className="btn btn-soft btn-xs min-h-[44px]"
                                disabled={processing}
                                onClick={() => fillDemo(username)}
                            >
                                {username}
                            </button>
                        ))}
                    </div>
                    <p className="t-muted mt-2 text-[10px]">
                        Sandi demo:{' '}
                        <span className="t-body font-semibold">password</span>
                    </p>
                </div>
            )}

            <div
                className="mt-6 flex items-center justify-between gap-2 border-t pt-4"
                style={{ borderColor: 'var(--border)' }}
            >
                <p className="t-muted text-[11px]">
                    Butuh bantuan? Hubungi admin.
                </p>
            </div>
        </GuestLayout>
    );
}
