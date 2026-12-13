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
import { usePagination } from '@/lib/usePagination';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    Check,
    CirclePlay,
    FileText,
    Pencil,
    Plus,
    Scissors,
    Trash2,
    TriangleAlert,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Employee = {
    id: number;
    full_name: string;
    nip?: string;
    employment_status?: string;
};
type Customer = {
    id: number;
    name: string;
    code?: string;
    pic_name?: string | null;
};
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

type ItemLine = { item_id: string; size: string; target_pcs: string };

/** Ambil bagian Y-m-d dari nilai tanggal server agar cocok untuk DatePicker. */
const toDateInput = (value?: string | null): string =>
    value ? String(value).slice(0, 10) : '';

const blankItemLine = (): ItemLine => ({
    item_id: '',
    size: 'M',
    target_pcs: '',
});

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

/** Label status kerja pegawai; dipakai sebagai meta opsi penjahit/mandor. */
const employmentStatusLabel: Record<string, string> = {
    TRAINING: 'Training',
    UJICOBA: 'Ujicoba',
    LANJUTAN: 'Lanjutan',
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
    const [clientErrors, setClientErrors] = useState<Record<string, string>>(
        {},
    );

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

    /**
     * Opsi penjahit/mandor memakai SearchableSelect: label nama pegawai,
     * deskripsi NIP, dan meta status kerja (data pegawai tidak memuat divisi).
     */
    const tailorOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Tanpa penjahit / mandor',
                description: 'Penanggung jawab bisa menyusul saat SPK dirilis',
            },
            ...employees.map((employee) => ({
                value: String(employee.id),
                label: employee.full_name,
                description: employee.nip
                    ? `NIP ${employee.nip}`
                    : 'NIP belum tercatat',
                meta:
                    employmentStatusLabel[employee.employment_status ?? ''] ??
                    employee.employment_status ??
                    'Status kerja —',
            })),
        ],
        [employees],
    );
    const customerOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Tanpa pelanggan',
                description: 'Produksi untuk stok gudang',
            },
            ...customers.map((customer) => ({
                value: String(customer.id),
                label: customer.name,
                description: customer.pic_name
                    ? `PIC ${customer.pic_name}`
                    : 'PIC belum dicatat',
                meta: customer.code,
            })),
        ],
        [customers],
    );
    const itemOptions: SearchableSelectOption[] = useMemo(
        () => [
            { value: '', label: 'Pilih SKU barang jadi' },
            ...items.map((item) => ({
                value: String(item.id),
                label: item.sku,
                description: item.name,
            })),
        ],
        [items],
    );
    const draftTotalTarget = form.data.items.reduce(
        (total, line) => total + (Number(line.target_pcs) || 0),
        0,
    );
    /** Lama produksi (hari) dari tanggal terbit sampai tenggat, bila tenggat valid. */
    const productionWindow = useMemo(() => {
        const { issued_date: issued, deadline_date: deadline } = form.data;

        if (!issued || !deadline || deadline < issued) return null;

        const start = new Date(`${issued}T00:00:00`).getTime();
        const end = new Date(`${deadline}T00:00:00`).getTime();

        return Math.max(0, Math.round((end - start) / 86400000));
    }, [form.data]);

    /** Error client (mengikuti aturan server) digabung dengan error server. */
    const fieldError = (key: string): string | undefined =>
        clientErrors[key] ??
        (form.errors as Record<string, string | undefined>)[key];
    const summaryErrors: Record<string, string | string[] | undefined> = {
        ...form.errors,
        ...clientErrors,
    };

    const closeSpkForm = () => {
        setSpkOpen(false);
        setEditingSpk(null);
        setClientErrors({});
        form.reset();
    };

    const openCreateSpk = () => {
        setEditingSpk(null);
        setClientErrors({});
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
        setClientErrors({});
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

    const updateItemLine = (index: number, patch: Partial<ItemLine>) => {
        form.setData(
            'items',
            form.data.items.map((row, position) =>
                position === index ? { ...row, ...patch } : row,
            ),
        );
        setClientErrors((current) => {
            const next = { ...current };

            Object.keys(patch).forEach((key) => {
                delete next[`items.${index}.${key}`];
            });

            return next;
        });
    };

    const addItemLine = () => {
        form.setData('items', [...form.data.items, blankItemLine()]);
    };

    const removeItemLine = (index: number) => {
        if (form.data.items.length <= 1) return;

        form.setData(
            'items',
            form.data.items.filter((_, position) => position !== index),
        );
        setClientErrors({});
    };

    /** Validasi client disamakan dengan aturan validasi server SPK. */
    const validateSpk = (): boolean => {
        const errors: Record<string, string> = {};
        const model = form.data.model_name.trim();

        if (!model) {
            errors.model_name = 'Isi nama model atau produk yang dikerjakan.';
        } else if (model.length > 150) {
            errors.model_name = 'Nama model maksimal 150 karakter.';
        }

        if (!form.data.issued_date) {
            errors.issued_date = 'Tentukan tanggal terbit SPK.';
        } else if (
            form.data.deadline_date &&
            form.data.deadline_date < form.data.issued_date
        ) {
            errors.deadline_date =
                'Tenggat tidak boleh sebelum tanggal terbit. Majukan tenggat atau mundurkan tanggal terbit.';
        }

        if (form.data.items.length === 0) {
            errors.items = 'Tambahkan minimal satu baris ukuran.';
        }

        form.data.items.forEach((line, index) => {
            if (!line.item_id) {
                errors[`items.${index}.item_id`] =
                    'Pilih SKU barang jadi yang akan dijahit.';
            }

            const size = line.size.trim();

            if (!size) {
                errors[`items.${index}.size`] =
                    'Isi ukuran, misalnya M, L, atau XL.';
            } else if (size.length > 10) {
                errors[`items.${index}.size`] = 'Ukuran maksimal 10 karakter.';
            }

            const target = Number(line.target_pcs);

            if (line.target_pcs.trim() === '') {
                errors[`items.${index}.target_pcs`] =
                    'Isi target pcs untuk ukuran ini.';
            } else if (!Number.isInteger(target) || target < 1) {
                errors[`items.${index}.target_pcs`] =
                    'Target minimal 1 pcs dan harus bilangan bulat.';
            }
        });

        if (form.data.standard_consumption_meter.trim() !== '') {
            const consumption = Number(form.data.standard_consumption_meter);

            if (!Number.isFinite(consumption) || consumption < 0.1) {
                errors.standard_consumption_meter =
                    'Konsumsi standar minimal 0,1 meter per pcs.';
            }
        }

        if (form.data.notes.length > 500) {
            errors.notes = 'Catatan maksimal 500 karakter.';
        }

        setClientErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.clearErrors();

        if (!validateSpk()) return;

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
                    size="form"
                    title={
                        editingSpk
                            ? `Ubah SPK ${editingSpk.number}`
                            : 'Form SPK Produksi'
                    }
                    description={
                        editingSpk
                            ? 'Perbarui model, jadwal, target ukuran, dan konsumsi kain selama SPK masih Draf.'
                            : 'Tetapkan model, penanggung jawab, jadwal, target ukuran, dan konsumsi kain.'
                    }
                    submitLabel={
                        editingSpk ? 'Simpan Perubahan SPK' : 'Terbitkan SPK'
                    }
                    processing={form.processing}
                    onClose={closeSpkForm}
                    onSubmit={submit}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <Scissors
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    {form.data.items.length} ukuran
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {draftTotalTarget} pcs target
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={
                        <span className="flex items-start gap-1.5">
                            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {editingSpk ? (
                                <span>
                                    SPK aktif:{' '}
                                    <strong className="t-strong">
                                        {editingSpk.number}
                                    </strong>{' '}
                                    · status{' '}
                                    <strong className="t-strong">
                                        {spkStatus[editingSpk.status]?.label ??
                                            editingSpk.status}
                                    </strong>
                                    . Hanya SPK Draf yang dapat diubah.
                                </span>
                            ) : (
                                <span>
                                    Nomor SPK dibuat otomatis saat disimpan ·
                                    status awal Draf.
                                </span>
                            )}
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={summaryErrors}
                            title="SPK belum dapat disimpan"
                            description="Perbaiki isian bertanda di bawah, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi, penanggung jawab dan catatan boleh dilewati."
                            steps={[
                                {
                                    title: 'Tentukan model & penanggung jawab',
                                    description:
                                        'Tulis model yang dikerjakan, lalu pilih penjahit/mandor dan pelanggan bila ada.',
                                },
                                {
                                    title: 'Atur jadwal produksi',
                                    description:
                                        'Tanggal terbit menjadi dasar nomor SPK; tenggat tidak boleh lebih awal.',
                                },
                                {
                                    title: 'Bagi target per ukuran',
                                    description:
                                        'Satu baris untuk satu SKU dan ukuran. Total pcs target dihitung otomatis.',
                                },
                                {
                                    title: 'Tentukan konsumsi & catatan',
                                    description:
                                        'Konsumsi standar dipakai menghitung variance kain setelah SPK ditutup.',
                                },
                            ]}
                            note="Nomor SPK dibuat server saat disimpan. Setelah SPK dirilis ke produksi, isinya tidak dapat diubah lagi."
                        />

                        <FormSection
                            step={1}
                            title="Model & Penanggung Jawab"
                            description="Tentukan model yang dikerjakan beserta penjahit/mandor dan pelanggannya."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Model / Produk"
                                    htmlFor="spk-model"
                                    required
                                    error={fieldError('model_name')}
                                    hint="Contoh: Kemeja PDH lengan panjang. Maksimal 150 karakter."
                                    className="md:col-span-7"
                                >
                                    <input
                                        id="spk-model"
                                        name="model_name"
                                        className="input"
                                        maxLength={150}
                                        placeholder="Contoh: Kemeja PDH Lengan Panjang"
                                        value={form.data.model_name}
                                        aria-invalid={Boolean(
                                            fieldError('model_name'),
                                        )}
                                        onChange={(event) => {
                                            form.setData(
                                                'model_name',
                                                event.target.value,
                                            );
                                            setClientErrors((current) => {
                                                const next = { ...current };
                                                delete next.model_name;

                                                return next;
                                            });
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Pelanggan"
                                    htmlFor="spk-customer"
                                    optional
                                    error={form.errors.customer_id}
                                    hint="Kosongkan bila produksi untuk stok gudang."
                                    className="md:col-span-5"
                                >
                                    <SearchableSelect
                                        id="spk-customer"
                                        value={form.data.customer_id}
                                        onChange={(value) =>
                                            form.setData('customer_id', value)
                                        }
                                        options={customerOptions}
                                        placeholder="Cari nama pelanggan…"
                                        searchPlaceholder="Cari nama, kode, atau PIC…"
                                        emptyMessage="Pelanggan tidak ditemukan"
                                        invalid={Boolean(
                                            form.errors.customer_id,
                                        )}
                                        describedBy={
                                            form.errors.customer_id
                                                ? 'spk-customer-error'
                                                : undefined
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Penjahit / Mandor"
                                    htmlFor="spk-tailor"
                                    optional
                                    error={form.errors.tailor_employee_id}
                                    hint="Diambil dari data pegawai aktif. Kosongkan bila belum ditentukan; penanggung jawab tetap bisa menyusul saat SPK dirilis."
                                    className="md:col-span-12"
                                >
                                    <SearchableSelect
                                        id="spk-tailor"
                                        value={form.data.tailor_employee_id}
                                        onChange={(value) =>
                                            form.setData(
                                                'tailor_employee_id',
                                                value,
                                            )
                                        }
                                        options={tailorOptions}
                                        placeholder="Cari penjahit atau mandor…"
                                        searchPlaceholder="Cari nama, NIP, atau status kerja…"
                                        emptyMessage="Pegawai tidak ditemukan"
                                        invalid={Boolean(
                                            form.errors.tailor_employee_id,
                                        )}
                                        describedBy={
                                            form.errors.tailor_employee_id
                                                ? 'spk-tailor-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Jadwal Produksi"
                            description="Tentukan kapan SPK terbit dan kapan seluruh target harus selesai."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-6">
                                    <div className="mb-1.5 flex items-center justify-between px-1">
                                        <p className="text-xs font-semibold">
                                            Tanggal Terbit{' '}
                                            <span
                                                className="text-[var(--brand)]"
                                                aria-hidden="true"
                                            >
                                                *
                                            </span>
                                        </p>
                                        <span className="t-muted text-[10px]">
                                            1 tanggal
                                        </span>
                                    </div>
                                    <DatePicker
                                        label="Tanggal Terbit SPK"
                                        value={form.data.issued_date}
                                        onChange={(value) => {
                                            form.setData('issued_date', value);
                                            setClientErrors((current) => {
                                                const next = { ...current };
                                                delete next.issued_date;
                                                delete next.deadline_date;

                                                return next;
                                            });
                                        }}
                                        fullWidth
                                        showLabel={false}
                                    />
                                    {fieldError('issued_date') ? (
                                        <p
                                            className="mt-1 text-[11px] font-medium"
                                            style={{ color: 'var(--bad)' }}
                                            role="alert"
                                        >
                                            {fieldError('issued_date')}
                                        </p>
                                    ) : (
                                        <p className="t-muted mt-1.5 px-1 text-[11px]">
                                            Menentukan nomor urut SPK pada
                                            periode berjalan.
                                        </p>
                                    )}
                                </div>

                                <div className="md:col-span-6">
                                    <div className="mb-1.5 flex items-center justify-between px-1">
                                        <p className="flex items-center gap-1.5 text-xs font-semibold">
                                            Tenggat Produksi
                                            <span className="chip chip-neutral text-[9px]">
                                                Opsional
                                            </span>
                                        </p>
                                        {productionWindow !== null ? (
                                            <span className="chip chip-brand text-[10px]">
                                                {productionWindow} hari
                                            </span>
                                        ) : (
                                            <span className="t-muted text-[10px]">
                                                Boleh dikosongkan
                                            </span>
                                        )}
                                    </div>
                                    <DatePicker
                                        label="Tenggat Produksi"
                                        value={form.data.deadline_date}
                                        min={form.data.issued_date || undefined}
                                        onChange={(value) => {
                                            form.setData(
                                                'deadline_date',
                                                value,
                                            );
                                            setClientErrors((current) => {
                                                const next = { ...current };
                                                delete next.deadline_date;

                                                return next;
                                            });
                                        }}
                                        fullWidth
                                        showLabel={false}
                                    />
                                    {fieldError('deadline_date') ? (
                                        <p
                                            className="mt-1 text-[11px] font-medium"
                                            style={{ color: 'var(--bad)' }}
                                            role="alert"
                                        >
                                            {fieldError('deadline_date')}
                                        </p>
                                    ) : (
                                        <p className="t-muted mt-1.5 px-1 text-[11px]">
                                            Tidak boleh sebelum tanggal terbit.
                                            Tanggal sebelum terbit dinonaktifkan
                                            di kalender.
                                        </p>
                                    )}
                                    {form.data.deadline_date ? (
                                        <button
                                            type="button"
                                            className="mt-1 px-1 text-[11px] font-semibold text-[var(--brand)] hover:underline"
                                            onClick={() =>
                                                form.setData(
                                                    'deadline_date',
                                                    '',
                                                )
                                            }
                                        >
                                            Kosongkan tenggat
                                        </button>
                                    ) : (
                                        <p className="t-muted mt-1 px-1 text-[11px] font-medium">
                                            Belum ditentukan — kalender mulai
                                            dari hari ini.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Target per Ukuran"
                            description="Satu baris untuk satu SKU dan ukuran. Total pcs dihitung otomatis."
                        >
                            <div className="space-y-2.5">
                                {form.data.items.map((line, index) => (
                                    <div
                                        key={index}
                                        className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                    >
                                        <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
                                            <span className="chip chip-neutral text-[10px]">
                                                Baris {index + 1}
                                            </span>
                                            <button
                                                type="button"
                                                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-[var(--bad-bg)] disabled:cursor-not-allowed disabled:opacity-40"
                                                style={{ color: 'var(--bad)' }}
                                                onClick={() =>
                                                    removeItemLine(index)
                                                }
                                                disabled={
                                                    form.data.items.length <= 1
                                                }
                                                aria-label={`Hapus baris ukuran ${index + 1}`}
                                            >
                                                <Trash2
                                                    className="h-3 w-3"
                                                    aria-hidden="true"
                                                />
                                                Hapus
                                            </button>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-12">
                                            <Field
                                                label="Barang jadi (SKU)"
                                                htmlFor={`spk-items-${index}-item`}
                                                required
                                                error={fieldError(
                                                    `items.${index}.item_id`,
                                                )}
                                                className="sm:col-span-5"
                                            >
                                                <SearchableSelect
                                                    id={`spk-items-${index}-item`}
                                                    value={line.item_id}
                                                    onChange={(value) =>
                                                        updateItemLine(index, {
                                                            item_id: value,
                                                        })
                                                    }
                                                    options={itemOptions}
                                                    placeholder="Cari SKU atau nama barang…"
                                                    searchPlaceholder="Cari SKU atau nama barang jadi…"
                                                    emptyMessage="Barang jadi tidak ditemukan"
                                                    invalid={Boolean(
                                                        fieldError(
                                                            `items.${index}.item_id`,
                                                        ),
                                                    )}
                                                    describedBy={
                                                        fieldError(
                                                            `items.${index}.item_id`,
                                                        )
                                                            ? `spk-items-${index}-item-error`
                                                            : undefined
                                                    }
                                                />
                                            </Field>

                                            <Field
                                                label="Ukuran"
                                                htmlFor={`spk-items-${index}-size`}
                                                required
                                                error={fieldError(
                                                    `items.${index}.size`,
                                                )}
                                                className="sm:col-span-3"
                                            >
                                                <input
                                                    id={`spk-items-${index}-size`}
                                                    className="input"
                                                    maxLength={10}
                                                    placeholder="M"
                                                    value={line.size}
                                                    aria-invalid={Boolean(
                                                        fieldError(
                                                            `items.${index}.size`,
                                                        ),
                                                    )}
                                                    onChange={(event) =>
                                                        updateItemLine(index, {
                                                            size: event.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </Field>

                                            <Field
                                                label="Target (pcs)"
                                                htmlFor={`spk-items-${index}-target`}
                                                required
                                                error={fieldError(
                                                    `items.${index}.target_pcs`,
                                                )}
                                                className="sm:col-span-4"
                                            >
                                                <input
                                                    id={`spk-items-${index}-target`}
                                                    className="input num"
                                                    type="number"
                                                    min={1}
                                                    step={1}
                                                    placeholder="0"
                                                    value={line.target_pcs}
                                                    aria-invalid={Boolean(
                                                        fieldError(
                                                            `items.${index}.target_pcs`,
                                                        ),
                                                    )}
                                                    onChange={(event) =>
                                                        updateItemLine(index, {
                                                            target_pcs:
                                                                event.target
                                                                    .value,
                                                        })
                                                    }
                                                />
                                            </Field>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {fieldError('items') && (
                                <p
                                    className="mt-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {fieldError('items')}
                                </p>
                            )}

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <button
                                    type="button"
                                    className="btn btn-soft btn-sm"
                                    onClick={addItemLine}
                                >
                                    <Plus
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                    />
                                    Tambah Ukuran
                                </button>
                                <span className="chip chip-brand">
                                    {form.data.items.length} ukuran ·{' '}
                                    {draftTotalTarget} pcs target
                                </span>
                            </div>
                            <p className="t-muted mt-2 px-1 text-[11px]">
                                Minimal satu baris ukuran. Total target menjadi
                                acuan pencatatan hasil jahit di halaman detail
                                SPK.
                            </p>
                        </FormSection>

                        <FormSection
                            step={4}
                            title="Konsumsi & Catatan"
                            description="Konsumsi standar dipakai menghitung variance kain, bukan memotong stok."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Konsumsi standar (m/pcs)"
                                    htmlFor="spk-consumption"
                                    optional
                                    error={fieldError(
                                        'standard_consumption_meter',
                                    )}
                                    hint="Kosongkan untuk memakai 2,5 m/pcs. Minimal 0,1 m/pcs."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="spk-consumption"
                                        className="input num"
                                        type="number"
                                        min={0.1}
                                        step={0.01}
                                        placeholder="2.5"
                                        value={
                                            form.data.standard_consumption_meter
                                        }
                                        aria-invalid={Boolean(
                                            fieldError(
                                                'standard_consumption_meter',
                                            ),
                                        )}
                                        onChange={(event) => {
                                            form.setData(
                                                'standard_consumption_meter',
                                                event.target.value,
                                            );
                                            setClientErrors((current) => {
                                                const next = { ...current };
                                                delete next.standard_consumption_meter;

                                                return next;
                                            });
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Catatan produksi"
                                    htmlFor="spk-notes"
                                    optional
                                    error={fieldError('notes')}
                                    hint={`${form.data.notes.length}/500 karakter. Contoh: kain lot A warna navy, bordir logo di dada kiri.`}
                                    className="md:col-span-8"
                                >
                                    <textarea
                                        id="spk-notes"
                                        rows={3}
                                        maxLength={500}
                                        className="input"
                                        placeholder="Instruksi khusus untuk penjahit atau mandor…"
                                        value={form.data.notes}
                                        onChange={(event) =>
                                            form.setData(
                                                'notes',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
