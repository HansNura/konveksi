import InputError from '@/Components/InputError';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.confirm'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Konfirmasi Kata Sandi" />

            <div>
                <h1 className="display t-strong text-2xl font-bold">
                    Konfirmasi kata sandi
                </h1>
                <p className="t-muted mt-1 text-sm">
                    Area ini terlindungi. Masukkan sandi untuk melanjutkan.
                </p>
            </div>

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <FormErrorSummary
                    errors={errors}
                    title="Konfirmasi belum berhasil"
                    description="Periksa kembali kata sandi akun Anda, lalu coba lagi."
                />

                <div>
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
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="input"
                        autoComplete="current-password"
                        autoFocus
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password
                                ? 'password-error password-help'
                                : 'password-help'
                        }
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <p id="password-help" className="t-muted mt-1 text-[11px]">
                        Konfirmasi diminta sekali per sesi sebelum membuka area
                        sensitif. Sandi tidak disimpan ulang di sini.
                    </p>
                    <InputError id="password-error" message={errors.password} />
                </div>

                <button
                    type="submit"
                    className="btn btn-ink min-h-[44px] w-full"
                    disabled={processing}
                    aria-busy={processing}
                >
                    {processing ? 'Memeriksa…' : 'Konfirmasi'}
                </button>
            </form>
        </GuestLayout>
    );
}
