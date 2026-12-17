import CountUp from '@/Components/ui/CountUp';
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
import SectionHeader from '@/Components/ui/SectionHeader';
import StatCard from '@/Components/ui/StatCard';
import TablePagination from '@/Components/ui/TablePagination';
import TableSearch, { useDebouncedValue } from '@/Components/ui/TableSearch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { usePageTab } from '@/lib/usePageTab';
import { usePagination } from '@/lib/usePagination';
import { Head, useForm } from '@inertiajs/react';
import { Handshake, Plus, Store, Users } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Vendor = {
    id: number;
    code: string;
    name: string;
    pic_name?: string;
    phone?: string;
    address?: string;
    term_of_payment?: string;
    is_active: boolean;
};
type Customer = {
    id: number;
    code: string;
    name: string;
    pic_name?: string;
    phone?: string;
    shipping_address?: string;
    email?: string;
    is_active: boolean;
};

/** Termin mengikuti opsi filter agar konsisten di seluruh halaman. */
const TERM_OPTIONS = ['CASH', 'TEMPO 14', 'TEMPO 30', 'TEMPO 45'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StatusBadge({
    active,
    caption,
}: {
    active: boolean;
    caption: string;
}) {
    return (
        <div className="hidden items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 md:flex">
            <span
                className={`grid h-8 w-8 place-items-center rounded-full ${
                    active
                        ? 'bg-[var(--ok-bg)] text-[var(--ok)]'
                        : 'bg-[var(--surface-3)] text-[var(--text-2)]'
                }`}
            >
                <Handshake className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
                <span className="t-muted block text-[9px] font-semibold uppercase tracking-wide">
                    {caption}
                </span>
                <span className="t-strong block text-xs font-bold">
                    {active ? 'Aktif' : 'Nonaktif'}
                </span>
            </span>
        </div>
    );
}

export default function PartnersIndex({
    vendors,
    customers,
    canManage,
}: {
    vendors: Vendor[];
    customers: Customer[];
    canManage: boolean;
}) {
    const activeTab = usePageTab(['vendors', 'customers'] as const, 'vendors');
    const [vendorOpen, setVendorOpen] = useState(false);
    const [customerOpen, setCustomerOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(
        null,
    );
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [termFilter, setTermFilter] = useState('');

    const debouncedQuery = useDebouncedValue(query);
    const filteredVendors = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return vendors.filter((vendor) => {
            if (
                needle &&
                ![vendor.code, vendor.name, vendor.pic_name, vendor.phone]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter === '1' && !vendor.is_active) return false;
            if (statusFilter === '0' && vendor.is_active) return false;
            if (termFilter && vendor.term_of_payment !== termFilter) {
                return false;
            }

            return true;
        });
    }, [vendors, debouncedQuery, statusFilter, termFilter]);
    const filteredCustomers = useMemo(() => {
        const needle = debouncedQuery.trim().toLowerCase();

        return customers.filter((customer) => {
            if (
                needle &&
                ![
                    customer.code,
                    customer.name,
                    customer.pic_name,
                    customer.phone,
                ]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(needle),
                    )
            ) {
                return false;
            }
            if (statusFilter === '1' && !customer.is_active) return false;
            if (statusFilter === '0' && customer.is_active) return false;

            return true;
        });
    }, [customers, debouncedQuery, statusFilter]);
    const vendorPagination = usePagination(filteredVendors);
    const customerPagination = usePagination(filteredCustomers);
    const activeVendors = vendors.filter((vendor) => vendor.is_active).length;
    const activeCustomers = customers.filter(
        (customer) => customer.is_active,
    ).length;
    const activeFilters = [query.trim(), statusFilter, termFilter].filter(
        Boolean,
    ).length;

    const resetFilters = () => {
        setQuery('');
        setStatusFilter('');
        setTermFilter('');
    };

    const statusLabels: Record<string, string> = {
        '1': 'Aktif',
        '0': 'Nonaktif',
    };
    const filterChips: FilterChip[] = [];

    if (query.trim()) {
        filterChips.push({
            key: 'query',
            label: `Cari: “${query.trim()}”`,
            onClear: () => setQuery(''),
        });
    }
    if (statusFilter) {
        filterChips.push({
            key: 'status',
            label: `Status: ${statusLabels[statusFilter] ?? statusFilter}`,
            onClear: () => setStatusFilter(''),
        });
    }
    // Termin pembayaran hanya melekat pada vendor, jadi chip-nya hanya
    // ditampilkan pada tab Vendor.
    if (termFilter && activeTab === 'vendors') {
        filterChips.push({
            key: 'term',
            label: `Termin: ${termFilter}`,
            onClear: () => setTermFilter(''),
        });
    }

    const isVendors = activeTab === 'vendors';
    const filterSummary = isVendors
        ? `${filteredVendors.length} dari ${vendors.length} vendor`
        : `${filteredCustomers.length} dari ${customers.length} pelanggan`;

    const vendorForm = useForm({
        code: '',
        name: '',
        pic_name: '',
        phone: '',
        address: '',
        term_of_payment: 'CASH',
        is_active: true,
    });
    const customerForm = useForm({
        code: '',
        name: '',
        pic_name: '',
        phone: '',
        shipping_address: '',
        email: '',
        is_active: true,
    });

    const closeVendorForm = () => {
        setVendorOpen(false);
        setEditingVendor(null);
        vendorForm.reset();
        vendorForm.clearErrors();
    };

    const closeCustomerForm = () => {
        setCustomerOpen(false);
        setEditingCustomer(null);
        customerForm.reset();
        customerForm.clearErrors();
    };

    const openCreateVendor = () => {
        setEditingVendor(null);
        vendorForm.reset();
        vendorForm.clearErrors();
        setVendorOpen(true);
    };

    const openCreateCustomer = () => {
        setEditingCustomer(null);
        customerForm.reset();
        customerForm.clearErrors();
        setCustomerOpen(true);
    };

    const editVendor = (vendor: Vendor) => {
        setEditingVendor(vendor);
        vendorForm.setData({
            code: vendor.code,
            name: vendor.name,
            pic_name: vendor.pic_name ?? '',
            phone: vendor.phone ?? '',
            address: vendor.address ?? '',
            term_of_payment: vendor.term_of_payment ?? 'CASH',
            is_active: vendor.is_active,
        });
        vendorForm.clearErrors();
        setVendorOpen(true);
    };

    const editCustomer = (customer: Customer) => {
        setEditingCustomer(customer);
        customerForm.setData({
            code: customer.code,
            name: customer.name,
            pic_name: customer.pic_name ?? '',
            phone: customer.phone ?? '',
            shipping_address: customer.shipping_address ?? '',
            email: customer.email ?? '',
            is_active: customer.is_active,
        });
        customerForm.clearErrors();
        setCustomerOpen(true);
    };

    /** Validasi client disamakan dengan aturan validasi server vendor. */
    const validateVendor = (): boolean => {
        vendorForm.clearErrors();

        if (!vendorForm.data.code.trim()) {
            vendorForm.setError(
                'code',
                'Isi kode vendor, misalnya VND-001. Kode dipakai di dokumen pengadaan.',
            );

            return false;
        }

        if (vendorForm.data.code.trim().length > 30) {
            vendorForm.setError('code', 'Kode vendor maksimal 30 karakter.');

            return false;
        }

        if (!vendorForm.data.name.trim()) {
            vendorForm.setError(
                'name',
                'Isi nama vendor atau perusahaan pemasok.',
            );

            return false;
        }

        if (vendorForm.data.name.trim().length > 150) {
            vendorForm.setError('name', 'Nama vendor maksimal 150 karakter.');

            return false;
        }

        if (vendorForm.data.pic_name.length > 100) {
            vendorForm.setError('pic_name', 'Nama PIC maksimal 100 karakter.');

            return false;
        }

        if (vendorForm.data.phone.length > 30) {
            vendorForm.setError(
                'phone',
                'Telepon maksimal 30 karakter. Tulis satu nomor utama saja.',
            );

            return false;
        }

        if (vendorForm.data.term_of_payment.length > 50) {
            vendorForm.setError(
                'term_of_payment',
                'Termin maksimal 50 karakter.',
            );

            return false;
        }

        return true;
    };

    /** Validasi client disamakan dengan aturan validasi server pelanggan. */
    const validateCustomer = (): boolean => {
        customerForm.clearErrors();

        if (!customerForm.data.code.trim()) {
            customerForm.setError(
                'code',
                'Isi kode pelanggan, misalnya PLG-001. Kode dipakai di surat jalan.',
            );

            return false;
        }

        if (customerForm.data.code.trim().length > 30) {
            customerForm.setError(
                'code',
                'Kode pelanggan maksimal 30 karakter.',
            );

            return false;
        }

        if (!customerForm.data.name.trim()) {
            customerForm.setError('name', 'Isi nama pelanggan atau nama toko.');

            return false;
        }

        if (customerForm.data.name.trim().length > 150) {
            customerForm.setError(
                'name',
                'Nama pelanggan maksimal 150 karakter.',
            );

            return false;
        }

        if (customerForm.data.pic_name.length > 100) {
            customerForm.setError(
                'pic_name',
                'Nama PIC maksimal 100 karakter.',
            );

            return false;
        }

        if (customerForm.data.phone.length > 30) {
            customerForm.setError(
                'phone',
                'Telepon maksimal 30 karakter. Tulis satu nomor utama saja.',
            );

            return false;
        }

        if (
            customerForm.data.email.trim() !== '' &&
            !EMAIL_PATTERN.test(customerForm.data.email.trim())
        ) {
            customerForm.setError(
                'email',
                'Format email belum benar. Contoh: admin@toko.co.id.',
            );

            return false;
        }

        if (customerForm.data.email.length > 150) {
            customerForm.setError('email', 'Email maksimal 150 karakter.');

            return false;
        }

        return true;
    };

    const submitVendor = (event: FormEvent) => {
        event.preventDefault();

        if (!validateVendor()) return;

        const options = {
            onSuccess: () => {
                vendorForm.reset();
                closeVendorForm();
            },
        };

        if (editingVendor) {
            vendorForm.put(
                route('partners.vendors.update', editingVendor.id),
                options,
            );
            return;
        }

        vendorForm.post(route('partners.vendors.store'), options);
    };
    const submitCustomer = (event: FormEvent) => {
        event.preventDefault();

        if (!validateCustomer()) return;

        const options = {
            onSuccess: () => {
                customerForm.reset();
                closeCustomerForm();
            },
        };

        if (editingCustomer) {
            customerForm.put(
                route('partners.customers.update', editingCustomer.id),
                options,
            );
            return;
        }

        customerForm.post(route('partners.customers.store'), options);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Vendor & Pelanggan" />

            <PageHeader
                title="Vendor & Pelanggan"
                subtitle="Direktori mitra pengadaan dan pengiriman."
                breadcrumb={[{ label: 'Inventori' }, { label: 'Mitra' }]}
            />

            <div className="mb-5">
                <PageTabs
                    ariaLabel="Tampilan mitra"
                    tabs={[
                        {
                            label: 'Vendor',
                            href: route('partners.index', { tab: 'vendors' }),
                            active: activeTab === 'vendors',
                        },
                        {
                            label: 'Pelanggan',
                            href: route('partners.index', { tab: 'customers' }),
                            active: activeTab === 'customers',
                        },
                    ]}
                />
            </div>

            <KpiGrid>
                <StatCard
                    label="Vendor"
                    value={<CountUp value={vendors.length} />}
                    icon={Store}
                    tone="brand"
                    hint={`${activeVendors} aktif`}
                />
                <StatCard
                    label="Pelanggan"
                    value={<CountUp value={customers.length} />}
                    icon={Users}
                    tone="info"
                    hint={`${activeCustomers} aktif`}
                />
                <StatCard
                    label="Mitra aktif"
                    value={<CountUp value={activeVendors + activeCustomers} />}
                    icon={Handshake}
                    tone="ok"
                />
                <StatCard
                    label="Tanpa kontak"
                    value={
                        <CountUp
                            value={
                                vendors.filter(
                                    (vendor) =>
                                        !vendor.phone && !vendor.pic_name,
                                ).length +
                                customers.filter(
                                    (customer) =>
                                        !customer.phone && !customer.pic_name,
                                ).length
                            }
                        />
                    }
                    icon={Users}
                    tone="warn"
                />
            </KpiGrid>

            <FilterCard
                title="Filter Mitra"
                description="Saring direktori vendor atau pelanggan pada tab aktif."
                summary={filterSummary}
                chips={filterChips}
                emptyText="Menampilkan semua mitra pada tab ini."
            >
                <FilterBar
                    columns={3}
                    action={
                        <FilterReset
                            onClick={resetFilters}
                            activeCount={activeFilters}
                        />
                    }
                >
                    <TableSearch
                        value={query}
                        onChange={setQuery}
                        placeholder="Cari nama, kode, PIC, telepon…"
                    />
                    <FilterSelect
                        label="Filter status mitra"
                        value={statusFilter}
                        onChange={setStatusFilter}
                        allLabel="Semua status"
                        options={[
                            { value: '1', label: 'Aktif' },
                            { value: '0', label: 'Nonaktif' },
                        ]}
                    />
                    <FilterSelect
                        label="Filter termin vendor"
                        value={termFilter}
                        onChange={setTermFilter}
                        allLabel="Semua termin"
                        options={[
                            { value: 'CASH', label: 'CASH' },
                            { value: 'TEMPO 14', label: 'TEMPO 14' },
                            { value: 'TEMPO 30', label: 'TEMPO 30' },
                            { value: 'TEMPO 45', label: 'TEMPO 45' },
                        ]}
                    />
                </FilterBar>
            </FilterCard>

            <div className="flex flex-col gap-5">
                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'vendors'}
                >
                    <SectionHeader
                        title="Vendor"
                        description="Pemasok bahan, jasa, dan subkon."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredVendors.length} vendor
                                </span>
                                {canManage && (
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={openCreateVendor}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Tambah Vendor
                                    </button>
                                )}
                            </>
                        }
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Nama</th>
                                    <th scope="col">Kontak</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {vendorPagination.paged.map((vendor) => (
                                    <tr key={vendor.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {vendor.name}
                                            </p>
                                            <p className="t-muted font-mono text-[11px]">
                                                {vendor.code} ·{' '}
                                                {vendor.term_of_payment ?? '—'}
                                            </p>
                                        </td>
                                        <td>
                                            <p className="t-body">
                                                {vendor.pic_name ?? '—'}
                                            </p>
                                            <p className="t-muted text-[11px]">
                                                {vendor.phone ?? '—'}
                                            </p>
                                        </td>
                                        <td>
                                            <span
                                                className={`chip ${
                                                    vendor.is_active
                                                        ? 'chip-ok'
                                                        : 'chip-neutral'
                                                }`}
                                            >
                                                {vendor.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            {canManage && (
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        editVendor(vendor)
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {filteredVendors.length === 0 && (
                                    <tr>
                                        <td colSpan={4}>
                                            <EmptyState
                                                icon={Store}
                                                title="Belum ada vendor"
                                                description="Vendor pengadaan yang ditambahkan akan tampil di sini."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={vendorPagination.page}
                        pageCount={vendorPagination.pageCount}
                        total={vendorPagination.total}
                        perPage={vendorPagination.perPage}
                        start={vendorPagination.start}
                        onPageChange={vendorPagination.setPage}
                        onPerPageChange={vendorPagination.setPerPage}
                        label="vendor"
                    />
                </section>

                <section
                    className="card min-w-0 p-5 sm:p-6"
                    hidden={activeTab !== 'customers'}
                >
                    <SectionHeader
                        title="Pelanggan"
                        description="Pembeli produk dan penerima kiriman."
                        action={
                            <>
                                <span className="chip chip-neutral">
                                    {filteredCustomers.length} pelanggan
                                </span>
                                {canManage && (
                                    <button
                                        type="button"
                                        className="btn btn-ink btn-sm"
                                        onClick={openCreateCustomer}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Tambah Pelanggan
                                    </button>
                                )}
                            </>
                        }
                    />

                    <p className="table-hint">
                        Geser ke samping untuk kolom lain →
                    </p>

                    <div className="table-wrap">
                        <table className="data">
                            <thead>
                                <tr>
                                    <th scope="col">Nama</th>
                                    <th scope="col">Kontak</th>
                                    <th scope="col">Status</th>
                                    <th scope="col" className="text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {customerPagination.paged.map((customer) => (
                                    <tr key={customer.id}>
                                        <td>
                                            <p className="t-strong font-semibold">
                                                {customer.name}
                                            </p>
                                            <p className="t-muted font-mono text-[11px]">
                                                {customer.code}
                                            </p>
                                        </td>
                                        <td>
                                            <p className="t-body">
                                                {customer.pic_name ?? '—'} ·{' '}
                                                {customer.phone ?? '—'}
                                            </p>
                                            <p className="t-muted text-[11px]">
                                                {customer.shipping_address ??
                                                    customer.email ??
                                                    '—'}
                                            </p>
                                        </td>
                                        <td>
                                            <span
                                                className={`chip ${
                                                    customer.is_active
                                                        ? 'chip-ok'
                                                        : 'chip-neutral'
                                                }`}
                                            >
                                                {customer.is_active
                                                    ? 'Aktif'
                                                    : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="text-right">
                                            {canManage && (
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-xs"
                                                    onClick={() =>
                                                        editCustomer(customer)
                                                    }
                                                >
                                                    Ubah
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}

                                {filteredCustomers.length === 0 && (
                                    <tr>
                                        <td colSpan={4}>
                                            <EmptyState
                                                icon={Users}
                                                title="Belum ada pelanggan"
                                                description="Pelanggan yang ditambahkan akan tampil di sini."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <TablePagination
                        page={customerPagination.page}
                        pageCount={customerPagination.pageCount}
                        total={customerPagination.total}
                        perPage={customerPagination.perPage}
                        start={customerPagination.start}
                        onPageChange={customerPagination.setPage}
                        onPerPageChange={customerPagination.setPerPage}
                        label="pelanggan"
                    />
                </section>
            </div>

            {canManage && (
                <FormDialog
                    open={vendorOpen}
                    size="form"
                    title={
                        editingVendor
                            ? `Ubah Vendor ${editingVendor.code}`
                            : 'Form Vendor Baru'
                    }
                    description={
                        editingVendor
                            ? 'Perbarui identitas, kontak, dan termin vendor. Kode tetap dipakai di dokumen pengadaan.'
                            : 'Lengkapi identitas, kontak, alamat, dan termin vendor pengadaan.'
                    }
                    submitLabel={
                        editingVendor
                            ? 'Simpan Perubahan Vendor'
                            : 'Tambah Vendor'
                    }
                    processing={vendorForm.processing}
                    onClose={closeVendorForm}
                    onSubmit={submitVendor}
                    headerExtra={
                        <StatusBadge
                            active={
                                editingVendor ? editingVendor.is_active : true
                            }
                            caption={
                                editingVendor ? 'Status vendor' : 'Status awal'
                            }
                        />
                    }
                    footerNote={
                        <span className="flex items-start gap-1.5">
                            <Store className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {editingVendor ? (
                                <span>
                                    Vendor aktif:{' '}
                                    <strong className="t-strong">
                                        {editingVendor.name}
                                    </strong>{' '}
                                    ({editingVendor.code})
                                </span>
                            ) : (
                                <span>
                                    Vendor baru otomatis aktif setelah disimpan.
                                </span>
                            )}
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={vendorForm.errors}
                            title="Vendor belum dapat disimpan"
                            description="Perbaiki isian bertanda di bawah, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah. Bagian bertanda * wajib diisi."
                            columns={3}
                            steps={[
                                {
                                    title: 'Isi identitas vendor',
                                    description:
                                        'Kode dan nama dipakai pada dokumen pengadaan; kode harus unik.',
                                },
                                {
                                    title: 'Lengkapi kontak & alamat',
                                    description:
                                        'PIC dan telepon memudahkan gudang menghubungi vendor saat barang datang.',
                                },
                                {
                                    title: 'Tetapkan termin & status',
                                    description:
                                        'Termin menentukan jatuh tempo hutang; status nonaktif menyembunyikan vendor dari pilihan pengadaan.',
                                },
                            ]}
                            note="Vendor nonaktif tetap tersimpan beserta riwayat dokumennya, hanya tidak muncul saat membuat PO."
                        />

                        <FormSection
                            step={1}
                            title="Identitas Vendor"
                            description="Tulis identitas pemasok seperti yang tercetak di dokumen resmi."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Kode vendor"
                                    htmlFor="vendor-code"
                                    required
                                    error={vendorForm.errors.code}
                                    hint="Kode unik, maksimal 30 karakter. Contoh: VND-001."
                                    className="md:col-span-5"
                                >
                                    <input
                                        id="vendor-code"
                                        name="code"
                                        className="input"
                                        maxLength={30}
                                        placeholder="VND-001"
                                        value={vendorForm.data.code}
                                        aria-invalid={!!vendorForm.errors.code}
                                        onChange={(event) => {
                                            vendorForm.setData(
                                                'code',
                                                event.target.value,
                                            );
                                            vendorForm.clearErrors('code');
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Nama vendor"
                                    htmlFor="vendor-name"
                                    required
                                    error={vendorForm.errors.name}
                                    hint="Nama badan usaha atau pemasok. Maksimal 150 karakter."
                                    className="md:col-span-7"
                                >
                                    <input
                                        id="vendor-name"
                                        name="name"
                                        className="input"
                                        maxLength={150}
                                        placeholder="Contoh: PT Sumber Tekstil"
                                        value={vendorForm.data.name}
                                        aria-invalid={!!vendorForm.errors.name}
                                        onChange={(event) => {
                                            vendorForm.setData(
                                                'name',
                                                event.target.value,
                                            );
                                            vendorForm.clearErrors('name');
                                        }}
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Kontak & Alamat"
                            description="Isi kontak yang bisa dihubungi dan alamat pengiriman vendor."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Nama PIC"
                                    htmlFor="vendor-pic"
                                    optional
                                    error={vendorForm.errors.pic_name}
                                    hint="Orang yang dihubungi saat penerimaan barang. Maksimal 100 karakter."
                                    className="md:col-span-6"
                                >
                                    <input
                                        id="vendor-pic"
                                        name="pic_name"
                                        className="input"
                                        maxLength={100}
                                        placeholder="Contoh: Pak Andi"
                                        value={vendorForm.data.pic_name}
                                        aria-invalid={
                                            !!vendorForm.errors.pic_name
                                        }
                                        onChange={(event) => {
                                            vendorForm.setData(
                                                'pic_name',
                                                event.target.value,
                                            );
                                            vendorForm.clearErrors('pic_name');
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Telepon"
                                    htmlFor="vendor-phone"
                                    optional
                                    error={vendorForm.errors.phone}
                                    hint="Nomor aktif, boleh dengan spasi atau tanda hubung. Maksimal 30 karakter."
                                    className="md:col-span-6"
                                >
                                    <input
                                        id="vendor-phone"
                                        name="phone"
                                        type="tel"
                                        inputMode="tel"
                                        className="input"
                                        maxLength={30}
                                        placeholder="Contoh: 0812-3456-7890"
                                        value={vendorForm.data.phone}
                                        aria-invalid={!!vendorForm.errors.phone}
                                        onChange={(event) => {
                                            vendorForm.setData(
                                                'phone',
                                                event.target.value,
                                            );
                                            vendorForm.clearErrors('phone');
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Alamat vendor"
                                    htmlFor="vendor-address"
                                    optional
                                    error={vendorForm.errors.address}
                                    hint="Alamat kantor atau gudang vendor. Dipakai untuk surat jalan dan penagihan."
                                    className="md:col-span-12"
                                >
                                    <textarea
                                        id="vendor-address"
                                        name="address"
                                        rows={3}
                                        className="input"
                                        placeholder="Jalan, nomor, kota, kode pos…"
                                        value={vendorForm.data.address}
                                        aria-invalid={
                                            !!vendorForm.errors.address
                                        }
                                        onChange={(event) => {
                                            vendorForm.setData(
                                                'address',
                                                event.target.value,
                                            );
                                            vendorForm.clearErrors('address');
                                        }}
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Termin & Status"
                            description="Termin menentukan jatuh tempo pembayaran; status menentukan vendor muncul di pilihan pengadaan."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Termin pembayaran"
                                    htmlFor="vendor-term"
                                    optional
                                    error={vendorForm.errors.term_of_payment}
                                    hint="Pilihan sama dengan filter termin. Kosongkan bila belum disepakati."
                                    className="md:col-span-6"
                                >
                                    <select
                                        id="vendor-term"
                                        className="select"
                                        value={vendorForm.data.term_of_payment}
                                        aria-invalid={
                                            !!vendorForm.errors.term_of_payment
                                        }
                                        onChange={(event) => {
                                            vendorForm.setData(
                                                'term_of_payment',
                                                event.target.value,
                                            );
                                            vendorForm.clearErrors(
                                                'term_of_payment',
                                            );
                                        }}
                                    >
                                        <option value="">
                                            — Belum diatur —
                                        </option>
                                        {TERM_OPTIONS.map((term) => (
                                            <option key={term} value={term}>
                                                {term}
                                            </option>
                                        ))}
                                        {vendorForm.data.term_of_payment !==
                                            '' &&
                                            !TERM_OPTIONS.includes(
                                                vendorForm.data.term_of_payment,
                                            ) && (
                                                <option
                                                    value={
                                                        vendorForm.data
                                                            .term_of_payment
                                                    }
                                                >
                                                    {
                                                        vendorForm.data
                                                            .term_of_payment
                                                    }
                                                </option>
                                            )}
                                    </select>
                                </Field>

                                <div className="md:col-span-6">
                                    {editingVendor ? (
                                        <div>
                                            <p className="label mb-1 flex items-center gap-1.5">
                                                Status vendor
                                                <span className="chip chip-neutral text-[9px]">
                                                    {vendorForm.data.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </p>
                                            <label className="t-body flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                                                <input
                                                    id="vendor-active"
                                                    name="is_active"
                                                    type="checkbox"
                                                    className="mt-0.5"
                                                    checked={
                                                        vendorForm.data
                                                            .is_active
                                                    }
                                                    aria-invalid={
                                                        !!vendorForm.errors
                                                            .is_active
                                                    }
                                                    onChange={(event) =>
                                                        vendorForm.setData(
                                                            'is_active',
                                                            event.target
                                                                .checked,
                                                        )
                                                    }
                                                />
                                                <span>
                                                    Vendor aktif
                                                    <span className="t-muted mt-0.5 block text-[11px]">
                                                        Hilangkan centang untuk
                                                        menonaktifkan tanpa
                                                        menghapus data.
                                                    </span>
                                                </span>
                                            </label>
                                            {vendorForm.errors.is_active ? (
                                                <p
                                                    className="mt-1 text-[11px] font-medium"
                                                    style={{
                                                        color: 'var(--bad)',
                                                    }}
                                                    role="alert"
                                                >
                                                    {
                                                        vendorForm.errors
                                                            .is_active
                                                    }
                                                </p>
                                            ) : (
                                                <p className="t-muted mt-1 text-[11px]">
                                                    Nonaktif menyembunyikan
                                                    vendor dari pilihan
                                                    pengadaan, data lama tetap
                                                    tersimpan.
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                            <p className="t-strong text-xs font-semibold">
                                                Vendor baru otomatis aktif
                                            </p>
                                            <p className="t-muted mt-0.5 text-[11px] leading-relaxed">
                                                Nonaktifkan lewat tombol Ubah
                                                bila vendor berhenti bekerja
                                                sama.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </FormSection>
                    </div>
                </FormDialog>
            )}

            {canManage && (
                <FormDialog
                    open={customerOpen}
                    size="form"
                    title={
                        editingCustomer
                            ? `Ubah Pelanggan ${editingCustomer.code}`
                            : 'Form Pelanggan Baru'
                    }
                    description={
                        editingCustomer
                            ? 'Perbarui identitas, kontak, dan alamat kirim pelanggan. Kode tetap dipakai di surat jalan.'
                            : 'Lengkapi identitas, kontak, dan alamat kirim pelanggan.'
                    }
                    submitLabel={
                        editingCustomer
                            ? 'Simpan Perubahan Pelanggan'
                            : 'Tambah Pelanggan'
                    }
                    processing={customerForm.processing}
                    onClose={closeCustomerForm}
                    onSubmit={submitCustomer}
                    headerExtra={
                        <StatusBadge
                            active={
                                editingCustomer
                                    ? editingCustomer.is_active
                                    : true
                            }
                            caption={
                                editingCustomer
                                    ? 'Status pelanggan'
                                    : 'Status awal'
                            }
                        />
                    }
                    footerNote={
                        <span className="flex items-start gap-1.5">
                            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {editingCustomer ? (
                                <span>
                                    Pelanggan aktif:{' '}
                                    <strong className="t-strong">
                                        {editingCustomer.name}
                                    </strong>{' '}
                                    ({editingCustomer.code})
                                </span>
                            ) : (
                                <span>
                                    Pelanggan baru otomatis aktif setelah
                                    disimpan.
                                </span>
                            )}
                        </span>
                    }
                >
                    <div className="space-y-4 sm:space-y-5">
                        <FormErrorSummary
                            errors={customerForm.errors}
                            title="Pelanggan belum dapat disimpan"
                            description="Perbaiki isian bertanda di bawah, lalu simpan ulang."
                        />

                        <FormGuide
                            title="Panduan singkat"
                            description="Tiga langkah. Bagian bertanda * wajib diisi."
                            columns={3}
                            steps={[
                                {
                                    title: 'Isi identitas pelanggan',
                                    description:
                                        'Kode dan nama tercetak di surat jalan; kode harus unik.',
                                },
                                {
                                    title: 'Lengkapi kontak & alamat kirim',
                                    description:
                                        'Alamat kirim dipakai gudang saat membuat surat jalan.',
                                },
                                {
                                    title: 'Periksa status pelanggan',
                                    description:
                                        'Pelanggan nonaktif tidak muncul di pilihan pengiriman.',
                                },
                            ]}
                            note="Pelanggan tidak memakai termin pembayaran; termin hanya tersedia untuk vendor."
                        />

                        <FormSection
                            step={1}
                            title="Identitas Pelanggan"
                            description="Tulis identitas pembeli seperti yang dipakai di dokumen penjualan."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Kode pelanggan"
                                    htmlFor="customer-code"
                                    required
                                    error={customerForm.errors.code}
                                    hint="Kode unik, maksimal 30 karakter. Contoh: PLG-001."
                                    className="md:col-span-5"
                                >
                                    <input
                                        id="customer-code"
                                        name="code"
                                        className="input"
                                        maxLength={30}
                                        placeholder="PLG-001"
                                        value={customerForm.data.code}
                                        aria-invalid={
                                            !!customerForm.errors.code
                                        }
                                        onChange={(event) => {
                                            customerForm.setData(
                                                'code',
                                                event.target.value,
                                            );
                                            customerForm.clearErrors('code');
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Nama pelanggan"
                                    htmlFor="customer-name"
                                    required
                                    error={customerForm.errors.name}
                                    hint="Nama toko atau instansi. Maksimal 150 karakter."
                                    className="md:col-span-7"
                                >
                                    <input
                                        id="customer-name"
                                        name="name"
                                        className="input"
                                        maxLength={150}
                                        placeholder="Contoh: Toko Berkah Jaya"
                                        value={customerForm.data.name}
                                        aria-invalid={
                                            !!customerForm.errors.name
                                        }
                                        onChange={(event) => {
                                            customerForm.setData(
                                                'name',
                                                event.target.value,
                                            );
                                            customerForm.clearErrors('name');
                                        }}
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={2}
                            title="Kontak & Alamat Kirim"
                            description="Isi kontak yang bisa dihubungi dan alamat tujuan kiriman."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <Field
                                    label="Nama PIC"
                                    htmlFor="customer-pic"
                                    optional
                                    error={customerForm.errors.pic_name}
                                    hint="Orang yang menerima barang. Maksimal 100 karakter."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="customer-pic"
                                        name="pic_name"
                                        className="input"
                                        maxLength={100}
                                        placeholder="Contoh: Bu Sari"
                                        value={customerForm.data.pic_name}
                                        aria-invalid={
                                            !!customerForm.errors.pic_name
                                        }
                                        onChange={(event) => {
                                            customerForm.setData(
                                                'pic_name',
                                                event.target.value,
                                            );
                                            customerForm.clearErrors(
                                                'pic_name',
                                            );
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Telepon"
                                    htmlFor="customer-phone"
                                    optional
                                    error={customerForm.errors.phone}
                                    hint="Nomor aktif, boleh dengan spasi atau tanda hubung. Maksimal 30 karakter."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="customer-phone"
                                        name="phone"
                                        type="tel"
                                        inputMode="tel"
                                        className="input"
                                        maxLength={30}
                                        placeholder="Contoh: 0812-3456-7890"
                                        value={customerForm.data.phone}
                                        aria-invalid={
                                            !!customerForm.errors.phone
                                        }
                                        onChange={(event) => {
                                            customerForm.setData(
                                                'phone',
                                                event.target.value,
                                            );
                                            customerForm.clearErrors('phone');
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Email"
                                    htmlFor="customer-email"
                                    optional
                                    error={customerForm.errors.email}
                                    hint="Dipakai mengirim surat jalan atau invoice. Maksimal 150 karakter."
                                    className="md:col-span-4"
                                >
                                    <input
                                        id="customer-email"
                                        name="email"
                                        type="email"
                                        maxLength={150}
                                        className="input"
                                        placeholder="Contoh: admin@toko.co.id"
                                        value={customerForm.data.email}
                                        aria-invalid={
                                            !!customerForm.errors.email
                                        }
                                        onChange={(event) => {
                                            customerForm.setData(
                                                'email',
                                                event.target.value,
                                            );
                                            customerForm.clearErrors('email');
                                        }}
                                    />
                                </Field>

                                <Field
                                    label="Alamat kirim"
                                    htmlFor="customer-address"
                                    optional
                                    error={customerForm.errors.shipping_address}
                                    hint="Alamat tujuan kirim yang tercetak di surat jalan."
                                    className="md:col-span-12"
                                >
                                    <textarea
                                        id="customer-address"
                                        name="shipping_address"
                                        rows={3}
                                        className="input"
                                        placeholder="Jalan, nomor, kota, kode pos…"
                                        value={
                                            customerForm.data.shipping_address
                                        }
                                        aria-invalid={
                                            !!customerForm.errors
                                                .shipping_address
                                        }
                                        onChange={(event) => {
                                            customerForm.setData(
                                                'shipping_address',
                                                event.target.value,
                                            );
                                            customerForm.clearErrors(
                                                'shipping_address',
                                            );
                                        }}
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        <FormSection
                            step={3}
                            title="Status Pelanggan"
                            description="Status menentukan pelanggan muncul di pilihan pengiriman."
                        >
                            <div className="grid gap-4 md:grid-cols-12">
                                <div className="md:col-span-6">
                                    {editingCustomer ? (
                                        <div>
                                            <p className="label mb-1 flex items-center gap-1.5">
                                                Status pelanggan
                                                <span className="chip chip-neutral text-[9px]">
                                                    {customerForm.data.is_active
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </p>
                                            <label className="t-body flex items-start gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                                                <input
                                                    id="customer-active"
                                                    name="is_active"
                                                    type="checkbox"
                                                    className="mt-0.5"
                                                    checked={
                                                        customerForm.data
                                                            .is_active
                                                    }
                                                    aria-invalid={
                                                        !!customerForm.errors
                                                            .is_active
                                                    }
                                                    onChange={(event) =>
                                                        customerForm.setData(
                                                            'is_active',
                                                            event.target
                                                                .checked,
                                                        )
                                                    }
                                                />
                                                <span>
                                                    Pelanggan aktif
                                                    <span className="t-muted mt-0.5 block text-[11px]">
                                                        Hilangkan centang untuk
                                                        menonaktifkan tanpa
                                                        menghapus data.
                                                    </span>
                                                </span>
                                            </label>
                                            {customerForm.errors.is_active ? (
                                                <p
                                                    className="mt-1 text-[11px] font-medium"
                                                    style={{
                                                        color: 'var(--bad)',
                                                    }}
                                                    role="alert"
                                                >
                                                    {
                                                        customerForm.errors
                                                            .is_active
                                                    }
                                                </p>
                                            ) : (
                                                <p className="t-muted mt-1 text-[11px]">
                                                    Nonaktif menyembunyikan
                                                    pelanggan dari pilihan
                                                    pengiriman, data lama tetap
                                                    tersimpan.
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                                            <p className="t-strong text-xs font-semibold">
                                                Pelanggan baru otomatis aktif
                                            </p>
                                            <p className="t-muted mt-0.5 text-[11px] leading-relaxed">
                                                Nonaktifkan lewat tombol Ubah
                                                bila pelanggan berhenti
                                                berlangganan.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </FormSection>
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
