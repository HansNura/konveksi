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
import { number, rupiah } from '@/lib/format';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, useForm } from '@inertiajs/react';
import { AlertTriangle, Plus, Sliders } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Config = {
    id: number;
    config_key: string;
    config_value: number;
    value_type: string;
    effective_date: string;
    description?: string;
};

type Penalty = {
    id: number;
    violation_code: string;
    violation_name: string;
    applies_to: string;
    point_value: number;
    affects_attendance_allowance: boolean;
    effective_date: string;
};

const configValue = (config: Config) =>
    config.value_type === 'MONEY'
        ? rupiah(config.config_value)
        : number(config.config_value);

/** Satuan nilai yang ditampilkan sebagai suffix input. */
const VALUE_UNIT: Record<string, string> = {
    MONEY: 'Rp',
    PERCENT: '%',
    INTEGER: 'angka',
    DAYS: 'hari',
};

const VALUE_HINT: Record<string, string> = {
    MONEY: 'Nominal rupiah tanpa titik, contoh 15000.',
    PERCENT: 'Persen dari nilai acuan, contoh 50 untuk 50%.',
    INTEGER: 'Bilangan bulat, contoh 26.',
    DAYS: 'Jumlah hari, contoh 3.',
};

const VALUE_TYPE_OPTIONS = [
    { value: 'MONEY', label: 'Rupiah (MONEY)' },
    { value: 'PERCENT', label: 'Persen (PERCENT)' },
    { value: 'INTEGER', label: 'Angka bulat (INTEGER)' },
    { value: 'DAYS', label: 'Hari (DAYS)' },
];

const APPLIES_TO_OPTIONS = [
    { value: 'KETERLAMBATAN', label: 'Keterlambatan' },
    { value: 'KETIDAKHADIRAN', label: 'Ketidakhadiran' },
    { value: 'PULANG_CEPAT', label: 'Pulang cepat' },
    { value: 'LAINNYA', label: 'Lainnya' },
];

const appliesToLabel = (value: string) =>
    value.charAt(0).toUpperCase() +
    value.slice(1).toLowerCase().replaceAll('_', ' ');

export default function PayrollConfigIndex({
    configs,
    penalties,
}: {
    configs: Config[];
    penalties: Penalty[];
}) {
    const activeTab = usePageTab(
        ['parameters', 'penalties'] as const,
        'parameters',
    );
    const [configOpen, setConfigOpen] = useState(false);
    const [configError, setConfigError] = useState<string | null>(null);
    const [penaltyOpen, setPenaltyOpen] = useState(false);
    const [penaltyError, setPenaltyError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [affectsOnly, setAffectsOnly] = useState(false);

    const debouncedQuery = useDebouncedValue(query);
    const filteredConfigs = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return configs.filter((config) => {
            if (
                needle &&
                ![config.config_key, config.description]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (typeFilter && config.value_type !== typeFilter) return false;

            return true;
        });
    }, [configs, debouncedQuery, typeFilter]);
    const filteredPenalties = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return penalties.filter((penalty) => {
            if (
                needle &&
                ![penalty.violation_code, penalty.violation_name].some(
                    (value) => value.toLowerCase().includes(needle),
                )
            ) {
                return false;
            }
            if (affectsOnly && !penalty.affects_attendance_allowance) {
                return false;
            }

            return true;
        });
    }, [penalties, debouncedQuery, affectsOnly]);
    const configPagination = usePagination(filteredConfigs);
    const penaltyPagination = usePagination(filteredPenalties);
    const affectsCount = penalties.filter(
        (penalty) => penalty.affects_attendance_allowance,
    ).length;
    const parameterActiveFilters = [query.trim(), typeFilter].filter(
        Boolean,
    ).length;
    const penaltyActiveFilters = [
        query.trim(),
        affectsOnly ? 'affects' : '',
    ].filter(Boolean).length;

    const parameterChips: FilterChip[] = [];

    if (query.trim()) {
        parameterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (typeFilter) {
        parameterChips.push({
            key: 'type',
            label: `Tipe: ${typeFilter}`,
            onClear: () => setTypeFilter(''),
        });
    }

    const penaltyChips: FilterChip[] = [];

    if (query.trim()) {
        penaltyChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (affectsOnly) {
        penaltyChips.push({
            key: 'affects',
            label: 'Memengaruhi tunjangan',
            onClear: () => setAffectsOnly(false),
        });
    }

    const resetParameterFilters = () => {
        setQuery('');
        setTypeFilter('');
    };

    const resetPenaltyFilters = () => {
        setQuery('');
        setAffectsOnly(false);
    };

    const configForm = useForm({
        config_key: 'attendance_allowance_daily',
        config_value: '',
        value_type: 'MONEY',
        effective_date: today(),
        description: '',
    });
    const penaltyForm = useForm({
        violation_code: 'TL1',
        violation_name: '',
        applies_to: 'KETERLAMBATAN',
        point_value: '1',
        affects_attendance_allowance: false,
        effective_date: today(),
        description: '',
    });

    const knownConfigKeys = useMemo(
        () => [...new Set(configs.map((config) => config.config_key))].sort(),
        [configs],
    );
    const knownConfig = configs.find(
        (config) => config.config_key === configForm.data.config_key.trim(),
    );
    const configKeyIsKnown = knownConfigKeys.includes(
        configForm.data.config_key.trim(),
    );
    const configKeyOptions: SearchableSelectOption[] = useMemo(
        () =>
            knownConfigKeys.map((key) => {
                const latest = configs.find(
                    (config) => config.config_key === key,
                );
                const typeLabel =
                    VALUE_TYPE_OPTIONS.find(
                        (option) => option.value === latest?.value_type,
                    )?.label ?? 'Kunci dikenal';

                return {
                    value: key,
                    label: key,
                    description: latest
                        ? `Nilai terakhir ${configValue(latest)} · efektif ${latest.effective_date}`
                        : 'Belum ada nilai tersimpan',
                    meta: latest?.value_type,
                    group: typeLabel,
                };
            }),
        [configs, knownConfigKeys],
    );
    const valueUnit = VALUE_UNIT[configForm.data.value_type] ?? 'nilai';

    const closeConfigForm = () => {
        if (configForm.processing) return;

        setConfigOpen(false);
        setConfigError(null);
        configForm.reset();
    };

    const closePenaltyForm = () => {
        if (penaltyForm.processing) return;

        setPenaltyOpen(false);
        setPenaltyError(null);
        penaltyForm.reset();
    };

    const openConfigForm = () => {
        configForm.reset();
        setConfigError(null);
        setConfigOpen(true);
    };

    const openPenaltyForm = () => {
        penaltyForm.reset();
        setPenaltyError(null);
        setPenaltyOpen(true);
    };

    const submitConfig = (event: FormEvent) => {
        event.preventDefault();

        if (!configForm.data.config_key.trim()) {
            setConfigError(
                'Kunci parameter wajib diisi. Pilih kunci yang sudah dikenal atau tulis kunci baru, mis. attendance_allowance_daily.',
            );
            return;
        }

        if (
            configForm.data.config_value.trim() === '' ||
            !Number.isFinite(Number(configForm.data.config_value))
        ) {
            setConfigError(
                'Nilai parameter wajib berupa angka tanpa titik, mis. 15000.',
            );
            return;
        }

        if (!configForm.data.effective_date) {
            setConfigError(
                'Tanggal efektif wajib dipilih agar nilai berlaku pada periode yang tepat.',
            );
            return;
        }

        setConfigError(null);
        configForm.post(route('payroll.config.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setConfigOpen(false);
                setConfigError(null);
                configForm.reset();
            },
        });
    };

    const submitPenalty = (event: FormEvent) => {
        event.preventDefault();

        if (!penaltyForm.data.violation_code.trim()) {
            setPenaltyError('Kode pelanggaran wajib diisi, mis. TL1.');
            return;
        }

        if (!penaltyForm.data.violation_name.trim()) {
            setPenaltyError(
                'Nama aturan wajib diisi agar mudah dikenali saat membaca laporan.',
            );
            return;
        }

        if (!penaltyForm.data.applies_to) {
            setPenaltyError('Pilih kategori berlakunya aturan poin.');
            return;
        }

        if (
            penaltyForm.data.point_value.trim() === '' ||
            !Number.isFinite(Number(penaltyForm.data.point_value)) ||
            Number(penaltyForm.data.point_value) < 0
        ) {
            setPenaltyError(
                'Poin wajib berupa angka 0 atau lebih, mis. 1 untuk telat ringan.',
            );
            return;
        }

        if (!penaltyForm.data.effective_date) {
            setPenaltyError(
                'Tanggal efektif wajib dipilih agar aturan berlaku pada periode yang tepat.',
            );
            return;
        }

        setPenaltyError(null);
        penaltyForm.post(route('payroll.config.penalty'), {
            preserveScroll: true,
            onSuccess: () => {
                setPenaltyOpen(false);
                setPenaltyError(null);
                penaltyForm.reset();
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Konfigurasi Payroll" />

            <PageHeader
                title="Konfigurasi Payroll"
                subtitle="Nominal dan poin berlaku berdasarkan tanggal efektif."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Payroll' },
                    { label: 'Konfigurasi' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {configs.length} parameter
                        </span>
                        <span className="chip chip-neutral">
                            {penalties.length} aturan poin
                        </span>
                    </>
                }
            />

            <PageTabs
                ariaLabel="Tampilan payroll"
                tabs={[
                    {
                        label: 'Daftar Payroll',
                        href: route('payroll.index'),
                        active: false,
                    },
                    {
                        label: 'Parameter',
                        href: route('payroll.config', { tab: 'parameters' }),
                        active: activeTab === 'parameters',
                    },
                    {
                        label: 'Aturan Poin',
                        href: route('payroll.config', { tab: 'penalties' }),
                        active: activeTab === 'penalties',
                    },
                ]}
            />

            <div className="mb-5 overflow-x-auto pb-1">
                <KpiGrid>
                    <StatCard
                        label="Parameter"
                        value={<CountUp value={configs.length} />}
                        icon={Sliders}
                        tone="brand"
                    />
                    <StatCard
                        label="Aturan poin"
                        value={<CountUp value={penalties.length} />}
                        icon={AlertTriangle}
                        tone="info"
                    />
                    <StatCard
                        label="Memengaruhi tunjangan"
                        value={<CountUp value={affectsCount} />}
                        icon={AlertTriangle}
                        tone="warn"
                        hint={`${penalties.length - affectsCount} tidak memengaruhi`}
                    />
                    <StatCard
                        label="Tipe nilai"
                        value={
                            <CountUp
                                value={
                                    new Set(
                                        configs.map(
                                            (config) => config.value_type,
                                        ),
                                    ).size
                                }
                            />
                        }
                        icon={Sliders}
                        tone="violet"
                    />
                </KpiGrid>
            </div>

            <div className="flex flex-col gap-5">
                <div hidden={activeTab !== 'parameters'}>
                    <FilterCard
                        title="Filter Parameter"
                        description="Saring parameter payroll pada tab Parameter."
                        summary={`${filteredConfigs.length} dari ${configs.length} parameter`}
                        chips={parameterChips}
                        emptyText="Menampilkan seluruh parameter payroll."
                    >
                        <FilterBar
                            columns={2}
                            action={
                                <FilterReset
                                    onClick={resetParameterFilters}
                                    activeCount={parameterActiveFilters}
                                />
                            }
                        >
                            <TableSearch
                                value={query}
                                onChange={setQuery}
                                placeholder="Cari kunci atau deskripsi…"
                            />
                            <FilterSelect
                                label="Filter tipe nilai"
                                value={typeFilter}
                                onChange={setTypeFilter}
                                allLabel="Semua tipe"
                                options={[
                                    { value: 'MONEY', label: 'MONEY' },
                                    { value: 'PERCENT', label: 'PERCENT' },
                                    { value: 'INTEGER', label: 'INTEGER' },
                                    { value: 'DAYS', label: 'DAYS' },
                                ]}
                            />
                        </FilterBar>
                    </FilterCard>
                </div>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'parameters'}
                >
                    <SectionHeader
                        title="Parameter Payroll"
                        description="Nilai acuan tunjangan dan potongan."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {configs.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openConfigForm}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Parameter
                                </button>
                            </>
                        }
                    />

                    {filteredConfigs.length === 0 ? (
                        <EmptyState
                            icon={Sliders}
                            title="Belum ada parameter"
                            description="Tambahkan parameter pertama lewat tombol Tambah Parameter."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kunci</th>
                                        <th scope="col" className="text-right">
                                            Nilai
                                        </th>
                                        <th scope="col">Tipe</th>
                                        <th scope="col">Efektif</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {configPagination.paged.map((config) => (
                                        <tr key={config.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {config.config_key}
                                            </td>
                                            <td className="num whitespace-nowrap text-right">
                                                {configValue(config)}
                                            </td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {config.value_type}
                                                </span>
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {config.effective_date}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={configPagination.page}
                        pageCount={configPagination.pageCount}
                        total={configPagination.total}
                        perPage={configPagination.perPage}
                        start={configPagination.start}
                        onPageChange={configPagination.setPage}
                        onPerPageChange={configPagination.setPerPage}
                        label="parameter"
                    />
                </section>

                <div hidden={activeTab !== 'penalties'}>
                    <FilterCard
                        title="Filter Aturan Poin"
                        description="Saring aturan poin pada tab Aturan Poin."
                        summary={`${filteredPenalties.length} dari ${penalties.length} aturan poin`}
                        chips={penaltyChips}
                        emptyText="Menampilkan seluruh aturan poin."
                    >
                        <FilterBar
                            columns={2}
                            action={
                                <FilterReset
                                    onClick={resetPenaltyFilters}
                                    activeCount={penaltyActiveFilters}
                                />
                            }
                        >
                            <TableSearch
                                value={query}
                                onChange={setQuery}
                                placeholder="Cari kode atau nama aturan…"
                            />
                            <label className="flex items-center gap-2 px-2 text-xs">
                                <input
                                    type="checkbox"
                                    checked={affectsOnly}
                                    onChange={(event) =>
                                        setAffectsOnly(event.target.checked)
                                    }
                                />
                                Hanya memengaruhi tunjangan
                            </label>
                        </FilterBar>
                    </FilterCard>
                </div>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'penalties'}
                >
                    <SectionHeader
                        title="Aturan Poin"
                        description="Poin pelanggaran yang memengaruhi tunjangan."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {penalties.length} data
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-ink btn-sm"
                                    onClick={openPenaltyForm}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Aturan
                                </button>
                            </>
                        }
                    />

                    {filteredPenalties.length === 0 ? (
                        <EmptyState
                            icon={AlertTriangle}
                            title="Belum ada aturan poin"
                            description="Tambahkan aturan pertama lewat tombol Tambah Aturan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">Kode</th>
                                        <th scope="col">Nama</th>
                                        <th scope="col">Berlaku</th>
                                        <th scope="col">Poin</th>
                                        <th scope="col">Efektif</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {penaltyPagination.paged.map((penalty) => (
                                        <tr key={penalty.id}>
                                            <td className="num t-strong whitespace-nowrap font-semibold">
                                                {penalty.violation_code}
                                            </td>
                                            <td>{penalty.violation_name}</td>
                                            <td>
                                                <span className="chip chip-neutral">
                                                    {appliesToLabel(
                                                        penalty.applies_to,
                                                    )}
                                                </span>
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {number(penalty.point_value)}
                                            </td>
                                            <td className="num whitespace-nowrap">
                                                {penalty.effective_date}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <TablePagination
                        page={penaltyPagination.page}
                        pageCount={penaltyPagination.pageCount}
                        total={penaltyPagination.total}
                        perPage={penaltyPagination.perPage}
                        start={penaltyPagination.start}
                        onPageChange={penaltyPagination.setPage}
                        onPerPageChange={penaltyPagination.setPerPage}
                        label="aturan"
                    />
                </section>
            </div>

            <FormDialog
                open={configOpen}
                size="form"
                title="Form Parameter Payroll"
                description="Tetapkan nilai acuan tunjangan atau potongan beserta masa berlakunya."
                submitLabel="Simpan Parameter"
                processing={configForm.processing}
                onClose={closeConfigForm}
                onSubmit={submitConfig}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <Sliders className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Satuan Nilai
                            </span>
                            <span className="t-strong block text-xs font-bold">
                                {valueUnit}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span>
                        Parameter aktif: {configs.length} kunci · riwayat lama
                        tetap tersimpan
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={[
                            ...Object.values(configForm.errors),
                            ...(configError ? [configError] : []),
                        ]}
                        title="Parameter belum dapat disimpan"
                        description="Perbaiki isian bertanda di bawah, lalu simpan lagi."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Tiga langkah, selesai. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Pilih kunci & tipe nilai',
                                description:
                                    'Pakai kunci yang sudah dikenal agar perhitungan memakainya, atau tulis kunci baru.',
                            },
                            {
                                title: 'Isi nilai sesuai satuan',
                                description:
                                    'Rupiah tanpa titik, persen tanpa tanda %, atau jumlah hari.',
                            },
                            {
                                title: 'Tentukan tanggal efektif',
                                description:
                                    'Nilai berlaku untuk payroll dengan periode berakhir pada atau setelah tanggal ini.',
                            },
                        ]}
                        note="Model riwayat: nilai lama tidak dihapus. Kunci yang sama dengan tanggal efektif lebih baru menjadi versi terbaru, sedangkan tanggal efektif yang sama akan memperbarui baris tersebut."
                    />

                    <FormSection
                        step={1}
                        title="Kunci & Tipe Nilai"
                        description="Tentukan parameter mana yang diubah dan bagaimana nilainya dibaca sistem."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-7">
                                <Field
                                    label="Kunci parameter"
                                    htmlFor="config-key"
                                    required
                                    error={configForm.errors.config_key}
                                    hint="Pilih dari daftar kunci yang sudah ada. Kosongkan pilihan lalu tulis di kolom manual bila kunci belum pernah dipakai."
                                >
                                    <SearchableSelect
                                        id="config-key"
                                        value={
                                            configKeyIsKnown
                                                ? configForm.data.config_key
                                                : ''
                                        }
                                        onChange={(value) => {
                                            configForm.setData(
                                                'config_key',
                                                value,
                                            );
                                            setConfigError(null);
                                        }}
                                        options={configKeyOptions}
                                        placeholder="Pilih kunci parameter"
                                        searchPlaceholder="Cari kunci parameter…"
                                        emptyMessage="Kunci parameter tidak ditemukan"
                                        invalid={!!configForm.errors.config_key}
                                        describedBy={
                                            configForm.errors.config_key
                                                ? 'config-key-error'
                                                : undefined
                                        }
                                    />
                                    {!configKeyIsKnown && (
                                        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                            <span className="t-muted shrink-0 text-[10px] font-semibold uppercase tracking-wide">
                                                Manual
                                            </span>
                                            <input
                                                id="config-key-manual"
                                                className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-xs font-semibold outline-none placeholder:font-normal placeholder:text-[var(--text-3)]"
                                                style={{ boxShadow: 'none' }}
                                                placeholder="cth. attendance_allowance_daily"
                                                aria-label="Kunci parameter baru (tulis manual)"
                                                aria-invalid={
                                                    !!configForm.errors
                                                        .config_key
                                                }
                                                value={
                                                    configForm.data.config_key
                                                }
                                                onChange={(event) => {
                                                    configForm.setData(
                                                        'config_key',
                                                        event.target.value,
                                                    );
                                                    setConfigError(null);
                                                }}
                                            />
                                        </div>
                                    )}
                                </Field>
                                {knownConfig && (
                                    <p className="t-muted mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-[10px]">
                                        <span className="chip chip-neutral text-[9px]">
                                            Kunci dikenal
                                        </span>
                                        Versi terakhir{' '}
                                        <strong className="t-strong num">
                                            {configValue(knownConfig)}
                                        </strong>{' '}
                                        ({knownConfig.value_type}, efektif{' '}
                                        {knownConfig.effective_date}).
                                    </p>
                                )}
                            </div>

                            <div className="md:col-span-5">
                                <Field
                                    label="Tipe nilai"
                                    htmlFor="config-type"
                                    required
                                    error={configForm.errors.value_type}
                                    hint="Menentukan satuan dan cara nilai dibaca."
                                >
                                    <select
                                        id="config-type"
                                        className="select"
                                        value={configForm.data.value_type}
                                        onChange={(event) => {
                                            configForm.setData(
                                                'value_type',
                                                event.target.value,
                                            );
                                            setConfigError(null);
                                        }}
                                    >
                                        {VALUE_TYPE_OPTIONS.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Nilai & Satuan"
                        description="Isi angka sesuai satuan yang dipilih pada langkah sebelumnya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Nilai parameter"
                                    htmlFor="config-value"
                                    required
                                    error={configForm.errors.config_value}
                                    hint={
                                        VALUE_HINT[
                                            configForm.data.value_type
                                        ] ?? 'Isi angka sesuai tipe nilai.'
                                    }
                                >
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                        <input
                                            id="config-value"
                                            type="number"
                                            placeholder="cth. 15000"
                                            value={configForm.data.config_value}
                                            onChange={(event) => {
                                                configForm.setData(
                                                    'config_value',
                                                    event.target.value,
                                                );
                                                setConfigError(null);
                                            }}
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none placeholder:text-[var(--text-3)]"
                                        />
                                        <span className="chip chip-brand shrink-0 text-[10px]">
                                            {valueUnit}
                                        </span>
                                    </div>
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Pratinjau nilai
                                    </p>
                                    <p className="display num t-strong mt-1 text-lg font-bold">
                                        {configForm.data.config_value.trim() ===
                                        ''
                                            ? `— ${valueUnit}`
                                            : configForm.data.value_type ===
                                                'MONEY'
                                              ? rupiah(
                                                    Number(
                                                        configForm.data
                                                            .config_value,
                                                    ),
                                                )
                                              : `${number(Number(configForm.data.config_value))} ${valueUnit}`}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        Dipakai saat payroll dihitung untuk
                                        periode setelah tanggal efektif.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Masa Berlaku & Catatan"
                        description="Tentukan sejak kapan nilai ini dipakai dan jelaskan tujuannya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Tanggal efektif"
                                    required
                                    error={configForm.errors.effective_date}
                                    hint="Nilai lama otomatis tidak terpakai, tetapi tetap tersimpan sebagai riwayat."
                                >
                                    <DatePicker
                                        label="Tanggal efektif parameter"
                                        value={configForm.data.effective_date}
                                        onChange={(value) => {
                                            configForm.setData(
                                                'effective_date',
                                                value,
                                            );
                                            setConfigError(null);
                                        }}
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>
                            </div>
                            <div className="md:col-span-6">
                                <Field
                                    label="Deskripsi"
                                    htmlFor="config-description"
                                    optional
                                    error={configForm.errors.description}
                                    hint="Contoh: Tunjangan kehadiran harian. Membantu Admin lain mengenali parameter ini."
                                >
                                    <input
                                        id="config-description"
                                        className="input"
                                        placeholder="cth. Tunjangan kehadiran harian"
                                        value={configForm.data.description}
                                        onChange={(event) =>
                                            configForm.setData(
                                                'description',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </div>
                    </FormSection>
                </div>
            </FormDialog>

            <FormDialog
                open={penaltyOpen}
                size="form"
                title="Form Aturan Poin"
                description="Tetapkan pelanggaran, poinnya, dan sejak kapan aturan ini berlaku."
                submitLabel="Simpan Aturan"
                processing={penaltyForm.processing}
                onClose={closePenaltyForm}
                onSubmit={submitPenalty}
                headerExtra={
                    <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--brand-2)] to-[var(--brand)] text-white">
                            <AlertTriangle className="h-4 w-4" />
                        </span>
                        <span>
                            <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                                Poin
                            </span>
                            <span className="t-strong num block text-xs font-bold">
                                {penaltyForm.data.point_value.trim() === ''
                                    ? '—'
                                    : `${penaltyForm.data.point_value} poin`}
                            </span>
                        </span>
                    </div>
                }
                footerNote={
                    <span>
                        {penalties.length} aturan poin tercatat · aturan baru
                        tidak menghapus riwayat lama
                    </span>
                }
            >
                <div className="space-y-4 sm:space-y-5">
                    <FormErrorSummary
                        errors={[
                            ...Object.values(penaltyForm.errors),
                            ...(penaltyError ? [penaltyError] : []),
                        ]}
                        title="Aturan poin belum dapat disimpan"
                        description="Perbaiki isian bertanda di bawah, lalu simpan lagi."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Tiga langkah, selesai. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Isi kode & nama aturan',
                                description:
                                    'Kode dipakai mesin perhitungan denda, nama dipakai manusia saat membaca laporan.',
                            },
                            {
                                title: 'Tentukan kategori & poin',
                                description:
                                    'Poin dikalikan tarif denda per poin pada parameter payroll.',
                            },
                            {
                                title: 'Tentukan masa berlaku',
                                description:
                                    'Aturan berlaku untuk presensi pada atau setelah tanggal efektif.',
                            },
                        ]}
                        note="Model riwayat: kode yang sama dengan tanggal efektif lebih baru menjadi versi terbaru, sedangkan aturan lama tetap tersimpan. Draf payroll yang sudah dihitung perlu dihitung ulang agar memakai aturan baru."
                    />

                    <FormSection
                        step={1}
                        title="Identitas Aturan"
                        description="Beri kode singkat dan nama yang mudah dikenali."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-4">
                                <Field
                                    label="Kode pelanggaran"
                                    htmlFor="penalty-code"
                                    required
                                    error={penaltyForm.errors.violation_code}
                                    hint="Singkat dan unik, mis. TL1 atau ALPA."
                                >
                                    <input
                                        id="penalty-code"
                                        className="input num uppercase"
                                        placeholder="cth. TL1"
                                        value={penaltyForm.data.violation_code}
                                        onChange={(event) => {
                                            penaltyForm.setData(
                                                'violation_code',
                                                event.target.value,
                                            );
                                            setPenaltyError(null);
                                        }}
                                    />
                                </Field>
                            </div>
                            <div className="md:col-span-8">
                                <Field
                                    label="Nama aturan"
                                    htmlFor="penalty-name"
                                    required
                                    error={penaltyForm.errors.violation_name}
                                    hint="Contoh: Terlambat tingkat 1 (1–30 menit)."
                                >
                                    <input
                                        id="penalty-name"
                                        className="input"
                                        placeholder="cth. Terlambat tingkat 1"
                                        value={penaltyForm.data.violation_name}
                                        onChange={(event) => {
                                            penaltyForm.setData(
                                                'violation_name',
                                                event.target.value,
                                            );
                                            setPenaltyError(null);
                                        }}
                                    />
                                </Field>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Kategori & Poin"
                        description="Tentukan jenis pelanggaran dan bobot poinnya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Berlaku untuk"
                                    htmlFor="penalty-applies"
                                    required
                                    error={penaltyForm.errors.applies_to}
                                    hint="Menentukan jenis catatan presensi yang memakai aturan ini."
                                >
                                    <select
                                        id="penalty-applies"
                                        className="select"
                                        value={penaltyForm.data.applies_to}
                                        onChange={(event) => {
                                            penaltyForm.setData(
                                                'applies_to',
                                                event.target.value,
                                            );
                                            setPenaltyError(null);
                                        }}
                                    >
                                        {APPLIES_TO_OPTIONS.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label} ({option.value})
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                            </div>

                            <div className="md:col-span-6">
                                <Field
                                    label="Poin pelanggaran"
                                    htmlFor="penalty-point"
                                    required
                                    error={penaltyForm.errors.point_value}
                                    hint="Poin dikalikan tarif denda per poin. Contoh: 1 untuk telat ringan, 5 untuk alpa."
                                >
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                        <input
                                            id="penalty-point"
                                            type="number"
                                            step="0.01"
                                            min={0}
                                            placeholder="cth. 1"
                                            value={penaltyForm.data.point_value}
                                            onChange={(event) => {
                                                penaltyForm.setData(
                                                    'point_value',
                                                    event.target.value,
                                                );
                                                setPenaltyError(null);
                                            }}
                                            style={{ boxShadow: 'none' }}
                                            className="num min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-bold outline-none placeholder:text-[var(--text-3)]"
                                        />
                                        <span className="chip chip-brand shrink-0 text-[10px]">
                                            poin
                                        </span>
                                    </div>
                                </Field>
                            </div>

                            <div className="md:col-span-12">
                                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                    <label className="t-body flex items-start gap-2.5 text-xs">
                                        <input
                                            type="checkbox"
                                            className="mt-0.5"
                                            checked={
                                                penaltyForm.data
                                                    .affects_attendance_allowance
                                            }
                                            aria-invalid={
                                                !!penaltyForm.errors
                                                    .affects_attendance_allowance
                                            }
                                            onChange={(event) => {
                                                penaltyForm.setData(
                                                    'affects_attendance_allowance',
                                                    event.target.checked,
                                                );
                                                setPenaltyError(null);
                                            }}
                                        />
                                        <span>
                                            <span className="t-strong block font-semibold">
                                                Memengaruhi tunjangan kehadiran
                                            </span>
                                            <span className="t-muted mt-0.5 block text-[11px] leading-relaxed">
                                                Bila dicentang, pegawai yang
                                                terkena aturan ini kehilangan
                                                tunjangan kehadiran pada periode
                                                tersebut. Biarkan kosong bila
                                                hanya mengurangi poin denda.
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Masa Berlaku & Catatan"
                        description="Tentukan sejak kapan aturan dipakai dan jelaskan cakupannya."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-6">
                                <Field
                                    label="Tanggal efektif"
                                    required
                                    error={penaltyForm.errors.effective_date}
                                    hint="Aturan lama tetap tersimpan sebagai riwayat; aturan ini dipakai untuk tanggal setelahnya."
                                >
                                    <DatePicker
                                        label="Tanggal efektif aturan poin"
                                        value={penaltyForm.data.effective_date}
                                        onChange={(value) => {
                                            penaltyForm.setData(
                                                'effective_date',
                                                value,
                                            );
                                            setPenaltyError(null);
                                        }}
                                        fullWidth
                                        showLabel={false}
                                    />
                                </Field>
                            </div>
                            <div className="md:col-span-6">
                                <Field
                                    label="Deskripsi"
                                    htmlFor="penalty-description"
                                    optional
                                    error={penaltyForm.errors.description}
                                    hint="Contoh: Terlambat 1–30 menit."
                                >
                                    <input
                                        id="penalty-description"
                                        className="input"
                                        placeholder="cth. Terlambat 1–30 menit"
                                        value={penaltyForm.data.description}
                                        onChange={(event) =>
                                            penaltyForm.setData(
                                                'description',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </div>
                    </FormSection>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
