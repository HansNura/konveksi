import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { rupiah } from '@/lib/format';
import { Head, router, useForm } from '@inertiajs/react';
import { Plus, Wallet } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Employee = { id: number; name: string; nip: string; base_salary: number };
type Advance = {
    id: number;
    employee: string;
    nip: string;
    principal: number;
    installment: number;
    outstanding: number;
    method: string;
    status: string;
    started_at: string;
};

const statusChip = (status: string) => {
    switch (status) {
        case 'ACTIVE':
            return 'chip-ok';
        case 'CANCELLED':
        case 'CANCELED':
            return 'chip-bad';
        case 'PAID':
        case 'LUNAS':
            return 'chip-brand';
        default:
            return 'chip-neutral';
    }
};

const statusLabel = (status: string) => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktif';
        case 'CANCELLED':
        case 'CANCELED':
            return 'Dibatalkan';
        case 'PAID':
            return 'Lunas';
        default:
            return status;
    }
};

export default function CashAdvancesIndex({
    advances,
    employees,
}: {
    advances: Advance[];
    employees: Employee[];
}) {
    const [cancelTarget, setCancelTarget] = useState<Advance | null>(null);
    const [cancelling, setCancelling] = useState(false);
    const [formOpen, setFormOpen] = useState(false);

    const form = useForm({
        employee_id: String(employees[0]?.id ?? ''),
        principal_amount: '',
        installment_amount: '',
        payment_method: 'CICIL',
        started_at: today(),
        note: '',
    });

    const closeForm = () => {
        setFormOpen(false);
        form.reset();
    };

    const openCreate = () => {
        form.reset();
        setFormOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('cash-advances.store'), {
            onSuccess: () => {
                form.reset('principal_amount', 'installment_amount', 'note');
                closeForm();
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Kasbon" />

            <PageHeader
                title="Kasbon"
                subtitle="Plafon 1x gaji pokok; cicilan maks 25%."
                breadcrumb={[{ label: 'SDM' }, { label: 'Kasbon' }]}
                actions={
                    <button
                        type="button"
                        className="btn btn-ink btn-sm"
                        onClick={openCreate}
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Tambah Kasbon
                    </button>
                }
            />

            <div className="flex flex-col gap-5">
                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Kasbon"
                        description={`${advances.length} kasbon tercatat`}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Pegawai</th>
                                    <th scope="col" className="text-right">
                                        Pokok
                                    </th>
                                    <th scope="col" className="text-right">
                                        Cicilan
                                    </th>
                                    <th scope="col" className="text-right">
                                        Sisa
                                    </th>
                                    <th scope="col">Metode</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {advances.map((advance) => (
                                    <tr key={advance.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {advance.employee}
                                            </p>
                                            <p className="t-muted font-mono text-[11px]">
                                                {advance.nip} ·{' '}
                                                {advance.started_at}
                                            </p>
                                        </td>
                                        <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                            {rupiah(advance.principal)}
                                        </td>
                                        <td className="num t-body whitespace-nowrap text-right">
                                            {rupiah(advance.installment)}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            {rupiah(advance.outstanding)}
                                        </td>
                                        <td>
                                            <span className="chip chip-neutral">
                                                {advance.method}
                                            </span>
                                        </td>
                                        <td>
                                            <span
                                                className={`chip ${statusChip(
                                                    advance.status,
                                                )}`}
                                            >
                                                {statusLabel(advance.status)}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            {advance.status === 'ACTIVE' && (
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    style={{
                                                        color: 'var(--bad)',
                                                    }}
                                                    onClick={() =>
                                                        setCancelTarget(advance)
                                                    }
                                                >
                                                    Batalkan
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {advances.length === 0 && (
                                    <tr>
                                        <td colSpan={7}>
                                            <EmptyState
                                                icon={Wallet}
                                                title="Belum ada kasbon"
                                                description="Kasbon pegawai yang dicatat akan muncul di sini lengkap dengan sisa cicilannya."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <FormDialog
                open={formOpen}
                title="Tambah Kasbon"
                description="Potongan otomatis dihitung saat payroll."
                submitLabel="Simpan Kasbon"
                processing={form.processing}
                size="md"
                onClose={closeForm}
                onSubmit={submit}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Pegawai"
                        htmlFor="employee_id"
                        error={form.errors.employee_id}
                        className="sm:col-span-2"
                    >
                        <select
                            id="employee_id"
                            className="select"
                            value={form.data.employee_id}
                            aria-invalid={!!form.errors.employee_id}
                            aria-describedby={
                                form.errors.employee_id
                                    ? 'employee_id-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('employee_id', e.target.value)
                            }
                        >
                            {employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name} ·{' '}
                                    {rupiah(employee.base_salary)}
                                </option>
                            ))}
                        </select>
                    </Field>

                    <Field
                        label="Pokok pinjaman (Rp)"
                        htmlFor="principal_amount"
                        error={form.errors.principal_amount}
                        className="sm:col-span-2"
                    >
                        <input
                            id="principal_amount"
                            type="number"
                            className="input num"
                            value={form.data.principal_amount}
                            aria-invalid={!!form.errors.principal_amount}
                            aria-describedby={
                                form.errors.principal_amount
                                    ? 'principal_amount-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('principal_amount', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Metode"
                        htmlFor="payment_method"
                        error={form.errors.payment_method}
                        className="sm:col-span-2"
                    >
                        <select
                            id="payment_method"
                            className="select"
                            value={form.data.payment_method}
                            aria-invalid={!!form.errors.payment_method}
                            aria-describedby={
                                form.errors.payment_method
                                    ? 'payment_method-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('payment_method', e.target.value)
                            }
                        >
                            <option value="CICIL">Cicil</option>
                            <option value="LUNAS">Lunas</option>
                        </select>
                    </Field>

                    {form.data.payment_method === 'CICIL' && (
                        <Field
                            label="Cicilan per periode (Rp)"
                            htmlFor="installment_amount"
                            error={form.errors.installment_amount}
                            hint="Maksimal 25% gaji pokok."
                            className="sm:col-span-2"
                        >
                            <input
                                id="installment_amount"
                                type="number"
                                className="input num"
                                value={form.data.installment_amount}
                                aria-invalid={!!form.errors.installment_amount}
                                aria-describedby={
                                    form.errors.installment_amount
                                        ? 'installment_amount-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData(
                                        'installment_amount',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    )}

                    <Field
                        label="Tanggal mulai"
                        htmlFor="started_at"
                        error={form.errors.started_at}
                        className="sm:col-span-2"
                    >
                        <input
                            id="started_at"
                            type="date"
                            className="input"
                            value={form.data.started_at}
                            aria-invalid={!!form.errors.started_at}
                            aria-describedby={
                                form.errors.started_at
                                    ? 'started_at-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('started_at', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Catatan"
                        htmlFor="note"
                        error={form.errors.note}
                        hint="Opsional."
                        className="sm:col-span-2"
                    >
                        <input
                            id="note"
                            className="input"
                            value={form.data.note}
                            aria-invalid={!!form.errors.note}
                            aria-describedby={
                                form.errors.note ? 'note-error' : undefined
                            }
                            onChange={(e) =>
                                form.setData('note', e.target.value)
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={!!cancelTarget}
                title="Batalkan kasbon ini?"
                description={
                    cancelTarget
                        ? `${cancelTarget.employee} · sisa ${rupiah(cancelTarget.outstanding)}`
                        : undefined
                }
                confirmLabel="Batalkan kasbon"
                tone="danger"
                processing={cancelling}
                onClose={() => {
                    if (!cancelling) setCancelTarget(null);
                }}
                onConfirm={() => {
                    if (!cancelTarget) return;
                    setCancelling(true);
                    router.post(
                        route('cash-advances.cancel', cancelTarget.id),
                        {},
                        {
                            preserveScroll: true,
                            onFinish: () => {
                                setCancelling(false);
                                setCancelTarget(null);
                            },
                        },
                    );
                }}
            />
        </AuthenticatedLayout>
    );
}
