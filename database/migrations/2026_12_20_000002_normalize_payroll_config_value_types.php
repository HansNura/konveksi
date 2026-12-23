<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('payroll_configs')
            ->where('value_type', 'INT')
            ->update(['value_type' => 'INTEGER']);
    }

    public function down(): void
    {
        DB::table('payroll_configs')
            ->where('value_type', 'INTEGER')
            ->update(['value_type' => 'INT']);
    }
};
