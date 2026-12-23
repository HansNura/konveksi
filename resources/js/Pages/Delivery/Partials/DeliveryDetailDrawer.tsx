import ActionToast from '@/Components/ui/ActionToast';
import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { useActionToast } from '@/lib/useActionToast';
import {
    ClipboardList,
    Download,
    Loader2,
    MapPin,
    Package,
    Truck,
    Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { downloadDeliveryPdf } from './download';
import {
    dateLabel,
    dateTimeLabel,
    qtyNumber,
    statusMeta,
    variantLabel,
    type Delivery,
} from './types';

export default function DeliveryDetailDrawer({
    delivery,
    onClose,
}: {
    delivery: Delivery;
    onClose: () => void;
}) {
    const status = statusMeta(delivery.status);
    const [downloading, setDownloading] = useState(false);
    const { notice: downloadNotice, show: showDownloadNotice } =
        useActionToast();
    const unit = delivery.items[0]?.unit_name ?? 'PCS';

    const downloadPdf = async () => {
        if (downloading) return;

        setDownloading(true);
        showDownloadNotice({
            tone: 'info',
            title: 'Sedang memproses download…',
            message: `Menyiapkan PDF ${delivery.number}…`,
        });

        try {
            const fileName = await downloadDeliveryPdf(
                delivery.pdf_url,
                delivery.number,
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
                        : 'Terjadi kesalahan saat mengunduh PDF Surat Jalan.',
            });
        } finally {
            setDownloading(false);
        }
    };

    return (
        <>
            <DetailDrawer
                onClose={onClose}
                ariaLabel="Detail Surat Jalan"
                size="lg"
                header={
                    <>
                        <DrawerHeaderIcon>
                            <Truck className="h-4 w-4" />
                        </DrawerHeaderIcon>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="display t-strong truncate text-base font-bold">
                                    Detail Surat Jalan
                                </h2>
                                <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                    {delivery.number}
                                </span>
                            </div>
                            <p className="t-muted mt-0.5 truncate text-xs">
                                {delivery.customer ?? '—'} ·{' '}
                                {dateLabel(delivery.date)}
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
                            {downloading
                                ? 'Menyiapkan PDF…'
                                : 'Unduh PDF Surat Jalan'}
                        </button>
                    </div>
                }
            >
                <DrawerHero
                    label="Total qty dikirim"
                    badge={
                        <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                            {status.label}
                        </span>
                    }
                    value={`${qtyNumber(delivery.total_qty)} ${unit}`}
                    metaLeft={`${delivery.items_count} baris barang`}
                    metaRight={dateLabel(delivery.date)}
                />

                <DrawerSection title="Informasi Surat Jalan">
                    <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                        <InfoRow
                            label="Nomor surat jalan"
                            value={delivery.number}
                            mono
                        />
                        <InfoRow
                            label="Pelanggan"
                            value={delivery.customer ?? '—'}
                        />
                        <InfoRow
                            label="PIC / telepon"
                            value={
                                [delivery.customer_pic, delivery.customer_phone]
                                    .filter(Boolean)
                                    .join(' · ') || '—'
                            }
                        />
                        <InfoRow
                            label="Gudang asal"
                            value={delivery.warehouse || '—'}
                        />
                        <InfoRow
                            label="Tanggal kirim"
                            value={dateLabel(delivery.date)}
                            mono
                        />
                        <InfoRow label="Status" value={status.label} />
                        <InfoRow
                            label="Ekspedisi"
                            value={delivery.expedition_name || '—'}
                        />
                        <InfoRow
                            label="No. polisi"
                            value={delivery.vehicle_plate_number || '—'}
                            mono
                        />
                        <InfoRow
                            label="Pengemudi"
                            value={delivery.driver_name || '—'}
                        />
                        <InfoRow
                            label="Dibuat oleh"
                            value={delivery.created_by || '—'}
                        />
                        <InfoRow
                            label="Waktu dibuat"
                            value={dateTimeLabel(delivery.created_at)}
                            mono
                        />
                        <InfoRow
                            label="Terakhir diperbarui"
                            value={dateTimeLabel(delivery.updated_at)}
                            mono
                        />
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:col-span-2">
                            <p className="t-muted flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide">
                                <MapPin
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                />
                                Alamat tujuan
                            </p>
                            <p className="t-strong mt-1 whitespace-pre-wrap text-xs font-semibold">
                                {delivery.destination_address || '—'}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:col-span-2">
                            <p className="t-muted flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide">
                                <ClipboardList
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                />
                                Catatan
                            </p>
                            <p className="t-strong mt-1 whitespace-pre-wrap text-xs font-semibold">
                                {delivery.notes || '—'}
                            </p>
                        </div>
                    </div>
                </DrawerSection>

                {delivery.status === 'RETURNED' && delivery.return_reason && (
                    <DrawerSection
                        title="Retur Pelanggan"
                        icon={<Undo2 className="h-3.5 w-3.5" />}
                    >
                        <div className="rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] p-3 text-xs text-[var(--bad)]">
                            <p className="font-semibold">
                                Barang diretur dan stok dikembalikan ke gudang
                                asal.
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-[11px]">
                                {delivery.return_reason}
                            </p>
                        </div>
                    </DrawerSection>
                )}

                <DrawerSection
                    title="Barang Dikirim"
                    icon={<Package className="h-3.5 w-3.5" />}
                >
                    {delivery.items.length === 0 ? (
                        <p className="t-muted text-xs">
                            Tidak ada baris barang pada surat jalan ini.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {delivery.items.map((line) => {
                                const variant = variantLabel(line);

                                return (
                                    <div
                                        key={line.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--text-2)]">
                                                <Package className="h-3.5 w-3.5" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="t-strong truncate text-xs font-semibold">
                                                    {line.name ?? '—'}
                                                </p>
                                                <p className="t-muted num mt-0.5 truncate font-mono text-[10px]">
                                                    {line.sku ?? '—'}
                                                    {variant !== 'Tanpa varian'
                                                        ? ` · ${variant}`
                                                        : ''}
                                                    {line.category
                                                        ? ` · ${line.category}`
                                                        : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="num t-strong shrink-0 text-xs font-semibold">
                                            {qtyNumber(line.qty)}{' '}
                                            {line.unit_name}
                                        </span>
                                    </div>
                                );
                            })}

                            <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                                <span className="t-muted font-semibold">
                                    Total qty dikirim
                                </span>
                                <span className="num t-strong font-bold">
                                    {qtyNumber(delivery.total_qty)} {unit}
                                </span>
                            </div>
                        </div>
                    )}
                </DrawerSection>
            </DetailDrawer>
            <ActionToast notice={downloadNotice} />
        </>
    );
}
