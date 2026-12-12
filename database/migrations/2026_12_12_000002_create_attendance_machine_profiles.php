<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_machine_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('pin_column', 50);
            $table->string('datetime_column', 50);
            $table->string('status_column', 50)->nullable();
            $table->string('date_format', 10)->default('auto');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        DB::table('attendance_machine_profiles')->insert([
            [
                'name' => 'Preset ZKTeco',
                'pin_column' => 'pin',
                'datetime_column' => 'datetime',
                'status_column' => 'status',
                'date_format' => 'auto',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Preset Fingerspot',
                'pin_column' => 'user_id',
                'datetime_column' => 'scan_time',
                'status_column' => 'status',
                'date_format' => 'auto',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_machine_profiles');
    }
};
