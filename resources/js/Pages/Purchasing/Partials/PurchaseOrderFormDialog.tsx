import DatePicker from '@/Components/ui/DatePicker';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import { today } from '@/lib/date';
import { rupiah } from '@/lib/format';
import { useForm } from '@inertiajs/react';
import { AlertCircle, ClipboardList, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { dateLabel, type Item, type Vendor, type Warehouse } from './types';

const defaultApprovalThreshold = 5_000_000;
const blankLine = () => ({
    item_id: '',
    unit_name: '',
    conversion_ratio: '1',
    qty: '',
    unit_price: '',
});

const errorText = (value: unknown): string | undefined => {
    if (value === null || value === undefined) return undefined;
    if (typeof value === 'string') {
        const text = value.trim();

        return text === '' ? undefined : text;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    if (Array.isArray(value)) {
        const messages = value
            .map((item) => errorText(item))
            .filter((item): item is string => !!item);

        return messages.length > 0 ? messages.join(' ') : undefined;
    }
    if (typeof value === 'object') {
        const messages = Object.values(value as Record<string, unknown>)
            .map((item) => errorText(item))
            .filter((item): item is string => !!item);

        return messages.length > 0 ? messages.join(' ') : undefined;
    }

    return undefined;
};

export default function PurchaseOrderFormDialog({
    open,
    onClose,
    vendors,
    warehouses,
    items,
    poApprovalThreshold = defaultApprovalThreshold,
}: {
    open: boolean;
    onClose: () => void;
    vendors: Vendor[];
    warehouses: Warehouse[];
    items: Item[];
    poApprovalThreshold?: number;
}) {
    const [formError, setFormError] = useState<string | null>(null);

    const form = useForm({
        vendor_id: vendors[0]?.id ? String(vendors[0].id) : '',
        warehouse_id: warehouses[0]?.id ? String(warehouses[0].id) : '',
        order_date: today(),
        expected_delivery_date: '',
        notes: '',
        items: [blankLine()],
    });

    const resetItems = () => form.setData('items', [blankLine()]);

    const closeForm = () => {
        setFormError(null);
        resetItems();
        form.clearErrors();
        onClose();
    };

    const orderIssue = (): string | null => {
        if (!form.data.order_date) {
            return 'Tentukan tanggal PO terlebih dahulu.';
        }
        if (!form.data.vendor_id) {
            return 'Pilih vendor pengirim terlebih dahulu.';
        }
        if (
            form.data.expected_delivery_date &&
            form.data.order_date &&
            form.data.expected_delivery_date < form.data.order_date
        ) {
            return 'Perkiraan datang tidak boleh lebih awal dari tanggal PO.';
        }
        if (form.data.items.length === 0) {
            return 'Tambahkan minimal satu baris barang sebelum menyimpan PO.';
        }

        for (let index = 0; index < form.data.items.length; index++) {
            const line = form.data.items[index];
            const label = `baris ${index + 1}`;

            if (!line.item_id) return `Pilih barang pada ${label}.`;
            if (line.unit_name.trim() === '') {
                return `Isi satuan pada ${label}, misalnya METER atau PACK.`;
            }
            if (!(Number(line.conversion_ratio) > 0)) {
                return `Rasio konversi ${label} harus lebih dari 0. Isi 1 bila satuan PO sama dengan satuan dasar.`;
            }
            if (!(Number(line.qty) > 0)) {
                return `Qty ${label} harus lebih dari 0.`;
            }
            if (line.unit_price.trim() === '' || Number(line.unit_price) < 0) {
                return `Isi harga satuan pada ${label}. Isi 0 bila barang gratis.`;
            }
        }

        return null;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const issue = orderIssue();

        if (issue) {
            setFormError(issue);

            return;
        }

        setFormError(null);
        form.post(route('purchasing.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setFormError(null);
                form.reset();
                form.clearErrors();
                onClose();
            },
        });
    };

    const updateLine = (index: number, key: string, value: string) => {
        form.setData(
            'items',
            form.data.items.map((line, i) =>
                i === index ? { ...line, [key]: value } : line,
            ),
        );
    };

    const selectItem = (index: number, itemId: string) => {
        const item = items.find((candidate) => String(candidate.id) === itemId);
        const purchaseUnit =
            item?.units?.find((unit) => unit.is_purchase_unit) ??
            item?.units?.[0];

        form.setData(
            'items',
            form.data.items.map((line, i) => {
                if (i !== index) return line;

                if (!item) return { ...line, item_id: itemId };

                return {
                    ...line,
                    item_id: itemId,
                    unit_name: purchaseUnit?.unit_name ?? item.base_unit,
                    conversion_ratio: String(
                        purchaseUnit?.conversion_ratio ?? 1,
                    ),
                    unit_price:
                        item.last_purchase_price !== undefined &&
                        item.last_purchase_price !== null
                            ? String(item.last_purchase_price)
                            : line.unit_price,
                };
            }),
        );
    };

    const lineSubtotal = (line: { qty: string; unit_price: string }): number =>
        (Number(line.qty) || 0) * (Number(line.unit_price) || 0);

    const formTotal = form.data.items.reduce(
        (total, line) => total + lineSubtotal(line),
        0,
    );
    const approvalLimit = Number(poApprovalThreshold) || 0;
    const needsApproval = approvalLimit > 0 && formTotal >= approvalLimit;
    const thresholdPercent = approvalLimit
        ? Math.min(100, Math.round((formTotal / approvalLimit) * 100))
        : 100;

    const fieldError = (key: string): string | undefined =>
        errorText((form.errors as Record<string, unknown>)[key]);

    const vendorOptions = useMemo(
        () => [
            { value: '', label: 'Pilih vendor' },
            ...vendors.map((vendor) => ({
                value: String(vendor.id),
                label: vendor.name,
                meta: vendor.code ?? undefined,
                description: vendor.term_of_payment
                    ? `Termin ${vendor.term_of_payment}`
                    : undefined,
            })),
        ],
        [vendors],
    );

    const warehouseOptions = useMemo(
        () => [
            { value: '', label: 'Belum ditentukan' },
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

    const poItemOptions = useMemo(
        () => [
            { value: '', label: 'Pilih barang' },
            ...items.map((item) => ({
                value: String(item.id),
                label: item.name,
                meta: item.sku,
                group: item.category ?? 'Bahan baku',
                description: [
                    item.color ? `Warna ${item.color}` : null,
                    item.size ? `Ukuran ${item.size}` : null,
                    `Satuan dasar ${item.base_unit}`,
                ]
                    .filter(Boolean)
                    .join(' · '),
            })),
        ],
        [items],
    );

    const summaryErrors = useMemo(() => {
        const bag: Record<string, string> = {};

        Object.entries(form.errors as Record<string, unknown>).forEach(
            ([key, value]) => {
                const text = errorText(value);

                if (text) bag[key] = text;
            },
        );

        return bag;
    }, [form.errors]);

    return (
        <FormDialog
            open={open}
            size="form"
            title="Form Purchase Order"
            description="Susun PO vendor baris demi baris, lalu lihat status akhir yang akan dipakai sistem begitu disimpan."
            submitLabel="Simpan PO"
            processing={form.processing}
            onClose={closeForm}
            onSubmit={submit}
            headerExtra={
                <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                        <ClipboardList className="h-4 w-4" />
                    </span>
                    <span>
                        <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                            Total PO · {thresholdPercent}% ambang
                        </span>
                        <span className="t-strong num block text-xs font-bold">
                            {rupiah(formTotal)}
                        </span>
                    </span>
                    <span
                        className={
                            needsApproval ? 'chip chip-warn' : 'chip chip-ok'
                        }
                    >
                        {needsApproval ? 'Perlu approval' : 'Di bawah ambang'}
                    </span>
                </div>
            }
            footerNote={
                <span className="flex flex-wrap items-center gap-1.5">
                    <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                    Status akhir:{' '}
                    <strong className="t-strong">
                        {needsApproval
                            ? 'Menunggu Approval Direksi'
                            : 'Dipesan ke vendor'}
                    </strong>
                    <span>
                        · {form.data.items.length} baris · {rupiah(formTotal)}
                    </span>
                </span>
            }
        >
            <div className="space-y-4 sm:space-y-5">
                {formError && (
                    <div
                        className="flex items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-4 py-3 text-xs font-medium text-[var(--bad)]"
                        role="alert"
                    >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{formError}</span>
                    </div>
                )}

                <FormErrorSummary
                    errors={summaryErrors}
                    title="PO belum dapat disimpan"
                    description="Perbaiki isian yang ditandai di bawah, lalu simpan ulang."
                />

                <FormGuide
                    title="Panduan singkat"
                    description="Ikuti lima langkah berikut. Bagian bertanda * wajib diisi, catatan dan perkiraan datang boleh dilewati."
                    steps={[
                        {
                            title: 'Pilih vendor & gudang tujuan',
                            description:
                                'Vendor yang menerima PO dan gudang yang nanti menampung barang datang.',
                        },
                        {
                            title: 'Tentukan tanggal PO',
                            description:
                                'Perkiraan datang opsional dan tidak boleh lebih awal dari tanggal PO.',
                        },
                        {
                            title: 'Tambahkan baris barang',
                            description:
                                'Pilih bahan baku aktif; satuan beli, rasio, dan harga beli terakhir terisi otomatis.',
                        },
                        {
                            title: 'Periksa total & ambang approval',
                            description:
                                'Total di atas ambang harus disetujui Direksi sebelum bisa diterima.',
                        },
                        {
                            title: 'Simpan & tindak lanjuti',
                            description:
                                'PO tersimpan sebagai Dipesan atau Menunggu Approval sesuai total.',
                        },
                    ]}
                    note="Subtotal baris = qty × harga satuan. Total akhir, nomor PO, dan status approval dihitung ulang oleh server saat disimpan."
                />

                <FormSection
                    step={1}
                    title="Dokumen & Vendor"
                    description="Tentukan vendor pengirim, gudang tujuan, tanggal PO, dan perkiraan kedatangan."
                >
                    <div className="grid gap-4 md:grid-cols-12">
                        <div className="md:col-span-7">
                            <Field
                                label="Vendor"
                                htmlFor="po-vendor"
                                required
                                error={fieldError('vendor_id')}
                                hint="Hanya vendor aktif yang tampil di daftar ini."
                            >
                                <SearchableSelect
                                    id="po-vendor"
                                    value={form.data.vendor_id}
                                    onChange={(value) =>
                                        form.setData('vendor_id', value)
                                    }
                                    options={vendorOptions}
                                    placeholder="Pilih vendor"
                                    searchPlaceholder="Cari vendor…"
                                    emptyMessage="Vendor tidak ditemukan"
                                    invalid={!!fieldError('vendor_id')}
                                    describedBy={
                                        fieldError('vendor_id')
                                            ? 'po-vendor-error'
                                            : undefined
                                    }
                                />
                            </Field>
                        </div>
                        <div className="md:col-span-5">
                            <Field
                                label="Gudang tujuan"
                                htmlFor="po-warehouse"
                                optional
                                error={fieldError('warehouse_id')}
                                hint="Gudang yang akan menerima barang. Boleh dikosongkan bila belum diputuskan."
                            >
                                <SearchableSelect
                                    id="po-warehouse"
                                    value={form.data.warehouse_id}
                                    onChange={(value) =>
                                        form.setData('warehouse_id', value)
                                    }
                                    options={warehouseOptions}
                                    placeholder="Belum ditentukan"
                                    searchPlaceholder="Cari gudang tujuan…"
                                    emptyMessage="Gudang tidak ditemukan"
                                    invalid={!!fieldError('warehouse_id')}
                                    describedBy={
                                        fieldError('warehouse_id')
                                            ? 'po-warehouse-error'
                                            : undefined
                                    }
                                />
                            </Field>
                        </div>

                        <div className="md:col-span-6">
                            <div className="mb-1.5 flex items-center justify-between px-1">
                                <label className="text-xs font-semibold">
                                    Tanggal PO{' '}
                                    <span className="text-[var(--brand)]">
                                        *
                                    </span>
                                </label>
                                <span className="t-muted text-[10px]">
                                    1 tanggal
                                </span>
                            </div>
                            <DatePicker
                                label="Tanggal PO"
                                value={form.data.order_date}
                                onChange={(value) =>
                                    form.setData('order_date', value)
                                }
                                fullWidth
                                showLabel={false}
                            />
                            <p className="t-muted mt-1.5 flex items-center justify-between px-1 text-[11px]">
                                <span>Format tampilan:</span>
                                <span className="num font-semibold">
                                    {dateLabel(form.data.order_date)}
                                </span>
                            </p>
                            {fieldError('order_date') && (
                                <p
                                    className="mt-1 px-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {fieldError('order_date')}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-6">
                            <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                                <label className="text-xs font-semibold">
                                    Perkiraan Datang
                                </label>
                                {form.data.expected_delivery_date ? (
                                    <button
                                        type="button"
                                        className="text-[11px] font-semibold text-[var(--brand)] hover:underline"
                                        onClick={() =>
                                            form.setData(
                                                'expected_delivery_date',
                                                '',
                                            )
                                        }
                                    >
                                        Kosongkan
                                    </button>
                                ) : (
                                    <span className="chip chip-neutral text-[10px]">
                                        Opsional
                                    </span>
                                )}
                            </div>
                            <DatePicker
                                label="Perkiraan Datang"
                                value={form.data.expected_delivery_date}
                                onChange={(value) =>
                                    form.setData(
                                        'expected_delivery_date',
                                        value,
                                    )
                                }
                                min={form.data.order_date || undefined}
                                fullWidth
                                showLabel={false}
                            />
                            <p className="t-muted mt-1 px-1 text-[11px]">
                                Tidak boleh lebih awal dari tanggal PO. Tanggal
                                ini menjadi ETA pada tabel dan detail PO.
                            </p>
                            {fieldError('expected_delivery_date') && (
                                <p
                                    className="mt-1 px-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {fieldError('expected_delivery_date')}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-12">
                            <Field
                                label="Catatan PO"
                                htmlFor="po-notes"
                                optional
                                error={fieldError('notes')}
                                hint="Ikut tercetak di PDF PO dan tampil di detail PO. Jelaskan misalnya pengiriman bertahap."
                            >
                                <textarea
                                    id="po-notes"
                                    rows={2}
                                    className="input"
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    placeholder="cth. Kirim bertahap, pecah 2 pengiriman"
                                />
                            </Field>
                        </div>
                    </div>
                </FormSection>

                <FormSection
                    step={2}
                    title="Baris Barang"
                    description="Tambahkan minimal satu baris. Memilih barang mengisi satuan beli, rasio konversi, dan harga beli terakhir secara otomatis."
                >
                    <div className="flex flex-col gap-2">
                        {form.data.items.map((line, index) => (
                            <div
                                key={`po-line-${index}`}
                                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                            >
                                <div className="mb-2 flex items-center justify-between gap-2">
                                    <p className="t-muted text-[11px] font-semibold">
                                        Baris {index + 1}
                                    </p>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-xs"
                                        onClick={() =>
                                            form.setData(
                                                'items',
                                                form.data.items.filter(
                                                    (_, i) => i !== index,
                                                ),
                                            )
                                        }
                                        disabled={form.data.items.length <= 1}
                                        aria-label={`Hapus baris ${index + 1}`}
                                        title={
                                            form.data.items.length <= 1
                                                ? 'PO wajib punya minimal satu baris barang.'
                                                : `Hapus baris ${index + 1}`
                                        }
                                    >
                                        <Trash2
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        />
                                        Hapus
                                    </button>
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                    <Field
                                        label="Barang"
                                        htmlFor={`po-line-item-${index}`}
                                        className="sm:col-span-2 lg:col-span-4"
                                        required
                                        error={fieldError(
                                            `items.${index}.item_id`,
                                        )}
                                        hint="Hanya bahan baku dan aksesoris aktif."
                                    >
                                        <SearchableSelect
                                            id={`po-line-item-${index}`}
                                            value={line.item_id}
                                            onChange={(value) =>
                                                selectItem(index, value)
                                            }
                                            options={poItemOptions}
                                            placeholder="Pilih barang"
                                            searchPlaceholder="Cari SKU, nama, kategori, warna, ukuran…"
                                            emptyMessage="Barang tidak ditemukan"
                                            invalid={
                                                !!fieldError(
                                                    `items.${index}.item_id`,
                                                )
                                            }
                                            describedBy={
                                                fieldError(
                                                    `items.${index}.item_id`,
                                                )
                                                    ? `po-line-item-${index}-error`
                                                    : undefined
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Satuan"
                                        htmlFor={`po-line-unit-${index}`}
                                        required
                                        hint="Satuan beli, mis. ROLL atau PACK."
                                        error={fieldError(
                                            `items.${index}.unit_name`,
                                        )}
                                    >
                                        <input
                                            id={`po-line-unit-${index}`}
                                            className="input"
                                            value={line.unit_name}
                                            onChange={(e) =>
                                                updateLine(
                                                    index,
                                                    'unit_name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="cth. ROLL"
                                        />
                                    </Field>
                                    <Field
                                        label="Rasio konversi"
                                        htmlFor={`po-line-ratio-${index}`}
                                        required
                                        hint="Isi 1 bila satuan PO sama dengan satuan dasar."
                                        error={fieldError(
                                            `items.${index}.conversion_ratio`,
                                        )}
                                    >
                                        <input
                                            id={`po-line-ratio-${index}`}
                                            className="input"
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={line.conversion_ratio}
                                            onChange={(e) =>
                                                updateLine(
                                                    index,
                                                    'conversion_ratio',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Qty"
                                        htmlFor={`po-line-qty-${index}`}
                                        required
                                        hint="Minimal 0,01."
                                        error={fieldError(`items.${index}.qty`)}
                                    >
                                        <input
                                            id={`po-line-qty-${index}`}
                                            className="input"
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={line.qty}
                                            onChange={(e) =>
                                                updateLine(
                                                    index,
                                                    'qty',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="0"
                                        />
                                    </Field>
                                    <Field
                                        label="Harga satuan"
                                        htmlFor={`po-line-price-${index}`}
                                        required
                                        hint="Isi 0 bila barang gratis."
                                        error={fieldError(
                                            `items.${index}.unit_price`,
                                        )}
                                    >
                                        <input
                                            id={`po-line-price-${index}`}
                                            className="input"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={line.unit_price}
                                            onChange={(e) =>
                                                updateLine(
                                                    index,
                                                    'unit_price',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="0"
                                        />
                                    </Field>
                                </div>
                                <p className="t-muted num mt-2 text-right text-[11px]">
                                    Subtotal baris:{' '}
                                    <span
                                        className="t-strong font-semibold"
                                        style={{
                                            color:
                                                lineSubtotal(line) > 0
                                                    ? 'var(--text)'
                                                    : 'var(--text-2)',
                                        }}
                                    >
                                        {rupiah(lineSubtotal(line))}
                                    </span>
                                </p>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        className="btn btn-soft btn-sm mt-3 w-full"
                        onClick={() =>
                            form.setData('items', [
                                ...form.data.items,
                                blankLine(),
                            ])
                        }
                    >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Baris
                    </button>
                </FormSection>

                <FormSection
                    step={3}
                    title="Total & Ambang Approval"
                    description="Total dibanding ambang menentukan apakah PO perlu persetujuan Direksi sebelum diterima gudang."
                >
                    <div
                        className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5"
                        aria-live="polite"
                    >
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <p className="t-muted text-[11px] font-semibold uppercase">
                                    Total PO (jumlah subtotal baris)
                                </p>
                                <p className="num display t-strong text-lg font-bold">
                                    {rupiah(formTotal)}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="t-muted text-[11px]">
                                    Ambang approval Direksi
                                </p>
                                <p className="num t-strong text-xs font-semibold">
                                    {rupiah(approvalLimit)}
                                </p>
                            </div>
                        </div>

                        <div
                            className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                            style={{ background: 'var(--surface-3)' }}
                            role="presentation"
                        >
                            <div
                                className="h-full rounded-full transition-all"
                                style={{
                                    width: `${thresholdPercent}%`,
                                    background: needsApproval
                                        ? 'var(--warn)'
                                        : 'var(--brand)',
                                }}
                            />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                                className={
                                    needsApproval
                                        ? 'chip chip-warn'
                                        : 'chip chip-ok'
                                }
                            >
                                {needsApproval
                                    ? 'Perlu approval Direksi'
                                    : 'Langsung dipesan'}
                            </span>
                            <span className="t-muted num text-[11px]">
                                {thresholdPercent}% dari ambang
                            </span>
                        </div>

                        <p className="t-muted mt-2 text-[11px] leading-relaxed">
                            {needsApproval
                                ? 'Setelah disimpan, PO berstatus Menunggu Approval. Gudang baru bisa mencatat barang masuk setelah Direksi menyetujui PO ini.'
                                : 'Setelah disimpan, PO langsung berstatus Dipesan dan gudang sudah bisa mencatat barang masuk.'}{' '}
                            Total dan status dihitung ulang server dari baris
                            yang Anda isi.
                        </p>
                    </div>
                </FormSection>
            </div>
        </FormDialog>
    );
}
