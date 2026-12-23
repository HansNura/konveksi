<?php

namespace Tests\Feature;

use App\Models\AttendanceLog;
use App\Models\CashAdvance;
use App\Models\Employee;
use App\Models\InventoryItem;
use App\Models\InventoryLedger;
use App\Models\InventoryStock;
use App\Models\Notification;
use App\Models\Payroll;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\Warehouse;
use App\Models\WarehouseTransfer;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class PhaseTwoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_admin_cannot_manage_direksi_account(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->put(route('users.update', $direksi), [
            'name' => 'Hacked',
            'username' => 'direksi',
            'email' => 'direksi@konveksi.local',
            'role' => 'ADMIN',
        ])->assertForbidden();

        $this->actingAs($admin)->post(route('users.store'), [
            'name' => 'Direksi Palsu',
            'username' => 'direksi2',
            'email' => 'direksi2@konveksi.local',
            'role' => 'DIREKSI',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ])->assertForbidden();
    }

    public function test_admin_can_create_non_direksi_user(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();

        $this->actingAs($admin)->post(route('users.store'), [
            'name' => 'Admin Baru',
            'username' => 'admin_baru',
            'email' => 'adminbaru@konveksi.local',
            'role' => 'ADMIN_GUDANG',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ])->assertRedirect();

        $user = User::where('username', 'admin_baru')->firstOrFail();
        $this->assertTrue($user->hasRole('ADMIN_GUDANG'));
        $this->assertTrue($user->must_change_password);
    }

    public function test_identical_transfer_submit_is_blocked_by_idempotency(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $from = Warehouse::where('code', 'KAIN')->firstOrFail();
        $to = Warehouse::where('code', 'AKSESORIS')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();

        $payload = [
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'transfer_date' => now()->toDateString(),
            'items' => [['item_id' => $item->id, 'qty' => 3]],
        ];

        $this->actingAs($admin)->post(route('inventory.transfer'), $payload)->assertRedirect();
        $this->actingAs($admin)->post(route('inventory.transfer'), $payload)->assertSessionHasErrors('idempotency');

        $this->assertSame(1, WarehouseTransfer::count());
    }

    public function test_kasbon_plafon_and_installment_limit(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();

        $this->actingAs($admin)->post(route('cash-advances.store'), [
            'employee_id' => $employee->id,
            'principal_amount' => 2000000,
            'installment_amount' => 300000,
            'payment_method' => 'CICIL',
            'started_at' => now()->toDateString(),
        ])->assertSessionHasErrors('principal_amount');

        $this->actingAs($admin)->post(route('cash-advances.store'), [
            'employee_id' => $employee->id,
            'principal_amount' => 1000000,
            'installment_amount' => 300000,
            'payment_method' => 'CICIL',
            'started_at' => now()->toDateString(),
        ])->assertRedirect();

        $this->assertSame(1, CashAdvance::where('employee_id', $employee->id)->count());
    }

    public function test_po_over_five_million_requires_direksi_approval(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();
        $vendor = Vendor::firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();

        $this->actingAs($admin)->post(route('purchasing.store'), [
            'vendor_id' => $vendor->id,
            'warehouse_id' => $warehouse->id,
            'order_date' => now()->toDateString(),
            'items' => [[
                'item_id' => $item->id,
                'unit_name' => 'ROLL',
                'conversion_ratio' => 100,
                'qty' => 100,
                'unit_price' => 60000,
            ]],
        ])->assertRedirect();

        $po = PurchaseOrder::firstOrFail();
        $this->assertSame('PENDING_APPROVAL', $po->status);

        $this->actingAs($admin)->post(route('purchasing.receive', $po), [
            'warehouse_id' => $warehouse->id,
            'receipt_date' => now()->toDateString(),
        ])->assertSessionHasErrors('status');

        $this->actingAs($direksi)->post(route('purchasing.approve', $po))->assertRedirect();
        $this->assertSame('APPROVED', $po->fresh()->status);

        $this->actingAs($admin)->post(route('purchasing.receive', $po), [
            'warehouse_id' => $warehouse->id,
            'receipt_date' => now()->toDateString(),
            'items' => [[
                'po_item_id' => $po->items()->firstOrFail()->id,
                'received_qty' => 50,
                'defect_qty' => 5,
            ]],
        ])->assertRedirect();

        $this->assertSame('PARTIALLY_RECEIVED', $po->fresh()->status);
    }

    public function test_void_creates_reversal_and_restores_stock(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $warehouse = Warehouse::where('code', 'KAIN')->firstOrFail();
        $item = InventoryItem::where('sku', 'KAIN-001')->firstOrFail();
        $before = (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty');

        $ledger = InventoryLedger::create([
            'item_id' => $item->id,
            'warehouse_id' => $warehouse->id,
            'transaction_type' => 'GOODS_RECEIPT',
            'reference_type' => 'goods_receipts',
            'reference_id' => 999,
            'reference_number' => 'GR/TEST',
            'qty_in' => 5,
            'qty_out' => 0,
            'balance_after' => $before + 5,
            'unit_cost' => 45000,
            'created_by' => $admin->id,
        ]);
        InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->update(['qty' => $before + 5]);

        $this->actingAs($admin)->post(route('inventory.void', $ledger), [
            'reason' => 'Salah input',
        ])->assertRedirect();

        $this->assertSame($before, (float) InventoryStock::where('warehouse_id', $warehouse->id)->where('item_id', $item->id)->value('qty'));
        $this->assertDatabaseHas('void_transactions', ['original_ledger_id' => $ledger->id]);
        $this->assertDatabaseHas('inventory_ledger', ['transaction_type' => 'VOID_REVERSAL']);
    }

    public function test_payroll_submit_creates_direksi_notification_and_slip_pdf(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $this->actingAs($admin)->post(route('payroll.generate'), [
            'period_start' => now()->startOfMonth()->toDateString(),
            'period_end' => now()->endOfMonth()->toDateString(),
        ]);
        $payroll = Payroll::firstOrFail();
        $this->actingAs($admin)->post(route('payroll.submit', $payroll));

        $this->assertTrue(Notification::where('user_id', $direksi->id)->where('title', 'Payroll menunggu approval')->exists());

        $payroll->update(['status' => 'APPROVED']);
        $item = $payroll->items()->firstOrFail();

        $response = $this->actingAs($admin)->get(URL::temporarySignedRoute(
            'payroll.slip',
            now()->addMinutes(60),
            ['payroll' => $payroll->public_token, 'item' => $item->id]
        ));
        $response->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('content-type'));
    }

    public function test_attendance_import_maps_known_pin(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $path = tempnam(sys_get_temp_dir(), 'att').'.csv';
        file_put_contents($path, "pin,datetime,status\n101,2026-12-08 08:00:00,HADIR\n999,2026-12-08 08:00:00,HADIR\n");
        $file = new UploadedFile($path, 'attendance.csv', 'text/csv', null, true);

        $this->actingAs($admin)->post(route('attendance.import.store'), [
            'file' => $file,
            'pin_column' => 'pin',
            'datetime_column' => 'datetime',
            'status_column' => 'status',
            'date_format' => 'auto',
        ])->assertRedirect();

        $employee = Employee::where('fingerprint_pin', '101')->firstOrFail();
        $this->assertTrue(AttendanceLog::where('employee_id', $employee->id)->where('log_date', '2026-12-08')->exists());
        $this->assertDatabaseHas('unmapped_attendance_logs', ['raw_pin' => '999']);
    }
}
