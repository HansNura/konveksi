import ChartBars from '@/Components/ui/ChartBars';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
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
import { compactRupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, useForm } from '@inertiajs/react';
import { BarChart3, Coins, Plus } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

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

type FormErrors = Record<string, string | undefined>;

// `is_active` sengaja tidak didaftarkan agar errornya tampil di banner
// (checkbox hanya punya aria-invalid, tanpa slot pesan).
const RATE_FIELDS = [
    'name',
    'operation',
    'item_id',
    'size',
    'effective_date',
    'rate_per_pcs',
    'reject_deduction_rate',
];

/**
 * Menampilkan error server yang belum dirender oleh Field, mis. key
 * `idempotency` atau pesan global lain.
 */
function UnseenErrors({
    errors,
    seen,
}: {
    errors: FormErrors;
    seen: string[];
}) {
    const rest = Object.entries(errors).filter(([key]) => !seen.includes(key));

    if (rest.length === 0) return null;

    return (
        <div
            className="mb-3 space-y-1 rounded-2xl border px-4 py-3 text-xs"
            style={{
                borderColor: 'color-mix(in srgb, var(--bad) 35%, transparent)',
                background: 'var(--bad-bg)',
                color: 'var(--bad)',
            }}
            role="alert"
        >
            {rest.map(([key, error]) => (
                <p key={key}>{error}</p>
            ))}
        </div>
    );
}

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
    const [query, setQuery] = useState('');
    const [operationFilter, setOperationFilter] = useState('');
    const [itemFilter, setItemFilter] = useState('');
    const [activeFilter, setActiveFilter] = useState('');

    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return rates.filter((rate) => {
            if (
                needle &&
                ![rate.name, rate.size]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (operationFilter && rate.operation !== operationFilter) {
                return false;
            }
            if (itemFilter && String(rate.item_id ?? '') !== itemFilter) {
                return false;
            }
            if (activeFilter === '1' && !rate.is_active) return false;
            if (activeFilter === '0' && rate.is_active) return false;

            return true;
        });
    }, [rates, debouncedQuery, operationFilter, itemFilter, activeFilter]);
    const pagination = usePagination(filtered);
    const activeCount = rates.filter((rate) => rate.is_active).length;
    const averageRate = rates.length
        ? rates.reduce((total, rate) => total + rate.rate_per_pcs, 0) /
          rates.length
        : 0;
    const chartData = operations.map((operation) => {
        const rows = rates.filter(
            (rate) => rate.operation === operation && rate.is_active,
        );
        const average = rows.length
            ? rows.reduce((total, rate) => total + rate.rate_per_pcs, 0) /
              rows.length
            : 0;

        return {
            label: operation,
            values: [{ value: average, kind: 'brand' as const }],
        };
    });
    const activeFilters = [
        query.trim(),
        operationFilter,
        itemFilter,
        activeFilter,
    ].filter(Boolean).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (operationFilter) {
        filterChips.push({
            key: 'operation',
            label: `Operasi: ${operationFilter}`,
            onClear: () => setOperationFilter(''),
        });
    }
    if (itemFilter) {
        const selectedItem = items.find(
            (item) => String(item.id) === itemFilter,
        );

        filterChips.push({
            key: 'item',
            label: `Model: ${
                selectedItem
                    ? `${selectedItem.sku} · ${selectedItem.name}`
                    : itemFilter
            }`,
            onClear: () => setItemFilter(''),
        });
    }
    if (activeFilter) {
        filterChips.push({
            key: 'active',
            label: `Status: ${activeFilter === '1' ? 'Aktif' : 'Nonaktif'}`,
            onClear: () => setActiveFilter(''),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setOperationFilter('');
        setItemFilter('');
        setActiveFilter('');
    };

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
                <KpiGrid>
                    <StatCard
                        label="Total tarif"
                        value={<CountUp value={rates.length} />}
                        icon={Coins}
                        tone="brand"
                    />
                    <StatCard
                        label="Tarif aktif"
                        value={<CountUp value={activeCount} />}
                        icon={Coins}
                        tone="ok"
                        hint={`${rates.length - activeCount} nonaktif`}
                    />
                    <StatCard
                        label="Rata-rata tarif"
                        value={
                            <CountUp
                                value={averageRate}
                                format={compactRupiah}
                            />
                        }
                        icon={Coins}
                        tone="info"
                    />
                    <StatCard
                        label="Operasi"
                        value={<CountUp value={operations.length} />}
                        icon={BarChart3}
                        tone="violet"
                    />
                </KpiGrid>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Rata-rata Tarif per Operasi"
                        description="Tarif aktif yang dipakai payroll borongan."
                    />
                    <ChartBars
                        data={chartData}
                        height={160}
                        format={compactRupiah}
                    />
                </section>

                <FilterCard
                    title="Filter Tarif Borongan"
                    description="Saring tarif berdasarkan operasi, model, dan status."
                    summary={`${filtered.length} dari ${rates.length} tarif`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh tarif borongan."
                >
                    <FilterBar
                        columns={4}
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
                            placeholder="Cari nama tarif / ukuran…"
                        />
                        <FilterSelect
                            label="Filter operasi"
                            value={operationFilter}
                            onChange={setOperationFilter}
                            allLabel="Semua operasi"
                            options={operations.map((operation) => ({
                                value: operation,
                                label: operation,
                            }))}
                        />
                        <FilterSelect
                            label="Filter model"
                            value={itemFilter}
                            onChange={setItemFilter}
                            allLabel="Semua model"
                            options={items.map((item) => ({
                                value: String(item.id),
                                label: `${item.sku} · ${item.name}`,
                            }))}
                        />
                        <FilterSelect
                            label="Filter status tarif"
                            value={activeFilter}
                            onChange={setActiveFilter}
                            allLabel="Semua status"
                            options={[
                                { value: '1', label: 'Aktif' },
                                { value: '0', label: 'Nonaktif' },
                            ]}
                        />
                    </FilterBar>
                </FilterCard>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Tarif"
                        description={`${filtered.length} dari ${rates.length} tarif borongan`}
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
                                {pagination.paged.map((rate) => (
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

                                {filtered.length === 0 && (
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
                    <TablePagination
                        page={pagination.page}
                        pageCount={pagination.pageCount}
                        total={pagination.total}
                        perPage={pagination.perPage}
                        start={pagination.start}
                        onPageChange={pagination.setPage}
                        onPerPageChange={pagination.setPerPage}
                        label="tarif"
                    />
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
                    <UnseenErrors errors={form.errors} seen={RATE_FIELDS} />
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
                            error={form.errors.effective_date}
                        >
                            <DatePicker
                                label="Tanggal efektif tarif"
                                value={form.data.effective_date}
                                onChange={(value) =>
                                    form.setData('effective_date', value)
                                }
                                fullWidth
                                showLabel={false}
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

                        <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                            <input
                                type="checkbox"
                                checked={form.data.is_active}
                                aria-invalid={!!form.errors.is_active}
                                onChange={(e) =>
                                    form.setData('is_active', e.target.checked)
                                }
                            />
                            Tarif aktif (hanya tarif aktif dipakai payroll
                            borongan)
                        </label>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
