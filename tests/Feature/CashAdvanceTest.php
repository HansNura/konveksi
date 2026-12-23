<?php

namespace Tests\Feature;

use App\Models\AuditTrailLog;
use App\Models\CashAdvance;
use App\Models\CashAdvanceMutation;
use App\Models\Employee;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Models\User;
use App\Services\CashAdvanceService;
use Database\Seeders\InitialSetupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CashAdvanceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitialSetupSeeder::class);
    }

    public function test_create_records_initial_mutation(): void
    {
        $advance = $this->createAdvance();

        $this->assertSame(500000.0, (float) $advance->outstanding_balance);
        $this->assertSame('ACTIVE', $advance->status);

        $mutation = $advance->mutations()->firstOrFail();
        $this->assertSame('INITIAL', $mutation->type);
        $this->assertSame(500000.0, (float) $mutation->amount);
        $this->assertSame(500000.0, (float) $mutation->outstanding_after);
    }

    public function test_principal_adjustments_are_recorded_and_validated(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('cash-advances.adjust', $advance), [
                'direction' => 'ADD',
                'amount' => 100000,
                'occurred_at' => '2026-12-16',
                'note' => 'Tambah kekurangan pencairan',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame(600000.0, (float) $advance->principal_amount);
        $this->assertSame(600000.0, (float) $advance->outstanding_balance);

        $this->actingAs($admin)
            ->post(route('cash-advances.adjust', $advance), [
                'direction' => 'SUB',
                'amount' => 200000,
                'occurred_at' => '2026-12-17',
                'note' => 'Koreksi salah nominal',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame(400000.0, (float) $advance->principal_amount);
        $this->assertSame(400000.0, (float) $advance->outstanding_balance);

        $types = $advance->mutations()->pluck('type')->all();
        $this->assertSame(['INITIAL', 'PRINCIPAL_ADD', 'PRINCIPAL_SUB'], $types);

        $this->actingAs($admin)
            ->post(route('cash-advances.adjust', $advance), [
                'direction' => 'SUB',
                'amount' => 500000,
                'occurred_at' => '2026-12-17',
                'note' => 'Melebihi sisa',
            ])
            ->assertSessionHasErrors('amount');

        $this->actingAs($admin)
            ->post(route('cash-advances.adjust', $advance), [
                'direction' => 'ADD',
                'amount' => 2000000,
                'occurred_at' => '2026-12-17',
                'note' => 'Di atas plafon',
            ])
            ->assertSessionHasErrors('amount');

        $this->assertSame(400000.0, (float) $advance->fresh()->principal_amount);
        $this->assertSame(3, CashAdvanceMutation::where('cash_advance_id', $advance->id)->count());
    }

    public function test_payment_audit_log_uses_record_key_not_model_json(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 100000,
                'payment_channel' => 'CASH',
                'occurred_at' => '2026-12-16',
                'note' => 'Audit record key',
            ])
            ->assertRedirect();

        $log = AuditTrailLog::where('action', 'POST')
            ->where('module', 'CASH-ADVANCES')
            ->latest('id')
            ->firstOrFail();

        $this->assertSame((string) $advance->id, $log->record_id);
        $this->assertStringNotContainsString('{', $log->record_id);
    }

    public function test_manual_payment_can_be_partial_then_settled(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 100000,
                'payment_channel' => 'CASH',
                'occurred_at' => '2026-12-16',
                'note' => 'Angsuran pertama',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame(400000.0, (float) $advance->outstanding_balance);
        $this->assertSame('ACTIVE', $advance->status);

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 500000,
                'payment_channel' => 'CASH',
                'occurred_at' => '2026-12-16',
                'note' => 'Kebanyakan bayar',
            ])
            ->assertSessionHasErrors('amount');

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 400000,
                'payment_channel' => 'TRANSFER',
                'occurred_at' => '2026-12-17',
                'note' => 'Pelunasan',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame(0.0, (float) $advance->outstanding_balance);
        $this->assertSame('PAID', $advance->status);
        $this->assertSame('2026-12-17', (string) $advance->settled_at);

        $payments = $advance->mutations()->where('type', 'PAYMENT')->get();
        $this->assertCount(2, $payments);
        $this->assertSame('TRANSFER', $payments->last()->payment_channel);

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 1000,
                'payment_channel' => 'CASH',
                'occurred_at' => '2026-12-18',
                'note' => 'Masih aktif kah',
            ])
            ->assertSessionHasErrors('status');
    }

    public function test_identical_payments_are_allowed_with_fresh_idempotency_keys(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();
        $payload = [
            'amount' => 100000,
            'payment_channel' => 'CASH',
            'occurred_at' => '2026-12-16',
            'note' => 'Angsuran rutin',
        ];

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), $payload, [
                'Idempotency-Key' => 'payment-key-1',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $advance->refresh();
        $this->assertSame(400000.0, (float) $advance->outstanding_balance);

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), $payload, [
                'Idempotency-Key' => 'payment-key-1',
            ])
            ->assertSessionHasErrors('idempotency');

        $this->assertSame(
            400000.0,
            (float) $advance->fresh()->outstanding_balance
        );

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), $payload, [
                'Idempotency-Key' => 'payment-key-2',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $advance->refresh();
        $this->assertSame(300000.0, (float) $advance->outstanding_balance);
        $this->assertSame('ACTIVE', $advance->status);
        $this->assertCount(
            2,
            $advance->mutations()->where('type', 'PAYMENT')->get()
        );
    }

    public function test_idempotency_key_can_be_reused_after_validation_error(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();
        $key = 'payment-retry-key';

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 600000,
                'payment_channel' => 'CASH',
                'occurred_at' => '2026-12-16',
                'note' => 'Terlalu besar',
            ], ['Idempotency-Key' => $key])
            ->assertSessionHasErrors('amount');

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 100000,
                'payment_channel' => 'CASH',
                'occurred_at' => '2026-12-16',
                'note' => 'Sudah benar',
            ], ['Idempotency-Key' => $key])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $advance->refresh();
        $this->assertSame(400000.0, (float) $advance->outstanding_balance);
        $this->assertCount(
            1,
            $advance->mutations()->where('type', 'PAYMENT')->get()
        );
    }

    public function test_cancel_records_mutation_and_requires_reason(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('cash-advances.cancel', $advance), [])
            ->assertSessionHasErrors('note');

        $this->actingAs($admin)
            ->post(route('cash-advances.cancel', $advance), [
                'note' => 'Salah input pegawai',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame('CANCELLED', $advance->status);
        $this->assertSame(0.0, (float) $advance->outstanding_balance);

        $mutation = $advance->mutations()->where('type', 'CANCEL')->firstOrFail();
        $this->assertSame(-500000.0, (float) $mutation->amount);
        $this->assertSame('Salah input pegawai', $mutation->note);
    }

    public function test_installment_change_only_for_cicil(): void
    {
        $advance = $this->createAdvance();
        $admin = $this->admin();

        $this->actingAs($admin)
            ->patch(route('cash-advances.installment', $advance), [
                'installment_amount' => 150000,
                'note' => 'Kesepakatan ulang',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame(150000.0, (float) $advance->installment_amount);

        $mutation = $advance->mutations()->where('type', 'INSTALLMENT_CHANGE')->firstOrFail();
        $this->assertSame(0.0, (float) $mutation->amount);
        $this->assertSame(100000.0, (float) $mutation->installment_before);
        $this->assertSame(150000.0, (float) $mutation->installment_after);

        $this->actingAs($admin)
            ->patch(route('cash-advances.installment', $advance), [
                'installment_amount' => 400000,
                'note' => 'Melebihi batas',
            ])
            ->assertSessionHasErrors('installment_amount');

        $lunas = $this->createAdvance([
            'nip' => 'EMP002',
            'installment_amount' => 0,
            'payment_method' => 'LUNAS',
            'note' => 'Lunas payroll',
        ]);

        $this->actingAs($admin)
            ->patch(route('cash-advances.installment', $lunas), [
                'installment_amount' => 100000,
                'note' => 'Coba ubah',
            ])
            ->assertSessionHasErrors('installment_amount');
    }

    public function test_payroll_applies_deduction_only_for_eligible_advances(): void
    {
        $admin = $this->admin();
        $direksi = User::where('username', 'direksi')->firstOrFail();

        $cicil = $this->createAdvance([
            'nip' => 'EMP001',
            'started_at' => '2026-12-15',
        ]);

        $manual = $this->createAdvance([
            'nip' => 'EMP002',
            'principal_amount' => 500000,
            'installment_amount' => 0,
            'payment_method' => 'MANUAL',
            'started_at' => '2026-12-15',
        ]);

        $future = $this->createAdvance([
            'nip' => 'EMP003',
            'started_at' => '2026-12-20',
        ]);

        $this->actingAs($admin)
            ->post(route('payroll.generate'), [
                'period_start' => '2026-12-15',
                'period_end' => '2026-12-15',
            ])
            ->assertRedirect();

        $payroll = Payroll::firstOrFail();
        $itemCicil = PayrollItem::where('payroll_id', $payroll->id)
            ->where('employee_id', $cicil->employee_id)
            ->firstOrFail();
        $itemManual = PayrollItem::where('payroll_id', $payroll->id)
            ->where('employee_id', $manual->employee_id)
            ->firstOrFail();
        $itemFuture = PayrollItem::where('payroll_id', $payroll->id)
            ->where('employee_id', $future->employee_id)
            ->firstOrFail();

        $this->assertSame(100000.0, (float) $itemCicil->cash_advance_deduction);
        $this->assertSame(0.0, (float) $itemManual->cash_advance_deduction);
        $this->assertSame(0.0, (float) $itemFuture->cash_advance_deduction);

        $this->actingAs($admin)->post(route('payroll.submit', $payroll))->assertRedirect();

        $this->actingAs($admin)
            ->post(route('cash-advances.adjust', $cicil), [
                'direction' => 'ADD',
                'amount' => 10000,
                'occurred_at' => '2026-12-15',
                'note' => 'Saat payroll menunggu approval',
            ])
            ->assertSessionHasErrors('status');

        $this->withSession(['auth.password_confirmed_at' => time()])
            ->actingAs($direksi)
            ->post(route('payroll.approve', $payroll))
            ->assertRedirect();

        $this->assertSame('APPROVED', $payroll->fresh()->status);

        $cicil->refresh();
        $this->assertSame(400000.0, (float) $cicil->outstanding_balance);
        $this->assertSame('ACTIVE', $cicil->status);

        $deduction = $cicil->mutations()->where('type', 'PAYROLL_DEDUCTION')->firstOrFail();
        $this->assertSame(-100000.0, (float) $deduction->amount);
        $this->assertSame($payroll->id, $deduction->payroll_id);
        $this->assertSame($itemCicil->id, $deduction->payroll_item_id);

        $this->assertSame(500000.0, (float) $manual->fresh()->outstanding_balance);
        $this->assertSame(0, $manual->mutations()->where('type', 'PAYROLL_DEDUCTION')->count());

        $this->assertSame(500000.0, (float) $future->fresh()->outstanding_balance);
        $this->assertSame(0, $future->mutations()->where('type', 'PAYROLL_DEDUCTION')->count());
    }

    public function test_paid_advance_is_settled_when_manual_payment_covers_remaining(): void
    {
        $advance = $this->createAdvance(['principal_amount' => 300000, 'installment_amount' => 100000]);
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('cash-advances.payments.store', $advance), [
                'amount' => 300000,
                'payment_channel' => 'TRANSFER',
                'occurred_at' => '2026-12-16',
                'note' => 'Lunas sekaligus',
            ])
            ->assertRedirect();

        $advance->refresh();
        $this->assertSame('PAID', $advance->status);
        $this->assertSame(0.0, (float) $advance->outstanding_balance);
        $this->assertSame(
            0.0,
            (float) $advance->mutations()->sum('amount')
        );
    }

    public function test_total_active_outstanding_cannot_exceed_plafon(): void
    {
        $employee = Employee::where('nip', 'EMP001')->firstOrFail();
        $base = app(CashAdvanceService::class)->baseSalary($employee);

        $this->createAdvance([
            'principal_amount' => round($base * 0.6),
            'installment_amount' => round($base * 0.1),
        ]);

        $this->actingAs($this->admin())
            ->post(route('cash-advances.store'), [
                'employee_id' => $employee->id,
                'principal_amount' => round($base * 0.5),
                'installment_amount' => round($base * 0.1),
                'payment_method' => 'CICIL',
                'started_at' => '2026-12-16',
                'note' => 'Melebihi sisa plafon',
            ])
            ->assertSessionHasErrors('principal_amount');

        $this->assertSame(1, CashAdvance::where('employee_id', $employee->id)->count());
    }

    public function test_statement_pdf_can_be_downloaded(): void
    {
        $advance = $this->createAdvance();

        $response = $this->actingAs($this->admin())
            ->get(route('cash-advances.statement', $advance));

        $response->assertOk();
        $this->assertStringContainsString(
            'application/pdf',
            (string) $response->headers->get('content-type')
        );
        $disposition = (string) $response->headers->get('content-disposition');
        $this->assertStringContainsString('attachment', $disposition);
        $this->assertStringContainsString(
            'riwayat-kasbon-EMP001-'.$advance->id.'.pdf',
            $disposition
        );
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_statement_pdf_can_be_previewed_inline(): void
    {
        $advance = $this->createAdvance();

        $response = $this->actingAs($this->admin())
            ->get(route('cash-advances.statement', [
                'cashAdvance' => $advance,
                'preview' => 1,
            ]));

        $response->assertOk();
        $this->assertStringContainsString(
            'application/pdf',
            (string) $response->headers->get('content-type')
        );
        $disposition = (string) $response->headers->get('content-disposition');
        $this->assertStringContainsString('inline', $disposition);
        $this->assertStringContainsString(
            'riwayat-kasbon-EMP001-'.$advance->id.'.pdf',
            $disposition
        );
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_all_statement_pdfs_can_be_previewed_and_downloaded(): void
    {
        $this->createAdvance();

        $preview = $this->actingAs($this->admin())
            ->get(route('cash-advances.statements.all', ['preview' => 1]));

        $preview->assertOk();
        $this->assertStringContainsString(
            'application/pdf',
            (string) $preview->headers->get('content-type')
        );
        $this->assertStringContainsString(
            'inline',
            (string) $preview->headers->get('content-disposition')
        );
        $this->assertStringContainsString(
            'riwayat-kasbon-semua.pdf',
            (string) $preview->headers->get('content-disposition')
        );
        $this->assertStringStartsWith('%PDF', $preview->getContent());

        $download = $this->actingAs($this->admin())
            ->get(route('cash-advances.statements.all'));

        $download->assertOk();
        $this->assertStringContainsString(
            'application/pdf',
            (string) $download->headers->get('content-type')
        );
        $this->assertStringContainsString(
            'attachment',
            (string) $download->headers->get('content-disposition')
        );
        $this->assertStringContainsString(
            'riwayat-kasbon-semua.pdf',
            (string) $download->headers->get('content-disposition')
        );
        $this->assertStringStartsWith('%PDF', $download->getContent());
    }

    private function createAdvance(array $overrides = []): CashAdvance
    {
        $employee = Employee::where('nip', $overrides['nip'] ?? 'EMP001')->firstOrFail();

        $payload = array_merge([
            'employee_id' => $employee->id,
            'principal_amount' => 500000,
            'installment_amount' => 100000,
            'payment_method' => 'CICIL',
            'started_at' => '2026-12-15',
            'note' => 'Kebutuhan mendesak',
        ], $overrides);
        unset($payload['nip']);

        $this->actingAs($this->admin())
            ->post(route('cash-advances.store'), $payload)
            ->assertRedirect();

        return CashAdvance::where('employee_id', $employee->id)->latest('id')->firstOrFail();
    }

    private function admin(): User
    {
        return User::where('username', 'admin_konveksi')->firstOrFail();
    }
}
