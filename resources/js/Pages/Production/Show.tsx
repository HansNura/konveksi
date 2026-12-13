import ChartBars from '@/Components/ui/ChartBars';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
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
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { shortDate } from '@/lib/format';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Ban,
    CheckCheck,
    FileText,
    PackageMinus,
    Play,
    Scissors,
    Undo2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Item = { id: number; sku: string; name: string };
type Lot = { id: number; item_id: number; label: string };
type Warehouse = {
    id: number;
    name: string;
    code?: string;
    warehouse_type: string;
};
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
    pdf_url: string;
    items: {
        id: number;
        name?: string;
        size: string;
        target: number;
        good: number;
        reject: number;
    }[];
    materials: {
        name?: string;
        warehouse?: string;
        qty: number;
        issued_at: string;
    }[];
    returns: {
        name?: string;
        warehouse?: string;
        qty: number;
        condition: string;
    }[];
};

const statusChip: Record<string, { label: string; className: string }> = {
    DRAFT: { label: 'Draf', className: 'chip chip-neutral' },
    RELEASED: { label: 'Dirilis', className: 'chip chip-info' },
    IN_PROGRESS: { label: 'Berjalan', className: 'chip chip-info' },
    COMPLETED: { label: 'Selesai', className: 'chip chip-ok' },
    CLOSED: { label: 'Ditutup', className: 'chip chip-neutral' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
};

const conditionLabel: Record<string, string> = {
    BAIK: 'Baik',
    CACAT: 'Cacat',
};

/** Label tipe gudang; dipakai sebagai meta/group opsi gudang. */
const warehouseTypeLabel: Record<string, string> = {
    KAIN: 'Gudang kain',
    AKSESORIS: 'Gudang aksesoris',
    BARANG_JADI: 'Gudang barang jadi',
};

const operationLabel: Record<string, string> = {
    POTONG: 'Potong',
    JAHIT: 'Jahit',
    FINISHING: 'Finishing',
    QC: 'QC',
};

export default function ProductionShow({
    spk,
    items,
    warehouses,
    lots,
    canIssue,
    canOutput,
    canReturn,
    canClose,
    canRelease,
    canCancel,
}: {
    spk: Spk;
    items: Item[];
    warehouses: Warehouse[];
    lots: Lot[];
    canIssue: boolean;
    canOutput: boolean;
    canReturn: boolean;
    canClose: boolean;
    canRelease: boolean;
    canCancel: boolean;
}) {
    const kainWarehouse =
        warehouses.find((w) => w.warehouse_type === 'KAIN') ?? warehouses[0];
    const jadiWarehouse =
        warehouses.find((w) => w.warehouse_type === 'BARANG_JADI') ??
        warehouses[0];

    const [confirmAction, setConfirmAction] = useState<
        'release' | 'cancel' | 'close' | null
    >(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [busy, setBusy] = useState<'release' | 'cancel' | 'close' | null>(
        null,
    );
    const [materialOpen, setMaterialOpen] = useState(false);
    const [outputOpen, setOutputOpen] = useState(false);
    const [returnOpen, setReturnOpen] = useState(false);
    const totalTarget = spk.items.reduce(
        (total, item) => total + item.target,
        0,
    );
    const totalGood = spk.items.reduce((total, item) => total + item.good, 0);
    const totalReject = spk.items.reduce(
        (total, item) => total + item.reject,
        0,
    );
    const progress = totalTarget
        ? Math.round((totalGood / totalTarget) * 100)
        : 0;
    const rejectRate =
        totalGood + totalReject
            ? Math.round((totalReject / (totalGood + totalReject)) * 100)
            : 0;
    const materialsTotal = spk.materials.reduce(
        (total, material) => total + material.qty,
        0,
    );
    const returnsTotal = spk.returns.reduce(
        (total, material) => total + material.qty,
        0,
    );
    const sizeChart = spk.items.map((item) => ({
        label: item.size,
        values: [
            { value: item.good, kind: 'brand' as const, name: 'Good' },
            { value: item.reject, kind: 'ink' as const, name: 'Reject' },
        ],
    }));

    const materialForm = useForm({
        item_id: String(items[0]?.id ?? ''),
        warehouse_id: String(kainWarehouse?.id ?? ''),
        qty: '',
        lot_id: '',
        override_stock: false,
        override_reason: '',
    });
    const outputForm = useForm({
        spk_item_id: String(spk.items[0]?.id ?? ''),
        warehouse_id: String(jadiWarehouse?.id ?? ''),
        operation: 'JAHIT',
        qty_good: '',
        qty_reject: '0',
    });
    const returnForm = useForm({
        item_id: String(items[0]?.id ?? ''),
        warehouse_id: String(kainWarehouse?.id ?? ''),
        qty: '',
        condition: 'BAIK',
    });

    /** Sisa kain net (keluar - retur) yang masih bisa diretur; props tidak memecah per item. */
    const netRemaining = Math.max(
        0,
        Math.round((materialsTotal - returnsTotal) * 100) / 100,
    );
    const returnQty = Number(returnForm.data.qty) || 0;

    const selectedOutputItem = spk.items.find(
        (item) => String(item.id) === outputForm.data.spk_item_id,
    );
    /** Sisa target ukuran terpilih: target - good - reject. */
    const remainingTarget = selectedOutputItem
        ? Math.max(
              0,
              selectedOutputItem.target -
                  selectedOutputItem.good -
                  selectedOutputItem.reject,
          )
        : 0;
    const outputQtyTotal =
        (Number(outputForm.data.qty_good) || 0) +
        (Number(outputForm.data.qty_reject) || 0);
    const outputOverTarget = outputQtyTotal > remainingTarget;

    const status = statusChip[spk.status] ?? {
        label: spk.status,
        className: 'chip chip-neutral',
    };

    const warehouseType = (id: string): string | undefined =>
        warehouses.find((warehouse) => String(warehouse.id) === id)
            ?.warehouse_type;

    const spkFooterNote = (
        <span className="flex items-start gap-1.5">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
                SPK <strong className="t-strong">{spk.number}</strong> · status{' '}
                <strong className="t-strong">{status.label}</strong> ·{' '}
                {spk.model}
            </span>
        </span>
    );

    const openConfirm = (key: 'release' | 'cancel' | 'close') => {
        setActionError(null);
        setConfirmAction(key);
    };

    const closeConfirm = () => {
        setConfirmAction(null);
        setActionError(null);
    };

    const runAction = (key: 'release' | 'cancel' | 'close', url: string) => {
        setBusy(key);
        setActionError(null);
        router.post(
            url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setConfirmAction(null),
                onError: (errors) =>
                    setActionError(
                        errors.status ??
                            errors.spk ??
                            'Aksi SPK gagal diproses. Periksa status SPK lalu coba lagi.',
                    ),
                onFinish: () => setBusy(null),
            },
        );
    };

    const closeMaterial = () => {
        setMaterialOpen(false);
        materialForm.reset();
    };
    const closeOutput = () => {
        setOutputOpen(false);
        outputForm.reset();
    };
    const closeReturn = () => {
        setReturnOpen(false);
        returnForm.reset();
    };

    const submitMaterial = (event: FormEvent) => {
        event.preventDefault();
        materialForm.clearErrors();

        const quantity = Number(materialForm.data.qty);

        if (
            materialForm.data.qty.trim() === '' ||
            !Number.isFinite(quantity) ||
            quantity < 0.01
        ) {
            materialForm.setError(
                'qty',
                'Isi qty kain minimal 0,01 meter sesuai kain yang benar-benar diambil.',
            );
            return;
        }

        if (warehouseType(materialForm.data.warehouse_id) !== 'KAIN') {
            materialForm.setError(
                'warehouse_id',
                'Pengeluaran kain wajib dari gudang kain. Pilih gudang kain sebagai asal.',
            );
            return;
        }

        if (
            materialForm.data.override_stock &&
            materialForm.data.override_reason.trim() === ''
        ) {
            materialForm.setError(
                'override_reason',
                'Alasan override wajib diisi bila stok diizinkan minus.',
            );
            return;
        }

        materialForm.post(route('spk.material', spk.id), {
            preserveScroll: true,
            onSuccess: () => {
                setMaterialOpen(false);
                materialForm.reset();
            },
        });
    };
    const submitOutput = (event: FormEvent) => {
        event.preventDefault();
        outputForm.clearErrors();

        const goodQty = Number(outputForm.data.qty_good || 0);
        const rejectQty = Number(outputForm.data.qty_reject || 0);

        if (!Number.isInteger(goodQty) || goodQty < 0) {
            outputForm.setError(
                'qty_good',
                'Qty good harus bilangan bulat minimal 0.',
            );
            return;
        }

        if (!Number.isInteger(rejectQty) || rejectQty < 0) {
            outputForm.setError(
                'qty_reject',
                'Qty reject harus bilangan bulat minimal 0.',
            );
            return;
        }

        if (outputQtyTotal <= 0) {
            outputForm.setError('qty_good', 'Isi qty good atau reject.');
            return;
        }

        if (outputQtyTotal > remainingTarget) {
            outputForm.setError(
                'qty_good',
                `Qty good + reject (${outputQtyTotal}) melebihi sisa target ${
                    selectedOutputItem?.size ?? ''
                } (${remainingTarget} pcs). Kurangi qty atau pilih ukuran lain.`,
            );
            return;
        }

        if (
            outputForm.data.operation === 'JAHIT' &&
            warehouseType(outputForm.data.warehouse_id) !== 'BARANG_JADI'
        ) {
            outputForm.setError(
                'warehouse_id',
                'Hasil jahit wajib masuk ke gudang barang jadi.',
            );
            return;
        }

        outputForm.post(route('spk.output', spk.id), {
            preserveScroll: true,
            onSuccess: () => {
                setOutputOpen(false);
                outputForm.reset();
            },
        });
    };
    const submitReturn = (event: FormEvent) => {
        event.preventDefault();
        returnForm.clearErrors();

        const quantity = Number(returnForm.data.qty);

        if (
            returnForm.data.qty.trim() === '' ||
            !Number.isFinite(quantity) ||
            quantity < 0.01
        ) {
            returnForm.setError(
                'qty',
                'Isi qty retur minimal 0,01 meter sesuai sisa kain yang dikembalikan.',
            );
            return;
        }

        if (warehouseType(returnForm.data.warehouse_id) !== 'KAIN') {
            returnForm.setError(
                'warehouse_id',
                'Retur kain wajib kembali ke gudang kain.',
            );
            return;
        }

        if (returnQty > netRemaining) {
            returnForm.setError(
                'qty',
                `Qty retur (${returnQty}) melebihi sisa kain net ${netRemaining} m.`,
            );
            return;
        }

        returnForm.post(route('spk.return', spk.id), {
            preserveScroll: true,
            onSuccess: () => {
                setReturnOpen(false);
                returnForm.reset();
            },
        });
    };

    /** Opsi SearchableSelect: label singkat, deskripsi rinci, meta angka/tipe. */
    const itemOptions: SearchableSelectOption[] = useMemo(
        () =>
            items.map((item) => ({
                value: String(item.id),
                label: item.sku,
                description: item.name,
            })),
        [items],
    );
    const warehouseOptions: SearchableSelectOption[] = useMemo(
        () =>
            warehouses.map((warehouse) => {
                const type =
                    warehouseTypeLabel[warehouse.warehouse_type] ??
                    warehouse.warehouse_type;

                return {
                    value: String(warehouse.id),
                    label: warehouse.name,
                    description: warehouse.code
                        ? `Kode ${warehouse.code}`
                        : 'Kode belum tercatat',
                    meta: type,
                    group: type,
                };
            }),
        [warehouses],
    );
    const lotOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Tanpa lot / potong dari stok umum',
                description: 'Pilih bila kain tidak dilacak per roll',
            },
            ...lots
                .filter(
                    (lot) => String(lot.item_id) === materialForm.data.item_id,
                )
                .map((lot) => ({
                    value: String(lot.id),
                    label: lot.label,
                })),
        ],
        [lots, materialForm.data.item_id],
    );
    const spkItemOptions: SearchableSelectOption[] = useMemo(
        () =>
            spk.items.map((item) => {
                const remaining = Math.max(
                    0,
                    item.target - item.good - item.reject,
                );

                return {
                    value: String(item.id),
                    label: `${item.name ?? 'Item SPK'} · ${item.size}`,
                    description: `Target ${item.target} pcs · good ${item.good} · reject ${item.reject}`,
                    meta: `Sisa ${remaining}`,
                };
            }),
        [spk.items],
    );

    return (
        <AuthenticatedLayout>
            <Head title={`SPK ${spk.number}`} />

            <PageHeader
                title={
                    <span className="flex flex-wrap items-center gap-2">
                        {spk.number}
                        <span className={status.className}>{status.label}</span>
                    </span>
                }
                subtitle={`${spk.model} · diterbitkan ${shortDate(spk.issued_date)}${
                    spk.deadline_date
                        ? ` · tenggat ${shortDate(spk.deadline_date)}`
                        : ''
                }`}
                breadcrumb={[
                    { label: 'Produksi' },
                    { label: 'SPK' },
                    { label: spk.number },
                ]}
                actions={
                    <>
                        <a
                            href={spk.pdf_url}
                            className="btn btn-soft btn-sm"
                            aria-label={`Cetak PDF SPK ${spk.number}`}
                        >
                            <FileText className="h-3.5 w-3.5" />
                            Cetak PDF
                        </a>
                        {spk.status === 'DRAFT' && canRelease && (
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                disabled={busy === 'release'}
                                onClick={() => openConfirm('release')}
                            >
                                <Play className="h-3.5 w-3.5" />
                                Rilis Produksi
                            </button>
                        )}
                        {['DRAFT', 'RELEASED'].includes(spk.status) &&
                            canCancel && (
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    disabled={busy === 'cancel'}
                                    onClick={() => openConfirm('cancel')}
                                >
                                    <Ban className="h-3.5 w-3.5" />
                                    Batalkan SPK
                                </button>
                            )}
                        {['IN_PROGRESS', 'COMPLETED'].includes(spk.status) &&
                            canClose && (
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    disabled={busy === 'close'}
                                    onClick={() => openConfirm('close')}
                                >
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    Tutup SPK
                                </button>
                            )}
                    </>
                }
            />

            <KpiGrid>
                <StatCard
                    label="Target"
                    value={<CountUp value={totalTarget} />}
                    icon={Scissors}
                    tone="brand"
                    hint="Pcs seluruh ukuran"
                />
                <StatCard
                    label="Good"
                    value={<CountUp value={totalGood} />}
                    icon={CheckCheck}
                    tone="ok"
                    hint={`${progress}% dari target`}
                />
                <StatCard
                    label="Reject"
                    value={<CountUp value={totalReject} />}
                    icon={Ban}
                    tone="bad"
                    hint={`Reject rate ${rejectRate}%`}
                />
                <StatCard
                    label="Kain keluar / retur"
                    value={`${materialsTotal} / ${returnsTotal}`}
                    icon={PackageMinus}
                    tone="info"
                    hint={`Net ${materialsTotal - returnsTotal}`}
                />
            </KpiGrid>

            {sizeChart.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Good vs Reject per Ukuran"
                        description="Hasil jahit pada SPK ini."
                    />
                    <ChartBars data={sizeChart} height={180} />
                </section>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Target & Hasil per Ukuran"
                        description="Target dan hasil jahit per ukuran"
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {spk.items.length} ukuran
                                </span>
                                {canOutput && (
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={() => setOutputOpen(true)}
                                    >
                                        <Scissors className="h-3.5 w-3.5" />
                                        Catat Hasil
                                    </button>
                                )}
                            </>
                        }
                    />
                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">SKU</th>
                                    <th scope="col">Size</th>
                                    <th scope="col">Target</th>
                                    <th scope="col">Good</th>
                                    <th scope="col">Reject</th>
                                    <th scope="col">Sisa</th>
                                </tr>
                            </thead>
                            <tbody>
                                {spk.items.map((item) => {
                                    const remaining = Math.max(
                                        0,
                                        item.target - item.good - item.reject,
                                    );

                                    return (
                                        <tr key={item.id}>
                                            <td className="t-strong font-semibold">
                                                {item.name}
                                            </td>
                                            <td>{item.size}</td>
                                            <td className="num">
                                                {item.target}
                                            </td>
                                            <td
                                                className="num font-semibold"
                                                style={{ color: 'var(--ok)' }}
                                            >
                                                {item.good}
                                            </td>
                                            <td
                                                className="num font-semibold"
                                                style={{ color: 'var(--bad)' }}
                                            >
                                                {item.reject}
                                            </td>
                                            <td
                                                className="num font-semibold"
                                                style={{
                                                    color:
                                                        remaining > 0
                                                            ? 'var(--warn)'
                                                            : 'var(--ok)',
                                                }}
                                            >
                                                {remaining}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {spk.items.length === 0 && (
                                    <tr>
                                        <td colSpan={6}>
                                            <EmptyState
                                                icon={Scissors}
                                                title="Belum ada ukuran"
                                                description="SPK ini belum memiliki target hasil per ukuran."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="t-body mt-3 flex items-center justify-between gap-3 text-sm">
                        <span>Varians rekonsiliasi</span>
                        <span
                            className="num font-semibold"
                            style={{
                                color:
                                    spk.variance === 0
                                        ? 'var(--ok)'
                                        : 'var(--bad)',
                            }}
                        >
                            {spk.variance}
                        </span>
                    </div>
                </section>

                <section className="card p-5 sm:p-6">
                    <SectionHeader
                        title="Kain Keluar & Retur"
                        description="Mutasi kain yang tercatat untuk SPK ini"
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {spk.materials.length + spk.returns.length}{' '}
                                    mutasi
                                </span>
                                {canIssue && (
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={() => setMaterialOpen(true)}
                                    >
                                        <PackageMinus className="h-3.5 w-3.5" />
                                        Keluarkan Kain
                                    </button>
                                )}
                                {canReturn && (
                                    <button
                                        type="button"
                                        className="btn btn-soft btn-sm"
                                        onClick={() => setReturnOpen(true)}
                                    >
                                        <Undo2 className="h-3.5 w-3.5" />
                                        Retur Sisa
                                    </button>
                                )}
                            </>
                        }
                    />
                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>
                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Barang</th>
                                    <th scope="col">Gudang</th>
                                    <th scope="col">Tipe</th>
                                    <th scope="col" className="text-right">
                                        Qty
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {spk.materials.map((material, index) => (
                                    <tr key={`m-${index}`}>
                                        <td className="t-strong font-semibold">
                                            {material.name}
                                        </td>
                                        <td className="t-muted">
                                            {material.warehouse ?? '—'}
                                        </td>
                                        <td>
                                            <span className="chip chip-neutral">
                                                Keluar
                                            </span>
                                        </td>
                                        <td className="num text-right font-semibold">
                                            {material.qty}
                                        </td>
                                    </tr>
                                ))}
                                {spk.returns.map((ret, index) => (
                                    <tr key={`r-${index}`}>
                                        <td className="t-strong font-semibold">
                                            {ret.name}
                                        </td>
                                        <td className="t-muted">
                                            {ret.warehouse ?? '—'}
                                        </td>
                                        <td>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="chip chip-info">
                                                    Retur
                                                </span>
                                                <span className="chip chip-neutral">
                                                    {conditionLabel[
                                                        ret.condition
                                                    ] ?? ret.condition}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="num text-right font-semibold">
                                            {ret.qty}
                                        </td>
                                    </tr>
                                ))}
                                {spk.materials.length === 0 &&
                                    spk.returns.length === 0 && (
                                        <tr>
                                            <td colSpan={4}>
                                                <EmptyState
                                                    icon={PackageMinus}
                                                    title="Belum ada mutasi kain"
                                                    description="Pengeluaran dan retur kain akan tampil di sini."
                                                />
                                            </td>
                                        </tr>
                                    )}
                            </tbody>
                        </table>
                    </div>
                    <div className="t-body mt-3 flex items-center justify-between gap-3 text-sm">
                        <span>Sisa kain net (bisa diretur)</span>
                        <span className="num font-semibold">
                            {netRemaining} m
                        </span>
                    </div>
                </section>
            </div>

            {canIssue && (
                <FormDialog
                    open={materialOpen}
                    size="form"
                    title="Form Keluarkan Kain"
                    description="Catat kain yang diambil dari gudang untuk SPK ini. Stok gudang langsung berkurang."
                    submitLabel="Simpan Pengeluaran Kain"
                    processing={materialForm.processing}
                    onClose={closeMaterial}
                    onSubmit={submitMaterial}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <PackageMinus
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Sisa kain net
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {netRemaining} m
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={spkFooterNote}
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={materialForm.errors}
                            title="Pengeluaran kain belum dapat disimpan"
                            description="Perbaiki isian bertanda di bawah, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah: pilih sumber kain, isi meter yang diambil, lalu konfirmasi."
                            columns={3}
                            steps={[
                                {
                                    title: 'Pilih kain & gudang asal',
                                    description:
                                        'Hanya kain kategori kain dari gudang kain yang dapat dikeluarkan.',
                                },
                                {
                                    title: 'Isi qty yang diambil',
                                    description:
                                        'Qty dalam meter. Stok gudang berkurang sebesar nilai ini saat disimpan.',
                                },
                                {
                                    title: 'Override hanya bila perlu',
                                    description:
                                        'Aktifkan bila stok sistem belum diperbarui; alasan wajib diisi.',
                                },
                            ]}
                            note="Stok gudang berkurang saat disimpan dan tidak otomatis kembali. Gunakan Retur Sisa Kain bila ada kain yang tidak terpakai."
                        />

                        <FormSection
                            step={1}
                            title="Sumber Kain"
                            description="Pilih kain dan gudang kain asal pengambilan."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Kain / Barang"
                                    htmlFor="material-item"
                                    required
                                    error={materialForm.errors.item_id}
                                    hint="Daftar ini hanya berisi barang kategori kain."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="material-item"
                                        value={materialForm.data.item_id}
                                        onChange={(value) => {
                                            materialForm.setData(
                                                'item_id',
                                                value,
                                            );
                                            materialForm.setData('lot_id', '');
                                            materialForm.clearErrors(
                                                'item_id',
                                                'lot_id',
                                            );
                                        }}
                                        options={itemOptions}
                                        placeholder="Cari SKU atau nama kain…"
                                        searchPlaceholder="Cari SKU atau nama kain…"
                                        emptyMessage="Kain tidak ditemukan"
                                        clearable={false}
                                        invalid={!!materialForm.errors.item_id}
                                        describedBy={
                                            materialForm.errors.item_id
                                                ? 'material-item-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Gudang asal"
                                    htmlFor="material-warehouse"
                                    required
                                    error={materialForm.errors.warehouse_id}
                                    hint="Pengeluaran kain wajib dari gudang bertipe kain."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="material-warehouse"
                                        value={materialForm.data.warehouse_id}
                                        onChange={(value) => {
                                            materialForm.setData(
                                                'warehouse_id',
                                                value,
                                            );
                                            materialForm.clearErrors(
                                                'warehouse_id',
                                                'lot_id',
                                            );
                                        }}
                                        options={warehouseOptions}
                                        placeholder="Cari gudang asal…"
                                        searchPlaceholder="Cari nama atau tipe gudang…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        clearable={false}
                                        invalid={
                                            !!materialForm.errors.warehouse_id
                                        }
                                        describedBy={
                                            materialForm.errors.warehouse_id
                                                ? 'material-warehouse-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Jumlah Keluar"
                            description="Isi meter yang benar-benar diambil, lalu pilih lot bila kain dilacak per roll."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Qty (meter)"
                                    htmlFor="material-qty"
                                    required
                                    error={materialForm.errors.qty}
                                    hint="Contoh: 24.5 meter. Minimal 0,01 dan tidak boleh melebihi stok gudang."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="material-qty"
                                        className="input num"
                                        type="number"
                                        min={0.01}
                                        step={0.01}
                                        placeholder="0.00"
                                        value={materialForm.data.qty}
                                        aria-invalid={!!materialForm.errors.qty}
                                        onChange={(event) => {
                                            materialForm.setData(
                                                'qty',
                                                event.target.value,
                                            );
                                            materialForm.clearErrors('qty');
                                        }}
                                    />
                                </Field>
                                <Field
                                    label="Lot kain"
                                    htmlFor="material-lot"
                                    optional
                                    error={materialForm.errors.lot_id}
                                    hint="Kosongkan bila kain tidak dilacak per lot. Sisa lot harus mencukupi qty."
                                    className="md:col-span-8"
                                >
                                    <SearchableSelect
                                        id="material-lot"
                                        value={materialForm.data.lot_id}
                                        onChange={(value) => {
                                            materialForm.setData(
                                                'lot_id',
                                                value,
                                            );
                                            materialForm.clearErrors('lot_id');
                                        }}
                                        options={lotOptions}
                                        placeholder="Cari lot kain…"
                                        searchPlaceholder="Cari label lot kain…"
                                        emptyMessage="Lot kain tidak ditemukan"
                                        invalid={!!materialForm.errors.lot_id}
                                        describedBy={
                                            materialForm.errors.lot_id
                                                ? 'material-lot-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Override Darurat"
                            description="Gunakan hanya bila stok fisik sudah ada tetapi belum tercatat di sistem."
                            accent
                        >
                            <label className="t-body flex items-start gap-2 px-1 text-xs">
                                <input
                                    id="material-override"
                                    type="checkbox"
                                    className="mt-0.5"
                                    checked={materialForm.data.override_stock}
                                    aria-invalid={
                                        !!materialForm.errors.override_stock
                                    }
                                    onChange={(event) => {
                                        materialForm.setData(
                                            'override_stock',
                                            event.target.checked,
                                        );
                                        materialForm.clearErrors(
                                            'override_stock',
                                            'override_reason',
                                        );
                                    }}
                                />
                                <span>
                                    Izinkan pengeluaran melebihi stok tercatat
                                    (override Admin)
                                    <span className="t-muted mt-0.5 block text-[11px]">
                                        Stok sistem boleh minus sementara.
                                        Tindakan ini tercatat di audit trail dan
                                        dinotifikasikan ke Direksi.
                                    </span>
                                </span>
                            </label>

                            {materialForm.errors.override_stock && (
                                <p
                                    className="mt-1 px-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {materialForm.errors.override_stock}
                                </p>
                            )}

                            {materialForm.data.override_stock && (
                                <div className="mt-3">
                                    <Field
                                        label="Alasan override"
                                        htmlFor="material-override-reason"
                                        required
                                        error={
                                            materialForm.errors.override_reason
                                        }
                                        hint="Contoh: kain sudah datang, input penerimaan barang belum diposting. Maksimal 255 karakter."
                                    >
                                        <textarea
                                            id="material-override-reason"
                                            name="override_reason"
                                            rows={2}
                                            maxLength={255}
                                            className="input"
                                            placeholder="Tuliskan alasan darurat pengeluaran melebihi stok…"
                                            value={
                                                materialForm.data
                                                    .override_reason
                                            }
                                            aria-invalid={
                                                !!materialForm.errors
                                                    .override_reason
                                            }
                                            onChange={(event) => {
                                                materialForm.setData(
                                                    'override_reason',
                                                    event.target.value,
                                                );
                                                materialForm.clearErrors(
                                                    'override_reason',
                                                );
                                            }}
                                        />
                                    </Field>
                                </div>
                            )}
                        </FormSection>
                    </div>
                </FormDialog>
            )}

            {canOutput && (
                <FormDialog
                    open={outputOpen}
                    size="form"
                    title="Form Catat Hasil Jahit"
                    description="Catat hasil good dan reject per ukuran. Hasil jahit menambah stok barang jadi."
                    submitLabel="Simpan Hasil Jahit"
                    processing={outputForm.processing}
                    onClose={closeOutput}
                    onSubmit={submitOutput}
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
                                    Sisa target{' '}
                                    {selectedOutputItem?.size ?? '—'}
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {remainingTarget} pcs
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={spkFooterNote}
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={outputForm.errors}
                            title="Hasil jahit belum dapat disimpan"
                            description="Perbaiki isian bertanda di bawah, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah: pilih ukuran, tentukan gudang hasil, lalu isi qty good dan reject."
                            columns={3}
                            steps={[
                                {
                                    title: 'Pilih ukuran & proses',
                                    description:
                                        'Hasil dicatat pada baris ukuran SPK yang dipilih.',
                                },
                                {
                                    title: 'Tentukan gudang hasil',
                                    description:
                                        'Hasil proses Jahit wajib masuk ke gudang barang jadi.',
                                },
                                {
                                    title: 'Isi qty good & reject',
                                    description:
                                        'Minimal salah satu qty lebih dari 0 dan totalnya tidak melebihi sisa target.',
                                },
                            ]}
                            note="Hasil good menambah stok barang jadi dan mengubah status SPK menjadi Berjalan atau Selesai bila seluruh target terpenuhi."
                        />

                        <FormSection
                            step={1}
                            title="Ukuran & Proses"
                            description="Pilih tahap produksi dan baris ukuran yang dicatat."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Proses"
                                    htmlFor="output-operation"
                                    required
                                    error={outputForm.errors.operation}
                                    hint="Pilih tahap yang benar; hanya proses Jahit yang menambah stok barang jadi."
                                    className="md:col-span-4"
                                >
                                    <select
                                        id="output-operation"
                                        className="select"
                                        value={outputForm.data.operation}
                                        aria-invalid={
                                            !!outputForm.errors.operation
                                        }
                                        onChange={(event) => {
                                            outputForm.setData(
                                                'operation',
                                                event.target.value,
                                            );
                                            outputForm.clearErrors(
                                                'operation',
                                                'warehouse_id',
                                            );
                                        }}
                                    >
                                        {Object.entries(operationLabel).map(
                                            ([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </Field>

                                <Field
                                    label="Item SPK"
                                    htmlFor="output-item"
                                    required
                                    error={outputForm.errors.spk_item_id}
                                    hint={`Sisa target ukuran ini: ${remainingTarget} pcs (target ${selectedOutputItem?.target ?? 0} − good ${selectedOutputItem?.good ?? 0} − reject ${selectedOutputItem?.reject ?? 0}).`}
                                    className="md:col-span-8"
                                >
                                    <SearchableSelect
                                        id="output-item"
                                        value={outputForm.data.spk_item_id}
                                        onChange={(value) => {
                                            outputForm.setData(
                                                'spk_item_id',
                                                value,
                                            );
                                            outputForm.clearErrors(
                                                'spk_item_id',
                                                'qty_good',
                                                'qty_reject',
                                            );
                                        }}
                                        options={spkItemOptions}
                                        placeholder="Cari SKU atau ukuran…"
                                        searchPlaceholder="Cari SKU, ukuran, atau sisa target…"
                                        emptyMessage="Item SPK tidak ditemukan"
                                        clearable={false}
                                        invalid={
                                            !!outputForm.errors.spk_item_id
                                        }
                                        describedBy={
                                            outputForm.errors.spk_item_id
                                                ? 'output-item-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Gudang Hasil"
                            description="Tentukan gudang tujuan hasil jahit."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Gudang hasil"
                                    htmlFor="output-warehouse"
                                    required
                                    error={outputForm.errors.warehouse_id}
                                    hint="Hasil jahit wajib masuk ke gudang barang jadi."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="output-warehouse"
                                        value={outputForm.data.warehouse_id}
                                        onChange={(value) => {
                                            outputForm.setData(
                                                'warehouse_id',
                                                value,
                                            );
                                            outputForm.clearErrors(
                                                'warehouse_id',
                                            );
                                        }}
                                        options={warehouseOptions}
                                        placeholder="Cari gudang hasil…"
                                        searchPlaceholder="Cari nama atau tipe gudang…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        clearable={false}
                                        invalid={
                                            !!outputForm.errors.warehouse_id
                                        }
                                        describedBy={
                                            outputForm.errors.warehouse_id
                                                ? 'output-warehouse-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Jumlah Hasil"
                            description="Isi qty lolos (good) dan qty cacat (reject) dari pemeriksaan."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Good (pcs)"
                                    htmlFor="output-good"
                                    required
                                    error={outputForm.errors.qty_good}
                                    hint="Lolos QC dan masuk stok barang jadi."
                                    className="md:col-span-6"
                                >
                                    <input
                                        id="output-good"
                                        className="input num"
                                        type="number"
                                        min={0}
                                        step={1}
                                        placeholder="0"
                                        value={outputForm.data.qty_good}
                                        aria-invalid={
                                            !!outputForm.errors.qty_good
                                        }
                                        onChange={(event) => {
                                            outputForm.setData(
                                                'qty_good',
                                                event.target.value,
                                            );
                                            outputForm.clearErrors('qty_good');
                                        }}
                                    />
                                </Field>
                                <Field
                                    label="Reject (pcs)"
                                    htmlFor="output-reject"
                                    required
                                    error={outputForm.errors.qty_reject}
                                    hint="Cacat, tidak masuk stok. Isi 0 bila tidak ada."
                                    className="md:col-span-6"
                                >
                                    <input
                                        id="output-reject"
                                        className="input num"
                                        type="number"
                                        min={0}
                                        step={1}
                                        placeholder="0"
                                        value={outputForm.data.qty_reject}
                                        aria-invalid={
                                            !!outputForm.errors.qty_reject
                                        }
                                        onChange={(event) => {
                                            outputForm.setData(
                                                'qty_reject',
                                                event.target.value,
                                            );
                                            outputForm.clearErrors(
                                                'qty_reject',
                                            );
                                        }}
                                    />
                                </Field>
                            </div>

                            <p
                                className="t-muted mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-[11px] font-medium"
                                style={
                                    outputOverTarget
                                        ? { color: 'var(--bad)' }
                                        : undefined
                                }
                                role={outputOverTarget ? 'alert' : undefined}
                            >
                                Total good + reject: {outputQtyTotal} dari sisa
                                target {remainingTarget} pcs
                                {selectedOutputItem
                                    ? ` (ukuran ${selectedOutputItem.size}).`
                                    : '.'}
                                {outputOverTarget
                                    ? ' Kurangi qty agar tidak melebihi sisa target.'
                                    : ''}
                            </p>
                        </FormSection>
                    </div>
                </FormDialog>
            )}

            {canReturn && (
                <FormDialog
                    open={returnOpen}
                    size="form"
                    title="Form Retur Sisa Kain"
                    description="Kembalikan sisa kain ke gudang kain. Stok gudang bertambah sebesar qty retur."
                    submitLabel="Simpan Retur Kain"
                    processing={returnForm.processing}
                    onClose={closeReturn}
                    onSubmit={submitReturn}
                    headerExtra={
                        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                                <Undo2 className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span>
                                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                    Sisa kain net
                                </span>
                                <span className="t-strong num block text-xs font-bold">
                                    {netRemaining} m
                                </span>
                            </span>
                        </div>
                    }
                    footerNote={spkFooterNote}
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={returnForm.errors}
                            title="Retur kain belum dapat disimpan"
                            description="Perbaiki isian bertanda di bawah, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah: pilih kain, isi qty retur, lalu tandai kondisinya."
                            columns={3}
                            steps={[
                                {
                                    title: 'Pilih kain & gudang tujuan',
                                    description:
                                        'Retur kain wajib kembali ke gudang kain dengan item kategori kain.',
                                },
                                {
                                    title: 'Isi qty retur',
                                    description:
                                        'Tidak boleh melebihi sisa kain net (keluar dikurangi retur sebelumnya).',
                                },
                                {
                                    title: 'Tandai kondisi kain',
                                    description:
                                        'Kondisi dicatat untuk evaluasi; baik atau cacat sama-sama menambah stok.',
                                },
                            ]}
                            note="Stok gudang bertambah saat retur disimpan. Nilai ini juga mengurangi variance kain saat SPK ditutup."
                        />

                        <FormSection
                            step={1}
                            title="Kain & Gudang Tujuan"
                            description="Pilih kain yang dikembalikan dan gudang kain penerimanya."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Kain / Barang"
                                    htmlFor="return-item"
                                    required
                                    error={returnForm.errors.item_id}
                                    hint="Daftar ini hanya berisi barang kategori kain."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="return-item"
                                        value={returnForm.data.item_id}
                                        onChange={(value) => {
                                            returnForm.setData(
                                                'item_id',
                                                value,
                                            );
                                            returnForm.clearErrors('item_id');
                                        }}
                                        options={itemOptions}
                                        placeholder="Cari SKU atau nama kain…"
                                        searchPlaceholder="Cari SKU atau nama kain…"
                                        emptyMessage="Kain tidak ditemukan"
                                        clearable={false}
                                        invalid={!!returnForm.errors.item_id}
                                        describedBy={
                                            returnForm.errors.item_id
                                                ? 'return-item-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Gudang tujuan"
                                    htmlFor="return-warehouse"
                                    required
                                    error={returnForm.errors.warehouse_id}
                                    hint="Retur kain wajib kembali ke gudang kain."
                                    className="md:col-span-6"
                                >
                                    <SearchableSelect
                                        id="return-warehouse"
                                        value={returnForm.data.warehouse_id}
                                        onChange={(value) => {
                                            returnForm.setData(
                                                'warehouse_id',
                                                value,
                                            );
                                            returnForm.clearErrors(
                                                'warehouse_id',
                                            );
                                        }}
                                        options={warehouseOptions}
                                        placeholder="Cari gudang tujuan…"
                                        searchPlaceholder="Cari nama atau tipe gudang…"
                                        emptyMessage="Gudang tidak ditemukan"
                                        clearable={false}
                                        invalid={
                                            !!returnForm.errors.warehouse_id
                                        }
                                        describedBy={
                                            returnForm.errors.warehouse_id
                                                ? 'return-warehouse-error'
                                                : undefined
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Qty Retur"
                            description="Isi meter kain yang dikembalikan sesuai hasil hitung sisa."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Qty (meter)"
                                    htmlFor="return-qty"
                                    required
                                    error={returnForm.errors.qty}
                                    hint={`Sisa kain net yang bisa diretur: ${netRemaining} m (keluar ${materialsTotal} − retur ${returnsTotal}).`}
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="return-qty"
                                        className="input num"
                                        type="number"
                                        min={0.01}
                                        step={0.01}
                                        placeholder="0.00"
                                        value={returnForm.data.qty}
                                        aria-invalid={!!returnForm.errors.qty}
                                        onChange={(event) => {
                                            returnForm.setData(
                                                'qty',
                                                event.target.value,
                                            );
                                            returnForm.clearErrors('qty');
                                        }}
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Kondisi Kain"
                            description="Tandai kondisi kain agar gudang tahu kain masih layak pakai atau tidak."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Kondisi"
                                    htmlFor="return-condition"
                                    required
                                    error={returnForm.errors.condition}
                                    hint="Baik: bisa dipakai produksi berikutnya. Cacat: tetap masuk stok, dicatat untuk evaluasi."
                                    className="md:col-span-6"
                                >
                                    <select
                                        id="return-condition"
                                        className="select"
                                        value={returnForm.data.condition}
                                        aria-invalid={
                                            !!returnForm.errors.condition
                                        }
                                        onChange={(event) => {
                                            returnForm.setData(
                                                'condition',
                                                event.target.value,
                                            );
                                            returnForm.clearErrors('condition');
                                        }}
                                    >
                                        <option value="BAIK">Baik</option>
                                        <option value="CACAT">Cacat</option>
                                    </select>
                                </Field>
                            </div>
                        </FormSection>
                    </div>
                </FormDialog>
            )}

            <ConfirmDialog
                open={confirmAction === 'release'}
                title="Rilis SPK ke produksi?"
                description="Status berubah dari Draf menjadi Dirilis dan tidak dapat dikembalikan ke Draf. Setelah dirilis, isi SPK terkunci."
                confirmLabel="Rilis Produksi"
                processing={busy === 'release'}
                onConfirm={() =>
                    runAction('release', route('spk.release', spk.id))
                }
                onClose={closeConfirm}
            >
                {actionError && (
                    <FormErrorSummary
                        errors={actionError}
                        title="SPK belum dapat dirilis"
                    />
                )}
            </ConfirmDialog>

            <ConfirmDialog
                open={confirmAction === 'cancel'}
                title="Batalkan SPK ini?"
                description="SPK yang sudah dibatalkan tidak dapat dilanjutkan lagi. SPK dengan material atau hasil jahit tidak dapat dibatalkan."
                confirmLabel="Batalkan SPK"
                tone="danger"
                processing={busy === 'cancel'}
                onConfirm={() =>
                    runAction('cancel', route('spk.cancel', spk.id))
                }
                onClose={closeConfirm}
            >
                {actionError && (
                    <FormErrorSummary
                        errors={actionError}
                        title="SPK belum dapat dibatalkan"
                    />
                )}
            </ConfirmDialog>

            <ConfirmDialog
                open={confirmAction === 'close'}
                title="Tutup SPK dan hitung rekonsiliasi?"
                description="Sistem menghitung selisih kain, lalu SPK dikunci dan tidak dapat diubah lagi."
                confirmLabel="Tutup SPK"
                processing={busy === 'close'}
                onConfirm={() => runAction('close', route('spk.close', spk.id))}
                onClose={closeConfirm}
            >
                {actionError && (
                    <FormErrorSummary
                        errors={actionError}
                        title="SPK belum dapat ditutup"
                    />
                )}
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
