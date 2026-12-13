import CountUp from '@/Components/ui/CountUp';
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

type FormErrors = Record<string, string | undefined>;

/** Termin mengikuti opsi filter agar konsisten di seluruh halaman. */
const TERM_OPTIONS = ['CASH', 'TEMPO 14', 'TEMPO 30', 'TEMPO 45'];

const VENDOR_FIELDS = [
    'code',
    'name',
    'pic_name',
    'phone',
    'term_of_payment',
    // `is_active` tidak didaftarkan agar errornya tampil di banner checkbox.
];
// `is_active` sengaja tidak didaftarkan agar errornya tampil di banner
// (checkbox hanya punya aria-invalid, tanpa slot pesan).
const CUSTOMER_FIELDS = [
    'code',
    'name',
    'pic_name',
    'phone',
    'email',
    'shipping_address',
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
    };

    const closeCustomerForm = () => {
        setCustomerOpen(false);
        setEditingCustomer(null);
        customerForm.reset();
    };

    const openCreateVendor = () => {
        setEditingVendor(null);
        vendorForm.reset();
        setVendorOpen(true);
    };

    const openCreateCustomer = () => {
        setEditingCustomer(null);
        customerForm.reset();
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
        setCustomerOpen(true);
    };

    const submitVendor = (event: FormEvent) => {
        event.preventDefault();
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
                    columns={4}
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
                    title={editingVendor ? 'Ubah Vendor' : 'Tambah Vendor'}
                    description="Vendor pengadaan bahan, jasa, dan subkon."
                    submitLabel="Simpan"
                    processing={vendorForm.processing}
                    size="lg"
                    onClose={closeVendorForm}
                    onSubmit={submitVendor}
                >
                    <UnseenErrors
                        errors={vendorForm.errors}
                        seen={VENDOR_FIELDS}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Kode vendor"
                            htmlFor="vendor-code"
                            error={vendorForm.errors.code}
                        >
                            <input
                                id="vendor-code"
                                className="input"
                                value={vendorForm.data.code}
                                aria-invalid={!!vendorForm.errors.code}
                                aria-describedby={
                                    vendorForm.errors.code
                                        ? 'vendor-code-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    vendorForm.setData('code', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Nama vendor"
                            htmlFor="vendor-name"
                            error={vendorForm.errors.name}
                        >
                            <input
                                id="vendor-name"
                                className="input"
                                value={vendorForm.data.name}
                                aria-invalid={!!vendorForm.errors.name}
                                aria-describedby={
                                    vendorForm.errors.name
                                        ? 'vendor-name-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    vendorForm.setData('name', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="PIC"
                            htmlFor="vendor-pic"
                            error={vendorForm.errors.pic_name}
                        >
                            <input
                                id="vendor-pic"
                                className="input"
                                value={vendorForm.data.pic_name}
                                aria-invalid={!!vendorForm.errors.pic_name}
                                aria-describedby={
                                    vendorForm.errors.pic_name
                                        ? 'vendor-pic-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    vendorForm.setData(
                                        'pic_name',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Telepon"
                            htmlFor="vendor-phone"
                            error={vendorForm.errors.phone}
                        >
                            <input
                                id="vendor-phone"
                                className="input"
                                value={vendorForm.data.phone}
                                aria-invalid={!!vendorForm.errors.phone}
                                aria-describedby={
                                    vendorForm.errors.phone
                                        ? 'vendor-phone-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    vendorForm.setData('phone', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Term of payment"
                            htmlFor="vendor-term"
                            error={vendorForm.errors.term_of_payment}
                            hint="Pilihan sama dengan filter termin di atas."
                            className="sm:col-span-2"
                        >
                            <select
                                id="vendor-term"
                                className="select"
                                value={vendorForm.data.term_of_payment}
                                aria-invalid={
                                    !!vendorForm.errors.term_of_payment
                                }
                                aria-describedby={
                                    vendorForm.errors.term_of_payment
                                        ? 'vendor-term-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    vendorForm.setData(
                                        'term_of_payment',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="">— Belum diatur —</option>
                                {TERM_OPTIONS.map((term) => (
                                    <option key={term} value={term}>
                                        {term}
                                    </option>
                                ))}
                                {vendorForm.data.term_of_payment !== '' &&
                                    !TERM_OPTIONS.includes(
                                        vendorForm.data.term_of_payment,
                                    ) && (
                                        <option
                                            value={
                                                vendorForm.data.term_of_payment
                                            }
                                        >
                                            {vendorForm.data.term_of_payment}
                                        </option>
                                    )}
                            </select>
                        </Field>

                        {editingVendor ? (
                            <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                                <input
                                    type="checkbox"
                                    checked={vendorForm.data.is_active}
                                    aria-invalid={!!vendorForm.errors.is_active}
                                    onChange={(e) =>
                                        vendorForm.setData(
                                            'is_active',
                                            e.target.checked,
                                        )
                                    }
                                />
                                Vendor aktif (nonaktif = tidak muncul di pilihan
                                pengadaan)
                            </label>
                        ) : (
                            <p className="t-muted px-1 text-[11px] sm:col-span-2">
                                Vendor baru otomatis aktif. Nonaktifkan lewat
                                tombol Ubah.
                            </p>
                        )}
                    </div>
                </FormDialog>
            )}

            {canManage && (
                <FormDialog
                    open={customerOpen}
                    title={
                        editingCustomer ? 'Ubah Pelanggan' : 'Tambah Pelanggan'
                    }
                    description="Pembeli produk dan penerima kiriman."
                    submitLabel="Simpan"
                    processing={customerForm.processing}
                    size="lg"
                    onClose={closeCustomerForm}
                    onSubmit={submitCustomer}
                >
                    <UnseenErrors
                        errors={customerForm.errors}
                        seen={CUSTOMER_FIELDS}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Kode pelanggan"
                            htmlFor="customer-code"
                            error={customerForm.errors.code}
                        >
                            <input
                                id="customer-code"
                                className="input"
                                value={customerForm.data.code}
                                aria-invalid={!!customerForm.errors.code}
                                aria-describedby={
                                    customerForm.errors.code
                                        ? 'customer-code-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    customerForm.setData('code', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Nama pelanggan"
                            htmlFor="customer-name"
                            error={customerForm.errors.name}
                        >
                            <input
                                id="customer-name"
                                className="input"
                                value={customerForm.data.name}
                                aria-invalid={!!customerForm.errors.name}
                                aria-describedby={
                                    customerForm.errors.name
                                        ? 'customer-name-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    customerForm.setData('name', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="PIC"
                            htmlFor="customer-pic"
                            error={customerForm.errors.pic_name}
                        >
                            <input
                                id="customer-pic"
                                className="input"
                                value={customerForm.data.pic_name}
                                aria-invalid={!!customerForm.errors.pic_name}
                                aria-describedby={
                                    customerForm.errors.pic_name
                                        ? 'customer-pic-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    customerForm.setData(
                                        'pic_name',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Telepon"
                            htmlFor="customer-phone"
                            error={customerForm.errors.phone}
                        >
                            <input
                                id="customer-phone"
                                className="input"
                                value={customerForm.data.phone}
                                aria-invalid={!!customerForm.errors.phone}
                                aria-describedby={
                                    customerForm.errors.phone
                                        ? 'customer-phone-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    customerForm.setData(
                                        'phone',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Email"
                            htmlFor="customer-email"
                            error={customerForm.errors.email}
                        >
                            <input
                                id="customer-email"
                                type="email"
                                className="input"
                                value={customerForm.data.email}
                                aria-invalid={!!customerForm.errors.email}
                                aria-describedby={
                                    customerForm.errors.email
                                        ? 'customer-email-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    customerForm.setData(
                                        'email',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        <Field
                            label="Alamat kirim"
                            htmlFor="customer-address"
                            error={customerForm.errors.shipping_address}
                        >
                            <input
                                id="customer-address"
                                className="input"
                                value={customerForm.data.shipping_address}
                                aria-invalid={
                                    !!customerForm.errors.shipping_address
                                }
                                aria-describedby={
                                    customerForm.errors.shipping_address
                                        ? 'customer-address-error'
                                        : undefined
                                }
                                onChange={(e) =>
                                    customerForm.setData(
                                        'shipping_address',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>

                        {editingCustomer ? (
                            <label className="t-body flex items-center gap-2 px-1 text-xs sm:col-span-2">
                                <input
                                    type="checkbox"
                                    checked={customerForm.data.is_active}
                                    aria-invalid={
                                        !!customerForm.errors.is_active
                                    }
                                    onChange={(e) =>
                                        customerForm.setData(
                                            'is_active',
                                            e.target.checked,
                                        )
                                    }
                                />
                                Pelanggan aktif (nonaktif = tidak muncul di
                                pilihan pengiriman)
                            </label>
                        ) : (
                            <p className="t-muted px-1 text-[11px] sm:col-span-2">
                                Pelanggan baru otomatis aktif. Nonaktifkan lewat
                                tombol Ubah.
                            </p>
                        )}
                    </div>
                </FormDialog>
            )}
        </AuthenticatedLayout>
    );
}
