import ChartBars from '@/Components/ui/ChartBars';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    Check,
    CirclePlay,
    Pencil,
    Plus,
    Scissors,
    TriangleAlert,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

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
    standard_consumption_meter: number;
    notes?: string | null;
    items: {
        id: number;
        item_id: number;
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

/** Ambil bagian Y-m-d dari nilai tanggal server agar cocok untuk <input type="date">. */
const toDateInput = (value?: string | null): string =>
    value ? String(value).slice(0, 10) : '';

const blankItemLine = () => ({ item_id: '', size: 'M', target_pcs: '' });

/** Nilai awal form create SPK; setData(blankSpkData()) dipakai saat membuka mode create. */
const blankSpkData = () => ({
    model_name: '',
    tailor_employee_id: '',
    customer_id: '',
    issued_date: today(),
    deadline_date: '',
    standard_consumption_meter: '2.5',
    notes: '',
    items: [blankItemLine()],
});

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
    const [editingSpk, setEditingSpk] = useState<Spk | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [tailorFilter, setTailorFilter] = useState('');
    const [varianceOnly, setVarianceOnly] = useState(false);

    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return spks.filter((spk) => {
            if (
                needle &&
                ![spk.number, spk.model, spk.tailor, spk.customer]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter && spk.status !== statusFilter) return false;
            if (tailorFilter && spk.tailor !== tailorFilter) return false;
            if (varianceOnly && spk.variance === 0) return false;

            return true;
        });
    }, [spks, debouncedQuery, statusFilter, tailorFilter, varianceOnly]);
    const pagination = usePagination(filtered);
    const runningCount = spks.filter((spk) =>
        ['RELEASED', 'IN_PROGRESS'].includes(spk.status),
    ).length;
    const completedCount = spks.filter((spk) =>
        ['COMPLETED', 'CLOSED'].includes(spk.status),
    ).length;
    const totalTarget = spks.reduce(
        (total, spk) =>
            total + spk.items.reduce((sum, item) => sum + item.target, 0),
        0,
    );
    const totalGood = spks.reduce((total, spk) => total + spk.good_total, 0);
    const totalReject = spks.reduce(
        (total, spk) => total + spk.reject_total,
        0,
    );
    const progress = totalTarget
        ? Math.round((totalGood / totalTarget) * 100)
        : 0;
    const rejectRate =
        totalGood + totalReject
            ? Math.round((totalReject / (totalGood + totalReject)) * 100)
            : 0;
    const chartData = [...spks]
        .slice(0, 6)
        .reverse()
        .map((spk) => ({
            label: spk.number.split('/').pop() ?? spk.number,
            values: [
                { value: spk.good_total, kind: 'brand' as const, name: 'Good' },
                {
                    value: spk.reject_total,
                    kind: 'ink' as const,
                    name: 'Reject',
                },
            ],
        }));
    const activeFilters = [
        query.trim(),
        statusFilter,
        tailorFilter,
        varianceOnly ? 'variance' : '',
    ].filter(Boolean).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${spkStatus[statusFilter]?.label ?? statusFilter}`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (tailorFilter) {
        filterChips.push({
            key: 'tailor',
            label: `Penjahit: ${tailorFilter}`,
            onClear: () => setTailorFilter(''),
        });
    }
    if (varianceOnly) {
        filterChips.push({
            key: 'variance-only',
            label: 'Hanya variance',
            onClear: () => setVarianceOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setTailorFilter('');
        setVarianceOnly(false);
    };

    const form = useForm(blankSpkData());

    const closeSpkForm = () => {
        setSpkOpen(false);
        setEditingSpk(null);
        form.reset();
    };

    const openCreateSpk = () => {
        setEditingSpk(null);
        form.setData(blankSpkData());
        form.clearErrors();
        setSpkOpen(true);
    };

    const openEditSpk = (spk: Spk) => {
        const tailor = employees.find(
            (employee) => employee.full_name === spk.tailor,
        );
        const customer = customers.find((row) => row.name === spk.customer);

        setEditingSpk(spk);
        form.setData({
            model_name: spk.model,
            tailor_employee_id: tailor ? String(tailor.id) : '',
            customer_id: customer ? String(customer.id) : '',
            issued_date: toDateInput(spk.issued_date),
            deadline_date: toDateInput(spk.deadline_date),
            standard_consumption_meter: String(
                spk.standard_consumption_meter ?? '2.5',
            ),
            notes: spk.notes ?? '',
            items:
                spk.items.length > 0
                    ? spk.items.map((item) => ({
                          item_id: String(item.item_id),
                          size: item.size,
                          target_pcs: String(item.target),
                      }))
                    : [blankItemLine()],
        });
        form.clearErrors();
        setSpkOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (editingSpk) {
            form.put(route('spk.update', editingSpk.id), {
                preserveScroll: true,
                onSuccess: () => closeSpkForm(),
            });
            return;
        }

        form.post(route('spk.store'), {
            onSuccess: () => closeSpkForm(),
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
                            onClick={openCreateSpk}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Buat SPK
                        </button>
                    )
                }
            />

            <div className="flex min-w-0 flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total SPK"
                        value={<CountUp value={spks.length} />}
                        icon={Scissors}
                        tone="brand"
                    />
                    <StatCard
                        label="Berjalan"
                        value={<CountUp value={runningCount} />}
                        icon={CirclePlay}
                        tone="warn"
                    />
                    <StatCard
                        label="Selesai"
                        value={<CountUp value={completedCount} />}
                        icon={Check}
                        tone="ok"
                    />
                    <StatCard
                        label="Progress / reject"
                        value={`${progress}%`}
                        icon={TriangleAlert}
                        tone="info"
                        hint={`Reject rate ${rejectRate}%`}
                    />
                </KpiGrid>

                {chartData.length > 0 && (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader
                            title="Good vs Reject"
                            description="Enam SPK terbaru."
                        />
                        <ChartBars data={chartData} height={180} />
                    </section>
                )}

                <FilterCard
                    title="Filter SPK"
                    description="Saring daftar SPK berdasarkan nomor, status, penjahit, dan variance. Pilih kartu untuk membuka detail."
                    summary={`${filtered.length} dari ${spks.length} SPK`}
                    chips={filterChips}
                    emptyText="Menampilkan semua surat perintah kerja yang tercatat."
                >
                    <FilterBar
                        columns={5}
                        action={
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={activeFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nomor, model, mandor…"
                        />
                        <FilterSelect
                            label="Filter status SPK"
                            value={statusFilter}
                            onChange={setStatusFilter}
                            allLabel="Semua status"
                            options={Object.entries(spkStatus).map(
                                ([value, meta]) => ({
                                    value,
                                    label: meta.label,
                                }),
                            )}
                        />
                        <FilterSelect
                            label="Filter penjahit"
                            value={tailorFilter}
                            onChange={setTailorFilter}
                            allLabel="Semua penjahit"
                            options={employees.map((employee) => ({
                                value: employee.full_name,
                                label: employee.full_name,
                            }))}
                        />
                        <label className="flex items-center gap-2 px-2 text-xs">
                            <input
                                type="checkbox"
                                checked={varianceOnly}
                                onChange={(event) =>
                                    setVarianceOnly(event.target.checked)
                                }
                            />
                            Hanya variance
                        </label>
                    </FilterBar>
                </FilterCard>

                {pagination.paged.map((spk) => {
                    const status = spkStatus[spk.status] ?? {
                        label: spk.status,
                        className: 'chip chip-neutral',
                    };
                    const editable = canCreate && spk.status === 'DRAFT';

                    return (
                        <article
                            key={spk.id}
                            className="card p-4 transition hover:border-[var(--border-strong)]"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <Link
                                    href={route('spk.show', spk.id)}
                                    className="min-w-0 flex-1"
                                    aria-label={`Buka SPK ${spk.number} — ${spk.model}`}
                                >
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
                                </Link>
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
                                    {editable && (
                                        <button
                                            type="button"
                                            className="btn btn-soft btn-xs"
                                            onClick={() => openEditSpk(spk)}
                                            aria-label={`Ubah SPK ${spk.number}`}
                                        >
                                            <Pencil
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                            Ubah
                                        </button>
                                    )}
                                </div>
                            </div>
                            <Link
                                href={route('spk.show', spk.id)}
                                className="t-body mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"
                                aria-label={`Lihat rincian SPK ${spk.number}`}
                            >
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
                            </Link>
                        </article>
                    );
                })}

                {filtered.length === 0 && (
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

                <TablePagination
                    page={pagination.page}
                    pageCount={pagination.pageCount}
                    total={pagination.total}
                    perPage={pagination.perPage}
                    start={pagination.start}
                    onPageChange={pagination.setPage}
                    onPerPageChange={pagination.setPerPage}
                    label="SPK"
                />
            </div>

            {canCreate && (
                <FormDialog
                    open={spkOpen}
                    title={
                        editingSpk
                            ? `Ubah SPK ${editingSpk.number}`
                            : 'Terbitkan SPK'
                    }
                    description={
                        editingSpk
                            ? 'Hanya SPK berstatus DRAFT yang dapat diubah. Nomor dan status SPK tidak berubah.'
                            : 'Model, penjahit penanggung jawab, dan target per ukuran.'
                    }
                    submitLabel={
                        editingSpk ? 'Simpan Perubahan' : 'Terbitkan SPK'
                    }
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

                        <Field
                            label="Konsumsi standar (m/pcs)"
                            htmlFor="standard_consumption_meter"
                            error={form.errors.standard_consumption_meter}
                            hint="Dipakai untuk variance dan nilai WIP."
                        >
                            <input
                                id="standard_consumption_meter"
                                type="number"
                                min={0.1}
                                step="0.01"
                                className="input num"
                                value={form.data.standard_consumption_meter}
                                onChange={(e) =>
                                    form.setData(
                                        'standard_consumption_meter',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Catatan"
                            htmlFor="spk_notes"
                            error={form.errors.notes}
                        >
                            <textarea
                                id="spk_notes"
                                rows={2}
                                className="input"
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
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
                                    blankItemLine(),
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
