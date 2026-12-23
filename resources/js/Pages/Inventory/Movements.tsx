import ActionMenu from '@/Components/ui/ActionMenu';
import ChartCard from '@/Components/ui/ChartCard';
import ChartLine from '@/Components/ui/ChartLine';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DateRangePicker from '@/Components/ui/DateRangePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import KpiGrid from '@/Components/ui/KpiGrid';
import MonthPicker from '@/Components/ui/MonthPicker';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import PdfPreviewDialog from '@/Components/ui/PdfPreviewDialog';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePagination } from '@/lib/usePagination';
import { Head, router } from '@inertiajs/react';
import {
    BookOpen,
    Download,
    Eye,
    History,
    Info,
    Printer,
    TrendingDown,
    TrendingUp,
    Undo2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import MutationDetailDrawer, {
    mutationTypeLabels as ledgerTypeLabels,
    type MutationDetail,
} from './Partials/MutationDetailDrawer';

type Category = { id: number; code: string; name: string };
type LedgerRow = MutationDetail;

const number = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        value || 0,
    );

export default function InventoryMovements({
    month,
    categories,
    canVoid,
    ledger,
}: {
    month: string;
    categories: Category[];
    canVoid: boolean;
    ledger: LedgerRow[];
}) {
    const [voidRow, setVoidRow] = useState<LedgerRow | null>(null);
    const [detailRow, setDetailRow] = useState<LedgerRow | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [voidReason, setVoidReason] = useState('');
    const [voidAttempted, setVoidAttempted] = useState(false);
    const [voiding, setVoiding] = useState(false);
    const [search, setSearch] = useState('');
    const [ledgerCategory, setLedgerCategory] = useState('');
    const [ledgerType, setLedgerType] = useState('');
    const [ledgerFrom, setLedgerFrom] = useState('');
    const [ledgerTo, setLedgerTo] = useState('');
    const [pdfPreview, setPdfPreview] = useState<{
        previewUrl: string;
        downloadUrl: string;
        title: string;
        subtitle: string;
        downloadLabel: string;
        loadingMessage: string;
        downloadingMessage: string;
    } | null>(null);
    const debouncedSearch = useDebouncedValue(search);
    const monthLabel = useMemo(() => {
        const [year, monthNumber] = month.split('-').map(Number);

        return new Intl.DateTimeFormat('id-ID', {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
        }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
    }, [month]);

    const changeMonth = (value: string) => {
        setLedgerFrom('');
        setLedgerTo('');
        router.get(
            route('inventory.movements'),
            { month: value },
            { preserveState: true, preserveScroll: true },
        );
    };

    const openPdfPreview = () => {
        setPdfPreview({
            previewUrl: route('inventory.movements.pdf', {
                month,
                preview: 1,
            }),
            downloadUrl: route('inventory.movements.pdf', { month }),
            title: 'Preview Laporan Mutasi Stok',
            subtitle: `Periode ${monthLabel} · ${ledger.length} mutasi`,
            downloadLabel: 'Download PDF Mutasi',
            loadingMessage: 'Menyusun laporan mutasi stok…',
            downloadingMessage: 'Mengunduh laporan mutasi stok…',
        });
    };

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
                ![row.item, row.sku ?? '', row.reference]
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
    const ledgerChart = useMemo(() => {
        const groups = filteredLedger.reduce<
            Record<string, { in: number; out: number }>
        >((result, row) => {
            const day = row.created_at.slice(0, 10);
            result[day] ??= { in: 0, out: 0 };
            result[day].in += row.qty_in;
            result[day].out += row.qty_out;

            return result;
        }, {});
        const [year, monthNumber] = month.split('-').map(Number);
        const totalDays = new Date(year, monthNumber, 0).getDate();
        const dayLabel = new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
        });

        return Array.from({ length: totalDays }, (_, index) => {
            const dayNumber = index + 1;
            const key = `${month}-${String(dayNumber).padStart(2, '0')}`;
            const value = groups[key] ?? { in: 0, out: 0 };

            return {
                label: String(dayNumber),
                fullLabel: dayLabel.format(
                    new Date(Date.UTC(year, monthNumber - 1, dayNumber)),
                ),
                values: [
                    {
                        value: value.in,
                        kind: 'brand' as const,
                        name: 'Masuk',
                    },
                    {
                        value: value.out,
                        kind: 'ink' as const,
                        name: 'Keluar',
                    },
                ],
            };
        });
    }, [filteredLedger, month]);

    const activeAdvancedFilters = [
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
            tone: 'neutral',
            onClear: () => setSearch(''),
        });
    }
    if (ledgerCategory) {
        ledgerChips.push({
            key: 'category',
            label: `Kategori: ${ledgerCategory}`,
            tone: 'violet',
            onClear: () => setLedgerCategory(''),
        });
    }
    if (ledgerType) {
        ledgerChips.push({
            key: 'type',
            label: `Jenis: ${ledgerTypeLabels[ledgerType] ?? ledgerType}`,
            tone: 'info',
            onClear: () => setLedgerType(''),
        });
    }
    if (ledgerFrom) {
        ledgerChips.push({
            key: 'from',
            label: `Dari: ${ledgerFrom}`,
            tone: 'neutral',
            onClear: () => setLedgerFrom(''),
        });
    }
    if (ledgerTo) {
        ledgerChips.push({
            key: 'to',
            label: `Sampai: ${ledgerTo}`,
            tone: 'neutral',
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

    const resetAdvancedFilters = () => {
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
                    <>
                        <MonthPicker
                            label="Periode"
                            value={month}
                            onChange={changeMonth}
                        />
                        <a
                            href={route('inventory.export', { month })}
                            className="btn btn-soft btn-sm"
                        >
                            <Download
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Ekspor Excel
                        </a>
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openPdfPreview}
                        >
                            <Printer
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Cetak PDF
                        </button>
                    </>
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
                        hint={`${ledger.length} mutasi · ${monthLabel}`}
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
                    <ChartCard
                        title="Mutasi Harian"
                        description={`Qty masuk dan keluar untuk seluruh tanggal pada ${monthLabel} sesuai filter aktif.`}
                    >
                        <ChartLine data={ledgerChart} height={170} />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Mutasi"
                    description={`Saring riwayat mutasi periode ${monthLabel} berdasarkan barang, kategori, jenis, dan tanggal.`}
                    summary={`${filteredLedger.length} dari ${ledger.length} mutasi · ${monthLabel}`}
                    chips={ledgerChips}
                    emptyText={`Menampilkan semua mutasi pada ${monthLabel}.`}
                    search={
                        <TableSearch
                            value={search}
                            onChange={setSearch}
                            placeholder="Cari barang, SKU, atau referensi…"
                            label="Cari mutasi stok"
                        />
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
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
                        </>
                    }
                />

                <TableCard
                    title="Mutasi Stok"
                    description={`${filteredLedger.length} dari ${ledger.length} mutasi · ${monthLabel} · void membuat jurnal koreksi.`}
                    hint="Riwayat ditampilkan per bulan. Pilih periode di atas untuk melihat bulan lain."
                    footer={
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
                    }
                >
                    {filteredLedger.length === 0 ? (
                        <EmptyState
                            icon={BookOpen}
                            title="Belum ada mutasi"
                            description={
                                ledger.length === 0
                                    ? `Belum ada mutasi stok pada ${monthLabel}. Pilih bulan lain melalui filter periode.`
                                    : 'Tidak ada mutasi yang cocok dengan filter yang aktif.'
                            }
                        />
                    ) : (
                        <div className="table-wrap">
                            <table
                                className="data table-refined"
                                style={{ minWidth: 980 }}
                            >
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
                                            Saldo
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ledgerPagination.paged.map((row) => (
                                        <tr
                                            key={row.id}
                                            onClick={() => setDetailRow(row)}
                                            className={`cursor-pointer ${
                                                detailRow?.id === row.id ||
                                                openRowId === row.id
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td className="num t-muted whitespace-nowrap text-[11px]">
                                                {row.created_at}
                                            </td>
                                            <td className="t-strong whitespace-nowrap font-semibold">
                                                <p>{row.item}</p>
                                                {row.sku && (
                                                    <p className="t-muted num font-mono text-[11px] font-normal">
                                                        {row.sku}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {row.warehouse}
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {ledgerTypeLabels[
                                                        row.type
                                                    ] ?? row.type}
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
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {row.balance_after === null ||
                                                row.balance_after === undefined
                                                    ? '—'
                                                    : `${number(row.balance_after)} ${
                                                          row.base_unit ?? ''
                                                      }`}
                                            </td>
                                            <td
                                                className="whitespace-nowrap text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi mutasi ${row.reference}`}
                                                    headerMeta={row.reference}
                                                    onOpenChange={(open) =>
                                                        setOpenRowId(
                                                            (current) => {
                                                                if (open) {
                                                                    return row.id;
                                                                }

                                                                return current ===
                                                                    row.id
                                                                    ? null
                                                                    : current;
                                                            },
                                                        )
                                                    }
                                                    items={[
                                                        {
                                                            key: 'detail',
                                                            label: 'Detail mutasi',
                                                            icon: (
                                                                <Eye className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--info-bg)] text-[var(--info)]',
                                                            onClick: () =>
                                                                setDetailRow(
                                                                    row,
                                                                ),
                                                        },
                                                        ...(canVoid &&
                                                        row.can_void
                                                            ? [
                                                                  {
                                                                      key: 'void',
                                                                      label: 'Void transaksi',
                                                                      icon: (
                                                                          <Undo2 className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                      tone: 'danger' as const,
                                                                      dividerBefore: true,
                                                                      onClick:
                                                                          () =>
                                                                              openVoid(
                                                                                  row,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detailRow && (
                <MutationDetailDrawer
                    row={detailRow}
                    onClose={() => {
                        setDetailRow(null);
                        setOpenRowId(null);
                    }}
                />
            )}

            {pdfPreview && (
                <PdfPreviewDialog
                    {...pdfPreview}
                    onClose={() => setPdfPreview(null)}
                />
            )}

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
