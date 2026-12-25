<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('world_players',function(Blueprint $t){
            $t->unsignedInteger('gold')->default(300);
            $t->unsignedInteger('food')->default(180);
            $t->unsignedInteger('conquests')->default(0);
            $t->timestamp('income_at')->nullable();
        });
        Schema::create('campaigns',function(Blueprint $t){
            $t->id();
            $t->foreignId('world_id')->constrained();
            $t->foreignId('user_id')->constrained();
            $t->foreignId('district_id')->constrained();
            $t->foreignId('exam_attempt_id')->constrained();
            $t->unsignedBigInteger('previous_owner')->nullable();
            $t->string('status')->default('active');
            $t->unsignedTinyInteger('units');
            $t->string('commander');
            $t->unsignedTinyInteger('bonus');
            $t->unsignedInteger('goal');
            $t->unsignedInteger('score')->default(0);
            $t->json('board');
            $t->json('turns');
            $t->timestamps();
            $t->index(['world_id','user_id','status']);
        });
    }
    public function down():void
    {
        Schema::dropIfExists('campaigns');
        Schema::table('world_players',fn(Blueprint $t)=>$t->dropColumn(['gold','food','conquests','income_at']));
    }
};
