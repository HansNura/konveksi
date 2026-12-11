<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('item_categories', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 100);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name', 100);
            $table->string('warehouse_type', 20);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('inventory_items', function (Blueprint $table) {
            $table->id();
            $table->string('sku', 50)->unique();
            $table->string('name', 150);
            $table->foreignId('category_id')->constrained('item_categories')->restrictOnDelete();
            $table->unsignedBigInteger('parent_item_id')->nullable()->index();
            $table->string('color', 50)->nullable();
            $table->string('size', 10)->nullable();
            $table->decimal('last_purchase_price', 15, 2)->default(0);
            $table->decimal('avg_cost', 15, 2)->default(0);
            $table->decimal('sale_price', 15, 2)->nullable();
            $table->string('base_unit', 15)->default('METER');
            $table->string('valuation_method', 20)->default('MOVING_AVERAGE');
            $table->decimal('reorder_point', 12, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->index('category_id');
        });

        Schema::create('inventory_stocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->decimal('qty', 12, 2)->default(0);
            $table->decimal('avg_cost', 15, 2)->default(0);
            $table->decimal('reorder_point', 12, 2)->nullable();
            $table->timestamp('updated_at')->useCurrent();
            $table->unique(['warehouse_id', 'item_id']);
            $table->index(['qty', 'reorder_point']);
        });

        Schema::create('item_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('inventory_items')->cascadeOnDelete();
            $table->string('unit_name', 30);
            $table->decimal('conversion_ratio', 12, 4)->default(1);
            $table->decimal('unit_length_variance', 12, 4)->nullable();
            $table->boolean('is_purchase_unit')->default(true);
            $table->timestamps();
            $table->unique(['item_id', 'unit_name']);
        });

        Schema::create('vendors', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 150);
            $table->string('pic_name', 100)->nullable();
            $table->string('phone', 30)->nullable();
            $table->text('address')->nullable();
            $table->string('term_of_payment', 50)->nullable()->default('CASH');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 150);
            $table->string('pic_name', 100)->nullable();
            $table->string('phone', 30)->nullable();
            $table->text('shipping_address')->nullable();
            $table->string('email', 150)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->id();
            $table->string('po_number', 50)->unique();
            $table->foreignId('vendor_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->nullable()->constrained()->nullOnDelete();
            $table->date('order_date');
            $table->date('expected_delivery_date')->nullable();
            $table->string('status', 30)->default('ORDERED');
            $table->decimal('total_amount', 15, 2)->default(0);
            $table->boolean('requires_approval')->default(false);
            $table->foreignId('approved_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('approved_at')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['vendor_id', 'status']);
        });

        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->string('unit_name', 30);
            $table->decimal('conversion_ratio', 12, 4)->default(1);
            $table->decimal('ordered_qty', 12, 2);
            $table->decimal('received_qty', 12, 2)->default(0);
            $table->decimal('ordered_qty_base', 12, 2);
            $table->decimal('received_qty_base', 12, 2)->default(0);
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->decimal('subtotal', 15, 2)->default(0);
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('goods_receipts', function (Blueprint $table) {
            $table->id();
            $table->string('gr_number', 50)->unique();
            $table->foreignId('purchase_order_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->date('receipt_date');
            $table->string('delivery_note_ref', 100)->nullable();
            $table->foreignId('received_by')->constrained('users')->restrictOnDelete();
            $table->string('status', 20)->default('RECEIVED');
            $table->text('notes')->nullable();
            $table->string('idempotency_key', 64)->nullable()->unique();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('goods_receipt_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('goods_receipt_id')->constrained()->cascadeOnDelete();
            $table->foreignId('po_item_id')->constrained('purchase_order_items')->restrictOnDelete();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->string('unit_name', 30);
            $table->decimal('received_qty', 12, 2);
            $table->decimal('conversion_ratio', 12, 4)->default(1);
            $table->decimal('base_qty', 12, 2);
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->decimal('defect_qty', 12, 2)->default(0);
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('item_lots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('goods_receipt_item_id')->nullable()->constrained('goods_receipt_items')->nullOnDelete();
            $table->string('lot_number', 50)->nullable();
            $table->string('color_lot', 50)->nullable();
            $table->string('roll_serial', 50)->nullable();
            $table->decimal('actual_length', 12, 2)->nullable();
            $table->decimal('remaining_qty', 12, 2)->default(0);
            $table->timestampTz('received_at')->useCurrent();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['item_id', 'warehouse_id', 'remaining_qty']);
        });

        Schema::create('item_vendor_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('inventory_items')->cascadeOnDelete();
            $table->foreignId('vendor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_order_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('unit_price', 15, 2);
            $table->date('price_date');
            $table->timestamp('created_at')->useCurrent();
            $table->index(['item_id', 'vendor_id', 'price_date']);
        });

        Schema::create('inventory_ledger', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('lot_id')->nullable()->constrained('item_lots')->nullOnDelete();
            $table->string('transaction_type', 30);
            $table->string('reference_type', 50);
            $table->unsignedBigInteger('reference_id');
            $table->string('reference_number', 50);
            $table->decimal('qty_in', 12, 2)->default(0);
            $table->decimal('qty_out', 12, 2)->default(0);
            $table->decimal('balance_after', 12, 2);
            $table->decimal('unit_cost', 15, 2)->default(0);
            $table->decimal('value_delta', 15, 2)->default(0);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['item_id', 'warehouse_id', 'created_at']);
            $table->index(['reference_type', 'reference_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_ledger');
        Schema::dropIfExists('item_vendor_histories');
        Schema::dropIfExists('item_lots');
        Schema::dropIfExists('goods_receipt_items');
        Schema::dropIfExists('goods_receipts');
        Schema::dropIfExists('purchase_order_items');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('vendors');
        Schema::dropIfExists('item_units');
        Schema::dropIfExists('inventory_stocks');
        Schema::dropIfExists('inventory_items');
        Schema::dropIfExists('warehouses');
        Schema::dropIfExists('item_categories');
    }
};
