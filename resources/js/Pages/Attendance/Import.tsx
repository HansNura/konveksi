import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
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
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    Check,
    FileSpreadsheet,
    Lock,
    Monitor,
    RefreshCw,
    Search,
    Upload,
    UserRound,
    Users,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Preview = {
    headers: string[];
    rows: { pin: string; scan_at: string; status: string }[];
};

type MachineProfile = {
    id: number;
    name: string;
    pin_column: string;
    datetime_column: string;
    status_column: string | null;
    date_format: string;
};

type EmployeeOption = { id: number; nip: string; full_name: string };

const dateFormatLabel = (value: string): string => {
    if (value === 'd/m/Y') return 'dd/mm/yyyy';
    if (value === 'm/d/Y') return 'mm/dd/yyyy';

    return 'Auto';
};

function EmployeeCombobox({
    employees,
    value,
    onSelect,
    label,
}: {
    employees: EmployeeOption[];
    value: string;
    onSelect: (employeeId: string) => void;
    label: string;
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const searchRef = useRef<HTMLInputElement>(null);
    const selected =
        employees.find((employee) => String(employee.id) === value) ?? null;
    const needle = search.trim().toLowerCase();
    const results = needle
        ? employees.filter((employee) =>
              `${employee.full_name} ${employee.nip}`
                  .toLowerCase()
                  .includes(needle),
          )
        : employees;

    useEffect(() => {
        if (!open) return;

        const timer = window.setTimeout(() => searchRef.current?.focus(), 30);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('keydown', onKey);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    return (
        <>
            <button
                type="button"
                className="flex w-full min-w-[10rem] items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--brand)] hover:bg-[var(--surface)]"
                aria-haspopup="dialog"
                aria-label={label}
                onClick={() => {
                    setSearch('');
                    setOpen(true);
                }}
            >
                <span className="min-w-0">
                    {selected ? (
                        <span className="flex min-w-0 items-center gap-1.5">
                            <span className="t-strong truncate font-semibold">
                                {selected.full_name}
                            </span>
                            <span className="chip chip-neutral shrink-0 text-[10px]">
                                {selected.nip}
                            </span>
                        </span>
                    ) : (
                        <span className="t-muted">Pilih pegawai…</span>
                    )}
                </span>
                <Search
                    className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]"
                    aria-hidden="true"
                />
            </button>

            {open &&
                createPortal(
                    <div
                        className="bg-[var(--ink)]/35 fixed inset-0 z-[110] flex items-center justify-center p-3 backdrop-blur-sm sm:p-5"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <div
                            className="modal-panel flex max-h-[88vh] w-[min(32rem,calc(100vw-2rem))] flex-col overflow-hidden p-0"
                            role="dialog"
                            aria-modal="true"
                            aria-label={`Pilih pegawai untuk ${label}`}
                        >
                            <div
                                className="flex items-start justify-between gap-3 border-b p-4"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <div className="min-w-0">
                                    <h2 className="t-strong text-sm font-bold">
                                        Pilih Pegawai
                                    </h2>
                                    <p className="t-muted mt-0.5 text-[11px]">
                                        Cari berdasarkan nama atau NIP, lalu
                                        tekan nama untuk memilih.
                                    </p>
                                </div>
                                <span className="chip chip-neutral inline-flex shrink-0 items-center gap-1 text-[10px]">
                                    <Lock className="h-3 w-3" />
                                    {label}
                                </span>
                            </div>

                            <div
                                className="border-b p-3"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 transition-colors focus-within:border-[var(--brand)] focus-within:bg-[var(--surface)]">
                                    <Search
                                        className="h-4 w-4 shrink-0 text-[var(--text-3)]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        ref={searchRef}
                                        type="search"
                                        className="min-w-0 flex-1 border-0 bg-transparent p-0 text-xs outline-none placeholder:text-[var(--text-3)]"
                                        style={{ boxShadow: 'none' }}
                                        placeholder="Cari nama atau NIP…"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            <div className="min-h-0 flex-1 overflow-y-auto p-2">
                                {results.length === 0 ? (
                                    <p className="t-muted px-3 py-6 text-center text-[11px]">
                                        Tidak ada pegawai yang cocok. Ubah kata
                                        kunci pencarian.
                                    </p>
                                ) : (
                                    <ul className="space-y-1">
                                        {results.map((employee) => {
                                            const active =
                                                String(employee.id) === value;

                                            return (
                                                <li key={employee.id}>
                                                    <button
                                                        type="button"
                                                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                                                            active
                                                                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--ink-text)]'
                                                                : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)]'
                                                        }`}
                                                        onClick={() => {
                                                            onSelect(
                                                                String(
                                                                    employee.id,
                                                                ),
                                                            );
                                                            setOpen(false);
                                                        }}
                                                    >
                                                        <span className="flex min-w-0 items-center gap-2">
                                                            <UserRound className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                                            <span className="truncate font-semibold">
                                                                {
                                                                    employee.full_name
                                                                }
                                                            </span>
                                                        </span>
                                                        <span className="num shrink-0 text-[10px] opacity-70">
                                                            {employee.nip}
                                                        </span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>

                            <div
                                className="flex items-center justify-between gap-2 border-t p-3"
                                style={{ borderColor: 'var(--border)' }}
                            >
                                <span className="t-muted text-[10px]">
                                    {results.length} pegawai cocok
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-soft btn-sm"
                                    onClick={() => setOpen(false)}
                                >
                                    Batal
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}

export default function AttendanceImport({
    profiles,
    employees,
    unmapped,
    unmapped_total,
}: {
    profiles: MachineProfile[];
    employees: EmployeeOption[];
    unmapped: {
        id: number;
        raw_pin: string;
        scan_time: string;
        scan_type: string | null;
    }[];
    unmapped_total: number;
}) {
    const activeTab = usePageTab(['import', 'mapping'] as const, 'import');
    const pageErrors = Object.entries(
        usePage().props.errors as Record<string, unknown>,
    ).reduce<Record<string, string>>((bag, [key, value]) => {
        if (typeof value === 'string') bag[key] = value;

        return bag;
    }, {});
    const [preview, setPreview] = useState<Preview | null>(null);
    const [previewing, setPreviewing] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [profileOpen, setProfileOpen] = useState(false);
    const [selectedProfileId, setSelectedProfileId] = useState('');
    const [mappingEmployee, setMappingEmployee] = useState<
        Record<number, string>
    >({});
    const [unmappedQuery, setUnmappedQuery] = useState('');
    const debouncedUnmappedQuery = useDebouncedValue(unmappedQuery);
    const filteredUnmapped = useMemo(() => {
        const needle = debouncedUnmappedQuery.trim().toLowerCase();

        return unmapped.filter((row) => {
            if (!needle) return true;

            return [row.raw_pin, row.scan_type, row.scan_time]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(needle));
        });
    }, [unmapped, debouncedUnmappedQuery]);
    const unmappedPagination = usePagination(filteredUnmapped);
    const mappingChips: FilterChip[] = [];

    if (unmappedQuery.trim()) {
        mappingChips.push({
            key: 'query',
            label: `Cari: “${unmappedQuery.trim()}”`,
            onClear: () => setUnmappedQuery(''),
        });
    }

    const form = useForm({
        file: null as File | null,
        pin_column: 'pin',
        datetime_column: 'datetime',
        status_column: 'status',
        date_format: 'auto',
    });

    const profileForm = useForm({
        name: '',
        pin_column: 'pin',
        datetime_column: 'datetime',
        status_column: 'status',
        date_format: 'auto',
    });

    const selectedProfile =
        profiles.find((profile) => String(profile.id) === selectedProfileId) ??
        null;
    const profileOptions: SearchableSelectOption[] = useMemo(
        () => [
            {
                value: '',
                label: 'Tanpa preset',
                description: 'Isi pemetaan kolom secara manual',
            },
            ...profiles.map((profile) => ({
                value: String(profile.id),
                label: profile.name,
                description: `PIN ${profile.pin_column} · Datetime ${profile.datetime_column}${
                    profile.status_column
                        ? ` · Status ${profile.status_column}`
                        : ''
                }`,
                meta: dateFormatLabel(profile.date_format),
            })),
        ],
        [profiles],
    );
    const importedReady = Boolean(form.data.file) && Boolean(preview);

    const changeFile = (file: File | null) => {
        form.setData('file', file);
        setPreview(null);
        setPreviewError(null);
    };

    const changeMapping = (
        key: 'pin_column' | 'datetime_column' | 'status_column' | 'date_format',
        value: string,
    ) => {
        form.setData(key, value);
        setPreview(null);
        setPreviewError(null);
    };

    const applyProfile = (id: string) => {
        setSelectedProfileId(id);
        const profile = profiles.find((item) => String(item.id) === id);
        if (!profile) return;

        form.setData({
            ...form.data,
            pin_column: profile.pin_column,
            datetime_column: profile.datetime_column,
            status_column: profile.status_column ?? '',
            date_format: profile.date_format,
        });
        setPreview(null);
        setPreviewError(null);
    };

    const saveProfile = (event: FormEvent) => {
        event.preventDefault();
        profileForm.setData('pin_column', form.data.pin_column);
        profileForm.setData('datetime_column', form.data.datetime_column);
        profileForm.setData('status_column', form.data.status_column);
        profileForm.setData('date_format', form.data.date_format);
        profileForm.post(route('attendance.import.profiles.store'), {
            preserveScroll: true,
            onSuccess: () => {
                profileForm.reset();
                setProfileOpen(false);
            },
        });
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.file) {
            setPreviewError(
                'Pilih berkas CSV/XLSX terlebih dahulu sebelum mengimpor.',
            );

            return;
        }

        if (!preview) {
            setPreviewError(
                'Muat pratinjau 3 baris dulu agar pemetaan kolom terbukti benar sebelum impor.',
            );

            return;
        }

        setPreviewError(null);
        form.post(route('attendance.import.store'), { forceFormData: true });
    };

    const loadPreview = async () => {
        if (!form.data.file) return;

        const payload = new FormData();
        payload.append('file', form.data.file);
        payload.append('pin_column', form.data.pin_column);
        payload.append('datetime_column', form.data.datetime_column);
        payload.append('status_column', form.data.status_column);
        payload.append('date_format', form.data.date_format);

        setPreviewing(true);
        setPreviewError(null);
        try {
            const response = await axios.post<Preview>(
                route('attendance.import.preview'),
                payload,
            );
            setPreview(response.data);
        } catch {
            setPreview(null);
            setPreviewError(
                'Gagal membaca pratinjau. Periksa nama kolom, format tanggal, dan isi file.',
            );
        } finally {
            setPreviewing(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head
                title={
                    activeTab === 'mapping' ? 'Pemetaan PIN' : 'Impor Presensi'
                }
            />

            <PageHeader
                title={
                    activeTab === 'mapping' ? 'Pemetaan PIN' : 'Impor Presensi'
                }
                subtitle={
                    activeTab === 'mapping'
                        ? 'Cocokkan PIN mesin fingerprint dengan pegawai.'
                        : 'CSV/XLSX hasil mesin fingerprint dengan pemetaan kolom.'
                }
                breadcrumb={[
                    { label: 'SDM' },
                    { label: 'Presensi' },
                    {
                        label:
                            activeTab === 'mapping' ? 'Pemetaan PIN' : 'Impor',
                    },
                ]}
            />

            <PageTabs
                ariaLabel="Tampilan presensi"
                tabs={[
                    {
                        label: 'Harian',
                        href: route('attendance.index'),
                        active: !!route().current('attendance.index'),
                    },
                    {
                        label: 'Impor',
                        href: route('attendance.import', { tab: 'import' }),
                        active:
                            !!route().current('attendance.import') &&
                            activeTab === 'import',
                    },
                    {
                        label: 'Pemetaan PIN',
                        href: route('attendance.import', { tab: 'mapping' }),
                        active:
                            !!route().current('attendance.import') &&
                            activeTab === 'mapping',
                    },
                    {
                        label: 'Lembur',
                        href: route('attendance.overtime.index'),
                        active: !!route().current('attendance.overtime.*'),
                    },
                ]}
            />

            <KpiGrid columns={3}>
                <StatCard
                    label="Profil mesin aktif"
                    value={<CountUp value={profiles.length} />}
                    icon={Monitor}
                    tone="brand"
                />
                <StatCard
                    label="Pegawai aktif"
                    value={<CountUp value={employees.length} />}
                    icon={Users}
                    tone="info"
                />
                <StatCard
                    label="PIN belum terpetakan"
                    value={<CountUp value={unmapped_total} />}
                    icon={FileSpreadsheet}
                    tone={unmapped_total > 0 ? 'warn' : 'ok'}
                    hint={`${unmapped.length} ditampilkan`}
                />
            </KpiGrid>

            <div className={activeTab === 'import' ? '' : 'hidden'}>
                <form
                    onSubmit={submit}
                    className="card max-w-5xl space-y-4 p-5 sm:space-y-5 sm:p-6"
                >
                    <FormErrorSummary
                        errors={form.errors}
                        title="Impor belum dapat dijalankan"
                        description="Perbaiki berkas atau pemetaan kolom, lalu coba lagi."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Empat langkah. Bagian bertanda * wajib diisi."
                        steps={[
                            {
                                title: 'Pilih berkas',
                                description:
                                    'CSV/XLSX maksimal 10 MB; baris pertama wajib berisi header kolom.',
                            },
                            {
                                title: 'Petakan kolom',
                                description:
                                    'Tentukan kolom PIN, datetime, dan status. Profil mesin mengisi pemetaan otomatis.',
                            },
                            {
                                title: 'Periksa pratinjau',
                                description:
                                    'Tiga baris pertama membuktikan kolom dan format tanggal terbaca benar.',
                            },
                            {
                                title: 'Impor & cek hasil',
                                description:
                                    'File ulang tidak menggandakan data; PIN tak dikenal masuk tab Pemetaan PIN.',
                            },
                        ]}
                        note="Impor bersifat idempotent per berkas dan kombinasi PIN + waktu scan. Baris yang sudah ada akan dilewati."
                    />

                    <FormSection
                        step={1}
                        title="Berkas"
                        description="Unggah hasil ekspor mesin fingerprint. Berkas apa pun tidak disimpan sebelum impor dijalankan."
                    >
                        <Field
                            label="Berkas presensi"
                            error={form.errors.file}
                            required
                            hint="Maksimal 10 MB. Format CSV, TXT, atau XLSX. Baris pertama harus berisi header kolom."
                        >
                            <label className="dropzone flex cursor-pointer flex-col items-center p-6 text-center">
                                <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                                    <Upload className="h-5 w-5" />
                                </span>
                                <span className="t-strong text-sm font-semibold">
                                    {form.data.file
                                        ? form.data.file.name
                                        : 'Letakkan berkas di sini'}
                                </span>
                                <span className="t-muted mt-1 text-[11px]">
                                    {form.data.file
                                        ? 'Klik untuk mengganti berkas'
                                        : 'atau klik untuk memilih berkas'}
                                </span>
                                <input
                                    type="file"
                                    className="sr-only"
                                    accept=".csv,.txt,.xlsx"
                                    onChange={(event) =>
                                        changeFile(
                                            event.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </label>
                        </Field>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Pemetaan"
                        description="Samakan nama kolom dengan header berkas agar PIN, waktu scan, dan status terbaca."
                    >
                        <div className="grid gap-4 md:grid-cols-12">
                            <Field
                                label="Profil Mesin"
                                htmlFor="import-profile"
                                hint="Pilih preset untuk mengisi pemetaan otomatis. Payload preset hanya bisa dibaca, bukan diubah dari sini."
                                className="md:col-span-7"
                            >
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <SearchableSelect
                                        id="import-profile"
                                        value={selectedProfileId}
                                        onChange={applyProfile}
                                        options={profileOptions}
                                        placeholder="Pilih preset profil mesin"
                                        searchPlaceholder="Cari nama profil mesin…"
                                        emptyMessage="Profil mesin tidak ditemukan"
                                    />
                                    <button
                                        type="button"
                                        className="btn btn-soft btn-sm shrink-0"
                                        onClick={() => setProfileOpen(true)}
                                    >
                                        Simpan preset
                                    </button>
                                </div>
                            </Field>

                            <div className="md:col-span-5">
                                <span className="label">
                                    Pemetaan tersimpan
                                </span>
                                {selectedProfile ? (
                                    <div className="space-y-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                        <p className="flex items-center justify-between gap-2 text-[11px]">
                                            <span className="t-muted">
                                                Kolom PIN
                                            </span>
                                            <span className="num t-strong font-semibold">
                                                {selectedProfile.pin_column}
                                            </span>
                                        </p>
                                        {form.errors.pin_column && (
                                            <p
                                                className="text-[10px] font-medium"
                                                style={{ color: 'var(--bad)' }}
                                                role="alert"
                                            >
                                                {form.errors.pin_column}
                                            </p>
                                        )}
                                        <p className="flex items-center justify-between gap-2 text-[11px]">
                                            <span className="t-muted">
                                                Kolom Datetime
                                            </span>
                                            <span className="num t-strong font-semibold">
                                                {
                                                    selectedProfile.datetime_column
                                                }
                                            </span>
                                        </p>
                                        {form.errors.datetime_column && (
                                            <p
                                                className="text-[10px] font-medium"
                                                style={{ color: 'var(--bad)' }}
                                                role="alert"
                                            >
                                                {form.errors.datetime_column}
                                            </p>
                                        )}
                                        <p className="flex items-center justify-between gap-2 text-[11px]">
                                            <span className="t-muted">
                                                Kolom Status
                                            </span>
                                            <span className="num t-strong font-semibold">
                                                {selectedProfile.status_column ??
                                                    '—'}
                                            </span>
                                        </p>
                                        {form.errors.status_column && (
                                            <p
                                                className="text-[10px] font-medium"
                                                style={{ color: 'var(--bad)' }}
                                                role="alert"
                                            >
                                                {form.errors.status_column}
                                            </p>
                                        )}
                                        <p className="flex items-center justify-between gap-2 text-[11px]">
                                            <span className="t-muted">
                                                Format Tanggal
                                            </span>
                                            <span className="t-strong font-semibold">
                                                {dateFormatLabel(
                                                    selectedProfile.date_format,
                                                )}
                                            </span>
                                        </p>
                                        {form.errors.date_format && (
                                            <p
                                                className="text-[10px] font-medium"
                                                style={{ color: 'var(--bad)' }}
                                                role="alert"
                                            >
                                                {form.errors.date_format}
                                            </p>
                                        )}
                                        <p className="t-muted flex items-center gap-1 border-t border-[var(--border)] pt-1.5 text-[10px]">
                                            <Lock className="h-3 w-3 shrink-0" />
                                            Profil hanya bisa diganti lewat
                                            dialog Simpan preset.
                                        </p>
                                    </div>
                                ) : (
                                    <p className="t-muted rounded-2xl border border-dashed border-[var(--border)] px-3 py-3 text-[11px]">
                                        Belum ada preset dipilih. Pilih profil
                                        mesin untuk melihat pemetaan yang
                                        tersimpan, atau isi kolom di bawah
                                        secara manual.
                                    </p>
                                )}
                            </div>

                            <Field
                                label="Kolom PIN"
                                htmlFor="import-pin-column"
                                error={form.errors.pin_column}
                                required
                                hint="Nama kolom PIN/NIP pada berkas. Contoh: PIN."
                                className="md:col-span-3"
                            >
                                <input
                                    id="import-pin-column"
                                    className="input num"
                                    value={form.data.pin_column}
                                    placeholder="cth. PIN"
                                    onChange={(event) =>
                                        changeMapping(
                                            'pin_column',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Kolom Datetime"
                                htmlFor="import-datetime-column"
                                error={form.errors.datetime_column}
                                required
                                hint="Kolom tanggal & jam scan. Contoh: DateTime."
                                className="md:col-span-3"
                            >
                                <input
                                    id="import-datetime-column"
                                    className="input num"
                                    value={form.data.datetime_column}
                                    placeholder="cth. DateTime"
                                    onChange={(event) =>
                                        changeMapping(
                                            'datetime_column',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Kolom Status"
                                htmlFor="import-status-column"
                                error={form.errors.status_column}
                                required
                                hint="Kolom status scan (masuk/pulang) bila ada. Kosongkan bila mesin tidak mengirim status."
                                className="md:col-span-3"
                            >
                                <input
                                    id="import-status-column"
                                    className="input num"
                                    value={form.data.status_column}
                                    placeholder="cth. Status"
                                    onChange={(event) =>
                                        changeMapping(
                                            'status_column',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Format Tanggal"
                                htmlFor="import-date-format"
                                error={form.errors.date_format}
                                required
                                hint="Pilih Auto bila tidak yakin; impor akan mendeteksi format."
                                className="md:col-span-3"
                            >
                                <select
                                    id="import-date-format"
                                    className="select"
                                    value={form.data.date_format}
                                    onChange={(event) =>
                                        changeMapping(
                                            'date_format',
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="auto">Auto</option>
                                    <option value="d/m/Y">dd/mm/yyyy</option>
                                    <option value="m/d/Y">mm/dd/yyyy</option>
                                </select>
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Pratinjau"
                        description="Baca tiga baris pertama untuk memastikan kolom dan format tanggal sudah tepat."
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                className="btn btn-soft btn-sm"
                                onClick={loadPreview}
                                disabled={previewing || !form.data.file}
                            >
                                <RefreshCw
                                    className={`h-3.5 w-3.5 ${previewing ? 'animate-spin' : ''}`}
                                />
                                {previewing ? 'Membaca…' : 'Preview 3 Baris'}
                            </button>
                            <button
                                type="submit"
                                className="btn btn-ink btn-sm"
                                disabled={form.processing || !importedReady}
                            >
                                <Check className="h-3.5 w-3.5" />
                                {form.processing ? 'Mengimpor…' : 'Impor'}
                            </button>
                            {!importedReady && (
                                <span className="t-muted text-[11px]">
                                    Impor aktif setelah berkas dipilih dan
                                    pratinjau 3 baris berhasil dimuat.
                                </span>
                            )}
                        </div>

                        {previewError && (
                            <p
                                className="mt-3 flex items-start gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[var(--bad-bg)] px-3 py-2 text-[11px] font-medium"
                                style={{ color: 'var(--bad)' }}
                                role="alert"
                            >
                                {previewError}
                            </p>
                        )}

                        <div className="mt-4">
                            {preview ? (
                                <>
                                    <p className="t-strong mb-2 text-xs font-semibold">
                                        Pratinjau 3 baris
                                    </p>
                                    <div className="table-wrap">
                                        <table className="data">
                                            <thead>
                                                <tr>
                                                    <th scope="col">PIN</th>
                                                    <th scope="col">Scan</th>
                                                    <th scope="col">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {preview.rows.map(
                                                    (row, index) => (
                                                        <tr
                                                            key={`${row.pin}-${index}`}
                                                        >
                                                            <td className="num t-strong font-semibold">
                                                                {row.pin}
                                                            </td>
                                                            <td className="num">
                                                                {row.scan_at}
                                                            </td>
                                                            <td>
                                                                {row.status}
                                                            </td>
                                                        </tr>
                                                    ),
                                                )}
                                                {preview.rows.length === 0 && (
                                                    <tr>
                                                        <td colSpan={3}>
                                                            <EmptyState
                                                                icon={
                                                                    FileSpreadsheet
                                                                }
                                                                title="Tidak ada baris terbaca"
                                                                description="Periksa header kolom dan isi berkas, lalu muat pratinjau lagi."
                                                            />
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            ) : (
                                <EmptyState
                                    icon={FileSpreadsheet}
                                    title="Belum ada pratinjau"
                                    description="Pilih berkas lalu tekan “Preview 3 Baris”. Impor tidak bisa dijalankan tanpa pratinjau."
                                />
                            )}
                        </div>
                    </FormSection>
                </form>
            </div>

            {activeTab === 'mapping' && (
                <FilterCard
                    title="Filter Pemetaan PIN"
                    description="Cari PIN, status, atau waktu scan yang belum dikenali."
                    summary={`${filteredUnmapped.length} dari ${unmapped_total} baris`}
                    chips={mappingChips}
                    emptyText="Menampilkan semua PIN yang menunggu pemetaan."
                >
                    <div className="max-w-xs">
                        <TableSearch
                            value={unmappedQuery}
                            onChange={setUnmappedQuery}
                            placeholder="Cari PIN, status, atau waktu scan…"
                        />
                    </div>
                </FilterCard>
            )}

            <section
                className={`card p-5 sm:p-6 ${
                    activeTab === 'mapping' ? '' : 'hidden'
                }`}
            >
                <div className="mb-3">
                    <h2 className="display t-strong text-base font-bold">
                        PIN Memerlukan Pemetaan
                    </h2>
                    <p className="t-muted mt-0.5 text-xs">
                        {filteredUnmapped.length} dari {unmapped_total} baris
                        belum dikenali. Petakan ke pegawai agar masuk ke
                        presensi.
                    </p>
                </div>

                {activeTab === 'mapping' && (
                    <FormErrorSummary
                        errors={pageErrors}
                        title="Pemetaan PIN belum tersimpan"
                        description="Pilih pegawai yang benar, lalu tekan Petakan."
                        className="mb-3"
                    />
                )}

                {unmapped.length === 0 ? (
                    <EmptyState
                        icon={Check}
                        title="Semua PIN sudah terpetakan"
                        description="Tidak ada baris presensi yang menunggu pemetaan."
                    />
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="data">
                                <thead>
                                    <tr>
                                        <th scope="col">PIN</th>
                                        <th scope="col">Scan</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Pegawai</th>
                                        <th scope="col" className="text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {unmappedPagination.paged.map((row) => (
                                        <tr key={row.id}>
                                            <td className="num font-semibold">
                                                {row.raw_pin}
                                            </td>
                                            <td className="num">
                                                {row.scan_time}
                                            </td>
                                            <td>{row.scan_type ?? 'HADIR'}</td>
                                            <td>
                                                <EmployeeCombobox
                                                    employees={employees}
                                                    value={
                                                        mappingEmployee[
                                                            row.id
                                                        ] ?? ''
                                                    }
                                                    label={`PIN ${row.raw_pin}`}
                                                    onSelect={(employeeId) =>
                                                        setMappingEmployee({
                                                            ...mappingEmployee,
                                                            [row.id]:
                                                                employeeId,
                                                        })
                                                    }
                                                />
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-soft btn-xs"
                                                    disabled={
                                                        !mappingEmployee[row.id]
                                                    }
                                                    onClick={() =>
                                                        router.post(
                                                            route(
                                                                'attendance.import.unmapped.resolve',
                                                                row.id,
                                                            ),
                                                            {
                                                                employee_id:
                                                                    mappingEmployee[
                                                                        row.id
                                                                    ],
                                                            },
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    Petakan
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <TablePagination
                            page={unmappedPagination.page}
                            pageCount={unmappedPagination.pageCount}
                            total={unmappedPagination.total}
                            perPage={unmappedPagination.perPage}
                            start={unmappedPagination.start}
                            onPageChange={unmappedPagination.setPage}
                            onPerPageChange={unmappedPagination.setPerPage}
                            label="PIN"
                        />
                    </>
                )}
            </section>

            <FormDialog
                open={profileOpen}
                title="Simpan Profil Mesin"
                description="Simpan pemetaan kolom yang sedang dipakai sebagai preset agar impor berikutnya cukup satu klik."
                submitLabel="Simpan Profil"
                processing={profileForm.processing}
                onClose={() => setProfileOpen(false)}
                onSubmit={saveProfile}
            >
                <div className="space-y-4">
                    <FormErrorSummary
                        errors={profileForm.errors}
                        title="Profil mesin belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu simpan ulang."
                    />

                    <Field
                        label="Nama Profil"
                        htmlFor="profile-name"
                        error={profileForm.errors.name}
                        required
                        hint="Contoh: ZKTeco Pabrik V, Solution Gudang."
                    >
                        <input
                            id="profile-name"
                            className="input"
                            placeholder="cth. Preset ZKTeco Pabrik V"
                            value={profileForm.data.name}
                            onChange={(event) =>
                                profileForm.setData('name', event.target.value)
                            }
                        />
                    </Field>

                    <div>
                        <span className="label">
                            Pemetaan yang akan disimpan
                        </span>
                        <div className="grid gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[11px] sm:grid-cols-2">
                            <p className="flex items-center justify-between gap-2">
                                <span className="t-muted">Kolom PIN</span>
                                <span className="num t-strong font-semibold">
                                    {form.data.pin_column || '—'}
                                </span>
                            </p>
                            <p className="flex items-center justify-between gap-2">
                                <span className="t-muted">Kolom Datetime</span>
                                <span className="num t-strong font-semibold">
                                    {form.data.datetime_column || '—'}
                                </span>
                            </p>
                            <p className="flex items-center justify-between gap-2">
                                <span className="t-muted">Kolom Status</span>
                                <span className="num t-strong font-semibold">
                                    {form.data.status_column || '—'}
                                </span>
                            </p>
                            <p className="flex items-center justify-between gap-2">
                                <span className="t-muted">Format Tanggal</span>
                                <span className="t-strong font-semibold">
                                    {dateFormatLabel(form.data.date_format)}
                                </span>
                            </p>
                        </div>
                        <p className="t-muted mt-1 flex items-center gap-1 text-[10px]">
                            <Lock className="h-3 w-3 shrink-0" />
                            Nilai mengikuti pemetaan pada langkah 2 dan tidak
                            dapat diubah dari dialog ini.
                        </p>
                    </div>
                </div>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
