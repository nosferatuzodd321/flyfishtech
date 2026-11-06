<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('trades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('coin', 12);
            $table->decimal('amount', 18, 2);
            $table->string('status', 16)->default('ongoing')->index();
            $table->decimal('multiplier', 12, 4)->nullable();
            $table->decimal('payout', 18, 2)->nullable();
            $table->string('side', 8)->nullable();
            $table->unsignedSmallInteger('leverage')->nullable();
            $table->decimal('entry_price', 24, 10)->nullable();
            $table->decimal('exit_price', 24, 10)->nullable();
            $table->timestamp('started_at')->useCurrent()->index();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status']);
        });
    }
    public function down(): void { Schema::dropIfExists('trades'); }
};
