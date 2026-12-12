import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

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
                    className="chip chip-ok mt-4 w-full justify-center"
                    role="status"
                >
                    Tautan verifikasi baru telah dikirim.
                </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-3">
                <button
                    type="submit"
                    className="btn btn-ink w-full"
                    disabled={processing}
                >
                    Kirim ulang verifikasi
                </button>
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="btn btn-soft w-full"
                >
                    Keluar
                </Link>
            </form>
        </GuestLayout>
    );
}
