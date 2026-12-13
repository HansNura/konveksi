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
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah, rupiah } from '@/lib/format';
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
type Item = {
    id: number;
    sku: string;
    name: string;
    category?: { name: string } | null;
};

const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

function readableDate(value?: string): string {
    if (!value) return 'Belum dipilih';

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (!match) return value;

    return `${Number(match[3])} ${monthNames[Number(match[2]) - 1]} ${match[1]}`;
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
    const [formError, setFormError] = useState<string | null>(null);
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
        setFormError(null);
        form.reset();
    };

    const selectedItem = items.find(
        (item) => String(item.id) === form.data.item_id,
    );
    const modelLabel = selectedItem
        ? `${selectedItem.sku} · ${selectedItem.name}`
        : 'Semua model';

    const itemOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Semua model',
                description: 'Tarif berlaku untuk seluruh model barang',
            },
            ...items.map((item) => ({
                value: String(item.id),
                label: item.name,
                description: `SKU ${item.sku}`,
                group: item.category?.name ?? 'Tanpa kategori',
            })),
        ],
        [items],
    );

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.name.trim()) {
            setFormError(
                'Nama tarif wajib diisi, misalnya Jahit Kemeja Ukuran L.',
            );
            return;
        }

        if (!form.data.operation) {
            setFormError('Pilih operasi produksi terlebih dahulu.');
            return;
        }

        const rate = Number(form.data.rate_per_pcs);

        if (form.data.rate_per_pcs.trim() === '' || Number.isNaN(rate)) {
            setFormError('Tarif per pcs wajib diisi.');
            return;
        }

        if (rate <= 0) {
            setFormError(
                'Tarif per pcs harus lebih dari 0 agar upah borongan dapat dihitung.',
            );
            return;
        }

        const reject = Number(form.data.reject_deduction_rate);

        if (
            form.data.reject_deduction_rate.trim() === '' ||
            Number.isNaN(reject)
        ) {
            setFormError(
                'Potongan reject wajib diisi. Isi 0 bila tidak ada potongan.',
            );
            return;
        }

        if (reject < 0) {
            setFormError(
                'Potongan reject tidak boleh negatif. Isi 0 bila tidak ada potongan.',
            );
            return;
        }

        if (!form.data.effective_date) {
            setFormError('Tentukan tanggal efektif tarif.');
            return;
        }

        setFormError(null);

        if (editing) {
            form.put(route('piece-rates.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setEditing(null);
                    form.reset();
                    closeForm();
                },
            });
        } else {
            form.post(route('piece-rates.store'), {
                preserveScroll: true,
                onSuccess: () => {
                    form.reset('name', 'rate_per_pcs');
                    closeForm();
                },
            });
        }
    };

    const startEdit = (rate: Rate) => {
        setEditing(rate);
        setFormError(null);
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
        setFormError(null);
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
                    size="form"
                    title={
                        editing
                            ? 'Form Ubah Tarif Borongan'
                            : 'Form Tarif Borongan Baru'
                    }
                    description="Tetapkan tarif per potong untuk satu operasi, model, dan ukuran."
                    submitLabel={
                        editing ? 'Simpan Perubahan Tarif' : 'Simpan Tarif'
                    }
                    processing={form.processing}
                    onClose={closeForm}
                    onSubmit={submit}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <Coins className="h-4 w-4" />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Tarif / pcs
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {rupiah(
                                        Number(form.data.rate_per_pcs) || 0,
                                    )}
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-center gap-1.5">
                            <Coins className="h-3.5 w-3.5 shrink-0" />
                            Konteks tarif: {form.data.operation} · {modelLabel}{' '}
                            · Ukuran {form.data.size || 'semua'}
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        {formError && (
                            <FormErrorSummary
                                errors={[formError]}
                                title="Tarif belum dapat disimpan"
                            />
                        )}

                        <FormErrorSummary
                            errors={form.errors}
                            title="Periksa isian tarif borongan"
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi."
                            steps={[
                                {
                                    title: 'Tentukan nama, operasi & model',
                                    description:
                                        'Operasi dan model menentukan tarif mana yang dipakai saat mencatat hasil.',
                                },
                                {
                                    title: 'Tentukan ukuran & tarif',
                                    description:
                                        'Tarif per potong dipakai menghitung upah borongan pegawai.',
                                },
                                {
                                    title: 'Atur potongan reject',
                                    description:
                                        'Potongan dikurangkan untuk setiap pcs yang reject.',
                                },
                                {
                                    title: 'Tetapkan masa berlaku & status',
                                    description:
                                        'Hanya tarif aktif yang dihitung ke payroll borongan.',
                                },
                            ]}
                            note="Tarif disimpan per tanggal efektif. Tarif nonaktif tetap tersimpan sebagai riwayat tetapi tidak dipakai payroll."
                        />

                        <FormSection
                            step={1}
                            title="Operasi & Model"
                            description="Tentukan pekerjaan dan model yang memakai tarif ini."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-6">
                                    <Field
                                        label="Nama tarif"
                                        htmlFor="rate-name"
                                        required
                                        error={form.errors.name}
                                        hint="Nama ini dibaca mandor saat mencatat hasil kerja."
                                    >
                                        <input
                                            id="rate-name"
                                            className="input"
                                            placeholder="cth. Jahit Kemeja L"
                                            value={form.data.name}
                                            aria-invalid={!!form.errors.name}
                                            aria-describedby={
                                                form.errors.name
                                                    ? 'rate-name-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                                <div className="md:col-span-6">
                                    <Field
                                        label="Operasi"
                                        htmlFor="rate-operation"
                                        required
                                        error={form.errors.operation}
                                        hint="Potong, jahit, finishing, atau QC."
                                    >
                                        <select
                                            id="rate-operation"
                                            className="select"
                                            value={form.data.operation}
                                            aria-invalid={
                                                !!form.errors.operation
                                            }
                                            aria-describedby={
                                                form.errors.operation
                                                    ? 'rate-operation-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'operation',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {operations.map((operation) => (
                                                <option
                                                    key={operation}
                                                    value={operation}
                                                >
                                                    {operation}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                </div>
                                <div className="md:col-span-6">
                                    <Field
                                        label="Model barang"
                                        htmlFor="rate-item"
                                        optional
                                        error={form.errors.item_id}
                                        hint="Kosongkan bila tarif berlaku untuk semua model."
                                    >
                                        <SearchableSelect
                                            id="rate-item"
                                            value={form.data.item_id}
                                            onChange={(value) =>
                                                form.setData('item_id', value)
                                            }
                                            options={itemOptions}
                                            placeholder="Pilih model barang"
                                            searchPlaceholder="Cari nama atau SKU model…"
                                            emptyMessage="Model barang tidak ditemukan"
                                            invalid={!!form.errors.item_id}
                                            describedBy={
                                                form.errors.item_id
                                                    ? 'rate-item-error'
                                                    : undefined
                                            }
                                        />
                                    </Field>
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Ukuran & Tarif"
                            description="Tentukan ukuran yang dicakup dan tarif per potong."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-5">
                                    <Field
                                        label="Ukuran"
                                        htmlFor="rate-size"
                                        optional
                                        error={form.errors.size}
                                        hint="Contoh: S, M, L, XL. Kosongkan untuk semua ukuran."
                                    >
                                        <input
                                            id="rate-size"
                                            className="input uppercase"
                                            maxLength={10}
                                            placeholder="cth. L"
                                            value={form.data.size}
                                            aria-invalid={!!form.errors.size}
                                            aria-describedby={
                                                form.errors.size
                                                    ? 'rate-size-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'size',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                                <div className="md:col-span-7">
                                    <Field
                                        label="Tarif per pcs (Rp)"
                                        htmlFor="rate-per-pcs"
                                        required
                                        error={form.errors.rate_per_pcs}
                                        hint="Harus lebih dari 0. Upah borongan = tarif × jumlah pcs lolos QC."
                                    >
                                        <input
                                            id="rate-per-pcs"
                                            type="number"
                                            min="0"
                                            inputMode="numeric"
                                            className="input num"
                                            placeholder="cth. 7500"
                                            value={form.data.rate_per_pcs}
                                            aria-invalid={
                                                !!form.errors.rate_per_pcs
                                            }
                                            aria-describedby={
                                                form.errors.rate_per_pcs
                                                    ? 'rate-per-pcs-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'rate_per_pcs',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Potongan Reject"
                            description="Tentukan potongan untuk setiap pcs yang reject."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-7">
                                    <Field
                                        label="Potongan reject (Rp)"
                                        htmlFor="rate-reject"
                                        required
                                        error={
                                            form.errors.reject_deduction_rate
                                        }
                                        hint="Dipotong per pcs yang reject. Isi 0 bila tidak ada potongan."
                                    >
                                        <input
                                            id="rate-reject"
                                            type="number"
                                            min="0"
                                            inputMode="numeric"
                                            className="input num"
                                            placeholder="cth. 2500"
                                            value={
                                                form.data.reject_deduction_rate
                                            }
                                            aria-invalid={
                                                !!form.errors
                                                    .reject_deduction_rate
                                            }
                                            aria-describedby={
                                                form.errors
                                                    .reject_deduction_rate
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
                                <div className="md:col-span-5">
                                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                        <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                            Potongan per pcs reject
                                        </p>
                                        <p className="num t-strong mt-0.5 text-sm font-bold">
                                            {rupiah(
                                                Number(
                                                    form.data
                                                        .reject_deduction_rate,
                                                ) || 0,
                                            )}
                                        </p>
                                        <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                                            Tidak boleh negatif. Nilai ini
                                            mengurangi upah borongan saat ada
                                            reject.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={4}
                            title="Masa Berlaku & Status"
                            description="Tentukan kapan tarif dipakai dan apakah masih aktif."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-5">
                                    <Field
                                        label="Tanggal efektif"
                                        required
                                        error={form.errors.effective_date}
                                        hint="Format tampilan: 13 Des 2026."
                                    >
                                        <DatePicker
                                            label="Tanggal efektif tarif"
                                            value={form.data.effective_date}
                                            onChange={(value) =>
                                                form.setData(
                                                    'effective_date',
                                                    value,
                                                )
                                            }
                                            fullWidth
                                            showLabel={false}
                                        />
                                        <p className="t-muted mt-1.5 flex items-center justify-between px-1 text-[11px]">
                                            <span>Berlaku mulai:</span>
                                            <span className="num font-semibold">
                                                {readableDate(
                                                    form.data.effective_date,
                                                )}
                                            </span>
                                        </p>
                                    </Field>
                                </div>
                                <div className="md:col-span-7">
                                    <p className="label mb-1.5 flex items-center gap-1.5">
                                        <span>Status tarif</span>
                                        <span
                                            className="text-[var(--brand)]"
                                            aria-hidden="true"
                                        >
                                            *
                                        </span>
                                    </p>
                                    <label
                                        htmlFor="rate-active"
                                        className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 transition-colors hover:border-[var(--border-strong)]"
                                    >
                                        <input
                                            id="rate-active"
                                            type="checkbox"
                                            className="mt-0.5"
                                            checked={form.data.is_active}
                                            aria-invalid={
                                                !!form.errors.is_active
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'is_active',
                                                    e.target.checked,
                                                )
                                            }
                                        />
                                        <span className="min-w-0">
                                            <span className="t-strong block text-xs font-semibold">
                                                Tarif aktif
                                            </span>
                                            <span className="t-muted mt-0.5 block text-[11px] leading-relaxed">
                                                Hanya tarif aktif yang dipakai
                                                payroll borongan. Menonaktifkan
                                                tarif tidak menghapus riwayat
                                                upah yang sudah tercatat.
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
