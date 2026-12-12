import ChartBars, { type ChartPoint } from '@/Components/ui/ChartBars';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    compactRupiah,
    dateTime,
    number,
    shortDate,
    shortMonth,
} from '@/lib/format';
import { Head, Link } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowUpRight,
    Boxes,
    ClipboardCheck,
    Coins,
    Layers,
    Scissors,
    ShieldCheck,
    Wallet,
} from 'lucide-react';

type Warehouse = {
    id: number;
    name: string;
    type: string;
    items: number;
    value: number;
};

type LowStock = {
    sku: string;
    name: string;
    warehouse: string;
    qty: number;
    unit: string;
    reorder_point: number;
};

type Activity = {
    id: number;
    created_at: string | null;
    user: string;
    action: string;
    module: string;
    record_id: string | null;
    ip: string | null;
};

type ActiveSpk = {
    id: number;
    spk_number: string;
    model_name: string;
    target: number;
    good: number;
    deadline: string | null;
    status: string;
};

type SpkVariance = {
    id: number;
    spk_number: string;
    model_name: string;
    target: number;
    variance: number;
    status: string;
    deadline: string | null;
};

type TrendRow = {
    period: string;
    gross: number;
    deduction: number;
    net: number;
};

const warehouseLabel: Record<string, string> = {
    KAIN: 'Kain',
    AKSESORIS: 'Aksesoris',
    BARANG_JADI: 'Barang Jadi',
};

const spkStatus: Record<string, { label: string; className: string }> = {
    DRAFT: { label: 'Draf', className: 'chip chip-neutral' },
    RELEASED: { label: 'Dirilis', className: 'chip chip-info' },
    IN_PROGRESS: { label: 'Berjalan', className: 'chip chip-info' },
    COMPLETED: { label: 'Selesai', className: 'chip chip-ok' },
    CLOSED: { label: 'Ditutup', className: 'chip chip-neutral' },
    CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
};

const moduleLabel: Record<string, string> = {
    PAYROLL: 'Payroll',
    ATTENDANCE: 'Presensi',
    SPK: 'Produksi',
    INVENTORY: 'Inventori',
    PURCHASING: 'Pengadaan',
    OPNAME: 'Opname',
    DELIVERY: 'Pengiriman',
    AUTH: 'Auth',
    AUDIT: 'Audit',
};

const actionChip: Record<string, string> = {
    CREATE: 'chip chip-info',
    POST: 'chip chip-info',
    UPDATE: 'chip chip-warn',
    PUT: 'chip chip-warn',
    PATCH: 'chip chip-warn',
    DELETE: 'chip chip-bad',
    APPROVE: 'chip chip-ok',
    EXPORT: 'chip chip-neutral',
    LOGIN_SUCCESS: 'chip chip-ok',
    LOGIN_FAILED: 'chip chip-bad',
    VIEW_SALARY: 'chip chip-violet',
};

const actionLabel: Record<string, string> = {
    POST: 'Mutasi',
    PUT: 'Ubah',
    PATCH: 'Ubah',
    DELETE: 'Hapus',
    CREATE: 'Buat',
    APPROVE: 'Setujui',
    EXPORT: 'Ekspor',
    VIEW_SALARY: 'Lihat gaji',
};

export default function Dashboard({
    stats,
    can_view_payroll: canViewPayroll,
    can_view_payroll_analytics: canViewPayrollAnalytics,
    can_view_financials: canViewFinancials,
    can_view_production: canViewProduction,
    can_view_audit: canViewAudit,
    warehouses,
    low_stock,
    latest_payroll,
    payroll_trend,
    spk_active,
    active_spks,
    spk_variances,
    piece_rate_total,
    piece_rate_pcs,
    recent_activity,
}: {
    stats: {
        employees: number;
        stock_value: number;
        pending_payroll: number;
        pending_po: number;
        spk_variance: number;
        wip_meters: number;
        wip_value: number;
    };
    can_view_payroll: boolean;
    can_view_payroll_analytics: boolean;
    can_view_financials: boolean;
    can_view_production: boolean;
    can_view_audit: boolean;
    warehouses: Warehouse[];
    low_stock: LowStock[];
    latest_payroll: {
        number: string;
        period: string;
        status: string;
        employees: number;
        net: number;
    } | null;
    payroll_trend: TrendRow[];
    spk_active: number;
    active_spks: ActiveSpk[];
    spk_variances: SpkVariance[];
    piece_rate_total: number;
    piece_rate_pcs: number;
    recent_activity: Activity[];
}) {
    const trend: ChartPoint[] = [...payroll_trend].reverse().map((row) => ({
        label: shortMonth(row.period.split(' s/d ').pop() ?? row.period),
        values: [
            { value: row.gross, kind: 'brand' as const, name: 'Bruto' },
            { value: row.net, kind: 'ink' as const, name: 'Net' },
        ],
    }));

    const today = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <PageHeader
                title="Ringkasan Operasional"
                subtitle={`${today} · ${number(stats.employees)} pegawai aktif · ${warehouses.length} gudang`}
                breadcrumb={[{ label: 'Beranda' }, { label: 'Dashboard' }]}
                actions={
                    <>
                        <Link
                            href={route('inventory.index')}
                            className="btn btn-soft btn-sm"
                        >
                            <Boxes className="h-3.5 w-3.5" />
                            Inventori
                        </Link>
                        {canViewPayroll && (
                            <Link
                                href={route('payroll.index')}
                                className="btn btn-ink btn-sm"
                            >
                                <Wallet className="h-3.5 w-3.5" />
                                Payroll
                            </Link>
                        )}
                    </>
                }
            />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="card flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-4">
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="t-body text-sm font-medium">
                                Nilai Aset Gudang
                            </span>
                            <span className="chip chip-ok">Live</span>
                        </div>
                        <p className="display t-strong num mt-3 text-3xl font-bold sm:text-[34px]">
                            {canViewFinancials ? (
                                <CountUp
                                    value={stats.stock_value}
                                    format={compactRupiah}
                                />
                            ) : (
                                '—'
                            )}
                        </p>
                        <p className="t-muted mt-1 text-xs">
                            Valuasi persediaan tiga gudang
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-2.5">
                            <Link
                                href={route('inventory.index')}
                                className="btn btn-ink btn-sm"
                            >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                                Inventori
                            </Link>
                            <Link
                                href={route('inventory.index')}
                                className="btn btn-soft btn-sm"
                            >
                                <AlertCircle className="h-3.5 w-3.5" />
                                Stok menipis
                            </Link>
                        </div>
                    </div>

                    <div className="border-t border-line pt-4">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="t-strong text-xs font-semibold">
                                Saldo Gudang{' '}
                                <span className="t-muted font-normal">
                                    | {warehouses.length} gudang
                                </span>
                            </span>
                            <Link
                                href={route('inventory.index')}
                                className="t-brand text-[11px] font-semibold"
                            >
                                Detail
                            </Link>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                            {warehouses.map((warehouse) => (
                                <Link
                                    key={warehouse.id}
                                    href={route('inventory.index')}
                                    className="subcard block p-3"
                                >
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="t-body text-[11px] font-semibold">
                                            {warehouseLabel[warehouse.type] ??
                                                warehouse.name}
                                        </span>
                                        <Layers className="t-muted h-3 w-3" />
                                    </div>
                                    <p className="t-strong num text-xs font-bold">
                                        {canViewFinancials ? (
                                            <CountUp
                                                value={warehouse.value}
                                                format={compactRupiah}
                                            />
                                        ) : (
                                            '—'
                                        )}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        {number(warehouse.items)} SKU
                                    </p>
                                    <span className="chip chip-info mt-2 hidden sm:inline-flex">
                                        {warehouseLabel[warehouse.type] ??
                                            warehouse.type}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="grid grid-cols-2 gap-4 lg:col-span-4">
                    {canViewPayrollAnalytics && (
                        <>
                            <StatCard
                                brand
                                label="Payroll Terakhir"
                                value={
                                    <CountUp
                                        value={latest_payroll?.net ?? 0}
                                        format={compactRupiah}
                                    />
                                }
                                icon={Wallet}
                                footer={
                                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                                        <span className="max-w-full truncate rounded-full bg-white/20 px-2 py-0.5 font-semibold">
                                            {latest_payroll
                                                ? latest_payroll.number
                                                : 'Belum ada'}
                                        </span>
                                        <span className="text-white/80">
                                            periode
                                        </span>
                                    </div>
                                }
                            />
                            <StatCard
                                label="Upah Borongan"
                                value={
                                    <CountUp
                                        value={piece_rate_total}
                                        format={compactRupiah}
                                    />
                                }
                                icon={Coins}
                                tone="violet"
                                footer={
                                    <span className="chip chip-violet">
                                        {number(piece_rate_pcs)} pcs
                                    </span>
                                }
                            />
                        </>
                    )}

                    {canViewProduction && (
                        <StatCard
                            label="SPK Berjalan"
                            value={
                                <CountUp
                                    value={spk_active}
                                    format={(current) =>
                                        `${number(Math.round(current))} SPK`
                                    }
                                />
                            }
                            icon={Scissors}
                            tone="info"
                            footer={
                                <span className="chip chip-info">
                                    Produksi aktif
                                </span>
                            }
                        />
                    )}

                    <StatCard
                        label="Stok Menipis"
                        value={
                            <CountUp
                                value={low_stock.length}
                                format={(current) =>
                                    `${number(Math.round(current))} item`
                                }
                            />
                        }
                        icon={AlertCircle}
                        tone={low_stock.length > 0 ? 'bad' : 'ok'}
                        footer={
                            <span
                                className={
                                    low_stock.length > 0
                                        ? 'chip chip-warn'
                                        : 'chip chip-ok'
                                }
                            >
                                {low_stock.length > 0
                                    ? 'Di bawah reorder'
                                    : 'Semua aman'}
                            </span>
                        }
                    />
                </section>

                {canViewPayrollAnalytics ? (
                    <section className="card flex flex-col justify-between gap-4 p-5 sm:p-6 lg:col-span-4">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="display t-strong text-base font-bold">
                                    Tren Payroll
                                </h2>
                                <p className="t-muted mt-0.5 text-xs">
                                    Bruto vs net · 6 periode terakhir
                                </p>
                            </div>
                            <div className="flex items-center gap-3 text-[11px]">
                                <span className="t-body flex items-center gap-1.5 font-medium">
                                    <span className="swatch swatch-brand" />
                                    Bruto
                                </span>
                                <span className="t-body flex items-center gap-1.5 font-medium">
                                    <span className="swatch swatch-ink" />
                                    Net
                                </span>
                            </div>
                        </div>

                        <div className="subcard p-4">
                            {trend.length > 0 ? (
                                <ChartBars
                                    data={trend}
                                    height={190}
                                    format={compactRupiah}
                                />
                            ) : (
                                <EmptyState
                                    icon={Wallet}
                                    title="Belum ada data payroll"
                                    description="Buat draf payroll pertama untuk melihat tren."
                                />
                            )}
                        </div>
                    </section>
                ) : (
                    <section className="card flex flex-col justify-between gap-4 p-5 sm:p-6 lg:col-span-4">
                        <div>
                            <h2 className="display t-strong text-base font-bold">
                                Stok Menipis
                            </h2>
                            <p className="t-muted mt-0.5 text-xs">
                                Di bawah batas minimum
                            </p>
                        </div>
                        <div className="flex flex-col">
                            {low_stock.slice(0, 5).map((item) => (
                                <div
                                    key={`${item.sku}-${item.warehouse}`}
                                    className="flex items-center justify-between gap-3 border-t border-line py-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="t-strong truncate text-xs font-semibold">
                                            {item.name}
                                        </p>
                                        <p className="t-muted text-[11px]">
                                            {item.warehouse}
                                        </p>
                                    </div>
                                    <span
                                        className="num shrink-0 text-xs font-bold"
                                        style={{ color: 'var(--warn)' }}
                                    >
                                        {number(item.qty)} /{' '}
                                        {number(item.reorder_point)}
                                    </span>
                                </div>
                            ))}
                            {low_stock.length === 0 && (
                                <EmptyState
                                    icon={Boxes}
                                    title="Semua stok aman"
                                    description="Tidak ada item di bawah reorder point."
                                />
                            )}
                        </div>
                    </section>
                )}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="card flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h2 className="display t-strong text-base font-bold">
                                Kontrol Produksi
                            </h2>
                            <p className="t-muted mt-0.5 text-xs">
                                Ringkasan operasional hari ini
                            </p>
                        </div>
                        <span className="t-muted grid h-8 w-8 place-items-center rounded-full bg-[var(--surface-2)]">
                            <ShieldCheck className="h-4 w-4" />
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <Mini
                            label="WIP Kain"
                            value={`${number(stats.wip_meters)} m`}
                        />
                        <Mini
                            label="SPK Selisih"
                            value={number(stats.spk_variance)}
                        />
                        <Mini label="Pegawai" value={number(stats.employees)} />
                        <Mini
                            label="Payroll Antre"
                            value={number(stats.pending_payroll)}
                        />
                        <Mini
                            label="PO Antre"
                            value={number(stats.pending_po)}
                        />
                        <Mini
                            label="WIP (Rp)"
                            value={compactRupiah(stats.wip_value)}
                        />
                    </div>

                    {canViewProduction && (
                        <Link
                            href={route('spk.index')}
                            className="btn btn-soft btn-sm w-full"
                        >
                            Buka Produksi
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    )}
                </section>

                {canViewAudit && recent_activity.length > 0 ? (
                    <section className="card p-5 sm:p-6 lg:col-span-8">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <div>
                                <h2 className="display t-strong text-base font-bold">
                                    Aktivitas Terbaru
                                </h2>
                                <p className="t-muted mt-0.5 text-xs">
                                    Jejak audit terakhir
                                </p>
                            </div>
                            <Link
                                href={route('audit.index')}
                                className="btn btn-soft btn-sm"
                            >
                                Lihat audit
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <p className="table-hint">
                            Geser ke samping untuk kolom lain →
                        </p>
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu</th>
                                        <th scope="col">Aktor</th>
                                        <th scope="col">Aksi</th>
                                        <th scope="col">Modul</th>
                                        <th scope="col">Detail</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recent_activity.map((log) => (
                                        <tr key={log.id}>
                                            <td className="t-muted whitespace-nowrap">
                                                {log.created_at
                                                    ? dateTime(log.created_at)
                                                    : '—'}
                                            </td>
                                            <td className="t-strong whitespace-nowrap font-semibold">
                                                {log.user}
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        actionChip[
                                                            log.action
                                                        ] ?? 'chip chip-neutral'
                                                    }
                                                >
                                                    {actionLabel[log.action] ??
                                                        log.action}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {moduleLabel[log.module] ??
                                                    log.module}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {log.record_id &&
                                                !log.record_id
                                                    .trim()
                                                    .startsWith('{') &&
                                                log.record_id.length <= 32
                                                    ? log.record_id
                                                    : '—'}
                                                {log.ip ? (
                                                    <span className="t-muted ml-2 text-[11px]">
                                                        {log.ip}
                                                    </span>
                                                ) : null}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                ) : (
                    <section className="card p-5 sm:p-6 lg:col-span-8">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <div>
                                <h2 className="display t-strong text-base font-bold">
                                    Stok Menipis
                                </h2>
                                <p className="t-muted mt-0.5 text-xs">
                                    Item di bawah reorder point
                                </p>
                            </div>
                            <Link
                                href={route('inventory.index')}
                                className="btn btn-soft btn-sm"
                            >
                                Buka Inventori
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <LowStockTable rows={low_stock} />
                    </section>
                )}
            </div>

            {canViewProduction && spk_variances.length > 0 && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <section className="card p-5 sm:p-6 lg:col-span-7">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <div>
                                <h2 className="display t-strong text-base font-bold">
                                    Rekonsiliasi Kain SPK
                                </h2>
                                <p className="t-muted mt-0.5 text-xs">
                                    Selisih kain di luar nol
                                </p>
                            </div>
                            <Link
                                href={route('spk.index')}
                                className="btn btn-soft btn-sm"
                            >
                                Semua SPK
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <p className="table-hint">
                            Geser ke samping untuk kolom lain →
                        </p>
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">SPK</th>
                                        <th scope="col">Model</th>
                                        <th scope="col">Target</th>
                                        <th scope="col">Selisih</th>
                                        <th scope="col">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {spk_variances.map((spk) => {
                                        const status = spkStatus[
                                            spk.status
                                        ] ?? {
                                            label: spk.status,
                                            className: 'chip chip-neutral',
                                        };
                                        return (
                                            <tr key={spk.id}>
                                                <td className="num t-strong whitespace-nowrap font-semibold">
                                                    {spk.spk_number}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {spk.model_name}
                                                </td>
                                                <td className="num whitespace-nowrap">
                                                    {number(spk.target)} pcs
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <span
                                                        className={
                                                            spk.variance > 0
                                                                ? 'chip chip-warn'
                                                                : 'chip chip-bad'
                                                        }
                                                    >
                                                        {spk.variance > 0
                                                            ? '+'
                                                            : ''}
                                                        {number(spk.variance)} m
                                                    </span>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            status.className
                                                        }
                                                    >
                                                        {status.label}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="card p-5 sm:p-6 lg:col-span-5">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="display t-strong text-base font-bold">
                                    Saldo Gudang
                                </h2>
                                <p className="t-muted mt-0.5 text-xs">
                                    Nilai dan jumlah SKU
                                </p>
                            </div>
                            <span className="chip chip-info">
                                {warehouses.length} gudang
                            </span>
                        </div>
                        <div className="flex flex-col">
                            {warehouses.map((warehouse) => (
                                <div
                                    key={warehouse.id}
                                    className="flex items-center justify-between gap-3 border-t border-line py-3"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="t-muted grid h-8 w-8 place-items-center rounded-full bg-[var(--surface-2)]">
                                            <Layers className="h-4 w-4" />
                                        </span>
                                        <div>
                                            <p className="t-strong text-xs font-semibold">
                                                {warehouse.name}
                                            </p>
                                            <p className="t-muted text-[11px]">
                                                {number(warehouse.items)} SKU ·{' '}
                                                {warehouseLabel[
                                                    warehouse.type
                                                ] ?? warehouse.type}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="t-strong num text-xs font-bold">
                                        {canViewFinancials
                                            ? compactRupiah(warehouse.value)
                                            : '—'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}

            {canViewProduction && active_spks.length > 0 && (
                <section className="card p-5 sm:p-6">
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="display t-strong text-base font-bold">
                                SPK Prioritas
                            </h2>
                            <p className="t-muted mt-0.5 text-xs">
                                Tenggat terdekat · progress hasil jahit
                            </p>
                        </div>
                        <Link
                            href={route('spk.index')}
                            className="btn btn-soft btn-sm"
                        >
                            Semua SPK
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {active_spks.map((spk, index) => {
                            const progress =
                                spk.target > 0
                                    ? Math.min(
                                          100,
                                          Math.round(
                                              (spk.good / spk.target) * 100,
                                          ),
                                      )
                                    : 0;
                            const variant =
                                index === 0
                                    ? 'priority-brand'
                                    : index === 1
                                      ? 'priority-ink'
                                      : 'priority-soft';
                            const labelClass =
                                index === 0
                                    ? 'text-white/70'
                                    : index === 1
                                      ? 'opacity-60'
                                      : 't-muted';
                            const titleClass =
                                index === 0
                                    ? 'text-white'
                                    : index === 1
                                      ? ''
                                      : 't-strong';
                            const iconClass =
                                index === 0
                                    ? 'bg-white/20 text-white'
                                    : index === 1
                                      ? ''
                                      : 'bg-[var(--surface-3)] t-body';

                            return (
                                <Link
                                    key={spk.id}
                                    href={route('spk.show', spk.id)}
                                    className={`priority-card ${variant} relative overflow-hidden p-4`}
                                >
                                    {index === 0 && (
                                        <div className="pointer-events-none absolute -right-5 -top-5 h-16 w-16 rounded-full bg-white/10" />
                                    )}
                                    <div className="flex items-start justify-between">
                                        <span
                                            className={`text-[10px] font-semibold tracking-wide ${labelClass}`}
                                        >
                                            {spk.spk_number}
                                        </span>
                                        <span
                                            className={`grid h-7 w-7 place-items-center rounded-full ${iconClass}`}
                                            style={
                                                index === 1
                                                    ? {
                                                          background:
                                                              'color-mix(in srgb, var(--ink-text) 14%, transparent)',
                                                      }
                                                    : undefined
                                            }
                                        >
                                            <Scissors className="h-3.5 w-3.5" />
                                        </span>
                                    </div>
                                    <p
                                        className={`mt-3 text-sm font-bold ${titleClass}`}
                                    >
                                        {spk.model_name}
                                    </p>
                                    <p className={`text-[11px] ${labelClass}`}>
                                        {number(spk.good)} /{' '}
                                        {number(spk.target)} pcs
                                    </p>
                                    <div
                                        className="priority-bar mt-3"
                                        role="progressbar"
                                        aria-label={`Progress SPK ${spk.spk_number}`}
                                        aria-valuenow={progress}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuetext={`${progress}% dari target`}
                                    >
                                        <i
                                            style={{
                                                width: `${progress}%`,
                                            }}
                                        />
                                    </div>
                                    <div
                                        className={`mt-2 flex items-center justify-between text-[10px] ${labelClass}`}
                                    >
                                        <span>
                                            {spk.deadline
                                                ? `Tenggat ${shortDate(spk.deadline)}`
                                                : 'Tanpa tenggat'}
                                        </span>
                                        <span>{progress}%</span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>
            )}
        </AuthenticatedLayout>
    );
}

function Mini({ label, value }: { label: string; value: string }) {
    return (
        <div className="subcard p-3">
            <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                {label}
            </p>
            <p className="t-strong num mt-1 text-sm font-bold">{value}</p>
        </div>
    );
}

function LowStockTable({ rows }: { rows: LowStock[] }) {
    if (rows.length === 0) {
        return (
            <EmptyState
                icon={ClipboardCheck}
                title="Semua stok aman"
                description="Tidak ada item di bawah reorder point."
            />
        );
    }

    return (
        <>
            <p className="table-hint">Geser ke samping untuk kolom lain →</p>
            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th scope="col">SKU</th>
                            <th scope="col">Barang</th>
                            <th scope="col">Gudang</th>
                            <th scope="col" className="text-right">
                                Stok
                            </th>
                            <th scope="col" className="text-right">
                                Reorder
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((item) => (
                            <tr key={`${item.sku}-${item.warehouse}`}>
                                <td className="num t-strong whitespace-nowrap font-semibold">
                                    {item.sku}
                                </td>
                                <td className="whitespace-nowrap">
                                    {item.name}
                                </td>
                                <td className="whitespace-nowrap">
                                    {item.warehouse}
                                </td>
                                <td
                                    className="num whitespace-nowrap text-right font-semibold"
                                    style={{ color: 'var(--warn)' }}
                                >
                                    {number(item.qty)} {item.unit}
                                </td>
                                <td className="num whitespace-nowrap text-right">
                                    {number(item.reorder_point)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}
