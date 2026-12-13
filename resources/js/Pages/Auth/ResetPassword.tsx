import InputError from '@/Components/InputError';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

/** Mengikuti aturan server: Password::min(8)->mixedCase()->numbers(). */
const passwordRules = [
    'Minimal 8 karakter.',
    'Gabungan huruf besar dan huruf kecil.',
    'Mengandung minimal satu angka.',
];

export default function ResetPassword({
    token,
    email,
}: {
    token: string;
    email: string;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Atur Ulang Kata Sandi" />

            <div>
                <h1 className="display t-strong text-2xl font-bold">
                    Atur ulang kata sandi
                </h1>
                <p className="t-muted mt-1 text-sm">
                    Pilih sandi baru untuk akun Anda. Sandi lama tidak berlaku
                    lagi setelah disimpan.
                </p>
            </div>

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
                <FormErrorSummary
                    errors={errors}
                    title="Kata sandi belum bisa diubah"
                    description="Periksa email, syarat sandi baru, dan pastikan kedua isian sandi sama."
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
                        Email penerima tautan reset. Ubah bila tautan ini bukan
                        untuk email akun Anda.
                    </p>
                    <InputError id="email-error" message={errors.email} />
                </div>

                <div>
                    <label htmlFor="password" className="label">
                        Kata sandi baru{' '}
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
                        autoComplete="new-password"
                        autoFocus
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password
                                ? 'password-error password-rules'
                                : 'password-rules'
                        }
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <ul
                        id="password-rules"
                        className="t-muted mt-1 space-y-0.5 text-[11px]"
                    >
                        {passwordRules.map((rule) => (
                            <li key={rule} className="flex gap-1.5">
                                <span aria-hidden="true">•</span>
                                <span>{rule}</span>
                            </li>
                        ))}
                    </ul>
                    <InputError id="password-error" message={errors.password} />
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="label">
                        Ulangi kata sandi baru{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        className="input"
                        autoComplete="new-password"
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.password_confirmation}
                        aria-describedby={
                            errors.password_confirmation
                                ? 'password-confirmation-error password-confirmation-help'
                                : 'password-confirmation-help'
                        }
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                    />
                    <p
                        id="password-confirmation-help"
                        className="t-muted mt-1 text-[11px]"
                    >
                        Tulis ulang sandi baru dengan susunan yang sama.
                    </p>
                    <InputError
                        id="password-confirmation-error"
                        message={errors.password_confirmation}
                    />
                </div>

                <button
                    type="submit"
                    className="btn btn-ink min-h-[44px] w-full"
                    disabled={processing}
                    aria-busy={processing}
                >
                    {processing ? 'Menyimpan…' : 'Simpan kata sandi'}
                </button>
            </form>
        </GuestLayout>
    );
}
