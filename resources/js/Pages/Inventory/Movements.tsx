import ChartLine from '@/Components/ui/ChartLine';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    BookOpen,
    Download,
    History,
    Info,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type Category = { id: number; code: string; name: string };
type LedgerRow = {
    id: number;
    item: string;
    sku?: string | null;
    category?: string;
    warehouse: string;
    type: string;
    reference: string;
    qty_in: number;
    qty_out: number;
    balance_after?: number | null;
    notes?: string | null;
    created_at: string;
};

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

const ledgerTypeLabels: Record<string, string> = {
    IN: 'Masuk (IN)',
    OUT: 'Keluar (OUT)',
    VOID: 'Void',
    GOODS_RECEIPT: 'Penerimaan',
    TRANSFER_IN: 'Transfer masuk',
    TRANSFER_OUT: 'Transfer keluar',
    PRODUCTION_IN: 'Produksi masuk',
    PRODUCTION_OUT: 'Produksi keluar',
    OPNAME_ADJUSTMENT: 'Opname',
};

export default function InventoryMovements({
    categories,
    canVoid,
    ledger,
}: {
    categories: Category[];
    canVoid: boolean;
    ledger: LedgerRow[];
}) {
    const [voidRow, setVoidRow] = useState<LedgerRow | null>(null);
    const [voidReason, setVoidReason] = useState('');
    const [voidAttempted, setVoidAttempted] = useState(false);
    const [voiding, setVoiding] = useState(false);
    const [search, setSearch] = useState('');
    const [ledgerCategory, setLedgerCategory] = useState('');
    const [ledgerType, setLedgerType] = useState('');
    const [ledgerFrom, setLedgerFrom] = useState('');
    const [ledgerTo, setLedgerTo] = useState('');
    const debouncedSearch = useDebouncedValue(search);

    const categoryFilterOptions = useMemo(
        () => [
            { value: '', label: 'Semua kategori' },
            ...categories.map((category) => ({
                value: category.name,
                label: category.name,
                meta: category.code,
            })),
        ],
        [categories],
    );

    const filteredLedger = useMemo(() => {
        const needle = debouncedSearch.trim().toLowerCase();

        return ledger.filter((row) => {
            if (
                needle &&
                ![row.item, row.reference]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (ledgerCategory && row.category !== ledgerCategory) {
                return false;
            }
            if (ledgerType && row.type !== ledgerType) return false;
            if (ledgerFrom && row.created_at.slice(0, 10) < ledgerFrom) {
                return false;
            }
            if (ledgerTo && row.created_at.slice(0, 10) > ledgerTo) {
                return false;
            }

            return true;
        });
    }, [
        ledger,
        debouncedSearch,
        ledgerCategory,
        ledgerType,
        ledgerFrom,
        ledgerTo,
    ]);
    const ledgerPagination = usePagination(filteredLedger);
    const ledgerIn = filteredLedger.reduce(
        (total, row) => total + row.qty_in,
        0,
    );
    const ledgerOut = filteredLedger.reduce(
        (total, row) => total + row.qty_out,
        0,
    );
    const ledgerChart = Object.entries(
        filteredLedger.reduce<Record<string, { in: number; out: number }>>(
            (groups, row) => {
                const day = row.created_at.slice(0, 10);
                groups[day] ??= { in: 0, out: 0 };
                groups[day].in += row.qty_in;
                groups[day].out += row.qty_out;
                return groups;
            },
            {},
        ),
    )
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-7)
        .map(([day, value]) => ({
            label: day.slice(5),
            values: [
                { value: value.in, kind: 'brand' as const, name: 'Masuk' },
                { value: value.out, kind: 'ink' as const, name: 'Keluar' },
            ],
        }));

    const activeFilters = [
        search.trim(),
        ledgerCategory,
        ledgerType,
        ledgerFrom,
        ledgerTo,
    ].filter(Boolean).length;

    const ledgerChips: FilterChip[] = [];

    if (search.trim()) {
        ledgerChips.push({
            key: 'search',
            label: `Cari: “${search.trim()}”`,
            onClear: () => setSearch(''),
        });
    }
    if (ledgerCategory) {
        ledgerChips.push({
            key: 'category',
            label: `Kategori: ${ledgerCategory}`,
            onClear: () => setLedgerCategory(''),
        });
    }
    if (ledgerType) {
        ledgerChips.push({
            key: 'type',
            label: `Jenis: ${ledgerTypeLabels[ledgerType] ?? ledgerType}`,
            onClear: () => setLedgerType(''),
        });
    }
    if (ledgerFrom) {
        ledgerChips.push({
            key: 'from',
            label: `Dari: ${ledgerFrom}`,
            onClear: () => setLedgerFrom(''),
        });
    }
    if (ledgerTo) {
        ledgerChips.push({
            key: 'to',
            label: `Sampai: ${ledgerTo}`,
            onClear: () => setLedgerTo(''),
        });
    }

    const resetFilters = () => {
        setSearch('');
        setLedgerCategory('');
        setLedgerType('');
        setLedgerFrom('');
        setLedgerTo('');
    };

    const closeVoid = () => {
        setVoidRow(null);
        setVoidReason('');
        setVoidAttempted(false);
    };

    const openVoid = (row: LedgerRow) => {
        setVoidRow(row);
        setVoidReason('');
        setVoidAttempted(false);
    };

    const voidReasonMissing = voidReason.trim() === '';

    const submitVoid = () => {
        setVoidAttempted(true);

        if (!voidRow || voidReasonMissing) return;

        setVoiding(true);
        router.post(
            route('inventory.void', voidRow.id),
            { reason: voidReason.trim() },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => closeVoid(),
                onFinish: () => setVoiding(false),
            },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Mutasi Stok" />

            <PageHeader
                title="Mutasi Stok"
                subtitle="Jejak masuk-keluar stok dari penerimaan, transfer, produksi, dan opname."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Mutasi' }]}
                actions={
                    <a
                        href={route('inventory.export')}
                        className="btn btn-soft btn-sm"
                    >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Ekspor Ledger
                    </a>
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan inventori"
                    tabs={[
                        {
                            label: 'Stok',
                            href: route('inventory.index'),
                            active: !!route().current('inventory.index'),
                        },
                        {
                            label: 'Mutasi',
                            href: route('inventory.movements'),
                            active: !!route().current('inventory.movements'),
                        },
                        {
                            label: 'Transfer',
                            href: route('inventory.transfers'),
                            active: !!route().current('inventory.transfers'),
                        },
                    ]}
                />
            </div>

            <div className="flex flex-col gap-5">
                <KpiGrid columns={3}>
                    <StatCard
                        label="Mutasi difilter"
                        value={<CountUp value={filteredLedger.length} />}
                        icon={History}
                        tone="brand"
                        hint={`${ledger.length} mutasi terakhir`}
                    />
                    <StatCard
                        label="Qty masuk"
                        value={<CountUp value={ledgerIn} />}
                        icon={TrendingUp}
                        tone="ok"
                    />
                    <StatCard
                        label="Qty keluar"
                        value={<CountUp value={ledgerOut} />}
                        icon={TrendingDown}
                        tone="bad"
                    />
                </KpiGrid>

                {ledgerChart.length > 0 && (
                    <section className="card p-5 sm:p-6">
                        <SectionHeader
                            title="Mutasi 7 Hari"
                            description="Qty masuk dan keluar pada filter ledger aktif."
                        />
                        <ChartLine data={ledgerChart} height={170} />
                    </section>
                )}

                <FilterCard
                    title="Filter Mutasi"
                    description="Saring ledger mutasi berdasarkan barang, kategori, jenis, dan tanggal."
                    summary={`${filteredLedger.length} dari ${ledger.length} mutasi`}
                    chips={ledgerChips}
                    emptyText="Menampilkan semua mutasi terakhir."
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
                            value={search}
                            onChange={setSearch}
                            placeholder="Cari barang atau referensi…"
                        />
                        <label
                            className="sr-only"
                            htmlFor="ledger-category-filter"
                        >
                            Filter kategori barang
                        </label>
                        <SearchableSelect
                            id="ledger-category-filter"
                            value={ledgerCategory}
                            onChange={setLedgerCategory}
                            placeholder="Semua kategori"
                            searchPlaceholder="Cari kategori barang…"
                            emptyMessage="Kategori tidak ditemukan"
                            options={categoryFilterOptions}
                        />
                        <FilterSelect
                            label="Filter jenis mutasi"
                            value={ledgerType}
                            onChange={setLedgerType}
                            allLabel="Semua jenis"
                            options={Object.entries(ledgerTypeLabels).map(
                                ([value, label]) => ({ value, label }),
                            )}
                        />
                        <DateRangePicker
                            label="Rentang tanggal mutasi"
                            value={{ start: ledgerFrom, end: ledgerTo }}
                            onChange={({ start, end }) => {
                                setLedgerFrom(start);
                                setLedgerTo(end);
                            }}
                            fullWidth
                        />
                    </FilterBar>
                </FilterCard>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Mutasi Stok"
                        description={`${filteredLedger.length} mutasi · void membuat jurnal koreksi.`}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data" style={{ minWidth: 860 }}>
                            <thead>
                                <tr>
                                    <th scope="col">Waktu</th>
                                    <th scope="col">Item</th>
                                    <th scope="col">Gudang</th>
                                    <th scope="col">Tipe</th>
                                    <th scope="col">Ref</th>
                                    <th scope="col" className="text-right">
                                        Masuk
                                    </th>
                                    <th scope="col" className="text-right">
                                        Keluar
                                    </th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {ledgerPagination.paged.map((row) => (
                                    <tr key={row.id}>
                                        <td className="num t-muted whitespace-nowrap text-[11px]">
                                            {row.created_at}
                                        </td>
                                        <td className="t-strong whitespace-nowrap font-semibold">
                                            {row.item}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {row.warehouse}
                                        </td>
                                        <td>
                                            <span className="chip chip-neutral">
                                                {row.type}
                                            </span>
                                        </td>
                                        <td className="num t-muted whitespace-nowrap font-mono text-[11px]">
                                            {row.reference}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--ok)' }}
                                        >
                                            {row.qty_in > 0
                                                ? number(row.qty_in)
                                                : '—'}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            {row.qty_out > 0
                                                ? number(row.qty_out)
                                                : '—'}
                                        </td>
                                        <td className="whitespace-nowrap text-right">
                                            {canVoid &&
                                                row.type !==
                                                    'VOID_REVERSAL' && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-xs"
                                                        aria-label={`Void transaksi ${row.reference}`}
                                                        onClick={() =>
                                                            openVoid(row)
                                                        }
                                                    >
                                                        Void
                                                    </button>
                                                )}
                                        </td>
                                    </tr>
                                ))}
                                {filteredLedger.length === 0 && (
                                    <tr>
                                        <td colSpan={8}>
                                            <EmptyState
                                                icon={BookOpen}
                                                title="Ledger masih kosong"
                                                description="Mutasi stok dari penerimaan, transfer, dan produksi akan muncul di sini."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={ledgerPagination.page}
                        pageCount={ledgerPagination.pageCount}
                        total={ledgerPagination.total}
                        perPage={ledgerPagination.perPage}
                        start={ledgerPagination.start}
                        onPageChange={ledgerPagination.setPage}
                        onPerPageChange={ledgerPagination.setPerPage}
                        label="mutasi"
                    />
                </section>
            </div>

            <ConfirmDialog
                open={voidRow !== null}
                title="Void transaksi ledger?"
                description={
                    voidRow
                        ? `Transaksi ${voidRow.reference} akan dibalik dengan jurnal koreksi. Transaksi asli tetap tersimpan dan tidak dapat dihapus.`
                        : undefined
                }
                confirmLabel="Void Transaksi"
                tone="danger"
                processing={voiding}
                onConfirm={submitVoid}
                onClose={closeVoid}
            >
                {voidRow && (
                    <div className="subcard mb-3 p-3">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <p className="t-strong text-xs font-semibold">
                                Ringkasan transaksi
                            </p>
                            <span className="chip chip-neutral">
                                {ledgerTypeLabels[voidRow.type] ?? voidRow.type}
                            </span>
                        </div>

                        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] sm:grid-cols-3">
                            <div className="min-w-0">
                                <dt className="t-muted">SKU</dt>
                                <dd className="num t-strong truncate font-mono font-semibold">
                                    {voidRow.sku ?? '—'}
                                </dd>
                            </div>
                            <div className="col-span-2 min-w-0">
                                <dt className="t-muted">Barang</dt>
                                <dd className="t-strong truncate font-semibold">
                                    {voidRow.item}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Gudang</dt>
                                <dd className="truncate">
                                    {voidRow.warehouse}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Referensi</dt>
                                <dd className="num truncate font-mono">
                                    {voidRow.reference}
                                </dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="t-muted">Waktu</dt>
                                <dd className="num truncate">
                                    {voidRow.created_at}
                                </dd>
                            </div>
                        </dl>

                        <div className="mt-2 grid grid-cols-3 gap-2">
                            <div
                                className="rounded-xl border p-2 text-center"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <p className="t-muted text-[10px] font-semibold uppercase">
                                    Masuk
                                </p>
                                <p
                                    className="num text-sm font-bold"
                                    style={{ color: 'var(--ok)' }}
                                >
                                    {voidRow.qty_in > 0
                                        ? number(voidRow.qty_in)
                                        : '—'}
                                </p>
                            </div>
                            <div
                                className="rounded-xl border p-2 text-center"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <p className="t-muted text-[10px] font-semibold uppercase">
                                    Keluar
                                </p>
                                <p
                                    className="num text-sm font-bold"
                                    style={{ color: 'var(--bad)' }}
                                >
                                    {voidRow.qty_out > 0
                                        ? number(voidRow.qty_out)
                                        : '—'}
                                </p>
                            </div>
                            <div
                                className="rounded-xl border p-2 text-center"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <p className="t-muted text-[10px] font-semibold uppercase">
                                    Saldo
                                </p>
                                <p className="num t-strong text-sm font-bold">
                                    {voidRow.balance_after === null ||
                                    voidRow.balance_after === undefined
                                        ? '—'
                                        : number(voidRow.balance_after)}
                                </p>
                            </div>
                        </div>

                        {voidRow.notes && (
                            <p className="t-muted mt-2 text-[11px]">
                                Catatan: {voidRow.notes}
                            </p>
                        )}
                    </div>
                )}

                <Field
                    label="Alasan void"
                    htmlFor="void-reason"
                    required
                    hint="Alasan wajib diisi, maksimal 255 karakter, dan ikut tercatat di ledger."
                    error={
                        voidAttempted && voidReasonMissing
                            ? 'Alasan void wajib diisi agar koreksi mudah diaudit.'
                            : undefined
                    }
                >
                    <textarea
                        id="void-reason"
                        rows={3}
                        maxLength={255}
                        className="input"
                        value={voidReason}
                        onChange={(e) => setVoidReason(e.target.value)}
                        placeholder="cth. Salah input qty penerimaan"
                        aria-invalid={voidAttempted && voidReasonMissing}
                    />
                </Field>
                <p className="t-muted mt-1 flex items-center justify-between px-1 text-[11px]">
                    <span>
                        Contoh: salah input qty, barang rusak, atau salah
                        gudang.
                    </span>
                    <span className="num font-semibold">
                        {voidReason.length}/255
                    </span>
                </p>

                <p className="t-muted mt-3 flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                    <Info
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                        aria-hidden="true"
                    />
                    <span>
                        Void tidak menghapus transaksi. Sistem membuat jurnal
                        koreksi bernilai kebalikan, sehingga saldo kembali
                        seperti sebelum transaksi. Alasan, waktu, dan pengguna
                        yang melakukan void tercatat permanen di audit trail.
                    </span>
                </p>
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
