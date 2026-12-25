<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::create('signals',function(Blueprint $t){
            $t->id();
            $t->unsignedBigInteger('world_id');
            $t->unsignedBigInteger('team')->nullable();
            $t->unsignedBigInteger('recipient')->nullable();
            $t->unsignedBigInteger('author')->nullable();
            $t->unsignedBigInteger('campaign')->nullable();
            $t->string('kind',20);
            $t->string('body',300);
            $t->unsignedBigInteger('sent');
            $t->index(['world_id','recipient','id']);
            $t->index(['world_id','team','kind','id']);
        });
        Schema::create('rally_credits',function(Blueprint $t){
            $t->unsignedBigInteger('world_id');
            $t->unsignedBigInteger('team');
            $t->unsignedBigInteger('user_id');
            $t->date('day');
            $t->primary(['world_id','team','day','user_id']);
        });
        Schema::table('world_players',function(Blueprint $t){
            $t->unsignedBigInteger('alert_cursor')->default(0);
            $t->unsignedBigInteger('chat_cursor')->default(0);
            $t->date('rally_claim')->nullable();
        });
    }

    public function down():void
    {
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn(['alert_cursor','chat_cursor','rally_claim']));
        Schema::dropIfExists('rally_credits');
        Schema::dropIfExists('signals');
    }
};
