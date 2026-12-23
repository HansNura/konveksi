<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cash_advance_mutations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cash_advance_id')->constrained()->restrictOnDelete();
            $table->string('type', 30);
            $table->decimal('amount', 15, 2)->default(0);
            $table->decimal('principal_after', 15, 2)->default(0);
            $table->decimal('outstanding_after', 15, 2)->default(0);
            $table->decimal('installment_before', 15, 2)->nullable();
            $table->decimal('installment_after', 15, 2)->nullable();
            $table->string('payment_channel', 20)->nullable();
            $table->date('occurred_at');
            $table->foreignId('payroll_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('payroll_item_id')->nullable()->constrained()->nullOnDelete();
            $table->text('note')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['cash_advance_id', 'occurred_at']);
            $table->index('type');
        });

        $this->backfill();

        if (DB::getDriverName() === 'pgsql') {
            DB::unprepared(<<<'SQL'
                CREATE OR REPLACE FUNCTION prevent_cash_advance_mutation_mutation()
                RETURNS trigger AS $$
                BEGIN
                    RAISE EXCEPTION 'cash_advance_mutations bersifat append-only';
                END;
                $$ LANGUAGE plpgsql;
            SQL);

            DB::unprepared(<<<'SQL'
                CREATE TRIGGER cash_advance_mutations_append_only
                BEFORE UPDATE OR DELETE ON cash_advance_mutations
                FOR EACH ROW EXECUTE FUNCTION prevent_cash_advance_mutation_mutation();
            SQL);
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::unprepared('DROP TRIGGER IF EXISTS cash_advance_mutations_append_only ON cash_advance_mutations');
            DB::unprepared('DROP FUNCTION IF EXISTS prevent_cash_advance_mutation_mutation()');
        }

        Schema::dropIfExists('cash_advance_mutations');
    }

    private function backfill(): void
    {
        $advances = DB::table('cash_advances')->orderBy('id')->get();

        foreach ($advances as $advance) {
            $principal = (float) $advance->principal_amount;
            $outstanding = (float) $advance->outstanding_balance;
            $startedAt = $advance->started_at ?? now()->toDateString();
            $createdAt = $advance->created_at ?? now();

            DB::table('cash_advance_mutations')->insert([
                'cash_advance_id' => $advance->id,
                'type' => 'INITIAL',
                'amount' => $principal,
                'principal_after' => $principal,
                'outstanding_after' => $principal,
                'occurred_at' => $startedAt,
                'note' => $advance->note,
                'created_by' => $advance->approved_by,
                'created_at' => $createdAt,
            ]);

            $diff = round($outstanding - $principal, 2);
            if (abs($diff) > 0.001) {
                DB::table('cash_advance_mutations')->insert([
                    'cash_advance_id' => $advance->id,
                    'type' => 'BACKFILL',
                    'amount' => $diff,
                    'principal_after' => $principal,
                    'outstanding_after' => $outstanding,
                    'occurred_at' => $advance->settled_at ?? $startedAt,
                    'note' => 'Saldo awal migrasi data lama',
                    'created_by' => null,
                    'created_at' => $createdAt,
                ]);
            }
        }
    }
};
