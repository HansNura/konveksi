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
import PageTabs from '@/Components/ui/PageTabs';
import SearchableSelect, {
    type SearchableSelectOption,
} from '@/Components/ui/SearchableSelect';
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
import { History, Layers, Lock, Plus, Scale, Wallet } from 'lucide-react';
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
    const [levelError, setLevelError] = useState<string | null>(null);
    const [rateError, setRateError] = useState<string | null>(null);
    const [editError, setEditError] = useState<string | null>(null);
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
        setLevelError(null);
        levelForm.reset();
    };

    const closeRateForm = () => {
        setRateOpen(false);
        setRateError(null);
        rateForm.reset();
    };

    const closeEditForm = () => {
        setEditOpen(false);
        setEditing(null);
        setEditError(null);
        editForm.reset();
    };

    const openLevelForm = () => {
        setLevelError(null);
        levelForm.reset();
        setLevelOpen(true);
    };

    const openRateForm = () => {
        setRateError(null);
        rateForm.reset();
        setRateOpen(true);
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

    const startEdit = (level: Level) => {
        setEditing(level);
        setEditError(null);
        editForm.setData({
            monthly_amount: String(level.monthly_amount),
            effective_date: today(),
            notes: '',
        });
        setEditOpen(true);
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
                        open={rateOpen}
                        size="form"
                        title="Form Tarif Tunjangan Jabatan"
                        description="Atur tunjangan bulanan satu divisi untuk tingkat PJ/SPV atau staf."
                        submitLabel="Simpan Tarif Tunjangan"
                        processing={rateForm.processing}
                        onClose={closeRateForm}
                        onSubmit={submitRate}
                        headerExtra={
                            <MoneyBadge
                                label={`Tarif ${positionLabel}`}
                                value={
                                    Number(rateForm.data.monthly_amount) || 0
                                }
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
                                                value={
                                                    rateForm.data.division_id
                                                }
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
                                                    !!rateForm.errors
                                                        .division_id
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
                                            error={
                                                rateForm.errors.position_level
                                            }
                                            hint="PJ/SPV untuk penanggung jawab, Staf untuk pelaksana."
                                        >
                                            <select
                                                id="rate-level"
                                                className="select"
                                                value={
                                                    rateForm.data.position_level
                                                }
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
                                                <option value="STAFF">
                                                    Staf
                                                </option>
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
                                            error={
                                                rateForm.errors.monthly_amount
                                            }
                                            hint="Nilai 0 berarti tunjangan tidak diberikan."
                                        >
                                            <input
                                                id="rate-amount"
                                                className="input num"
                                                type="number"
                                                min="0"
                                                inputMode="numeric"
                                                placeholder="cth. 750000"
                                                value={
                                                    rateForm.data.monthly_amount
                                                }
                                                aria-invalid={
                                                    !!rateForm.errors
                                                        .monthly_amount
                                                }
                                                aria-describedby={
                                                    rateForm.errors
                                                        .monthly_amount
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
                                                gaji bulanan pegawai dengan
                                                tingkat jabatan yang sama.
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
                                            error={
                                                rateForm.errors.effective_date
                                            }
                                            hint="Format tampilan: 13 Des 2026."
                                        >
                                            <DatePicker
                                                label="Tanggal efektif tarif"
                                                value={
                                                    rateForm.data.effective_date
                                                }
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
                                                dipakai sampai tanggal efektif
                                                baru tercatat. Tanggal yang sama
                                                akan memperbarui tarif pada
                                                tanggal tersebut.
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
