<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('item_categories', function (Blueprint $table) {
            $table->string('group_type', 20)->default('BAHAN_BAKU')->index();
        });

        DB::table('item_categories')
            ->whereIn('code', ['JDI', 'BARANG_JADI'])
            ->update(['group_type' => 'BARANG_JADI']);
    }

    public function down(): void
    {
        Schema::table('item_categories', function (Blueprint $table) {
            $table->dropColumn('group_type');
        });
    }
};
