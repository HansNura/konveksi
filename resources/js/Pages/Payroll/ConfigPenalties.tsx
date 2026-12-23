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
    CheckCircle2,
    Coins,
    Eye,
    Pencil,
    Plus,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
    PenaltyDetailDrawer,
} from './Partials/PayrollConfigDetailDrawers';
import PayrollPageTabs from './Partials/PayrollPageTabs';
import {
    APPLIES_TO_OPTIONS,
    appliesToLabel,
    type Penalty,
} from './Partials/payrollConfigMeta';

export default function PayrollConfigPenalties({
    penalties,
    penaltyRate,
}: {
    penalties: Penalty[];
    penaltyRate: number;
}) {
    const [penaltyOpen, setPenaltyOpen] = useState(false);
    const [editing, setEditing] = useState<Penalty | null>(null);
    const [penaltyError, setPenaltyError] = useState<string | null>(null);
    const [detail, setDetail] = useState<Penalty | null>(null);
    const [openRowId, setOpenRowId] = useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Penalty | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [query, setQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [pointFilter, setPointFilter] = useState('');
    const [affectsOnly, setAffectsOnly] = useState(false);

    const debouncedQuery = useDebouncedValue(query);
    const filteredPenalties = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return penalties.filter((penalty) => {
            if (
                needle &&
                ![
                    penalty.violation_code,
                    penalty.violation_name,
                    penalty.description,
                ]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (categoryFilter && penalty.applies_to !== categoryFilter) {
                return false;
            }
            if (affectsOnly && !penalty.affects_attendance_allowance) {
                return false;
            }
            if (
                pointFilter === 'LTE1' &&
                Number(penalty.point_value) > 1
            ) {
                return false;
            }
            if (
                pointFilter === 'GT1' &&
                Number(penalty.point_value) <= 1
            ) {
                return false;
            }

            return true;
        });
    }, [penalties, debouncedQuery, categoryFilter, pointFilter, affectsOnly]);
    const penaltyPagination = usePagination(filteredPenalties);
    const affectsCount = penalties.filter(
        (penalty) => penalty.affects_attendance_allowance,
    ).length;
    const onlyFineCount = penalties.length - affectsCount;
    const totalPoints = penalties.reduce(
        (total, penalty) => total + Number(penalty.point_value),
        0,
    );

    const penaltyChips: FilterChip[] = [];
    if (query.trim()) {
        penaltyChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            tone: 'neutral',
            onClear: () => setQuery(''),
        });
    }
    if (categoryFilter) {
        penaltyChips.push({
            key: 'category',
            label: `Kategori: ${appliesToLabel(categoryFilter)}`,
            tone: 'info',
            onClear: () => setCategoryFilter(''),
        });
    }
    if (pointFilter) {
        penaltyChips.push({
            key: 'point',
            label:
                pointFilter === 'LTE1'
                    ? 'Poin ≤ 1'
                    : 'Poin > 1',
            tone: 'violet',
            onClear: () => setPointFilter(''),
        });
    }
    if (affectsOnly) {
        penaltyChips.push({
            key: 'affects',
            label: 'Memengaruhi tunjangan',
            tone: 'brand',
            onClear: () => setAffectsOnly(false),
        });
    }

    const resetAdvancedFilters = () => {
        setCategoryFilter('');
        setPointFilter('');
    };
    const resetFilters = () => {
        setQuery('');
        setCategoryFilter('');
        setPointFilter('');
        setAffectsOnly(false);
    };

    const penaltyForm = useForm({
        violation_code: 'TL1',
        violation_name: '',
        applies_to: 'KETERLAMBATAN',
        point_value: '1',
        affects_attendance_allowance: false,
        effective_date: today(),
        description: '',
    });

    const penaltyPreviewPoints = Number(penaltyForm.data.point_value);
    const penaltyPreviewValid =
        penaltyForm.data.point_value.trim() !== '' &&
        Number.isFinite(penaltyPreviewPoints) &&
        penaltyPreviewPoints >= 0;
    const knownCodes = useMemo(
        () => [...new Set(penalties.map((penalty) => penalty.violation_code))],
        [penalties],
    );

    const closePenaltyForm = () => {
        if (penaltyForm.processing) return;

        setPenaltyOpen(false);
        setEditing(null);
        setPenaltyError(null);
        penaltyForm.reset();
    };

    const openPenaltyForm = () => {
        setEditing(null);
        penaltyForm.reset();
        penaltyForm.setData({
            violation_code: knownCodes[0] ?? 'TL1',
            violation_name: '',
            applies_to: 'KETERLAMBATAN',
            point_value: '1',
            affects_attendance_allowance: false,
            effective_date: today(),
            description: '',
        });
        setPenaltyError(null);
        setPenaltyOpen(true);
    };

    const openEditPenalty = (penalty: Penalty) => {
        setDetail(null);
        setEditing(penalty);
        setPenaltyError(null);
        penaltyForm.clearErrors();
        penaltyForm.setData({
            violation_code: penalty.violation_code,
            violation_name: penalty.violation_name,
            applies_to: penalty.applies_to,
            point_value: String(penalty.point_value),
            affects_attendance_allowance:
                penalty.affects_attendance_allowance,
            effective_date: penalty.effective_date,
            description: penalty.description ?? '',
        });
        setPenaltyOpen(true);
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
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setPenaltyOpen(false);
                setEditing(null);
                setPenaltyError(null);
                penaltyForm.reset();
            },
        };

        if (editing) {
            penaltyForm.put(
                route('payroll.config.penalties.update', editing.id),
                options,
            );
        } else {
            penaltyForm.post(route('payroll.config.penalty'), options);
        }
    };

    const deletePenalty = () => {
        if (!deleteTarget) return;
        const targetId = deleteTarget.id;
        router.delete(
            route('payroll.config.penalties.destroy', targetId),
            {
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
            },
        );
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
            <Head title="Aturan Poin Payroll" />

            <PageHeader
                title="Aturan Poin"
                subtitle="Poin pelanggaran presensi, denda rupiah, dan efeknya ke tunjangan kehadiran."
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Payroll', href: route('payroll.index') },
                    { label: 'Aturan Poin' },
                ]}
                actions={
                    <>
                        <span className="chip chip-brand">
                            {penalties.length} aturan poin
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

            <PayrollPageTabs active="penalties" />

            <div className="mt-5 flex flex-col gap-5">
                <KpiGrid>
                    <StatCard
                        label="Total aturan poin"
                        value={number(penalties.length)}
                        icon={AlertTriangle}
                        tone="brand"
                        hint={`${number(totalPoints)} total poin`}
                    />
                    <StatCard
                        label="Hanguskan tunjangan"
                        value={number(affectsCount)}
                        icon={ShieldAlert}
                        tone="warn"
                        hint="aturan memengaruhi tunjangan"
                    />
                    <StatCard
                        label="Hanya denda"
                        value={number(onlyFineCount)}
                        icon={CheckCircle2}
                        tone="ok"
                        hint="tidak menghanguskan tunjangan"
                    />
                    <StatCard
                        label="Tarif denda per poin"
                        value={rupiah(penaltyRate)}
                        icon={Coins}
                        tone="info"
                        hint="diambil dari parameter payroll"
                    />
                </KpiGrid>

                <ChartCard
                    title="Cara Kerja Aturan Poin"
                    description="Setiap pelanggaran presensi menambah poin. Nilai poin dan efeknya mengikuti tanggal efektif aturan."
                >
                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                            <p className="t-strong text-xs font-bold">
                                Poin → denda rupiah
                            </p>
                            <p className="t-muted mt-1.5 text-[11px] leading-relaxed">
                                Setiap poin dikali tarif denda saat ini,{' '}
                                <strong className="t-body">
                                    {rupiah(penaltyRate)} / poin
                                </strong>
                                . Contoh: 5 poin = {rupiah(5 * penaltyRate)}.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                            <p className="t-strong text-xs font-bold">
                                Hanguskan tunjangan
                            </p>
                            <p className="t-muted mt-1.5 text-[11px] leading-relaxed">
                                Bila aturan ditandai memengaruhi tunjangan,
                                tunjangan kehadiran periode tersebut menjadi{' '}
                                {rupiah(0)}, bukan hanya denda poin.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                            <p className="t-strong text-xs font-bold">
                                Plafon potongan
                            </p>
                            <p className="t-muted mt-1.5 text-[11px] leading-relaxed">
                                Total potongan absen, denda, dan kasbon dibatasi
                                plafon persen dari gaji bruto agar upah bersih
                                tidak minus.
                            </p>
                        </div>
                    </div>
                </ChartCard>

                <FilterCard
                    title="Filter Aturan Poin"
                    description="Saring aturan poin berdasarkan kode, nama, kategori, besaran poin, atau efek tunjangan."
                    summary={`${filteredPenalties.length} dari ${penalties.length} aturan poin`}
                    chips={penaltyChips}
                    emptyText="Menampilkan seluruh aturan poin."
                    search={
                        <TableSearch
                            value={query}
                            onChange={setQuery}
                            placeholder="Cari kode atau nama aturan…"
                            label="Cari aturan poin"
                        />
                    }
                    quick={
                        <FilterCheck
                            label="Hanya memengaruhi tunjangan"
                            checked={affectsOnly}
                            onChange={setAffectsOnly}
                        />
                    }
                    advancedActiveCount={
                        (categoryFilter ? 1 : 0) + (pointFilter ? 1 : 0)
                    }
                    onClearAdvanced={resetAdvancedFilters}
                    onReset={resetFilters}
                    advanced={
                        <>
                            <FilterSelect
                                label="Kategori"
                                value={categoryFilter}
                                onChange={setCategoryFilter}
                                allLabel="Semua kategori"
                                options={APPLIES_TO_OPTIONS}
                            />
                            <FilterSelect
                                label="Besaran poin"
                                value={pointFilter}
                                onChange={setPointFilter}
                                allLabel="Semua besaran"
                                options={[
                                    { value: 'LTE1', label: 'Poin ≤ 1' },
                                    { value: 'GT1', label: 'Poin > 1' },
                                ]}
                            />
                        </>
                    }
                />

                <TableCard
                    title="Aturan Poin"
                    description={`${filteredPenalties.length} dari ${penalties.length} aturan poin`}
                    hint="Klik baris atau ikon ⋯ di kolom Aksi untuk membuka drawer detail aturan poin."
                    footer={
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
                    }
                >
                    {filteredPenalties.length === 0 ? (
                        <EmptyState
                            icon={AlertTriangle}
                            title="Belum ada aturan poin"
                            description="Tambahkan aturan pertama lewat tombol Tambah Aturan."
                        />
                    ) : (
                        <div className="table-wrap">
                            <table className="data table-refined">
                                <thead>
                                    <tr>
                                        <th scope="col">Aturan</th>
                                        <th scope="col" className="text-right">
                                            Poin
                                        </th>
                                        <th scope="col" className="text-right">
                                            Denda
                                        </th>
                                        <th scope="col">Efek tunjangan</th>
                                        <th scope="col">Efektif</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {penaltyPagination.paged.map((penalty) => {
                                        const amount =
                                            Number(penalty.point_value) *
                                            penaltyRate;

                                        return (
                                            <tr
                                                key={penalty.id}
                                                onClick={() =>
                                                    setDetail(penalty)
                                                }
                                                className={`cursor-pointer ${
                                                    isRowSelected(penalty.id)
                                                        ? 'is-selected'
                                                        : ''
                                                }`}
                                            >
                                                <td>
                                                    <div className="flex items-start gap-2.5">
                                                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                                            <AlertTriangle className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="num t-strong block font-semibold">
                                                                {
                                                                    penalty.violation_code
                                                                }
                                                            </span>
                                                            <span className="t-body block">
                                                                {
                                                                    penalty.violation_name
                                                                }
                                                            </span>
                                                            <span className="t-muted mt-0.5 block text-[11px]">
                                                                {appliesToLabel(
                                                                    penalty.applies_to,
                                                                )}
                                                                {penalty.description
                                                                    ? ` · ${penalty.description}`
                                                                    : ''}
                                                            </span>
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="num t-strong whitespace-nowrap text-right font-semibold">
                                                    {number(
                                                        penalty.point_value,
                                                    )}
                                                </td>
                                                <td className="num whitespace-nowrap text-right">
                                                    {rupiah(amount)}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`chip ${
                                                            penalty.affects_attendance_allowance
                                                                ? 'chip-warn'
                                                                : 'chip-neutral'
                                                        }`}
                                                    >
                                                        {penalty.affects_attendance_allowance
                                                            ? 'Hanguskan tunjangan'
                                                            : 'Hanya denda'}
                                                    </span>
                                                </td>
                                                <td className="num t-muted whitespace-nowrap">
                                                    {penalty.effective_date}
                                                </td>
                                                <td
                                                    className="text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <ActionMenu
                                                        ariaLabel={`Aksi aturan poin ${penalty.violation_code}`}
                                                        headerMeta={penalty.violation_code}
                                                        onOpenChange={menuOpenChange(
                                                            penalty.id,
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
                                                                        penalty,
                                                                    ),
                                                            },
                                                            {
                                                                key: 'edit',
                                                                label: 'Ubah aturan',
                                                                icon: (
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                ),
                                                                iconClass:
                                                                    'bg-[var(--brand-soft)] text-[var(--brand)]',
                                                                onClick: () =>
                                                                    openEditPenalty(
                                                                        penalty,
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
                                                                        penalty,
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
                <PenaltyDetailDrawer
                    penalty={detail}
                    penaltyRate={penaltyRate}
                    onClose={() => setDetail(null)}
                    onEdit={(penalty) => openEditPenalty(penalty)}
                />
            )}

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Hapus aturan poin ini?"
                description={
                    deleteTarget
                        ? `Aturan ${deleteTarget.violation_code} · ${deleteTarget.violation_name} efektif ${deleteTarget.effective_date} akan dihapus. Aturan versi lain tetap tersimpan.`
                        : undefined
                }
                confirmLabel="Hapus Aturan"
                tone="danger"
                processing={deleting}
                onConfirm={deletePenalty}
                onClose={() => {
                    if (!deleting) setDeleteTarget(null);
                }}
            />

            <FormDialog
                open={penaltyOpen}
                size="form"
                title={
                    editing ? 'Form Ubah Aturan Poin' : 'Form Aturan Poin'
                }
                description="Tetapkan pelanggaran, poinnya, dan sejak kapan aturan ini berlaku."
                submitLabel={
                    editing ? 'Simpan Perubahan' : 'Simpan Aturan'
                }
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
                                description: `Poin dikalikan tarif denda saat ini (${rupiah(penaltyRate)} per poin) pada parameter payroll.`,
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
                                                {option.label} (
                                                {option.value})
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
                                    hint={`Poin dikalikan tarif denda per poin saat ini (${rupiah(penaltyRate)}). Contoh: 1 poin = ${rupiah(penaltyRate)}.`}
                                >
                                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                        <input
                                            id="penalty-point"
                                            type="number"
                                            step="0.01"
                                            min={0}
                                            placeholder="cth. 1"
                                            value={
                                                penaltyForm.data.point_value
                                            }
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
                                    <p className="t-muted text-[10px] font-semibold uppercase tracking-wide">
                                        Pratinjau denda
                                    </p>
                                    <p className="display num t-strong mt-1 text-lg font-bold">
                                        {penaltyPreviewValid
                                            ? `${number(penaltyPreviewPoints)} poin × ${rupiah(penaltyRate)} = ${rupiah(penaltyPreviewPoints * penaltyRate)}`
                                            : `— × ${rupiah(penaltyRate)}`}
                                    </p>
                                    <p className="t-muted mt-0.5 text-[10px]">
                                        Tarif denda per poin mengikuti parameter
                                        payroll terbaru.
                                    </p>
                                </div>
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
                                        value={
                                            penaltyForm.data.effective_date
                                        }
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
                                        value={
                                            penaltyForm.data.description
                                        }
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
