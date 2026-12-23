import DatePicker from '@/Components/ui/DatePicker';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import { today } from '@/lib/date';
import { rupiah } from '@/lib/format';
import { router } from '@inertiajs/react';
import { AlertCircle, PackageCheck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    qtyNumber,
    variantLabel,
    type Order,
    type OrderItem,
    type Warehouse,
} from './types';

type PartialRow = {
    received_qty: string;
    defect_qty: string;
    lot_number: string;
    color_lot: string;
    roll_serial: string;
    actual_length: string;
    actual_unit_price: string;
};

export default function ReceivePartialDialog({
    order,
    warehouses,
    canOverrideTolerance,
    grTolerancePercent = 5,
    onClose,
}: {
    order: Order;
    warehouses: Warehouse[];
    canOverrideTolerance: boolean;
    grTolerancePercent?: number;
    onClose: () => void;
}) {
    const defaultWarehouse =
        order.warehouse_id &&
        warehouses.some((warehouse) => warehouse.id === order.warehouse_id)
            ? String(order.warehouse_id)
            : String(warehouses[0]?.id ?? '');

    const remainingItems = useMemo(
        () => order.items.filter((item) => Number(item.remaining_qty) > 0.0001),
        [order.items],
    );

    const [warehouseId, setWarehouseId] = useState(defaultWarehouse);
    const [receiptDate, setReceiptDate] = useState(today());
    const [deliveryNoteRef, setDeliveryNoteRef] = useState('');
    const [grNotes, setGrNotes] = useState('');
    const [rows, setRows] = useState<Record<number, PartialRow>>(() =>
        Object.fromEntries(
            remainingItems.map((item) => [
                item.id,
                {
                    received_qty: String(item.remaining_qty),
                    defect_qty: '0',
                    lot_number: '',
                    color_lot: '',
                    roll_serial: '',
                    actual_length: '',
                    actual_unit_price: String(item.unit_price),
                },
            ]),
        ),
    );
    const [overrideTolerance, setOverrideTolerance] = useState(false);
    const [overrideReason, setOverrideReason] = useState('');
    const [busy, setBusy] = useState(false);
    const [clientError, setClientError] = useState<string | null>(null);
    const [serverErrors, setServerErrors] = useState<
        Record<string, string | string[] | undefined>
    >({});

    const warehouseOptions = useMemo(
        () => [
            { value: '', label: 'Pilih gudang tujuan' },
            ...warehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                description: warehouse.warehouse_type
                    ? `Tipe ${warehouse.warehouse_type}`
                    : undefined,
            })),
        ],
        [warehouses],
    );

    const updateRow = (id: number, key: keyof PartialRow, value: string) => {
        setRows((current) => ({
            ...current,
            [id]: { ...current[id], [key]: value },
        }));
        setClientError(null);
    };

    const toleranceRatio = (Number(grTolerancePercent) || 0) / 100;

    const rowIssues = useMemo(() => {
        const issues: Record<number, string> = {};

        remainingItems.forEach((item) => {
            const row = rows[item.id];

            if (!row) return;

            if (row.received_qty.trim() === '') {
                issues[item.id] =
                    'Qty diterima wajib diisi. Isi 0 bila barang belum datang.';

                return;
            }

            const received = Number(row.received_qty);
            const defect =
                row.defect_qty.trim() === '' ? 0 : Number(row.defect_qty);

            if (
                !Number.isFinite(received) ||
                !Number.isFinite(defect) ||
                received < 0 ||
                defect < 0
            ) {
                issues[item.id] = 'Qty tidak boleh negatif atau tidak valid.';

                return;
            }

            if (defect > received + 0.0001) {
                issues[item.id] =
                    'Qty defect tidak boleh melebihi qty diterima.';

                return;
            }

            const limit = item.remaining_qty * (1 + toleranceRatio);

            if (received > limit + 0.0001 && !overrideTolerance) {
                issues[item.id] =
                    `Qty diterima (${qtyNumber(received)}) melebihi sisa ` +
                    `${qtyNumber(item.remaining_qty)} + toleransi ` +
                    `${grTolerancePercent}% (maks ${qtyNumber(limit)}).`;
            }
        });

        return issues;
    }, [
        remainingItems,
        rows,
        overrideTolerance,
        toleranceRatio,
        grTolerancePercent,
    ]);

    const hasRowIssues = Object.keys(rowIssues).length > 0;
    const needsOverrideReason =
        overrideTolerance && overrideReason.trim() === '';

    const serverError = (key: string): string | undefined => {
        const value = serverErrors[key];

        return Array.isArray(value)
            ? value.join(' ')
            : typeof value === 'string'
              ? value
              : undefined;
    };

    const receivedOf = (item: OrderItem): number =>
        Number(rows[item.id]?.received_qty) || 0;

    const partialTotalQty = remainingItems.reduce(
        (total, item) => total + receivedOf(item),
        0,
    );
    const partialRemainingQty = remainingItems.reduce(
        (total, item) => total + item.remaining_qty,
        0,
    );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;

        if (remainingItems.length === 0) {
            setClientError('PO ini tidak memiliki sisa qty untuk diterima.');

            return;
        }
        if (!warehouseId) {
            setClientError('Pilih gudang tujuan terlebih dahulu.');

            return;
        }
        if (!receiptDate) {
            setClientError('Tentukan tanggal penerimaan terlebih dahulu.');

            return;
        }
        if (hasRowIssues) {
            setClientError(
                'Perbaiki qty yang belum valid atau melebihi sisa PO + toleransi sebelum menyimpan.',
            );

            return;
        }
        if (partialTotalQty <= 0) {
            setClientError('Isi minimal satu qty penerimaan lebih dari 0.');

            return;
        }
        if (needsOverrideReason) {
            setClientError(
                'Alasan override wajib diisi bila qty melewati toleransi.',
            );

            return;
        }

        setClientError(null);
        setServerErrors({});
        setBusy(true);

        router.post(
            route('purchasing.receive', order.id),
            {
                warehouse_id: warehouseId,
                receipt_date: receiptDate,
                delivery_note_ref: deliveryNoteRef.trim() || null,
                notes: grNotes.trim() || null,
                items: remainingItems.map((item) => {
                    const row = rows[item.id];

                    return {
                        po_item_id: item.id,
                        received_qty: row?.received_qty || '0',
                        defect_qty:
                            row && row.defect_qty.trim() !== ''
                                ? row.defect_qty
                                : '0',
                        lot_number: row?.lot_number.trim() || null,
                        color_lot: row?.color_lot.trim() || null,
                        roll_serial: row?.roll_serial.trim() || null,
                        actual_length: row?.actual_length.trim() || null,
                        actual_unit_price:
                            row?.actual_unit_price.trim() || null,
                    };
                }),
                override_tolerance: overrideTolerance,
                override_reason: overrideTolerance
                    ? overrideReason.trim()
                    : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
                onError: (errors) => {
                    setServerErrors(
                        errors as Record<string, string | string[] | undefined>,
                    );
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    return (
        <FormDialog
            open
            size="form"
            title={`Form Penerimaan Barang · ${order.number}`}
            description="Catat barang datang: qty aktual per item, defect, lot, dan dokumen vendor."
            submitLabel="Simpan Penerimaan"
            processing={busy}
            onClose={() => {
                if (!busy) onClose();
            }}
            onSubmit={submit}
            headerExtra={
                <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                        <PackageCheck className="h-4 w-4" />
                    </span>
                    <span>
                        <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                            Total qty diterima
                        </span>
                        <span className="t-strong num block text-xs font-bold">
                            {qtyNumber(partialTotalQty)}
                        </span>
                    </span>
                    <span className="chip chip-brand text-[10px]">
                        {remainingItems.length} item
                    </span>
                </div>
            }
            footerNote={
                <span className="flex flex-wrap items-center gap-1.5">
                    <PackageCheck className="h-3.5 w-3.5 shrink-0" />
                    Sisa PO:{' '}
                    <strong className="t-strong">
                        {qtyNumber(partialRemainingQty)} qty
                    </strong>
                    <span>
                        · toleransi {grTolerancePercent}% dari sisa · gudang
                        tujuan wajib dipilih
                    </span>
                </span>
            }
        >
            <div className="space-y-4 sm:space-y-5">
                {clientError && (
                    <div
                        className="flex items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs font-medium text-[var(--bad)]"
                        role="alert"
                    >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{clientError}</span>
                    </div>
                )}

                <FormErrorSummary
                    errors={serverErrors}
                    title="Penerimaan belum dapat disimpan"
                    description="Perbaiki isian yang ditandai di bawah, lalu simpan ulang."
                />

                <FormGuide
                    title="Panduan singkat"
                    description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi, data lot dan harga boleh menyusul bila vendor belum mencantumkannya."
                    steps={[
                        {
                            title: 'Lengkapi dokumen & gudang',
                            description:
                                'Tentukan tanggal terima, gudang tujuan, dan nomor surat jalan vendor.',
                        },
                        {
                            title: 'Isi qty diterima',
                            description:
                                'Masukkan qty aktual per item. Sisa PO ditampilkan sebagai acuan.',
                        },
                        {
                            title: 'Lengkapi lot & harga',
                            description:
                                'Isi nomor lot, roll, panjang aktual, dan harga beli bila ada.',
                        },
                        {
                            title: 'Catatan & override',
                            description:
                                'Override hanya bila qty melewati toleransi, dan wajib beralasan.',
                        },
                    ]}
                    note="Stok gudang bertambah sebesar qty diterima dikurangi defect, lalu dikali rasio konversi. Status PO menjadi Diterima Sebagian atau Selesai setelah disimpan."
                />

                <FormSection
                    step={1}
                    title="Dokumen & Gudang"
                    description="Isi tanggal penerimaan, gudang tujuan, dan nomor surat jalan vendor."
                >
                    <div className="grid gap-4 md:grid-cols-12">
                        <div className="md:col-span-6">
                            <div className="mb-1.5 flex items-center justify-between px-1">
                                <label className="text-xs font-semibold">
                                    Tanggal Penerimaan{' '}
                                    <span className="text-[var(--brand)]">
                                        *
                                    </span>
                                </label>
                                <span className="t-muted text-[10px]">
                                    dasar nomor GR
                                </span>
                            </div>
                            <DatePicker
                                label="Tanggal Penerimaan"
                                value={receiptDate}
                                onChange={setReceiptDate}
                                fullWidth
                                showLabel={false}
                            />
                            <p className="t-muted mt-1.5 px-1 text-[11px]">
                                Tanggal ini dipakai sebagai tanggal dokumen
                                penerimaan dan pergerakan stok.
                            </p>
                            {serverError('receipt_date') && (
                                <p
                                    className="mt-1 px-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {serverError('receipt_date')}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-6">
                            <Field
                                label="Gudang tujuan"
                                htmlFor="receive-warehouse"
                                required
                                error={serverError('warehouse_id')}
                                hint={
                                    order.warehouse
                                        ? `PO ini ditujukan ke ${order.warehouse}. Anda tetap dapat memilih gudang lain bila diperlukan.`
                                        : 'Gudang yang menampung barang datang. Stok dan lot dicatat di gudang ini.'
                                }
                            >
                                <SearchableSelect
                                    id="receive-warehouse"
                                    value={warehouseId}
                                    onChange={setWarehouseId}
                                    options={warehouseOptions}
                                    placeholder="Pilih gudang tujuan"
                                    searchPlaceholder="Cari gudang…"
                                    emptyMessage="Gudang tidak ditemukan"
                                    invalid={!!serverError('warehouse_id')}
                                    describedBy={
                                        serverError('warehouse_id')
                                            ? 'receive-warehouse-error'
                                            : undefined
                                    }
                                />
                            </Field>
                        </div>

                        <div className="md:col-span-12">
                            <Field
                                label="No. surat jalan vendor"
                                htmlFor="delivery-note-ref"
                                optional
                                error={serverError('delivery_note_ref')}
                                hint="Sesuai dokumen vendor, maksimal 100 karakter. Membantu pencocokan saat klaim."
                            >
                                <input
                                    id="delivery-note-ref"
                                    className="input"
                                    maxLength={100}
                                    value={deliveryNoteRef}
                                    onChange={(e) =>
                                        setDeliveryNoteRef(e.target.value)
                                    }
                                    placeholder="cth. SJ-0091"
                                />
                            </Field>
                        </div>
                    </div>
                </FormSection>

                <FormSection
                    step={2}
                    title="Qty Diterima"
                    description="Masukkan qty aktual per item. Sisa PO ditampilkan sebagai acuan."
                >
                    <div className="flex flex-col gap-2">
                        {remainingItems.map((item, index) => {
                            const variant = variantLabel(item);
                            const row = rows[item.id];

                            return (
                                <div
                                    key={`qty-${item.id}`}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="t-strong text-xs font-semibold">
                                            {item.name ?? item.sku}
                                            {variant ? ` · ${variant}` : ''}
                                        </p>
                                        <p className="t-muted num text-[11px]">
                                            Sisa{' '}
                                            <span className="t-strong font-semibold">
                                                {qtyNumber(item.remaining_qty)}
                                            </span>{' '}
                                            {item.unit_name} · setelah input{' '}
                                            <span className="t-strong font-semibold">
                                                {qtyNumber(
                                                    Math.max(
                                                        0,
                                                        item.remaining_qty -
                                                            receivedOf(item),
                                                    ),
                                                )}
                                            </span>{' '}
                                            {item.unit_name}
                                        </p>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        <Field
                                            label="Qty diterima"
                                            htmlFor={`received-${item.id}`}
                                            required
                                            error={
                                                rowIssues[item.id] ??
                                                serverError(
                                                    `items.${index}.received_qty`,
                                                )
                                            }
                                            hint={`Maks ${qtyNumber(item.remaining_qty * (1 + toleranceRatio))} ${item.unit_name} (sisa + toleransi ${grTolerancePercent}%)`}
                                        >
                                            <input
                                                id={`received-${item.id}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={row?.received_qty ?? ''}
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'received_qty',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field
                                            label="Qty defect"
                                            htmlFor={`defect-${item.id}`}
                                            optional
                                            error={serverError(
                                                `items.${index}.defect_qty`,
                                            )}
                                            hint="Bagian dari qty diterima yang cacat. Defect tidak masuk stok."
                                        >
                                            <input
                                                id={`defect-${item.id}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={row?.defect_qty ?? '0'}
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'defect_qty',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </FormSection>

                <FormSection
                    step={3}
                    title="Lot & Harga"
                    description="Lengkapi nomor lot, roll, panjang aktual, dan harga beli per item."
                >
                    <div className="flex flex-col gap-2">
                        {remainingItems.map((item, index) => {
                            const variant = variantLabel(item);
                            const row = rows[item.id];

                            return (
                                <div
                                    key={`lot-${item.id}`}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="t-strong text-xs font-semibold">
                                            {item.name ?? item.sku}
                                            {variant ? ` · ${variant}` : ''}
                                        </p>
                                        <p className="t-muted num text-[11px]">
                                            Harga PO: {rupiah(item.unit_price)}{' '}
                                            / {item.unit_name}
                                        </p>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label="No. lot"
                                            htmlFor={`lot-${item.id}`}
                                            optional
                                            error={serverError(
                                                `items.${index}.lot_number`,
                                            )}
                                            hint="Nomor lot dari label vendor, maksimal 50 karakter."
                                        >
                                            <input
                                                id={`lot-${item.id}`}
                                                className="input"
                                                maxLength={50}
                                                value={row?.lot_number ?? ''}
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'lot_number',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. LOT-A12"
                                            />
                                        </Field>
                                        <Field
                                            label="Color lot"
                                            htmlFor={`colorlot-${item.id}`}
                                            optional
                                            error={serverError(
                                                `items.${index}.color_lot`,
                                            )}
                                            hint="Kode warna kain bila ada."
                                        >
                                            <input
                                                id={`colorlot-${item.id}`}
                                                className="input"
                                                maxLength={50}
                                                value={row?.color_lot ?? ''}
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'color_lot',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. NAVY-02"
                                            />
                                        </Field>
                                        <Field
                                            label="Roll serial"
                                            htmlFor={`roll-${item.id}`}
                                            optional
                                            error={serverError(
                                                `items.${index}.roll_serial`,
                                            )}
                                            hint="Nomor roll untuk pelacakan per gulung."
                                        >
                                            <input
                                                id={`roll-${item.id}`}
                                                className="input"
                                                maxLength={50}
                                                value={row?.roll_serial ?? ''}
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'roll_serial',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="cth. R-045"
                                            />
                                        </Field>
                                        <Field
                                            label="Panjang aktual"
                                            htmlFor={`length-${item.id}`}
                                            optional
                                            error={serverError(
                                                `items.${index}.actual_length`,
                                            )}
                                            hint="Hasil ukur fisik, bila berbeda dari qty."
                                        >
                                            <input
                                                id={`length-${item.id}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={row?.actual_length ?? ''}
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'actual_length',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="0"
                                            />
                                        </Field>
                                        <Field
                                            label={`Harga aktual / ${item.unit_name}`}
                                            htmlFor={`actual-price-${item.id}`}
                                            optional
                                            error={serverError(
                                                `items.${index}.actual_unit_price`,
                                            )}
                                            hint={`Acuan PO: ${rupiah(item.unit_price)}. Harga ini memperbarui HPP rata-rata.`}
                                        >
                                            <input
                                                id={`actual-price-${item.id}`}
                                                className="input"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={
                                                    row?.actual_unit_price ?? ''
                                                }
                                                onChange={(e) =>
                                                    updateRow(
                                                        item.id,
                                                        'actual_unit_price',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </FormSection>

                <FormSection
                    step={4}
                    title="Catatan & Override"
                    description="Gunakan override hanya bila qty melewati toleransi dan sertakan alasannya."
                    accent
                >
                    <div>
                        <Field
                            label="Catatan penerimaan (GR)"
                            htmlFor="gr-notes"
                            optional
                            error={serverError('notes')}
                            hint="Ikut tersimpan di dokumen penerimaan, maksimal 500 karakter. Gunakan untuk kondisi barang."
                        >
                            <textarea
                                id="gr-notes"
                                rows={2}
                                className="input"
                                maxLength={500}
                                value={grNotes}
                                onChange={(e) => setGrNotes(e.target.value)}
                                placeholder="cth. 1 roll basah, diterima dengan catatan"
                            />
                        </Field>
                        <p className="t-muted num mt-1 text-right text-[10px]">
                            {grNotes.length}/500 karakter
                        </p>
                    </div>

                    {canOverrideTolerance ? (
                        <div className="mt-4 rounded-2xl border border-[color-mix(in_srgb,var(--warn)_40%,transparent)] bg-[var(--surface-2)] p-3.5">
                            <label className="flex items-start gap-2.5 text-xs font-semibold">
                                <input
                                    type="checkbox"
                                    className="mt-0.5"
                                    checked={overrideTolerance}
                                    onChange={(e) => {
                                        setOverrideTolerance(e.target.checked);
                                        setClientError(null);
                                    }}
                                />
                                <span>
                                    Override toleransi lebih dari{' '}
                                    {grTolerancePercent}%
                                    <span className="t-muted mt-0.5 block text-[11px] font-normal">
                                        Hanya untuk Admin. Stok tetap bertambah
                                        sesuai qty yang diisi, dan alasan
                                        tercatat di catatan PO sebagai [GR
                                        OVERRIDE].
                                    </span>
                                </span>
                            </label>

                            {overrideTolerance && (
                                <>
                                    <Field
                                        label="Alasan override"
                                        htmlFor="override-reason"
                                        className="mt-3"
                                        required
                                        error={
                                            needsOverrideReason
                                                ? 'Alasan override wajib diisi sebelum menyimpan.'
                                                : serverError('override_reason')
                                        }
                                        hint="Jelaskan dasar persetujuan, maksimal 255 karakter."
                                    >
                                        <textarea
                                            id="override-reason"
                                            rows={2}
                                            className="input"
                                            maxLength={255}
                                            value={overrideReason}
                                            onChange={(e) =>
                                                setOverrideReason(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="cth. Vendor mengirim susulan, disetujui Direksi"
                                        />
                                    </Field>
                                    <p className="t-muted num mt-1 text-right text-[10px]">
                                        {overrideReason.length}/255 karakter
                                    </p>
                                </>
                            )}
                        </div>
                    ) : (
                        <p className="t-muted mt-4 text-[11px]">
                            Override toleransi hanya tersedia untuk Admin. Bila
                            qty melebihi toleransi, kurangi qty atau minta Admin
                            mencatat penerimaannya.
                        </p>
                    )}

                    {hasRowIssues && (
                        <p
                            className="mt-3 text-[11px] font-medium"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                            aria-live="polite"
                        >
                            Perbaiki qty yang belum valid atau melebihi sisa +
                            toleransi sebelum menyimpan.
                        </p>
                    )}
                </FormSection>
            </div>
        </FormDialog>
    );
}
