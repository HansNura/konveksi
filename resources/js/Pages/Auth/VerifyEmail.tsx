import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { MailCheck } from 'lucide-react';
import { FormEventHandler } from 'react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing, errors } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Verifikasi Email" />

            <div>
                <h1 className="display t-strong text-2xl font-bold">
                    Verifikasi email
                </h1>
                <p className="t-muted mt-1 text-sm">
                    Klik tautan verifikasi yang kami kirim ke email Anda. Bila
                    belum diterima, kirim ulang di bawah.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <div
                    className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--ok)_35%,transparent)] bg-[var(--ok-bg)] px-4 py-3 text-xs text-[var(--ok)]"
                    role="status"
                    aria-live="polite"
                >
                    <MailCheck
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                    />
                    <p className="min-w-0 flex-1 font-medium">
                        Tautan verifikasi baru telah dikirim. Periksa kotak
                        masuk dan folder spam.
                    </p>
                </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-3">
                <FormErrorSummary
                    errors={errors}
                    title="Verifikasi belum bisa dikirim ulang"
                    description="Tunggu sekitar satu menit sebelum mencoba lagi — pengiriman dibatasi agar email tidak membanjir."
                />

                <p className="t-muted text-[11px]">
                    Tautan verifikasi dikirim ke email akun Anda. Bila email
                    belum masuk setelah beberapa menit, periksa folder spam atau
                    kirim ulang.
                </p>

                <button
                    type="submit"
                    className="btn btn-ink min-h-[44px] w-full"
                    disabled={processing}
                    aria-busy={processing}
                >
                    {processing ? 'Mengirim…' : 'Kirim ulang verifikasi'}
                </button>
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="btn btn-soft min-h-[44px] w-full"
                    disabled={processing}
                >
                    Keluar
                </Link>
            </form>
        </GuestLayout>
    );
}
