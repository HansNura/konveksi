import ChartBars from '@/Components/ui/ChartBars';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterBar, {
    FilterReset,
    FilterSelect,
} from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah, rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import { BadgeDollarSign, Plus, Wallet } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Employee = { id: number; name: string; nip: string; base_salary: number };
type Advance = {
    id: number;
    employee_id: number;
    employee: string;
    nip: string;
    principal: number;
    installment: number;
    outstanding: number;
    method: string;
    status: string;
    started_at: string;
    note?: string;
};

type FormErrors = Record<string, string | undefined>;

const ADVANCE_FIELDS = [
    'employee_id',
    'principal_amount',
    'payment_method',
    'installment_amount',
    'started_at',
    'note',
];

/**
 * Menampilkan error server yang belum dirender oleh Field, mis. key
 * `idempotency` atau pesan global lain.
 */
function UnseenErrors({
    errors,
    seen,
}: {
    errors: FormErrors;
    seen: string[];
}) {
    const rest = Object.entries(errors).filter(([key]) => !seen.includes(key));

    if (rest.length === 0) return null;

    return (
        <div
            className="mb-3 space-y-1 rounded-2xl border px-4 py-3 text-xs"
            style={{
                borderColor: 'color-mix(in srgb, var(--bad) 35%, transparent)',
                background: 'var(--bad-bg)',
                color: 'var(--bad)',
            }}
            role="alert"
        >
            {rest.map(([key, error]) => (
                <p key={key}>{error}</p>
            ))}
        </div>
    );
}

const statusChip = (status: string) => {
    switch (status) {
        case 'ACTIVE':
            return 'chip-ok';
        case 'CANCELLED':
        case 'CANCELED':
            return 'chip-bad';
        case 'PAID':
        case 'LUNAS':
            return 'chip-brand';
        default:
            return 'chip-neutral';
    }
};

const statusLabel = (status: string) => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktif';
        case 'CANCELLED':
        case 'CANCELED':
            return 'Dibatalkan';
        case 'PAID':
            return 'Lunas';
        default:
            return status;
    }
};

export default function CashAdvancesIndex({
    advances,
    employees,
}: {
    advances: Advance[];
    employees: Employee[];
}) {
    const [cancelTarget, setCancelTarget] = useState<Advance | null>(null);
    const [cancelling, setCancelling] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [editingAdvance, setEditingAdvance] = useState<Advance | null>(null);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [methodFilter, setMethodFilter] = useState('');
    const [outstandingOnly, setOutstandingOnly] = useState(false);

    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return advances.filter((advance) => {
            if (
                needle &&
                ![advance.employee, advance.nip].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (statusFilter && advance.status !== statusFilter) return false;
            if (methodFilter && advance.method !== methodFilter) return false;
            if (outstandingOnly && advance.outstanding <= 0) return false;

            return true;
        });
    }, [advances, debouncedQuery, statusFilter, methodFilter, outstandingOnly]);
    const pagination = usePagination(filtered);
    const totalPrincipal = advances.reduce(
        (total, advance) => total + advance.principal,
        0,
    );
    const totalOutstanding = advances.reduce(
        (total, advance) => total + advance.outstanding,
        0,
    );
    const activeAdvances = advances.filter(
        (advance) => advance.status === 'ACTIVE',
    );
    const paidAdvances = advances.filter(
        (advance) => advance.status === 'PAID',
    );
    const chartData = ['ACTIVE', 'PAID', 'CANCELLED'].map((status) => {
        const rows = advances.filter((advance) => advance.status === status);

        return {
            label: statusLabel(status),
            values: [
                {
                    value: rows.reduce(
                        (total, advance) => total + advance.principal,
                        0,
                    ),
                    kind: 'brand' as const,
                    name: 'Pokok',
                },
                {
                    value: rows.reduce(
                        (total, advance) => total + advance.outstanding,
                        0,
                    ),
                    kind: 'ink' as const,
                    name: 'Sisa',
                },
            ],
        };
    });
    const activeFilters = [
        query.trim(),
        statusFilter,
        methodFilter,
        outstandingOnly ? 'outstanding' : '',
    ].filter(Boolean).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusLabel(statusFilter)}`,
            onClear: () => setStatusFilter(''),
        });
    }
    if (methodFilter) {
        filterChips.push({
            key: 'method',
            label: `Metode: ${methodFilter === 'CICIL' ? 'Cicil' : 'Lunas'}`,
            onClear: () => setMethodFilter(''),
        });
    }
    if (outstandingOnly) {
        filterChips.push({
            key: 'outstanding-only',
            label: 'Hanya yang masih bersisa',
            onClear: () => setOutstandingOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setMethodFilter('');
        setOutstandingOnly(false);
    };

    const form = useForm({
        employee_id: String(employees[0]?.id ?? ''),
        principal_amount: '',
        installment_amount: '',
        payment_method: 'CICIL',
        started_at: today(),
        note: '',
    });

    const closeForm = () => {
        setFormOpen(false);
        setEditingAdvance(null);
        form.reset();
    };

    const openCreate = () => {
        setEditingAdvance(null);
        form.reset();
        setFormOpen(true);
    };

    const openEdit = (advance: Advance) => {
        setEditingAdvance(advance);
        form.setData({
            employee_id: String(advance.employee_id),
            principal_amount: String(advance.principal),
            installment_amount: String(advance.installment),
            payment_method: advance.method,
            started_at: advance.started_at,
            note: advance.note ?? '',
        });
        setFormOpen(true);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (editingAdvance) {
            form.put(route('cash-advances.update', editingAdvance.id), {
                onSuccess: () => closeForm(),
            });
            return;
        }

        form.post(route('cash-advances.store'), {
            onSuccess: () => {
                form.reset('principal_amount', 'installment_amount', 'note');
                closeForm();
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Kasbon" />

            <PageHeader
                title="Kasbon"
                subtitle="Plafon 1x gaji pokok; cicilan maks 25%."
                breadcrumb={[{ label: 'SDM' }, { label: 'Kasbon' }]}
                actions={
                    <button
                        type="button"
                        className="btn btn-ink btn-sm"
                        onClick={openCreate}
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Tambah Kasbon
                    </button>
                }
            />

            <div className="flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total pokok"
                        value={
                            <CountUp
                                value={totalPrincipal}
                                format={compactRupiah}
                            />
                        }
                        icon={Wallet}
                        tone="brand"
                    />
                    <StatCard
                        label="Sisa kasbon"
                        value={
                            <CountUp
                                value={totalOutstanding}
                                format={compactRupiah}
                            />
                        }
                        icon={BadgeDollarSign}
                        tone="warn"
                    />
                    <StatCard
                        label="Kasbon aktif"
                        value={<CountUp value={activeAdvances.length} />}
                        icon={Wallet}
                        tone="ok"
                        hint={`${paidAdvances.length} lunas`}
                    />
                    <StatCard
                        label="Kasbon tercatat"
                        value={<CountUp value={advances.length} />}
                        icon={Wallet}
                        tone="info"
                    />
                </KpiGrid>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Pokok vs Sisa per Status"
                        description="Ringkasan nilai kasbon yang berjalan."
                    />
                    <ChartBars
                        data={chartData}
                        height={170}
                        format={compactRupiah}
                    />
                </section>

                <FilterCard
                    title="Filter Kasbon"
                    description="Saring kasbon berdasarkan status, metode, dan sisa tagihan."
                    summary={`${filtered.length} dari ${advances.length} kasbon`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh kasbon tercatat."
                >
                    <FilterBar
                        columns={4}
                        action={
                            <FilterReset
                                onClick={resetFilters}
                                activeCount={activeFilters}
                            />
                        }
                    >
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama atau NIP…"
                        />
                        <FilterSelect
                            label="Filter status kasbon"
                            value={statusFilter}
                            onChange={setStatusFilter}
                            allLabel="Semua status"
                            options={[
                                { value: 'ACTIVE', label: 'Aktif' },
                                { value: 'PAID', label: 'Lunas' },
                                { value: 'CANCELLED', label: 'Dibatalkan' },
                            ]}
                        />
                        <FilterSelect
                            label="Filter metode"
                            value={methodFilter}
                            onChange={setMethodFilter}
                            allLabel="Semua metode"
                            options={[
                                { value: 'CICIL', label: 'Cicil' },
                                { value: 'LUNAS', label: 'Lunas' },
                            ]}
                        />
                        <label className="flex items-center gap-2 px-2 text-xs">
                            <input
                                type="checkbox"
                                checked={outstandingOnly}
                                onChange={(event) =>
                                    setOutstandingOnly(event.target.checked)
                                }
                            />
                            Hanya yang masih bersisa
                        </label>
                    </FilterBar>
                </FilterCard>

                <section className="card min-w-0 p-5 sm:p-6">
                    <SectionHeader
                        title="Daftar Kasbon"
                        description={`${filtered.length} dari ${advances.length} kasbon tercatat`}
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Pegawai</th>
                                    <th scope="col" className="text-right">
                                        Pokok
                                    </th>
                                    <th scope="col" className="text-right">
                                        Cicilan
                                    </th>
                                    <th scope="col" className="text-right">
                                        Sisa
                                    </th>
                                    <th scope="col">Metode</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagination.paged.map((advance) => (
                                    <tr key={advance.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {advance.employee}
                                            </p>
                                            <p className="t-muted font-mono text-[11px]">
                                                {advance.nip} ·{' '}
                                                {advance.started_at}
                                            </p>
                                        </td>
                                        <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                            {rupiah(advance.principal)}
                                        </td>
                                        <td className="num t-body whitespace-nowrap text-right">
                                            {rupiah(advance.installment)}
                                        </td>
                                        <td
                                            className="num whitespace-nowrap text-right"
                                            style={{ color: 'var(--bad)' }}
                                        >
                                            {rupiah(advance.outstanding)}
                                        </td>
                                        <td>
                                            <span className="chip chip-neutral">
                                                {advance.method}
                                            </span>
                                        </td>
                                        <td>
                                            <span
                                                className={`chip ${statusChip(
                                                    advance.status,
                                                )}`}
                                            >
                                                {statusLabel(advance.status)}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            {advance.status === 'ACTIVE' && (
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        onClick={() =>
                                                            openEdit(advance)
                                                        }
                                                    >
                                                        Ubah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        style={{
                                                            color: 'var(--bad)',
                                                        }}
                                                        onClick={() =>
                                                            setCancelTarget(
                                                                advance,
                                                            )
                                                        }
                                                    >
                                                        Batalkan
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={7}>
                                            <EmptyState
                                                icon={Wallet}
                                                title="Belum ada kasbon"
                                                description="Kasbon pegawai yang dicatat akan muncul di sini lengkap dengan sisa cicilannya."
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
                        label="kasbon"
                    />
                </section>
            </div>

            <FormDialog
                open={formOpen}
                title={editingAdvance ? 'Ubah Kasbon' : 'Tambah Kasbon'}
                description={
                    editingAdvance
                        ? 'Hanya cicilan dan catatan yang dapat diubah pada kasbon aktif.'
                        : 'Potongan otomatis dihitung saat payroll.'
                }
                submitLabel={
                    editingAdvance ? 'Simpan Perubahan' : 'Simpan Kasbon'
                }
                processing={form.processing}
                size="md"
                onClose={closeForm}
                onSubmit={submit}
            >
                <UnseenErrors errors={form.errors} seen={ADVANCE_FIELDS} />
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Pegawai"
                        htmlFor="employee_id"
                        error={form.errors.employee_id}
                        className="sm:col-span-2"
                    >
                        <select
                            id="employee_id"
                            className="select"
                            disabled={!!editingAdvance}
                            value={form.data.employee_id}
                            aria-invalid={!!form.errors.employee_id}
                            aria-describedby={
                                form.errors.employee_id
                                    ? 'employee_id-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('employee_id', e.target.value)
                            }
                        >
                            {employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name} ·{' '}
                                    {rupiah(employee.base_salary)}
                                </option>
                            ))}
                        </select>
                    </Field>

                    <Field
                        label="Pokok pinjaman (Rp)"
                        htmlFor="principal_amount"
                        error={form.errors.principal_amount}
                        className="sm:col-span-2"
                    >
                        <input
                            id="principal_amount"
                            type="number"
                            className="input num"
                            disabled={!!editingAdvance}
                            value={form.data.principal_amount}
                            aria-invalid={!!form.errors.principal_amount}
                            aria-describedby={
                                form.errors.principal_amount
                                    ? 'principal_amount-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('principal_amount', e.target.value)
                            }
                        />
                    </Field>

                    <Field
                        label="Metode"
                        htmlFor="payment_method"
                        error={form.errors.payment_method}
                        className="sm:col-span-2"
                    >
                        <select
                            id="payment_method"
                            className="select"
                            disabled={!!editingAdvance}
                            value={form.data.payment_method}
                            aria-invalid={!!form.errors.payment_method}
                            aria-describedby={
                                form.errors.payment_method
                                    ? 'payment_method-error'
                                    : undefined
                            }
                            onChange={(e) =>
                                form.setData('payment_method', e.target.value)
                            }
                        >
                            <option value="CICIL">Cicil</option>
                            <option value="LUNAS">Lunas</option>
                        </select>
                    </Field>

                    {form.data.payment_method === 'CICIL' && (
                        <Field
                            label="Cicilan per periode (Rp)"
                            htmlFor="installment_amount"
                            error={form.errors.installment_amount}
                            hint="Maksimal 25% gaji pokok."
                            className="sm:col-span-2"
                        >
                            <input
                                id="installment_amount"
                                type="number"
                                className="input num"
                                value={form.data.installment_amount}
                                aria-invalid={!!form.errors.installment_amount}
                                aria-describedby={
                                    form.errors.installment_amount
                                        ? 'installment_amount-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    form.setData(
                                        'installment_amount',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    )}

                    <Field
                        label="Tanggal mulai"
                        error={form.errors.started_at}
                        className="sm:col-span-2"
                    >
                        <DatePicker
                            label="Tanggal mulai kasbon"
                            value={form.data.started_at}
                            onChange={(value) =>
                                form.setData('started_at', value)
                            }
                            disabled={!!editingAdvance}
                            fullWidth
                            showLabel={false}
                        />
                    </Field>

                    <Field
                        label="Catatan"
                        htmlFor="note"
                        error={form.errors.note}
                        hint="Opsional."
                        className="sm:col-span-2"
                    >
                        <input
                            id="note"
                            className="input"
                            value={form.data.note}
                            aria-invalid={!!form.errors.note}
                            aria-describedby={
                                form.errors.note ? 'note-error' : undefined
                            }
                            onChange={(e) =>
                                form.setData('note', e.target.value)
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <ConfirmDialog
                open={!!cancelTarget}
                title="Batalkan kasbon ini?"
                description={
                    cancelTarget
                        ? `${cancelTarget.employee} · sisa ${rupiah(cancelTarget.outstanding)}`
                        : undefined
                }
                confirmLabel="Batalkan kasbon"
                tone="danger"
                processing={cancelling}
                onClose={() => {
                    if (!cancelling) setCancelTarget(null);
                }}
                onConfirm={() => {
                    if (!cancelTarget) return;
                    setCancelling(true);
                    router.post(
                        route('cash-advances.cancel', cancelTarget.id),
                        {},
                        {
                            preserveScroll: true,
                            onFinish: () => {
                                setCancelling(false);
                                setCancelTarget(null);
                            },
                        },
                    );
                }}
            />
        </AuthenticatedLayout>
    );
}
