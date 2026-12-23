import DatePicker from '@/Components/ui/DatePicker';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import SearchableSelect from '@/Components/ui/SearchableSelect';
import { today } from '@/lib/date';
import { useForm } from '@inertiajs/react';
import {
    AlertCircle,
    MapPin,
    Package,
    Plus,
    Trash2,
    Warehouse as WarehouseIcon,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    dateLabel,
    qtyNumber,
    variantLabel,
    type Customer,
    type Item,
    type Warehouse,
} from './types';

type Line = { item_id: string; size: string; qty: string };
type LineErrors = { item?: string; size?: string; qty?: string };
type FormData = {
    customer_id: string;
    warehouse_id: string;
    delivery_date: string;
    destination_address: string;
    expedition_name: string;
    vehicle_plate_number: string;
    driver_name: string;
    notes: string;
    items: Line[];
};

const blankLine = (): Line => ({ item_id: '', size: '', qty: '' });

export default function DeliveryFormDialog({
    open,
    onClose,
    customers,
    warehouses,
    items,
}: {
    open: boolean;
    onClose: () => void;
    customers: Customer[];
    warehouses: Warehouse[];
    items: Item[];
}) {
    const finishedWarehouses = useMemo(
        () =>
            warehouses.filter(
                (warehouse) =>
                    !warehouse.warehouse_type ||
                    warehouse.warehouse_type === 'BARANG_JADI',
            ),
        [warehouses],
    );
    const firstCustomer = customers[0];
    const firstWarehouse = finishedWarehouses[0] ?? warehouses[0];
    const [formError, setFormError] = useState<string | null>(null);
    const [lineErrors, setLineErrors] = useState<Record<number, LineErrors>>(
        {},
    );

    const form = useForm<FormData>({
        customer_id: firstCustomer ? String(firstCustomer.id) : '',
        warehouse_id: firstWarehouse ? String(firstWarehouse.id) : '',
        delivery_date: today(),
        destination_address: firstCustomer?.shipping_address ?? '',
        expedition_name: '',
        vehicle_plate_number: '',
        driver_name: '',
        notes: '',
        items: [blankLine()],
    });

    const stockIndex = useMemo(() => {
        const index = new Map<string, number>();

        items.forEach((item) => {
            item.stocks?.forEach((stock) => {
                index.set(`${stock.warehouse_id}:${item.id}`, stock.qty);
            });
        });

        return index;
    }, [items]);

    const availableQty = (itemId: string, warehouseId: string): number => {
        if (!itemId || !warehouseId) return 0;

        return stockIndex.get(`${warehouseId}:${itemId}`) ?? 0;
    };

    const itemById = (itemId: string): Item | undefined =>
        items.find((item) => String(item.id) === itemId);

    const selectedWarehouse = finishedWarehouses.find(
        (warehouse) => String(warehouse.id) === form.data.warehouse_id,
    );

    const customerOptions = useMemo(
        () =>
            customers.map((customer) => ({
                value: String(customer.id),
                label: customer.name,
                meta: customer.code ?? undefined,
                description:
                    [
                        customer.pic_name,
                        customer.phone,
                        customer.shipping_address,
                    ]
                        .filter(Boolean)
                        .join(' · ') || undefined,
            })),
        [customers],
    );

    const warehouseOptions = useMemo(
        () =>
            finishedWarehouses.map((warehouse) => ({
                value: String(warehouse.id),
                label: warehouse.name,
                meta: warehouse.code ?? undefined,
                description: warehouse.warehouse_type
                    ? `Tipe ${warehouse.warehouse_type}`
                    : 'Gudang barang jadi',
            })),
        [finishedWarehouses],
    );

    const deliveryItemOptions = useMemo(
        () => [
            {
                value: '',
                label: form.data.warehouse_id
                    ? 'Pilih varian barang jadi'
                    : 'Pilih gudang asal dulu',
            },
            ...items.map((item) => {
                const available = availableQty(
                    String(item.id),
                    form.data.warehouse_id,
                );

                return {
                    value: String(item.id),
                    label: item.name,
                    meta: item.sku,
                    group: item.category ?? 'Barang jadi',
                    description: `${variantLabel(item)} · Stok ${qtyNumber(available)} ${item.base_unit}`,
                    disabled: available <= 0,
                };
            }),
        ],
        [form.data.warehouse_id, items, stockIndex],
    );

    const totalQty = useMemo(
        () =>
            form.data.items.reduce((total, line) => {
                const value = Number(line.qty);

                return (
                    total + (Number.isFinite(value) && value > 0 ? value : 0)
                );
            }, 0),
        [form.data.items],
    );

    const summaryErrors = useMemo(() => {
        const serverMessages = Object.values(form.errors).filter(
            (message): message is string =>
                typeof message === 'string' && message !== '',
        );

        return formError ? [formError, ...serverMessages] : serverMessages;
    }, [formError, form.errors]);

    const serverLineErrors = useMemo(() => {
        const result: Record<number, LineErrors> = {};

        Object.entries(form.errors).forEach(([key, message]) => {
            const match = key.match(/^items\.(\d+)\.(item_id|size|qty)$/);

            if (!match || !message || typeof message !== 'string') return;

            const index = Number(match[1]);
            const current: LineErrors = result[index] ?? {};

            if (match[2] === 'item_id') {
                current.item = message;
            } else if (match[2] === 'size') {
                current.size = message;
            } else {
                current.qty = message;
            }

            result[index] = current;
        });

        return result;
    }, [form.errors]);

    const resetForm = () => {
        setFormError(null);
        setLineErrors({});
        form.reset();
        form.clearErrors();
    };

    const closeForm = () => {
        resetForm();
        onClose();
    };

    const updateLine = (index: number, patch: Partial<Line>) => {
        form.setData(
            'items',
            form.data.items.map((row, position) =>
                position === index ? { ...row, ...patch } : row,
            ),
        );
        setLineErrors((current) => {
            if (!current[index]) return current;

            const next = { ...current };
            delete next[index];

            return next;
        });
    };

    const selectItem = (index: number, itemId: string) => {
        const item = itemById(itemId);

        form.setData(
            'items',
            form.data.items.map((row, position) => {
                if (position !== index) return row;
                if (!item) return blankLine();

                return {
                    ...row,
                    item_id: itemId,
                    size: item.size ?? '',
                };
            }),
        );
        setLineErrors((current) => {
            if (!current[index]) return current;

            const next = { ...current };
            delete next[index];

            return next;
        });
    };

    const addLine = () => {
        form.setData('items', [...form.data.items, blankLine()]);
    };

    const removeLine = (index: number) => {
        if (form.data.items.length <= 1) return;

        form.setData(
            'items',
            form.data.items.filter((_, position) => position !== index),
        );
        setLineErrors({});
    };

    const changeCustomer = (value: string) => {
        const previous = customers.find(
            (customer) => String(customer.id) === form.data.customer_id,
        );
        const next = customers.find(
            (customer) => String(customer.id) === value,
        );
        const previousAddress = previous?.shipping_address ?? '';
        const shouldReplaceAddress =
            form.data.destination_address.trim() === '' ||
            form.data.destination_address === previousAddress;

        form.setData((current) => ({
            ...current,
            customer_id: value,
            destination_address: shouldReplaceAddress
                ? (next?.shipping_address ?? '')
                : current.destination_address,
        }));
    };

    const changeWarehouse = (value: string) => {
        form.setData((current) => ({
            ...current,
            warehouse_id: value,
            items: current.items.map((line) => {
                if (!line.item_id) return line;

                return availableQty(line.item_id, value) > 0
                    ? line
                    : blankLine();
            }),
        }));
        setLineErrors({});
    };

    const validateLines = () => {
        const next: Record<number, LineErrors> = {};
        const requested = new Map<string, number>();

        form.data.items.forEach((line, index) => {
            const errors: LineErrors = {};

            if (!line.item_id) {
                errors.item = 'Pilih varian barang jadi yang dikirim.';
            } else {
                const item = itemById(line.item_id);
                const qty = Number(line.qty);

                if (!item) {
                    errors.item = 'Barang jadi tidak ditemukan.';
                } else if (
                    String(line.qty).trim() === '' ||
                    !Number.isFinite(qty) ||
                    qty <= 0
                ) {
                    errors.qty = 'Qty minimal 0,01 PCS.';
                } else {
                    requested.set(
                        line.item_id,
                        (requested.get(line.item_id) ?? 0) + qty,
                    );
                }
            }

            if (Object.keys(errors).length > 0) {
                next[index] = errors;
            }
        });

        form.data.items.forEach((line, index) => {
            if (!line.item_id || !requested.has(line.item_id)) return;

            const item = itemById(line.item_id);
            if (!item) return;

            const wanted = requested.get(line.item_id) ?? 0;
            const available = availableQty(
                line.item_id,
                form.data.warehouse_id,
            );

            if (wanted > available + 0.0001) {
                next[index] = {
                    ...(next[index] ?? {}),
                    qty: `Total qty ${qtyNumber(wanted)} melebihi stok ${qtyNumber(available)} ${item.base_unit}.`,
                };
            }
        });

        return next;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const errors = validateLines();
        setLineErrors(errors);

        if (!form.data.customer_id) {
            setFormError('Pilih pelanggan penerima barang.');
            return;
        }
        if (!form.data.warehouse_id) {
            setFormError('Pilih gudang asal barang jadi.');
            return;
        }
        if (form.data.destination_address.trim() === '') {
            setFormError(
                'Alamat tujuan wajib diisi agar pengemudi tahu titik antar.',
            );
            return;
        }
        if (form.data.items.length === 0) {
            setFormError('Tambahkan minimal satu baris barang.');
            return;
        }
        if (Object.keys(errors).length > 0) {
            setFormError(
                'Lengkapi barang dan qty; pastikan total qty tidak melebihi stok gudang asal.',
            );
            return;
        }

        setFormError(null);
        form.post(route('delivery.store'), {
            preserveScroll: true,
            onSuccess: () => {
                resetForm();
                onClose();
            },
        });
    };

    return (
        <FormDialog
            open={open}
            size="form"
            title="Form Surat Jalan"
            description="Terbitkan surat jalan barang jadi lengkap dengan tujuan, ekspedisi, dan rincian qty kirim."
            submitLabel="Terbitkan Surat Jalan"
            processing={form.processing}
            onClose={closeForm}
            onSubmit={submit}
            headerExtra={
                <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                        <Package className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>
                        <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                            {form.data.items.length} baris kirim
                        </span>
                        <span className="t-strong num block text-xs font-bold">
                            Total {qtyNumber(totalQty)} unit
                        </span>
                    </span>
                </div>
            }
            footerNote={
                <span className="flex flex-wrap items-center gap-1.5">
                    <WarehouseIcon
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    Gudang:{' '}
                    <strong className="t-strong">
                        {selectedWarehouse?.name ?? '-'}
                    </strong>
                    <span>
                        · Tanggal kirim:{' '}
                        <strong className="num">
                            {dateLabel(form.data.delivery_date)}
                        </strong>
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
                        <AlertCircle
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{formError}</span>
                    </div>
                )}

                <FormErrorSummary
                    errors={summaryErrors}
                    title="Surat jalan belum dapat diterbitkan"
                    description="Perbaiki isian di bawah, lalu terbitkan ulang."
                />

                <FormGuide
                    title="Panduan singkat"
                    description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi, detail ekspedisi dan catatan boleh dikosongkan."
                    steps={[
                        {
                            title: 'Tentukan tujuan',
                            description:
                                'Pilih pelanggan, gudang asal barang jadi, tanggal kirim, dan alamat antar yang jelas.',
                        },
                        {
                            title: 'Lengkapi ekspedisi',
                            description:
                                'Nama ekspedisi, nomor polisi, dan pengemudi membantu serah terima di gudang.',
                        },
                        {
                            title: 'Isi varian barang jadi',
                            description:
                                'Pilih varian (warna/ukuran) dan qty. Stok gudang asal langsung diperiksa.',
                        },
                        {
                            title: 'Periksa & terbitkan',
                            description:
                                'Nomor surat jalan dibuat otomatis; PDF dan status logistik tersedia dari daftar.',
                        },
                    ]}
                    note="Stok varian barang jadi di gudang asal berkurang saat surat jalan diterbitkan. Pembatalan hanya untuk status Disiapkan dan mengembalikan stok ke gudang asal."
                />

                <FormSection
                    step={1}
                    title="Tujuan"
                    description="Tentukan penerima, gudang asal, tanggal kirim, dan alamat antar."
                >
                    <div className="grid gap-4 md:grid-cols-12">
                        <div className="md:col-span-6">
                            <Field
                                label="Pelanggan"
                                htmlFor="delivery-customer_id"
                                required
                                error={form.errors.customer_id}
                                hint="Alamat kirim pelanggan terisi otomatis bila tersedia."
                            >
                                <SearchableSelect
                                    id="delivery-customer_id"
                                    name="customer_id"
                                    value={form.data.customer_id}
                                    onChange={changeCustomer}
                                    options={customerOptions}
                                    placeholder="Pilih pelanggan"
                                    searchPlaceholder="Cari pelanggan…"
                                    emptyMessage="Pelanggan tidak ditemukan"
                                    clearable={false}
                                    invalid={!!form.errors.customer_id}
                                    describedBy={
                                        form.errors.customer_id
                                            ? 'delivery-customer_id-error'
                                            : undefined
                                    }
                                />
                            </Field>
                        </div>

                        <div className="md:col-span-6">
                            <Field
                                label="Gudang asal"
                                htmlFor="delivery-warehouse_id"
                                required
                                error={form.errors.warehouse_id}
                                hint="Hanya gudang barang jadi aktif yang dapat mengirim."
                            >
                                <SearchableSelect
                                    id="delivery-warehouse_id"
                                    name="warehouse_id"
                                    value={form.data.warehouse_id}
                                    onChange={changeWarehouse}
                                    options={warehouseOptions}
                                    placeholder="Pilih gudang asal"
                                    searchPlaceholder="Cari gudang asal…"
                                    emptyMessage="Gudang tidak ditemukan"
                                    clearable={false}
                                    invalid={!!form.errors.warehouse_id}
                                    describedBy={
                                        form.errors.warehouse_id
                                            ? 'delivery-warehouse_id-error'
                                            : undefined
                                    }
                                />
                            </Field>
                        </div>

                        <div className="md:col-span-5">
                            <p className="label">
                                <span>Tanggal kirim</span>
                                <span
                                    className="text-[var(--brand)]"
                                    aria-hidden="true"
                                >
                                    *
                                </span>
                            </p>
                            <DatePicker
                                label="Tanggal kirim"
                                value={form.data.delivery_date}
                                onChange={(value) =>
                                    form.setData('delivery_date', value)
                                }
                                fullWidth
                                showLabel={false}
                            />
                            {form.errors.delivery_date ? (
                                <p
                                    className="mt-1 px-1 text-[11px] font-medium"
                                    style={{ color: 'var(--bad)' }}
                                    role="alert"
                                >
                                    {form.errors.delivery_date}
                                </p>
                            ) : (
                                <p className="t-muted mt-1 px-1 text-[11px]">
                                    Menentukan tanggal dan nomor surat jalan.
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-7">
                            <Field
                                label="Alamat tujuan"
                                htmlFor="delivery-destination_address"
                                required
                                error={form.errors.destination_address}
                                hint="Alamat lengkap agar pengemudi tidak perlu menebak lokasi antar."
                            >
                                <textarea
                                    id="delivery-destination_address"
                                    name="destination_address"
                                    className="input"
                                    rows={3}
                                    value={form.data.destination_address}
                                    placeholder="Jalan, nomor, kelurahan, kota, dan patokan lokasi…"
                                    onChange={(event) =>
                                        form.setData(
                                            'destination_address',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </div>
                </FormSection>

                <FormSection
                    step={2}
                    title="Ekspedisi"
                    description="Isi bila pengiriman memakai ekspedisi atau pengemudi tertentu. Semua field di sini opsional."
                >
                    <div className="grid gap-4 md:grid-cols-12">
                        <div className="md:col-span-4">
                            <Field
                                label="Ekspedisi"
                                htmlFor="delivery-expedition_name"
                                optional
                                error={form.errors.expedition_name}
                                hint="Nama jasa kirim atau armada sendiri."
                            >
                                <input
                                    id="delivery-expedition_name"
                                    name="expedition_name"
                                    className="input"
                                    maxLength={100}
                                    value={form.data.expedition_name}
                                    placeholder="Contoh: Armada sendiri"
                                    onChange={(event) =>
                                        form.setData(
                                            'expedition_name',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>

                        <div className="md:col-span-4">
                            <Field
                                label="No. polisi"
                                htmlFor="delivery-vehicle_plate_number"
                                optional
                                error={form.errors.vehicle_plate_number}
                                hint="Maks 20 karakter, mis. B 1234 XYZ."
                            >
                                <input
                                    id="delivery-vehicle_plate_number"
                                    name="vehicle_plate_number"
                                    className="input num"
                                    maxLength={20}
                                    value={form.data.vehicle_plate_number}
                                    onChange={(event) =>
                                        form.setData(
                                            'vehicle_plate_number',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>

                        <div className="md:col-span-4">
                            <Field
                                label="Nama pengemudi"
                                htmlFor="delivery-driver_name"
                                optional
                                error={form.errors.driver_name}
                                hint="Dicatat untuk serah terima di pos gudang."
                            >
                                <input
                                    id="delivery-driver_name"
                                    name="driver_name"
                                    className="input"
                                    maxLength={100}
                                    value={form.data.driver_name}
                                    onChange={(event) =>
                                        form.setData(
                                            'driver_name',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </div>
                </FormSection>

                <FormSection
                    step={3}
                    title="Barang"
                    description="Tambahkan varian barang jadi dan qty yang dikirim. Minimal satu baris."
                >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="chip chip-brand inline-flex items-center gap-1.5 text-[10px]">
                            <Package className="h-3 w-3" aria-hidden="true" />
                            Hanya varian barang jadi aktif
                        </span>
                        <span className="t-muted text-[10px]">
                            {form.data.items.length} baris ·{' '}
                            {qtyNumber(totalQty)} unit
                        </span>
                    </div>

                    <div className="space-y-2">
                        {form.data.items.map((line, index) => {
                            const chosen = itemById(line.item_id);
                            const chosenStock = chosen
                                ? availableQty(
                                      line.item_id,
                                      form.data.warehouse_id,
                                  )
                                : null;
                            const itemError =
                                lineErrors[index]?.item ??
                                serverLineErrors[index]?.item;
                            const qtyError =
                                lineErrors[index]?.qty ??
                                serverLineErrors[index]?.qty;

                            return (
                                <div
                                    key={`delivery-line-${index}`}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <p className="t-muted text-[11px] font-semibold">
                                            Baris {index + 1}
                                        </p>
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-xs"
                                            onClick={() => removeLine(index)}
                                            disabled={
                                                form.data.items.length <= 1
                                            }
                                            aria-label={`Hapus baris ${index + 1}`}
                                            title={
                                                form.data.items.length <= 1
                                                    ? 'Surat jalan wajib punya minimal satu baris barang.'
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

                                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-12">
                                        <div className="sm:col-span-2 lg:col-span-6">
                                            <Field
                                                label="Barang"
                                                htmlFor={`items-${index}-item_id`}
                                                required
                                                error={itemError}
                                                hint="Hanya varian dengan stok di gudang asal yang bisa dipilih."
                                            >
                                                <SearchableSelect
                                                    id={`items-${index}-item_id`}
                                                    value={line.item_id}
                                                    onChange={(value) =>
                                                        selectItem(index, value)
                                                    }
                                                    options={
                                                        deliveryItemOptions
                                                    }
                                                    placeholder="Pilih SKU"
                                                    searchPlaceholder="Cari SKU, nama, warna, ukuran…"
                                                    emptyMessage="Barang jadi tidak ditemukan atau stok kosong"
                                                    invalid={!!itemError}
                                                    describedBy={
                                                        itemError
                                                            ? `items-${index}-item_id-error`
                                                            : undefined
                                                    }
                                                />
                                            </Field>
                                        </div>

                                        <div className="lg:col-span-2">
                                            <Field
                                                label="Ukuran"
                                                htmlFor={`items-${index}-size`}
                                                optional
                                                error={
                                                    serverLineErrors[index]
                                                        ?.size
                                                }
                                                hint="Terisi dari varian."
                                            >
                                                <input
                                                    id={`items-${index}-size`}
                                                    className="input num"
                                                    maxLength={10}
                                                    value={line.size}
                                                    disabled={!line.item_id}
                                                    placeholder="M"
                                                    onChange={(event) =>
                                                        updateLine(index, {
                                                            size: event.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </Field>
                                        </div>

                                        <div className="lg:col-span-4">
                                            <Field
                                                label="Qty"
                                                htmlFor={`items-${index}-qty`}
                                                required
                                                error={qtyError}
                                                hint={
                                                    chosen &&
                                                    chosenStock !== null
                                                        ? `Stok tersedia ${qtyNumber(chosenStock)} ${chosen.base_unit}.`
                                                        : 'Pilih barang terlebih dahulu.'
                                                }
                                            >
                                                <input
                                                    id={`items-${index}-qty`}
                                                    className="input num"
                                                    type="number"
                                                    min={0.01}
                                                    step="0.01"
                                                    inputMode="decimal"
                                                    value={line.qty}
                                                    disabled={!line.item_id}
                                                    placeholder="0"
                                                    onChange={(event) =>
                                                        updateLine(index, {
                                                            qty: event.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </Field>
                                        </div>
                                    </div>

                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px]">
                                        {chosen ? (
                                            <>
                                                <div className="min-w-0">
                                                    <p className="t-strong truncate font-semibold">
                                                        {chosen.name}
                                                    </p>
                                                    <p className="t-muted num truncate font-mono text-[10px]">
                                                        {chosen.sku}
                                                        {' · '}
                                                        {variantLabel(chosen)}
                                                        {chosen.category
                                                            ? ` · ${chosen.category}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <span className="num t-strong shrink-0 font-semibold">
                                                    Stok{' '}
                                                    {qtyNumber(
                                                        chosenStock ?? 0,
                                                    )}{' '}
                                                    {chosen.base_unit}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="t-muted flex items-center gap-1.5">
                                                <Package
                                                    className="h-3.5 w-3.5"
                                                    aria-hidden="true"
                                                />
                                                Pilih barang untuk melihat
                                                varian dan stok tersedia.
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        className="btn btn-soft btn-sm mt-3 w-full"
                        onClick={addLine}
                    >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Baris
                    </button>

                    <p className="t-muted mt-2 flex items-start gap-2 text-[11px]">
                        <AlertCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]"
                            aria-hidden="true"
                        />
                        Stok varian barang jadi berkurang begitu surat jalan
                        diterbitkan. Total qty yang melebihi stok gudang asal
                        akan ditolak.
                    </p>
                </FormSection>

                <FormSection
                    step={4}
                    title="Catatan"
                    description="Opsional. Tulis instruksi khusus untuk gudang atau pengemudi."
                    accent
                >
                    <Field
                        label="Catatan surat jalan"
                        htmlFor="delivery-notes"
                        optional
                        error={form.errors.notes}
                        hint="Maks 500 karakter. Catatan tercetak di surat jalan."
                    >
                        <textarea
                            id="delivery-notes"
                            rows={3}
                            className="input"
                            maxLength={500}
                            value={form.data.notes}
                            placeholder="Contoh: bongkar di gudang belakang, hubungi Pak Andi sebelum tiba…"
                            onChange={(event) =>
                                form.setData('notes', event.target.value)
                            }
                        />
                    </Field>
                    <p className="t-muted num mt-1 text-right text-[10px]">
                        {form.data.notes.length}/500 karakter
                    </p>
                    <p className="t-muted mt-1 flex items-start gap-2 px-1 text-[10px]">
                        <MapPin
                            className="mt-0.5 h-3 w-3 shrink-0"
                            aria-hidden="true"
                        />
                        Alamat tujuan tercetak dari section Tujuan; catatan ini
                        hanya pelengkap.
                    </p>
                </FormSection>
            </div>
        </FormDialog>
    );
}
