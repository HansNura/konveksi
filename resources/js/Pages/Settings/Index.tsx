import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import FormErrorSummary from '@/Components/ui/FormErrorSummary';
import FormGuide from '@/Components/ui/FormGuide';
import FormSection from '@/Components/ui/FormSection';
import PageHeader from '@/Components/ui/PageHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { Image as ImageIcon, Palette, Save, Upload, X } from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';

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

/** Aturan server: primary_color harus `#RRGGBB`. */
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * Batas panjang mengikuti validasi `SettingController@update` agar pesan
 * client dan server tidak berbeda.
 */
const LIMITS = {
    site_name: 60,
    company_name: 150,
    tagline: 120,
    phone: 30,
    email: 150,
    website: 150,
    address: 255,
} as const;

type TextKey = keyof typeof LIMITS | 'primary_color';

/** Urutan fokus saat validasi client gagal. */
const FIELD_IDS: Record<TextKey, string> = {
    site_name: 'site-name',
    company_name: 'company-name',
    tagline: 'tagline',
    phone: 'phone',
    email: 'email',
    website: 'website',
    address: 'address',
    primary_color: 'primary-color-hex',
};

function LimitHint({
    text,
    value,
    max,
}: {
    text: ReactNode;
    value: string;
    max: number;
}) {
    const full = value.length >= max;

    return (
        <span className="flex flex-wrap items-center justify-between gap-2">
            <span>{text}</span>
            <span
                className={`num shrink-0 text-[10px] ${full ? 'font-semibold text-[var(--bad)]' : 't-muted'}`}
            >
                {value.length}/{max}
            </span>
        </span>
    );
}

export default function SettingsIndex({ settings }: { settings: Settings }) {
    const logoInputRef = useRef<HTMLInputElement>(null);
    const faviconInputRef = useRef<HTMLInputElement>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
    const [clientErrors, setClientErrors] = useState<Record<string, string>>(
        {},
    );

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

    const errors = { ...form.errors, ...clientErrors };
    const previewColor = HEX_COLOR.test(form.data.primary_color)
        ? form.data.primary_color
        : settings.primary_color;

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

    const clearClientError = (key: TextKey) => {
        setClientErrors((current) => {
            if (!current[key]) return current;

            const next = { ...current };
            delete next[key];

            return next;
        });
    };

    const update = (key: TextKey, value: string) => {
        form.setData(key, value);
        clearClientError(key);
    };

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

    /** Validasi ringan di sisi client, sama dengan aturan server. */
    const validate = (): Record<string, string> => {
        const next: Record<string, string> = {};

        if (!form.data.site_name.trim()) {
            next.site_name = 'Nama situs wajib diisi, mis. WildShell.';
        }
        if (!form.data.company_name.trim()) {
            next.company_name =
                'Nama pabrik wajib diisi karena dipakai pada dokumen resmi.';
        }
        if (!HEX_COLOR.test(form.data.primary_color.trim())) {
            next.primary_color =
                'Kode warna harus format hex 6 digit, mis. #f15a29.';
        }
        if (
            form.data.email.trim() !== '' &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.data.email.trim())
        ) {
            next.email = 'Email belum valid. Gunakan format nama@domain.com.';
        }
        if (
            form.data.website.trim() !== '' &&
            !/^https?:\/\/.+/i.test(form.data.website.trim())
        ) {
            next.website =
                'Alamat website harus diawali http:// atau https://.';
        }

        return next;
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const nextErrors = validate();

        if (Object.keys(nextErrors).length > 0) {
            setClientErrors(nextErrors);

            const firstKey = (
                [
                    'site_name',
                    'company_name',
                    'primary_color',
                    'email',
                    'website',
                ] as TextKey[]
            ).find((key) => nextErrors[key]);

            if (firstKey === 'primary_color') {
                document.getElementById('primary-color-hex')?.focus();
            } else if (firstKey) {
                document.getElementById(FIELD_IDS[firstKey])?.focus();
            }

            return;
        }

        setClientErrors({});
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
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        {form.processing ? 'Menyimpan…' : 'Simpan'}
                    </button>
                }
            />

            <div className="grid items-start gap-5 lg:grid-cols-12">
                <form
                    id="brand-settings-form"
                    onSubmit={submit}
                    noValidate
                    className="card space-y-4 p-5 sm:p-6 lg:col-span-8"
                >
                    <FormErrorSummary
                        errors={errors}
                        title="Pengaturan brand belum dapat disimpan"
                        description="Perbaiki isian yang ditandai, lalu tekan Simpan lagi."
                    />

                    <FormGuide
                        title="Panduan singkat"
                        description="Tiga langkah berikut. Bagian bertanda * wajib diisi."
                        columns={3}
                        steps={[
                            {
                                title: 'Isi identitas brand',
                                description:
                                    'Nama situs dipakai di title browser, topbar, dan halaman masuk.',
                            },
                            {
                                title: 'Unggah logo & favicon',
                                description:
                                    'Keduanya opsional dan baru dipakai setelah disimpan.',
                            },
                            {
                                title: 'Lengkapi kontak resmi',
                                description:
                                    'Kontak tampil pada dokumen dan halaman publik.',
                            },
                        ]}
                        note="Perubahan dipakai seluruh tampilan setelah tombol Simpan ditekan. Logo/favicon lama tetap dipakai sampai diganti file baru."
                    />

                    <FormSection
                        step={1}
                        title="Identitas Brand"
                        description="Tentukan nama yang dilihat pengguna dan warna aksen sistem."
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Nama situs / aplikasi"
                                htmlFor="site-name"
                                required
                                error={errors.site_name}
                                hint={
                                    <LimitHint
                                        text="Contoh: WildShell. Tampil di title browser dan topbar."
                                        value={form.data.site_name}
                                        max={LIMITS.site_name}
                                    />
                                }
                            >
                                <input
                                    id="site-name"
                                    className="input"
                                    value={form.data.site_name}
                                    maxLength={LIMITS.site_name}
                                    aria-required="true"
                                    aria-invalid={!!errors.site_name}
                                    aria-describedby={
                                        errors.site_name
                                            ? 'site-name-error'
                                            : undefined
                                    }
                                    onChange={(event) =>
                                        update('site_name', event.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Nama pabrik / perusahaan"
                                htmlFor="company-name"
                                required
                                error={errors.company_name}
                                hint={
                                    <LimitHint
                                        text="Nama legal yang dipakai pada dokumen dan surat jalan."
                                        value={form.data.company_name}
                                        max={LIMITS.company_name}
                                    />
                                }
                            >
                                <input
                                    id="company-name"
                                    className="input"
                                    value={form.data.company_name}
                                    maxLength={LIMITS.company_name}
                                    aria-required="true"
                                    aria-invalid={!!errors.company_name}
                                    aria-describedby={
                                        errors.company_name
                                            ? 'company-name-error'
                                            : undefined
                                    }
                                    onChange={(event) =>
                                        update(
                                            'company_name',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Tagline"
                                htmlFor="tagline"
                                optional
                                error={errors.tagline}
                                className="sm:col-span-2"
                                hint={
                                    <LimitHint
                                        text="Satu kalimat pendek di bawah nama situs. Kosongkan bila tidak perlu."
                                        value={form.data.tagline}
                                        max={LIMITS.tagline}
                                    />
                                }
                            >
                                <input
                                    id="tagline"
                                    className="input"
                                    value={form.data.tagline}
                                    maxLength={LIMITS.tagline}
                                    aria-invalid={!!errors.tagline}
                                    aria-describedby={
                                        errors.tagline
                                            ? 'tagline-error'
                                            : undefined
                                    }
                                    onChange={(event) =>
                                        update('tagline', event.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Warna brand"
                                htmlFor="primary-color-hex"
                                required
                                error={errors.primary_color}
                                className="sm:col-span-2"
                                hint="Format hex 6 digit, mis. #f15a29. Warna ini dipakai untuk tombol utama dan aksen."
                            >
                                <div className="flex gap-2">
                                    <input
                                        id="primary-color"
                                        type="color"
                                        aria-label="Pilih warna brand dari palet"
                                        className="h-10 w-14 shrink-0 cursor-pointer rounded-xl border border-line bg-transparent p-1"
                                        value={
                                            HEX_COLOR.test(
                                                form.data.primary_color,
                                            )
                                                ? form.data.primary_color
                                                : '#000000'
                                        }
                                        onChange={(event) =>
                                            update(
                                                'primary_color',
                                                event.target.value,
                                            )
                                        }
                                    />
                                    <input
                                        id="primary-color-hex"
                                        className="input num min-w-0 flex-1"
                                        aria-label="Kode warna hex"
                                        maxLength={7}
                                        spellCheck={false}
                                        value={form.data.primary_color}
                                        aria-required="true"
                                        aria-invalid={!!errors.primary_color}
                                        aria-describedby={
                                            errors.primary_color
                                                ? 'primary-color-hex-error'
                                                : undefined
                                        }
                                        onChange={(event) =>
                                            update(
                                                'primary_color',
                                                event.target.value,
                                            )
                                        }
                                    />
                                    <span
                                        className="grid w-10 shrink-0 place-items-center rounded-xl border border-line"
                                        style={{ background: previewColor }}
                                        aria-hidden="true"
                                    >
                                        <Palette className="h-4 w-4 text-white mix-blend-difference" />
                                    </span>
                                </div>
                            </Field>
                        </div>
                    </FormSection>

                    <FormSection
                        step={2}
                        title="Logo & Favicon"
                        description="Unggah berkas baru bila ingin mengganti. Kedua berkas ini opsional."
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Logo"
                                htmlFor="logo"
                                optional
                                error={errors.logo}
                                hint="PNG/JPG/WebP maksimal 2 MB. Tampil bulat di topbar dan halaman masuk."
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
                                                <Upload
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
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
                                            aria-invalid={!!errors.logo}
                                            onChange={(event) =>
                                                pickLogo(
                                                    event.target.files?.[0] ??
                                                        null,
                                                )
                                            }
                                        />
                                    </label>
                                    {form.data.logo && (
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-xs min-h-[44px] shrink-0"
                                            onClick={clearLogo}
                                            aria-label="Batalkan pilihan file logo"
                                        >
                                            <X
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                            Hapus
                                        </button>
                                    )}
                                </div>
                            </Field>
                            <Field
                                label="Favicon"
                                htmlFor="favicon"
                                optional
                                error={errors.favicon}
                                hint="PNG/ICO maksimal 512 KB. Tampil di tab browser dan bookmark."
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
                                                <ImageIcon
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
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
                                            aria-invalid={!!errors.favicon}
                                            onChange={(event) =>
                                                pickFavicon(
                                                    event.target.files?.[0] ??
                                                        null,
                                                )
                                            }
                                        />
                                    </label>
                                    {form.data.favicon && (
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-xs min-h-[44px] shrink-0"
                                            onClick={clearFavicon}
                                            aria-label="Batalkan pilihan file favicon"
                                        >
                                            <X
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                            />
                                            Hapus
                                        </button>
                                    )}
                                </div>
                            </Field>
                        </div>

                        <p className="t-muted mt-3 text-[11px]">
                            Tombol Hapus hanya membatalkan file yang baru
                            dipilih. Logo/favicon yang sudah tersimpan tetap
                            dipakai sampai diganti dengan file baru.
                        </p>
                    </FormSection>

                    <FormSection
                        step={3}
                        title="Kontak Resmi"
                        description="Kontak ini dipakai pada dokumen, halaman publik, dan pesan ke pelanggan."
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                                label="Telepon"
                                htmlFor="phone"
                                optional
                                error={errors.phone}
                                hint={
                                    <LimitHint
                                        text="Nomor kantor atau WhatsApp resmi."
                                        value={form.data.phone}
                                        max={LIMITS.phone}
                                    />
                                }
                            >
                                <input
                                    id="phone"
                                    className="input"
                                    inputMode="tel"
                                    value={form.data.phone}
                                    maxLength={LIMITS.phone}
                                    aria-invalid={!!errors.phone}
                                    aria-describedby={
                                        errors.phone ? 'phone-error' : undefined
                                    }
                                    onChange={(event) =>
                                        update('phone', event.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Email"
                                htmlFor="email"
                                optional
                                error={errors.email}
                                hint={
                                    <LimitHint
                                        text="Email resmi yang tercantum di dokumen."
                                        value={form.data.email}
                                        max={LIMITS.email}
                                    />
                                }
                            >
                                <input
                                    id="email"
                                    type="email"
                                    className="input"
                                    value={form.data.email}
                                    maxLength={LIMITS.email}
                                    autoComplete="email"
                                    aria-invalid={!!errors.email}
                                    aria-describedby={
                                        errors.email ? 'email-error' : undefined
                                    }
                                    onChange={(event) =>
                                        update('email', event.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Website"
                                htmlFor="website"
                                optional
                                error={errors.website}
                                className="sm:col-span-2"
                                hint={
                                    <LimitHint
                                        text="Diawali http:// atau https://, mis. https://www.wildshell.id."
                                        value={form.data.website}
                                        max={LIMITS.website}
                                    />
                                }
                            >
                                <input
                                    id="website"
                                    className="input"
                                    placeholder="https://www.wildshell.id"
                                    value={form.data.website}
                                    maxLength={LIMITS.website}
                                    aria-invalid={!!errors.website}
                                    aria-describedby={
                                        errors.website
                                            ? 'website-error'
                                            : undefined
                                    }
                                    onChange={(event) =>
                                        update('website', event.target.value)
                                    }
                                />
                            </Field>
                            <Field
                                label="Alamat"
                                htmlFor="address"
                                optional
                                error={errors.address}
                                className="sm:col-span-2"
                                hint={
                                    <LimitHint
                                        text="Alamat pabrik untuk dokumen dan surat jalan."
                                        value={form.data.address}
                                        max={LIMITS.address}
                                    />
                                }
                            >
                                <textarea
                                    id="address"
                                    className="input min-h-20"
                                    rows={2}
                                    value={form.data.address}
                                    maxLength={LIMITS.address}
                                    aria-invalid={!!errors.address}
                                    aria-describedby={
                                        errors.address
                                            ? 'address-error'
                                            : undefined
                                    }
                                    onChange={(event) =>
                                        update('address', event.target.value)
                                    }
                                />
                            </Field>
                        </div>
                    </FormSection>

                    <div className="space-y-2 border-t border-[var(--border)] pt-4 sm:hidden">
                        <button
                            type="submit"
                            className="btn btn-ink w-full"
                            disabled={form.processing}
                        >
                            <Save className="h-4 w-4" aria-hidden="true" />
                            {form.processing
                                ? 'Menyimpan…'
                                : 'Simpan pengaturan'}
                        </button>
                        <p className="t-muted text-center text-[10px]">
                            Perubahan berlaku di seluruh tampilan setelah
                            disimpan.
                        </p>
                    </div>
                </form>

                <aside className="card space-y-4 p-5 sm:p-6 lg:col-span-4">
                    <div className="flex items-center gap-2">
                        <Palette
                            className="t-brand h-4 w-4"
                            aria-hidden="true"
                        />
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
                                style={{ background: previewColor }}
                            >
                                <ImageIcon
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                />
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
                                <ImageIcon
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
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
                        style={{ background: previewColor }}
                        aria-hidden="true"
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
