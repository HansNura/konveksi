<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_logs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('overtime_proposed_by');
            $table->dropConstrainedForeignId('overtime_approved_by');
            $table->dropColumn(['overtime_status', 'overtime_approved_at', 'overtime_note']);
        });
    }

    public function down(): void
    {
        Schema::table('attendance_logs', function (Blueprint $table) {
            $table->string('overtime_status', 20)->default('APPROVED');
            $table->foreignId('overtime_proposed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('overtime_approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('overtime_approved_at')->nullable();
            $table->text('overtime_note')->nullable();
        });
    }
};
