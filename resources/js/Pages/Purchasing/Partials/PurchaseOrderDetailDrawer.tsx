import ActionToast from '@/Components/ui/ActionToast';
import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { compactRupiah, rupiah } from '@/lib/format';
import { useActionToast } from '@/lib/useActionToast';
import {
    ClipboardList,
    Download,
    Loader2,
    Package,
    PackageCheck,
} from 'lucide-react';
import { useState } from 'react';
import { downloadPurchaseOrderPdf } from './download';
import {
    dateLabel,
    dateTimeLabel,
    qtyNumber,
    receiptStatusLabel,
    statusMeta,
    variantLabel,
    type Order,
} from './types';

export default function PurchaseOrderDetailDrawer({
    order,
    onClose,
}: {
    order: Order;
    onClose: () => void;
}) {
    const status = statusMeta(order.status);
    const [downloading, setDownloading] = useState(false);
    const { notice: downloadNotice, show: showDownloadNotice } =
        useActionToast();
    const downloadPdf = async () => {
        if (downloading) return;

        setDownloading(true);
        showDownloadNotice({
            tone: 'info',
            title: 'Sedang memproses download…',
            message: `Menyiapkan PDF ${order.number}…`,
        });

        try {
            const fileName = await downloadPurchaseOrderPdf(
                order.pdf_url,
                order.number,
            );
            showDownloadNotice({
                tone: 'ok',
                title: 'Download selesai',
                message: `${fileName} sudah disimpan ke perangkat.`,
            });
        } catch (error) {
            showDownloadNotice({
                tone: 'bad',
                title: 'Download gagal',
                message:
                    error instanceof Error
                        ? error.message
                        : 'Terjadi kesalahan saat mengunduh PDF PO.',
            });
        } finally {
            setDownloading(false);
        }
    };
    const approvalLabel =
        !order.requires_approval && !order.approved_at
            ? 'Tidak memerlukan approval'
            : order.approved_by
              ? order.approved_by
              : order.status === 'PENDING_APPROVAL'
                ? 'Menunggu approval Direksi'
                : order.status === 'REJECTED'
                  ? 'Ditolak Direksi'
                  : 'Belum disetujui';

    return (
        <>
            <DetailDrawer
                onClose={onClose}
                ariaLabel="Detail Purchase Order"
                size="lg"
                header={
                    <>
                        <DrawerHeaderIcon>
                            <ClipboardList className="h-4 w-4" />
                        </DrawerHeaderIcon>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="display t-strong truncate text-base font-bold">
                                    Detail Purchase Order
                                </h2>
                                <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                    {order.number}
                                </span>
                            </div>
                            <p className="t-muted mt-0.5 truncate text-xs">
                                {order.vendor ?? '—'} ·{' '}
                                {dateLabel(order.order_date)}
                            </p>
                        </div>
                    </>
                }
                footer={
                    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
                        <button
                            type="button"
                            onClick={onClose}
                            className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                        >
                            Tutup
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                void downloadPdf();
                            }}
                            disabled={downloading}
                            className="btn btn-ink btn-sm inline-flex flex-1 items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {downloading ? (
                                <Loader2
                                    className="skeleton-spin h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Download
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                            )}
                            {downloading ? 'Menyiapkan PDF…' : 'Unduh PDF PO'}
                        </button>
                    </div>
                }
            >
                <DrawerHero
                    label="Total Purchase Order"
                    badge={
                        <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                            {status.label}
                        </span>
                    }
                    value={compactRupiah(order.total_amount)}
                    metaLeft={`${order.items_count} baris · ${order.items_fully_received} selesai`}
                    metaRight={
                        order.receipts.length > 0
                            ? `${order.receipt_count} GR`
                            : 'Belum diterima'
                    }
                />

                <DrawerSection title="Informasi PO">
                    <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                        <InfoRow label="Nomor PO" value={order.number} mono />
                        <InfoRow label="Vendor" value={order.vendor ?? '—'} />
                        <InfoRow
                            label="Termin vendor"
                            value={order.vendor_term || '—'}
                        />
                        <InfoRow
                            label="Gudang tujuan"
                            value={
                                order.warehouse ||
                                'Belum ditentukan / ikut penerimaan'
                            }
                        />
                        <InfoRow
                            label="Tanggal PO"
                            value={dateLabel(order.order_date)}
                            mono
                        />
                        <InfoRow
                            label="Perkiraan datang"
                            value={dateLabel(order.expected_delivery_date)}
                            mono
                        />
                        <InfoRow label="Status" value={status.label} />
                        <InfoRow
                            label="Total nilai"
                            value={rupiah(order.total_amount)}
                            mono
                        />
                        <InfoRow
                            label="Kebutuhan approval"
                            value={
                                order.requires_approval
                                    ? 'Perlu approval Direksi'
                                    : 'Tidak perlu (di bawah ambang)'
                            }
                        />
                        <InfoRow label="Approval" value={approvalLabel} />
                        {order.approved_at && (
                            <InfoRow
                                label="Waktu persetujuan"
                                value={dateTimeLabel(order.approved_at)}
                                mono
                            />
                        )}
                        <InfoRow
                            label="Dibuat oleh"
                            value={order.created_by ?? '—'}
                        />
                        <InfoRow
                            label="Waktu dibuat"
                            value={dateTimeLabel(order.created_at)}
                            mono
                        />
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:col-span-2">
                            <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                Catatan PO
                            </p>
                            <p className="t-strong mt-1 whitespace-pre-wrap text-xs font-semibold">
                                {order.notes || '—'}
                            </p>
                        </div>
                    </div>
                </DrawerSection>

                <DrawerSection
                    title="Barang Dipesan"
                    icon={<Package className="h-3.5 w-3.5" />}
                >
                    {order.items.length === 0 ? (
                        <p className="t-muted text-xs">
                            Tidak ada baris barang pada PO ini.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {order.items.map((item) => {
                                const variant = variantLabel(item);
                                const complete =
                                    item.remaining_qty <= 0.0001 &&
                                    item.ordered_qty > 0;
                                const baseRatio =
                                    Number(item.conversion_ratio) || 1;

                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="t-strong truncate text-xs font-semibold">
                                                    {item.name ?? '—'}
                                                </p>
                                                <p className="t-muted num mt-0.5 truncate font-mono text-[10px]">
                                                    {item.sku ?? '—'}
                                                    {variant
                                                        ? ` · ${variant}`
                                                        : ''}
                                                    {item.category
                                                        ? ` · ${item.category}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <span
                                                className={
                                                    complete
                                                        ? 'chip chip-ok'
                                                        : item.received_qty > 0
                                                          ? 'chip chip-warn'
                                                          : 'chip chip-neutral'
                                                }
                                            >
                                                {complete
                                                    ? 'Selesai'
                                                    : item.received_qty > 0
                                                      ? 'Diterima sebagian'
                                                      : 'Belum diterima'}
                                            </span>
                                        </div>

                                        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                                            <div>
                                                <p className="t-muted text-[10px]">
                                                    Dipesan
                                                </p>
                                                <p className="num t-strong font-semibold">
                                                    {qtyNumber(
                                                        item.ordered_qty,
                                                    )}{' '}
                                                    {item.unit_name}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="t-muted text-[10px]">
                                                    Diterima
                                                </p>
                                                <p className="num t-strong font-semibold">
                                                    {qtyNumber(
                                                        item.received_qty,
                                                    )}{' '}
                                                    {item.unit_name}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="t-muted text-[10px]">
                                                    Sisa
                                                </p>
                                                <p className="num t-strong font-semibold">
                                                    {qtyNumber(
                                                        item.remaining_qty,
                                                    )}{' '}
                                                    {item.unit_name}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="t-muted text-[10px]">
                                                    Subtotal
                                                </p>
                                                <p className="num t-strong font-semibold">
                                                    {rupiah(item.subtotal)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                                            <div
                                                className="h-full rounded-full"
                                                style={{
                                                    width: `${Math.min(100, Math.max(0, item.progress || 0))}%`,
                                                    background: complete
                                                        ? 'var(--ok)'
                                                        : 'var(--brand)',
                                                }}
                                            />
                                        </div>

                                        <p className="t-muted num mt-1.5 text-[10px]">
                                            Harga satuan{' '}
                                            {rupiah(item.unit_price)} /{' '}
                                            {item.unit_name}
                                            {Math.abs(baseRatio - 1) > 0.0001 &&
                                            item.base_unit
                                                ? ` · 1 ${item.unit_name} = ${qtyNumber(baseRatio)} ${item.base_unit}`
                                                : ''}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </DrawerSection>

                <DrawerSection
                    title="Riwayat Penerimaan"
                    icon={<PackageCheck className="h-3.5 w-3.5" />}
                >
                    {order.receipts.length === 0 ? (
                        <p className="t-muted text-xs">
                            Belum ada dokumen penerimaan barang untuk PO ini.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {order.receipts.map((receipt) => (
                                <div
                                    key={receipt.id}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="num t-strong font-mono text-xs font-semibold">
                                                {receipt.gr_number}
                                            </p>
                                            <p className="t-muted mt-0.5 text-[11px]">
                                                {dateLabel(
                                                    receipt.receipt_date,
                                                )}
                                                {receipt.warehouse
                                                    ? ` · ${receipt.warehouse}`
                                                    : ''}
                                            </p>
                                            <p className="t-muted mt-0.5 text-[10px]">
                                                Diterima oleh{' '}
                                                {receipt.received_by ?? '—'}
                                                {receipt.delivery_note_ref
                                                    ? ` · SJ ${receipt.delivery_note_ref}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <span className="chip chip-neutral">
                                            {receiptStatusLabel(receipt.status)}
                                        </span>
                                    </div>

                                    {receipt.notes && (
                                        <p className="t-muted mt-1 whitespace-pre-wrap text-[11px] italic">
                                            “{receipt.notes}”
                                        </p>
                                    )}

                                    <div className="mt-2 space-y-1.5 border-t border-[var(--border)] pt-2">
                                        {receipt.items.map((line) => {
                                            const lotInfo = [
                                                line.lot_number
                                                    ? `Lot ${line.lot_number}`
                                                    : null,
                                                line.color_lot
                                                    ? `Warna ${line.color_lot}`
                                                    : null,
                                                line.roll_serial
                                                    ? `Roll ${line.roll_serial}`
                                                    : null,
                                                line.actual_length !== null &&
                                                line.actual_length !== undefined
                                                    ? `Panjang ${qtyNumber(line.actual_length)}`
                                                    : null,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ');

                                            return (
                                                <div key={line.id}>
                                                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[11px]">
                                                        <span className="t-strong min-w-0 truncate font-semibold">
                                                            {line.name ??
                                                                line.sku ??
                                                                '—'}
                                                        </span>
                                                        <span className="num t-muted text-right">
                                                            {qtyNumber(
                                                                line.received_qty,
                                                            )}{' '}
                                                            {line.unit_name}
                                                            {line.defect_qty > 0
                                                                ? ` · defect ${qtyNumber(line.defect_qty)}`
                                                                : ''}
                                                            {` · ${rupiah(line.actual_unit_price)}`}
                                                        </span>
                                                    </div>
                                                    {(line.base_qty > 0 ||
                                                        lotInfo) && (
                                                        <p className="t-muted num mt-0.5 text-[10px]">
                                                            {line.base_qty > 0
                                                                ? `Masuk stok ${qtyNumber(line.base_qty)} ${line.base_unit ?? ''}`
                                                                : ''}
                                                            {line.base_qty >
                                                                0 && lotInfo
                                                                ? ' · '
                                                                : ''}
                                                            {lotInfo}
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </DrawerSection>
            </DetailDrawer>
            <ActionToast notice={downloadNotice} />
        </>
    );
}
