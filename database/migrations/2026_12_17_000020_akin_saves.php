<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('akin_saves', function(Blueprint $table){
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->unsignedInteger('revision');
            $table->text('payload');
            $table->timestamp('saved_at');
        });
    }
    public function down(): void { Schema::dropIfExists('akin_saves'); }
};
