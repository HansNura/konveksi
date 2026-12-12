import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { Head, Link, useForm } from '@inertiajs/react';
import { Plus, Scissors } from 'lucide-react';
import { FormEvent, useState } from 'react';

type Employee = { id: number; full_name: string };
type Customer = { id: number; name: string };
type Item = { id: number; sku: string; name: string };
type Spk = {
    id: number;
    number: string;
    model: string;
    tailor?: string;
    customer?: string;
    issued_date: string;
    deadline_date?: string;
    status: string;
    variance: number;
    items: {
        id: number;
        name?: string;
        size: string;
        target: number;
        good: number;
        reject: number;
    }[];
    materials_total: number;
    returns_total: number;
    good_total: number;
    reject_total: number;
};

const spkStatus: Record<string, { label: string; className: string }> = {
    DRAFT: { label: 'Draf', className: 'chip chip-neutral' },
    RELEASED: { label: 'Dirilis', className: 'chip chip-neutral' },
    IN_PROGRESS: { label: 'Berjalan', className: 'chip chip-warn' },
    COMPLETED: { label: 'Selesai', className: 'chip chip-ok' },
    CLOSED: { label: 'Ditutup', className: 'chip chip-ok' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
};

export default function ProductionIndex({
    spks,
    employees,
    customers,
    items,
    canCreate,
}: {
    spks: Spk[];
    employees: Employee[];
    customers: Customer[];
    items: Item[];
    canCreate: boolean;
}) {
    const [spkOpen, setSpkOpen] = useState(false);

    const form = useForm({
        model_name: '',
        tailor_employee_id: String(employees[0]?.id ?? ''),
        customer_id: '',
        issued_date: today(),
        deadline_date: '',
        items: [{ item_id: '', size: 'M', target_pcs: '' }],
    });

    const closeSpkForm = () => {
        setSpkOpen(false);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('spk.store'), {
            onSuccess: () => {
                setSpkOpen(false);
                form.setData('items', [
                    { item_id: '', size: 'M', target_pcs: '' },
                ]);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Produksi" />

            <PageHeader
                title="Produksi (SPK)"
                subtitle="Perintah kerja, hasil jahit, retur, dan rekonsiliasi kain."
                breadcrumb={[{ label: 'Produksi' }, { label: 'SPK' }]}
                actions={
                    canCreate && (
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={() => setSpkOpen(true)}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Buat SPK
                        </button>
                    )
                }
            />

            <div className="min-w-0 space-y-3">
                <SectionHeader
                    title="Daftar SPK"
                    description={`${spks.length} SPK tercatat · pilih kartu untuk membuka detail`}
                />

                {spks.map((spk) => {
                    const status = spkStatus[spk.status] ?? {
                        label: spk.status,
                        className: 'chip chip-neutral',
                    };

                    return (
                        <Link
                            key={spk.id}
                            href={route('spk.show', spk.id)}
                            className="card block p-4 transition hover:border-[var(--border-strong)]"
                            aria-label={`Buka SPK ${spk.number} — ${spk.model}`}
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="num t-muted font-mono text-xs">
                                        {spk.number}
                                    </p>
                                    <p className="t-strong font-semibold">
                                        {spk.model}
                                    </p>
                                    <p className="t-body text-sm">
                                        {spk.tailor ?? '-'} · tenggat{' '}
                                        {spk.deadline_date ?? '-'}
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    <span className={status.className}>
                                        {status.label}
                                    </span>
                                    {spk.variance !== 0 && (
                                        <span
                                            className="num text-xs font-medium"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            Varians {spk.variance}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="t-body mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                                <span className="num">
                                    Kain keluar: {spk.materials_total}
                                </span>
                                <span className="num">
                                    Retur: {spk.returns_total}
                                </span>
                                <span className="num">
                                    Good: {spk.good_total}
                                </span>
                                <span className="num">
                                    Reject: {spk.reject_total}
                                </span>
                            </div>
                        </Link>
                    );
                })}

                {spks.length === 0 && (
                    <section className="card p-5 sm:p-6">
                        <EmptyState
                            icon={Scissors}
                            title="Belum ada SPK"
                            description={
                                canCreate
                                    ? 'Terbitkan SPK pertama lewat tombol Buat SPK di kanan atas.'
                                    : 'Belum ada surat perintah kerja yang tercatat.'
                            }
                        />
                    </section>
                )}
            </div>

            {canCreate && (
                <FormDialog
                    open={spkOpen}
                    title="Terbitkan SPK"
                    description="Model, penjahit penanggung jawab, dan target per ukuran."
                    submitLabel="Terbitkan SPK"
                    processing={form.processing}
                    size="lg"
                    onClose={closeSpkForm}
                    onSubmit={submit}
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Model / Produk" htmlFor="model_name">
                            <input
                                id="model_name"
                                name="model_name"
                                className="input"
                                value={form.data.model_name}
                                onChange={(e) =>
                                    form.setData('model_name', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Penjahit / Mandor"
                            htmlFor="tailor_employee_id"
                        >
                            <select
                                id="tailor_employee_id"
                                name="tailor_employee_id"
                                className="select"
                                value={form.data.tailor_employee_id}
                                onChange={(e) =>
                                    form.setData(
                                        'tailor_employee_id',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="">Pilih penjahit/mandor</option>
                                {employees.map((employee) => (
                                    <option
                                        key={employee.id}
                                        value={employee.id}
                                    >
                                        {employee.full_name}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Pelanggan" htmlFor="customer_id">
                            <select
                                id="customer_id"
                                name="customer_id"
                                className="select"
                                value={form.data.customer_id}
                                onChange={(e) =>
                                    form.setData('customer_id', e.target.value)
                                }
                            >
                                <option value="">Tanpa pelanggan</option>
                                {customers.map((customer) => (
                                    <option
                                        key={customer.id}
                                        value={customer.id}
                                    >
                                        {customer.name}
                                    </option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Tanggal terbit" htmlFor="issued_date">
                            <input
                                id="issued_date"
                                name="issued_date"
                                type="date"
                                className="input"
                                value={form.data.issued_date}
                                onChange={(e) =>
                                    form.setData('issued_date', e.target.value)
                                }
                            />
                        </Field>

                        <Field label="Tenggat" htmlFor="deadline_date">
                            <input
                                id="deadline_date"
                                name="deadline_date"
                                type="date"
                                className="input"
                                value={form.data.deadline_date}
                                onChange={(e) =>
                                    form.setData(
                                        'deadline_date',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <div className="space-y-2 sm:col-span-2">
                            <p className="label mb-0">Target per ukuran</p>
                            {form.data.items.map((line, index) => (
                                <div
                                    key={index}
                                    className="subcard grid gap-3 p-3 sm:grid-cols-3"
                                >
                                    <Field
                                        label="Barang"
                                        htmlFor={`items-${index}-item_id`}
                                    >
                                        <select
                                            id={`items-${index}-item_id`}
                                            className="select"
                                            value={line.item_id}
                                            onChange={(e) => {
                                                const next =
                                                    form.data.items.map(
                                                        (row, i) =>
                                                            i === index
                                                                ? {
                                                                      ...row,
                                                                      item_id:
                                                                          e
                                                                              .target
                                                                              .value,
                                                                  }
                                                                : row,
                                                    );
                                                form.setData('items', next);
                                            }}
                                        >
                                            <option value="">Pilih SKU</option>
                                            {items.map((item) => (
                                                <option
                                                    key={item.id}
                                                    value={item.id}
                                                >
                                                    {item.sku}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    <Field
                                        label="Ukuran"
                                        htmlFor={`items-${index}-size`}
                                    >
                                        <input
                                            id={`items-${index}-size`}
                                            className="input"
                                            value={line.size}
                                            onChange={(e) => {
                                                const next =
                                                    form.data.items.map(
                                                        (row, i) =>
                                                            i === index
                                                                ? {
                                                                      ...row,
                                                                      size: e
                                                                          .target
                                                                          .value,
                                                                  }
                                                                : row,
                                                    );
                                                form.setData('items', next);
                                            }}
                                        />
                                    </Field>

                                    <Field
                                        label="Target (pcs)"
                                        htmlFor={`items-${index}-target_pcs`}
                                    >
                                        <input
                                            id={`items-${index}-target_pcs`}
                                            className="input num"
                                            type="number"
                                            value={line.target_pcs}
                                            onChange={(e) => {
                                                const next =
                                                    form.data.items.map(
                                                        (row, i) =>
                                                            i === index
                                                                ? {
                                                                      ...row,
                                                                      target_pcs:
                                                                          e
                                                                              .target
                                                                              .value,
                                                                  }
                                                                : row,
                                                    );
                                                form.setData('items', next);
                                            }}
                                        />
                                    </Field>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            className="btn btn-soft btn-sm sm:col-span-2"
                            onClick={() =>
                                form.setData('items', [
                                    ...form.data.items,
                                    { item_id: '', size: 'M', target_pcs: '' },
                                ])
                            }
                        >
                            + Tambah Ukuran
                        </button>
                    </div>

                    {Object.entries(form.errors).length > 0 && (
                        <div
                            className="mt-3 space-y-1"
                            role="alert"
                            aria-live="polite"
                        >
                            {Object.entries(form.errors).map(([key, error]) => (
                                <p
                                    key={key}
                                    className="text-xs"
                                    style={{ color: 'var(--bad)' }}
                                >
                                    {error}
                                </p>
                            ))}
                        </div>
                    )}
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
