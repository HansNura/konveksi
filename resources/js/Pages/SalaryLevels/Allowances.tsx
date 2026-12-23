import ActionMenu from '@/Components/ui/ActionMenu';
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
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah, rupiah, shortDate } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Briefcase,
    Building2,
    Eye,
    History,
    Pencil,
    Plus,
    Scale,
    Trash2,
    TriangleAlert,
    Users,
    Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    DivisionAllowanceDetailDrawer,
    type DivisionAllowanceDetail,
} from './Partials/SalaryDetailDrawers';
import SalaryPageTabs from './Partials/SalaryPageTabs';

type Division = {
    id: number;
    code: string;
    name: string;
    rates: Record<
        string,
        { id?: number; amount: number; effective_date?: string }
    >;
    employee_count?: number;
    employee_pjspv_count?: number;
    employee_staff_count?: number;
};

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

/** Badge nominal berjalan di header dialog. */
function MoneyBadge({ label, value }: { label: string; value: number }) {
    return (
        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                <Wallet className="h-4 w-4" />
            </span>
            <span>
                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                    {label}
                </span>
                <span className="t-strong num block text-xs font-bold">
                    {rupiah(value)}
                </span>
            </span>
        </div>
    );
}

export default function SalaryAllowancesIndex({
    divisions,
    canManage,
}: {
    divisions: Division[];
    canManage: boolean;
}) {
    const [detail, setDetail] = useState<DivisionAllowanceDetail | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [query, setQuery] = useState('');
    const [emptyOnly, setEmptyOnly] = useState(false);
    const [pjStatus, setPjStatus] = useState('');
    const [staffStatus, setStaffStatus] = useState('');
    const [divisionToDelete, setDivisionToDelete] = useState<Division | null>(
        null,
    );
    const [deletingRate, setDeletingRate] = useState(false);
    const [rateOpen, setRateOpen] = useState(false);
    const [editingRateId, setEditingRateId] = useState<number | null>(null);
    const [rateError, setRateError] = useState<string | null>(null);
    const rateForm = useForm({
        division_id: String(divisions[0]?.id ?? ''),
        position_level: 'STAFF',
        monthly_amount: '',
        effective_date: today(),
    });

    const divisionOptions: SearchableSelectOption[] = useMemo(
        () =>
            divisions.map((division) => {
                const supervisor = division.rates.PJ_SPV?.amount ?? 0;
                const staff = division.rates.STAFF?.amount ?? 0;

                return {
                    value: String(division.id),
                    label: division.name,
                    description:
                        supervisor > 0 || staff > 0
                            ? `PJ/SPV ${compactRupiah(supervisor)} · Staf ${compactRupiah(staff)}`
                            : 'Tarif tunjangan belum diatur',
                    meta: division.code,
                };
            }),
        [divisions],
    );

    const debouncedQuery = useDebouncedValue(query);
    const filteredDivisions = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return divisions.filter((division) => {
            if (
                needle &&
                ![division.code, division.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (
                emptyOnly &&
                (division.rates.PJ_SPV?.amount ?? 0) > 0 &&
                (division.rates.STAFF?.amount ?? 0) > 0
            ) {
                return false;
            }
            if (
                pjStatus === 'TERISI' &&
                (division.rates.PJ_SPV?.amount ?? 0) <= 0
            ) {
                return false;
            }
            if (
                pjStatus === 'KOSONG' &&
                (division.rates.PJ_SPV?.amount ?? 0) > 0
            ) {
                return false;
            }
            if (
                staffStatus === 'TERISI' &&
                (division.rates.STAFF?.amount ?? 0) <= 0
            ) {
                return false;
            }
            if (
                staffStatus === 'KOSONG' &&
                (division.rates.STAFF?.amount ?? 0) > 0
            ) {
                return false;
            }

            return true;
        });
    }, [divisions, debouncedQuery, emptyOnly, pjStatus, staffStatus]);
    const divisionPagination = usePagination(filteredDivisions);

    const supervisorFilled = divisions.filter(
        (division) => (division.rates.PJ_SPV?.amount ?? 0) > 0,
    ).length;
    const staffFilled = divisions.filter(
        (division) => (division.rates.STAFF?.amount ?? 0) > 0,
    ).length;
    const emptyRateCount = divisions.filter(
        (division) =>
            !(
                (division.rates.PJ_SPV?.amount ?? 0) > 0 &&
                (division.rates.STAFF?.amount ?? 0) > 0
            ),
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
    if (emptyOnly) {
        filterChips.push({
            key: 'empty-only',
            label: 'Divisi dengan tarif kosong',
            tone: 'brand',
            onClear: () => setEmptyOnly(false),
        });
    }
    if (pjStatus) {
        filterChips.push({
            key: 'pj-status',
            label: `Tarif PJ/SPV: ${
                pjStatus === 'TERISI' ? 'Terisi' : 'Kosong'
            }`,
            tone: 'info',
            onClear: () => setPjStatus(''),
        });
    }
    if (staffStatus) {
        filterChips.push({
            key: 'staff-status',
            label: `Tarif Staf: ${
                staffStatus === 'TERISI' ? 'Terisi' : 'Kosong'
            }`,
            tone: 'ok',
            onClear: () => setStaffStatus(''),
        });
    }

    const resetAdvancedFilters = () => {
        setPjStatus('');
        setStaffStatus('');
    };

    const resetFilters = () => {
        setQuery('');
        setEmptyOnly(false);
        setPjStatus('');
        setStaffStatus('');
    };

    const isRowSelected = (id: number) => detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) => {
            if (open) return id;

            return current === id ? null : current;
        });

    const closeRateForm = () => {
        setRateOpen(false);
        setEditingRateId(null);
        setRateError(null);
        rateForm.reset();
    };

    const openRateForm = (
        division?: Division | null,
        options?: {
            rateId?: number;
            positionLevel?: string;
            monthlyAmount?: number;
            effectiveDate?: string;
        },
    ) => {
        setRateError(null);
        setEditingRateId(options?.rateId ?? null);
        rateForm.clearErrors();
        rateForm.setData({
            division_id: String(division?.id ?? divisions[0]?.id ?? ''),
            position_level: options?.positionLevel ?? 'STAFF',
            monthly_amount:
                options?.monthlyAmount !== undefined
                    ? String(options.monthlyAmount)
                    : '',
            effective_date: options?.effectiveDate ?? today(),
        });
        setRateOpen(true);
    };

    const openRateForDivision = (division: Division) => {
        setDetail(null);
        openRateForm(division);
    };

    const openRateForEdit = (
        division: DivisionAllowanceDetail,
        positionLevel: 'PJ_SPV' | 'STAFF',
    ) => {
        const rate = division.rates[positionLevel];
        if (!rate?.id) return;

        setDetail(null);
        openRateForm(division as Division, {
            rateId: rate.id,
            positionLevel,
            monthlyAmount: rate.amount,
            effectiveDate: rate.effective_date ?? today(),
        });
    };

    const deleteRates = () => {
        if (!divisionToDelete) return;

        const targetId = divisionToDelete.id;

        router.delete(route('salary-levels.rates.destroy', targetId), {
            preserveScroll: true,
            onStart: () => setDeletingRate(true),
            onSuccess: () =>
                setDetail((current) =>
                    current?.id === targetId ? null : current,
                ),
            onFinish: () => {
                setDeletingRate(false);
                setDivisionToDelete(null);
            },
        });
    };

    const submitRate = (event: FormEvent) => {
        event.preventDefault();

        if (!rateForm.data.division_id) {
            setRateError('Pilih divisi terlebih dahulu.');
            return;
        }

        if (rateForm.data.monthly_amount.trim() === '') {
            setRateError('Nominal tunjangan wajib diisi.');
            return;
        }

        if (Number(rateForm.data.monthly_amount) < 0) {
            setRateError('Nominal tunjangan tidak boleh negatif.');
            return;
        }

        if (!rateForm.data.effective_date) {
            setRateError('Tentukan tanggal efektif tarif.');
            return;
        }

        setRateError(null);
        const options = {
            onSuccess: () => {
                setRateOpen(false);
                setEditingRateId(null);
                rateForm.reset('monthly_amount');
            },
        };

        if (editingRateId) {
            rateForm.put(
                route('salary-levels.rates.update', editingRateId),
                options,
            );
        } else {
            rateForm.post(route('salary-levels.rates'), options);
        }
    };

    const selectedDivision = divisions.find(
        (division) => String(division.id) === rateForm.data.division_id,
    );
    const currentRate =
        selectedDivision?.rates[rateForm.data.position_level] ?? null;
    const positionLabel =
        rateForm.data.position_level === 'PJ_SPV' ? 'PJ/SPV' : 'Staf';

    return (
        <AuthenticatedLayout>
            <Head title="Tunjangan Divisi" />

            <PageHeader
                title="Tunjangan Divisi"
                subtitle="Tarif tunjangan jabatan bulanan per divisi, dengan riwayat efektif per tanggal."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Jenjang & Gaji' },
                    { label: 'Tunjangan Divisi' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {divisions.length} divisi
                        </span>
                        {canManage && (
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={() => openRateForm()}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Atur Tarif
                            </button>
                        )}
                    </>
                }
            />

            <SalaryPageTabs active="allowances" />

            <KpiGrid>
                <StatCard
                    label="Total divisi"
                    value={<CountUp value={divisions.length} />}
                    icon={Building2}
                    tone="brand"
                    hint="unit kerja tercatat"
                />
                <StatCard
                    label="PJ/SPV terisi"
                    value={<CountUp value={supervisorFilled} />}
                    icon={Briefcase}
                    tone="info"
                    hint="tarif PJ/SPV tercatat"
                />
                <StatCard
                    label="Staf terisi"
                    value={<CountUp value={staffFilled} />}
                    icon={Users}
                    tone="ok"
                    hint="tarif staf tercatat"
                />
                <StatCard
                    label="Tarif kosong"
                    value={<CountUp value={emptyRateCount} />}
                    icon={TriangleAlert}
                    tone="warn"
                    hint="perlu dilengkapi"
                />
            </KpiGrid>

            <div className="mt-5 flex flex-col gap-5">
                <FilterCard
                    title="Filter Tunjangan Divisi"
                    description="Saring divisi berdasarkan kode, nama, kelengkapan tarif, atau jumlah pegawai."
                    summary={`${filteredDivisions.length} dari ${divisions.length} divisi`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh divisi."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari kode atau nama divisi…"
                            label="Cari divisi"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Divisi dengan tarif kosong"
                            checked={emptyOnly}
                            onChange={setEmptyOnly}
                        />
                    }
                    advancedActiveCount={
                        (pjStatus ? 1 : 0) + (staffStatus ? 1 : 0)
                    }
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Tarif PJ/SPV"
                                value={pjStatus}
                                onChange={setPjStatus}
                                allLabel="Semua status"
                                options={[
                                    { value: 'TERISI', label: 'Terisi' },
                                    { value: 'KOSONG', label: 'Kosong' },
                                ]}
                            />
                            <FilterSelect
                                label="Tarif Staf"
                                value={staffStatus}
                                onChange={setStaffStatus}
                                allLabel="Semua status"
                                options={[
                                    { value: 'TERISI', label: 'Terisi' },
                                    { value: 'KOSONG', label: 'Kosong' },
                                ]}
                            />
                        </>
                    }
                />

                <TableCard
                    title="Daftar Tunjangan Divisi"
                    description={`${filteredDivisions.length} dari ${divisions.length} divisi`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
                        <TablePagination
                            page={divisionPagination.page}
                            pageCount={divisionPagination.pageCount}
                            total={divisionPagination.total}
                            perPage={divisionPagination.perPage}
                            start={divisionPagination.start}
                            onPageChange={divisionPagination.setPage}
                            onPerPageChange={divisionPagination.setPerPage}
                            label="divisi"
                        />
                    }
                >
                    {filteredDivisions.length === 0 ? (
                        <EmptyState
                            icon={Scale}
                            title="Belum ada divisi"
                            description="Tunjangan jabatan dihitung per divisi yang aktif. Ubah filter atau tambahkan divisi terlebih dahulu."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Divisi</th>
                                        <th scope="col" className="text-right">
                                            Pegawai
                                        </th>
                                        <th scope="col" className="text-right">
                                            PJ/SPV
                                        </th>
                                        <th scope="col" className="text-right">
                                            Staf
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {divisionPagination.paged.map(
                                        (division) => {
                                            const supervisor = division.rates
                                                .PJ_SPV ?? {
                                                amount: 0,
                                            };
                                            const staff = division.rates
                                                .STAFF ?? { amount: 0 };

                                            return (
                                                <tr
                                                    key={division.id}
                                                    onClick={() =>
                                                        setDetail(division)
                                                    }
                                                    className={`cursor-pointer ${
                                                        isRowSelected(
                                                            division.id,
                                                        )
                                                            ? 'is-selected'
                                                            : ''
                                                    }`}
                                                >
                                                    <td className="whitespace-nowrap">
                                                        <div className="flex items-center gap-2.5">
                                                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                                <Building2 className="h-3.5 w-3.5" />
                                                            </span>
                                                            <span>
                                                                <span className="t-strong block font-semibold">
                                                                    {
                                                                        division.name
                                                                    }
                                                                </span>
                                                                <span className="t-muted num block text-[11px]">
                                                                    {
                                                                        division.code
                                                                    }
                                                                </span>
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="whitespace-nowrap text-right">
                                                        <span className="num t-strong block font-semibold">
                                                            {division.employee_count ??
                                                                0}
                                                        </span>
                                                        <span className="t-muted block text-[11px]">
                                                            {division.employee_pjspv_count ??
                                                                0}{' '}
                                                            PJ/SPV ·{' '}
                                                            {division.employee_staff_count ??
                                                                0}{' '}
                                                            Staf
                                                        </span>
                                                    </td>
                                                    <td className="whitespace-nowrap text-right">
                                                        <span className="num t-strong block font-semibold">
                                                            {rupiah(
                                                                supervisor.amount,
                                                            )}
                                                        </span>
                                                        {supervisor.effective_date && (
                                                            <span className="t-muted num block text-[11px]">
                                                                Efektif{' '}
                                                                {shortDate(
                                                                    supervisor.effective_date,
                                                                )}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="whitespace-nowrap text-right">
                                                        <span className="num t-strong block font-semibold">
                                                            {rupiah(
                                                                staff.amount,
                                                            )}
                                                        </span>
                                                        {staff.effective_date && (
                                                            <span className="t-muted num block text-[11px]">
                                                                Efektif{' '}
                                                                {shortDate(
                                                                    staff.effective_date,
                                                                )}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td
                                                        className="text-right"
                                                        onClick={(event) =>
                                                            event.stopPropagation()
                                                        }
                                                    >
                                                        <ActionMenu
                                                            ariaLabel={`Aksi tunjangan divisi ${division.name}`}
                                                            headerMeta={
                                                                division.code
                                                            }
                                                            onOpenChange={menuOpenChange(
                                                                division.id,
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
                                                                    onClick:
                                                                        () =>
                                                                            setDetail(
                                                                                division,
                                                                            ),
                                                                },
                                                                ...(canManage
                                                                    ? [
                                                                          ...(division
                                                                              .rates
                                                                              .PJ_SPV
                                                                              ?.id
                                                                              ? [
                                                                                    {
                                                                                        key: 'edit-pj',
                                                                                        label: 'Ubah tarif PJ/SPV',
                                                                                        icon: (
                                                                                            <Pencil className="h-3.5 w-3.5" />
                                                                                        ),
                                                                                        iconClass:
                                                                                            'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                                        onClick:
                                                                                            () =>
                                                                                                openRateForEdit(
                                                                                                    division,
                                                                                                    'PJ_SPV',
                                                                                                ),
                                                                                    },
                                                                                ]
                                                                              : []),
                                                                          ...(division
                                                                              .rates
                                                                              .STAFF
                                                                              ?.id
                                                                              ? [
                                                                                    {
                                                                                        key: 'edit-staff',
                                                                                        label: 'Ubah tarif Staf',
                                                                                        icon: (
                                                                                            <Pencil className="h-3.5 w-3.5" />
                                                                                        ),
                                                                                        iconClass:
                                                                                            'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                                        onClick:
                                                                                            () =>
                                                                                                openRateForEdit(
                                                                                                    division,
                                                                                                    'STAFF',
                                                                                                ),
                                                                                    },
                                                                                ]
                                                                              : []),
                                                                          {
                                                                              key: 'rate',
                                                                              label: 'Atur Tarif',
                                                                              icon: (
                                                                                  <Plus className="h-3.5 w-3.5" />
                                                                              ),
                                                                              iconClass:
                                                                                  'bg-[var(--info-bg)] text-[var(--info)]',
                                                                              onClick:
                                                                                  () =>
                                                                                      openRateForDivision(
                                                                                          division,
                                                                                      ),
                                                                          },
                                                                          {
                                                                              key: 'delete',
                                                                              label: 'Hapus tarif',
                                                                              icon: (
                                                                                  <Trash2 className="h-3.5 w-3.5" />
                                                                              ),
                                                                              iconClass:
                                                                                  'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                              tone: 'danger' as const,
                                                                              dividerBefore: true,
                                                                              onClick:
                                                                                  () =>
                                                                                      setDivisionToDelete(
                                                                                          division,
                                                                                      ),
                                                                          },
                                                                      ]
                                                                    : []),
                                                            ]}
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        },
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <DivisionAllowanceDetailDrawer
                    division={detail}
                    canManage={canManage}
                    onClose={() => setDetail(null)}
                    onEdit={(division) => openRateForDivision(division)}
                    onEditRate={(division, positionLevel) =>
                        openRateForEdit(division, positionLevel)
                    }
                />
            )}

            <ConfirmDialog
                open={divisionToDelete !== null}
                title="Hapus tarif tunjangan?"
                description={
                    divisionToDelete
                        ? `Tarif PJ/SPV dan Staf yang berlaku sekarang untuk divisi ${divisionToDelete.name} akan dihapus. Riwayat tarif lama tetap tersimpan dan bisa berlaku kembali bila ada.`
                        : undefined
                }
                confirmLabel="Hapus Tarif"
                tone="danger"
                processing={deletingRate}
                onConfirm={deleteRates}
                onClose={() => {
                    if (!deletingRate) setDivisionToDelete(null);
                }}
            />

            {canManage && (
                <FormDialog
                    open={rateOpen}
                    size="form"
                    title={
                        editingRateId
                            ? 'Form Ubah Tarif Tunjangan'
                            : 'Form Tarif Tunjangan Jabatan'
                    }
                    description={
                        editingRateId
                            ? 'Perbarui divisi, tingkat jabatan, nominal, dan tanggal efektif tarif.'
                            : 'Atur tunjangan bulanan satu divisi untuk tingkat PJ/SPV atau staf.'
                    }
                    submitLabel={
                        editingRateId
                            ? 'Simpan Perubahan Tarif'
                            : 'Simpan Tarif Tunjangan'
                    }
                    processing={rateForm.processing}
                    onClose={closeRateForm}
                    onSubmit={submitRate}
                    headerExtra={
                        <MoneyBadge
                            label={`Tarif ${positionLabel}`}
                            value={Number(rateForm.data.monthly_amount) || 0}
                        />
                    }
                    footerNote={
                        <span className="flex items-center gap-1.5">
                            <Scale className="h-3.5 w-3.5 shrink-0" />
                            Divisi aktif:{' '}
                            <strong className="t-strong">
                                {selectedDivision?.name ?? '-'}
                            </strong>
                            {` · ${positionLabel}`}
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        {rateError && (
                            <FormErrorSummary
                                errors={[rateError]}
                                title="Tarif belum dapat disimpan"
                            />
                        )}

                        <FormErrorSummary
                            errors={rateForm.errors}
                            title="Periksa isian tarif tunjangan"
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah: pilih divisi, isi nominal, lalu tetapkan tanggal berlaku."
                            steps={[
                                {
                                    title: 'Pilih divisi & tingkat jabatan',
                                    description:
                                        'Satu tarif berlaku untuk satu divisi dan satu tingkat jabatan.',
                                },
                                {
                                    title: 'Isi nominal bulanan',
                                    description:
                                        'Nominal ini ditambahkan ke gaji pegawai tiap bulan.',
                                },
                                {
                                    title: 'Tetapkan tanggal efektif',
                                    description:
                                        'Tarif lama tetap dipakai sampai tanggal efektif baru tercatat.',
                                },
                            ]}
                            note="Tarif disimpan sebagai riwayat per tanggal efektif, sehingga payroll periode lama tidak ikut berubah."
                        />

                        <FormSection
                            step={1}
                            title="Divisi & Tingkat Jabatan"
                            description="Tentukan divisi dan tingkat jabatan yang menerima tunjangan."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-7">
                                    <Field
                                        label="Divisi"
                                        htmlFor="rate-division"
                                        required
                                        error={rateForm.errors.division_id}
                                        hint="Tunjangan berlaku untuk seluruh pegawai di divisi ini."
                                    >
                                        <SearchableSelect
                                            id="rate-division"
                                            value={rateForm.data.division_id}
                                            onChange={(value) =>
                                                rateForm.setData(
                                                    'division_id',
                                                    value,
                                                )
                                            }
                                            options={divisionOptions}
                                            placeholder="Pilih divisi"
                                            searchPlaceholder="Cari nama atau kode divisi…"
                                            emptyMessage="Divisi tidak ditemukan"
                                            clearable={false}
                                            invalid={
                                                !!rateForm.errors.division_id
                                            }
                                            describedBy={
                                                rateForm.errors.division_id
                                                    ? 'rate-division-error'
                                                    : undefined
                                            }
                                        />
                                    </Field>
                                </div>
                                <div className="md:col-span-5">
                                    <Field
                                        label="Tingkat jabatan"
                                        htmlFor="rate-level"
                                        required
                                        error={rateForm.errors.position_level}
                                        hint="PJ/SPV untuk penanggung jawab, Staf untuk pelaksana."
                                    >
                                        <select
                                            id="rate-level"
                                            className="select"
                                            value={rateForm.data.position_level}
                                            onChange={(e) =>
                                                rateForm.setData(
                                                    'position_level',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            <option value="PJ_SPV">
                                                PJ/SPV
                                            </option>
                                            <option value="STAFF">Staf</option>
                                        </select>
                                    </Field>
                                </div>
                            </div>

                            <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                    Tarif berlaku sekarang
                                </p>
                                <p className="num t-strong mt-0.5 text-sm font-bold">
                                    {rupiah(currentRate?.amount ?? 0)}
                                </p>
                                <p className="t-muted mt-0.5 text-[10px] leading-relaxed">
                                    {currentRate?.effective_date
                                        ? `Efektif sejak ${readableDate(
                                              currentRate.effective_date,
                                          )}.`
                                        : 'Belum ada tarif tercatat untuk kombinasi ini.'}
                                </p>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Nominal Tunjangan"
                            description="Isi tunjangan bulanan untuk kombinasi yang dipilih."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-7">
                                    <Field
                                        label="Nominal bulanan (Rp)"
                                        htmlFor="rate-amount"
                                        required
                                        error={rateForm.errors.monthly_amount}
                                        hint="Nilai 0 berarti tunjangan tidak diberikan."
                                    >
                                        <input
                                            id="rate-amount"
                                            className="input num"
                                            type="number"
                                            min="0"
                                            inputMode="numeric"
                                            placeholder="cth. 750000"
                                            value={rateForm.data.monthly_amount}
                                            aria-invalid={
                                                !!rateForm.errors.monthly_amount
                                            }
                                            aria-describedby={
                                                rateForm.errors.monthly_amount
                                                    ? 'rate-amount-error'
                                                    : undefined
                                            }
                                            onChange={(e) =>
                                                rateForm.setData(
                                                    'monthly_amount',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                                <div className="md:col-span-5">
                                    <div className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                        <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
                                        <p className="t-muted text-[11px] leading-relaxed">
                                            Nominal tunjangan ditambahkan ke
                                            gaji bulanan pegawai dengan tingkat
                                            jabatan yang sama.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Masa Berlaku Tarif"
                            description="Tentukan kapan tarif ini mulai dipakai payroll."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-5">
                                    <Field
                                        label="Tanggal efektif"
                                        required
                                        error={rateForm.errors.effective_date}
                                        hint="Format tampilan: 13 Des 2026."
                                    >
                                        <DatePicker
                                            label="Tanggal efektif tarif"
                                            value={rateForm.data.effective_date}
                                            onChange={(value) =>
                                                rateForm.setData(
                                                    'effective_date',
                                                    value,
                                                )
                                            }
                                            fullWidth
                                            showLabel={false}
                                        />
                                        <p className="t-muted mt-1.5 flex items-center justify-between px-1 text-[11px]">
                                            <span>Berlaku mulai:</span>
                                            <span className="num font-semibold">
                                                {readableDate(
                                                    rateForm.data
                                                        .effective_date,
                                                )}
                                            </span>
                                        </p>
                                    </Field>
                                </div>
                                <div className="md:col-span-7">
                                    <div className="flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                        <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
                                        <p className="t-muted text-[11px] leading-relaxed">
                                            Model riwayat: nilai lama tetap
                                            dipakai sampai tanggal efektif baru
                                            tercatat. Tanggal yang sama akan
                                            memperbarui tarif pada tanggal
                                            tersebut.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
