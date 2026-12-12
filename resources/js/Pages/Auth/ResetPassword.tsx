import InputError from '@/Components/InputError';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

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
                    Pilih sandi baru untuk akun Anda.
                </p>
            </div>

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
                        required
                        aria-invalid={!!errors.email}
                        aria-describedby={
                            errors.email ? 'email-error' : undefined
                        }
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError id="email-error" message={errors.email} />
                </div>

                <div>
                    <label htmlFor="password" className="label">
                        Kata sandi baru
                    </label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="input"
                        autoComplete="new-password"
                        autoFocus
                        required
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password ? 'password-error' : undefined
                        }
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <InputError id="password-error" message={errors.password} />
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="label">
                        Ulangi kata sandi
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        className="input"
                        autoComplete="new-password"
                        required
                        aria-invalid={!!errors.password_confirmation}
                        aria-describedby={
                            errors.password_confirmation
                                ? 'password-confirmation-error'
                                : undefined
                        }
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                    />
                    <InputError
                        id="password-confirmation-error"
                        message={errors.password_confirmation}
                    />
                </div>

                <button
                    type="submit"
                    className="btn btn-ink w-full"
                    disabled={processing}
                >
                    Simpan kata sandi
                </button>
            </form>
        </GuestLayout>
    );
}
