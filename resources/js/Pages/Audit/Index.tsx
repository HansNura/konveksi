import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Log = {
    id: number;
    created_at: string;
    user?: string;
    action: string;
    module: string;
    record_id?: string;
    ip_address?: string;
};

export default function AuditIndex({
    logs,
    filters,
}: {
    logs: Log[];
    filters: { module?: string; action?: string };
}) {
    const [module, setModule] = useState(filters.module ?? '');
    const [action, setAction] = useState(filters.action ?? '');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            route('audit.index'),
            { module, action },
            { preserveState: true },
        );
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Audit Trail
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Log append-only aktivitas pengguna.
                    </p>
                </div>
            }
        >
            <Head title="Audit Trail" />

            <form
                onSubmit={submit}
                className="mb-4 flex flex-wrap gap-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
            >
                <input
                    className="input max-w-[200px]"
                    placeholder="Modul (PAYROLL)"
                    value={module}
                    onChange={(e) => setModule(e.target.value)}
                />
                <input
                    className="input max-w-[200px]"
                    placeholder="Aksi (APPROVE)"
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                />
                <button className="btn-secondary">Filter</button>
                <a
                    href={route('audit.export', { module, action })}
                    className="btn-primary"
                >
                    Ekspor CSV
                </a>
            </form>

            <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">Waktu</th>
                            <th className="px-4 py-3">User</th>
                            <th className="px-4 py-3">Aksi</th>
                            <th className="px-4 py-3">Modul</th>
                            <th className="px-4 py-3">Record</th>
                            <th className="px-4 py-3">IP</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {logs.map((log) => (
                            <tr key={log.id}>
                                <td className="px-4 py-3 font-mono text-xs">
                                    {log.created_at}
                                </td>
                                <td className="px-4 py-3">
                                    {log.user ?? 'system'}
                                </td>
                                <td className="px-4 py-3">
                                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">
                                        {log.action}
                                    </span>
                                </td>
                                <td className="px-4 py-3">{log.module}</td>
                                <td className="px-4 py-3 font-mono text-xs">
                                    {log.record_id}
                                </td>
                                <td className="px-4 py-3 text-xs">
                                    {log.ip_address}
                                </td>
                            </tr>
                        ))}
                        {logs.length === 0 && (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-4 py-8 text-center text-slate-500"
                                >
                                    Belum ada log audit.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </AuthenticatedLayout>
    );
}
