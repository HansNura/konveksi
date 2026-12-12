import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import TablePagination from '@/Components/ui/TablePagination';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { shortDate } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { Clock, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Log = {
    id: number;
    employee?: string;
    nip?: string;
    log_date: string;
    overtime_hours: number;
    overtime_status: string;
    overtime_note?: string;
    is_locked: boolean;
};

const statusMap: Record<string, { label: string; className: string }> = {
    PROPOSED: { label: 'Menunggu', className: 'chip chip-warn' },
    APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
    REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
};

const presensiTabs = () => [
    {
        label: 'Harian',
        href: route('attendance.index'),
        active: !!route().current('attendance.index'),
    },
    {
        label: 'Impor',
        href: route('attendance.import'),
        active: !!route().current('attendance.import'),
    },
    {
        label: 'Lembur',
        href: route('attendance.overtime.index'),
        active: !!route().current('attendance.overtime.*'),
    },
];

export default function AttendanceOvertime({
    logs,
    canPropose,
    canApprove,
}: {
    logs: Log[];
    canPropose: boolean;
    canApprove: boolean;
}) {
    const [selected, setSelected] = useState<Log | null>(null);
    const [confirm, setConfirm] = useState<{
        log: Log;
        decision: 'APPROVED' | 'REJECTED';
    } | null>(null);
    const [deciding, setDeciding] = useState(false);
    const [overtimeOpen, setOvertimeOpen] = useState(false);
    const form = useForm({ overtime_hours: '', overtime_note: '' });
    const pagination = usePagination(logs);

    const closeOvertime = () => {
        setOvertimeOpen(false);
        setSelected(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!selected) return;

        form.post(route('attendance.overtime.propose', selected.id), {
            preserveScroll: true,
            onSuccess: () => {
                setOvertimeOpen(false);
                setSelected(null);
                form.reset();
            },
        });
    };

    const decide = () => {
        if (!confirm) return;

        setDeciding(true);
        router.post(
            route('attendance.overtime.approve', confirm.log.id),
            { decision: confirm.decision },
            {
                preserveScroll: true,
                onSuccess: () => setConfirm(null),
                onFinish: () => setDeciding(false),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Lembur" />

            <PageHeader
                title="Lembur"
                subtitle="Usulan Mandor dan verifikasi Admin Absensi."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Presensi' },
                    { label: 'Lembur' },
                ]}
            />

            <PageTabs ariaLabel="Tampilan presensi" tabs={presensiTabs()} />

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Usulan Lembur
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            {logs.length} baris pada periode ini
                        </p>
                    </div>
                    <span className="chip chip-violet">Bulan berjalan</span>
                </div>

                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th scope="col">Tanggal</th>
                                <th scope="col">Pegawai</th>
                                <th scope="col">Jam</th>
                                <th scope="col">Status</th>
                                <th scope="col" className="text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.paged.map((log) => {
                                const status = statusMap[
                                    log.overtime_status
                                ] ?? {
                                    label: log.overtime_status,
                                    className: 'chip chip-neutral',
                                };
                                return (
                                    <tr key={log.id}>
                                        <td className="num t-muted whitespace-nowrap">
                                            {shortDate(log.log_date)}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            <span className="t-strong block font-semibold">
                                                {log.employee}
                                            </span>
                                            <span className="t-muted num block text-[11px]">
                                                {log.nip}
                                            </span>
                                        </td>
                                        <td className="num t-strong whitespace-nowrap font-semibold">
                                            {log.overtime_hours} j
                                        </td>
                                        <td>
                                            <span className={status.className}>
                                                {status.label}
                                            </span>
                                            {log.overtime_note && (
                                                <p className="t-muted mt-1 text-[11px]">
                                                    {log.overtime_note}
                                                </p>
                                            )}
                                        </td>
                                        <td className="text-right">
                                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                                                {canPropose &&
                                                    !log.is_locked && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-soft btn-xs"
                                                            onClick={() => {
                                                                setSelected(
                                                                    log,
                                                                );
                                                                form.setData(
                                                                    'overtime_hours',
                                                                    String(
                                                                        log.overtime_hours ||
                                                                            1,
                                                                    ),
                                                                );
                                                                setOvertimeOpen(
                                                                    true,
                                                                );
                                                            }}
                                                        >
                                                            <Plus className="h-3 w-3" />
                                                            Usul
                                                        </button>
                                                    )}
                                                {canApprove &&
                                                    log.overtime_status ===
                                                        'PROPOSED' && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="btn btn-ink btn-xs"
                                                                onClick={() =>
                                                                    setConfirm({
                                                                        log,
                                                                        decision:
                                                                            'APPROVED',
                                                                    })
                                                                }
                                                            >
                                                                Setujui
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn btn-danger btn-xs"
                                                                onClick={() =>
                                                                    setConfirm({
                                                                        log,
                                                                        decision:
                                                                            'REJECTED',
                                                                    })
                                                                }
                                                            >
                                                                Tolak
                                                            </button>
                                                        </>
                                                    )}
                                                {Boolean(log.is_locked) && (
                                                    <span className="chip chip-neutral">
                                                        Terkunci
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {logs.length === 0 && (
                                <tr>
                                    <td colSpan={5}>
                                        <EmptyState
                                            icon={Clock}
                                            title="Belum ada data lembur"
                                            description="Usulan lembur bulan ini belum tercatat."
                                        />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <TablePagination
                    page={pagination.page}
                    pageCount={pagination.pageCount}
                    total={pagination.total}
                    perPage={pagination.perPage}
                    start={pagination.start}
                    onPageChange={pagination.setPage}
                    onPerPageChange={pagination.setPerPage}
                />
            </section>

            <FormDialog
                open={overtimeOpen}
                title="Usul Lembur"
                description={
                    selected
                        ? `${selected.employee ?? 'Pegawai'} · ${shortDate(selected.log_date)}`
                        : undefined
                }
                submitLabel="Kirim Usulan"
                processing={form.processing}
                size="sm"
                onClose={closeOvertime}
                onSubmit={submit}
            >
                <div className="space-y-3">
                    <Field
                        label="Jam lembur"
                        htmlFor="overtime-hours"
                        error={form.errors.overtime_hours}
                    >
                        <input
                            id="overtime-hours"
                            className="input"
                            type="number"
                            step="0.25"
                            min="0.25"
                            max="12"
                            value={form.data.overtime_hours}
                            onChange={(event) =>
                                form.setData(
                                    'overtime_hours',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Catatan"
                        htmlFor="overtime-note"
                        error={form.errors.overtime_note}
                    >
                        <input
                            id="overtime-note"
                            className="input"
                            placeholder="Contoh: penyelesaian target"
                            value={form.data.overtime_note}
                            onChange={(event) =>
                                form.setData(
                                    'overtime_note',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>
                </div>

                {Object.entries(form.errors).map(([key, error]) => (
                    <p
                        key={key}
                        className="mt-1 text-xs"
                        style={{ color: 'var(--bad)' }}
                        role="alert"
                    >
                        {error}
                    </p>
                ))}
            </FormDialog>

            <ConfirmDialog
                open={confirm !== null}
                title={
                    confirm?.decision === 'APPROVED'
                        ? 'Setujui usulan lembur?'
                        : 'Tolak usulan lembur?'
                }
                description={
                    confirm
                        ? `${confirm.log.employee ?? 'Pegawai'} · ${shortDate(confirm.log.log_date)} · ${confirm.log.overtime_hours} jam`
                        : undefined
                }
                confirmLabel={
                    confirm?.decision === 'APPROVED'
                        ? 'Setujui Lembur'
                        : 'Tolak Lembur'
                }
                tone="danger"
                processing={deciding}
                onConfirm={decide}
                onClose={() => {
                    if (!deciding) setConfirm(null);
                }}
            />
        </AuthenticatedLayout>
    );
}
