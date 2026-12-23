import DetailDrawer, {
    DrawerHeaderIcon,
    DrawerHero,
    DrawerSection,
    InfoRow,
} from '@/Components/ui/DetailDrawer';
import { rupiah, shortDate } from '@/lib/format';
import {
    Ban,
    Download,
    History,
    Pencil,
    Wallet,
} from 'lucide-react';
import {
    cashAdvanceChannelLabel,
    cashAdvanceMethodLabel,
    cashAdvanceMutationTypeLabel,
    cashAdvanceStatusChip,
    cashAdvanceStatusLabel,
    readableDate,
    type CashAdvanceDetail,
    type CashAdvancePolicy,
} from './cashAdvanceMeta';

export default function CashAdvanceDetailDrawer({
    advance,
    baseSalary,
    policy,
    onClose,
    onKoreksi,
    onPayment,
    onCancel,
    onStatement,
}: {
    advance: CashAdvanceDetail;
    baseSalary: number;
    policy: CashAdvancePolicy;
    onClose: () => void;
    onKoreksi?: (advance: CashAdvanceDetail) => void;
    onPayment?: (advance: CashAdvanceDetail) => void;
    onCancel?: (advance: CashAdvanceDetail) => void;
    onStatement?: (advance: CashAdvanceDetail) => void;
}) {
    const isActive = advance.status === 'ACTIVE';
    const maxPrincipal =
        baseSalary * ((policy.max_principal_percent ?? 100) / 100);
    const maxInstallment =
        baseSalary * ((policy.max_installment_percent ?? 25) / 100);
    const principalLabel =
        policy.max_principal_percent === 100
            ? '1x gaji pokok'
            : `${policy.max_principal_percent}% gaji pokok`;
    const mutations = [...advance.mutations].reverse();

    return (
        <DetailDrawer
            onClose={onClose}
            ariaLabel="Detail Kasbon"
            header={
                <>
                    <DrawerHeaderIcon>
                        <Wallet className="h-4 w-4" />
                    </DrawerHeaderIcon>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="display t-strong truncate text-base font-bold">
                                Detail Kasbon
                            </h2>
                            <span
                                className={`chip ${cashAdvanceStatusChip(
                                    advance.status,
                                )} text-[10px]`}
                            >
                                {cashAdvanceStatusLabel(advance.status)}
                            </span>
                        </div>
                        <p className="t-muted mt-0.5 truncate text-xs">
                            {advance.employee} · {advance.nip}
                        </p>
                    </div>
                </>
            }
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="t-body inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-3)]"
                    >
                        Tutup
                    </button>
                    {isActive && onPayment && (
                        <button
                            type="button"
                            onClick={() => onPayment(advance)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-text)] transition-colors hover:bg-[var(--ink-hover)]"
                        >
                            <Wallet className="h-3.5 w-3.5 text-[var(--brand-2)]" />
                            <span>Catat Pembayaran</span>
                        </button>
                    )}
                </>
            }
        >
            <DrawerHero
                label="Sisa kasbon"
                badge={
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
                        {cashAdvanceStatusLabel(advance.status)}
                    </span>
                }
                value={rupiah(advance.outstanding)}
                metaLeft={cashAdvanceMethodLabel(advance.method)}
                metaRight={`Mulai ${shortDate(advance.started_at)}`}
            />

            <DrawerSection title="Pegawai">
                <div className="space-y-2.5">
                    <InfoRow label="Nama" value={advance.employee} />
                    <InfoRow label="NIP" value={advance.nip} mono />
                    <InfoRow
                        label="Gaji pokok"
                        value={rupiah(baseSalary)}
                        mono
                    />
                    <InfoRow
                        label={`Plafon ${principalLabel}`}
                        value={rupiah(maxPrincipal)}
                        mono
                    />
                    <InfoRow
                        label={`Cicilan maks ${policy.max_installment_percent}%`}
                        value={rupiah(maxInstallment)}
                        mono
                        divider
                    />
                </div>
            </DrawerSection>

            <DrawerSection
                title="Rincian Kasbon"
                action={
                    isActive && (onKoreksi || onCancel) ? (
                        <div className="flex items-center gap-1.5">
                            {onKoreksi && (
                                <button
                                    type="button"
                                    onClick={() => onKoreksi(advance)}
                                    className="t-brand inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)]"
                                >
                                    <Pencil className="h-3 w-3" />
                                    Koreksi
                                </button>
                            )}
                            {onCancel && (
                                <button
                                    type="button"
                                    onClick={() => onCancel(advance)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-[var(--bad-bg)]"
                                    style={{ color: 'var(--bad)' }}
                                >
                                    <Ban className="h-3 w-3" />
                                    Batalkan
                                </button>
                            )}
                        </div>
                    ) : undefined
                }
            >
                <div className="space-y-2.5">
                    <InfoRow
                        label="Pokok pinjaman"
                        value={rupiah(advance.principal)}
                        mono
                    />
                    <InfoRow
                        label="Cicilan per periode"
                        value={
                            advance.method === 'CICIL'
                                ? rupiah(advance.installment)
                                : '—'
                        }
                        mono
                    />
                    <InfoRow
                        label="Sisa kasbon"
                        value={rupiah(advance.outstanding)}
                        mono
                    />
                    <InfoRow
                        label="Metode"
                        value={cashAdvanceMethodLabel(advance.method)}
                    />
                    <InfoRow
                        label="Tanggal mulai"
                        value={readableDate(advance.started_at)}
                        mono
                    />
                    {advance.settled_at && (
                        <InfoRow
                            label={
                                advance.status === 'CANCELLED'
                                    ? 'Tanggal dibatalkan'
                                    : 'Tanggal lunas'
                            }
                            value={readableDate(advance.settled_at)}
                            mono
                        />
                    )}
                    {advance.note && (
                        <InfoRow label="Catatan" value={advance.note} divider />
                    )}
                </div>
            </DrawerSection>

            <DrawerSection
                title={`Riwayat Mutasi (${advance.mutations.length})`}
                icon={<History className="h-3.5 w-3.5" />}
                action={
                    onStatement ? (
                        <button
                            type="button"
                            onClick={() => onStatement(advance)}
                            className="t-brand inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-semibold transition-colors hover:bg-[var(--surface-3)]"
                        >
                            <Download className="h-3 w-3" />
                            Preview &amp; Download
                        </button>
                    ) : undefined
                }
            >
                {mutations.length === 0 ? (
                    <p className="t-muted rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-4 text-center text-xs">
                        Belum ada mutasi tercatat untuk kasbon ini.
                    </p>
                ) : (
                    <div className="space-y-2">
                        {mutations.map((mutation) => (
                            <div
                                key={mutation.id}
                                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="t-strong text-xs font-bold">
                                            {cashAdvanceMutationTypeLabel(
                                                mutation.type,
                                            )}
                                        </p>
                                        <p className="t-muted mt-0.5 text-[11px]">
                                            {readableDate(
                                                mutation.occurred_at,
                                            )}
                                            {mutation.created_by
                                                ? ` · ${mutation.created_by}`
                                                : ''}
                                            {mutation.payment_channel
                                                ? ` · ${cashAdvanceChannelLabel(
                                                      mutation.payment_channel,
                                                  )}`
                                                : ''}
                                        </p>
                                    </div>
                                    <p
                                        className="num text-xs font-bold"
                                        style={{
                                            color:
                                                mutation.amount > 0
                                                    ? 'var(--brand)'
                                                    : mutation.amount < 0
                                                      ? 'var(--bad)'
                                                      : 'var(--text-2)',
                                        }}
                                    >
                                        {mutation.amount > 0
                                            ? '+'
                                            : mutation.amount < 0
                                              ? '−'
                                              : ''}
                                        {rupiah(Math.abs(mutation.amount))}
                                    </p>
                                </div>
                                {mutation.type === 'INSTALLMENT_CHANGE' && (
                                    <p className="t-body mt-1 text-[11px]">
                                        Cicilan{' '}
                                        {rupiah(
                                            mutation.installment_before ?? 0,
                                        )}{' '}
                                        →{' '}
                                        {rupiah(
                                            mutation.installment_after ?? 0,
                                        )}
                                    </p>
                                )}
                                <p className="t-muted mt-1 text-[11px]">
                                    Pokok{' '}
                                    {rupiah(mutation.principal_after)} · Sisa{' '}
                                    {rupiah(mutation.outstanding_after)}
                                </p>
                                {mutation.note && (
                                    <p className="t-body mt-1 text-[11px]">
                                        {mutation.note}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </DrawerSection>
        </DetailDrawer>
    );
}
