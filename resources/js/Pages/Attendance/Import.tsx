import CountUp from '@/Components/ui/CountUp';
import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FilterCard, { type FilterChip } from '@/Components/ui/FilterCard';
import FormDialog from '@/Components/ui/FormDialog';
import KpiGrid from '@/Components/ui/KpiGrid';
import PageHeader from '@/Components/ui/PageHeader';
import PageTabs from '@/Components/ui/PageTabs';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import {
    Check,
    FileSpreadsheet,
    Info,
    Monitor,
    RefreshCw,
    Upload,
    Users,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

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

export default function AttendanceImport({
    profiles,
    employees,
    unmapped,
    unmapped_total,
}: {
    profiles: MachineProfile[];
    employees: { id: number; nip: string; full_name: string }[];
    unmapped: {
        id: number;
        raw_pin: string;
        scan_time: string;
        scan_type: string | null;
    }[];
    unmapped_total: number;
}) {
    const activeTab = usePageTab(['import', 'mapping'] as const, 'import');
    const [preview, setPreview] = useState<Preview | null>(null);
    const [previewing, setPreviewing] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [profileOpen, setProfileOpen] = useState(false);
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

    const applyProfile = (id: string) => {
        const profile = profiles.find((item) => String(item.id) === id);
        if (!profile) return;

        form.setData('pin_column', profile.pin_column);
        form.setData('datetime_column', profile.datetime_column);
        form.setData('status_column', profile.status_column ?? '');
        form.setData('date_format', profile.date_format);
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

            <div
                className={`grid max-w-5xl items-start gap-5 lg:grid-cols-12 ${
                    activeTab === 'import' ? '' : 'hidden'
                }`}
            >
                <form
                    onSubmit={submit}
                    className="card space-y-4 p-5 sm:p-6 lg:col-span-7"
                >
                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Berkas &amp; Pemetaan
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Maksimal 10 MB · CSV, TXT, atau XLSX.
                        </p>
                    </div>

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
                            atau klik untuk memilih berkas
                        </span>
                        <input
                            type="file"
                            className="sr-only"
                            accept=".csv,.txt,.xlsx"
                            onChange={(event) =>
                                form.setData(
                                    'file',
                                    event.target.files?.[0] ?? null,
                                )
                            }
                        />
                    </label>

                    {form.errors.file && (
                        <p
                            className="text-xs"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {form.errors.file}
                        </p>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field
                            label="Profil Mesin"
                            htmlFor="import-profile"
                            hint="Pilih preset untuk mengisi pemetaan otomatis."
                        >
                            <div className="flex gap-2">
                                <select
                                    id="import-profile"
                                    className="select"
                                    defaultValue=""
                                    onChange={(event) =>
                                        applyProfile(event.target.value)
                                    }
                                >
                                    <option value="">— pilih preset —</option>
                                    {profiles.map((profile) => (
                                        <option
                                            key={profile.id}
                                            value={profile.id}
                                        >
                                            {profile.name}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    className="btn btn-soft btn-sm shrink-0"
                                    onClick={() => setProfileOpen(true)}
                                >
                                    Simpan preset
                                </button>
                            </div>
                        </Field>
                        <Field
                            label="Kolom PIN"
                            htmlFor="import-pin-column"
                            error={form.errors.pin_column}
                        >
                            <input
                                id="import-pin-column"
                                className="input"
                                value={form.data.pin_column}
                                onChange={(event) =>
                                    form.setData(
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
                        >
                            <input
                                id="import-datetime-column"
                                className="input"
                                value={form.data.datetime_column}
                                onChange={(event) =>
                                    form.setData(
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
                        >
                            <input
                                id="import-status-column"
                                className="input"
                                value={form.data.status_column}
                                onChange={(event) =>
                                    form.setData(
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
                        >
                            <select
                                id="import-date-format"
                                className="select"
                                value={form.data.date_format}
                                onChange={(event) =>
                                    form.setData(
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

                    <div className="flex flex-wrap gap-2">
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
                            disabled={form.processing}
                        >
                            <Check className="h-3.5 w-3.5" />
                            {form.processing ? 'Mengimpor…' : 'Impor'}
                        </button>
                    </div>

                    {previewError && (
                        <p
                            className="text-xs"
                            style={{ color: 'var(--bad)' }}
                            role="alert"
                        >
                            {previewError}
                        </p>
                    )}

                    {preview ? (
                        <div>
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
                                        {preview.rows.map((row, index) => (
                                            <tr key={index}>
                                                <td className="num t-strong font-semibold">
                                                    {row.pin}
                                                </td>
                                                <td className="num">
                                                    {row.scan_at}
                                                </td>
                                                <td>{row.status}</td>
                                            </tr>
                                        ))}
                                        {preview.rows.length === 0 && (
                                            <tr>
                                                <td colSpan={3}>
                                                    <EmptyState
                                                        icon={FileSpreadsheet}
                                                        title="Tidak ada baris terbaca"
                                                        description="Periksa header kolom dan isi berkas."
                                                    />
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <EmptyState
                            icon={FileSpreadsheet}
                            title="Belum ada pratinjau"
                            description="Pilih berkas lalu tekan “Preview 3 Baris”."
                        />
                    )}
                </form>

                <aside className="card space-y-4 p-5 sm:p-6 lg:col-span-5">
                    <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--info-bg)] text-[var(--info)]">
                            <FileSpreadsheet className="h-4 w-4" />
                        </span>
                        <div>
                            <h3 className="t-strong text-sm font-bold">
                                Panduan singkat
                            </h3>
                            <p className="t-muted text-[11px]">
                                Sebelum mengimpor
                            </p>
                        </div>
                    </div>

                    <ul className="t-body space-y-2.5 text-[12px]">
                        <li className="flex gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                            Baris pertama harus berisi header kolom.
                        </li>
                        <li className="flex gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                            Kolom PIN harus cocok dengan NIP pegawai.
                        </li>
                        <li className="flex gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                            Datetime boleh satu kolom atau dipisah tanggal/jam
                            sesuai mesin.
                        </li>
                        <li className="flex gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                            File yang sama tidak akan menggandakan data.
                        </li>
                    </ul>

                    <div className="subcard t-muted flex items-start gap-2 p-3 text-[11px]">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Impor bersifat idempotent per file dan PIN + tanggal.
                    </div>
                </aside>
            </div>

            {activeTab === 'mapping' && (
                <FilterCard
                    title="Filter Pemetaan PIN"
                    description="Cari PIN, status, atau waktu scan yang belum dikenali."
                    summary={`${filteredUnmapped.length} dari ${unmapped_total} baris`}
                    chips={mappingChips}
                    emptyText="Menampilkan semua PIN yang menunggu pemetaan."
                >
                    <TableSearch
                        value={unmappedQuery}
                        onChange={setUnmappedQuery}
                        placeholder="Cari PIN, status, atau waktu scan…"
                    />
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
                                                <select
                                                    className="select"
                                                    aria-label={`Pegawai untuk PIN ${row.raw_pin}`}
                                                    value={
                                                        mappingEmployee[
                                                            row.id
                                                        ] ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        setMappingEmployee({
                                                            ...mappingEmployee,
                                                            [row.id]:
                                                                event.target
                                                                    .value,
                                                        })
                                                    }
                                                >
                                                    <option value="">
                                                        — pilih pegawai —
                                                    </option>
                                                    {employees.map(
                                                        (employee) => (
                                                            <option
                                                                key={
                                                                    employee.id
                                                                }
                                                                value={
                                                                    employee.id
                                                                }
                                                            >
                                                                {
                                                                    employee.full_name
                                                                }{' '}
                                                                ({employee.nip})
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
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
                description="Simpan pemetaan kolom saat ini sebagai preset."
                submitLabel="Simpan Profil"
                processing={profileForm.processing}
                onClose={() => setProfileOpen(false)}
                onSubmit={saveProfile}
            >
                <Field
                    label="Nama Profil"
                    htmlFor="profile-name"
                    error={profileForm.errors.name}
                    hint="Contoh: Preset ZKTeco Pabrik V"
                >
                    <input
                        id="profile-name"
                        className="input"
                        value={profileForm.data.name}
                        onChange={(event) =>
                            profileForm.setData('name', event.target.value)
                        }
                    />
                </Field>
            </FormDialog>
        </AuthenticatedLayout>
    );
}
