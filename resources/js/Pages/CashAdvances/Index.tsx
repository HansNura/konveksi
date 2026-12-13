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
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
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
import {
    BadgeDollarSign,
    Check,
    ChevronRight,
    FileText,
    Lock,
    Plus,
    Search,
    UserRound,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Employee = {
    id: number;
    name: string;
    nip: string;
    base_salary: number;
};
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

/** Plafon pokok dan cicilan mengikuti aturan server (PayrollConfig default). */
const MAX_PRINCIPAL_PERCENT = 100;
const MAX_INSTALLMENT_PERCENT = 25;

const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

function readableDate(value?: string): string {
    if (!value) return 'Belum dipilih';

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (!match) return value;

    return `${Number(match[3])} ${monthNames[Number(match[2]) - 1]} ${match[1]}`;
}

function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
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
    const [formError, setFormError] = useState<string | null>(null);
    const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
    const [employeeDraftId, setEmployeeDraftId] = useState('');
    const [employeeSearch, setEmployeeSearch] = useState('');
    const employeeSearchRef = useRef<HTMLInputElement>(null);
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
        employee_id: '',
        principal_amount: '',
        installment_amount: '',
        payment_method: 'CICIL',
        started_at: today(),
        note: '',
    });

    /** Mode koreksi: pegawai, pokok, metode, dan tanggal berasal dari baris tabel. */
    const rowLocked = editingAdvance !== null;
    const selectedEmployee = employees.find(
        (employee) => String(employee.id) === form.data.employee_id,
    );
    const baseSalary = selectedEmployee?.base_salary ?? 0;
    const maxPrincipal = baseSalary * (MAX_PRINCIPAL_PERCENT / 100);
    const maxInstallment = baseSalary * (MAX_INSTALLMENT_PERCENT / 100);
    const principalValue = Number(form.data.principal_amount) || 0;
    const installmentValue = Number(form.data.installment_amount) || 0;
    const remainingPlafon = Math.max(maxPrincipal - principalValue, 0);
    const pickerEmployees = useMemo(() => {
        const needle = employeeSearch.trim().toLowerCase();

        return employees.filter((employee) => {
            if (!needle) return true;

            return [employee.name, employee.nip].some((value) =>
                String(value).toLowerCase().includes(needle),
            );
        });
    }, [employeeSearch, employees]);

    useEffect(() => {
        if (!employeePickerOpen) return;

        const timer = window.setTimeout(
            () => employeeSearchRef.current?.focus(),
            40,
        );
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            // Esc hanya menutup picker, bukan seluruh form.
            event.stopPropagation();
            setEmployeePickerOpen(false);
        };

        document.addEventListener('keydown', onKeyDown, true);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKeyDown, true);
        };
    }, [employeePickerOpen]);

    const openEmployeePicker = () => {
        if (rowLocked) return;

        setEmployeeDraftId(form.data.employee_id);
        setEmployeeSearch('');
        setEmployeePickerOpen(true);
    };

    const confirmEmployee = () => {
        if (!employeeDraftId) return;

        form.setData('employee_id', employeeDraftId);
        setEmployeePickerOpen(false);
        setFormError(null);
    };

    const changeMethod = (method: string) => {
        form.setData({
            ...form.data,
            payment_method: method,
            installment_amount:
                method === 'LUNAS'
                    ? '0'
                    : form.data.installment_amount === '0'
                      ? ''
                      : form.data.installment_amount,
        });
        setFormError(null);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditingAdvance(null);
        setEmployeePickerOpen(false);
        setFormError(null);
        form.reset();
    };

    const openCreate = () => {
        setEditingAdvance(null);
        setFormError(null);
        form.reset();
        form.setData('started_at', today());
        setFormOpen(true);
    };

    const openEdit = (advance: Advance) => {
        setEditingAdvance(advance);
        setFormError(null);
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

    const fail = (message: string) => {
        setFormError(message);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.employee_id) {
            return fail('Pilih pegawai terlebih dahulu.');
        }

        if (!rowLocked && baseSalary <= 0) {
            return fail(
                'Pegawai ini belum punya gaji pokok. Lengkapi jenjang/grade pegawai sebelum mencatat kasbon.',
            );
        }

        if (!(principalValue > 0)) {
            return fail('Pokok pinjaman harus lebih dari 0.');
        }

        if (maxPrincipal > 0 && principalValue > maxPrincipal) {
            return fail(
                `Pokok pinjaman melebihi plafon ${MAX_PRINCIPAL_PERCENT}% gaji pokok (${rupiah(
                    maxPrincipal,
                )}).`,
            );
        }

        if (form.data.payment_method === 'CICIL') {
            if (!(installmentValue > 0)) {
                return fail(
                    'Cicilan per periode harus lebih dari 0 untuk metode Cicil.',
                );
            }

            if (maxInstallment > 0 && installmentValue > maxInstallment) {
                return fail(
                    `Cicilan melebihi batas ${MAX_INSTALLMENT_PERCENT}% gaji pokok (${rupiah(
                        maxInstallment,
                    )}).`,
                );
            }
        }

        if (!form.data.started_at) {
            return fail('Tentukan tanggal mulai kasbon.');
        }

        setFormError(null);

        if (editingAdvance) {
            form.put(route('cash-advances.update', editingAdvance.id), {
                preserveScroll: true,
                onSuccess: () => closeForm(),
            });
            return;
        }

        form.post(route('cash-advances.store'), {
            preserveScroll: true,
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
                size="form"
                title={
                    editingAdvance
                        ? 'Form Koreksi Kasbon'
                        : 'Form Kasbon Pegawai'
                }
                description={
                    editingAdvance
                        ? 'Perbaiki cicilan atau catatan pada kasbon aktif. Pegawai, pokok, dan metode mengikuti baris tabel.'
                        : 'Catat pinjaman pegawai dengan plafon 1x gaji pokok dan cicilan maksimal 25%.'
                }
                submitLabel={
                    editingAdvance ? 'Simpan Koreksi Kasbon' : 'Simpan Kasbon'
                }
                processing={form.processing}
                onClose={closeForm}
                onSubmit={submit}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <Wallet className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Sisa Plafon
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {selectedEmployee
                                    ? rupiah(remainingPlafon)
                                    : '—'}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span className="flex items-center gap-1.5">
                        <UserRound className="h-3.5 w-3.5 shrink-0" />
                        Pegawai aktif:{' '}
                        <strong className="t-strong">
                            {selectedEmployee?.name ?? '-'}
                        </strong>
                        {selectedEmployee && ` (${selectedEmployee.nip})`}
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    {formError && (
                        <FormErrorSummary
                            errors={[formError]}
                            title="Kasbon belum dapat disimpan"
                        />
                    )}

                    <FormErrorSummary
                        errors={form.errors}
                        title="Periksa isian kasbon"
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Ikuti empat langkah berikut. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Pilih pegawai',
                                description:
                                    'Cari nama atau NIP untuk melihat gaji pokok dan plafon kasbonnya.',
                            },
                            {
                                title: 'Tentukan pokok & metode',
                                description:
                                    'Pokok maksimal 1x gaji pokok. Metode menentukan cara pelunasan.',
                            },
                            {
                                title: 'Atur cicilan',
                                description:
                                    'Cicilan per periode maksimal 25% gaji pokok dan hanya untuk metode Cicil.',
                            },
                            {
                                title: 'Periksa tanggal & catatan',
                                description:
                                    'Pastikan tanggal mulai benar dan tujuan kasbon tercatat.',
                            },
                        ]}
                        note="Plafon dan cicilan tetap diperiksa server memakai konfigurasi payroll yang berlaku. Cicilan kasbon aktif dipotong otomatis saat payroll; kasbon yang dibatalkan tidak dihitung."
                    />

                    <FormSection
                        step={1}
                        title="Pegawai & Gaji Pokok"
                        description={
                            rowLocked
                                ? 'Pegawai terkunci dari baris kasbon yang dikoreksi.'
                                : 'Pilih pegawai penerima kasbon; gaji pokok menentukan plafon.'
                        }
                    >
                        <div className="space-y-3">
                            <Field
                                label="Pegawai"
                                required={!rowLocked}
                                locked={rowLocked}
                                error={form.errors.employee_id}
                            >
                                {rowLocked ? (
                                    <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-xs font-bold text-white shadow-sm">
                                                {initials(
                                                    selectedEmployee?.name ??
                                                        '?',
                                                )}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2">
                                                    <span className="t-strong truncate text-xs font-bold sm:text-sm">
                                                        {selectedEmployee?.name ??
                                                            '-'}
                                                    </span>
                                                    <span className="chip chip-neutral text-[10px]">
                                                        {selectedEmployee?.nip}
                                                    </span>
                                                </span>
                                                <span className="t-muted mt-0.5 block truncate text-[11px]">
                                                    {selectedEmployee
                                                        ? `Gaji pokok ${rupiah(
                                                              baseSalary,
                                                          )}`
                                                        : 'Gaji pokok pegawai tidak terbaca (pegawai nonaktif)'}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="chip chip-neutral inline-flex shrink-0 items-center gap-1 text-[10px]">
                                            <Lock className="h-3 w-3" />
                                            Dari baris
                                        </span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-left transition-colors hover:border-[var(--brand)] hover:bg-[var(--surface)]"
                                        onClick={openEmployeePicker}
                                    >
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span
                                                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold shadow-sm ${
                                                    selectedEmployee
                                                        ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white'
                                                        : 'border border-dashed border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-3)]'
                                                }`}
                                            >
                                                {selectedEmployee ? (
                                                    initials(
                                                        selectedEmployee.name,
                                                    )
                                                ) : (
                                                    <UserRound className="h-4 w-4" />
                                                )}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2">
                                                    <span
                                                        className={`truncate text-xs font-bold sm:text-sm ${
                                                            selectedEmployee
                                                                ? 't-strong'
                                                                : 't-muted'
                                                        }`}
                                                    >
                                                        {selectedEmployee?.name ??
                                                            'Pilih pegawai'}
                                                    </span>
                                                    {selectedEmployee && (
                                                        <span className="chip chip-neutral text-[10px]">
                                                            {
                                                                selectedEmployee.nip
                                                            }
                                                        </span>
                                                    )}
                                                </span>
                                                <span className="t-muted mt-0.5 block truncate text-[11px]">
                                                    {selectedEmployee
                                                        ? `Gaji pokok ${rupiah(
                                                              baseSalary,
                                                          )}`
                                                        : 'Klik untuk mencari nama atau NIP'}
                                                </span>
                                            </span>
                                        </span>
                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)]">
                                            <ChevronRight className="h-4 w-4" />
                                        </span>
                                    </button>
                                )}
                            </Field>

                            <div className="grid gap-2 sm:grid-cols-3">
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Gaji Pokok
                                    </p>
                                    <p className="num t-strong mt-0.5 text-sm font-bold">
                                        {selectedEmployee
                                            ? rupiah(baseSalary)
                                            : '—'}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                                        Dasar perhitungan plafon dan cicilan.
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Plafon 1x
                                    </p>
                                    <p
                                        className="num mt-0.5 text-sm font-bold"
                                        style={{ color: 'var(--brand)' }}
                                    >
                                        {selectedEmployee
                                            ? rupiah(maxPrincipal)
                                            : '—'}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                                        Pokok kasbon tidak boleh melebihi nilai
                                        ini.
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Cicilan Maks 25%
                                    </p>
                                    <p
                                        className="num mt-0.5 text-sm font-bold"
                                        style={{ color: 'var(--brand)' }}
                                    >
                                        {selectedEmployee
                                            ? rupiah(maxInstallment)
                                            : '—'}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                                        Batas potongan per periode payroll.
                                    </p>
                                </div>
                            </div>

                            {selectedEmployee &&
                                baseSalary <= 0 &&
                                !rowLocked && (
                                    <p
                                        className="flex items-start gap-2 rounded-2xl border px-3 py-2 text-[11px]"
                                        style={{
                                            borderColor:
                                                'color-mix(in srgb, var(--warn) 35%, transparent)',
                                            background: 'var(--warn-bg)',
                                            color: 'var(--warn)',
                                        }}
                                        role="alert"
                                    >
                                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                        Pegawai ini belum punya gaji pokok.
                                        Lengkapi jenjang/grade pegawai dahulu
                                        agar plafon kasbon bisa dihitung.
                                    </p>
                                )}
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Nominal & Metode Kasbon"
                        description="Tentukan nilai pinjaman dan cara pelunasannya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Pokok pinjaman (Rp)"
                                    htmlFor="principal_amount"
                                    required
                                    locked={rowLocked}
                                    error={form.errors.principal_amount}
                                    hint={
                                        selectedEmployee
                                            ? `Maksimal ${rupiah(
                                                  maxPrincipal,
                                              )} (1x gaji pokok).`
                                            : 'Pilih pegawai untuk melihat plafon.'
                                    }
                                >
                                    <input
                                        id="principal_amount"
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder="cth. 1500000"
                                        className="input num disabled:opacity-50"
                                        disabled={rowLocked}
                                        value={form.data.principal_amount}
                                        aria-invalid={
                                            !!form.errors.principal_amount
                                        }
                                        aria-describedby={
                                            form.errors.principal_amount
                                                ? 'principal_amount-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                'principal_amount',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <Field
                                    label="Metode pelunasan"
                                    htmlFor="payment_method"
                                    required
                                    locked={rowLocked}
                                    error={form.errors.payment_method}
                                    hint={
                                        form.data.payment_method === 'LUNAS'
                                            ? 'Lunas: tidak ada potongan bertahap, sisa dibayar sekaligus.'
                                            : 'Cicil: sisa dipotong tiap periode payroll.'
                                    }
                                >
                                    <select
                                        id="payment_method"
                                        className="select disabled:opacity-50"
                                        disabled={rowLocked}
                                        value={form.data.payment_method}
                                        aria-invalid={
                                            !!form.errors.payment_method
                                        }
                                        aria-describedby={
                                            form.errors.payment_method
                                                ? 'payment_method-error'
                                                : undefined
                                        }
                                        onChange={(e) =>
                                            changeMethod(e.target.value)
                                        }
                                    >
                                        <option value="CICIL">Cicil</option>
                                        <option value="LUNAS">Lunas</option>
                                    </select>
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <Field
                                    label="Cicilan per periode (Rp)"
                                    htmlFor="installment_amount"
                                    required={
                                        form.data.payment_method === 'CICIL'
                                    }
                                    error={form.errors.installment_amount}
                                    hint={
                                        form.data.payment_method === 'LUNAS'
                                            ? 'Tidak aktif — metode Lunas menyimpan cicilan 0.'
                                            : `Maksimal ${rupiah(
                                                  maxInstallment,
                                              )} (25% gaji pokok).`
                                    }
                                >
                                    <input
                                        id="installment_amount"
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder="cth. 300000"
                                        className="input num disabled:opacity-50"
                                        disabled={
                                            form.data.payment_method !== 'CICIL'
                                        }
                                        value={form.data.installment_amount}
                                        aria-invalid={
                                            !!form.errors.installment_amount
                                        }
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
                            </div>

                            <div className="md:col-span-6">
                                <div className="mt-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Sisa plafon setelah kasbon ini
                                    </p>
                                    <p className="num t-strong mt-0.5 text-sm font-bold">
                                        {selectedEmployee
                                            ? rupiah(remainingPlafon)
                                            : '—'}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                                        Dihitung dari plafon dikurangi pokok
                                        yang diisi.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Masa Berlaku & Catatan"
                        description="Tentukan kapan kasbon mulai berjalan dan alasannya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-5">
                                <Field
                                    label="Tanggal mulai"
                                    required
                                    locked={rowLocked}
                                    error={form.errors.started_at}
                                >
                                    <DatePicker
                                        label="Tanggal mulai kasbon"
                                        value={form.data.started_at}
                                        onChange={(value) =>
                                            form.setData('started_at', value)
                                        }
                                        disabled={rowLocked}
                                        fullWidth
                                        showLabel={false}
                                    />
                                    <p className="t-muted mt-1.5 flex items-center justify-between px-1 text-[11px]">
                                        <span>Format tampilan:</span>
                                        <span className="num font-semibold">
                                            {readableDate(form.data.started_at)}
                                        </span>
                                    </p>
                                </Field>
                            </div>

                            <div className="md:col-span-7">
                                <Field
                                    label="Catatan"
                                    htmlFor="note"
                                    optional
                                    error={form.errors.note}
                                    hint="Tuliskan tujuan kasbon, mis. biaya sekolah atau kebutuhan mendesak."
                                >
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 transition-colors focus-within:border-[var(--ink)] focus-within:bg-[var(--surface)]">
                                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-3)]" />
                                        <textarea
                                            id="note"
                                            rows={3}
                                            maxLength={255}
                                            placeholder="cth. Kasbon untuk biaya sekolah anak, disetujui atasan langsung…"
                                            style={{ boxShadow: 'none' }}
                                            className="min-h-0 w-full flex-1 resize-none border-0 bg-transparent p-0 text-xs leading-relaxed outline-none placeholder:text-[var(--text-3)]"
                                            value={form.data.note}
                                            aria-invalid={!!form.errors.note}
                                            aria-describedby={
                                                form.errors.note
                                                    ? 'note-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'note',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </Field>
                            </div>
                        </div>
                    </FormSection>
                </div>
            </FormDialog>

            {employeePickerOpen &&
                createPortal(
                    <div
                        className="bg-[var(--ink)]/35 fixed inset-0 z-[110] flex items-center justify-center p-3 backdrop-blur-sm sm:p-5"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setEmployeePickerOpen(false);
                            }
                        }}
                    >
                        <div
                            className="flex max-h-[88vh] w-[min(680px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
                            role="dialog"
                            aria-modal="true"
                            aria-label="Pilih Data Pegawai"
                        >
                            <div className="border-b border-[var(--border)] p-4 sm:p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white shadow-sm">
                                            <Users className="h-4 w-4" />
                                        </span>
                                        <div>
                                            <h2 className="display t-strong text-base font-bold sm:text-lg">
                                                Pilih Pegawai Kasbon
                                            </h2>
                                            <p className="t-muted mt-0.5 text-xs">
                                                Cari nama atau NIP. Plafon
                                                mengikuti gaji pokok pegawai.
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className="icon-btn"
                                        onClick={() =>
                                            setEmployeePickerOpen(false)
                                        }
                                        aria-label="Tutup pilih pegawai"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>

                                <div className="mt-4 flex items-center gap-2">
                                    <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-transparent bg-[var(--surface-2)] px-4 py-2.5 transition-colors focus-within:border-[var(--border-strong)] focus-within:bg-[var(--surface)]">
                                        <Search className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                                        <input
                                            ref={employeeSearchRef}
                                            type="text"
                                            value={employeeSearch}
                                            onChange={(event) =>
                                                setEmployeeSearch(
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Cari nama pegawai atau NIP…"
                                            aria-label="Cari pegawai"
                                            style={{ boxShadow: 'none' }}
                                            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-medium outline-none placeholder:text-[var(--text-3)] sm:text-sm"
                                        />
                                        {employeeSearch && (
                                            <button
                                                type="button"
                                                className="text-[var(--text-3)] hover:text-[var(--text)]"
                                                onClick={() =>
                                                    setEmployeeSearch('')
                                                }
                                                aria-label="Hapus pencarian"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    <span className="chip chip-neutral shrink-0">
                                        {pickerEmployees.length} pegawai
                                    </span>
                                </div>
                            </div>

                            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[var(--surface-2)] p-3 sm:p-4">
                                {pickerEmployees.length > 0 ? (
                                    pickerEmployees.map((employee) => {
                                        const selected =
                                            String(employee.id) ===
                                            employeeDraftId;

                                        return (
                                            <button
                                                key={employee.id}
                                                type="button"
                                                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all sm:px-4 ${
                                                    selected
                                                        ? 'border-[var(--brand)] bg-[var(--surface)] shadow-sm ring-2 ring-[var(--brand-soft)]'
                                                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                                                }`}
                                                onClick={() =>
                                                    setEmployeeDraftId(
                                                        String(employee.id),
                                                    )
                                                }
                                                onDoubleClick={() => {
                                                    form.setData(
                                                        'employee_id',
                                                        String(employee.id),
                                                    );
                                                    setEmployeePickerOpen(
                                                        false,
                                                    );
                                                }}
                                            >
                                                <span className="flex min-w-0 items-center gap-3">
                                                    <span
                                                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold ${
                                                            selected
                                                                ? 'bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white'
                                                                : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                                                        }`}
                                                    >
                                                        {initials(
                                                            employee.name,
                                                        )}
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="flex flex-wrap items-center gap-2">
                                                            <span className="t-strong truncate text-xs font-bold sm:text-sm">
                                                                {employee.name}
                                                            </span>
                                                            <span className="chip chip-neutral text-[10px]">
                                                                {employee.nip}
                                                            </span>
                                                        </span>
                                                        <span className="t-muted mt-0.5 block truncate text-[11px]">
                                                            Gaji pokok{' '}
                                                            {rupiah(
                                                                employee.base_salary,
                                                            )}
                                                        </span>
                                                    </span>
                                                </span>
                                                <span
                                                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                                                        selected
                                                            ? 'bg-[var(--ink)] text-[var(--ink-text)]'
                                                            : 'border border-[var(--border-strong)] text-transparent'
                                                    }`}
                                                >
                                                    <Check className="h-3.5 w-3.5" />
                                                </span>
                                            </button>
                                        );
                                    })
                                ) : (
                                    <div className="grid min-h-40 place-items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
                                        <div>
                                            <Search className="t-muted mx-auto h-6 w-6" />
                                            <p className="t-strong mt-2 text-sm font-semibold">
                                                Pegawai tidak ditemukan
                                            </p>
                                            <p className="t-muted mt-0.5 text-xs">
                                                Ubah kata kunci atau reset
                                                pencarian.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] p-4">
                                <span className="t-muted truncate text-[11px]">
                                    Dipilih:{' '}
                                    {employees.find(
                                        (employee) =>
                                            String(employee.id) ===
                                            employeeDraftId,
                                    )?.name ?? '-'}
                                </span>
                                <div className="flex shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-soft btn-sm"
                                        onClick={() =>
                                            setEmployeePickerOpen(false)
                                        }
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={confirmEmployee}
                                        disabled={!employeeDraftId}
                                    >
                                        Pilih Pegawai
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}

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
