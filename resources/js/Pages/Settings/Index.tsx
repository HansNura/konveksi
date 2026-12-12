import EmptyState from '@/Components/ui/EmptyState';
import Field from '@/Components/ui/Field';
import PageHeader from '@/Components/ui/PageHeader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { Image as ImageIcon, Palette, Save, Upload } from 'lucide-react';
import { FormEvent } from 'react';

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

export default function SettingsIndex({ settings }: { settings: Settings }) {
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
                            <label className="dropzone flex cursor-pointer items-center gap-3 p-3">
                                <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                                    <Upload className="h-4 w-4" />
                                </span>
                                <span className="min-w-0 text-xs">
                                    <span className="t-strong block truncate font-semibold">
                                        {form.data.logo?.name ??
                                            'Pilih file logo'}
                                    </span>
                                    <span className="t-muted block text-[11px]">
                                        {settings.logo_path
                                            ? 'Klik untuk mengganti logo.'
                                            : 'Belum ada logo.'}
                                    </span>
                                </span>
                                <input
                                    id="logo"
                                    type="file"
                                    className="sr-only"
                                    accept=".png,.jpg,.jpeg,.webp"
                                    onChange={(event) =>
                                        form.setData(
                                            'logo',
                                            event.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </label>
                        </Field>
                        <Field
                            label="Favicon"
                            htmlFor="favicon"
                            error={form.errors.favicon}
                        >
                            <label className="dropzone flex cursor-pointer items-center gap-3 p-3">
                                <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--text-2)]">
                                    <ImageIcon className="h-4 w-4" />
                                </span>
                                <span className="min-w-0 text-xs">
                                    <span className="t-strong block truncate font-semibold">
                                        {form.data.favicon?.name ??
                                            'Pilih file favicon'}
                                    </span>
                                    <span className="t-muted block text-[11px]">
                                        {settings.favicon_path
                                            ? 'Klik untuk mengganti favicon.'
                                            : 'Belum ada favicon.'}
                                    </span>
                                </span>
                                <input
                                    id="favicon"
                                    type="file"
                                    className="sr-only"
                                    accept=".png,.ico"
                                    onChange={(event) =>
                                        form.setData(
                                            'favicon',
                                            event.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </label>
                        </Field>
                    </div>
                </form>

                <aside className="card space-y-4 p-5 sm:p-6 lg:col-span-4">
                    <div className="flex items-center gap-2">
                        <Palette className="t-brand h-4 w-4" />
                        <h2 className="display t-strong text-base font-bold">
                            Pratinjau
                        </h2>
                    </div>

                    <div className="subcard flex items-center gap-3 p-4">
                        {settings.logo_url ? (
                            <img
                                src={settings.logo_url}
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
