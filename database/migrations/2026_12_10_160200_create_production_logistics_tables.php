<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('spk_productions', function (Blueprint $table) {
            $table->id();
            $table->string('spk_number', 50)->unique();
            $table->string('model_name', 150);
            $table->integer('target_pcs_total')->default(0);
            $table->foreignId('tailor_employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->date('issued_date');
            $table->date('deadline_date')->nullable();
            $table->string('status', 20)->default('DRAFT');
            $table->decimal('reconciliation_variance', 12, 2)->default(0);
            $table->timestampTz('closed_at')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['status', 'deadline_date']);
        });

        Schema::create('spk_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spk_production_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->string('size', 10);
            $table->integer('target_pcs')->default(0);
            $table->integer('produced_good_pcs')->default(0);
            $table->integer('reject_pcs')->default(0);
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['spk_production_id', 'item_id', 'size']);
        });

        Schema::create('spk_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spk_production_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('lot_id')->nullable()->constrained('item_lots')->nullOnDelete();
            $table->decimal('qty_issued_base', 12, 2);
            $table->timestampTz('issued_at')->useCurrent();
            $table->foreignId('issued_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('spk_returns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spk_production_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->decimal('qty_returned_base', 12, 2);
            $table->string('condition', 20)->default('BAIK');
            $table->timestampTz('returned_at')->useCurrent();
            $table->foreignId('received_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('spk_outputs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spk_production_id')->constrained()->cascadeOnDelete();
            $table->foreignId('spk_item_id')->constrained('spk_items')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->string('size', 10);
            $table->integer('qty_good')->default(0);
            $table->integer('qty_reject')->default(0);
            $table->timestampTz('recorded_at')->useCurrent();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('warehouse_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('transfer_number', 50)->unique();
            $table->foreignId('from_warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('to_warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->date('transfer_date');
            $table->string('status', 20)->default('COMPLETED');
            $table->text('notes')->nullable();
            $table->string('idempotency_key', 64)->nullable()->unique();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('warehouse_transfer_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_transfer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('lot_id')->nullable()->constrained('item_lots')->nullOnDelete();
            $table->decimal('qty', 12, 2);
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('delivery_orders', function (Blueprint $table) {
            $table->id();
            $table->string('do_number', 50)->unique();
            $table->foreignId('customer_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->date('delivery_date');
            $table->text('destination_address');
            $table->string('expedition_name', 100)->nullable();
            $table->string('vehicle_plate_number', 20)->nullable();
            $table->string('driver_name', 100)->nullable();
            $table->string('status', 20)->default('PREPARED');
            $table->text('notes')->nullable();
            $table->string('idempotency_key', 64)->nullable()->unique();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('delivery_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->string('size', 10)->nullable();
            $table->decimal('shipped_qty', 12, 2);
            $table->string('unit_name', 15)->default('PCS');
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('stock_opnames', function (Blueprint $table) {
            $table->id();
            $table->string('opname_number', 50)->unique();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->date('opname_date');
            $table->string('status', 30)->default('DRAFT');
            $table->boolean('is_blind_count')->default(true);
            $table->decimal('total_discrepancy_valuation', 15, 2)->default(0);
            $table->foreignId('conducted_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('approved_at')->nullable();
            $table->text('rejection_notes')->nullable();
            $table->string('idempotency_key', 64)->nullable()->unique();
            $table->timestamps();
            $table->index('status');
        });

        Schema::create('stock_opname_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_opname_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->decimal('system_stock_qty', 12, 2);
            $table->timestampTz('snapshot_at')->useCurrent();
            $table->decimal('physical_stock_qty', 12, 2);
            $table->decimal('discrepancy_qty', 12, 2);
            $table->string('reason', 20)->default('KOREKSI');
            $table->decimal('unit_cost', 15, 2)->default(0);
            $table->decimal('discrepancy_valuation', 15, 2)->default(0);
            $table->foreignId('posted_ledger_id')->nullable()->constrained('inventory_ledger')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('void_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('original_ledger_id')->unique()->constrained('inventory_ledger')->restrictOnDelete();
            $table->foreignId('reversal_ledger_id')->constrained('inventory_ledger')->restrictOnDelete();
            $table->text('reason');
            $table->foreignId('voided_by')->constrained('users')->restrictOnDelete();
            $table->timestampTz('voided_at')->useCurrent();
            $table->boolean('notified_direksi')->default(false);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('void_transactions');
        Schema::dropIfExists('stock_opname_items');
        Schema::dropIfExists('stock_opnames');
        Schema::dropIfExists('delivery_order_items');
        Schema::dropIfExists('delivery_orders');
        Schema::dropIfExists('warehouse_transfer_items');
        Schema::dropIfExists('warehouse_transfers');
        Schema::dropIfExists('spk_outputs');
        Schema::dropIfExists('spk_returns');
        Schema::dropIfExists('spk_materials');
        Schema::dropIfExists('spk_items');
        Schema::dropIfExists('spk_productions');
    }
};
