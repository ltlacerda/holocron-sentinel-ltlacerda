<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('entity_id')
                ->constrained('entities')
                ->restrictOnDelete();
            $table->string('external_id')->unique();
            $table->string('type');
            $table->json('payload');
            $table->timestamp('created_at')->nullable();

            $table->index('created_at');
            $table->index(['entity_id', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
