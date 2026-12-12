<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PostgresConstraintTest extends TestCase
{
    public function test_postgresql_control_objects_exist(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Hanya berlaku untuk PostgreSQL.');
        }

        $constraints = collect(DB::select(
            'SELECT conname FROM pg_constraint WHERE conname IN (?, ?, ?)',
            ['chk_stock_non_negative', 'no_overlapping_active_payroll', 'payrolls_pkey']
        ))->pluck('conname');

        $this->assertContains('chk_stock_non_negative', $constraints);
        $this->assertContains('no_overlapping_active_payroll', $constraints);

        $triggers = collect(DB::select(
            "SELECT tgname FROM pg_trigger WHERE tgname = 'audit_trail_logs_append_only'"
        ))->pluck('tgname');

        $this->assertContains('audit_trail_logs_append_only', $triggers);
    }
}
