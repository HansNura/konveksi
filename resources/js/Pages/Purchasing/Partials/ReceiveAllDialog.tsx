import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import DatePicker from '@/Components/ui/DatePicker';
import Field from '@/Components/ui/Field';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import { today } from '@/lib/date';
import { router } from '@inertiajs/react';
import { AlertCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { qtyNumber, variantLabel, type Order, type Warehouse } from './types';

export default function ReceiveAllDialog({
    order,
    warehouses,
    onClose,
}: {
    order: Order;
    warehouses: Warehouse[];
    onClose: () => void;
}) {
    const defaultWarehouse =
        order.warehouse_id &&
        warehouses.some((warehouse) => warehouse.id === order.warehouse_id)
            ? String(order.warehouse_id)
            : String(warehouses[0]?.id ?? '');

    const [warehouseId, setWarehouseId] = useState(defaultWarehouse);
    const [receiptDate, setReceiptDate] = useState(today());
    const [deliveryNoteRef, setDeliveryNoteRef] = useState('');
    const [notes, setNotes] = useState('');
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

    const remainingItems = useMemo(
        () => order.items.filter((item) => Number(item.remaining_qty) > 0.0001),
        [order.items],
    );

    const fieldError = (key: string): string | undefined => {
        const value = serverErrors[key];

        return Array.isArray(value)
            ? value.join(' ')
            : typeof value === 'string'
              ? value
              : undefined;
    };

    const confirmReceive = () => {
        if (busy) return;

        if (!warehouseId) {
            setClientError('Pilih gudang tujuan terlebih dahulu.');

            return;
        }
        if (!receiptDate) {
            setClientError('Tentukan tanggal penerimaan terlebih dahulu.');

            return;
        }
        if (remainingItems.length === 0) {
            setClientError('PO ini tidak memiliki sisa qty untuk diterima.');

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
                notes: notes.trim() || null,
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
        <ConfirmDialog
            open
            title="Terima seluruh sisa PO?"
            description={`Semua sisa item PO ${order.number} dicatat masuk ke gudang tujuan. PO menjadi Selesai bila seluruh qty terpenuhi.`}
            confirmLabel="Terima Semua"
            processing={busy}
            onConfirm={confirmReceive}
            onClose={() => {
                if (!busy) onClose();
            }}
        >
            <div className="space-y-3">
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
                />

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                        Item yang akan diterima
                    </p>
                    {remainingItems.length === 0 ? (
                        <p className="t-muted mt-1 text-xs">
                            Tidak ada sisa qty pada PO ini.
                        </p>
                    ) : (
                        <ul className="mt-2 flex flex-col gap-1.5 text-[11px]">
                            {remainingItems.map((item) => {
                                const variant = variantLabel(item);

                                return (
                                    <li
                                        key={item.id}
                                        className="flex items-baseline justify-between gap-2"
                                    >
                                        <span className="t-muted min-w-0 truncate">
                                            {item.name ?? item.sku ?? '—'}
                                            {variant ? ` · ${variant}` : ''}
                                        </span>
                                        <span className="num t-strong shrink-0 font-semibold">
                                            sisa {qtyNumber(item.remaining_qty)}{' '}
                                            / {qtyNumber(item.ordered_qty)}{' '}
                                            {item.unit_name}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                <div>
                    <Field
                        label="Gudang tujuan"
                        htmlFor="receive-all-warehouse"
                        required
                        error={fieldError('warehouse_id')}
                        hint={
                            order.warehouse
                                ? `PO ini ditujukan ke ${order.warehouse}. Anda tetap dapat memilih gudang lain bila diperlukan.`
                                : 'Gudang yang menampung barang datang. Stok dan lot dicatat di gudang ini.'
                        }
                    >
                        <SearchableSelect
                            id="receive-all-warehouse"
                            value={warehouseId}
                            onChange={setWarehouseId}
                            options={warehouseOptions}
                            placeholder="Pilih gudang tujuan"
                            searchPlaceholder="Cari gudang…"
                            emptyMessage="Gudang tidak ditemukan"
                            invalid={!!fieldError('warehouse_id')}
                            describedBy={
                                fieldError('warehouse_id')
                                    ? 'receive-all-warehouse-error'
                                    : undefined
                            }
                        />
                    </Field>
                </div>

                <div>
                    <DatePicker
                        label="Tanggal penerimaan"
                        value={receiptDate}
                        onChange={setReceiptDate}
                        fullWidth
                    />
                    {fieldError('receipt_date') && (
                        <p
                            className="mt-1 text-[11px] font-medium"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {fieldError('receipt_date')}
                        </p>
                    )}
                    <p className="t-muted mt-1 text-[11px]">
                        Tanggal ini dipakai sebagai tanggal dokumen penerimaan
                        dan pergerakan stok.
                    </p>
                </div>

                <Field
                    label="No. surat jalan vendor"
                    htmlFor="receive-all-delivery-ref"
                    optional
                    error={fieldError('delivery_note_ref')}
                    hint="Sesuai dokumen vendor, maksimal 100 karakter."
                >
                    <input
                        id="receive-all-delivery-ref"
                        className="input"
                        maxLength={100}
                        value={deliveryNoteRef}
                        onChange={(event) =>
                            setDeliveryNoteRef(event.target.value)
                        }
                        placeholder="cth. SJ-0091"
                    />
                </Field>

                <Field
                    label="Catatan penerimaan (GR)"
                    htmlFor="receive-all-notes"
                    optional
                    error={fieldError('notes')}
                    hint="Opsional, tersimpan di dokumen penerimaan. Maksimal 500 karakter."
                >
                    <textarea
                        id="receive-all-notes"
                        rows={2}
                        className="input"
                        maxLength={500}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="cth. Diterima lengkap tanpa defect"
                    />
                </Field>

                <p className="t-muted text-xs">
                    Qty diterima mengikuti sisa pesanan dan tidak memakai lot.
                    Untuk penerimaan sebagian, defect, atau pencatatan lot per
                    roll, gunakan aksi Terima Parsial.
                </p>
            </div>
        </ConfirmDialog>
    );
}
