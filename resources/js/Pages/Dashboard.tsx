import ChartBars, { type ChartPoint } from '@/Components/ui/ChartBars';
import ChartLine from '@/Components/ui/ChartLine';
import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    compactRupiah,
    dateTime,
    number,
    percent,
    shortDate,
} from '@/lib/format';
import { Head, Link } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeftRight,
    ArrowUpRight,
    Boxes,
    CalendarCheck,
    ClipboardCheck,
    Clock,
    Coins,
    CreditCard,
    Layers,
    ShoppingCart,
    Truck,
    Users,
    Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';

type Warehouse = {
    id: number;
    name: string;
    type: string;
    items: number;
    low_stock: number;
    value: number;
};

type LowStock = {
    sku: string;
    name: string;
    warehouse: string;
    warehouse_type: string | null;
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

type TrendRow = {
    period: string;
    period_start: string;
    period_end: string;
    gross: number;
    deduction: number;
    net: number;
};

type RecentDocument = {
    id: number;
    type: 'PO' | 'SJ' | 'OPN';
    number: string;
    party: string;
    date: string;
    status: string;
    amount: number | null;
    quantity: number | null;
    module: 'purchasing' | 'delivery' | 'opname';
    created_at: string | null;
};

type RecentMovement = {
    id: number;
    item: string;
    sku: string;
    warehouse: string;
    type: string;
    qty_in: number;
    qty_out: number;
    unit: string;
    reference: string;
    created_at: string | null;
};

type AttendanceDay = {
    date: string;
    total: number;
    present: number;
    leave: number;
    absent: number;
    late: number;
};

type PayrollDivision = {
    division: string;
    employees: number;
    net: number;
};

const warehouseLabel: Record<string, string> = {
    KAIN: 'Kain',
    AKSESORIS: 'Aksesoris',
    BARANG_JADI: 'Barang Jadi',
};

const payrollStatusMeta: Record<string, { label: string; className: string }> =
    {
        DRAFT: { label: 'Draf', className: 'chip chip-neutral' },
        SUBMITTED_FOR_APPROVAL: {
            label: 'Menunggu approval',
            className: 'chip chip-warn',
        },
        APPROVED: { label: 'Disetujui', className: 'chip chip-info' },
        PAID: { label: 'Dibayar', className: 'chip chip-ok' },
    };

const documentStatusMeta: Record<string, { label: string; className: string }> =
    {
        PENDING_APPROVAL: {
            label: 'Menunggu approval',
            className: 'chip chip-warn',
        },
        APPROVED: { label: 'Disetujui', className: 'chip chip-ok' },
        ORDERED: { label: 'Dipesan', className: 'chip chip-info' },
        PARTIALLY_RECEIVED: {
            label: 'Diterima sebagian',
            className: 'chip chip-warn',
        },
        COMPLETED: { label: 'Selesai', className: 'chip chip-ok' },
        REJECTED: { label: 'Ditolak', className: 'chip chip-bad' },
        CANCELLED: { label: 'Dibatalkan', className: 'chip chip-bad' },
        WAITING_APPROVAL: {
            label: 'Menunggu approval',
            className: 'chip chip-warn',
        },
        PREPARED: { label: 'Disiapkan', className: 'chip chip-info' },
        IN_TRANSIT: { label: 'Dalam perjalanan', className: 'chip chip-info' },
        DELIVERED: { label: 'Terkirim', className: 'chip chip-ok' },
        RETURNED: { label: 'Retur', className: 'chip chip-bad' },
    };

const documentTypeMeta: Record<
    RecentDocument['type'],
    {
        label: string;
        icon: typeof ShoppingCart;
        background: string;
        color: string;
    }
> = {
    PO: {
        label: 'Purchase Order',
        icon: ShoppingCart,
        background: 'var(--brand-soft)',
        color: 'var(--brand)',
    },
    SJ: {
        label: 'Surat Jalan',
        icon: Truck,
        background: 'var(--info-bg)',
        color: 'var(--info)',
    },
    OPN: {
        label: 'Stock Opname',
        icon: ClipboardCheck,
        background: 'var(--violet-bg)',
        color: 'var(--violet)',
    },
};

const movementTypeLabel: Record<string, string> = {
    VOID: 'Void',
    VOID_REVERSAL: 'Jurnal balik',
    INITIAL_BALANCE: 'Saldo awal',
    GOODS_RECEIPT: 'Penerimaan',
    TRANSFER_IN: 'Transfer masuk',
    TRANSFER_OUT: 'Transfer keluar',
    PRODUCTION_IN: 'Produksi masuk',
    PRODUCTION_OUT: 'Produksi keluar',
    PRODUCTION_RETURN: 'Retur produksi',
    DISPATCH_OUT: 'Pengiriman keluar',
    DISPATCH_CANCEL: 'Pembatalan kirim',
    DISPATCH_RETURN: 'Retur kirim',
    OPNAME_ADJUSTMENT: 'Opname',
    MANUAL_CORRECTION: 'Koreksi manual',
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
    CASH_ADVANCE: 'Kasbon',
    CASH_ADVANCES: 'Kasbon',
    EMPLOYEE: 'Pegawai',
    PARTNERS: 'Mitra',
    USER: 'Pengguna',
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

const formatSuffix = (suffix: string) => (value: number) =>
    `${number(Math.round(value))} ${suffix}`;

export default function Dashboard({
    stats,
    can_view_payroll: canViewPayroll,
    can_view_payroll_analytics: canViewPayrollAnalytics,
    can_view_financials: canViewFinancials,
    can_view_inventory: canViewInventory,
    can_view_purchasing: canViewPurchasing,
    can_view_delivery: canViewDelivery,
    can_view_opname: canViewOpname,
    can_view_attendance: canViewAttendance,
    can_view_cash_advances: canViewCashAdvances,
    can_view_audit: canViewAudit,
    warehouses,
    low_stock,
    latest_payroll,
    payroll_trend,
    payroll_by_division,
    piece_rate_total,
    piece_rate_pcs,
    recent_activity,
    recent_documents,
    recent_movements,
    attendance_trend,
    attendance_latest,
}: {
    stats: {
        employees: number;
        active_skus: number;
        stock_value: number;
        low_stock: number;
        pending_payroll: number;
        active_po: number;
        pending_po_approval: number;
        overdue_po: number;
        active_deliveries: number;
        delivered_this_month: number;
        pending_opname: number;
        active_cash_advances: number;
        cash_outstanding: number;
    };
    can_view_payroll: boolean;
    can_view_payroll_analytics: boolean;
    can_view_financials: boolean;
    can_view_inventory: boolean;
    can_view_purchasing: boolean;
    can_view_delivery: boolean;
    can_view_opname: boolean;
    can_view_attendance: boolean;
    can_view_cash_advances: boolean;
    can_view_audit: boolean;
    warehouses: Warehouse[];
    low_stock: LowStock[];
    latest_payroll: {
        number: string;
        period: string;
        period_start: string;
        period_end: string;
        status: string;
        employees: number;
        net: number;
    } | null;
    payroll_trend: TrendRow[];
    payroll_by_division: PayrollDivision[];
    piece_rate_total: number;
    piece_rate_pcs: number;
    recent_activity: Activity[];
    recent_documents: RecentDocument[];
    recent_movements: RecentMovement[];
    attendance_trend: AttendanceDay[];
    attendance_latest: AttendanceDay | null;
}) {
    const trend: ChartPoint[] = [...payroll_trend].reverse().map((row) => ({
        label: shortDate(row.period_start),
        fullLabel: row.period,
        values: [
            { value: row.gross, kind: 'brand' as const, name: 'Bruto' },
            { value: row.net, kind: 'ink' as const, name: 'Net' },
        ],
    }));

    const stockChart: ChartPoint[] = warehouses.map((warehouse) => ({
        label: warehouseLabel[warehouse.type] ?? warehouse.name,
        fullLabel: warehouse.name,
        values: [
            {
                value: canViewFinancials ? warehouse.value : warehouse.items,
                kind: 'brand' as const,
                name: canViewFinancials ? 'Nilai stok' : 'SKU aktif',
            },
        ],
    }));

    const attendanceChart: ChartPoint[] = attendance_trend.map((day) => ({
        label: shortDate(day.date),
        fullLabel: `${shortDate(day.date)} · ${number(day.total)} pegawai`,
        values: [
            { value: day.present, kind: 'brand' as const, name: 'Hadir' },
            { value: day.absent, kind: 'ink' as const, name: 'Alpa' },
        ],
    }));

    const attendanceRows = [...attendance_trend].reverse();
    const totalDivisionNet = payroll_by_division.reduce(
        (total, row) => total + row.net,
        0,
    );
    const attendanceMeta = attendance_latest
        ? `${shortDate(attendance_latest.date)} · ${number(attendance_latest.total)} pegawai`
        : 'Belum ada data presensi';

    const chartKind =
        canViewPayrollAnalytics && trend.length > 0
            ? 'payroll'
            : canViewInventory && stockChart.length > 0
              ? 'stock'
              : canViewAttendance && attendanceChart.length > 0
                ? 'attendance'
                : null;

    const chartTitle =
        chartKind === 'payroll'
            ? 'Tren Payroll'
            : chartKind === 'stock'
              ? canViewFinancials
                  ? 'Nilai Stok per Gudang'
                  : 'SKU Aktif per Gudang'
              : chartKind === 'attendance'
                ? 'Presensi 7 Hari Terakhir'
                : 'Grafik';

    const chartSubtitle =
        chartKind === 'payroll'
            ? 'Bruto vs net · 6 periode terakhir'
            : chartKind === 'stock'
              ? canViewFinancials
                  ? 'Valuasi rata-rata bergerak per gudang'
                  : 'Jumlah SKU bersaldo per gudang'
              : chartKind === 'attendance'
                ? 'Hadir vs alpa per hari'
                : 'Belum ada data grafik';

    const kpiCards: { key: string; node: ReactNode }[] = [];

    if (canViewInventory) {
        if (canViewPayroll) {
            kpiCards.push({
                key: 'payroll',
                node: (
                    <Link
                        href={route('payroll.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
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
                                            ? (payrollStatusMeta[
                                                  latest_payroll.status
                                              ]?.label ?? latest_payroll.status)
                                            : 'Belum ada'}
                                    </span>
                                    <span className="text-white/80">
                                        {latest_payroll
                                            ? `${shortDate(latest_payroll.period_start)} – ${shortDate(latest_payroll.period_end)}`
                                            : 'belum ada periode'}
                                    </span>
                                    {stats.pending_payroll > 0 && (
                                        <span className="rounded-full bg-white/20 px-2 py-0.5 font-semibold">
                                            {number(stats.pending_payroll)}{' '}
                                            antre
                                        </span>
                                    )}
                                </div>
                            }
                        />
                    </Link>
                ),
            });
        }

        if (canViewPayrollAnalytics) {
            kpiCards.push({
                key: 'piece-rate',
                node: (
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
                                {piece_rate_pcs > 0
                                    ? `${number(piece_rate_pcs)} pcs · periode terakhir`
                                    : 'Belum ada data borongan'}
                            </span>
                        }
                    />
                ),
            });
        }

        if (canViewPurchasing) {
            kpiCards.push({
                key: 'purchasing',
                node: (
                    <Link
                        href={route('purchasing.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="PO Berjalan"
                            value={
                                <CountUp
                                    value={stats.active_po}
                                    format={formatSuffix('PO')}
                                />
                            }
                            icon={ShoppingCart}
                            tone={
                                stats.overdue_po > 0
                                    ? 'warn'
                                    : stats.active_po > 0
                                      ? 'info'
                                      : 'default'
                            }
                            footer={
                                <div className="flex flex-wrap items-center gap-1">
                                    {stats.pending_po_approval > 0 && (
                                        <span className="chip chip-warn">
                                            {number(stats.pending_po_approval)}{' '}
                                            approval
                                        </span>
                                    )}
                                    {stats.overdue_po > 0 ? (
                                        <span className="chip chip-bad">
                                            {number(stats.overdue_po)} lewat
                                            tenggat
                                        </span>
                                    ) : stats.active_po > 0 ||
                                      stats.pending_po_approval > 0 ? (
                                        <span className="t-muted text-[11px]">
                                            Sesuai jadwal
                                        </span>
                                    ) : (
                                        <span className="t-muted text-[11px]">
                                            Tidak ada PO aktif
                                        </span>
                                    )}
                                </div>
                            }
                        />
                    </Link>
                ),
            });
        }

        if (canViewDelivery) {
            kpiCards.push({
                key: 'delivery',
                node: (
                    <Link
                        href={route('delivery.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Surat Jalan Aktif"
                            value={
                                <CountUp
                                    value={stats.active_deliveries}
                                    format={formatSuffix('SJ')}
                                />
                            }
                            icon={Truck}
                            tone={
                                stats.active_deliveries > 0 ? 'info' : 'default'
                            }
                            footer={
                                <span className="t-muted text-[11px]">
                                    {number(stats.delivered_this_month)}{' '}
                                    terkirim bulan ini
                                </span>
                            }
                        />
                    </Link>
                ),
            });
        }

        if (canViewInventory) {
            kpiCards.push({
                key: 'low-stock',
                node: (
                    <Link
                        href={route('inventory.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Stok Menipis"
                            value={
                                <CountUp
                                    value={stats.low_stock}
                                    format={formatSuffix('item')}
                                />
                            }
                            icon={AlertCircle}
                            tone={stats.low_stock > 0 ? 'bad' : 'ok'}
                            footer={
                                <span
                                    className={
                                        stats.low_stock > 0
                                            ? 'chip chip-warn'
                                            : 'chip chip-ok'
                                    }
                                >
                                    {stats.low_stock > 0
                                        ? 'Di bawah reorder'
                                        : 'Semua aman'}
                                </span>
                            }
                        />
                    </Link>
                ),
            });
        }

        if (canViewOpname) {
            kpiCards.push({
                key: 'opname',
                node: (
                    <Link
                        href={route('opname.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Opname Menunggu"
                            value={
                                <CountUp
                                    value={stats.pending_opname}
                                    format={formatSuffix('sesi')}
                                />
                            }
                            icon={ClipboardCheck}
                            tone={stats.pending_opname > 0 ? 'warn' : 'default'}
                            footer={
                                <span
                                    className={
                                        stats.pending_opname > 0
                                            ? 'chip chip-warn'
                                            : 'chip chip-neutral'
                                    }
                                >
                                    {stats.pending_opname > 0
                                        ? 'Menunggu approval'
                                        : 'Tidak ada antrean'}
                                </span>
                            }
                        />
                    </Link>
                ),
            });
        }

        if (canViewCashAdvances) {
            kpiCards.push({
                key: 'cash-advance',
                node: (
                    <Link
                        href={route('cash-advances.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Kasbon Berjalan"
                            value={
                                <CountUp
                                    value={stats.cash_outstanding}
                                    format={compactRupiah}
                                />
                            }
                            icon={CreditCard}
                            tone={
                                stats.active_cash_advances > 0 ? 'warn' : 'ok'
                            }
                            footer={
                                <span
                                    className={
                                        stats.active_cash_advances > 0
                                            ? 'chip chip-warn'
                                            : 'chip chip-ok'
                                    }
                                >
                                    {number(stats.active_cash_advances)} kasbon
                                    aktif
                                </span>
                            }
                        />
                    </Link>
                ),
            });
        }
    } else if (canViewAttendance) {
        kpiCards.push(
            {
                key: 'employees',
                node: (
                    <Link
                        href={route('employees.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Pegawai Aktif"
                            value={
                                <CountUp
                                    value={stats.employees}
                                    format={formatSuffix('pegawai')}
                                />
                            }
                            icon={Users}
                            tone="info"
                            footer={
                                <span className="t-muted text-[11px]">
                                    Terdaftar aktif
                                </span>
                            }
                        />
                    </Link>
                ),
            },
            {
                key: 'attendance-present',
                node: (
                    <Link
                        href={route('attendance.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Hadir Terakhir"
                            value={
                                <CountUp
                                    value={attendance_latest?.present ?? 0}
                                    format={(current) =>
                                        `${number(Math.round(current))} / ${number(attendance_latest?.total ?? 0)}`
                                    }
                                />
                            }
                            icon={CalendarCheck}
                            tone={
                                attendance_latest &&
                                attendance_latest.present > 0
                                    ? 'ok'
                                    : 'warn'
                            }
                            footer={
                                <span className="t-muted text-[11px]">
                                    {attendanceMeta}
                                </span>
                            }
                        />
                    </Link>
                ),
            },
            {
                key: 'attendance-absent',
                node: (
                    <Link
                        href={route('attendance.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Alpa Terakhir"
                            value={
                                <CountUp
                                    value={attendance_latest?.absent ?? 0}
                                    format={formatSuffix('pegawai')}
                                />
                            }
                            icon={AlertCircle}
                            tone={
                                (attendance_latest?.absent ?? 0) > 0
                                    ? 'bad'
                                    : 'ok'
                            }
                            footer={
                                <span className="t-muted text-[11px]">
                                    {attendanceMeta}
                                </span>
                            }
                        />
                    </Link>
                ),
            },
            {
                key: 'attendance-late',
                node: (
                    <Link
                        href={route('attendance.index')}
                        className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                    >
                        <StatCard
                            label="Terlambat Terakhir"
                            value={
                                <CountUp
                                    value={attendance_latest?.late ?? 0}
                                    format={formatSuffix('pegawai')}
                                />
                            }
                            icon={Clock}
                            tone={
                                (attendance_latest?.late ?? 0) > 0
                                    ? 'warn'
                                    : 'default'
                            }
                            footer={
                                <span className="t-muted text-[11px]">
                                    {attendance_latest
                                        ? `${number(attendance_latest.leave)} izin/sakit`
                                        : 'Belum ada data'}
                                </span>
                            }
                        />
                    </Link>
                ),
            },
        );
    } else {
        kpiCards.push({
            key: 'employees',
            node: (
                <StatCard
                    label="Pegawai Aktif"
                    value={
                        <CountUp
                            value={stats.employees}
                            format={formatSuffix('pegawai')}
                        />
                    }
                    icon={Users}
                    tone="info"
                    footer={
                        <span className="t-muted text-[11px]">
                            Terdaftar aktif
                        </span>
                    }
                />
            ),
        });
    }

    const today = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    const subtitleParts = [today, `${number(stats.employees)} pegawai aktif`];
    if (canViewInventory && warehouses.length > 0) {
        subtitleParts.push(`${number(warehouses.length)} gudang`);
    }
    const subtitle = subtitleParts.join(' · ');

    const kpiCount = kpiCards.length;
    const kpiGridClass =
        kpiCount <= 1
            ? 'grid-cols-1'
            : kpiCount === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : kpiCount === 3
                ? 'grid-cols-2 lg:grid-cols-3'
                : kpiCount === 4
                  ? 'grid-cols-2 lg:grid-cols-4'
                  : kpiCount === 5
                    ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
                    : kpiCount === 6
                      ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6'
                      : 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
    const assetSpanClass = chartKind ? 'lg:col-span-5' : 'lg:col-span-12';

    const kpiStrip = (
        <section className={`grid ${kpiGridClass} gap-3 sm:gap-4`}>
            {kpiCards.map((card, index) => (
                <div
                    key={card.key}
                    className={`h-full ${
                        kpiCount % 2 === 1 && index === kpiCount - 1
                            ? 'col-span-2 md:col-span-1'
                            : ''
                    }`}
                >
                    {card.node}
                </div>
            ))}
        </section>
    );

    const chartBadge =
        chartKind === 'stock'
            ? canViewFinancials
                ? compactRupiah(stats.stock_value)
                : `${number(stats.active_skus)} SKU`
            : chartKind === 'payroll'
              ? latest_payroll
                  ? `${shortDate(latest_payroll.period_start)} – ${shortDate(latest_payroll.period_end)}`
                  : null
              : chartKind === 'attendance'
                ? attendance_latest
                    ? `${number(attendance_latest.total)} pegawai`
                    : null
                : null;

    const chartCard = chartKind ? (
        <section
            className={`card flex h-full flex-col gap-4 p-5 sm:p-6 ${
                canViewInventory ? 'lg:col-span-7' : ''
            }`}
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="display t-strong text-base font-bold">
                        {chartTitle}
                    </h2>
                    <p className="t-muted mt-0.5 text-xs">{chartSubtitle}</p>
                </div>
                {chartBadge && (
                    <span className="chip chip-neutral">{chartBadge}</span>
                )}
            </div>

            {chartKind === 'payroll' ? (
                <ChartLine data={trend} height={220} format={compactRupiah} />
            ) : chartKind === 'stock' ? (
                <ChartBars
                    data={stockChart}
                    height={220}
                    format={
                        canViewFinancials
                            ? compactRupiah
                            : (value) => number(Math.round(value))
                    }
                    unit={canViewFinancials ? 'Rp' : 'SKU'}
                />
            ) : (
                <ChartBars
                    data={attendanceChart}
                    height={220}
                    format={(value) => number(Math.round(value))}
                    unit="pegawai"
                />
            )}
        </section>
    ) : null;

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <PageHeader
                title="Ringkasan Operasional"
                subtitle={subtitle}
                breadcrumb={[{ label: 'Beranda' }, { label: 'Dashboard' }]}
                actions={
                    <>
                        {canViewInventory && (
                            <Link
                                href={route('inventory.index')}
                                className="btn btn-soft btn-sm"
                            >
                                <Boxes className="h-3.5 w-3.5" />
                                Inventori
                            </Link>
                        )}
                        {canViewPurchasing && (
                            <Link
                                href={route('purchasing.index')}
                                className="btn btn-soft btn-sm"
                            >
                                <ShoppingCart className="h-3.5 w-3.5" />
                                Purchase Order
                            </Link>
                        )}
                        {canViewPayroll && (
                            <Link
                                href={route('payroll.index')}
                                className="btn btn-ink btn-sm"
                            >
                                <Wallet className="h-3.5 w-3.5" />
                                Payroll
                            </Link>
                        )}
                        {canViewAttendance && !canViewInventory && (
                            <Link
                                href={route('attendance.index')}
                                className="btn btn-ink btn-sm"
                            >
                                <CalendarCheck className="h-3.5 w-3.5" />
                                Presensi
                            </Link>
                        )}
                    </>
                }
            />

            {canViewInventory ? (
                <>
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                        <section
                            className={`card relative flex h-full flex-col justify-between gap-5 overflow-hidden p-5 sm:p-6 ${assetSpanClass}`}
                        >
                            <div
                                className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full"
                                style={{
                                    background:
                                        'color-mix(in srgb, var(--brand) 8%, transparent)',
                                    filter: 'blur(28px)',
                                }}
                            />
                            <div className="relative">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="t-body flex items-center gap-2 text-sm font-medium">
                                        <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--surface-2)]">
                                            <Boxes className="h-4 w-4" />
                                        </span>
                                        {canViewFinancials
                                            ? 'Nilai Aset Gudang'
                                            : 'SKU Stok Aktif'}
                                    </span>
                                    <span className="chip chip-ok">Live</span>
                                </div>
                                <p className="display t-strong num mt-4 text-3xl font-bold sm:text-[34px]">
                                    {canViewFinancials ? (
                                        <CountUp
                                            value={stats.stock_value}
                                            format={compactRupiah}
                                        />
                                    ) : (
                                        <CountUp
                                            value={stats.active_skus}
                                            format={formatSuffix('SKU')}
                                        />
                                    )}
                                </p>
                                <p className="t-muted mt-1 text-xs">
                                    {canViewFinancials
                                        ? 'Valuasi rata-rata bergerak · per hari ini'
                                        : 'Stok bersaldo di tiga gudang'}
                                </p>

                                <div className="mt-5 grid grid-cols-2 gap-2.5">
                                    <Link
                                        href={route('inventory.transfers')}
                                        className="btn btn-ink btn-sm"
                                    >
                                        <ArrowLeftRight className="h-3.5 w-3.5" />
                                        Transfer Stok
                                    </Link>
                                    {canViewOpname && (
                                        <Link
                                            href={route('opname.index')}
                                            className="btn btn-soft btn-sm"
                                        >
                                            <ClipboardCheck className="h-3.5 w-3.5" />
                                            Stock Opname
                                        </Link>
                                    )}
                                </div>

                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    {canViewFinancials && (
                                        <span className="chip chip-neutral">
                                            {number(stats.active_skus)} SKU
                                            bersaldo
                                        </span>
                                    )}
                                    <span className="chip chip-info">
                                        {number(warehouses.length)} gudang
                                    </span>
                                    {stats.low_stock > 0 ? (
                                        <span className="chip chip-warn">
                                            {number(stats.low_stock)} menipis
                                        </span>
                                    ) : (
                                        <span className="chip chip-ok">
                                            Stok aman
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="relative border-t border-line pt-4">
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
                                            className="subcard block p-3 transition-transform duration-200 hover:-translate-y-0.5"
                                        >
                                            <div className="mb-2 flex items-center justify-between">
                                                <span className="t-body text-[11px] font-semibold">
                                                    {warehouseLabel[
                                                        warehouse.type
                                                    ] ?? warehouse.name}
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
                                                    `${number(warehouse.items)} SKU`
                                                )}
                                            </p>
                                            <p className="t-muted mt-0.5 text-[10px]">
                                                {canViewFinancials
                                                    ? `${number(warehouse.items)} SKU aktif`
                                                    : 'SKU bersaldo'}
                                            </p>
                                            {warehouse.low_stock > 0 ? (
                                                <span className="chip chip-warn mt-2">
                                                    {number(
                                                        warehouse.low_stock,
                                                    )}{' '}
                                                    menipis
                                                </span>
                                            ) : (
                                                <span className="chip chip-ok mt-2">
                                                    Aman
                                                </span>
                                            )}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </section>
                        {chartCard}
                    </div>
                    {kpiStrip}
                </>
            ) : (
                <>
                    {kpiStrip}
                    {chartCard}
                </>
            )}

            {(recent_documents.length > 0 || canViewInventory) && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {recent_documents.length > 0 && (
                        <section
                            className={`card p-5 sm:p-6 ${
                                canViewInventory
                                    ? 'lg:col-span-8'
                                    : 'lg:col-span-12'
                            }`}
                        >
                            <div className="mb-4 flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="display t-strong text-base font-bold">
                                        Dokumen Terbaru
                                    </h2>
                                    <p className="t-muted mt-0.5 text-xs">
                                        Purchase order, surat jalan, dan opname
                                    </p>
                                </div>
                                <span className="chip chip-neutral">
                                    {number(recent_documents.length)} dokumen
                                </span>
                            </div>

                            <p className="table-hint">
                                Geser ke samping untuk kolom lain →
                            </p>
                            <div className="table-wrap">
                                <table className="data table-refined">
                                    <thead>
                                        <tr>
                                            <th scope="col">Dokumen</th>
                                            <th scope="col">Mitra / Tujuan</th>
                                            <th scope="col">Tanggal</th>
                                            <th scope="col">Status</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Nilai / Qty
                                            </th>
                                            <th scope="col" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recent_documents.map((document) => {
                                            const typeMeta =
                                                documentTypeMeta[document.type];
                                            const statusMeta =
                                                documentStatusMeta[
                                                    document.status
                                                ] ?? {
                                                    label: document.status,
                                                    className:
                                                        'chip chip-neutral',
                                                };
                                            const Icon = typeMeta.icon;
                                            const value =
                                                document.type === 'SJ'
                                                    ? `${number(document.quantity ?? 0)} unit`
                                                    : document.amount !== null
                                                      ? compactRupiah(
                                                            document.amount,
                                                        )
                                                      : '—';
                                            const href =
                                                document.module === 'purchasing'
                                                    ? route('purchasing.index')
                                                    : document.module ===
                                                        'delivery'
                                                      ? route('delivery.index')
                                                      : route('opname.index');

                                            return (
                                                <tr
                                                    key={`${document.type}-${document.id}`}
                                                >
                                                    <td>
                                                        <div className="flex items-center gap-2.5">
                                                            <span
                                                                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                                                                style={{
                                                                    background:
                                                                        typeMeta.background,
                                                                    color: typeMeta.color,
                                                                }}
                                                            >
                                                                <Icon className="h-3.5 w-3.5" />
                                                            </span>
                                                            <div>
                                                                <p className="t-strong num whitespace-nowrap text-xs font-semibold">
                                                                    {
                                                                        document.number
                                                                    }
                                                                </p>
                                                                <p className="t-muted text-[10px]">
                                                                    {
                                                                        typeMeta.label
                                                                    }
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="whitespace-nowrap">
                                                        {document.party}
                                                    </td>
                                                    <td className="t-muted whitespace-nowrap">
                                                        {shortDate(
                                                            document.date,
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span
                                                            className={
                                                                statusMeta.className
                                                            }
                                                        >
                                                            {statusMeta.label}
                                                        </span>
                                                    </td>
                                                    <td className="num whitespace-nowrap text-right font-semibold">
                                                        {value}
                                                    </td>
                                                    <td className="whitespace-nowrap text-right">
                                                        <Link
                                                            href={href}
                                                            className="t-brand text-[11px] font-semibold"
                                                        >
                                                            Buka
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}

                    {canViewInventory && (
                        <section
                            className={`card flex flex-col p-5 sm:p-6 ${
                                recent_documents.length > 0
                                    ? 'lg:col-span-4'
                                    : 'lg:col-span-12'
                            }`}
                        >
                            <div className="mb-4 flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="display t-strong text-base font-bold">
                                        Stok Menipis
                                    </h2>
                                    <p className="t-muted mt-0.5 text-xs">
                                        Di bawah batas minimum
                                    </p>
                                </div>
                                <span
                                    className={
                                        stats.low_stock > 0
                                            ? 'chip chip-warn'
                                            : 'chip chip-ok'
                                    }
                                >
                                    {stats.low_stock > 0
                                        ? `${number(stats.low_stock)} item`
                                        : 'Semua aman'}
                                </span>
                            </div>

                            {low_stock.length > 0 ? (
                                <>
                                    <div className="flex flex-col">
                                        {low_stock.slice(0, 5).map((item) => {
                                            const critical =
                                                item.reorder_point > 0 &&
                                                item.qty / item.reorder_point <
                                                    0.5;

                                            return (
                                                <div
                                                    key={`${item.sku}-${item.warehouse}`}
                                                    className="flex items-center justify-between gap-3 border-t border-line py-3"
                                                >
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <span
                                                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                                                            style={{
                                                                background:
                                                                    critical
                                                                        ? 'var(--bad-bg)'
                                                                        : 'var(--warn-bg)',
                                                                color: critical
                                                                    ? 'var(--bad)'
                                                                    : 'var(--warn)',
                                                            }}
                                                        >
                                                            <AlertCircle className="h-4 w-4" />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="t-strong truncate text-xs font-semibold">
                                                                {item.name}
                                                            </p>
                                                            <p className="t-muted truncate text-[11px]">
                                                                {item.warehouse}
                                                                {item.sku &&
                                                                item.sku !== '—'
                                                                    ? ` · ${item.sku}`
                                                                    : ''}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0 text-right">
                                                        <p
                                                            className="num text-xs font-bold"
                                                            style={{
                                                                color: critical
                                                                    ? 'var(--bad)'
                                                                    : 'var(--warn)',
                                                            }}
                                                        >
                                                            {number(item.qty)} /{' '}
                                                            {number(
                                                                item.reorder_point,
                                                            )}
                                                        </p>
                                                        <p className="t-muted text-[10px]">
                                                            {item.unit}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="mt-auto pt-4">
                                        <Link
                                            href={
                                                canViewPurchasing
                                                    ? route('purchasing.index')
                                                    : route('inventory.index')
                                            }
                                            className="btn btn-soft btn-sm w-full"
                                        >
                                            {canViewPurchasing
                                                ? 'Buat PO pengadaan'
                                                : 'Buka Inventori'}
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </>
                            ) : (
                                <EmptyState
                                    icon={Boxes}
                                    title="Semua stok aman"
                                    description="Tidak ada item di bawah reorder point."
                                />
                            )}
                        </section>
                    )}
                </div>
            )}

            {!canViewInventory && canViewAttendance && (
                <section className="card p-5 sm:p-6">
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="display t-strong text-base font-bold">
                                Presensi 7 Hari Terakhir
                            </h2>
                            <p className="t-muted mt-0.5 text-xs">
                                Rekap kehadiran harian
                            </p>
                        </div>
                        <Link
                            href={route('attendance.index')}
                            className="btn btn-soft btn-sm"
                        >
                            Buka Presensi
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {attendanceRows.length > 0 ? (
                        <>
                            <p className="table-hint">
                                Geser ke samping untuk kolom lain →
                            </p>
                            <div className="table-wrap">
                                <table className="data table-refined">
                                    <thead>
                                        <tr>
                                            <th scope="col">Tanggal</th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Hadir
                                            </th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Izin / Sakit
                                            </th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Alpa
                                            </th>
                                            <th
                                                scope="col"
                                                className="text-right"
                                            >
                                                Terlambat
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {attendanceRows.map((day) => (
                                            <tr key={day.date}>
                                                <td className="num t-strong whitespace-nowrap font-semibold">
                                                    {shortDate(day.date)}
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {number(day.present)}
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {number(day.leave)}
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {number(day.absent)}
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {number(day.late)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <EmptyState
                            icon={CalendarCheck}
                            title="Belum ada data presensi"
                            description="Impor atau input presensi untuk melihat rekap harian."
                        />
                    )}
                </section>
            )}

            {(canViewAudit || (canViewInventory && !canViewAudit)) && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {canViewAudit && (
                        <section
                            className={`card p-5 sm:p-6 ${
                                canViewPayrollAnalytics &&
                                payroll_by_division.length > 0
                                    ? 'lg:col-span-8'
                                    : 'lg:col-span-12'
                            }`}
                        >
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

                            {recent_activity.length > 0 ? (
                                <>
                                    <p className="table-hint">
                                        Geser ke samping untuk kolom lain →
                                    </p>
                                    <div className="table-wrap">
                                        <table className="data table-refined">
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
                                                                ? dateTime(
                                                                      log.created_at,
                                                                  )
                                                                : '—'}
                                                        </td>
                                                        <td className="t-strong whitespace-nowrap font-semibold">
                                                            {log.user}
                                                        </td>
                                                        <td>
                                                            <span
                                                                className={
                                                                    actionChip[
                                                                        log
                                                                            .action
                                                                    ] ??
                                                                    'chip chip-neutral'
                                                                }
                                                            >
                                                                {actionLabel[
                                                                    log.action
                                                                ] ?? log.action}
                                                            </span>
                                                        </td>
                                                        <td className="whitespace-nowrap">
                                                            {moduleLabel[
                                                                log.module
                                                            ] ?? log.module}
                                                        </td>
                                                        <td className="whitespace-nowrap">
                                                            {log.record_id &&
                                                            !log.record_id
                                                                .trim()
                                                                .startsWith(
                                                                    '{',
                                                                ) &&
                                                            log.record_id
                                                                .length <= 32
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
                                </>
                            ) : (
                                <EmptyState
                                    icon={ClipboardCheck}
                                    title="Belum ada aktivitas"
                                    description="Jejak audit akan muncul setelah ada perubahan data."
                                />
                            )}
                        </section>
                    )}

                    {canViewInventory && !canViewAudit && (
                        <section className="card p-5 sm:p-6 lg:col-span-12">
                            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                <div>
                                    <h2 className="display t-strong text-base font-bold">
                                        Mutasi Stok Terbaru
                                    </h2>
                                    <p className="t-muted mt-0.5 text-xs">
                                        Ledger masuk-keluar terbaru
                                    </p>
                                </div>
                                <Link
                                    href={route('inventory.movements')}
                                    className="btn btn-soft btn-sm"
                                >
                                    Semua mutasi
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>

                            {recent_movements.length > 0 ? (
                                <>
                                    <p className="table-hint">
                                        Geser ke samping untuk kolom lain →
                                    </p>
                                    <div className="table-wrap">
                                        <table className="data table-refined">
                                            <thead>
                                                <tr>
                                                    <th scope="col">Waktu</th>
                                                    <th scope="col">Barang</th>
                                                    <th scope="col">Gudang</th>
                                                    <th scope="col">Jenis</th>
                                                    <th
                                                        scope="col"
                                                        className="text-right"
                                                    >
                                                        Qty
                                                    </th>
                                                    <th scope="col">
                                                        Referensi
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {recent_movements.map(
                                                    (movement) => {
                                                        const incoming =
                                                            movement.qty_in > 0;
                                                        const qty = incoming
                                                            ? movement.qty_in
                                                            : movement.qty_out;

                                                        return (
                                                            <tr
                                                                key={
                                                                    movement.id
                                                                }
                                                            >
                                                                <td className="t-muted whitespace-nowrap">
                                                                    {movement.created_at
                                                                        ? dateTime(
                                                                              movement.created_at,
                                                                          )
                                                                        : '—'}
                                                                </td>
                                                                <td>
                                                                    <p className="t-strong whitespace-nowrap text-xs font-semibold">
                                                                        {
                                                                            movement.item
                                                                        }
                                                                    </p>
                                                                    <p className="t-muted text-[10px]">
                                                                        {
                                                                            movement.sku
                                                                        }
                                                                    </p>
                                                                </td>
                                                                <td className="whitespace-nowrap">
                                                                    {
                                                                        movement.warehouse
                                                                    }
                                                                </td>
                                                                <td>
                                                                    <span className="chip chip-neutral">
                                                                        {movementTypeLabel[
                                                                            movement
                                                                                .type
                                                                        ] ??
                                                                            movement.type}
                                                                    </span>
                                                                </td>
                                                                <td
                                                                    className="num whitespace-nowrap text-right font-semibold"
                                                                    style={{
                                                                        color: incoming
                                                                            ? 'var(--ok)'
                                                                            : 'var(--bad)',
                                                                    }}
                                                                >
                                                                    {incoming
                                                                        ? '+'
                                                                        : '-'}
                                                                    {number(
                                                                        qty,
                                                                    )}{' '}
                                                                    {
                                                                        movement.unit
                                                                    }
                                                                </td>
                                                                <td className="num whitespace-nowrap">
                                                                    {
                                                                        movement.reference
                                                                    }
                                                                </td>
                                                            </tr>
                                                        );
                                                    },
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            ) : (
                                <EmptyState
                                    icon={Boxes}
                                    title="Belum ada mutasi stok"
                                    description="Mutasi akan tampil setelah ada transaksi gudang."
                                />
                            )}
                        </section>
                    )}

                    {canViewPayrollAnalytics &&
                        payroll_by_division.length > 0 && (
                            <section className="card p-5 sm:p-6 lg:col-span-4">
                                <div className="mb-4 flex items-start justify-between gap-3">
                                    <div>
                                        <h2 className="display t-strong text-base font-bold">
                                            Payroll per Divisi
                                        </h2>
                                        <p className="t-muted mt-0.5 text-xs">
                                            {latest_payroll
                                                ? `${shortDate(latest_payroll.period_start)} – ${shortDate(latest_payroll.period_end)}`
                                                : 'Periode terakhir'}
                                        </p>
                                    </div>
                                    <span className="chip chip-info">
                                        {number(payroll_by_division.length)}{' '}
                                        divisi
                                    </span>
                                </div>

                                <div className="flex flex-col">
                                    {payroll_by_division.map((row) => {
                                        const share =
                                            totalDivisionNet > 0
                                                ? (row.net / totalDivisionNet) *
                                                  100
                                                : 0;

                                        return (
                                            <div
                                                key={row.division}
                                                className="border-t border-line py-3"
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <div>
                                                        <p className="t-strong text-xs font-semibold">
                                                            {row.division}
                                                        </p>
                                                        <p className="t-muted text-[10px]">
                                                            {number(
                                                                row.employees,
                                                            )}{' '}
                                                            pegawai
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="num t-strong text-xs font-bold">
                                                            {compactRupiah(
                                                                row.net,
                                                            )}
                                                        </p>
                                                        <p className="t-muted text-[10px]">
                                                            {percent(share)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="progress progress-thin progress-hatch mt-2">
                                                    <i
                                                        style={{
                                                            width: `${share}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                </div>
            )}
        </AuthenticatedLayout>
    );
}
