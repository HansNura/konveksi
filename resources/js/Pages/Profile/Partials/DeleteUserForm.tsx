import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import { useForm } from '@inertiajs/react';
import { FormEvent, useRef, useState } from 'react';

export default function DeleteUserForm({
    className = '',
}: {
    className?: string;
}) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const [clientError, setClientError] = useState<string | null>(null);
    const passwordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const openDialog = () => {
        setClientError(null);
        clearErrors();
        setConfirmingUserDeletion(true);
    };

    const closeDialog = () => {
        setConfirmingUserDeletion(false);
        setClientError(null);
        clearErrors();
        reset();
    };

    const deactivateAccount = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!data.password.trim()) {
            setClientError(
                'Masukkan kata sandi akun Anda sebelum menonaktifkan akun.',
            );
            passwordInput.current?.focus();

            return;
        }

        setClientError(null);

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeDialog(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="display t-strong text-base font-bold">
                    Nonaktifkan akun
                </h2>
                <p className="t-muted mt-0.5 text-xs">
                    Akun dinonaktifkan, bukan dihapus. Riwayat presensi,
                    payroll, dan jejak audit tetap tersimpan dan dapat
                    diaktifkan kembali oleh admin.
                </p>
            </header>

            <div className="mt-4">
                <DangerButton
                    className="min-h-[44px] w-full sm:w-auto"
                    onClick={openDialog}
                >
                    Nonaktifkan akun
                </DangerButton>
            </div>

            <FormDialog
                open={confirmingUserDeletion}
                size="sm"
                title="Nonaktifkan akun?"
                description="Anda akan langsung keluar dan tidak bisa masuk lagi sampai admin mengaktifkan akun ini."
                submitLabel="Nonaktifkan akun"
                processing={processing}
                onClose={closeDialog}
                onSubmit={deactivateAccount}
                footerNote="Data akun tidak dihapus — presensi, payroll, dan audit tetap utuh."
            >
                <div className="space-y-3">
                    <FormErrorSummary
                        errors={{
                            ...errors,
                            ...(clientError ? { password: clientError } : {}),
                        }}
                        title="Akun belum bisa dinonaktifkan"
                        description="Perbaiki isian di bawah, lalu tekan Nonaktifkan akun lagi."
                    />

                    <div>
                        <InputLabel htmlFor="deactivate-password">
                            Kata sandi{' '}
                            <span
                                className="text-[var(--brand)]"
                                aria-hidden="true"
                            >
                                *
                            </span>
                            <span className="sr-only">(wajib diisi)</span>
                        </InputLabel>
                        <TextInput
                            id="deactivate-password"
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => {
                                setData('password', e.target.value);
                                setClientError(null);
                            }}
                            className="mt-1"
                            isFocused
                            autoComplete="current-password"
                            placeholder="Kata sandi akun Anda"
                            disabled={processing}
                            aria-required="true"
                            aria-invalid={!!(errors.password || clientError)}
                            aria-describedby={
                                errors.password || clientError
                                    ? 'deactivate-password-error deactivate-password-help'
                                    : 'deactivate-password-help'
                            }
                        />
                        <p
                            id="deactivate-password-help"
                            className="t-muted mt-1 text-[11px]"
                        >
                            Kata sandi hanya untuk konfirmasi. Setelah
                            dinonaktifkan, admin dapat mengaktifkan akun kembali
                            tanpa kehilangan riwayat.
                        </p>
                        <InputError
                            id="deactivate-password-error"
                            message={
                                clientError ?? errors.password ?? undefined
                            }
                            className="mt-1"
                        />
                    </div>
                </div>
            </FormDialog>
        </section>
    );
}
