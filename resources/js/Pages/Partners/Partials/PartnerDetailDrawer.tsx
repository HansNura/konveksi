import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { Store, Truck, Users } from 'lucide-react';

export type PartnerDetail = {
    id: number;
    code: string;
    name: string;
    pic_name?: string | null;
    phone?: string | null;
    address?: string | null;
    term_of_payment?: string | null;
    shipping_address?: string | null;
    email?: string | null;
    is_active: boolean;
    purchase_orders_count?: number;
    delivery_orders_count?: number;
};

export default function PartnerDetailDrawer({
    kind,
    partner,
    onClose,
}: {
    kind: 'vendor' | 'customer';
    partner: PartnerDetail;
    onClose: () => void;
}) {
    const isVendor = kind === 'vendor';
    const usageCount = isVendor
        ? (partner.purchase_orders_count ?? 0)
        : (partner.delivery_orders_count ?? 0);
    const label = isVendor ? 'Vendor' : 'Pelanggan';

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel={`Detail ${label}`}
            size="lg"
            header={
                <>
                    <DrawerHeaderIcon>
                        {isVendor ? (
                            <Store className="h-4 w-4" />
                        ) : (
                            <Users className="h-4 w-4" />
                        )}
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail {label}
                            </h2>
                            <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-2)]">
                                {partner.code}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {partner.name}
                        </p>
                    </div>
                </>
            }
            footer={
                <button
                    type="button"
                    onClick={onClose}
                    className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                >
                    Tutup
                </button>
            }
        >
            <DrawerHero
                label={label}
                badge={
                    <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            partner.is_active ? 'bg-white/20' : 'bg-black/20'
                        }`}
                    >
                        {partner.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                }
                value={partner.code}
                metaLeft={partner.name}
                metaRight={
                    isVendor
                        ? `${usageCount} Purchase Order`
                        : `${usageCount} Surat Jalan`
                }
            />

            <DrawerSection title={`Informasi ${label}`}>
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow label="Kode" value={partner.code} mono />
                    <InfoRow label="Nama" value={partner.name} />
                    <InfoRow label="PIC" value={partner.pic_name || '—'} />
                    <InfoRow label="Telepon" value={partner.phone || '—'} />
                    {isVendor ? (
                        <InfoRow
                            label="Termin pembayaran"
                            value={partner.term_of_payment || '—'}
                        />
                    ) : (
                        <InfoRow label="Email" value={partner.email || '—'} />
                    )}
                    <InfoRow
                        label="Status"
                        value={partner.is_active ? 'Aktif' : 'Nonaktif'}
                    />
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:col-span-2">
                        <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                            {isVendor ? 'Alamat vendor' : 'Alamat kirim'}
                        </p>
                        <p className="t-strong mt-1 whitespace-pre-wrap text-xs font-semibold">
                            {(isVendor
                                ? partner.address
                                : partner.shipping_address) || '—'}
                        </p>
                    </div>
                </div>
            </DrawerSection>

            <DrawerSection
                title="Pemakaian Dokumen"
                icon={<Truck className="h-3.5 w-3.5" />}
            >
                <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
                    <InfoRow
                        label={isVendor ? 'Purchase Order' : 'Surat Jalan'}
                        value={`${usageCount} dokumen`}
                        mono
                    />
                    <InfoRow
                        label="Bisa dihapus?"
                        value={
                            usageCount > 0
                                ? 'Tidak — nonaktifkan saja'
                                : 'Ya, belum dipakai'
                        }
                    />
                </div>
            </DrawerSection>
        </DetailDrawer>
    );
}
