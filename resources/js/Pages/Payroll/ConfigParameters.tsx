import ActionMenu from '@/Components/ui/ActionMenu';
import ChartCard from '@/Components/ui/ChartCard';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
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
import { number, rupiah } from '@/lib/format';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Coins,
    Eye,
    Pencil,
    Percent,
    Plus,
    Sliders,
    Timer,
    Trash2,
    Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    ParameterDetailDrawer,
} from './Partials/PayrollConfigDetailDrawers';
import PayrollPageTabs from './Partials/PayrollPageTabs';
import {
    CONFIG_META,
    VALUE_HINT,
    VALUE_TYPE_OPTIONS,
    VALUE_UNIT,
    configMeta,
    displayConfigValue,
    displayValueType,
    humanizeKey,
    type Config,
} from './Partials/payrollConfigMeta';

export default function PayrollConfigParameters({
    configs,
}: {
    configs: Config[];
}) {
    const [configOpen, setConfigOpen] = useState(false);
    const [editing, setEditing] = useState<Config | null>(null);
    const [configError, setConfigError] = useState<string | null>(null);
    const [detail, setDetail] = useState<Config | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Config | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [knownOnly, setKnownOnly] = useState(false);

    const debouncedQuery = useDebouncedValue(query);
    const filteredConfigs = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return configs.filter((config) => {
            if (
                needle &&
                ![config.config_key, config.description, configMeta(config).label]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (
                typeFilter &&
                displayValueType(config.value_type) !== typeFilter
            ) {
                return false;
            }
            if (knownOnly && !CONFIG_META[config.config_key]) return false;

            return true;
        });
    }, [configs, debouncedQuery, typeFilter, knownOnly]);
    const configPagination = usePagination(filteredConfigs);
    const configByKey = useMemo(
        () => new Map(configs.map((config) => [config.config_key, config])),
        [configs],
    );
    const numericConfig = (key: string, fallback: number) =>
        Number(configByKey.get(key)?.config_value ?? fallback);
    const overtimeRate = numericConfig('overtime_rate_per_hour', 10000);
    const allowanceDaily = numericConfig('attendance_allowance_daily', 10000);
    const penaltyRate = numericConfig('penalty_rupiah_per_point', 10000);
    const ceilingPercent = numericConfig('deduction_ceiling_percent', 50);
    const absenceDivisor = numericConfig('absence_divisor_days', 26);
    const sickDaysPerPenalty = numericConfig('sick_days_per_penalty', 3);

    const parameterChips: FilterChip[] = [];
    if (query.trim()) {
        parameterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (typeFilter) {
        parameterChips.push({
            key: 'type',
            label: `Tipe: ${typeFilter}`,
            tone: 'info',
            onClear: () => setTypeFilter(''),
        });
    }
    if (knownOnly) {
        parameterChips.push({
            key: 'known-only',
            label: 'Hanya kunci dikenal',
            tone: 'brand',
            onClear: () => setKnownOnly(false),
        });
    }

    const resetAdvancedFilters = () => setTypeFilter('');
    const resetFilters = () => {
        setQuery('');
        setTypeFilter('');
        setKnownOnly(false);
    };

    const configForm = useForm({
        config_key: 'attendance_allowance_daily',
        config_value: '',
        value_type: 'MONEY',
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
                const meta = latest ? configMeta(latest) : null;
                const typeLabel =
                    VALUE_TYPE_OPTIONS.find(
                        (option) => option.value === latest?.value_type,
                    )?.label ?? 'Kunci dikenal';

                return {
                    value: key,
                    label: `${meta?.label ?? humanizeKey(key)} (${key})`,
                    description: latest
                        ? `${displayConfigValue(latest)} · efektif ${latest.effective_date}`
                        : 'Belum ada nilai tersimpan',
                    meta: latest?.value_type,
                    group: typeLabel,
                };
            }),
        [configs, knownConfigKeys],
    );
    const valueUnit = VALUE_UNIT[configForm.data.value_type] ?? 'nilai';
    const selectedConfigMeta = useMemo(() => {
        const key = configForm.data.config_key.trim();
        if (!key) return null;

        const latest = configs.find((config) => config.config_key === key);

        return CONFIG_META[key] ?? (latest ? configMeta(latest) : null);
    }, [configForm.data.config_key, configs]);

    const closeConfigForm = () => {
        if (configForm.processing) return;

        setConfigOpen(false);
        setEditing(null);
        setConfigError(null);
        configForm.reset();
    };

    const openConfigForm = () => {
        setEditing(null);
        configForm.reset();
        configForm.setData('effective_date', today());
        setConfigError(null);
        setConfigOpen(true);
    };

    const openEditConfig = (config: Config) => {
        setDetail(null);
        setEditing(config);
        setConfigError(null);
        configForm.clearErrors();
        configForm.setData({
            config_key: config.config_key,
            config_value: String(config.config_value),
            value_type: displayValueType(config.value_type),
            effective_date: config.effective_date,
            description: config.description ?? '',
        });
        setConfigOpen(true);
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
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setConfigOpen(false);
                setEditing(null);
                setConfigError(null);
                configForm.reset();
            },
        };

        if (editing) {
            configForm.put(
                route('payroll.config.update', editing.id),
                options,
            );
        } else {
            configForm.post(route('payroll.config.store'), options);
        }
    };

    const deleteConfig = () => {
        if (!deleteTarget) return;
        const targetId = deleteTarget.id;
        router.delete(route('payroll.config.destroy', targetId), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onSuccess: () =>
                setDetail((current) =>
                    current?.id === targetId ? null : current,
                ),
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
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

    return (
        <AuthenticatedLayout>
            <Head title="Parameter Payroll" />

            <PageHeader
                title="Parameter Payroll"
                subtitle="Tarif tunjangan, lembur, denda poin, plafon potongan, dan aturan yang dipakai saat payroll dihitung."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Payroll', href: route('payroll.index') },
                    { label: 'Parameter' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {configs.length} parameter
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

            <PayrollPageTabs active="parameters" />

            <div className="mt-5 flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Tarif lembur / jam"
                        value={rupiah(overtimeRate)}
                        icon={Timer}
                        tone="violet"
                        hint="flat per jam lembur tercatat"
                    />
                    <StatCard
                        label="Tunjangan hadir"
                        value={rupiah(allowanceDaily)}
                        icon={Coins}
                        tone="ok"
                        hint="per hari hadir"
                    />
                    <StatCard
                        label="Denda per poin"
                        value={rupiah(penaltyRate)}
                        icon={AlertTriangle}
                        tone="warn"
                        hint="poin × tarif denda"
                    />
                    <StatCard
                        label="Plafon potongan"
                        value={`${number(ceilingPercent)}%`}
                        icon={Percent}
                        tone="info"
                        hint="maksimal dari gaji bruto"
                    />
                </KpiGrid>

                <ChartCard
                    title="Cara Perhitungan Payroll"
                    description="Ringkasan rumus yang dipakai payroll. Tarif di atas mengikuti nilai terbaru sesuai tanggal efektif."
                >
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {[
                            {
                                title: 'Gaji pokok',
                                icon: Wallet,
                                description:
                                    'BULANAN: gaji bulanan. HARIAN: tarif harian × hari hadir. BORONGAN: hasil borongan dari SPK.',
                                formula: 'sesuai skema bayar pegawai',
                            },
                            {
                                title: 'Tunjangan kehadiran',
                                icon: Coins,
                                description:
                                    'Dibayarkan per hari hadir. Hangus seluruhnya bila ada pelanggaran yang ditandai memengaruhi tunjangan kehadiran.',
                                formula: 'hari hadir × tunjangan per hari',
                            },
                            {
                                title: 'Lembur',
                                icon: Timer,
                                description:
                                    'Setiap jam lembur yang tercatat di presensi dibayar dengan tarif flat yang sama. Skema BORONGAN tidak mendapat lembur.',
                                formula: `jam lembur × ${rupiah(overtimeRate)}`,
                            },
                            {
                                title: 'Potongan absen',
                                icon: AlertTriangle,
                                description: `ALPA dan IZIN dihitung 1 hari absen. ${number(sickDaysPerPenalty)} hari sakit berturut-turut dihitung 1 hari potongan.`,
                                formula: `hari absen × (gaji pokok ÷ ${number(absenceDivisor)} + tunjangan harian)`,
                            },
                            {
                                title: 'Denda poin',
                                icon: AlertTriangle,
                                description:
                                    'Total poin pelanggaran presensi dikalikan tarif denda per poin, lalu dibatasi plafon potongan.',
                                formula: `total poin × ${rupiah(penaltyRate)}`,
                            },
                            {
                                title: 'Plafon & kasbon',
                                icon: Percent,
                                description:
                                    'Total potongan absen, denda poin, dan kasbon tidak melebihi plafon persen dari gaji bruto. Sisa kasbon dibawa ke periode berikutnya.',
                                formula: `maksimal ${number(ceilingPercent)}% dari gaji bruto`,
                            },
                        ].map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.title}
                                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand)]">
                                            <Icon className="h-3.5 w-3.5" />
                                        </span>
                                        <p className="t-strong text-xs font-bold">
                                            {item.title}
                                        </p>
                                    </div>
                                    <p className="t-muted mt-1.5 text-[11px] leading-relaxed">
                                        {item.description}
                                    </p>
                                    <p className="t-body mt-1.5 font-mono text-[10px] font-semibold">
                                        {item.formula}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </ChartCard>

                <FilterCard
                    title="Filter Parameter"
                    description="Saring parameter payroll berdasarkan kunci, deskripsi, tipe nilai, atau kunci dikenal."
                    summary={`${filteredConfigs.length} dari ${configs.length} parameter`}
                    chips={parameterChips}
                    emptyText="Menampilkan seluruh parameter payroll."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari kunci atau deskripsi…"
                            label="Cari parameter payroll"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya kunci dikenal"
                            checked={knownOnly}
                            onChange={setKnownOnly}
                        />
                    }
                    advancedActiveCount={typeFilter ? 1 : 0}
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <FilterSelect
                            label="Tipe nilai"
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
                    }
                />

                <TableCard
                    title="Parameter Payroll"
                    description={`${filteredConfigs.length} dari ${configs.length} parameter`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail parameter."
                    footer={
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
                    }
                >
                    {filteredConfigs.length === 0 ? (
                        <EmptyState
                            icon={Sliders}
                            title="Belum ada parameter"
                            description="Tambahkan parameter pertama lewat tombol Tambah Parameter."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Parameter</th>
                                        <th scope="col" className="text-right">
                                            Nilai aktif
                                        </th>
                                        <th scope="col">Tipe</th>
                                        <th scope="col">Efektif</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {configPagination.paged.map((config) => {
                                        const meta = configMeta(config);

                                        return (
                                            <tr
                                                key={config.id}
                                                onClick={() =>
                                                    setDetail(config)
                                                }
                                                className={`cursor-pointer ${
                                                    isRowSelected(config.id)
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td>
                                                    <div className="flex items-start gap-2.5">
                                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                            <Sliders className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="t-strong block font-semibold">
                                                                {meta.label}
                                                            </span>
                                                            <span className="t-muted num block font-mono text-[11px]">
                                                                {
                                                                    config.config_key
                                                                }
                                                            </span>
                                                            <span className="t-muted mt-0.5 block max-w-md text-[11px] leading-relaxed">
                                                                {
                                                                    meta.description
                                                                }
                                                            </span>
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {displayConfigValue(config)}
                                                </td>
                                                <td>
                                                    <span className="chip chip-neutral">
                                                        {displayValueType(
                                                            config.value_type,
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="num t-muted whitespace-nowrap">
                                                    {config.effective_date}
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi parameter ${config.config_key}`}
                                                        headerMeta={displayValueType(
                                                            config.value_type,
                                                        )}
                                                        onOpenChange={menuOpenChange(
                                                            config.id,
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
                                                                        config,
                                                                    ),
                                                            },
                                                            {
                                                                key: 'edit',
                                                                label: 'Ubah parameter',
                                                                icon: (
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                onClick: () =>
                                                                    openEditConfig(
                                                                        config,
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
                                                                dividerBefore:
                                                                    true,
                                                                onClick: () =>
                                                                    setDeleteTarget(
                                                                        config,
                                                                    ),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </TableCard>
            </div>

            {detail && (
                <ParameterDetailDrawer
                    config={detail}
                    onClose={() => setDetail(null)}
                    onEdit={(config) => openEditConfig(config)}
                />
            )}

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Hapus versi parameter ini?"
                description={
                    deleteTarget
                        ? `Versi ${configMeta(deleteTarget).label} (${deleteTarget.config_key}) efektif ${deleteTarget.effective_date} akan dihapus. Versi sebelumnya (bila ada) dapat kembali menjadi nilai aktif.`
                        : undefined
                }
                confirmLabel="Hapus Parameter"
                tone="danger"
                processing={deleting}
                onConfirm={deleteConfig}
                onClose={() => {
                    if (!deleting) setDeleteTarget(null);
                }}
            />

            <FormDialog
                open={configOpen}
                size="form"
                title={
                    editing
                        ? 'Form Ubah Parameter Payroll'
                        : 'Form Parameter Payroll'
                }
                description="Tetapkan nilai acuan tunjangan atau potongan beserta masa berlakunya."
                submitLabel={
                    editing ? 'Simpan Perubahan' : 'Simpan Parameter'
                }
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
                        note="Model riwayat: nilai lama tidak dihapus. Kunci yang sama dengan tanggal efektif lebih baru menjadi versi terbaru."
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
                                            const latest = configs.find(
                                                (config) =>
                                                    config.config_key === value,
                                            );
                                            const meta = latest
                                                ? configMeta(latest)
                                                : null;

                                            configForm.setData({
                                                ...configForm.data,
                                                config_key: value,
                                                value_type: latest
                                                    ? displayValueType(
                                                          latest.value_type,
                                                      )
                                                    : configForm.data
                                                          .value_type,
                                                description: latest
                                                    ? (CONFIG_META[value]
                                                          ?.description ??
                                                      meta?.description ??
                                                      latest.description ??
                                                      '')
                                                    : configForm.data
                                                          .description,
                                            });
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
                                            {displayConfigValue(knownConfig)}
                                        </strong>{' '}
                                        (
                                        {displayValueType(
                                            knownConfig.value_type,
                                        )}
                                        , efektif {knownConfig.effective_date}
                                        ).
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

                        {selectedConfigMeta && (
                            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                                <p className="t-strong text-xs font-bold">
                                    {selectedConfigMeta.label}
                                </p>
                                <p className="t-muted mt-1 text-[11px] leading-relaxed">
                                    {selectedConfigMeta.description}
                                </p>
                                <p className="t-body mt-1.5 font-mono text-[10px] font-semibold">
                                    {selectedConfigMeta.formula}
                                </p>
                            </div>
                        )}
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
        </AuthenticatedLayout>
    );
}
