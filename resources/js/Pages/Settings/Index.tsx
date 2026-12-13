import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import PageHeader from '@/Components/ui/PageHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { Image as ImageIcon, Palette, Save, Upload, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

type Settings = {
    site_name: string;
    company_name: string;
    tagline: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    primary_color: string;
    logo_path: string | null;
    favicon_path: string | null;
    logo_url: string | null;
    favicon_url: string | null;
};

type FormErrors = Record<string, string | undefined>;

const SETTINGS_FIELDS = [
    'site_name',
    'company_name',
    'tagline',
    'address',
    'phone',
    'email',
    'website',
    'primary_color',
    'logo',
    'favicon',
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

export default function SettingsIndex({ settings }: { settings: Settings }) {
    const logoInputRef = useRef<HTMLInputElement>(null);
    const faviconInputRef = useRef<HTMLInputElement>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [faviconPreview, setFaviconPreview] = useState<string | null>(null);

    const form = useForm({
        site_name: settings.site_name,
        company_name: settings.company_name,
        tagline: settings.tagline ?? '',
        address: settings.address ?? '',
        phone: settings.phone ?? '',
        email: settings.email ?? '',
        website: settings.website ?? '',
        primary_color: settings.primary_color,
        logo: null as File | null,
        favicon: null as File | null,
    });

    useEffect(() => {
        if (!form.data.logo) {
            setLogoPreview(null);
            return;
        }

        const url = URL.createObjectURL(form.data.logo);
        setLogoPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [form.data.logo]);

    useEffect(() => {
        if (!form.data.favicon) {
            setFaviconPreview(null);
            return;
        }

        const url = URL.createObjectURL(form.data.favicon);
        setFaviconPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [form.data.favicon]);

    const pickLogo = (file: File | null) => {
        form.setData('logo', file);

        if (file) form.clearErrors('logo');
    };

    const pickFavicon = (file: File | null) => {
        form.setData('favicon', file);

        if (file) form.clearErrors('favicon');
    };

    const clearLogo = () => {
        form.setData('logo', null);
        form.clearErrors('logo');

        if (logoInputRef.current) logoInputRef.current.value = '';
    };

    const clearFavicon = () => {
        form.setData('favicon', null);
        form.clearErrors('favicon');

        if (faviconInputRef.current) faviconInputRef.current.value = '';
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(route('settings.update'), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Brand" />

            <PageHeader
                title="Pengaturan Brand"
                subtitle="Nama situs, nama pabrik, logo, favicon, warna, dan kontak resmi."
                breadcrumb={[
                    { label: 'Sistem' },
                    { label: 'Pengaturan Brand' },
                ]}
                actions={
                    <button
                        type="submit"
                        form="brand-settings-form"
                        className="btn btn-ink btn-sm"
                        disabled={form.processing}
                    >
                        <Save className="h-3.5 w-3.5" />
                        {form.processing ? 'Menyimpan…' : 'Simpan'}
                    </button>
                }
            />

            <div className="grid items-start gap-5 lg:grid-cols-12">
                <form
                    id="brand-settings-form"
                    onSubmit={submit}
                    className="card space-y-5 p-5 sm:p-6 lg:col-span-8"
                >
                    <UnseenErrors errors={form.errors} seen={SETTINGS_FIELDS} />

                    <div>
                        <h2 className="display t-strong text-base font-bold">
                            Identitas
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            Teks ini dipakai di title browser, topbar, dan
                            halaman login.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Nama situs / aplikasi"
                            htmlFor="site-name"
                            error={form.errors.site_name}
                            hint="Contoh: WildShell"
                        >
                            <input
                                id="site-name"
                                className="input"
                                value={form.data.site_name}
                                onChange={(event) =>
                                    form.setData(
                                        'site_name',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Nama pabrik / perusahaan"
                            htmlFor="company-name"
                            error={form.errors.company_name}
                            hint="Nama legal untuk dokumen"
                        >
                            <input
                                id="company-name"
                                className="input"
                                value={form.data.company_name}
                                onChange={(event) =>
                                    form.setData(
                                        'company_name',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Tagline"
                            htmlFor="tagline"
                            error={form.errors.tagline}
                            className="sm:col-span-2"
                        >
                            <input
                                id="tagline"
                                className="input"
                                value={form.data.tagline}
                                onChange={(event) =>
                                    form.setData('tagline', event.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Warna brand"
                            htmlFor="primary-color"
                            error={form.errors.primary_color}
                        >
                            <div className="flex gap-2">
                                <input
                                    id="primary-color"
                                    type="color"
                                    className="h-10 w-14 shrink-0 cursor-pointer rounded-xl border border-line bg-transparent p-1"
                                    value={form.data.primary_color}
                                    onChange={(event) =>
                                        form.setData(
                                            'primary_color',
                                            event.target.value,
                                        )
                                    }
                                />
                                <input
                                    className="input"
                                    aria-label="Kode warna hex"
                                    value={form.data.primary_color}
                                    onChange={(event) =>
                                        form.setData(
                                            'primary_color',
                                            event.target.value,
                                        )
                                    }
                                />
                            </div>
                        </Field>
                        <Field
                            label="Website"
                            htmlFor="website"
                            error={form.errors.website}
                        >
                            <input
                                id="website"
                                className="input"
                                placeholder="https://www.wildshell.id"
                                value={form.data.website}
                                onChange={(event) =>
                                    form.setData('website', event.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Telepon"
                            htmlFor="phone"
                            error={form.errors.phone}
                        >
                            <input
                                id="phone"
                                className="input"
                                value={form.data.phone}
                                onChange={(event) =>
                                    form.setData('phone', event.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Email"
                            htmlFor="email"
                            error={form.errors.email}
                        >
                            <input
                                id="email"
                                type="email"
                                className="input"
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Alamat"
                            htmlFor="address"
                            error={form.errors.address}
                            className="sm:col-span-2"
                        >
                            <textarea
                                id="address"
                                className="input min-h-20"
                                rows={2}
                                value={form.data.address}
                                onChange={(event) =>
                                    form.setData('address', event.target.value)
                                }
                            />
                        </Field>
                    </div>

                    <div className="border-t border-line pt-5">
                        <h2 className="display t-strong text-base font-bold">
                            Logo &amp; Favicon
                        </h2>
                        <p className="t-muted mt-0.5 text-xs">
                            PNG/JPG/WebP maksimal 2 MB. Favicon PNG/ICO maksimal
                            512 KB.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Logo"
                            htmlFor="logo"
                            error={form.errors.logo}
                        >
                            <div className="flex items-center gap-2">
                                <label className="dropzone flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-3">
                                    {(logoPreview ?? settings.logo_url) ? (
                                        <img
                                            src={
                                                logoPreview ??
                                                settings.logo_url ??
                                                ''
                                            }
                                            alt="Pratinjau logo"
                                            className="h-10 w-10 shrink-0 rounded-full object-contain"
                                        />
                                    ) : (
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                                            <Upload className="h-4 w-4" />
                                        </span>
                                    )}
                                    <span className="min-w-0 text-xs">
                                        <span className="t-strong block truncate font-semibold">
                                            {form.data.logo?.name ??
                                                'Pilih file logo'}
                                        </span>
                                        <span className="t-muted block text-[11px]">
                                            {form.data.logo
                                                ? 'File baru belum disimpan.'
                                                : settings.logo_path
                                                  ? 'Klik untuk mengganti logo.'
                                                  : 'Belum ada logo.'}
                                        </span>
                                    </span>
                                    <input
                                        ref={logoInputRef}
                                        id="logo"
                                        type="file"
                                        className="sr-only"
                                        accept=".png,.jpg,.jpeg,.webp"
                                        onChange={(event) =>
                                            pickLogo(
                                                event.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                </label>
                                {form.data.logo && (
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-xs shrink-0"
                                        onClick={clearLogo}
                                        aria-label="Hapus pilihan file logo"
                                    >
                                        <X className="h-3 w-3" />
                                        Hapus
                                    </button>
                                )}
                            </div>
                        </Field>
                        <Field
                            label="Favicon"
                            htmlFor="favicon"
                            error={form.errors.favicon}
                        >
                            <div className="flex items-center gap-2">
                                <label className="dropzone flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-3">
                                    {(faviconPreview ??
                                    settings.favicon_url) ? (
                                        <img
                                            src={
                                                faviconPreview ??
                                                settings.favicon_url ??
                                                ''
                                            }
                                            alt="Pratinjau favicon"
                                            className="h-10 w-10 shrink-0 rounded-xl object-contain"
                                        />
                                    ) : (
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                            <ImageIcon className="h-4 w-4" />
                                        </span>
                                    )}
                                    <span className="min-w-0 text-xs">
                                        <span className="t-strong block truncate font-semibold">
                                            {form.data.favicon?.name ??
                                                'Pilih file favicon'}
                                        </span>
                                        <span className="t-muted block text-[11px]">
                                            {form.data.favicon
                                                ? 'File baru belum disimpan.'
                                                : settings.favicon_path
                                                  ? 'Klik untuk mengganti favicon.'
                                                  : 'Belum ada favicon.'}
                                        </span>
                                    </span>
                                    <input
                                        ref={faviconInputRef}
                                        id="favicon"
                                        type="file"
                                        className="sr-only"
                                        accept=".png,.ico"
                                        onChange={(event) =>
                                            pickFavicon(
                                                event.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                </label>
                                {form.data.favicon && (
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-xs shrink-0"
                                        onClick={clearFavicon}
                                        aria-label="Hapus pilihan file favicon"
                                    >
                                        <X className="h-3 w-3" />
                                        Hapus
                                    </button>
                                )}
                            </div>
                        </Field>
                    </div>

                    <p className="t-muted text-[11px]">
                        Tombol Hapus hanya membatalkan file yang baru dipilih.
                        Logo/favicon yang sudah tersimpan tetap dipakai sampai
                        diganti dengan file baru.
                    </p>
                </form>

                <aside className="card space-y-4 p-5 sm:p-6 lg:col-span-4">
                    <div className="flex items-center gap-2">
                        <Palette className="t-brand h-4 w-4" />
                        <h2 className="display t-strong text-base font-bold">
                            Pratinjau
                        </h2>
                    </div>

                    <div className="subcard flex items-center gap-3 p-4">
                        {(logoPreview ?? settings.logo_url) ? (
                            <img
                                src={logoPreview ?? settings.logo_url ?? ''}
                                alt={settings.site_name}
                                className="h-12 w-12 rounded-full object-contain"
                            />
                        ) : (
                            <span
                                className="grid h-12 w-12 place-items-center rounded-full text-white"
                                style={{ background: settings.primary_color }}
                            >
                                <ImageIcon className="h-5 w-5" />
                            </span>
                        )}
                        <div className="min-w-0">
                            <p className="display t-strong truncate text-base font-bold">
                                {form.data.site_name || 'Nama situs'}
                            </p>
                            <p className="t-muted truncate text-[11px]">
                                {form.data.tagline || 'Tagline'}
                            </p>
                        </div>
                    </div>

                    <div className="subcard flex items-center justify-between gap-3 p-3">
                        <div className="min-w-0">
                            <p className="t-strong text-xs font-semibold">
                                Favicon
                            </p>
                            <p className="t-muted truncate text-[11px]">
                                {form.data.favicon?.name ??
                                    (settings.favicon_path
                                        ? 'Favicon tersimpan'
                                        : 'Belum ada favicon')}
                            </p>
                        </div>
                        {(faviconPreview ?? settings.favicon_url) ? (
                            <img
                                src={
                                    faviconPreview ?? settings.favicon_url ?? ''
                                }
                                alt="Pratinjau favicon"
                                className="h-7 w-7 shrink-0 rounded-lg object-contain"
                            />
                        ) : (
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)] text-[var(--text-2)]">
                                <ImageIcon className="h-3.5 w-3.5" />
                            </span>
                        )}
                    </div>

                    <div className="space-y-2 text-xs">
                        <p className="t-strong font-semibold">
                            {form.data.company_name || 'Nama pabrik'}
                        </p>
                        <p className="t-muted">{form.data.address || '—'}</p>
                        <p className="t-muted">{form.data.phone || '—'}</p>
                        <p className="t-muted">{form.data.email || '—'}</p>
                        <p className="t-muted break-all">
                            {form.data.website || '—'}
                        </p>
                    </div>

                    <div
                        className="h-2 rounded-full"
                        style={{ background: form.data.primary_color }}
                    />

                    <EmptyState
                        icon={Palette}
                        title="Langsung dipakai"
                        description="Setelah disimpan, nama dan logo dipakai di topbar, halaman login, favicon, dan title browser."
                    />
                </aside>
            </div>
        </AuthenticatedLayout>
    );
}
