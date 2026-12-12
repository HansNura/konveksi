<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_imports', function (Blueprint $table) {
            $table->id();
            $table->string('file_hash', 64)->unique();
            $table->string('file_name', 150);
            $table->foreignId('uploaded_by')->constrained('users')->restrictOnDelete();
            $table->unsignedInteger('created_count')->default(0);
            $table->unsignedInteger('unmapped_count')->default(0);
            $table->unsignedInteger('skipped_count')->default(0);
            $table->timestamps();
        });

        Schema::table('attendance_logs', function (Blueprint $table) {
            $table->string('overtime_status', 20)->default('APPROVED');
            $table->foreignId('overtime_proposed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('overtime_approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('overtime_approved_at')->nullable();
            $table->text('overtime_note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_logs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('overtime_proposed_by');
            $table->dropConstrainedForeignId('overtime_approved_by');
            $table->dropColumn(['overtime_status', 'overtime_approved_at', 'overtime_note']);
        });

        Schema::dropIfExists('attendance_imports');
    }
};
