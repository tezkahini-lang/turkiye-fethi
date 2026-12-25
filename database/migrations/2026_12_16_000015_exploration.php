<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::create('expeditions',function(Blueprint $t){
            $t->id();
            $t->unsignedBigInteger('user_id');
            $t->unsignedInteger('festival')->index();
            $t->string('code',40);
            foreach(['origin','destination','sent','arrival','points','gold','chests'] as $field)$t->unsignedInteger($field);
            $t->boolean('collected')->default(false);
            $t->unique(['user_id','code']);
            $t->index(['user_id','collected']);
        });
        Schema::create('festival_rewards',function(Blueprint $t){
            $t->unsignedBigInteger('user_id');
            $t->unsignedInteger('festival');
            $t->primary(['user_id','festival']);
        });
    }
    public function down():void
    {
        Schema::dropIfExists('festival_rewards');
        Schema::dropIfExists('expeditions');
    }
};
