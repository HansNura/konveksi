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

type FormErrors = Record<string, string | undefined>;

const CONFIG_FIELDS = [
    'config_key',
    'config_value',
    'value_type',
    'effective_date',
    'description',
];
// `affects_attendance_allowance` tidak didaftarkan agar errornya tetap tampil
// di banner (checkbox tidak punya slot pesan sendiri).
const PENALTY_FIELDS = [
    'violation_code',
    'violation_name',
    'applies_to',
    'point_value',
    'effective_date',
    'description',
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
    const [penaltyOpen, setPenaltyOpen] = useState(false);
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

    const closeConfigForm = () => {
        setConfigOpen(false);
        configForm.reset();
    };

    const closePenaltyForm = () => {
        setPenaltyOpen(false);
        penaltyForm.reset();
    };

    const openConfigForm = () => {
        configForm.reset();
        setConfigOpen(true);
    };

    const openPenaltyForm = () => {
        penaltyForm.reset();
        setPenaltyOpen(true);
    };

    const submitConfig = (event: FormEvent) => {
        event.preventDefault();
        configForm.post(route('payroll.config.store'), {
            onSuccess: () => {
                setConfigOpen(false);
                configForm.reset();
            },
        });
    };

    const submitPenalty = (event: FormEvent) => {
        event.preventDefault();
        penaltyForm.post(route('payroll.config.penalty'), {
            onSuccess: () => {
                setPenaltyOpen(false);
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
                title="Tambah Parameter"
                description="Nilai baru berlaku sejak tanggal efektif."
                submitLabel="Simpan Parameter"
                processing={configForm.processing}
                onClose={closeConfigForm}
                onSubmit={submitConfig}
            >
                <UnseenErrors errors={configForm.errors} seen={CONFIG_FIELDS} />
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kunci parameter"
                        htmlFor="config-key"
                        error={configForm.errors.config_key}
                    >
                        <input
                            id="config-key"
                            className="input"
                            placeholder="cth. attendance_allowance_daily"
                            value={configForm.data.config_key}
                            onChange={(e) =>
                                configForm.setData('config_key', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nilai"
                        htmlFor="config-value"
                        error={configForm.errors.config_value}
                    >
                        <input
                            id="config-value"
                            className="input"
                            type="number"
                            placeholder="cth. 15000"
                            value={configForm.data.config_value}
                            onChange={(e) =>
                                configForm.setData(
                                    'config_value',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Tipe nilai"
                        htmlFor="config-type"
                        error={configForm.errors.value_type}
                    >
                        <select
                            id="config-type"
                            className="select"
                            value={configForm.data.value_type}
                            onChange={(e) =>
                                configForm.setData('value_type', e.target.value)
                            }
                        >
                            <option value="MONEY">MONEY</option>
                            <option value="PERCENT">PERCENT</option>
                            <option value="INTEGER">INTEGER</option>
                            <option value="DAYS">DAYS</option>
                        </select>
                    </Field>
                    <Field
                        label="Tanggal efektif"
                        error={configForm.errors.effective_date}
                    >
                        <DatePicker
                            label="Tanggal efektif parameter"
                            value={configForm.data.effective_date}
                            onChange={(value) =>
                                configForm.setData('effective_date', value)
                            }
                            fullWidth
                            showLabel={false}
                        />
                    </Field>
                    <Field
                        label="Deskripsi"
                        htmlFor="config-description"
                        className="sm:col-span-2"
                        error={configForm.errors.description}
                    >
                        <input
                            id="config-description"
                            className="input"
                            placeholder="cth. Tunjangan kehadiran harian"
                            value={configForm.data.description}
                            onChange={(e) =>
                                configForm.setData(
                                    'description',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                </div>
            </FormDialog>

            <FormDialog
                open={penaltyOpen}
                title="Tambah Aturan Poin"
                description="Berlaku sejak tanggal efektif terpilih."
                submitLabel="Simpan Aturan"
                processing={penaltyForm.processing}
                onClose={closePenaltyForm}
                onSubmit={submitPenalty}
            >
                <UnseenErrors
                    errors={penaltyForm.errors}
                    seen={PENALTY_FIELDS}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Kode pelanggaran"
                        htmlFor="penalty-code"
                        error={penaltyForm.errors.violation_code}
                    >
                        <input
                            id="penalty-code"
                            className="input"
                            placeholder="cth. TL1"
                            value={penaltyForm.data.violation_code}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'violation_code',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Nama aturan"
                        htmlFor="penalty-name"
                        error={penaltyForm.errors.violation_name}
                    >
                        <input
                            id="penalty-name"
                            className="input"
                            placeholder="cth. Terlambat tingkat 1"
                            value={penaltyForm.data.violation_name}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'violation_name',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Berlaku untuk"
                        htmlFor="penalty-applies"
                        error={penaltyForm.errors.applies_to}
                    >
                        <input
                            id="penalty-applies"
                            className="input"
                            placeholder="cth. KETERLAMBATAN"
                            value={penaltyForm.data.applies_to}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'applies_to',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Poin"
                        htmlFor="penalty-point"
                        error={penaltyForm.errors.point_value}
                    >
                        <input
                            id="penalty-point"
                            className="input"
                            type="number"
                            step="0.01"
                            placeholder="cth. 1"
                            value={penaltyForm.data.point_value}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'point_value',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <Field
                        label="Tanggal efektif"
                        error={penaltyForm.errors.effective_date}
                    >
                        <DatePicker
                            label="Tanggal efektif aturan poin"
                            value={penaltyForm.data.effective_date}
                            onChange={(value) =>
                                penaltyForm.setData('effective_date', value)
                            }
                            fullWidth
                            showLabel={false}
                        />
                    </Field>
                    <Field
                        label="Deskripsi"
                        htmlFor="penalty-description"
                        error={penaltyForm.errors.description}
                    >
                        <input
                            id="penalty-description"
                            className="input"
                            placeholder="cth. Terlambat 1–30 menit"
                            value={penaltyForm.data.description}
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'description',
                                    e.target.value,
                                )
                            }
                        />
                    </Field>
                    <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={
                                penaltyForm.data.affects_attendance_allowance
                            }
                            aria-invalid={
                                !!penaltyForm.errors
                                    .affects_attendance_allowance
                            }
                            onChange={(e) =>
                                penaltyForm.setData(
                                    'affects_attendance_allowance',
                                    e.target.checked,
                                )
                            }
                        />
                        Memengaruhi tunjangan kehadiran
                    </label>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
