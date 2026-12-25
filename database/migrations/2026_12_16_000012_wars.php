<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up():void
    {
        Schema::table('campaigns',function(Blueprint $t){
            $t->unsignedBigInteger('war_start')->nullable();
            $t->unsignedBigInteger('war_end')->nullable();
            $t->unsignedBigInteger('defending_team')->nullable();
            $t->unsignedTinyInteger('war_order')->default(1);
            $t->index(['world_id','status','war_end']);
        });
    }
    public function down():void
    {
        Schema::table('campaigns',function(Blueprint $t){
            $t->dropIndex(['world_id','status','war_end']);
            $t->dropColumn(['war_start','war_end','defending_team','war_order']);
        });
    }
};
