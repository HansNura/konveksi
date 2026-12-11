<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('divisions', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name', 100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('job_roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->foreignId('division_id')->constrained()->restrictOnDelete();
            $table->string('position_level', 10)->default('STAFF');
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['division_id', 'position_level']);
        });

        Schema::create('salary_levels', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 100);
            $table->string('level_type', 10)->default('GRADE');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('salary_level_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('salary_level_id')->constrained()->cascadeOnDelete();
            $table->decimal('monthly_amount', 15, 2);
            $table->date('effective_date');
            $table->string('notes', 255)->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['salary_level_id', 'effective_date']);
        });

        Schema::create('division_allowance_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('division_id')->constrained()->cascadeOnDelete();
            $table->string('position_level', 10);
            $table->decimal('monthly_amount', 15, 2);
            $table->date('effective_date');
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['division_id', 'position_level', 'effective_date']);
        });

        Schema::create('work_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->time('standard_in_time');
            $table->time('standard_out_time');
            $table->integer('grace_period_minutes')->default(10);
            $table->integer('late_tier1_minutes')->default(30);
            $table->json('active_days');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('work_calendars', function (Blueprint $table) {
            $table->id();
            $table->date('calendar_date')->unique();
            $table->string('name', 150);
            $table->string('day_type', 20)->default('LIBUR');
            $table->text('note')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('nip', 30)->unique();
            $table->string('fingerprint_pin', 20)->unique();
            $table->string('full_name', 150);
            $table->string('phone', 20)->nullable();
            $table->foreignId('job_role_id')->constrained()->restrictOnDelete();
            $table->foreignId('work_schedule_id')->constrained()->restrictOnDelete();
            $table->foreignId('salary_level_id')->constrained()->restrictOnDelete();
            $table->string('employment_status', 15)->default('TRAINING');
            $table->string('pay_scheme', 20)->default('BULANAN');
            $table->decimal('individual_base_salary', 15, 2)->nullable();
            $table->decimal('daily_rate', 15, 2)->nullable();
            $table->date('hire_date');
            $table->date('termination_date')->nullable();
            $table->string('bank_name', 50)->nullable();
            $table->string('bank_account_number', 50)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['is_active', 'pay_scheme']);
        });

        Schema::create('employee_salary_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->foreignId('salary_level_id')->constrained()->restrictOnDelete();
            $table->string('employment_status', 15);
            $table->date('effective_date');
            $table->string('notes', 255)->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['employee_id', 'effective_date']);
        });

        Schema::create('penalty_rules', function (Blueprint $table) {
            $table->id();
            $table->string('violation_code', 30);
            $table->string('violation_name', 100);
            $table->string('applies_to', 30)->default('KETERLAMBATAN');
            $table->decimal('point_value', 4, 2)->default(1);
            $table->boolean('affects_attendance_allowance')->default(false);
            $table->date('effective_date');
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['violation_code', 'effective_date']);
        });

        Schema::create('payroll_configs', function (Blueprint $table) {
            $table->id();
            $table->string('config_key', 60);
            $table->decimal('config_value', 15, 4);
            $table->string('value_type', 15)->default('MONEY');
            $table->date('effective_date');
            $table->string('description', 255)->nullable();
            $table->timestamp('updated_at')->useCurrent();
            $table->unique(['config_key', 'effective_date']);
        });

        Schema::create('piece_rate_rates', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('operation', 20);
            $table->unsignedBigInteger('item_id')->nullable()->index();
            $table->string('size', 10)->nullable();
            $table->decimal('rate_per_pcs', 12, 2);
            $table->decimal('reject_deduction_rate', 12, 2)->default(0);
            $table->date('effective_date');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('attendance_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->restrictOnDelete();
            $table->date('log_date');
            $table->timestampTz('scan_in')->nullable();
            $table->timestampTz('scan_out')->nullable();
            $table->integer('raw_scan_count')->default(0);
            $table->string('presence_status', 20)->default('ALPA');
            $table->string('punctuality_status', 20)->nullable();
            $table->integer('late_minutes')->default(0);
            $table->decimal('penalty_points', 4, 2)->default(0);
            $table->decimal('overtime_hours', 4, 2)->default(0);
            $table->decimal('absence_weight', 4, 2)->default(0);
            $table->decimal('custom_point_override', 4, 2)->nullable();
            $table->text('custom_point_note')->nullable();
            $table->boolean('is_inferred')->default(false);
            $table->text('correction_reason')->nullable();
            $table->foreignId('corrected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('corrected_at')->nullable();
            $table->boolean('is_locked')->default(false);
            $table->timestamps();
            $table->unique(['employee_id', 'log_date']);
            $table->index(['presence_status', 'punctuality_status']);
        });

        Schema::create('unmapped_attendance_logs', function (Blueprint $table) {
            $table->id();
            $table->string('raw_pin', 50);
            $table->timestampTz('scan_time');
            $table->string('scan_type', 20)->nullable();
            $table->string('file_name', 150);
            $table->string('file_hash', 64)->nullable();
            $table->boolean('is_resolved')->default(false);
            $table->foreignId('resolved_employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('cash_advances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->restrictOnDelete();
            $table->decimal('principal_amount', 15, 2);
            $table->decimal('installment_amount', 15, 2);
            $table->decimal('outstanding_balance', 15, 2);
            $table->string('payment_method', 10)->default('CICIL');
            $table->string('status', 20)->default('ACTIVE');
            $table->date('started_at');
            $table->date('settled_at')->nullable();
            $table->text('note')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('payrolls', function (Blueprint $table) {
            $table->id();
            $table->string('payroll_number', 50)->unique();
            $table->date('period_start');
            $table->date('period_end');
            $table->integer('total_employees')->default(0);
            $table->decimal('total_gross_amount', 15, 2)->default(0);
            $table->decimal('total_deduction_amount', 15, 2)->default(0);
            $table->decimal('total_net_amount', 15, 2)->default(0);
            $table->string('status', 30)->default('DRAFT');
            $table->foreignId('submitted_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('submitted_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('approved_at')->nullable();
            $table->timestampTz('paid_at')->nullable();
            $table->string('payment_proof_path', 255)->nullable();
            $table->text('rejection_notes')->nullable();
            $table->string('idempotency_key', 64)->nullable()->unique();
            $table->timestamps();
            $table->index(['period_start', 'period_end']);
            $table->index('status');
        });

        Schema::create('payroll_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payroll_id')->constrained()->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained()->restrictOnDelete();
            $table->string('salary_level_code_snapshot', 30);
            $table->string('employment_status_snapshot', 15);
            $table->string('pay_scheme_snapshot', 20)->default('BULANAN');
            $table->integer('attendance_days')->default(0);
            $table->decimal('base_salary', 15, 2)->default(0);
            $table->decimal('daily_allowance_amount', 15, 2)->default(0);
            $table->decimal('overtime_hours', 4, 2)->default(0);
            $table->decimal('overtime_amount', 15, 2)->default(0);
            $table->decimal('position_allowance_amount', 15, 2)->default(0);
            $table->integer('piece_rate_pcs')->default(0);
            $table->decimal('piece_rate_amount', 15, 2)->default(0);
            $table->decimal('absence_days_effective', 4, 2)->default(0);
            $table->decimal('absence_deduction_amount', 15, 2)->default(0);
            $table->decimal('sick_days_raw', 4, 2)->default(0);
            $table->decimal('total_penalty_points', 4, 2)->default(0);
            $table->decimal('penalty_deduction_amount', 15, 2)->default(0);
            $table->decimal('cash_advance_deduction', 15, 2)->default(0);
            $table->decimal('net_salary', 15, 2)->default(0);
            $table->decimal('take_home_pay', 15, 2)->default(0);
            $table->decimal('carry_forward_debt', 15, 2)->default(0);
            $table->decimal('adjustment_amount', 15, 2)->default(0);
            $table->text('adjustment_note')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['payroll_id', 'employee_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_items');
        Schema::dropIfExists('payrolls');
        Schema::dropIfExists('cash_advances');
        Schema::dropIfExists('unmapped_attendance_logs');
        Schema::dropIfExists('attendance_logs');
        Schema::dropIfExists('piece_rate_rates');
        Schema::dropIfExists('payroll_configs');
        Schema::dropIfExists('penalty_rules');
        Schema::dropIfExists('employee_salary_histories');
        Schema::dropIfExists('employees');
        Schema::dropIfExists('work_calendars');
        Schema::dropIfExists('work_schedules');
        Schema::dropIfExists('division_allowance_rates');
        Schema::dropIfExists('salary_level_histories');
        Schema::dropIfExists('salary_levels');
        Schema::dropIfExists('job_roles');
        Schema::dropIfExists('divisions');
    }
};
