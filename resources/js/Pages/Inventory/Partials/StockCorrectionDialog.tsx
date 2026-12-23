import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import { rupiah } from '@/lib/format';
import { useForm } from '@inertiajs/react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type CorrectionItem = {
    id: number;
    name: string;
    sku: string;
    base_unit: string;
    color?: string | null;
    size?: string | null;
};

const reasonOptions = [
    { value: 'KOREKSI', label: 'Koreksi hitung' },
    { value: 'SUSUT', label: 'Susut' },
    { value: 'CACAT', label: 'Cacat' },
    { value: 'RUSAK', label: 'Rusak' },
    { value: 'HILANG', label: 'Hilang' },
];

const qtyNumber = (value: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
        Number(value) || 0,
    );

const qtyInputValue = (value: number) =>
    String(Number((Number(value) || 0).toFixed(2)));

export default function StockCorrectionDialog({
    warehouseToken,
    warehouseName,
    item,
    currentQty,
    avgCost,
    onClose,
}: {
    warehouseToken: string;
    warehouseName: string;
    item: CorrectionItem;
    currentQty: number;
    avgCost: number;
    onClose: () => void;
}) {
    const [clientErrors, setClientErrors] = useState<string[]>([]);
    const [confirming, setConfirming] = useState(false);
    const [confirmPassword, setConfirmPassword] = useState('');
    const [confirmError, setConfirmError] = useState<string | null>(null);
    const form = useForm({
        item_id: String(item.id),
        new_qty: qtyInputValue(currentQty),
        reason: 'KOREKSI',
        notes: '',
    });

    const newQty = Number(form.data.new_qty || 0);
    const delta = useMemo(
        () => Math.round((newQty - currentQty) * 100) / 100,
        [currentQty, newQty],
    );
    const valueDelta = delta * avgCost;
    const variant = [
        item.color ? `Warna ${item.color}` : null,
        item.size ? `Ukuran ${item.size}` : null,
    ]
        .filter(Boolean)
        .join(' · ');
    const errorMessages = [
        ...clientErrors,
        ...Object.entries(form.errors)
            .filter(
                ([key, value]) =>
                    key !== 'password' && typeof value === 'string',
            )
            .map(([, value]) => value as string),
    ];
    const reasonLabel =
        reasonOptions.find((option) => option.value === form.data.reason)
            ?.label ?? form.data.reason;

    const setField = (key: keyof typeof form.data, value: string) => {
        setClientErrors([]);
        form.setData(key, value);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const errors: string[] = [];
        if (form.data.new_qty.trim() === '' || !Number.isFinite(newQty)) {
            errors.push('Stok baru wajib berupa angka.');
        } else if (newQty < 0) {
            errors.push('Stok baru tidak boleh negatif.');
        } else if (Math.abs(delta) < 0.0001) {
            errors.push('Stok baru sama dengan stok saat ini.');
        }
        if (!form.data.reason) {
            errors.push('Alasan koreksi wajib dipilih.');
        }
        if (form.data.notes.trim() === '') {
            errors.push('Catatan koreksi wajib diisi.');
        }

        if (errors.length > 0) {
            setClientErrors(errors);
            return;
        }

        setClientErrors([]);
        setConfirmPassword('');
        setConfirmError(null);
        setConfirming(true);
    };

    const confirmSave = () => {
        if (form.processing) return;

        if (confirmPassword.trim() === '') {
            setConfirmError('Password akun wajib diisi untuk konfirmasi.');
            return;
        }

        setConfirmError(null);
        form.transform((data) => ({ ...data, password: confirmPassword }));
        form.post(route('inventory.warehouses.correct', warehouseToken), {
            preserveScroll: true,
            onSuccess: () => {
                setConfirming(false);
                setConfirmPassword('');
                onClose();
            },
            onError: (errors) => {
                const passwordError = (
                    errors as Record<string, string | undefined>
                ).password;
                if (typeof passwordError === 'string') {
                    setConfirmError(passwordError);
                }
            },
        });
    };

    if (confirming) {
        return (
            <ConfirmDialog
                open
                title="Konfirmasi Koreksi Stok"
                description={`${warehouseName} · ${item.sku}`}
                confirmLabel="Konfirmasi & Simpan"
                tone="danger"
                processing={form.processing}
                onConfirm={confirmSave}
                onClose={() => {
                    if (form.processing) return;
                    setConfirming(false);
                    setConfirmPassword('');
                    setConfirmError(null);
                    form.clearErrors();
                }}
            >
                <div className="space-y-3">
                    <div className="space-y-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                        <div className="flex justify-between gap-3">
                            <span className="t-muted">Barang</span>
                            <span className="t-strong text-right font-semibold">
                                {item.name}
                            </span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="t-muted">SKU</span>
                            <span className="num text-right font-mono text-[11px]">
                                {item.sku}
                                {variant ? ` · ${variant}` : ''}
                            </span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="t-muted">Stok</span>
                            <span className="num t-strong text-right font-semibold">
                                {qtyNumber(currentQty)} → {qtyNumber(newQty)}{' '}
                                {item.base_unit}
                            </span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="t-muted">Selisih</span>
                            <span
                                className={`num text-right font-semibold ${
                                    delta > 0
                                        ? 'text-[var(--ok)]'
                                        : 'text-[var(--bad)]'
                                }`}
                            >
                                {delta > 0 ? '+' : ''}
                                {qtyNumber(delta)} {item.base_unit}
                            </span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="t-muted">Alasan</span>
                            <span className="t-strong text-right font-semibold">
                                {reasonLabel}
                            </span>
                        </div>
                        <div className="flex justify-between gap-3">
                            <span className="t-muted">Catatan</span>
                            <span className="t-strong text-right font-semibold">
                                {form.data.notes}
                            </span>
                        </div>
                    </div>

                    <Field
                        label="Password akun Anda"
                        htmlFor="correction-password"
                        required
                        hint="Masukkan password akun yang sedang login untuk mengonfirmasi koreksi."
                        error={
                            confirmError ??
                            (form.errors as Record<string, string | undefined>)
                                .password
                        }
                    >
                        <div className="relative">
                            <KeyRound
                                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-3)]"
                                aria-hidden="true"
                            />
                            <input
                                id="correction-password"
                                type="password"
                                autoComplete="current-password"
                                autoFocus
                                className="input pl-9"
                                placeholder="Password akun"
                                value={confirmPassword}
                                onChange={(event) => {
                                    setConfirmPassword(event.target.value);
                                    setConfirmError(null);
                                    form.clearErrors();
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        confirmSave();
                                    }
                                }}
                            />
                        </div>
                    </Field>

                    <p className="t-muted flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px]">
                        <ShieldCheck
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                        />
                        Stok akan langsung diubah dan tercatat sebagai koreksi
                        manual di ledger serta audit trail.
                    </p>
                </div>
            </ConfirmDialog>
        );
    }

    return (
        <FormDialog
            open
            size="md"
            title="Koreksi Stok Manual"
            description={`${warehouseName} · ${item.name}`}
            submitLabel="Simpan Koreksi"
            processing={form.processing}
            onClose={onClose}
            onSubmit={submit}
            footerNote={
                <span className="flex items-start gap-1.5">
                    <ShieldCheck
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    Klik Simpan Koreksi, lalu masukkan password akun Anda di
                    modal konfirmasi. Aksi tercatat di ledger & audit trail.
                </span>
            }
        >
            <div className="space-y-4">
                <FormErrorSummary
                    errors={errorMessages}
                    title="Koreksi belum dapat disimpan"
                    description="Periksa kembali isian dan password akun Anda."
                />

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="t-strong truncate text-sm font-semibold">
                                {item.name}
                            </p>
                            <p className="t-muted num mt-0.5 font-mono text-[11px]">
                                {item.sku}
                                {variant ? ` · ${variant}` : ''}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                Stok saat ini
                            </p>
                            <p className="num t-strong text-sm font-bold">
                                {qtyNumber(currentQty)} {item.base_unit}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
                    <div>
                        <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                            Sebelum
                        </p>
                        <p className="num t-strong mt-1 text-sm font-bold">
                            {qtyNumber(currentQty)}
                        </p>
                    </div>
                    <div>
                        <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                            Sesudah
                        </p>
                        <p className="num t-strong mt-1 text-sm font-bold">
                            {Number.isFinite(newQty) ? qtyNumber(newQty) : '—'}
                        </p>
                    </div>
                    <div>
                        <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                            Selisih
                        </p>
                        <p
                            className={`num mt-1 text-sm font-bold ${
                                delta === 0
                                    ? 't-muted'
                                    : delta > 0
                                      ? 'text-[var(--ok)]'
                                      : 'text-[var(--bad)]'
                            }`}
                        >
                            {delta > 0 ? '+' : ''}
                            {qtyNumber(delta)}
                        </p>
                    </div>
                    {delta !== 0 && (
                        <p className="t-muted col-span-3 border-t border-[var(--border)] pt-2 text-[11px]">
                            Estimasi nilai perubahan:{' '}
                            <strong className="num t-strong font-semibold">
                                {delta > 0 ? '+ ' : '− '}
                                {rupiah(Math.abs(valueDelta))}
                            </strong>
                        </p>
                    )}
                </div>

                <Field
                    label="Stok baru"
                    htmlFor="correction-new-qty"
                    required
                    hint={`Dalam ${item.base_unit}. Masukkan hasil koreksi yang benar.`}
                    error={form.errors.new_qty}
                >
                    <input
                        id="correction-new-qty"
                        type="number"
                        min="0"
                        step="0.01"
                        className="input num"
                        value={form.data.new_qty}
                        onChange={(event) =>
                            setField('new_qty', event.target.value)
                        }
                    />
                </Field>

                <Field
                    label="Alasan koreksi"
                    htmlFor="correction-reason"
                    required
                    error={form.errors.reason}
                >
                    <select
                        id="correction-reason"
                        className="select"
                        value={form.data.reason}
                        onChange={(event) =>
                            setField('reason', event.target.value)
                        }
                    >
                        {reasonOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </Field>

                <Field
                    label="Catatan"
                    htmlFor="correction-notes"
                    required
                    hint="Jelaskan penyebab koreksi agar mudah diaudit."
                    error={form.errors.notes}
                >
                    <textarea
                        id="correction-notes"
                        rows={2}
                        maxLength={255}
                        className="input"
                        placeholder="cth. Salah input qty saat penerimaan barang"
                        value={form.data.notes}
                        onChange={(event) =>
                            setField('notes', event.target.value)
                        }
                    />
                </Field>
            </div>
        </FormDialog>
    );
}
