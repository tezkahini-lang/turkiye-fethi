<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::create('push_devices',function(Blueprint $t){
            $t->string('fingerprint',64)->primary();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->text('subscription');
            $t->unsignedBigInteger('cursor');
            $t->unsignedInteger('retry')->default(0);
        });
        Schema::table('world_players',fn(Blueprint $t)=>$t->date('breach_week')->nullable());
    }
    public function down():void
    {
        Schema::dropIfExists('push_devices');
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn('breach_week'));
    }
};
