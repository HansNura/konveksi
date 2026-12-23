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
import StatCard from '@/Components/ui/StatCard';
import TableCard from '@/Components/ui/TableCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah, rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Eye,
    History,
    Layers,
    Lock,
    Pencil,
    Plus,
    Scale,
    Trash2,
    Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    SalaryLevelDetailDrawer,
    type SalaryLevelDetail,
} from './Partials/SalaryDetailDrawers';
import SalaryPageTabs from './Partials/SalaryPageTabs';

type Level = {
    id: number;
    code: string;
    name: string;
    level_type: string;
    monthly_amount: number;
    effective_date?: string;
    is_active: boolean;
    employee_count?: number;
};

const amountRangeOptions = [
    { value: 'LOW', label: 'Di bawah Rp1.000.000' },
    { value: 'MID', label: 'Rp1.000.000 – Rp1.500.000' },
    { value: 'HIGH', label: 'Di atas Rp1.500.000' },
];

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

export default function SalaryLevelsPage({
    levels,
    canManage,
}: {
    levels: Level[];
    canManage: boolean;
}) {
    const [detail, setDetail] = useState<Level | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [levelToDelete, setLevelToDelete] = useState<Level | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [editing, setEditing] = useState<SalaryLevelDetail | null>(null);
    const [detailsLevel, setDetailsLevel] = useState<Level | null>(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [detailsError, setDetailsError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [activeOnly, setActiveOnly] = useState(false);
    const [amountRange, setAmountRange] = useState('');
    const [levelOpen, setLevelOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [levelError, setLevelError] = useState<string | null>(null);
    const [editError, setEditError] = useState<string | null>(null);
    const levelForm = useForm({
        code: '',
        name: '',
        level_type: 'GRADE',
        monthly_amount: '',
        effective_date: today(),
        sort_order: '',
    });
    const detailsForm = useForm({
        code: '',
        name: '',
        level_type: 'GRADE',
        sort_order: '',
        is_active: true,
    });
    const editForm = useForm({
        monthly_amount: '',
        effective_date: today(),
        notes: '',
    });

    const debouncedQuery = useDebouncedValue(query);
    const filtered = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return levels.filter((level) => {
            if (
                needle &&
                ![level.code, level.name].some((value) =>
                    value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (typeFilter && level.level_type !== typeFilter) return false;
            if (activeOnly && !level.is_active) return false;
            if (
                amountRange === 'LOW' &&
                level.monthly_amount >= 1_000_000
            ) {
                return false;
            }
            if (
                amountRange === 'MID' &&
                (level.monthly_amount < 1_000_000 ||
                    level.monthly_amount > 1_500_000)
            ) {
                return false;
            }
            if (
                amountRange === 'HIGH' &&
                level.monthly_amount <= 1_500_000
            ) {
                return false;
            }

            return true;
        });
    }, [levels, debouncedQuery, typeFilter, activeOnly, amountRange]);
    const pagination = usePagination(filtered);
    const gradeCount = useMemo(
        () => levels.filter((level) => level.level_type === 'GRADE').length,
        [levels],
    );
    const stageCount = useMemo(
        () => levels.filter((level) => level.level_type === 'STAGE').length,
        [levels],
    );
    const averageMonthly = useMemo(() => {
        const total = levels.reduce(
            (sum, level) => sum + level.monthly_amount,
            0,
        );

        return levels.length ? total / levels.length : 0;
    }, [levels]);

    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (typeFilter) {
        filterChips.push({
            key: 'type',
            label: `Tipe: ${typeFilter}`,
            tone: 'info',
            onClear: () => setTypeFilter(''),
        });
    }
    if (activeOnly) {
        filterChips.push({
            key: 'active-only',
            label: 'Hanya jenjang aktif',
            tone: 'ok',
            onClear: () => setActiveOnly(false),
        });
    }
    if (amountRange) {
        const selectedRange = amountRangeOptions.find(
            (option) => option.value === amountRange,
        );
        filterChips.push({
            key: 'amount-range',
            label: `Nominal: ${selectedRange?.label ?? amountRange}`,
            tone: 'brand',
            onClear: () => setAmountRange(''),
        });
    }

    const resetAdvancedFilters = () => {
        setTypeFilter('');
        setAmountRange('');
    };

    const resetFilters = () => {
        setQuery('');
        setTypeFilter('');
        setActiveOnly(false);
        setAmountRange('');
    };

    const isRowSelected = (id: number) => detail?.id === id || openRowId === id;

    const menuOpenChange = (id: number) => (open: boolean) =>
        setOpenRowId((current) => {
            if (open) return id;

            return current === id ? null : current;
        });

    const closeLevelForm = () => {
        setLevelOpen(false);
        setLevelError(null);
        levelForm.reset();
    };

    const closeEditForm = () => {
        setEditOpen(false);
        setEditing(null);
        setEditError(null);
        editForm.reset();
    };

    const closeDetailsForm = () => {
        setDetailsOpen(false);
        setDetailsLevel(null);
        setDetailsError(null);
        detailsForm.reset();
    };

    const openDetailsForm = (level: SalaryLevelDetail) => {
        setDetailsLevel(level as Level);
        setDetailsError(null);
        detailsForm.setData({
            code: level.code,
            name: level.name,
            level_type: level.level_type,
            sort_order: '',
            is_active: level.is_active ?? true,
        });
        setDetailsOpen(true);
    };

    const submitDetails = (event: FormEvent) => {
        event.preventDefault();
        if (!detailsLevel) return;

        if (!detailsForm.data.code.trim()) {
            setDetailsError('Kode jenjang wajib diisi, misalnya GRADE_E.');
            return;
        }

        if (!detailsForm.data.name.trim()) {
            setDetailsError('Nama jenjang wajib diisi.');
            return;
        }

        setDetailsError(null);
        detailsForm.put(route('salary-levels.details.update', detailsLevel.id), {
            preserveScroll: true,
            onSuccess: () => closeDetailsForm(),
        });
    };

    const openLevelForm = () => {
        setLevelError(null);
        levelForm.reset();
        setLevelOpen(true);
    };

    const submitLevel = (event: FormEvent) => {
        event.preventDefault();

        if (!levelForm.data.code.trim()) {
            setLevelError('Kode jenjang wajib diisi, misalnya GRADE_E.');
            return;
        }

        if (!levelForm.data.name.trim()) {
            setLevelError('Nama jenjang wajib diisi.');
            return;
        }

        if (levelForm.data.monthly_amount.trim() === '') {
            setLevelError('Nominal bulanan wajib diisi.');
            return;
        }

        if (Number(levelForm.data.monthly_amount) < 0) {
            setLevelError('Nominal bulanan tidak boleh negatif.');
            return;
        }

        if (!levelForm.data.effective_date) {
            setLevelError('Tentukan tanggal efektif nominal.');
            return;
        }

        setLevelError(null);
        levelForm.post(route('salary-levels.store'), {
            onSuccess: () => {
                setLevelOpen(false);
                levelForm.reset('code', 'name', 'monthly_amount');
            },
        });
    };

    const submitEdit = (event: FormEvent) => {
        event.preventDefault();
        if (!editing) return;

        if (editForm.data.monthly_amount.trim() === '') {
            setEditError('Nominal baru wajib diisi.');
            return;
        }

        if (Number(editForm.data.monthly_amount) < 0) {
            setEditError('Nominal baru tidak boleh negatif.');
            return;
        }

        if (!editForm.data.effective_date) {
            setEditError('Tentukan tanggal efektif nominal baru.');
            return;
        }

        setEditError(null);
        editForm.put(route('salary-levels.update', editing.id), {
            onSuccess: () => {
                setEditing(null);
                setEditOpen(false);
                editForm.reset();
            },
        });
    };

    const startEdit = (level: SalaryLevelDetail) => {
        setEditing(level);
        setEditError(null);
        editForm.setData({
            monthly_amount: String(level.monthly_amount),
            effective_date: today(),
            notes: '',
        });
        setEditOpen(true);
    };

    const deleteLevel = () => {
        if (!levelToDelete) return;

        const targetId = levelToDelete.id;

        router.delete(route('salary-levels.destroy', targetId), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onSuccess: () =>
                setDetail((current) =>
                    current?.id === targetId ? null : current,
                ),
            onFinish: () => {
                setDeleting(false);
                setLevelToDelete(null);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Jenjang & Grade" />

            <PageHeader
                title="Jenjang & Grade"
                subtitle="Nominal dinamis dengan riwayat efektif per tanggal."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Jenjang & Gaji' },
                    { label: 'Jenjang & Grade' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {levels.length} jenjang
                        </span>
                        {canManage && (
                            <button
                                type="button"
                                className="btn btn-ink btn-sm"
                                onClick={openLevelForm}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tambah Jenjang
                            </button>
                        )}
                    </>
                }
            />

            <SalaryPageTabs active="levels" />

            <KpiGrid>
                <StatCard
                    label="Total jenjang"
                    value={<CountUp value={levels.length} />}
                    icon={Layers}
                    tone="brand"
                    hint={`${filtered.length} setelah filter`}
                />
                <StatCard
                    label="Grade"
                    value={<CountUp value={gradeCount} />}
                    icon={Scale}
                    tone="info"
                    hint="skala upah utama"
                />
                <StatCard
                    label="Stage"
                    value={<CountUp value={stageCount} />}
                    icon={History}
                    tone="violet"
                    hint="tahapan bertingkat"
                />
                <StatCard
                    label="Rata-rata nominal"
                    value={
                        <CountUp
                            value={averageMonthly}
                            format={compactRupiah}
                        />
                    }
                    icon={Wallet}
                    tone="ok"
                    hint="nominal bulanan"
                />
            </KpiGrid>

            <div className="mt-5 flex flex-col gap-5">
                <FilterCard
                    title="Filter Jenjang"
                    description="Saring jenjang/grade berdasarkan kode, nama, atau tipe."
                    summary={`${filtered.length} dari ${levels.length} jenjang`}
                    chips={filterChips}
                    emptyText="Menampilkan seluruh jenjang dan grade."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari kode atau nama jenjang…"
                            label="Cari jenjang"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya yang aktif"
                            checked={activeOnly}
                            onChange={setActiveOnly}
                        />
                    }
                    advancedActiveCount={
                        (typeFilter ? 1 : 0) + (amountRange ? 1 : 0)
                    }
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Tipe jenjang"
                                value={typeFilter}
                                onChange={setTypeFilter}
                                allLabel="Semua tipe"
                                options={[
                                    { value: 'GRADE', label: 'Grade' },
                                    { value: 'STAGE', label: 'Stage' },
                                ]}
                            />
                            <FilterSelect
                                label="Rentang nominal"
                                value={amountRange}
                                onChange={setAmountRange}
                                allLabel="Semua nominal"
                                options={amountRangeOptions}
                            />
                        </>
                    }
                />

                <TableCard
                    title="Daftar Jenjang / Grade"
                    description={`${filtered.length} dari ${levels.length} jenjang`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail."
                    footer={
                        <TablePagination
                            page={pagination.page}
                            pageCount={pagination.pageCount}
                            total={pagination.total}
                            perPage={pagination.perPage}
                            start={pagination.start}
                            onPageChange={pagination.setPage}
                            onPerPageChange={pagination.setPerPage}
                            label="jenjang"
                        />
                    }
                >
                    {filtered.length === 0 ? (
                        <EmptyState
                            icon={Layers}
                            title="Belum ada jenjang"
                            description="Tambahkan jenjang atau grade pertama lewat tombol Tambah Jenjang."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Jenjang</th>
                                        <th scope="col">Tipe</th>
                                        <th scope="col" className="text-right">
                                            Pegawai
                                        </th>
                                        <th scope="col" className="text-right">
                                            Nominal
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paged.map((level) => (
                                        <tr
                                            key={level.id}
                                            onClick={() => setDetail(level)}
                                            className={`cursor-pointer ${
                                                isRowSelected(level.id)
                                                    ? 'is-selected'
                                                    : ''
                                            }`}
                                        >
                                            <td className="whitespace-nowrap">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                        <Layers className="h-3.5 w-3.5" />
                                                    </span>
                                                    <span>
                                                        <span className="t-strong block font-semibold">
                                                            {level.name}
                                                        </span>
                                                        <span className="t-muted num block text-[11px]">
                                                            {level.code}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {level.level_type}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap text-right">
                                                <span className="num t-strong block font-semibold">
                                                    {level.employee_count ?? 0}
                                                </span>
                                                <span className="t-muted block text-[11px]">
                                                    pegawai aktif
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <span className="num t-strong block whitespace-nowrap font-semibold">
                                                    {rupiah(
                                                        level.monthly_amount,
                                                    )}
                                                </span>
                                                {level.effective_date && (
                                                    <span className="t-muted block text-[11px]">
                                                        Efektif{' '}
                                                        {readableDate(
                                                            level.effective_date,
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
                                                    ariaLabel={`Aksi jenjang ${level.name}`}
                                                    headerMeta={level.code}
                                                    onOpenChange={menuOpenChange(
                                                        level.id,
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
                                                                    level,
                                                                ),
                                                        },
                                                        ...(canManage
                                                            ? [
                                                                  {
                                                                      key: 'edit-details',
                                                                      label: 'Ubah data',
                                                                      icon: (
                                                                          <Pencil className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                      onClick:
                                                                          () =>
                                                                              openDetailsForm(
                                                                                  level,
                                                                              ),
                                                                  },
                                                                  {
                                                                      key: 'edit',
                                                                      label: 'Ubah nominal',
                                                                      icon: (
                                                                          <History className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--info-bg)] text-[var(--info)]',
                                                                      onClick:
                                                                          () =>
                                                                              startEdit(
                                                                                  level,
                                                                              ),
                                                                  },
                                                                  {
                                                                      key: 'delete',
                                                                      label: 'Hapus',
                                                                      icon: (
                                                                          <Trash2 className="h-3.5 w-3.5" />
                                                                      ),
                                                                      iconClass:
                                                                          'bg-[var(--bad-bg)] text-[var(--bad)]',
                                                                      tone: 'danger' as const,
                                                                      dividerBefore: true,
                                                                      onClick:
                                                                          () =>
                                                                              setLevelToDelete(
                                                                                  level,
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
                <SalaryLevelDetailDrawer
                    level={detail}
                    canManage={canManage}
                    onClose={() => setDetail(null)}
                    onEdit={(level) => {
                        setDetail(null);
                        startEdit(level);
                    }}
                    onEditDetails={(level) => {
                        setDetail(null);
                        openDetailsForm(level);
                    }}
                />
            )}

            <ConfirmDialog
                open={levelToDelete !== null}
                title="Hapus jenjang?"
                description={
                    levelToDelete
                        ? `Jenjang ${levelToDelete.code} · ${levelToDelete.name} beserta riwayat nominalnya akan dihapus permanen. Jenjang yang masih dipakai pegawai tidak dapat dihapus.`
                        : undefined
                }
                confirmLabel="Hapus Jenjang"
                tone="danger"
                processing={deleting}
                onConfirm={deleteLevel}
                onClose={() => {
                    if (!deleting) setLevelToDelete(null);
                }}
            />

            {canManage && (
                <>
                    <FormDialog
                        open={detailsOpen && detailsLevel !== null}
                        size="form"
                        title={
                            detailsLevel
                                ? `Form Ubah Data ${detailsLevel.name}`
                                : 'Form Ubah Data Jenjang'
                        }
                        description="Perbarui kode, nama, tipe, urutan, dan status jenjang. Nominal diubah lewat Ubah nominal agar riwayatnya tetap tercatat."
                        submitLabel="Simpan Data"
                        processing={detailsForm.processing}
                        onClose={closeDetailsForm}
                        onSubmit={submitDetails}
                    >
                        <div className="space-y-4 sm:space-y-5">
                            {detailsError && (
                                <FormErrorSummary
                                    errors={[detailsError]}
                                    title="Data jenjang belum dapat disimpan"
                                />
                            )}
                            <FormErrorSummary
                                errors={detailsForm.errors}
                                title="Periksa isian jenjang"
                            />

                            <FormSection
                                step={1}
                                title="Identitas Jenjang"
                                description="Kode dan nama dipakai di daftar pegawai, laporan, dan slip gaji."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-4">
                                        <Field
                                            label="Kode jenjang"
                                            htmlFor="details-code"
                                            required
                                            error={detailsForm.errors.code}
                                            hint="Huruf kapital, maks 30 karakter."
                                        >
                                            <input
                                                id="details-code"
                                                className="input font-mono uppercase"
                                                placeholder="cth. GRADE_E"
                                                value={detailsForm.data.code}
                                                onChange={(event) =>
                                                    detailsForm.setData(
                                                        'code',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                    <div className="md:col-span-5">
                                        <Field
                                            label="Nama tampilan"
                                            htmlFor="details-name"
                                            required
                                            error={detailsForm.errors.name}
                                            hint="Nama yang dibaca user di daftar pegawai."
                                        >
                                            <input
                                                id="details-name"
                                                className="input"
                                                placeholder="cth. Grade E"
                                                value={detailsForm.data.name}
                                                onChange={(event) =>
                                                    detailsForm.setData(
                                                        'name',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                    <div className="md:col-span-3">
                                        <Field
                                            label="Tipe"
                                            htmlFor="details-type"
                                            required
                                            error={
                                                detailsForm.errors.level_type
                                            }
                                            hint="Grade untuk skala upah utama, Stage untuk tahapan."
                                        >
                                            <select
                                                id="details-type"
                                                className="select"
                                                value={
                                                    detailsForm.data.level_type
                                                }
                                                onChange={(event) =>
                                                    detailsForm.setData(
                                                        'level_type',
                                                        event.target.value,
                                                    )
                                                }
                                            >
                                                <option value="GRADE">
                                                    Grade
                                                </option>
                                                <option value="STAGE">
                                                    Stage
                                                </option>
                                            </select>
                                        </Field>
                                    </div>
                                </div>
                            </FormSection>

                            <FormSection
                                step={2}
                                title="Urutan & Status"
                                description="Urutan tampil dan apakah jenjang masih aktif dipakai."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-5">
                                        <Field
                                            label="Urutan tampil"
                                            htmlFor="details-sort"
                                            optional
                                            error={
                                                detailsForm.errors.sort_order
                                            }
                                            hint="Angka kecil tampil lebih dulu. Kosongkan untuk urutan 0."
                                        >
                                            <input
                                                id="details-sort"
                                                className="input num"
                                                type="number"
                                                min="0"
                                                inputMode="numeric"
                                                placeholder="cth. 1"
                                                value={
                                                    detailsForm.data.sort_order
                                                }
                                                onChange={(event) =>
                                                    detailsForm.setData(
                                                        'sort_order',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                    <div className="md:col-span-7">
                                        <label className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                                            <input
                                                type="checkbox"
                                                className="mt-0.5"
                                                checked={
                                                    detailsForm.data.is_active
                                                }
                                                onChange={(event) =>
                                                    detailsForm.setData(
                                                        'is_active',
                                                        event.target.checked,
                                                    )
                                                }
                                            />
                                            <span>
                                                <span className="t-strong block font-semibold">
                                                    Jenjang aktif
                                                </span>
                                                <span className="t-muted mt-0.5 block text-[11px] leading-relaxed">
                                                    Nonaktif menyembunyikan
                                                    jenjang dari pilihan baru,
                                                    tetapi data pegawai dan
                                                    riwayatnya tetap tersimpan.
                                                </span>
                                            </span>
                                        </label>
                                    </div>
                                </div>
                            </FormSection>
                        </div>
                    </FormDialog>

                    <FormDialog
                        open={levelOpen}
                        size="form"
                        title="Form Jenjang / Grade Baru"
                        description="Tambahkan jenjang beserta nominal bulanan dan tanggal berlakunya."
                        submitLabel="Tambah Jenjang"
                        processing={levelForm.processing}
                        onClose={closeLevelForm}
                        onSubmit={submitLevel}
                        headerExtra={
                            <MoneyBadge
                                label="Nominal Baru"
                                value={
                                    Number(levelForm.data.monthly_amount) || 0
                                }
                            />
                        }
                        footerNote="Nominal disimpan sebagai riwayat. Payroll memakai nominal terbaru yang tanggal efektifnya sudah lewat."
                    >
                        <div className="space-y-4 sm:space-y-5">
                            {levelError && (
                                <FormErrorSummary
                                    errors={[levelError]}
                                    title="Jenjang belum dapat disimpan"
                                />
                            )}

                            <FormErrorSummary
                                errors={levelForm.errors}
                                title="Periksa isian jenjang"
                            />

                            <FormGuide
                                title="Panduan singkat"
                                description="Tiga langkah: identitas jenjang, nominal bulanan, lalu tanggal berlakunya."
                                steps={[
                                    {
                                        title: 'Tentukan identitas jenjang',
                                        description:
                                            'Kode dipakai di laporan, nama tampil di daftar pegawai.',
                                    },
                                    {
                                        title: 'Isi nominal bulanan',
                                        description:
                                            'Nominal ini menjadi gaji pokok pegawai pada jenjang tersebut.',
                                    },
                                    {
                                        title: 'Tetapkan tanggal efektif',
                                        description:
                                            'Nominal mulai dipakai pada tanggal ini, bukan langsung hari ini.',
                                    },
                                ]}
                                note="Nominal jenjang disimpan sebagai riwayat: nilai lama tetap dipakai sampai tanggal efektif baru tercatat."
                            />

                            <FormSection
                                step={1}
                                title="Identitas Jenjang"
                                description="Tentukan kode, nama tampilan, dan tipe jenjang."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-4">
                                        <Field
                                            label="Kode jenjang"
                                            htmlFor="level-code"
                                            required
                                            error={levelForm.errors.code}
                                            hint="Huruf kapital, maks 30 karakter. Kode tidak diubah setelah tersimpan."
                                        >
                                            <input
                                                id="level-code"
                                                className="input font-mono uppercase"
                                                placeholder="cth. GRADE_E"
                                                value={levelForm.data.code}
                                                aria-invalid={
                                                    !!levelForm.errors.code
                                                }
                                                aria-describedby={
                                                    levelForm.errors.code
                                                        ? 'level-code-error'
                                                        : undefined
                                                }
                                                onChange={(e) =>
                                                    levelForm.setData(
                                                        'code',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                    <div className="md:col-span-5">
                                        <Field
                                            label="Nama tampilan"
                                            htmlFor="level-name"
                                            required
                                            error={levelForm.errors.name}
                                            hint="Nama yang dibaca user di daftar pegawai dan slip gaji."
                                        >
                                            <input
                                                id="level-name"
                                                className="input"
                                                placeholder="cth. Grade E"
                                                value={levelForm.data.name}
                                                aria-invalid={
                                                    !!levelForm.errors.name
                                                }
                                                aria-describedby={
                                                    levelForm.errors.name
                                                        ? 'level-name-error'
                                                        : undefined
                                                }
                                                onChange={(e) =>
                                                    levelForm.setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                    <div className="md:col-span-3">
                                        <Field
                                            label="Tipe"
                                            htmlFor="level-type"
                                            required
                                            error={levelForm.errors.level_type}
                                            hint="Grade untuk skala upah utama, Stage untuk tahapan."
                                        >
                                            <select
                                                id="level-type"
                                                className="select"
                                                value={
                                                    levelForm.data.level_type
                                                }
                                                onChange={(e) =>
                                                    levelForm.setData(
                                                        'level_type',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                <option value="GRADE">
                                                    Grade
                                                </option>
                                                <option value="STAGE">
                                                    Stage
                                                </option>
                                            </select>
                                        </Field>
                                    </div>
                                </div>
                            </FormSection>

                            <FormSection
                                step={2}
                                title="Nominal & Urutan Tampil"
                                description="Isi gaji pokok bulanan dan urutan tampil di daftar jenjang."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-7">
                                        <Field
                                            label="Nominal bulanan (Rp)"
                                            htmlFor="level-amount"
                                            required
                                            error={
                                                levelForm.errors.monthly_amount
                                            }
                                            hint="Dipakai sebagai gaji pokok dasar dan plafon kasbon pegawai."
                                        >
                                            <input
                                                id="level-amount"
                                                className="input num"
                                                type="number"
                                                min="0"
                                                inputMode="numeric"
                                                placeholder="cth. 3500000"
                                                value={
                                                    levelForm.data
                                                        .monthly_amount
                                                }
                                                aria-invalid={
                                                    !!levelForm.errors
                                                        .monthly_amount
                                                }
                                                aria-describedby={
                                                    levelForm.errors
                                                        .monthly_amount
                                                        ? 'level-amount-error'
                                                        : undefined
                                                }
                                                onChange={(e) =>
                                                    levelForm.setData(
                                                        'monthly_amount',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                    <div className="md:col-span-5">
                                        <Field
                                            label="Urutan tampil"
                                            htmlFor="level-sort"
                                            optional
                                            error={levelForm.errors.sort_order}
                                            hint="Angka kecil tampil lebih dulu. Kosongkan untuk urutan 0."
                                        >
                                            <input
                                                id="level-sort"
                                                className="input num"
                                                type="number"
                                                min="0"
                                                inputMode="numeric"
                                                placeholder="cth. 1"
                                                value={
                                                    levelForm.data.sort_order
                                                }
                                                onChange={(e) =>
                                                    levelForm.setData(
                                                        'sort_order',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            </FormSection>

                            <FormSection
                                step={3}
                                title="Masa Berlaku Nominal"
                                description="Tentukan kapan nominal jenjang ini mulai dipakai payroll."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-5">
                                        <Field
                                            label="Tanggal efektif"
                                            required
                                            error={
                                                levelForm.errors.effective_date
                                            }
                                            hint="Format tampilan: 13 Des 2026."
                                        >
                                            <DatePicker
                                                label="Tanggal efektif nominal"
                                                value={
                                                    levelForm.data
                                                        .effective_date
                                                }
                                                onChange={(value) =>
                                                    levelForm.setData(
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
                                                        levelForm.data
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
                                                dipakai sampai tanggal efektif
                                                baru tercatat. Menyimpan tanggal
                                                yang sama akan memperbarui
                                                nominal pada tanggal tersebut,
                                                bukan menambah baris baru.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </FormSection>
                        </div>
                    </FormDialog>

                    <FormDialog
                        open={editOpen && editing !== null}
                        size="form"
                        title={
                            editing
                                ? `Form Koreksi Nominal ${editing.name}`
                                : 'Form Koreksi Nominal'
                        }
                        description="Catat nominal baru pada riwayat jenjang tanpa menghapus nilai lama."
                        submitLabel="Simpan Nominal Baru"
                        processing={editForm.processing}
                        onClose={closeEditForm}
                        onSubmit={submitEdit}
                        headerExtra={
                            <MoneyBadge
                                label="Nominal Baru"
                                value={
                                    Number(editForm.data.monthly_amount) || 0
                                }
                            />
                        }
                        footerNote={
                            <span className="flex items-center gap-1.5">
                                <Layers className="h-3.5 w-3.5 shrink-0" />
                                Jenjang aktif:{' '}
                                <strong className="t-strong">
                                    {editing
                                        ? `${editing.code} · ${editing.name}`
                                        : '-'}
                                </strong>
                            </span>
                        }
                    >
                        <div className="space-y-4 sm:space-y-5">
                            {editError && (
                                <FormErrorSummary
                                    errors={[editError]}
                                    title="Nominal belum dapat disimpan"
                                />
                            )}

                            <FormErrorSummary
                                errors={editForm.errors}
                                title="Periksa isian nominal"
                            />

                            <FormGuide
                                title="Panduan singkat"
                                description="Tiga langkah: periksa nominal berlaku, isi nominal baru, lalu tetapkan tanggal efektif."
                                steps={[
                                    {
                                        title: 'Periksa nominal berlaku',
                                        description:
                                            'Pastikan nilai saat ini dan tanggal efektifnya sudah benar.',
                                    },
                                    {
                                        title: 'Isi nominal baru',
                                        description:
                                            'Nominal baru hanya dipakai untuk periode setelah tanggal efektif.',
                                    },
                                    {
                                        title: 'Tetapkan tanggal efektif',
                                        description:
                                            'Tambahkan catatan alasan agar perubahan mudah diaudit.',
                                    },
                                ]}
                                note="Nilai lama tetap dipakai sampai tanggal efektif baru tercatat, sehingga slip gaji periode lalu tidak berubah."
                            />

                            <FormSection
                                step={1}
                                title="Nominal Berlaku Sekarang"
                                description="Nilai ini sedang dipakai payroll dan tidak dapat diubah langsung."
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                    <span>
                                        <span className="t-muted block text-[10px] font-semibold uppercase tracking-wide">
                                            Nominal tercatat
                                        </span>
                                        <span className="num t-strong block text-sm font-bold">
                                            {rupiah(
                                                editing?.monthly_amount ?? 0,
                                            )}
                                        </span>
                                        <span className="t-muted mt-0.5 block text-[11px]">
                                            {editing?.effective_date
                                                ? `Berlaku sejak ${readableDate(
                                                      editing.effective_date,
                                                  )}.`
                                                : 'Belum ada tanggal efektif tercatat.'}
                                        </span>
                                    </span>
                                    <span className="chip chip-neutral inline-flex items-center gap-1 text-[10px]">
                                        <Lock className="h-3 w-3" />
                                        Dari riwayat
                                    </span>
                                </div>
                            </FormSection>

                            <FormSection
                                step={2}
                                title="Nominal Baru"
                                description="Isi nominal yang akan berlaku setelah tanggal efektif baru."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-7">
                                        <Field
                                            label="Nominal bulanan baru (Rp)"
                                            htmlFor="edit-amount"
                                            required
                                            error={
                                                editForm.errors.monthly_amount
                                            }
                                            hint="Nilai 0 diperbolehkan bila jenjang sedang tidak dipakai."
                                        >
                                            <input
                                                id="edit-amount"
                                                className="input num"
                                                type="number"
                                                min="0"
                                                inputMode="numeric"
                                                placeholder="cth. 3850000"
                                                value={
                                                    editForm.data.monthly_amount
                                                }
                                                aria-invalid={
                                                    !!editForm.errors
                                                        .monthly_amount
                                                }
                                                aria-describedby={
                                                    editForm.errors
                                                        .monthly_amount
                                                        ? 'edit-amount-error'
                                                        : undefined
                                                }
                                                onChange={(e) =>
                                                    editForm.setData(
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
                                                Model riwayat: nilai lama tetap
                                                dipakai sampai tanggal efektif
                                                baru. Plafon kasbon pegawai ikut
                                                menyesuaikan otomatis.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </FormSection>

                            <FormSection
                                step={3}
                                title="Masa Berlaku & Catatan"
                                description="Tentukan kapan nominal baru mulai dipakai dan alasannya."
                            >
                                <div className="grid gap-4 md:grid-cols-12">
                                    <div className="md:col-span-5">
                                        <Field
                                            label="Tanggal efektif"
                                            required
                                            error={
                                                editForm.errors.effective_date
                                            }
                                            hint="Format tampilan: 13 Des 2026."
                                        >
                                            <DatePicker
                                                label="Tanggal efektif nominal baru"
                                                value={
                                                    editForm.data.effective_date
                                                }
                                                onChange={(value) =>
                                                    editForm.setData(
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
                                                        editForm.data
                                                            .effective_date,
                                                    )}
                                                </span>
                                            </p>
                                        </Field>
                                    </div>
                                    <div className="md:col-span-7">
                                        <Field
                                            label="Catatan perubahan"
                                            htmlFor="edit-notes"
                                            optional
                                            error={editForm.errors.notes}
                                            hint="Contoh: penyesuaian UMK 2025 atau koreksi salah input."
                                        >
                                            <input
                                                id="edit-notes"
                                                className="input"
                                                maxLength={255}
                                                placeholder="cth. Penyesuaian UMK 2025"
                                                value={editForm.data.notes}
                                                onChange={(e) =>
                                                    editForm.setData(
                                                        'notes',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            </FormSection>
                        </div>
                    </FormDialog>
                </>
            )}
        </AuthenticatedLayout>
    );
}
