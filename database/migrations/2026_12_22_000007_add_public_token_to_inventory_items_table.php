<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_items', function (Blueprint $table) {
            $table->string('public_token', 36)->nullable()->unique();
        });

        DB::table('inventory_items')
            ->whereNull('public_token')
            ->orderBy('id')
            ->pluck('id')
            ->each(function (int $id) {
                DB::table('inventory_items')
                    ->where('id', $id)
                    ->update(['public_token' => (string) Str::uuid()]);
            });
    }

    public function down(): void
    {
        Schema::table('inventory_items', function (Blueprint $table) {
            $table->dropUnique(['public_token']);
            $table->dropColumn('public_token');
        });
    }
};
