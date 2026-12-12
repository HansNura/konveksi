import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { dateTime } from '@/lib/format';
import { Head, router } from '@inertiajs/react';
import { History, SlidersHorizontal } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Log = {
    id: number;
    created_at: string;
    user?: string;
    action: string;
    module: string;
    record_id?: string;
    ip_address?: string;
    old_values?: Record<string, unknown>;
    new_values?: Record<string, unknown>;
};

export default function AuditIndex({
    logs,
    filters,
    users,
}: {
    logs: Log[];
    filters: {
        module?: string;
        action?: string;
        date_from?: string;
        date_to?: string;
        user_id?: string;
    };
    users: { id: number; name: string }[];
}) {
    const [module, setModule] = useState(filters.module ?? '');
    const [action, setAction] = useState(filters.action ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
    const [dateTo, setDateTo] = useState(filters.date_to ?? '');
    const [userId, setUserId] = useState(filters.user_id ?? '');
    const [filtersOpen, setFiltersOpen] = useState<boolean>(() =>
        typeof window === 'undefined' ? true : window.innerWidth >= 768,
    );

    const activeFilters = [module, action, dateFrom, dateTo, userId].filter(
        Boolean,
    ).length;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            route('audit.index'),
            {
                module,
                action,
                date_from: dateFrom,
                date_to: dateTo,
                user_id: userId,
            },
            { preserveState: true },
        );
    };

    const exportParams = {
        module,
        action,
        date_from: dateFrom,
        date_to: dateTo,
        user_id: userId,
    };

    return (
        <AuthenticatedLayout>
            <Head title="Jejak Audit" />

            <PageHeader
                title="Jejak Audit"
                subtitle="Log append-only aktivitas pengguna."
                breadcrumb={[{ label: 'Audit' }, { label: 'Jejak Audit' }]}
                actions={
                    <>
                        <button
                            type="button"
                            className="btn btn-soft btn-sm md:hidden"
                            onClick={() => setFiltersOpen((open) => !open)}
                            aria-expanded={filtersOpen}
                            aria-controls="audit-filters"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Filter
                            {activeFilters > 0 && (
                                <span className="chip chip-brand">
                                    {activeFilters}
                                </span>
                            )}
                        </button>
                        <a
                            href={route('audit.export', exportParams)}
                            className="btn btn-soft btn-sm"
                            aria-label="Ekspor jejak audit ke CSV"
                        >
                            Ekspor CSV
                        </a>
                        <a
                            href={route('audit.export', {
                                ...exportParams,
                                format: 'xlsx',
                            })}
                            className="btn btn-soft btn-sm"
                            aria-label="Ekspor jejak audit ke XLSX"
                        >
                            Ekspor XLSX
                        </a>
                    </>
                }
            />

            <form
                id="audit-filters"
                onSubmit={submit}
                className={`card p-4 ${filtersOpen ? '' : 'hidden md:block'}`}
            >
                <SectionHeader
                    title="Filter Log"
                    description="Saring berdasarkan modul, aksi, rentang tanggal, atau pengguna."
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <Field
                        label="Modul"
                        htmlFor="audit-module"
                        hint="Contoh: PAYROLL"
                    >
                        <input
                            id="audit-module"
                            name="module"
                            className="input"
                            value={module}
                            onChange={(e) => setModule(e.target.value)}
                        />
                    </Field>

                    <Field
                        label="Aksi"
                        htmlFor="audit-action"
                        hint="Contoh: APPROVE"
                    >
                        <input
                            id="audit-action"
                            name="action"
                            className="input"
                            value={action}
                            onChange={(e) => setAction(e.target.value)}
                        />
                    </Field>

                    <Field label="Dari tanggal" htmlFor="audit-date-from">
                        <input
                            id="audit-date-from"
                            name="date_from"
                            className="input"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                    </Field>

                    <Field label="Sampai tanggal" htmlFor="audit-date-to">
                        <input
                            id="audit-date-to"
                            name="date_to"
                            className="input"
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                        />
                    </Field>

                    <Field label="User" htmlFor="audit-user">
                        <select
                            id="audit-user"
                            name="user_id"
                            className="select"
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                        >
                            <option value="">Semua user</option>
                            {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                        type="submit"
                        className="btn btn-soft btn-sm w-full sm:w-auto"
                    >
                        Terapkan Filter
                    </button>
                </div>
            </form>

            <section className="card p-5 sm:p-6">
                <SectionHeader
                    title="Log Aktivitas"
                    description={`${logs.length} baris terakhir sesuai filter`}
                />

                {logs.length === 0 ? (
                    <EmptyState
                        icon={History}
                        title="Belum ada log audit"
                        description="Ubah filter atau lakukan aktivitas yang tercatat untuk menghasilkan log."
                    />
                ) : (
                    <>
                        <p className="table-hint">
                            Geser ke samping untuk kolom lain →
                        </p>
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu</th>
                                        <th scope="col">User</th>
                                        <th scope="col">Aksi</th>
                                        <th scope="col">Modul</th>
                                        <th scope="col">Record</th>
                                        <th scope="col">IP</th>
                                        <th scope="col">Perubahan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map((log) => (
                                        <tr key={log.id}>
                                            <td
                                                className="num t-muted whitespace-nowrap"
                                                title={log.created_at}
                                            >
                                                {dateTime(log.created_at)}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {log.user ?? 'system'}
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {log.module}
                                            </td>
                                            <td className="num t-muted whitespace-nowrap">
                                                {log.record_id ?? '—'}
                                            </td>
                                            <td className="num t-muted whitespace-nowrap text-xs">
                                                {log.ip_address ?? '—'}
                                            </td>
                                            <td className="max-w-[260px]">
                                                {log.old_values ||
                                                log.new_values ? (
                                                    <details>
                                                        <summary className="t-brand cursor-pointer">
                                                            Lihat
                                                        </summary>
                                                        <pre className="t-muted mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[10px]">
                                                            {JSON.stringify(
                                                                {
                                                                    old: log.old_values,
                                                                    new: log.new_values,
                                                                },
                                                                null,
                                                                2,
                                                            )}
                                                        </pre>
                                                    </details>
                                                ) : (
                                                    <span className="t-muted">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </section>
        </AuthenticatedLayout>
    );
}
