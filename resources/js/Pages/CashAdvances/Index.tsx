import ActionMenu from '@/Components/ui/ActionMenu';
import ChartBars from '@/Components/ui/ChartBars';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import CountUp from '@/Components/ui/CountUp';
import DatePicker from '@/Components/ui/DatePicker';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import { FilterCheck, FilterSelect } from '@/Components/ui/FilterBar';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import StatCard from '@/Components/ui/StatCard';
import PdfPreviewDialog from '@/Components/ui/PdfPreviewDialog';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah, rupiah } from '@/lib/format';
import { newIdempotencyKey } from '@/lib/idempotency';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    BadgeDollarSign,
    Ban,
    Check,
    ChevronRight,
    Download,
    Eye,
    FileText,
    Lock,
    Pencil,
    Plus,
    Search,
    UserRound,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CashAdvanceDetailDrawer from './Partials/CashAdvanceDetailDrawer';
import {
    cashAdvanceMethodLabel,
    cashAdvanceStatusChip,
    cashAdvanceStatusLabel,
    initials,
    readableDate,
    type CashAdvanceDetail,
    type CashAdvancePolicy,
} from './Partials/cashAdvanceMeta';

type Employee = {
    id: number;
    name: string;
    nip: string;
    base_salary: number;
};
type Advance = CashAdvanceDetail;

export default function CashAdvancesIndex({
    advances,
    employees,
    policy,
}: {
    advances: Advance[];
    employees: Employee[];
    policy: CashAdvancePolicy;
}) {
    const maxPrincipalPercent = policy.max_principal_percent ?? 100;
    const maxInstallmentPercent = policy.max_installment_percent ?? 25;
    const principalPercentLabel =
        maxPrincipalPercent === 100 ? '1x' : `${maxPrincipalPercent}%`;
    const [cancelTarget, setCancelTarget] = useState<Advance | null>(null);
    const [cancelNote, setCancelNote] = useState('');
    const [cancelError, setCancelError] = useState<string | null>(null);
    const [cancelling, setCancelling] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [detail, setDetail] = useState<Advance | null>(null);
    const [statementPreview, setStatementPreview] = useState<{
        previewUrl: string;
        downloadUrl: string;
        title: string;
        subtitle: string;
        downloadLabel: string;
        loadingMessage: string;
        downloadingMessage: string;
    } | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [koreksiTarget, setKoreksiTarget] = useState<Advance | null>(null);
    const [koreksiType, setKoreksiType] = useState<'ADD' | 'SUB' | 'INSTALLMENT'>('ADD');
    const [paymentTarget, setPaymentTarget] = useState<Advance | null>(null);
    const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
    const [employeeDraftId, setEmployeeDraftId] = useState('');
    const [employeeSearch, setEmployeeSearch] = useState('');
    const employeeSearchRef = useRef<HTMLInputElement>(null);
    const createKeyRef = useRef<string>('');
    const koreksiKeyRef = useRef<string>('');
    const paymentKeyRef = useRef<string>('');
    const cancelKeyRef = useRef<string>('');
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
            label: cashAdvanceStatusLabel(status),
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
    const activeAdvancedFilters = [statusFilter, methodFilter].filter(
        Boolean,
    ).length;

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${cashAdvanceStatusLabel(statusFilter)}`,
            tone: 'ok',
            onClear: () => setStatusFilter(''),
        });
    }
    if (methodFilter) {
        filterChips.push({
            key: 'method',
            label: `Metode: ${methodFilter === 'CICIL' ? 'Cicil' : 'Lunas'}`,
            tone: 'info',
            onClear: () => setMethodFilter(''),
        });
    }
    if (outstandingOnly) {
        filterChips.push({
            key: 'outstanding-only',
            label: 'Hanya yang masih bersisa',
            tone: 'brand',
            onClear: () => setOutstandingOnly(false),
        });
    }

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setMethodFilter('');
        setOutstandingOnly(false);
    };

    const resetAdvancedFilters = () => {
        setStatusFilter('');
        setMethodFilter('');
    };

    const form = useForm({
        employee_id: '',
        principal_amount: '',
        installment_amount: '',
        payment_method: 'CICIL',
        started_at: today(),
        note: '',
    });

    const adjustForm = useForm({
        amount: '',
        occurred_at: today(),
        note: '',
    });

    const installmentForm = useForm({
        installment_amount: '',
        note: '',
    });

    const paymentForm = useForm({
        amount: '',
        payment_channel: 'CASH',
        occurred_at: today(),
        note: '',
    });

    const selectedEmployee = employees.find(
        (employee) => String(employee.id) === form.data.employee_id,
    );
    const baseSalary = selectedEmployee?.base_salary ?? 0;
    const activeOutstandingForEmployee = useMemo(
        () =>
            form.data.employee_id
                ? advances
                      .filter(
                          (advance) =>
                              advance.employee_id ===
                                  Number(form.data.employee_id) &&
                              advance.status === 'ACTIVE',
                      )
                      .reduce(
                          (total, advance) => total + advance.outstanding,
                          0,
                      )
                : 0,
        [advances, form.data.employee_id],
    );
    const maxPrincipal = baseSalary * (maxPrincipalPercent / 100);
    const availablePlafon = Math.max(
        maxPrincipal - activeOutstandingForEmployee,
        0,
    );
    const maxInstallment = baseSalary * (maxInstallmentPercent / 100);
    const principalValue = Number(form.data.principal_amount) || 0;
    const installmentValue = Number(form.data.installment_amount) || 0;
    const remainingPlafon = Math.max(availablePlafon - principalValue, 0);
    const employeeActiveOutstanding = (employeeId: number) =>
        advances
            .filter(
                (advance) =>
                    advance.employee_id === employeeId &&
                    advance.status === 'ACTIVE',
            )
            .reduce((total, advance) => total + advance.outstanding, 0);
    const koreksiEmployee = employees.find(
        (employee) => employee.id === koreksiTarget?.employee_id,
    );
    const koreksiBaseSalary = koreksiEmployee?.base_salary ?? 0;
    const koreksiMaxInstallment =
        koreksiBaseSalary * (maxInstallmentPercent / 100);
    const draftEmployee = employees.find(
        (employee) => String(employee.id) === employeeDraftId,
    );
    const draftAvailablePlafon = draftEmployee
        ? Math.max(
              draftEmployee.base_salary * (maxPrincipalPercent / 100) -
                  employeeActiveOutstanding(draftEmployee.id),
              0,
          )
        : 0;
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
                method === 'CICIL'
                    ? form.data.installment_amount === '0'
                        ? ''
                        : form.data.installment_amount
                    : '0',
        });
        setFormError(null);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEmployeePickerOpen(false);
        setFormError(null);
        form.reset();
    };

    const openCreate = () => {
        setFormError(null);
        form.reset();
        form.setData('started_at', today());
        createKeyRef.current = newIdempotencyKey();
        setFormOpen(true);
    };

    const openCancel = (advance: Advance) => {
        setCancelTarget(advance);
        setCancelNote('');
        setCancelError(null);
        cancelKeyRef.current = newIdempotencyKey();
    };

    const openKoreksi = (advance: Advance) => {
        setKoreksiTarget(advance);
        setKoreksiType('ADD');
        koreksiKeyRef.current = newIdempotencyKey();
        adjustForm.clearErrors();
        adjustForm.setData({
            amount: '',
            occurred_at: today(),
            note: '',
        });
        installmentForm.clearErrors();
        installmentForm.setData({
            installment_amount: String(advance.installment),
            note: '',
        });
    };

    const closeKoreksi = () => {
        setKoreksiTarget(null);
        adjustForm.reset();
        installmentForm.reset();
    };

    const submitKoreksi = (event: FormEvent) => {
        event.preventDefault();
        if (!koreksiTarget) return;

        if (koreksiType === 'INSTALLMENT') {
            installmentForm.patch(
                route('cash-advances.installment', koreksiTarget.id),
                {
                    preserveScroll: true,
                    headers: {
                        'Idempotency-Key': koreksiKeyRef.current,
                    },
                    onSuccess: () => closeKoreksi(),
                },
            );
            return;
        }

        adjustForm.transform((data) => ({
            ...data,
            direction: koreksiType,
        }));
        adjustForm.post(route('cash-advances.adjust', koreksiTarget.id), {
            preserveScroll: true,
            headers: { 'Idempotency-Key': koreksiKeyRef.current },
            onSuccess: () => {
                adjustForm.transform((data) => data);
                closeKoreksi();
            },
        });
    };

    const openPayment = (advance: Advance) => {
        setPaymentTarget(advance);
        paymentForm.clearErrors();
        paymentForm.setData({
            amount: '',
            payment_channel: 'CASH',
            occurred_at: today(),
            note: '',
        });
        paymentKeyRef.current = newIdempotencyKey();
    };

    const closePayment = () => {
        setPaymentTarget(null);
        paymentForm.reset();
        paymentKeyRef.current = '';
    };

    const submitPayment = (event: FormEvent) => {
        event.preventDefault();
        if (!paymentTarget) return;

        paymentForm.post(
            route('cash-advances.payments.store', paymentTarget.id),
            {
                preserveScroll: true,
                headers: { 'Idempotency-Key': paymentKeyRef.current },
                onSuccess: () => closePayment(),
            },
        );
    };

    const fail = (message: string) => {
        setFormError(message);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.employee_id) {
            return fail('Pilih pegawai terlebih dahulu.');
        }

        if (baseSalary <= 0) {
            return fail(
                'Pegawai ini belum punya gaji pokok. Lengkapi jenjang/grade pegawai sebelum mencatat kasbon.',
            );
        }

        if (!(principalValue > 0)) {
            return fail('Pokok pinjaman harus lebih dari 0.');
        }

        if (maxPrincipal > 0 && principalValue > availablePlafon) {
            return fail(
                `Pokok pinjaman melebihi ${
                    activeOutstandingForEmployee > 0 ? 'sisa ' : ''
                }plafon ${principalPercentLabel} gaji pokok (${rupiah(
                    availablePlafon,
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
                    `Cicilan melebihi batas ${maxInstallmentPercent}% gaji pokok (${rupiah(
                        maxInstallment,
                    )}).`,
                );
            }
        }

        if (!form.data.started_at) {
            return fail('Tentukan tanggal mulai kasbon.');
        }

        setFormError(null);

        form.post(route('cash-advances.store'), {
            preserveScroll: true,
            headers: { 'Idempotency-Key': createKeyRef.current },
            onSuccess: () => {
                form.reset('principal_amount', 'installment_amount', 'note');
                closeForm();
            },
        });
    };

    const isRowSelected = (id: number) =>
        detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) => {
            if (open) return id;

            return current === id ? null : current;
        });

    const openStatement = (advance: Advance) => {
        setDetail(null);
        setStatementPreview({
            previewUrl: route('cash-advances.statement', {
                cashAdvance: advance.id,
                preview: 1,
            }),
            downloadUrl: route('cash-advances.statement', advance.id),
            title: 'Preview Riwayat Kasbon',
            subtitle: `${advance.employee} · ${advance.nip} · ${cashAdvanceStatusLabel(advance.status)}`,
            downloadLabel: 'Download PDF',
            loadingMessage: `Menyiapkan riwayat kasbon ${advance.employee}…`,
            downloadingMessage: `Sedang mengunduh riwayat kasbon ${advance.employee}…`,
        });
    };

    const openAllStatementsPreview = () => {
        setDetail(null);
        setStatementPreview({
            previewUrl: route('cash-advances.statements.all', {
                preview: 1,
            }),
            downloadUrl: route('cash-advances.statements.all'),
            title: 'Preview Semua Riwayat Kasbon',
            subtitle: `${advances.length} kasbon · semua pegawai`,
            downloadLabel: 'Download Semua Kasbon',
            loadingMessage: `Menyusun ${advances.length} riwayat kasbon…`,
            downloadingMessage: `Sedang menyusun & mengunduh ${advances.length} riwayat kasbon…`,
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Kasbon" />

            <PageHeader
                title="Kasbon"
                subtitle={`Plafon ${principalPercentLabel} gaji pokok; cicilan maks ${maxInstallmentPercent}%.`}
                breadcrumb={[{ label: 'SDM' }, { label: 'Kasbon' }]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {advances.length} kasbon
                        </span>
                        {advances.length > 0 && (
                            <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={openAllStatementsPreview}
                            >
                                <FileText className="h-3.5 w-3.5" />
                                Preview Semua Kasbon
                            </button>
                        )}
                        <button
                            type="button"
                            className="btn btn-ink btn-sm"
                            onClick={openCreate}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Kasbon
                        </button>
                    </>
                }
            />

            <div className="mt-5 flex flex-col gap-5">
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
                        hint="pokok kasbon tercatat"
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
                        hint="belum lunas"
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
                        hint="termasuk lunas & batal"
                    />
                </KpiGrid>

                {advances.length > 0 && (
                    <ChartCard
                        title="Pokok vs Sisa per Status"
                        description="Ringkasan nilai kasbon yang berjalan."
                    >
                        <ChartBars
                            data={chartData}
                            height={170}
                            format={compactRupiah}
                        />
                    </ChartCard>
                )}

                <FilterCard
                    title="Filter Kasbon"
                    description="Saring kasbon berdasarkan status, metode, dan sisa tagihan."
                    summary={`${filtered.length} dari ${advances.length} kasbon`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh kasbon tercatat."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari nama atau NIP…"
                            label="Cari kasbon pegawai"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya yang masih bersisa"
                            checked={outstandingOnly}
                            onChange={setOutstandingOnly}
                            icon={<Wallet className="h-3.5 w-3.5" />}
                        />
                    }
                    advanced={
                        <>
                            <FilterSelect
                                label="Status kasbon"
                                value={statusFilter}
                                onChange={setStatusFilter}
                                allLabel="Semua status"
                                icon={
                                    <BadgeDollarSign className="h-3.5 w-3.5 text-[var(--ok)]" />
                                }
                                options={[
                                    { value: 'ACTIVE', label: 'Aktif' },
                                    { value: 'PAID', label: 'Lunas' },
                                    { value: 'CANCELLED', label: 'Dibatalkan' },
                                ]}
                            />
                            <FilterSelect
                                label="Metode"
                                value={methodFilter}
                                onChange={setMethodFilter}
                                allLabel="Semua metode"
                                icon={
                                    <Wallet className="h-3.5 w-3.5 text-[var(--info)]" />
                                }
                                options={[
                                    { value: 'CICIL', label: 'Cicil · Payroll' },
                                    { value: 'LUNAS', label: 'Lunas · Payroll' },
                                    {
                                        value: 'MANUAL',
                                        label: 'Manual · Luar payroll',
                                    },
                                ]}
                            />
                        </>
                    }
                    advancedActiveCount={activeAdvancedFilters}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                />

                <TableCard
                    title="Daftar Kasbon"
                    description={`${filtered.length} dari ${advances.length} kasbon tercatat`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail & riwayat mutasi."
                    footer={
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
                    }
                >
                    {filtered.length === 0 ? (
                        <EmptyState
                            icon={Wallet}
                            title="Belum ada kasbon"
                            description="Kasbon pegawai yang dicatat akan muncul di sini lengkap dengan sisa cicilannya."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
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
                                        <tr
                                            key={advance.id}
                                            onClick={() => setDetail(advance)}
                                            className={`cursor-pointer ${
                                                isRowSelected(advance.id)
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td className="whitespace-nowrap">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                        <Wallet className="h-3.5 w-3.5" />
                                                    </span>
                                                    <span>
                                                        <span className="t-strong block font-semibold">
                                                            {advance.employee}
                                                        </span>
                                                        <span className="t-muted num block text-[11px]">
                                                            {advance.nip} ·{' '}
                                                            {readableDate(
                                                                advance.started_at,
                                                            )}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {rupiah(advance.principal)}
                                            </td>
                                            <td className="num t-body whitespace-nowrap text-right">
                                                {advance.method === 'CICIL'
                                                    ? rupiah(
                                                          advance.installment,
                                                      )
                                                    : '—'}
                                            </td>
                                            <td
                                                className="num whitespace-nowrap text-right font-semibold"
                                                style={{
                                                    color:
                                                        advance.outstanding > 0
                                                            ? 'var(--bad)'
                                                            : 'var(--text-3)',
                                                }}
                                            >
                                                {rupiah(advance.outstanding)}
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {cashAdvanceMethodLabel(
                                                        advance.method,
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={`chip ${cashAdvanceStatusChip(
                                                        advance.status,
                                                    )}`}
                                                >
                                                    {cashAdvanceStatusLabel(
                                                        advance.status,
                                                    )}
                                                </span>
                                            </td>
                                            <td
                                                className="text-right"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <ActionMenu
                                                    ariaLabel={`Aksi kasbon ${advance.employee}`}
                                                    headerMeta={advance.nip}
                                                    onOpenChange={menuOpenChange(
                                                        advance.id,
                                                    )}
                                                    items={[
                                                        {
                                                            key: 'detail',
                                                            label: 'Detail',
                                                            icon: (
                                                                <Eye className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--info-bg)] text-[var(--info)]',
                                                            onClick: () =>
                                                                setDetail(
                                                                    advance,
                                                                ),
                                                        },
                                                        {
                                                            key: 'statement',
                                                            label: 'Preview & Download',
                                                            icon: (
                                                                <Download className="h-3.5 w-3.5" />
                                                            ),
                                                            iconClass:
                                                                'bg-[var(--violet-bg)] text-[var(--violet)]',
                                                            onClick: () =>
                                                                openStatement(
                                                                    advance,
                                                                ),
                                                        },
                                                        ...(advance.status ===
                                                        'ACTIVE'
                                                            ? [
                                                                  {
                                                                      key: 'koreksi',
                                                                      label: 'Koreksi',
                                                                      icon: (
                                                                          <Pencil className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                      onClick:
                                                                          () =>
                                                                              openKoreksi(
                                                                                  advance,
                                                                              ),
                                                                  },
                                                                  {
                                                                      key: 'payment',
                                                                      label: 'Pembayaran',
                                                                      icon: (
                                                                          <Wallet className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--ok-bg)] text-[var(--ok)]',
                                                                      onClick:
                                                                          () =>
                                                                              openPayment(
                                                                                  advance,
                                                                              ),
                                                                  },
                                                                  {
                                                                      key: 'cancel',
                                                                      label: 'Batalkan',
                                                                      icon: (
                                                                          <Ban className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                      tone: 'danger' as const,
                                                                      dividerBefore:
                                                                          true,
                                                                      onClick:
                                                                          () =>
                                                                              openCancel(
                                                                                  advance,
                                                                              ),
                                                                  },
                                                              ]
                                                            : []),
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <CashAdvanceDetailDrawer
                    advance={detail}
                    baseSalary={
                        employees.find(
                            (employee) => employee.id === detail.employee_id,
                        )?.base_salary ?? 0
                    }
                    policy={policy}
                    onClose={() => setDetail(null)}
                    onKoreksi={(advance) => {
                        setDetail(null);
                        openKoreksi(advance);
                    }}
                    onPayment={(advance) => {
                        setDetail(null);
                        openPayment(advance);
                    }}
                    onCancel={(advance) => {
                        setDetail(null);
                        openCancel(advance);
                    }}
                    onStatement={(advance) => openStatement(advance)}
                />
            )}

            {statementPreview && (
                <PdfPreviewDialog
                    {...statementPreview}
                    onClose={() => setStatementPreview(null)}
                />
            )}

            <FormDialog
                open={formOpen}
                size="form"
                title="Form Kasbon Pegawai"
                description={`Catat pinjaman pegawai dengan plafon ${principalPercentLabel} gaji pokok dan cicilan maksimal ${maxInstallmentPercent}%. Koreksi setelah dibuat dicatat sebagai mutasi.`}
                submitLabel="Simpan Kasbon"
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
                                Sisa Plafon Setelah Isi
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
                                    `Pokok maksimal ${principalPercentLabel} gaji pokok. Metode menentukan cara pelunasan.`,
                            },
                            {
                                title: 'Atur cicilan',
                                description:
                                    `Cicilan per periode maksimal ${maxInstallmentPercent}% gaji pokok dan hanya untuk metode Cicil.`,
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
                        description="Pilih pegawai penerima kasbon; gaji pokok menentukan plafon."
                    >
                        <div className="space-y-3">
                            <Field
                                label="Pegawai"
                                required
                                error={form.errors.employee_id}
                                hint="Hanya pegawai aktif. Gaji pokok diambil dari jenjang/grade atau nominal individual pegawai."
                            >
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
                                                initials(selectedEmployee.name)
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
                                                        {selectedEmployee.nip}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="t-muted mt-0.5 block truncate text-[11px]">
                                                {selectedEmployee
                                                    ? `Gaji pokok ${rupiah(
                                                          baseSalary,
                                                      )} · Klik untuk ganti pegawai`
                                                    : 'Belum ada pegawai dipilih — klik untuk mencari nama atau NIP'}
                                            </span>
                                        </span>
                                    </span>
                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)]">
                                        <ChevronRight className="h-4 w-4" />
                                    </span>
                                </button>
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
                                        Plafon {principalPercentLabel}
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
                                        {activeOutstandingForEmployee > 0
                                            ? `Terpakai ${rupiah(activeOutstandingForEmployee)}. Sisa tersedia ${rupiah(availablePlafon)}.`
                                            : 'Pokok kasbon tidak boleh melebihi nilai ini.'}
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Cicilan Maks {maxInstallmentPercent}%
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

                            {selectedEmployee && baseSalary <= 0 && (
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
                                    error={form.errors.principal_amount}
                                    hint={
                                        selectedEmployee
                                            ? `Maksimal ${rupiah(
                                                  availablePlafon,
                                              )} (${principalPercentLabel} gaji pokok${
                                                  activeOutstandingForEmployee > 0
                                                      ? `, sisa setelah kasbon aktif ${rupiah(activeOutstandingForEmployee)}`
                                                      : ''
                                              }).`
                                            : 'Pilih pegawai untuk melihat plafon.'
                                    }
                                >
                                    <input
                                        id="principal_amount"
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder={
                                            selectedEmployee &&
                                            availablePlafon > 0
                                                ? `Maks. ${Math.round(
                                                      availablePlafon,
                                                  )}`
                                                : 'cth. 1500000'
                                        }
                                        className="input num disabled:opacity-50"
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
                                    error={form.errors.payment_method}
                                    hint={
                                        form.data.payment_method === 'MANUAL'
                                            ? 'Manual: tidak dipotong payroll; pelunasan dicatat lewat tombol Pembayaran.'
                                            : form.data.payment_method === 'LUNAS'
                                              ? 'Lunas: sisa dipotong penuh di payroll periode berikutnya.'
                                              : 'Cicil: sisa dipotong installment tiap periode payroll.'
                                    }
                                >
                                    <select
                                        id="payment_method"
                                        className="select disabled:opacity-50"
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
                                        <option value="CICIL">
                                            Cicil · Payroll
                                        </option>
                                        <option value="LUNAS">
                                            Lunas · Payroll
                                        </option>
                                        <option value="MANUAL">
                                            Manual · Di luar payroll
                                        </option>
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
                                        form.data.payment_method !== 'CICIL'
                                            ? 'Tidak aktif — hanya metode Cicil yang memakai cicilan.'
                                            : `Maksimal ${rupiah(
                                                  maxInstallment,
                                              )} (${maxInstallmentPercent}% gaji pokok).`
                                    }
                                >
                                    <input
                                        id="installment_amount"
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        placeholder={
                                            form.data.payment_method !== 'CICIL'
                                                ? 'Tidak aktif'
                                                : maxInstallment > 0
                                                  ? `cth. ${Math.round(
                                                        maxInstallment / 2,
                                                    )}`
                                                  : 'cth. 300000'
                                        }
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
                                        Sisa plafon tersedia sebelum kasbon ini
                                        dikurangi pokok yang diisi.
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
                                    error={form.errors.started_at}
                                    hint="Tanggal kasbon mulai berjalan; dipakai sebagai tanggal mutasi awal."
                                >
                                    <DatePicker
                                        label="Tanggal mulai kasbon"
                                        value={form.data.started_at}
                                        onChange={(value) =>
                                            form.setData('started_at', value)
                                        }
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
                                    hint="Opsional. Tuliskan tujuan kasbon agar mudah diaudit, mis. biaya sekolah atau kebutuhan mendesak."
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

            <FormDialog
                open={koreksiTarget !== null}
                size="md"
                title="Koreksi Kasbon"
                description={
                    koreksiTarget
                        ? `${koreksiTarget.employee} · pokok ${rupiah(koreksiTarget.principal)} · sisa ${rupiah(koreksiTarget.outstanding)}`
                        : undefined
                }
                submitLabel="Simpan Koreksi"
                processing={
                    koreksiType === 'INSTALLMENT'
                        ? installmentForm.processing
                        : adjustForm.processing
                }
                onClose={closeKoreksi}
                onSubmit={submitKoreksi}
            >
                <div className="space-y-4 sm:space-y-5">
                    {koreksiType === 'INSTALLMENT' ? (
                        <FormErrorSummary
                            errors={installmentForm.errors}
                            title="Periksa isian koreksi cicilan"
                        />
                    ) : (
                        <FormErrorSummary
                            errors={adjustForm.errors}
                            title="Periksa isian koreksi pokok"
                        />
                    )}

                    <FormGuide
                        title="Panduan koreksi"
                        description="Pilih jenis koreksi, isi detailnya, lalu simpan. Semua koreksi tercatat di riwayat mutasi."
                        steps={[
                            {
                                title: 'Pilih jenis koreksi',
                                description:
                                    'Tambah/kurangi pokok mengubah sisa kasbon; Ubah cicilan hanya tersedia untuk metode Cicil.',
                            },
                            {
                                title: 'Isi nominal & tanggal',
                                description:
                                    'Nominal koreksi wajib lebih dari 0. Tanggal dicatat sebagai tanggal mutasi.',
                            },
                            {
                                title: 'Tulis alasan koreksi',
                                description:
                                    'Catatan wajib untuk koreksi pokok agar perubahan mudah diaudit.',
                            },
                        ]}
                        note="Koreksi tidak dapat dilakukan saat payroll pegawai sedang menunggu persetujuan."
                    />

                    {koreksiTarget && (
                        <div className="grid gap-2 sm:grid-cols-3">
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Pokok saat ini
                                </p>
                                <p className="num t-strong mt-0.5 text-sm font-bold">
                                    {rupiah(koreksiTarget.principal)}
                                </p>
                                <p className="t-muted mt-0.5 text-[10px]">
                                    Nilai pinjaman tercatat.
                                </p>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Sisa saat ini
                                </p>
                                <p className="num t-strong mt-0.5 text-sm font-bold">
                                    {rupiah(koreksiTarget.outstanding)}
                                </p>
                                <p className="t-muted mt-0.5 text-[10px]">
                                    Belum dilunasi.
                                </p>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Gaji pokok
                                </p>
                                <p className="num t-strong mt-0.5 text-sm font-bold">
                                    {koreksiBaseSalary > 0
                                        ? rupiah(koreksiBaseSalary)
                                        : '—'}
                                </p>
                                <p className="t-muted mt-0.5 text-[10px]">
                                    Dasar plafon & cicilan.
                                </p>
                            </div>
                        </div>
                    )}

                    <FormSection
                        step={1}
                        title="Jenis Koreksi"
                        description="Pilih perubahan yang ingin dicatat."
                    >
                        <Field
                            label="Jenis koreksi"
                            htmlFor="koreksi_type"
                            required
                            hint={
                                koreksiType === 'ADD'
                                    ? 'Menambah pokok pinjaman dan sisa kasbon; total sisa aktif harus tetap dalam plafon gaji pokok.'
                                    : koreksiType === 'SUB'
                                      ? 'Mengurangi pokok pinjaman dan sisa kasbon; sisa tidak boleh negatif.'
                                      : 'Mengubah nominal cicilan per periode untuk metode Cicil.'
                            }
                        >
                            <select
                                id="koreksi_type"
                                className="select"
                                value={koreksiType}
                                onChange={(event) =>
                                    setKoreksiType(
                                        event.target.value as
                                            | 'ADD'
                                            | 'SUB'
                                            | 'INSTALLMENT',
                                    )
                                }
                            >
                                <option value="ADD">
                                    Tambah pokok pinjaman
                                </option>
                                <option value="SUB">
                                    Kurangi pokok pinjaman
                                </option>
                                {koreksiTarget?.method === 'CICIL' && (
                                    <option value="INSTALLMENT">
                                        Ubah cicilan per periode
                                    </option>
                                )}
                            </select>
                        </Field>
                    </FormSection>

                    {koreksiType === 'INSTALLMENT' ? (
                        <FormSection
                            step={2}
                            title="Cicilan Baru"
                            description="Atur ulang potongan cicilan tiap periode payroll."
                        >
                            <div className="space-y-4">
                                <Field
                                    label="Cicilan per periode (Rp)"
                                    htmlFor="koreksi_installment"
                                    required
                                    error={
                                        installmentForm.errors
                                            .installment_amount
                                    }
                                    hint={`Saat ini ${rupiah(
                                        koreksiTarget?.installment ?? 0,
                                    )}. Maksimal ${rupiah(
                                        koreksiMaxInstallment,
                                    )} (${maxInstallmentPercent}% gaji pokok).`}
                                >
                                    <input
                                        id="koreksi_installment"
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        className="input num"
                                        placeholder={
                                            koreksiMaxInstallment > 0
                                                ? `cth. ${Math.round(
                                                      koreksiMaxInstallment /
                                                          2,
                                                  )}`
                                                : 'cth. 300000'
                                        }
                                        value={
                                            installmentForm.data
                                                .installment_amount
                                        }
                                        onChange={(event) =>
                                            installmentForm.setData(
                                                'installment_amount',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Catatan perubahan cicilan"
                                    htmlFor="koreksi_installment_note"
                                    optional
                                    error={installmentForm.errors.note}
                                    hint="Opsional. Alasan perubahan cicilan disimpan di riwayat mutasi."
                                >
                                    <textarea
                                        id="koreksi_installment_note"
                                        rows={2}
                                        maxLength={255}
                                        className="input"
                                        placeholder="cth. Kesepakatan ulang cicilan dengan pegawai"
                                        value={installmentForm.data.note}
                                        onChange={(event) =>
                                            installmentForm.setData(
                                                'note',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>
                    ) : (
                        <FormSection
                            step={2}
                            title="Nominal, Tanggal & Alasan"
                            description="Isi nominal koreksi, tanggal kejadian, dan alasan yang jelas."
                        >
                            <div className="space-y-4">
                                <Field
                                    label="Nominal koreksi (Rp)"
                                    htmlFor="koreksi_amount"
                                    required
                                    error={adjustForm.errors.amount}
                                    hint={
                                        koreksiType === 'ADD'
                                            ? 'Pokok bertambah; sisa ikut bertambah. Total sisa kasbon aktif pegawai harus tetap dalam plafon.'
                                            : `Pokok berkurang; sisa ikut berkurang. Tidak boleh melebihi sisa saat ini ${rupiah(
                                                  koreksiTarget?.outstanding ??
                                                      0,
                                              )}.`
                                    }
                                >
                                    <input
                                        id="koreksi_amount"
                                        type="number"
                                        min="0"
                                        inputMode="numeric"
                                        className="input num"
                                        placeholder="cth. 200000"
                                        value={adjustForm.data.amount}
                                        onChange={(event) =>
                                            adjustForm.setData(
                                                'amount',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Tanggal koreksi"
                                    required
                                    error={adjustForm.errors.occurred_at}
                                    hint="Tanggal kejadian koreksi dicatat sebagai tanggal mutasi."
                                >
                                    <DatePicker
                                        label="Tanggal koreksi"
                                        value={adjustForm.data.occurred_at}
                                        onChange={(value) =>
                                            adjustForm.setData(
                                                'occurred_at',
                                                value,
                                            )
                                        }
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>
                                <Field
                                    label="Catatan koreksi"
                                    htmlFor="koreksi_note"
                                    required
                                    error={adjustForm.errors.note}
                                    hint="Wajib. Alasan koreksi tampil di riwayat mutasi kasbon."
                                >
                                    <textarea
                                        id="koreksi_note"
                                        rows={3}
                                        maxLength={255}
                                        className="input"
                                        placeholder={
                                            koreksiType === 'ADD'
                                                ? 'cth. Tambah kekurangan pencairan kasbon'
                                                : 'cth. Salah input nominal pokok saat pencatatan'
                                        }
                                        value={adjustForm.data.note}
                                        onChange={(event) =>
                                            adjustForm.setData(
                                                'note',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>
                    )}
                </div>
            </FormDialog>

            <FormDialog
                open={paymentTarget !== null}
                size="md"
                title="Catat Pembayaran Kasbon"
                description={
                    paymentTarget
                        ? `${paymentTarget.employee} · sisa ${rupiah(
                              paymentTarget.outstanding,
                          )} · ${cashAdvanceMethodLabel(paymentTarget.method)}`
                        : undefined
                }
                submitLabel="Simpan Pembayaran"
                processing={paymentForm.processing}
                onClose={closePayment}
                onSubmit={submitPayment}
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={paymentForm.errors}
                        title="Periksa isian pembayaran"
                    />

                    <FormGuide
                        title="Panduan pembayaran"
                        description="Catat pembayaran manual yang diterima dari pegawai. Boleh sebagian atau langsung lunas."
                        steps={[
                            {
                                title: 'Isi nominal pembayaran',
                                description:
                                    'Nominal tidak boleh melebihi sisa kasbon. Gunakan tombol Bayar Lunas untuk mengisi sisa penuh.',
                            },
                            {
                                title: 'Pilih metode & tanggal',
                                description:
                                    'Tunai atau transfer bank; tanggal dicatat sebagai tanggal pembayaran.',
                            },
                            {
                                title: 'Tambahkan catatan',
                                description:
                                    'Opsional: nomor referensi transfer, nama penyetor, atau bukti pembayaran.',
                            },
                        ]}
                        note="Pembayaran manual mengurangi sisa kasbon dan tercatat di riwayat mutasi. Jika sisa menjadi 0, status kasbon otomatis Lunas."
                    />

                    {paymentTarget && (
                        <div className="grid gap-2 sm:grid-cols-2">
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Sisa kasbon saat ini
                                </p>
                                <p className="num t-strong mt-0.5 text-sm font-bold">
                                    {rupiah(paymentTarget.outstanding)}
                                </p>
                                <p className="t-muted mt-0.5 text-[10px]">
                                    Batas maksimal pembayaran.
                                </p>
                            </div>
                            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Metode pelunasan
                                </p>
                                <p className="t-strong mt-0.5 text-sm font-bold">
                                    {cashAdvanceMethodLabel(
                                        paymentTarget.method,
                                    )}
                                </p>
                                <p className="t-muted mt-0.5 text-[10px]">
                                    Pokok{' '}
                                    {rupiah(paymentTarget.principal)}
                                </p>
                            </div>
                        </div>
                    )}

                    <FormSection
                        step={1}
                        title="Nominal Pembayaran"
                        description="Isi jumlah uang yang dibayarkan pegawai."
                    >
                        <Field
                            label="Nominal pembayaran (Rp)"
                            htmlFor="payment_amount"
                            required
                            error={paymentForm.errors.amount}
                            hint={`Tidak boleh melebihi sisa ${rupiah(
                                paymentTarget?.outstanding ?? 0,
                            )}. Pembayaran sebagian diperbolehkan.`}
                        >
                            <div className="flex items-center gap-2">
                                <input
                                    id="payment_amount"
                                    type="number"
                                    min="0"
                                    inputMode="numeric"
                                    className="input num"
                                    placeholder={
                                        paymentTarget &&
                                        paymentTarget.outstanding > 0
                                            ? `cth. ${Math.min(
                                                  Math.round(
                                                      paymentTarget.outstanding,
                                                  ),
                                                  500000,
                                              )}`
                                            : 'cth. 100000'
                                    }
                                    value={paymentForm.data.amount}
                                    onChange={(event) =>
                                        paymentForm.setData(
                                            'amount',
                                            event.target.value,
                                        )
                                    }
                                />
                                <button
                                    type="button"
                                    className="btn btn-soft btn-sm shrink-0"
                                    onClick={() =>
                                        paymentTarget &&
                                        paymentForm.setData(
                                            'amount',
                                            String(
                                                paymentTarget.outstanding,
                                            ),
                                        )
                                    }
                                >
                                    Bayar Lunas
                                </button>
                            </div>
                        </Field>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Metode & Tanggal Bayar"
                        description="Catat cara pembayaran dan kapan uang diterima."
                    >
                        <div className="space-y-4">
                            <Field
                                label="Metode pembayaran"
                                htmlFor="payment_channel"
                                required
                                error={paymentForm.errors.payment_channel}
                                hint="Tunai: uang diterima langsung. Transfer: masuk ke rekening perusahaan."
                            >
                                <select
                                    id="payment_channel"
                                    className="select"
                                    value={paymentForm.data.payment_channel}
                                    onChange={(event) =>
                                        paymentForm.setData(
                                            'payment_channel',
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="CASH">
                                        Tunai (cash)
                                    </option>
                                    <option value="TRANSFER">
                                        Transfer bank
                                    </option>
                                </select>
                            </Field>
                            <Field
                                label="Tanggal bayar"
                                required
                                error={paymentForm.errors.occurred_at}
                                hint="Tanggal uang diterima; mempengaruhi urutan riwayat mutasi."
                            >
                                <DatePicker
                                    label="Tanggal bayar"
                                    value={paymentForm.data.occurred_at}
                                    onChange={(value) =>
                                        paymentForm.setData(
                                            'occurred_at',
                                            value,
                                        )
                                    }
                                    fullWidth
                                    showLabel={false}
                                />
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Catatan Pembayaran"
                        description="Opsional, untuk referensi pencatatan."
                    >
                        <Field
                            label="Catatan"
                            htmlFor="payment_note"
                            optional
                            error={paymentForm.errors.note}
                            hint="Opsional. Catat nomor referensi transfer, nama penyetor, atau bukti pembayaran."
                        >
                            <textarea
                                id="payment_note"
                                rows={2}
                                maxLength={255}
                                className="input"
                                placeholder="cth. Transfer BRI an. Budi, bukti #123"
                                value={paymentForm.data.note}
                                onChange={(event) =>
                                    paymentForm.setData(
                                        'note',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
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
                                                Hanya pegawai aktif. Gaji
                                                pokok menentukan plafon kasbon
                                                dan batas cicilan.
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
                                <p className="t-muted mt-2 text-[11px]">
                                    Ketuk satu baris untuk memilih, atau klik
                                    dua kali untuk langsung memakai pegawai.
                                </p>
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
                                                            )}{' '}
                                                            · Sisa plafon{' '}
                                                            {rupiah(
                                                                Math.max(
                                                                    employee.base_salary *
                                                                        (maxPrincipalPercent /
                                                                            100) -
                                                                        employeeActiveOutstanding(
                                                                            employee.id,
                                                                        ),
                                                                    0,
                                                                ),
                                                            )}
                                                            {employeeActiveOutstanding(
                                                                employee.id,
                                                            ) > 0
                                                                ? ` · Aktif ${rupiah(
                                                                      employeeActiveOutstanding(
                                                                          employee.id,
                                                                      ),
                                                                  )}`
                                                                : ''}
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
                                    {draftEmployee ? (
                                        <>
                                            <strong className="t-strong">
                                                {draftEmployee.name}
                                            </strong>{' '}
                                            · Sisa plafon{' '}
                                            {rupiah(draftAvailablePlafon)}
                                        </>
                                    ) : (
                                        'Belum ada pegawai dipilih'
                                    )}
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
                        ? `${cancelTarget.employee} · pokok ${rupiah(
                              cancelTarget.principal,
                          )} · sisa ${rupiah(
                              cancelTarget.outstanding,
                          )} · ${cashAdvanceMethodLabel(cancelTarget.method)}`
                        : undefined
                }
                confirmLabel="Batalkan Kasbon"
                tone="danger"
                processing={cancelling}
                onClose={() => {
                    if (!cancelling) {
                        setCancelTarget(null);
                        setCancelError(null);
                    }
                }}
                onConfirm={() => {
                    if (!cancelTarget) return;
                    if (!cancelNote.trim()) {
                        setCancelError('Alasan pembatalan wajib diisi.');
                        return;
                    }
                    setCancelError(null);
                    setCancelling(true);
                    router.post(
                        route('cash-advances.cancel', cancelTarget.id),
                        { note: cancelNote.trim() },
                        {
                            preserveScroll: true,
                            headers: {
                                'Idempotency-Key': cancelKeyRef.current,
                            },
                            onFinish: () => {
                                setCancelling(false);
                                setCancelTarget(null);
                                setCancelNote('');
                                cancelKeyRef.current = '';
                            },
                        },
                    );
                }}
            >
                {cancelTarget && (
                    <Field
                        label="Alasan pembatalan"
                        htmlFor="cancel_note"
                        required
                        error={cancelError ?? undefined}
                        hint={`Wajib. Sisa ${
                            cancelTarget
                                ? rupiah(cancelTarget.outstanding)
                                : 'Rp 0'
                        } akan dihapus dan tercatat sebagai mutasi pembatalan; riwayat kasbon tetap tersimpan.`}
                    >
                        <textarea
                            id="cancel_note"
                            rows={3}
                            maxLength={255}
                            className="input"
                            placeholder="cth. Salah input pegawai, atau kasbon sudah dilunasi tunai di luar sistem"
                            value={cancelNote}
                            onChange={(event) => {
                                setCancelNote(event.target.value);
                                if (cancelError) setCancelError(null);
                            }}
                        />
                    </Field>
                )}
            </ConfirmDialog>
        </AuthenticatedLayout>
    );
}
