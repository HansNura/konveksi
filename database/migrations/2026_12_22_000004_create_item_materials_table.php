<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('item_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('inventory_items')->cascadeOnDelete();
            $table->foreignId('material_item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->decimal('qty_per_pcs', 12, 2);
            $table->decimal('waste_percent', 5, 2)->default(0);
            $table->string('notes', 255)->nullable();
            $table->timestamps();
            $table->unique(['item_id', 'material_item_id']);
            $table->index('material_item_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('item_materials');
    }
};
