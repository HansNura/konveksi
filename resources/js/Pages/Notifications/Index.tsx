import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';

type NotificationRow = {
    id: number;
    title: string;
    message: string;
    link_url?: string;
    is_read: boolean;
    created_at: string;
};

export default function NotificationsIndex({
    notifications,
}: {
    notifications: NotificationRow[];
}) {
    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Notifikasi
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Pemberitahuan approval, void, dan operasional.
                    </p>
                </div>
            }
        >
            <Head title="Notifikasi" />
            <div className="mb-4 flex justify-end">
                <button
                    className="btn-secondary"
                    onClick={() => router.post(route('notifications.read-all'))}
                >
                    Tandai semua dibaca
                </button>
            </div>
            <div className="space-y-2">
                {notifications.map((notification) => (
                    <div
                        key={notification.id}
                        className={`rounded-xl p-4 shadow-sm ring-1 ${notification.is_read ? 'bg-white ring-slate-200' : 'bg-indigo-50 ring-indigo-200'}`}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="font-semibold text-slate-800">
                                    {notification.title}
                                </p>
                                <p className="text-sm text-slate-600">
                                    {notification.message}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                    {notification.created_at}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                {notification.link_url && (
                                    <a
                                        href={notification.link_url}
                                        className="text-xs text-indigo-600"
                                    >
                                        Buka
                                    </a>
                                )}
                                {!notification.is_read && (
                                    <button
                                        className="text-xs text-slate-500"
                                        onClick={() =>
                                            router.post(
                                                route(
                                                    'notifications.read',
                                                    notification.id,
                                                ),
                                            )
                                        }
                                    >
                                        Tandai
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {notifications.length === 0 && (
                    <p className="rounded-xl bg-white p-5 text-sm text-slate-500">
                        Belum ada notifikasi.
                    </p>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
