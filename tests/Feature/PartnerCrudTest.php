<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PartnerCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_vendor_and_customer_can_be_created_updated_and_deleted(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->get(route('partners.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Partners/Index')
                ->has('vendors')
                ->has('customers')
                ->has('vendors.0.purchase_orders_count')
                ->has('customers.0.delivery_orders_count'));

        $this->actingAs($admin)
            ->post(route('partners.vendors.store'), [
                'code' => 'VND-TEST',
                'name' => 'Vendor Uji',
                'pic_name' => 'Pak Uji',
                'phone' => '081200000009',
                'address' => 'Bandung',
                'term_of_payment' => 'TEMPO 14',
            ])
            ->assertRedirect();

        $vendor = Vendor::where('code', 'VND-TEST')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('partners.vendors.update', $vendor), [
                'code' => 'VND-TEST',
                'name' => 'Vendor Uji Revisi',
                'term_of_payment' => 'TEMPO 30',
                'is_active' => true,
            ])
            ->assertRedirect();

        $vendor->refresh();
        $this->assertSame('Vendor Uji Revisi', $vendor->name);
        $this->assertSame('TEMPO 30', $vendor->term_of_payment);

        $this->actingAs($admin)
            ->delete(route('partners.vendors.destroy', $vendor))
            ->assertRedirect();
        $this->assertNull(Vendor::find($vendor->id));

        $this->actingAs($admin)
            ->post(route('partners.customers.store'), [
                'code' => 'PLG-TEST',
                'name' => 'Pelanggan Uji',
                'pic_name' => 'Bu Uji',
                'phone' => '081300000009',
                'email' => 'uji@contoh.id',
                'shipping_address' => 'Bekasi',
            ])
            ->assertRedirect();

        $customer = Customer::where('code', 'PLG-TEST')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('partners.customers.update', $customer), [
                'code' => 'PLG-TEST',
                'name' => 'Pelanggan Uji Revisi',
                'email' => 'revisi@contoh.id',
                'is_active' => false,
            ])
            ->assertRedirect();

        $customer->refresh();
        $this->assertSame('Pelanggan Uji Revisi', $customer->name);
        $this->assertFalse((bool) $customer->is_active);

        $this->actingAs($admin)
            ->delete(route('partners.customers.destroy', $customer))
            ->assertRedirect();
        $this->assertNull(Customer::find($customer->id));
    }

    public function test_partner_used_by_document_cannot_be_deleted(): void
    {
        $admin = $this->admin();
        $warehouse = Warehouse::firstOrFail();
        $vendor = Vendor::firstOrFail();
        $customer = Customer::firstOrFail();

        PurchaseOrder::create([
            'po_number' => 'PO-TEST-001',
            'vendor_id' => $vendor->id,
            'warehouse_id' => $warehouse->id,
            'order_date' => now()->toDateString(),
            'status' => 'ORDERED',
            'created_by' => $admin->id,
        ]);

        $this->actingAs($admin)
            ->delete(route('partners.vendors.destroy', $vendor))
            ->assertSessionHasErrors('vendor');
        $this->assertNotNull(Vendor::find($vendor->id));

        DeliveryOrder::create([
            'do_number' => 'DO-TEST-001',
            'customer_id' => $customer->id,
            'warehouse_id' => $warehouse->id,
            'delivery_date' => now()->toDateString(),
            'destination_address' => 'Bekasi',
            'created_by' => $admin->id,
        ]);

        $this->actingAs($admin)
            ->delete(route('partners.customers.destroy', $customer))
            ->assertSessionHasErrors('customer');
        $this->assertNotNull(Customer::find($customer->id));
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
