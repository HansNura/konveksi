import InputError from '@/Components/InputError';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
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

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <FormErrorSummary
                    errors={errors}
                    title="Tautan reset belum bisa dikirim"
                    description="Periksa kembali email akun Anda, lalu kirim ulang."
                />

                <div>
                    <label htmlFor="email" className="label">
                        Email{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="input"
                        autoComplete="username"
                        autoFocus
                        maxLength={255}
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.email}
                        aria-describedby={
                            errors.email
                                ? 'email-error email-help'
                                : 'email-help'
                        }
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <p id="email-help" className="t-muted mt-1 text-[11px]">
                        Gunakan email yang terdaftar pada akun. Tautan berlaku
                        60 menit dan hanya bisa dipakai sekali.
                    </p>
                    <InputError id="email-error" message={errors.email} />
                </div>

                <button
                    type="submit"
                    className="btn btn-ink min-h-[44px] w-full"
                    disabled={processing}
                    aria-busy={processing}
                >
                    {processing ? 'Mengirim…' : 'Kirim tautan reset'}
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
