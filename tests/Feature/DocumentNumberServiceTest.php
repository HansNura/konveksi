<?php

namespace Tests\Feature;

use App\Models\DocumentSequence;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Services\DocumentNumberService;
use Carbon\Carbon;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentNumberServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_number_sequence_starts_after_largest_existing_number(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $vendor = Vendor::firstOrFail();

        foreach (['PO/202612/0001', 'PO/202612/0005'] as $number) {
            PurchaseOrder::create([
                'po_number' => $number,
                'vendor_id' => $vendor->id,
                'order_date' => '2026-12-23',
                'status' => 'ORDERED',
                'total_amount' => 100000,
                'created_by' => $admin->id,
            ]);
        }

        $next = app(DocumentNumberService::class)->next(
            'PO',
            Carbon::parse('2026-12-23')
        );

        $this->assertSame('PO/202612/0006', $next);
        $this->assertSame(6, (int) DocumentSequence::where('doc_type', 'PO')
            ->where('period_key', '202612')
            ->value('last_number'));
    }

    public function test_stale_sequence_is_reconciled_with_existing_documents(): void
    {
        $admin = User::where('username', 'admin_konveksi')->firstOrFail();
        $vendor = Vendor::firstOrFail();

        PurchaseOrder::create([
            'po_number' => 'PO/202612/0010',
            'vendor_id' => $vendor->id,
            'order_date' => '2026-12-23',
            'status' => 'ORDERED',
            'total_amount' => 100000,
            'created_by' => $admin->id,
        ]);

        DocumentSequence::create([
            'doc_type' => 'PO',
            'period_key' => '202612',
            'last_number' => 2,
        ]);

        $next = app(DocumentNumberService::class)->next(
            'PO',
            Carbon::parse('2026-12-23')
        );

        $this->assertSame('PO/202612/0011', $next);
    }
}
