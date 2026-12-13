import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}: {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name,
            email: user.email,
        });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('profile.update'), { preserveScroll: true });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="display t-strong text-base font-bold">
                    Informasi profil
                </h2>
                <p className="t-muted mt-0.5 text-xs">
                    Nama dipakai pada presensi, approval, dan jejak audit. Email
                    dipakai untuk masuk dan menerima notifikasi.
                </p>
            </header>

            <form onSubmit={submit} className="mt-4 space-y-4">
                <FormErrorSummary
                    errors={errors}
                    title="Informasi profil belum dapat disimpan"
                    description="Perbaiki isian yang ditandai, lalu simpan lagi."
                />

                <div>
                    <InputLabel htmlFor="name">
                        Nama{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </InputLabel>
                    <TextInput
                        id="name"
                        className="mt-1"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        autoComplete="name"
                        maxLength={255}
                        aria-required="true"
                        aria-invalid={!!errors.name}
                        aria-describedby={
                            errors.name ? 'name-error name-help' : 'name-help'
                        }
                    />
                    <p id="name-help" className="t-muted mt-1 text-[11px]">
                        Tulis nama lengkap agar rekan kerja mudah mengenali Anda
                        di daftar dan approval.
                    </p>
                    <InputError id="name-error" message={errors.name} />
                </div>

                <div>
                    <InputLabel htmlFor="email">
                        Email{' '}
                        <span
                            className="text-[var(--brand)]"
                            aria-hidden="true"
                        >
                            *
                        </span>
                        <span className="sr-only">(wajib diisi)</span>
                    </InputLabel>
                    <TextInput
                        id="email"
                        type="email"
                        className="mt-1"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        autoComplete="username"
                        maxLength={255}
                        aria-required="true"
                        aria-invalid={!!errors.email}
                        aria-describedby={
                            errors.email
                                ? 'email-error email-help'
                                : 'email-help'
                        }
                    />
                    <p id="email-help" className="t-muted mt-1 text-[11px]">
                        Email ini menjadi identitas login. Bila diubah, email
                        baru perlu diverifikasi ulang.
                    </p>
                    <InputError id="email-error" message={errors.email} />
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="subcard p-3">
                        <p className="t-body text-xs">
                            Email Anda belum terverifikasi.{' '}
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="t-brand font-semibold hover:underline"
                            >
                                Kirim ulang tautan verifikasi.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="chip chip-ok mt-2" role="status">
                                Tautan verifikasi baru telah dikirim.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <PrimaryButton
                        className="min-h-[44px] w-full sm:w-auto"
                        disabled={processing}
                        aria-busy={processing}
                    >
                        {processing ? 'Menyimpan…' : 'Simpan profil'}
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="chip chip-ok" role="status">
                            Profil tersimpan
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
