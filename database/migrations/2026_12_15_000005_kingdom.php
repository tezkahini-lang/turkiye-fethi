<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::table('world_players',fn(Blueprint $t)=>$t->json('estate')->nullable());
        Schema::table('campaigns',fn(Blueprint $t)=>$t->unsignedTinyInteger('castle_bonus')->default(0));
        Schema::create('province_targets',function(Blueprint $t){
            $t->unsignedBigInteger('province_id')->primary();
            $t->json('targets');
        });
    }
    public function down():void
    {
        Schema::dropIfExists('province_targets');
        Schema::table('campaigns',fn(Blueprint $t)=>$t->dropColumn('castle_bonus'));
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn('estate'));
    }
};
