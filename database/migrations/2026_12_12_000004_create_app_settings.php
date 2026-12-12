<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('app_settings', function (Blueprint $table) {
            $table->id();
            $table->string('site_name', 60)->default('WildShell');
            $table->string('company_name', 150)->default('Pabrik Konveksi WildShell');
            $table->string('tagline', 120)->nullable();
            $table->string('address', 255)->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('email', 150)->nullable();
            $table->string('website', 150)->nullable();
            $table->string('primary_color', 7)->default('#f15a29');
            $table->string('logo_path', 255)->nullable();
            $table->string('favicon_path', 255)->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        DB::table('app_settings')->insert([
            'site_name' => 'WildShell',
            'company_name' => 'Pabrik Konveksi WildShell',
            'tagline' => 'Exploring Together',
            'address' => 'Bandung, Jawa Barat',
            'phone' => '022-7800000',
            'email' => 'halo@wildshell.id',
            'website' => 'https://www.wildshell.id',
            'primary_color' => '#f15a29',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('app_settings');
    }
};
