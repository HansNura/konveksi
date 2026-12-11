<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('spk_outputs', function (Blueprint $table) {
            $table->string('operation', 20)->default('JAHIT')->after('size')->index();
        });

        Schema::table('spk_productions', function (Blueprint $table) {
            $table->decimal('standard_consumption_meter', 8, 2)->default(2.5)->after('target_pcs_total');
        });
    }

    public function down(): void
    {
        Schema::table('spk_outputs', function (Blueprint $table) {
            $table->dropColumn('operation');
        });

        Schema::table('spk_productions', function (Blueprint $table) {
            $table->dropColumn('standard_consumption_meter');
        });
    }
};
