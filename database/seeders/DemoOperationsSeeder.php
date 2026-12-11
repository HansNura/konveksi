<?php

namespace Database\Seeders;

use App\Models\CashAdvance;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\PurchaseOrder;
use App\Models\SpkProduction;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DemoOperationsSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('username', 'admin_konveksi')->first();
        if (! $admin) {
            return;
        }

        $vendor = Vendor::where('code', 'VND-001')->first();
        $kainWarehouse = Warehouse::where('code', 'KAIN')->first();
        $kain = InventoryItem::where('sku', 'KAIN-001')->first();
        $kemeja = InventoryItem::where('sku', 'JDI-001')->first();
        $employee = Employee::where('nip', 'EMP001')->first();

        if ($vendor && $kainWarehouse && $kain && ! PurchaseOrder::exists()) {
            $po = PurchaseOrder::create([
                'po_number' => 'PO/'.now()->format('Ym').'/0001',
                'vendor_id' => $vendor->id,
                'warehouse_id' => $kainWarehouse->id,
                'order_date' => Carbon::today()->toDateString(),
                'expected_delivery_date' => Carbon::today()->addDays(7)->toDateString(),
                'status' => 'ORDERED',
                'created_by' => $admin->id,
            ]);

            $qty = 5;
            $price = 45000;
            $po->items()->create([
                'item_id' => $kain->id,
                'unit_name' => 'ROLL',
                'conversion_ratio' => 100,
                'ordered_qty' => $qty,
                'ordered_qty_base' => $qty * 100,
                'unit_price' => $price,
                'subtotal' => $qty * $price,
            ]);
            $po->update(['total_amount' => $qty * $price]);
        }

        if ($employee && $kemeja && ! SpkProduction::exists()) {
            $spk = SpkProduction::create([
                'spk_number' => 'SPK/'.now()->format('Ym').'/0001',
                'model_name' => 'Kemeja Oxford Slim',
                'target_pcs_total' => 20,
                'tailor_employee_id' => $employee->id,
                'issued_date' => Carbon::today()->toDateString(),
                'deadline_date' => Carbon::today()->addDays(10)->toDateString(),
                'status' => 'RELEASED',
                'created_by' => $admin->id,
            ]);
            $spk->items()->create([
                'item_id' => $kemeja->id,
                'size' => 'M',
                'target_pcs' => 20,
            ]);
        }

        if ($employee && ! CashAdvance::where('employee_id', $employee->id)->exists()) {
            CashAdvance::create([
                'employee_id' => $employee->id,
                'principal_amount' => 1000000,
                'installment_amount' => 250000,
                'outstanding_balance' => 750000,
                'payment_method' => 'CICIL',
                'status' => 'ACTIVE',
                'started_at' => Carbon::today()->startOfMonth()->toDateString(),
                'note' => 'Kasbon demo untuk perhitungan payroll',
                'approved_by' => $admin->id,
            ]);
        }
    }
}
