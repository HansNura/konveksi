import InputError from '@/Components/InputError';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Lupa Kata Sandi" />

            <div>
                <h1 className="display t-strong text-2xl font-bold">
                    Lupa kata sandi
                </h1>
                <p className="t-muted mt-1 text-sm">
                    Masukkan email akun; kami kirimkan tautan untuk mengatur
                    sandi baru.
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

            <form onSubmit={submit} className="mt-6 space-y-4">
                <div>
                    <label htmlFor="email" className="label">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="input"
                        autoComplete="username"
                        autoFocus
                        required
                        aria-invalid={!!errors.email}
                        aria-describedby={
                            errors.email ? 'email-error' : undefined
                        }
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError id="email-error" message={errors.email} />
                </div>

                <button
                    type="submit"
                    className="btn btn-ink w-full"
                    disabled={processing}
                >
                    Kirim tautan reset
                </button>
            </form>

            <div className="mt-4 text-center">
                <Link
                    href={route('login')}
                    className="t-muted text-[12px] font-semibold hover:underline"
                >
                    Kembali ke halaman masuk
                </Link>
            </div>
        </GuestLayout>
    );
}
