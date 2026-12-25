<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up():void
    {
        Schema::table('worlds',fn(Blueprint $t)=>$t->unsignedInteger('expansion')->nullable());
        Schema::table('world_players',fn(Blueprint $t)=>$t->json('dynasty')->nullable());
        Schema::create('house_lands',function(Blueprint $t){
            $t->foreignId('district_id')->primary()->constrained('districts');
            $t->unsignedTinyInteger('house');
            $t->unsignedInteger('since');
        });
    }
    public function down():void
    {
        Schema::dropIfExists('house_lands');
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn('dynasty'));
        Schema::table('worlds',fn(Blueprint $t)=>$t->dropColumn('expansion'));
    }
};
