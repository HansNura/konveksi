import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value || 0);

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

export default function Dashboard({
    stats,
    can_view_payroll: canViewPayroll,
    can_view_financials: canViewFinancials,
    warehouses,
    low_stock,
    latest_payroll,
}: {
    stats: {
        employees: number;
        stock_value: number;
        pending_payroll: number;
        spk_variance: number;
    };
    can_view_payroll: boolean;
    can_view_financials: boolean;
    warehouses: Warehouse[];
    low_stock: LowStock[];
    latest_payroll: {
        number: string;
        period: string;
        status: string;
        employees: number;
        net: number;
    } | null;
}) {
    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Dashboard Operasional
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Ringkasan kepegawaian, penggajian, dan tiga gudang.
                    </p>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Pegawai Aktif" value={String(stats.employees)} />
                {canViewFinancials && (
                    <Stat
                        label="Nilai Persediaan"
                        value={rupiah(stats.stock_value)}
                    />
                )}
                {canViewPayroll && (
                    <Stat
                        label="Payroll Menunggu"
                        value={String(stats.pending_payroll)}
                        accent="text-amber-600"
                    />
                )}
                <Stat
                    label="SPK Varians ≠ 0"
                    value={String(stats.spk_variance)}
                    accent="text-red-600"
                />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Panel title="Valuasi per Gudang">
                    <div className="divide-y divide-slate-100">
                        {warehouses.map((warehouse) => (
                            <div
                                key={warehouse.id}
                                className="flex items-center justify-between py-3"
                            >
                                <div>
                                    <p className="font-medium text-slate-800">
                                        {warehouse.name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {warehouse.items} SKU · {warehouse.type}
                                    </p>
                                </div>
                                <span className="text-sm font-semibold text-slate-700">
                                    {canViewFinancials
                                        ? rupiah(warehouse.value)
                                        : '—'}
                                </span>
                            </div>
                        ))}
                    </div>
                </Panel>

                {canViewPayroll && (
                    <Panel title="Payroll Terakhir">
                        {latest_payroll ? (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-medium text-slate-800">
                                        {latest_payroll.number}
                                    </span>
                                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                                        {latest_payroll.status}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-500">
                                    {latest_payroll.period} ·{' '}
                                    {latest_payroll.employees} pegawai
                                </p>
                                <p className="text-2xl font-semibold text-slate-800">
                                    {rupiah(latest_payroll.net)}
                                </p>
                                <Link
                                    href={route('payroll.index')}
                                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                                >
                                    Buka Payroll →
                                </Link>
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500">
                                Belum ada payroll. Buat draf pertama dari menu
                                Payroll.
                            </p>
                        )}
                    </Panel>
                )}
            </div>

            <div className="mt-6">
                <Panel title="Stok Menipis">
                    {low_stock.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            Semua stok di atas reorder point.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead>
                                    <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                                        <th className="py-2 pe-4">SKU</th>
                                        <th className="py-2 pe-4">Barang</th>
                                        <th className="py-2 pe-4">Gudang</th>
                                        <th className="py-2 pe-4">Stok</th>
                                        <th className="py-2">Reorder</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {low_stock.map((item) => (
                                        <tr
                                            key={`${item.sku}-${item.warehouse}`}
                                        >
                                            <td className="py-2 pe-4 font-mono text-xs">
                                                {item.sku}
                                            </td>
                                            <td className="py-2 pe-4">
                                                {item.name}
                                            </td>
                                            <td className="py-2 pe-4">
                                                {item.warehouse}
                                            </td>
                                            <td className="py-2 pe-4 text-amber-600">
                                                {item.qty} {item.unit}
                                            </td>
                                            <td className="py-2">
                                                {item.reorder_point}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Panel>
            </div>
        </AuthenticatedLayout>
    );
}

function Stat({
    label,
    value,
    accent = 'text-slate-800',
}: {
    label: string;
    value: string;
    accent?: string;
}) {
    return (
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {label}
            </p>
            <p className={`mt-2 text-2xl font-semibold ${accent}`}>{value}</p>
        </div>
    );
}

function Panel({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-600">
                {title}
            </h3>
            {children}
        </section>
    );
}
