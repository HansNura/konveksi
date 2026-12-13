import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import { Transition } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';

/** Mengikuti aturan server: Password::min(8)->mixedCase()->numbers(). */
const passwordRules = [
    'Minimal 8 karakter.',
    'Gabungan huruf besar dan huruf kecil.',
    'Mengandung minimal satu angka.',
];

export default function UpdatePasswordForm({
    className = '',
}: {
    className?: string;
}) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="display t-strong text-base font-bold">
                    Ubah kata sandi
                </h2>
                <p className="t-muted mt-0.5 text-xs">
                    Sandi baru langsung berlaku untuk login berikutnya. Sesi di
                    perangkat ini tetap aktif.
                </p>
            </header>

            <form onSubmit={updatePassword} className="mt-4 space-y-4">
                <FormErrorSummary
                    errors={errors}
                    title="Kata sandi belum dapat diubah"
                    description="Periksa sandi saat ini dan syarat sandi baru di bawah."
                />

                <div>
                    <InputLabel htmlFor="current_password">
                        Kata sandi saat ini{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </InputLabel>
                    <TextInput
                        id="current_password"
                        ref={currentPasswordInput}
                        value={data.current_password}
                        onChange={(e) =>
                            setData('current_password', e.target.value)
                        }
                        type="password"
                        className="mt-1"
                        autoComplete="current-password"
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.current_password}
                        aria-describedby={
                            errors.current_password
                                ? 'current-password-error current-password-help'
                                : 'current-password-help'
                        }
                    />
                    <p
                        id="current-password-help"
                        className="t-muted mt-1 text-[11px]"
                    >
                        Dipakai untuk memastikan perubahan benar-benar dari
                        Anda.
                    </p>
                    <InputError
                        id="current-password-error"
                        message={errors.current_password}
                        className="mt-1"
                    />
                </div>

                <div>
                    <InputLabel htmlFor="password">
                        Kata sandi baru{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </InputLabel>
                    <TextInput
                        id="password"
                        ref={passwordInput}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        type="password"
                        className="mt-1"
                        autoComplete="new-password"
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password
                                ? 'password-error password-rules'
                                : 'password-rules'
                        }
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
                    <InputError
                        id="password-error"
                        message={errors.password}
                        className="mt-1"
                    />
                </div>

                <div>
                    <InputLabel htmlFor="password_confirmation">
                        Ulangi kata sandi baru{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </InputLabel>
                    <TextInput
                        id="password_confirmation"
                        value={data.password_confirmation}
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        type="password"
                        className="mt-1"
                        autoComplete="new-password"
                        disabled={processing}
                        aria-required="true"
                        aria-invalid={!!errors.password_confirmation}
                        aria-describedby={
                            errors.password_confirmation
                                ? 'password-confirmation-error'
                                : undefined
                        }
                    />
                    <InputError
                        id="password-confirmation-error"
                        message={errors.password_confirmation}
                        className="mt-1"
                    />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <PrimaryButton
                        className="min-h-[44px] w-full sm:w-auto"
                        disabled={processing}
                        aria-busy={processing}
                    >
                        {processing ? 'Menyimpan…' : 'Simpan kata sandi'}
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="chip chip-ok" role="status">
                            Kata sandi diperbarui
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
