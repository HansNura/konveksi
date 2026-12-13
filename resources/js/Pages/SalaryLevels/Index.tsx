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
import PageTabs from '@/Components/ui/PageTabs';
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { today } from '@/lib/date';
import { compactRupiah, rupiah } from '@/lib/format';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, useForm } from '@inertiajs/react';
import { Layers, Plus, Scale, Wallet } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Level = {
    id: number;
    code: string;
    name: string;
    level_type: string;
    monthly_amount: number;
    effective_date?: string;
    is_active: boolean;
};

type Division = {
    id: number;
    code: string;
    name: string;
    rates: Record<string, { amount: number; effective_date?: string }>;
};

type FormErrors = Record<string, string | undefined>;

const LEVEL_FIELDS = [
    'code',
    'name',
    'level_type',
    'monthly_amount',
    'effective_date',
    'sort_order',
];
const RATE_FIELDS = [
    'division_id',
    'position_level',
    'monthly_amount',
    'effective_date',
];
const EDIT_FIELDS = ['monthly_amount', 'effective_date', 'notes'];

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

export default function SalaryLevelsIndex({
    levels,
    divisions,
    canManage,
}: {
    levels: Level[];
    divisions: Division[];
    canManage: boolean;
}) {
    const activeTab = usePageTab(['levels', 'allowances'] as const, 'levels');
    const [editing, setEditing] = useState<Level | null>(null);
    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [emptyOnly, setEmptyOnly] = useState(false);
    const [levelOpen, setLevelOpen] = useState(false);
    const [rateOpen, setRateOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const levelForm = useForm({
        code: '',
        name: '',
        level_type: 'GRADE',
        monthly_amount: '',
        effective_date: today(),
        sort_order: '',
    });
    const rateForm = useForm({
        division_id: String(divisions[0]?.id ?? ''),
        position_level: 'STAFF',
        monthly_amount: '',
        effective_date: today(),
    });
    const editForm = useForm({
        monthly_amount: '',
        effective_date: today(),
        notes: '',
    });

    const debouncedQuery = useDebouncedValue(query);
    const filteredLevels = useMemo(() => {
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

            return true;
        });
    }, [levels, debouncedQuery, typeFilter]);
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

            return true;
        });
    }, [divisions, debouncedQuery, emptyOnly]);
    const levelPagination = usePagination(filteredLevels);
    const divisionPagination = usePagination(filteredDivisions);
    const totalMonthly = levels.reduce(
        (total, level) => total + level.monthly_amount,
        0,
    );
    const averageMonthly = levels.length ? totalMonthly / levels.length : 0;
    const maxMonthly = levels.reduce(
        (max, level) => Math.max(max, level.monthly_amount),
        0,
    );
    const levelActiveFilters = [query.trim(), typeFilter].filter(
        Boolean,
    ).length;
    const allowanceActiveFilters = [
        query.trim(),
        emptyOnly ? 'empty' : '',
    ].filter(Boolean).length;

    const levelChips: FilterChip[] = [];

    if (query.trim()) {
        levelChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (typeFilter) {
        levelChips.push({
            key: 'type',
            label: `Tipe: ${typeFilter}`,
            onClear: () => setTypeFilter(''),
        });
    }

    const allowanceChips: FilterChip[] = [];

    if (query.trim()) {
        allowanceChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (emptyOnly) {
        allowanceChips.push({
            key: 'empty-only',
            label: 'Divisi dengan tarif kosong',
            onClear: () => setEmptyOnly(false),
        });
    }

    const resetLevelFilters = () => {
        setQuery('');
        setTypeFilter('');
    };

    const resetAllowanceFilters = () => {
        setQuery('');
        setEmptyOnly(false);
    };

    const closeLevelForm = () => {
        setLevelOpen(false);
        levelForm.reset();
    };

    const closeRateForm = () => {
        setRateOpen(false);
        rateForm.reset();
    };

    const closeEditForm = () => {
        setEditOpen(false);
        setEditing(null);
        editForm.reset();
    };

    const openLevelForm = () => {
        levelForm.reset();
        setLevelOpen(true);
    };

    const openRateForm = () => {
        rateForm.reset();
        setRateOpen(true);
    };

    const submitLevel = (event: FormEvent) => {
        event.preventDefault();
        levelForm.post(route('salary-levels.store'), {
            onSuccess: () => {
                setLevelOpen(false);
                levelForm.reset('code', 'name', 'monthly_amount');
            },
        });
    };

    const submitRate = (event: FormEvent) => {
        event.preventDefault();
        rateForm.post(route('salary-levels.rates'), {
            onSuccess: () => {
                setRateOpen(false);
                rateForm.reset('monthly_amount');
            },
        });
    };

    const submitEdit = (event: FormEvent) => {
        event.preventDefault();
        if (!editing) return;
        editForm.put(route('salary-levels.update', editing.id), {
            onSuccess: () => {
                setEditing(null);
                setEditOpen(false);
                editForm.reset();
            },
        });
    };

    const startEdit = (level: Level) => {
        setEditing(level);
        editForm.setData({
            monthly_amount: String(level.monthly_amount),
            effective_date: today(),
            notes: '',
        });
        setEditOpen(true);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Jenjang & Gaji" />

            <PageHeader
                title="Jenjang, Grade & Tunjangan"
                subtitle="Nominal dinamis dengan riwayat efektif per tanggal."
                breadcrumb={[{ label: 'SDM' }, { label: 'Jenjang & Gaji' }]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {levels.length} jenjang
                        </span>
                        <span className="chip chip-neutral">
                            {divisions.length} divisi
                        </span>
                    </>
                }
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan jenjang dan gaji"
                    tabs={[
                        {
                            label: 'Jenjang & Grade',
                            href: route('salary-levels.index', {
                                tab: 'levels',
                            }),
                            active: activeTab === 'levels',
                        },
                        {
                            label: 'Tunjangan Divisi',
                            href: route('salary-levels.index', {
                                tab: 'allowances',
                            }),
                            active: activeTab === 'allowances',
                        },
                    ]}
                />
            </div>

            <div className="mb-5 overflow-x-auto pb-1">
                <KpiGrid>
                    <StatCard
                        label="Total jenjang"
                        value={<CountUp value={levels.length} />}
                        icon={Layers}
                        tone="brand"
                        hint={`${filteredLevels.length} setelah filter`}
                    />
                    <StatCard
                        label="Grade aktif"
                        value={
                            <CountUp
                                value={
                                    levels.filter(
                                        (level) => level.level_type === 'GRADE',
                                    ).length
                                }
                            />
                        }
                        icon={Scale}
                        tone="info"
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
                    />
                    <StatCard
                        label="Nominal tertinggi"
                        value={
                            <CountUp
                                value={maxMonthly}
                                format={compactRupiah}
                            />
                        }
                        icon={Wallet}
                        tone="violet"
                    />
                </KpiGrid>
            </div>

            <div className="flex flex-col gap-5">
                <div hidden={activeTab !== 'levels'}>
                    <FilterCard
                        title="Filter Jenjang"
                        description="Saring jenjang/grade pada tab ini."
                        summary={`${filteredLevels.length} dari ${levels.length} jenjang`}
                        chips={levelChips}
                        emptyText="Menampilkan seluruh jenjang dan grade."
                    >
                        <FilterBar
                            columns={2}
                            action={
                                <FilterReset
                                    onClick={resetLevelFilters}
                                    activeCount={levelActiveFilters}
                                />
                            }
                        >
                            <TableSearch
                                value={query}
                                onChange={setQuery}
                                placeholder="Cari kode atau nama jenjang…"
                            />
                            <FilterSelect
                                label="Filter tipe jenjang"
                                value={typeFilter}
                                onChange={setTypeFilter}
                                allLabel="Semua tipe"
                                options={[
                                    { value: 'GRADE', label: 'Grade' },
                                    { value: 'STAGE', label: 'Stage' },
                                ]}
                            />
                        </FilterBar>
                    </FilterCard>
                </div>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'levels'}
                >
                    <SectionHeader
                        title="Master Jenjang / Grade"
                        description="Kode, tipe, dan nominal bulanan."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {levels.length} data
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

                    {filteredLevels.length === 0 ? (
                        <EmptyState
                            icon={Layers}
                            title="Belum ada jenjang"
                            description="Tambahkan jenjang atau grade pertama lewat tombol Tambah Jenjang."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Tipe</th>
                                        <th scope="col" className="text-right">
                                            Nominal
                                        </th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {levelPagination.paged.map((level) => (
                                        <tr
                                            key={level.id}
                                            className={
                                                editing?.id === level.id
                                                    ? 'is-selected'
                                                    : undefined
                                            }
                                        >
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {level.code}
                                            </td>
                                            <td>{level.name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {level.level_type}
                                                </span>
                                            </td>
                                            <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                {rupiah(level.monthly_amount)}
                                            </td>
                                            <td className="text-right">
                                                {canManage && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-xs"
                                                        aria-label={`Ubah nominal ${level.name}`}
                                                        onClick={() =>
                                                            startEdit(level)
                                                        }
                                                    >
                                                        Ubah nominal
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={levelPagination.page}
                        pageCount={levelPagination.pageCount}
                        total={levelPagination.total}
                        perPage={levelPagination.perPage}
                        start={levelPagination.start}
                        onPageChange={levelPagination.setPage}
                        onPerPageChange={levelPagination.setPerPage}
                        label="jenjang"
                    />
                </section>

                <div className="flex min-w-0 flex-col gap-5">
                    <div hidden={activeTab !== 'allowances'}>
                        <FilterCard
                            title="Filter Tunjangan Divisi"
                            description="Saring divisi pada tab Tunjangan Divisi."
                            summary={`${filteredDivisions.length} dari ${divisions.length} divisi`}
                            chips={allowanceChips}
                            emptyText="Menampilkan seluruh divisi."
                        >
                            <FilterBar
                                columns={2}
                                action={
                                    <FilterReset
                                        onClick={resetAllowanceFilters}
                                        activeCount={allowanceActiveFilters}
                                    />
                                }
                            >
                                <TableSearch
                                    value={query}
                                    onChange={setQuery}
                                    placeholder="Cari kode atau nama divisi…"
                                />
                                <label className="flex items-center gap-2 px-2 text-xs">
                                    <input
                                        type="checkbox"
                                        checked={emptyOnly}
                                        onChange={(event) =>
                                            setEmptyOnly(event.target.checked)
                                        }
                                    />
                                    Divisi dengan tarif kosong
                                </label>
                            </FilterBar>
                        </FilterCard>
                    </div>

                    <section
                        className="card min-w-0 p-5 sm:p-6"
                        hidden={activeTab !== 'allowances'}
                    >
                        <SectionHeader
                            title="Tunjangan Jabatan per Divisi"
                            description="Tarif bulanan PJ/SPV dan staf tiap divisi."
                            action={
                                <>
                                    <span className="chip chip-neutral">
                                        {divisions.length} divisi
                                    </span>
                                    {canManage && (
                                        <button
                                            type="button"
                                            className="btn btn-ink btn-sm"
                                            onClick={openRateForm}
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                            Atur Tarif
                                        </button>
                                    )}
                                </>
                            }
                        />

                        {filteredDivisions.length === 0 ? (
                            <EmptyState
                                icon={Scale}
                                title="Belum ada divisi"
                                description="Tunjangan jabatan dihitung per divisi yang aktif."
                            />
                        ) : (
                            <div className="table-wrap">
                                <table className="data">
                                    <thead>
                                        <tr>
                                            <th scope="col">Divisi</th>
                                            <th scope="col">PJ/SPV</th>
                                            <th scope="col">Staf</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {divisionPagination.paged.map(
                                            (division) => (
                                                <tr key={division.id}>
                                                    <td className="t-strong font-semibold">
                                                        {division.name}
                                                    </td>
                                                    <td className="num whitespace-nowrap">
                                                        {rupiah(
                                                            division.rates
                                                                .PJ_SPV
                                                                ?.amount ?? 0,
                                                        )}
                                                    </td>
                                                    <td className="num whitespace-nowrap">
                                                        {rupiah(
                                                            division.rates.STAFF
                                                                ?.amount ?? 0,
                                                        )}
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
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
                    </section>
                </div>
            </div>

            {canManage && (
                <>
                    <FormDialog
                        open={levelOpen}
                        title="Tambah Jenjang / Grade"
                        description="Nominal baru berlaku sesuai tanggal efektif."
                        submitLabel="Tambah Jenjang/Grade"
                        processing={levelForm.processing}
                        onClose={closeLevelForm}
                        onSubmit={submitLevel}
                    >
                        <UnseenErrors
                            errors={levelForm.errors}
                            seen={LEVEL_FIELDS}
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Kode"
                                htmlFor="level-code"
                                error={levelForm.errors.code}
                            >
                                <input
                                    id="level-code"
                                    className="input"
                                    placeholder="cth. GRADE_E"
                                    value={levelForm.data.code}
                                    onChange={(e) =>
                                        levelForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Nama tampilan"
                                htmlFor="level-name"
                                error={levelForm.errors.name}
                            >
                                <input
                                    id="level-name"
                                    className="input"
                                    placeholder="cth. Grade E"
                                    value={levelForm.data.name}
                                    onChange={(e) =>
                                        levelForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Tipe"
                                htmlFor="level-type"
                                error={levelForm.errors.level_type}
                            >
                                <select
                                    id="level-type"
                                    className="select"
                                    value={levelForm.data.level_type}
                                    onChange={(e) =>
                                        levelForm.setData(
                                            'level_type',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="GRADE">Grade</option>
                                    <option value="STAGE">Stage</option>
                                </select>
                            </Field>
                            <Field
                                label="Nominal bulanan"
                                htmlFor="level-amount"
                                error={levelForm.errors.monthly_amount}
                            >
                                <input
                                    id="level-amount"
                                    className="input"
                                    type="number"
                                    placeholder="cth. 3500000"
                                    value={levelForm.data.monthly_amount}
                                    onChange={(e) =>
                                        levelForm.setData(
                                            'monthly_amount',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Tanggal efektif"
                                error={levelForm.errors.effective_date}
                            >
                                <DatePicker
                                    label="Tanggal efektif"
                                    value={levelForm.data.effective_date}
                                    onChange={(value) =>
                                        levelForm.setData(
                                            'effective_date',
                                            value,
                                        )
                                    }
                                    fullWidth
                                    showLabel={false}
                                />
                            </Field>
                            <Field
                                label="Urutan tampil"
                                htmlFor="level-sort"
                                hint="Angka kecil tampil lebih dulu."
                                error={levelForm.errors.sort_order}
                            >
                                <input
                                    id="level-sort"
                                    className="input"
                                    type="number"
                                    placeholder="cth. 1"
                                    value={levelForm.data.sort_order}
                                    onChange={(e) =>
                                        levelForm.setData(
                                            'sort_order',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </FormDialog>

                    <FormDialog
                        open={rateOpen}
                        title="Atur Tarif Tunjangan"
                        description="Berlaku mulai tanggal efektif terpilih."
                        submitLabel="Simpan Tarif"
                        processing={rateForm.processing}
                        onClose={closeRateForm}
                        onSubmit={submitRate}
                    >
                        <UnseenErrors
                            errors={rateForm.errors}
                            seen={RATE_FIELDS}
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Divisi"
                                htmlFor="rate-division"
                                error={rateForm.errors.division_id}
                            >
                                <select
                                    id="rate-division"
                                    className="select"
                                    value={rateForm.data.division_id}
                                    onChange={(e) =>
                                        rateForm.setData(
                                            'division_id',
                                            e.target.value,
                                        )
                                    }
                                >
                                    {divisions.map((division) => (
                                        <option
                                            key={division.id}
                                            value={division.id}
                                        >
                                            {division.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field
                                label="Tingkat jabatan"
                                htmlFor="rate-level"
                                error={rateForm.errors.position_level}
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
                                    <option value="PJ_SPV">PJ/SPV</option>
                                    <option value="STAFF">Staf</option>
                                </select>
                            </Field>
                            <Field
                                label="Nominal bulanan"
                                htmlFor="rate-amount"
                                error={rateForm.errors.monthly_amount}
                            >
                                <input
                                    id="rate-amount"
                                    className="input"
                                    type="number"
                                    placeholder="cth. 750000"
                                    value={rateForm.data.monthly_amount}
                                    onChange={(e) =>
                                        rateForm.setData(
                                            'monthly_amount',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Tanggal efektif"
                                error={rateForm.errors.effective_date}
                            >
                                <DatePicker
                                    label="Tanggal efektif"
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
                            </Field>
                        </div>
                    </FormDialog>

                    <FormDialog
                        open={editOpen && editing !== null}
                        title={
                            editing
                                ? `Ubah Nominal ${editing.name}`
                                : 'Ubah Nominal'
                        }
                        description="Perubahan tercatat pada riwayat jenjang."
                        submitLabel="Simpan"
                        processing={editForm.processing}
                        onClose={closeEditForm}
                        onSubmit={submitEdit}
                    >
                        <UnseenErrors
                            errors={editForm.errors}
                            seen={EDIT_FIELDS}
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Nominal bulanan"
                                htmlFor="edit-amount"
                                error={editForm.errors.monthly_amount}
                            >
                                <input
                                    id="edit-amount"
                                    className="input"
                                    type="number"
                                    value={editForm.data.monthly_amount}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'monthly_amount',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Tanggal efektif"
                                error={editForm.errors.effective_date}
                            >
                                <DatePicker
                                    label="Tanggal efektif"
                                    value={editForm.data.effective_date}
                                    onChange={(value) =>
                                        editForm.setData(
                                            'effective_date',
                                            value,
                                        )
                                    }
                                    fullWidth
                                    showLabel={false}
                                />
                            </Field>
                            <Field
                                label="Catatan perubahan"
                                htmlFor="edit-notes"
                                className="sm:col-span-2"
                                error={editForm.errors.notes}
                            >
                                <input
                                    id="edit-notes"
                                    className="input"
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
                    </FormDialog>
                </>
            )}
        </AuthenticatedLayout>
    );
}
