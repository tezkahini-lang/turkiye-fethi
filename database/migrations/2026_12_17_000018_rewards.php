<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void
 {
    Schema::table('world_players',function(Blueprint $t){
        $t->json('perks')->nullable();
        $t->date('harvest_day')->nullable();
    });
    Schema::create('reward_cards',function(Blueprint $t){
        $t->id();
        $t->foreignId('user_id')->constrained()->cascadeOnDelete();
        $t->date('day');
        $t->string('card',12);
        $t->string('ticket',64)->nullable()->unique();
        $t->unsignedBigInteger('issued')->nullable();
        $t->string('source',12)->nullable();
        $t->string('receipt',128)->nullable()->unique();
        $t->unique(['user_id','day','card']);
    });
 }
 public function down():void
 {
    Schema::dropIfExists('reward_cards');
    Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn(['perks','harvest_day']));
 }
};
