<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('CREATE EXTENSION IF NOT EXISTS btree_gist');

        DB::statement('ALTER TABLE inventory_stocks ADD CONSTRAINT chk_stock_non_negative CHECK (qty >= 0)');

        DB::statement(<<<'SQL'
            ALTER TABLE payrolls
            ADD CONSTRAINT no_overlapping_active_payroll
            EXCLUDE USING gist (
                daterange(period_start, period_end, '[]') WITH &&
            )
            WHERE (status IN ('SUBMITTED_FOR_APPROVAL', 'APPROVED', 'PAID'))
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION prevent_audit_mutation()
            RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'audit_trail_logs bersifat append-only';
            END;
            $$ LANGUAGE plpgsql;
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE TRIGGER audit_trail_logs_append_only
            BEFORE UPDATE OR DELETE ON audit_trail_logs
            FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared('DROP TRIGGER IF EXISTS audit_trail_logs_append_only ON audit_trail_logs');
        DB::unprepared('DROP FUNCTION IF EXISTS prevent_audit_mutation()');
        DB::statement('ALTER TABLE payrolls DROP CONSTRAINT IF EXISTS no_overlapping_active_payroll');
        DB::statement('ALTER TABLE inventory_stocks DROP CONSTRAINT IF EXISTS chk_stock_non_negative');
    }
};
