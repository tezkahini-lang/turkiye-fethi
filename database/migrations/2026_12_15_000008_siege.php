<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up():void
    {
        Schema::table('campaigns',fn(Blueprint $t)=>$t->unsignedBigInteger('exam_attempt_id')->nullable()->change());
        Schema::table('campaigns',function(Blueprint $t){
            $t->unsignedBigInteger('team_at_start')->nullable();
            $t->unsignedInteger('league_points')->default(0);
        });
        Schema::table('world_players',fn(Blueprint $t)=>$t->json('barracks')->nullable());
    }
    public function down():void
    {
        if(DB::table('campaigns')->whereNull('exam_attempt_id')->exists()) throw new RuntimeException('Sınavsız seferler varken geri alınamaz.');
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn('barracks'));
        Schema::table('campaigns',fn(Blueprint $t)=>$t->dropColumn(['team_at_start','league_points']));
        Schema::table('campaigns',fn(Blueprint $t)=>$t->unsignedBigInteger('exam_attempt_id')->nullable(false)->change());
    }
};
