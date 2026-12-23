<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PartnerController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Partners/Index', [
            'vendors' => Vendor::withCount('purchaseOrders')->orderBy('name')->get(),
            'customers' => Customer::withCount('deliveryOrders')->orderBy('name')->get(),
            'canManage' => request()->user()?->hasAnyRole(['ADMIN', 'ADMIN_GUDANG']) ?? false,
        ]);
    }

    public function storeVendor(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:vendors,code'],
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string'],
            'term_of_payment' => ['nullable', 'string', 'max:50'],
            'is_active' => ['boolean'],
        ]);
        Vendor::create($data + ['is_active' => true]);

        return back()->with('success', 'Vendor ditambahkan.');
    }

    public function updateVendor(Request $request, Vendor $vendor): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('vendors', 'code')->ignore($vendor->id)],
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string'],
            'term_of_payment' => ['nullable', 'string', 'max:50'],
            'is_active' => ['boolean'],
        ]);
        $vendor->update($data);

        return back()->with('success', 'Vendor diperbarui.');
    }

    public function destroyVendor(Vendor $vendor): RedirectResponse
    {
        if ($vendor->purchaseOrders()->exists()) {
            return back()->withErrors([
                'vendor' => 'Vendor sudah dipakai di Purchase Order; nonaktifkan saja agar riwayat tetap aman.',
            ]);
        }

        $vendor->delete();

        return back()->with('success', 'Vendor dihapus.');
    }

    public function storeCustomer(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:customers,code'],
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'shipping_address' => ['nullable', 'string'],
            'email' => ['nullable', 'email', 'max:150'],
            'is_active' => ['boolean'],
        ]);
        Customer::create($data + ['is_active' => true]);

        return back()->with('success', 'Pelanggan ditambahkan.');
    }

    public function updateCustomer(Request $request, Customer $customer): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('customers', 'code')->ignore($customer->id)],
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'shipping_address' => ['nullable', 'string'],
            'email' => ['nullable', 'email', 'max:150'],
            'is_active' => ['boolean'],
        ]);
        $customer->update($data);

        return back()->with('success', 'Pelanggan diperbarui.');
    }

    public function destroyCustomer(Customer $customer): RedirectResponse
    {
        if ($customer->deliveryOrders()->exists()) {
            return back()->withErrors([
                'customer' => 'Pelanggan sudah dipakai di Surat Jalan; nonaktifkan saja agar riwayat tetap aman.',
            ]);
        }

        $customer->delete();

        return back()->with('success', 'Pelanggan dihapus.');
    }
}
