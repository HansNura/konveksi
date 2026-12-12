import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormDialog from '@/Components/ui/FormDialog';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { firstOfMonth, today } from '@/lib/date';
import { compactRupiah, rupiah, shortDate } from '@/lib/format';
import { payrollStatus } from '@/lib/payrollStatus';
import { usePagination } from '@/lib/usePagination';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    Calculator,
    FileText,
    Settings,
    ShieldCheck,
    Wallet,
} from 'lucide-react';
import { FormEvent, useState } from 'react';

type Row = {
    id: number;
    number: string;
    period_start: string;
    period_end: string;
    employees: number;
    gross: number;
    deduction: number;
    net: number;
    status: string;
};

export default function PayrollIndex({
    payrolls,
    canApprove,
    canGenerate,
}: {
    payrolls: Row[];
    canApprove: boolean;
    canGenerate: boolean;
}) {
    const [generateOpen, setGenerateOpen] = useState(false);

    const form = useForm({
        period_start: firstOfMonth(),
        period_end: today(),
    });

    const closeGenerate = () => {
        setGenerateOpen(false);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('payroll.generate'), {
            onSuccess: () => {
                setGenerateOpen(false);
                form.reset();
            },
        });
    };

    const latest = payrolls[0];
    const submitted = payrolls.filter(
        (payroll) => payroll.status === 'SUBMITTED_FOR_APPROVAL',
    );
    const drafts = payrolls.filter(
        (payroll) => payroll.status === 'DRAFT',
    ).length;
    const pagination = usePagination(payrolls);

    return (
        <AuthenticatedLayout>
            <Head title="Payroll" />

            <PageHeader
                title="Payroll"
                subtitle="Draf gaji, approval Direksi, dan slip karyawan."
                breadcrumb={[{ label: 'SDM' }, { label: 'Payroll' }]}
                actions={
                    canGenerate ? (
                        <>
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={() => setGenerateOpen(true)}
                            >
                                <Calculator className="h-3.5 w-3.5" />
                                Hitung Draf
                            </button>
                            <Link
                                href={route('payroll.config')}
                                className="btn btn-soft btn-sm"
                            >
                                <Settings className="h-3.5 w-3.5" />
                                Konfigurasi
                            </Link>
                        </>
                    ) : undefined
                }
            />

            <PageTabs
                ariaLabel="Tampilan payroll"
                tabs={[
                    {
                        label: 'Daftar Payroll',
                        shortLabel: 'Daftar',
                        href: route('payroll.index'),
                        active: !!route().current('payroll.index'),
                    },
                    ...(canGenerate
                        ? [
                              {
                                  label: 'Konfigurasi',
                                  href: route('payroll.config'),
                                  active: !!route().current('payroll.config*'),
                              },
                          ]
                        : []),
                ]}
            />

            {submitted.length > 0 && (
                <div className="subcard flex flex-col justify-between gap-2 p-3.5 text-xs sm:flex-row sm:items-center">
                    <span className="t-body flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                            <span className="t-strong font-semibold">
                                {submitted.length} payroll
                            </span>{' '}
                            menunggu persetujuan Direksi.
                        </span>
                    </span>
                    <Link
                        href={route('payroll.show', submitted[0].id)}
                        className="btn btn-soft btn-sm self-start sm:self-auto"
                    >
                        Tinjau
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                    brand
                    label="Net Terbaru"
                    value={
                        <CountUp
                            value={latest?.net ?? 0}
                            format={compactRupiah}
                        />
                    }
                    icon={Wallet}
                    footer={
                        <span className="text-[11px] text-white/80">
                            {latest
                                ? `${latest.number} · ${shortDate(latest.period_end)}`
                                : 'Belum ada payroll'}
                        </span>
                    }
                />
                <StatCard
                    label="Menunggu Approval"
                    value={<CountUp value={submitted.length} />}
                    icon={ShieldCheck}
                    tone="warn"
                    footer={<span className="chip chip-warn">Direksi</span>}
                />
                <StatCard
                    label="Draf Aktif"
                    value={<CountUp value={drafts} />}
                    icon={FileText}
                    tone="info"
                    footer={
                        <span className="chip chip-info">Belum diajukan</span>
                    }
                />
                <StatCard
                    label="Total Payroll"
                    value={<CountUp value={payrolls.length} />}
                    icon={Wallet}
                    tone="default"
                    footer={
                        <span className="chip chip-neutral">
                            {canApprove
                                ? 'Termasuk approval'
                                : 'Periode tercatat'}
                        </span>
                    }
                />
            </div>

            <section className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Riwayat Payroll
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            {payrolls.length} periode tercatat
                        </p>
                    </div>
                </div>

                <p className="table-hint">
                    Geser ke samping untuk kolom lain →
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th scope="col">Nomor</th>
                                <th scope="col">Periode</th>
                                <th scope="col">Pegawai</th>
                                <th scope="col" className="text-right">
                                    Bruto
                                </th>
                                <th scope="col" className="text-right">
                                    Potongan
                                </th>
                                <th scope="col" className="text-right">
                                    Net
                                </th>
                                <th scope="col">Status</th>
                                <th scope="col" className="text-right">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.paged.map((payroll) => {
                                const status = payrollStatus[
                                    payroll.status
                                ] ?? {
                                    label: payroll.status,
                                    className: 'chip chip-neutral',
                                };
                                return (
                                    <tr key={payroll.id}>
                                        <td className="num t-strong whitespace-nowrap font-semibold">
                                            {payroll.number}
                                        </td>
                                        <td className="whitespace-nowrap">
                                            {shortDate(payroll.period_start)} –{' '}
                                            {shortDate(payroll.period_end)}
                                        </td>
                                        <td className="num">
                                            {payroll.employees}
                                        </td>
                                        <td className="num whitespace-nowrap text-right">
                                            {rupiah(payroll.gross)}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            {rupiah(payroll.deduction)}
                                        </td>
                                        <td className="num t-strong whitespace-nowrap text-right font-bold">
                                            {rupiah(payroll.net)}
                                        </td>
                                        <td>
                                            <span className={status.className}>
                                                {status.label}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            <Link
                                                href={route(
                                                    'payroll.show',
                                                    payroll.id,
                                                )}
                                                className="btn btn-soft btn-xs"
                                            >
                                                Detail
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                            {payrolls.length === 0 && (
                                <tr>
                                    <td colSpan={8}>
                                        <EmptyState
                                            icon={FileText}
                                            title="Belum ada payroll"
                                            description="Hitung draf pertama melalui tombol Hitung Draf."
                                        />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <TablePagination
                    page={pagination.page}
                    pageCount={pagination.pageCount}
                    total={pagination.total}
                    perPage={pagination.perPage}
                    start={pagination.start}
                    onPageChange={pagination.setPage}
                    onPerPageChange={pagination.setPerPage}
                    label="periode"
                />
            </section>

            {canGenerate && (
                <FormDialog
                    open={generateOpen}
                    title="Hitung Draf Payroll"
                    description="Pilih rentang periode, draf dihitung dari presensi, SPK, dan kasbon."
                    submitLabel="Hitung Draf"
                    processing={form.processing}
                    onClose={closeGenerate}
                    onSubmit={submit}
                >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field
                            label="Periode mulai"
                            htmlFor="payroll-period-start"
                            error={form.errors.period_start}
                        >
                            <input
                                id="payroll-period-start"
                                type="date"
                                className="input"
                                value={form.data.period_start}
                                onChange={(event) =>
                                    form.setData(
                                        'period_start',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Periode selesai"
                            htmlFor="payroll-period-end"
                            error={form.errors.period_end}
                        >
                            <input
                                id="payroll-period-end"
                                type="date"
                                className="input"
                                value={form.data.period_end}
                                onChange={(event) =>
                                    form.setData(
                                        'period_end',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                    </div>
                    {Object.entries(form.errors).map(([key, error]) => (
                        <p
                            key={key}
                            className="mt-3 text-xs"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {error}
                        </p>
                    ))}
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
