<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('messages', function (Blueprint $table) {
            $table->id(); $table->foreignId('user_id')->constrained()->cascadeOnDelete(); $table->string('sender',12); $table->text('body'); $table->string('attachment_path')->nullable(); $table->timestamp('edited_at')->nullable(); $table->timestamps(); $table->index(['user_id','created_at']);
        });
        Schema::create('invitation_codes', function (Blueprint $table) {
            $table->string('code',32)->primary(); $table->string('label',120)->nullable(); $table->timestamps();
        });
        Schema::create('withdrawals', function (Blueprint $table) {
            $table->id(); $table->foreignId('user_id')->constrained()->cascadeOnDelete(); $table->decimal('amount',18,2); $table->string('method',16)->default('bank'); $table->string('bank_name',120)->default(''); $table->string('account_holder',120)->default(''); $table->text('account_number'); $table->string('ifsc',120)->default(''); $table->text('wallet_address')->nullable(); $table->string('network',24)->nullable(); $table->string('status',16)->default('pending')->index(); $table->string('note',500)->nullable(); $table->timestamp('processed_at')->nullable(); $table->timestamps(); $table->index(['user_id','created_at']);
        });
        Schema::create('blocked_ips', function (Blueprint $table) {
            $table->string('ip',45)->primary(); $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete(); $table->timestamp('blocked_at')->useCurrent();
        });
        Schema::create('app_settings', function (Blueprint $table) {
            $table->string('key',100)->primary(); $table->text('value'); $table->timestamps();
        });
        Schema::create('push_subscriptions', function (Blueprint $table) {
            $table->id(); $table->foreignId('user_id')->constrained()->cascadeOnDelete(); $table->string('endpoint',512); $table->text('p256dh'); $table->text('auth'); $table->timestamps(); $table->unique(['user_id','endpoint'],'push_sub_user_endpoint_unique');
        });
    }
    public function down(): void {
        foreach (['push_subscriptions','app_settings','blocked_ips','withdrawals','invitation_codes','messages'] as $table) Schema::dropIfExists($table);
    }
};
