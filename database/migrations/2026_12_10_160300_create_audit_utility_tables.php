<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_trail_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 30);
            $table->string('module', 50);
            $table->string('record_id', 100)->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['module', 'created_at']);
            $table->index('created_at');
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 150);
            $table->text('message');
            $table->string('link_url', 255)->nullable();
            $table->boolean('is_read')->default(false);
            $table->timestampTz('read_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['user_id', 'is_read', 'created_at']);
        });

        Schema::create('document_sequences', function (Blueprint $table) {
            $table->id();
            $table->string('doc_type', 10);
            $table->string('period_key', 6);
            $table->bigInteger('last_number')->default(0);
            $table->timestamp('updated_at')->useCurrent();
            $table->unique(['doc_type', 'period_key']);
        });

        Schema::create('idempotency_keys', function (Blueprint $table) {
            $table->id();
            $table->uuid('key');
            $table->string('scope', 60);
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('request_hash', 64)->nullable();
            $table->string('response_ref', 100)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['key', 'scope']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('idempotency_keys');
        Schema::dropIfExists('document_sequences');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('audit_trail_logs');
    }
};
