<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up():void
    {
        Schema::table('world_players',function(Blueprint $t){
            $t->date('last_reward')->nullable();
            $t->unsignedInteger('reward_days')->default(0);
        });
    }
    public function down():void
    {
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn(['last_reward','reward_days']));
    }
};
