<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::table('caravans',function(Blueprint $t){
            $t->string('kind')->default('internal');
            $t->unsignedBigInteger('recipient')->nullable();
            $t->unsignedBigInteger('team')->nullable();
            $t->unsignedBigInteger('raider')->nullable();
            $t->json('loot')->nullable();
            $t->index(['recipient','status','arrival']);
        });
    }
    public function down():void
    {
        Schema::table('caravans',function(Blueprint $t){
            $t->dropIndex(['recipient','status','arrival']);
            $t->dropColumn(['kind','recipient','team','raider','loot']);
        });
    }
};
