import InputError from '@/Components/InputError';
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

            <form onSubmit={submit} className="mt-6 space-y-4">
                <div>
                    <label htmlFor="password" className="label">
                        Kata sandi
                    </label>
                    <input
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="input"
                        autoComplete="current-password"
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

                <button
                    type="submit"
                    className="btn btn-ink w-full"
                    disabled={processing}
                >
                    Konfirmasi
                </button>
            </form>
        </GuestLayout>
    );
}
