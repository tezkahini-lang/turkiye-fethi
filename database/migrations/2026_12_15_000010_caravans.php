<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::table('district_ownership',fn(Blueprint $t)=>$t->json('settlement')->nullable());
        Schema::create('caravans',function(Blueprint $t){
            $t->id();
            $t->foreignId('world_id')->constrained();
            $t->foreignId('user_id')->constrained();
            $t->foreignId('origin')->constrained('districts');
            $t->foreignId('destination')->constrained('districts');
            $t->json('cargo');
            $t->unsignedBigInteger('sent');
            $t->unsignedBigInteger('arrival');
            $t->string('status')->default('moving');
            $t->boolean('reward')->default(false);
            $t->index(['world_id','user_id','status','arrival']);
        });
    }

    public function down():void
    {
        Schema::dropIfExists('caravans');
        Schema::table('district_ownership',fn(Blueprint $t)=>$t->dropColumn('settlement'));
    }
};
