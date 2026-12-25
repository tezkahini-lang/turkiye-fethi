<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::table('alliances',fn(Blueprint $t)=>$t->unsignedTinyInteger('hall')->default(1));
        Schema::create('pacts',function(Blueprint $t){
            $t->id();
            $t->unsignedBigInteger('sender');
            $t->unsignedBigInteger('receiver');
            $t->string('kind',12);
            $t->boolean('accepted')->default(false);
            $t->unsignedBigInteger('expires')->index();
        });
        Schema::create('banner_runs',function(Blueprint $t){
            $t->id();
            $t->unsignedBigInteger('user_id');
            $t->unsignedBigInteger('team')->nullable();
            $t->date('week')->index();
            $t->date('day');
            $t->unsignedBigInteger('ends');
            $t->unsignedBigInteger('last_hit')->default(0);
            $t->unsignedTinyInteger('target');
            $t->unsignedInteger('score')->default(0);
            $t->index(['user_id','day']);
        });
        Schema::create('banner_prizes',function(Blueprint $t){
            $t->unsignedBigInteger('user_id');
            $t->date('week');
            $t->string('prize',12);
            $t->primary(['user_id','week','prize']);
        });
    }

    public function down():void
    {
        foreach(['banner_prizes','banner_runs','pacts'] as $table)Schema::dropIfExists($table);
        Schema::table('alliances',fn(Blueprint $t)=>$t->dropColumn('hall'));
    }
};
