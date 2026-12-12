import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, useForm } from '@inertiajs/react';
import { Coins, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Rate = {
    id: number;
    name: string;
    operation: string;
    item_id?: number;
    size?: string;
    rate_per_pcs: number;
    reject_deduction_rate: number;
    effective_date: string;
    is_active: boolean;
};
type Item = { id: number; sku: string; name: string };

export default function PieceRatesIndex({
    rates,
    items,
    operations,
    canManage,
}: {
    rates: Rate[];
    items: Item[];
    operations: string[];
    canManage: boolean;
}) {
    const [editing, setEditing] = useState<Rate | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const form = useForm({
        name: '',
        operation: operations[0] ?? 'JAHIT',
        item_id: '',
        size: '',
        rate_per_pcs: '',
        reject_deduction_rate: '0',
        effective_date: today(),
        is_active: true,
    });

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (editing) {
            form.put(route('piece-rates.update', editing.id), {
                onSuccess: () => {
                    setEditing(null);
                    form.reset();
                    closeForm();
                },
            });
        } else {
            form.post(route('piece-rates.store'), {
                onSuccess: () => {
                    form.reset('name', 'rate_per_pcs');
                    closeForm();
                },
            });
        }
    };

    const startEdit = (rate: Rate) => {
        setEditing(rate);
        form.setData({
            name: rate.name,
            operation: rate.operation,
            item_id: String(rate.item_id ?? ''),
            size: rate.size ?? '',
            rate_per_pcs: String(rate.rate_per_pcs),
            reject_deduction_rate: String(rate.reject_deduction_rate),
            effective_date: rate.effective_date,
            is_active: rate.is_active,
        });
        setFormOpen(true);
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setFormOpen(true);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Tarif Borongan" />

            <PageHeader
                title="Tarif Borongan"
                subtitle="Tarif per operasi, model, dan ukuran."
                breadcrumb={[{ label: 'SDM' }, { label: 'Tarif Borongan' }]}
                actions={
                    canManage ? (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreate}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tarif Baru
                        </button>
                    ) : undefined
                }
            />

            <div className="flex flex-col gap-5">
                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Tarif"
                        description={`${rates.length} tarif borongan`}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Nama</th>
                                    <th scope="col">Operasi</th>
                                    <th scope="col" className="text-right">
                                        Tarif
                                    </th>
                                    <th scope="col" className="text-right">
                                        Reject
                                    </th>
                                    <th scope="col">Efektif</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rates.map((rate) => (
                                    <tr key={rate.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {rate.name}
                                            </p>
                                            <span className="t-muted text-[11px]">
                                                {rate.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                                {rate.size
                                                    ? ` · Ukuran ${rate.size}`
                                                    : ''}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="chip chip-neutral">
                                                {rate.operation}
                                            </span>
                                        </td>
                                        <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                            Rp{' '}
                                            {Number(
                                                rate.rate_per_pcs,
                                            ).toLocaleString('id-ID')}
                                        </td>
                                        <td className="num t-body whitespace-nowrap text-right">
                                            Rp{' '}
                                            {Number(
                                                rate.reject_deduction_rate,
                                            ).toLocaleString('id-ID')}
                                        </td>
                                        <td className="t-body whitespace-nowrap">
                                            {rate.effective_date}
                                        </td>
                                        <td className="text-right">
                                            {canManage && (
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        startEdit(rate)
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {rates.length === 0 && (
                                    <tr>
                                        <td colSpan={6}>
                                            <EmptyState
                                                icon={Coins}
                                                title="Belum ada tarif borongan"
                                                description="Tambahkan tarif per operasi agar upah borongan dapat dihitung otomatis."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {canManage && (
                <FormDialog
                    open={formOpen}
                    title={editing ? 'Ubah Tarif' : 'Tambah Tarif'}
                    description="Tarif per potong untuk satu operasi produksi."
                    submitLabel={editing ? 'Simpan perubahan' : 'Simpan'}
                    processing={form.processing}
                    size="lg"
                    onClose={closeForm}
                    onSubmit={submit}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Nama Tarif"
                            htmlFor="rate-name"
                            error={form.errors.name}
                            className="sm:col-span-2"
                        >
                            <input
                                id="rate-name"
                                className="input"
                                value={form.data.name}
                                aria-invalid={!!form.errors.name}
                                aria-describedby={
                                    form.errors.name
                                        ? 'rate-name-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Operasi"
                            htmlFor="rate-operation"
                            error={form.errors.operation}
                            className="sm:col-span-2"
                        >
                            <select
                                id="rate-operation"
                                className="select"
                                value={form.data.operation}
                                aria-invalid={!!form.errors.operation}
                                aria-describedby={
                                    form.errors.operation
                                        ? 'rate-operation-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData('operation', e.target.value)
                                }
                            >
                                {operations.map((operation) => (
                                    <option key={operation} value={operation}>
                                        {operation}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field
                            label="Model"
                            htmlFor="rate-item"
                            error={form.errors.item_id}
                            hint="Kosongkan untuk semua model."
                            className="sm:col-span-2"
                        >
                            <select
                                id="rate-item"
                                className="select"
                                value={form.data.item_id}
                                aria-invalid={!!form.errors.item_id}
                                aria-describedby={
                                    form.errors.item_id
                                        ? 'rate-item-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData('item_id', e.target.value)
                                }
                            >
                                <option value="">Semua model</option>
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.sku} · {item.name}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field
                            label="Ukuran"
                            htmlFor="rate-size"
                            error={form.errors.size}
                            hint="Opsional, mis. S / M / L."
                        >
                            <input
                                id="rate-size"
                                className="input"
                                value={form.data.size}
                                aria-invalid={!!form.errors.size}
                                aria-describedby={
                                    form.errors.size
                                        ? 'rate-size-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData('size', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Efektif"
                            htmlFor="rate-effective-date"
                            error={form.errors.effective_date}
                        >
                            <input
                                id="rate-effective-date"
                                type="date"
                                className="input"
                                value={form.data.effective_date}
                                aria-invalid={!!form.errors.effective_date}
                                aria-describedby={
                                    form.errors.effective_date
                                        ? 'rate-effective-date-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData(
                                        'effective_date',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Tarif per pcs (Rp)"
                            htmlFor="rate-per-pcs"
                            error={form.errors.rate_per_pcs}
                        >
                            <input
                                id="rate-per-pcs"
                                type="number"
                                className="input num"
                                value={form.data.rate_per_pcs}
                                aria-invalid={!!form.errors.rate_per_pcs}
                                aria-describedby={
                                    form.errors.rate_per_pcs
                                        ? 'rate-per-pcs-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData('rate_per_pcs', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Potongan reject (Rp)"
                            htmlFor="rate-reject"
                            error={form.errors.reject_deduction_rate}
                            hint="Dipotong per pcs yang reject."
                        >
                            <input
                                id="rate-reject"
                                type="number"
                                className="input num"
                                value={form.data.reject_deduction_rate}
                                aria-invalid={
                                    !!form.errors.reject_deduction_rate
                                }
                                aria-describedby={
                                    form.errors.reject_deduction_rate
                                        ? 'rate-reject-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData(
                                        'reject_deduction_rate',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
