import ChartBars from '@/Components/ui/ChartBars';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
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
import { FormEvent, useState } from 'react';

type Item = { id: number; sku: string; name: string };
type Lot = { id: number; item_id: number; label: string };
type Warehouse = { id: number; name: string; warehouse_type: string };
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
                            'Aksi SPK gagal diproses.',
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

        if (outputQtyTotal <= 0) {
            outputForm.setError('qty_good', 'Isi qty good atau reject.');
            return;
        }

        if (outputQtyTotal > remainingTarget) {
            outputForm.setError(
                'qty_good',
                `Qty good + reject (${outputQtyTotal}) melebihi sisa target ${
                    selectedOutputItem?.size ?? ''
                } (${remainingTarget} pcs).`,
            );
            return;
        }

        outputForm.clearErrors('qty_good', 'qty_reject');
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

        if (returnQty > netRemaining) {
            returnForm.setError(
                'qty',
                `Qty retur (${returnQty}) melebihi sisa kain net ${netRemaining} m.`,
            );
            return;
        }

        returnForm.clearErrors('qty');
        returnForm.post(route('spk.return', spk.id), {
            preserveScroll: true,
            onSuccess: () => {
                setReturnOpen(false);
                returnForm.reset();
            },
        });
    };

    const lotOptions = lots.filter(
        (lot) => String(lot.item_id) === materialForm.data.item_id,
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
                                onClick={() => setConfirmAction('release')}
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
                                    onClick={() => setConfirmAction('cancel')}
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
                                    onClick={() => setConfirmAction('close')}
                                >
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    Tutup SPK
                                </button>
                            )}
                    </>
                }
            />

            {actionError && (
                <div
                    className="subcard px-4 py-3 text-xs font-medium"
                    style={{ color: 'var(--bad)' }}
                    role="alert"
                >
                    {actionError}
                </div>
            )}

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
                    title="Keluarkan Kain"
                    description="Ambil kain dari gudang untuk SPK ini."
                    submitLabel="Simpan Pengeluaran"
                    processing={materialForm.processing}
                    onClose={closeMaterial}
                    onSubmit={submitMaterial}
                >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field
                            label="Kain / Barang"
                            htmlFor="material-item"
                            error={materialForm.errors.item_id}
                        >
                            <select
                                id="material-item"
                                className="select"
                                value={materialForm.data.item_id}
                                onChange={(e) =>
                                    materialForm.setData(
                                        'item_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.sku} · {item.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Gudang"
                            htmlFor="material-warehouse"
                            error={materialForm.errors.warehouse_id}
                        >
                            <select
                                id="material-warehouse"
                                className="select"
                                value={materialForm.data.warehouse_id}
                                onChange={(e) =>
                                    materialForm.setData(
                                        'warehouse_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                    >
                                        {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Lot (opsional)"
                            htmlFor="material-lot"
                            error={materialForm.errors.lot_id}
                            hint="Kosongkan bila tidak memakai lot."
                        >
                            <select
                                id="material-lot"
                                className="select"
                                value={materialForm.data.lot_id}
                                onChange={(e) =>
                                    materialForm.setData(
                                        'lot_id',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="">Tanpa lot</option>
                                {lotOptions.map((lot) => (
                                    <option key={lot.id} value={lot.id}>
                                        {lot.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Qty (meter)"
                            htmlFor="material-qty"
                            error={materialForm.errors.qty}
                        >
                            <input
                                id="material-qty"
                                className="input"
                                type="number"
                                step="0.01"
                                placeholder="0"
                                value={materialForm.data.qty}
                                onChange={(e) =>
                                    materialForm.setData('qty', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Override Admin"
                            htmlFor="material-override"
                            error={
                                materialForm.errors.override_stock ??
                                materialForm.errors.override_reason
                            }
                            hint="Hanya untuk Admin bila stok sistem belum diperbarui. Tercatat di audit dan notifikasi Direksi."
                        >
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-xs">
                                    <input
                                        id="material-override"
                                        type="checkbox"
                                        checked={
                                            materialForm.data.override_stock
                                        }
                                        onChange={(e) =>
                                            materialForm.setData(
                                                'override_stock',
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    Izinkan stok negatif sementara
                                </label>
                                {materialForm.data.override_stock && (
                                    <input
                                        className="input"
                                        placeholder="Alasan darurat (wajib)"
                                        value={
                                            materialForm.data.override_reason
                                        }
                                        onChange={(e) =>
                                            materialForm.setData(
                                                'override_reason',
                                                e.target.value,
                                            )
                                        }
                                    />
                                )}
                            </div>
                        </Field>
                    </div>
                </FormDialog>
            )}

            {canOutput && (
                <FormDialog
                    open={outputOpen}
                    title="Catat Hasil Jahit"
                    description="Simpan hasil good dan reject per ukuran."
                    submitLabel="Simpan Hasil"
                    processing={outputForm.processing}
                    onClose={closeOutput}
                    onSubmit={submitOutput}
                >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field
                            label="Proses"
                            htmlFor="output-operation"
                            error={outputForm.errors.operation}
                        >
                            <select
                                id="output-operation"
                                className="select"
                                value={outputForm.data.operation}
                                onChange={(e) =>
                                    outputForm.setData(
                                        'operation',
                                        e.target.value,
                                    )
                                }
                            >
                                {['POTONG', 'JAHIT', 'FINISHING', 'QC'].map(
                                    (operation) => (
                                        <option
                                            key={operation}
                                            value={operation}
                                        >
                                            {operation}
                                        </option>
                                    ),
                                )}
                            </select>
                        </Field>
                        <Field
                            label="Item SPK"
                            htmlFor="output-item"
                            error={outputForm.errors.spk_item_id}
                            hint={`Sisa target ukuran ini: ${remainingTarget} pcs (target ${selectedOutputItem?.target ?? 0} − good ${selectedOutputItem?.good ?? 0} − reject ${selectedOutputItem?.reject ?? 0}).`}
                        >
                            <select
                                id="output-item"
                                className="select"
                                value={outputForm.data.spk_item_id}
                                onChange={(e) => {
                                    outputForm.setData(
                                        'spk_item_id',
                                        e.target.value,
                                    );
                                    outputForm.clearErrors(
                                        'qty_good',
                                        'qty_reject',
                                    );
                                }}
                            >
                                {spk.items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name} · {item.size}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Gudang Hasil"
                            htmlFor="output-warehouse"
                            error={outputForm.errors.warehouse_id}
                        >
                            <select
                                id="output-warehouse"
                                className="select"
                                value={outputForm.data.warehouse_id}
                                onChange={(e) =>
                                    outputForm.setData(
                                        'warehouse_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                    >
                                        {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field
                                label="Good"
                                htmlFor="output-good"
                                error={outputForm.errors.qty_good}
                            >
                                <input
                                    id="output-good"
                                    className="input"
                                    type="number"
                                    placeholder="0"
                                    value={outputForm.data.qty_good}
                                    onChange={(e) => {
                                        outputForm.setData(
                                            'qty_good',
                                            e.target.value,
                                        );
                                        outputForm.clearErrors('qty_good');
                                    }}
                                />
                            </Field>
                            <Field
                                label="Reject"
                                htmlFor="output-reject"
                                error={outputForm.errors.qty_reject}
                            >
                                <input
                                    id="output-reject"
                                    className="input"
                                    type="number"
                                    placeholder="0"
                                    value={outputForm.data.qty_reject}
                                    onChange={(e) => {
                                        outputForm.setData(
                                            'qty_reject',
                                            e.target.value,
                                        );
                                        outputForm.clearErrors('qty_reject');
                                    }}
                                />
                            </Field>
                        </div>
                        <p
                            className="t-muted text-[11px] font-medium sm:col-span-2"
                            style={
                                outputOverTarget
                                    ? { color: 'var(--bad)' }
                                    : undefined
                            }
                            role={outputOverTarget ? 'alert' : undefined}
                        >
                            Total good + reject: {outputQtyTotal} dari sisa
                            target {remainingTarget} pcs.
                            {outputOverTarget
                                ? ' Kurangi qty agar tidak melebihi sisa target.'
                                : ''}
                        </p>
                    </div>
                </FormDialog>
            )}

            {canReturn && (
                <FormDialog
                    open={returnOpen}
                    title="Retur Sisa Kain"
                    description="Kembalikan sisa kain ke gudang asal."
                    submitLabel="Simpan Retur"
                    processing={returnForm.processing}
                    onClose={closeReturn}
                    onSubmit={submitReturn}
                >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field
                            label="Kain / Barang"
                            htmlFor="return-item"
                            error={returnForm.errors.item_id}
                        >
                            <select
                                id="return-item"
                                className="select"
                                value={returnForm.data.item_id}
                                onChange={(e) =>
                                    returnForm.setData(
                                        'item_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.sku} · {item.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Gudang"
                            htmlFor="return-warehouse"
                            error={returnForm.errors.warehouse_id}
                        >
                            <select
                                id="return-warehouse"
                                className="select"
                                value={returnForm.data.warehouse_id}
                                onChange={(e) =>
                                    returnForm.setData(
                                        'warehouse_id',
                                        e.target.value,
                                    )
                                }
                            >
                                {warehouses.map((warehouse) => (
                                    <option
                                        key={warehouse.id}
                                        value={warehouse.id}
                                    >
                                        {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field
                            label="Qty (meter)"
                            htmlFor="return-qty"
                            error={returnForm.errors.qty}
                            hint={`Sisa kain net yang bisa diretur: ${netRemaining} m (keluar ${materialsTotal} − retur ${returnsTotal}).`}
                        >
                            <input
                                id="return-qty"
                                className="input"
                                type="number"
                                step="0.01"
                                placeholder="0"
                                value={returnForm.data.qty}
                                onChange={(e) => {
                                    returnForm.setData('qty', e.target.value);
                                    returnForm.clearErrors('qty');
                                }}
                            />
                        </Field>
                        <Field
                            label="Kondisi"
                            htmlFor="return-condition"
                            error={returnForm.errors.condition}
                        >
                            <select
                                id="return-condition"
                                className="select"
                                value={returnForm.data.condition}
                                onChange={(e) =>
                                    returnForm.setData(
                                        'condition',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="BAIK">Baik</option>
                                <option value="CACAT">Cacat</option>
                            </select>
                        </Field>
                    </div>
                </FormDialog>
            )}

            <ConfirmDialog
                open={confirmAction === 'release'}
                title="Rilis SPK ke produksi?"
                description="Status berubah dari DRAFT menjadi RELEASED dan tidak dapat dikembalikan ke DRAFT."
                confirmLabel="Rilis Produksi"
                processing={busy === 'release'}
                onConfirm={() =>
                    runAction('release', route('spk.release', spk.id))
                }
                onClose={() => setConfirmAction(null)}
            />

            <ConfirmDialog
                open={confirmAction === 'cancel'}
                title="Batalkan SPK ini?"
                description="SPK yang dibatalkan tidak dapat dilanjutkan lagi."
                confirmLabel="Batalkan SPK"
                tone="danger"
                processing={busy === 'cancel'}
                onConfirm={() =>
                    runAction('cancel', route('spk.cancel', spk.id))
                }
                onClose={() => setConfirmAction(null)}
            />

            <ConfirmDialog
                open={confirmAction === 'close'}
                title="Tutup SPK dan hitung rekonsiliasi?"
                description="Sistem akan menghitung selisih kain lalu mengunci SPK."
                confirmLabel="Tutup SPK"
                tone="danger"
                processing={busy === 'close'}
                onConfirm={() => runAction('close', route('spk.close', spk.id))}
                onClose={() => setConfirmAction(null)}
            />
        </AuthenticatedLayout>
    );
}
