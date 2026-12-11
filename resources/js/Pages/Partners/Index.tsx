import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Vendor = {
    id: number;
    code: string;
    name: string;
    pic_name?: string;
    phone?: string;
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

export default function PartnersIndex({
    vendors,
    customers,
}: {
    vendors: Vendor[];
    customers: Customer[];
    canManage: boolean;
}) {
    const vendorForm = useForm({
        code: '',
        name: '',
        pic_name: '',
        phone: '',
        address: '',
        term_of_payment: 'CASH',
    });
    const customerForm = useForm({
        code: '',
        name: '',
        pic_name: '',
        phone: '',
        shipping_address: '',
        email: '',
    });

    const submitVendor = (event: FormEvent) => {
        event.preventDefault();
        vendorForm.post(route('partners.vendors.store'), {
            onSuccess: () => vendorForm.reset(),
        });
    };
    const submitCustomer = (event: FormEvent) => {
        event.preventDefault();
        customerForm.post(route('partners.customers.store'), {
            onSuccess: () => customerForm.reset(),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-slate-800">
                        Vendor & Pelanggan
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Direktori mitra pengadaan dan pengiriman.
                    </p>
                </div>
            }
        >
            <Head title="Vendor & Pelanggan" />
            <div className="grid gap-6 xl:grid-cols-2">
                <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    <h3 className="mb-3 font-semibold text-slate-800">
                        Vendor
                    </h3>
                    <ul className="divide-y divide-slate-100 text-sm">
                        {vendors.map((vendor) => (
                            <li key={vendor.id} className="py-2">
                                <p className="font-medium">{vendor.name}</p>
                                <p className="text-xs text-slate-500">
                                    {vendor.code} · {vendor.pic_name} ·{' '}
                                    {vendor.term_of_payment}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <form onSubmit={submitVendor} className="mt-4 grid gap-2">
                        <input
                            className="input"
                            placeholder="Kode vendor"
                            value={vendorForm.data.code}
                            onChange={(e) =>
                                vendorForm.setData('code', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Nama vendor"
                            value={vendorForm.data.name}
                            onChange={(e) =>
                                vendorForm.setData('name', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="PIC"
                            value={vendorForm.data.pic_name}
                            onChange={(e) =>
                                vendorForm.setData('pic_name', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Telepon"
                            value={vendorForm.data.phone}
                            onChange={(e) =>
                                vendorForm.setData('phone', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Term of payment"
                            value={vendorForm.data.term_of_payment}
                            onChange={(e) =>
                                vendorForm.setData(
                                    'term_of_payment',
                                    e.target.value,
                                )
                            }
                        />
                        <button className="btn-primary">Tambah Vendor</button>
                        {Object.values(vendorForm.errors).map((error) => (
                            <p key={error} className="text-xs text-red-600">
                                {error}
                            </p>
                        ))}
                    </form>
                </section>

                <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                    <h3 className="mb-3 font-semibold text-slate-800">
                        Pelanggan
                    </h3>
                    <ul className="divide-y divide-slate-100 text-sm">
                        {customers.map((customer) => (
                            <li key={customer.id} className="py-2">
                                <p className="font-medium">{customer.name}</p>
                                <p className="text-xs text-slate-500">
                                    {customer.code} · {customer.pic_name} ·{' '}
                                    {customer.phone}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <form onSubmit={submitCustomer} className="mt-4 grid gap-2">
                        <input
                            className="input"
                            placeholder="Kode pelanggan"
                            value={customerForm.data.code}
                            onChange={(e) =>
                                customerForm.setData('code', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Nama pelanggan"
                            value={customerForm.data.name}
                            onChange={(e) =>
                                customerForm.setData('name', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="PIC"
                            value={customerForm.data.pic_name}
                            onChange={(e) =>
                                customerForm.setData('pic_name', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Telepon"
                            value={customerForm.data.phone}
                            onChange={(e) =>
                                customerForm.setData('phone', e.target.value)
                            }
                        />
                        <input
                            className="input"
                            placeholder="Alamat kirim"
                            value={customerForm.data.shipping_address}
                            onChange={(e) =>
                                customerForm.setData(
                                    'shipping_address',
                                    e.target.value,
                                )
                            }
                        />
                        <input
                            className="input"
                            type="email"
                            placeholder="Email"
                            value={customerForm.data.email}
                            onChange={(e) =>
                                customerForm.setData('email', e.target.value)
                            }
                        />
                        <button className="btn-primary">
                            Tambah Pelanggan
                        </button>
                        {Object.values(customerForm.errors).map((error) => (
                            <p key={error} className="text-xs text-red-600">
                                {error}
                            </p>
                        ))}
                    </form>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
