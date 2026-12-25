<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('alliances', function(Blueprint $t){
            $t->id();
            $t->foreignId('world_id')->constrained();
            $t->string('name',24);
            $t->foreignId('leader_id')->constrained('users');
            $t->unique(['world_id','name']);
        });
        Schema::table('world_players', function(Blueprint $t){
            $t->foreignId('alliance_id')->nullable()->constrained()->nullOnDelete();
            foreach(['chests','defne_level','bora_level'] as $key) $t->unsignedInteger($key)->default(1);
            $t->unsignedInteger('tokens')->default(0);
            $t->unsignedInteger('divan_version')->default(0);
        });
        Schema::table('campaigns', fn(Blueprint $t)=>$t->unsignedTinyInteger('hero_bonus')->default(0));
        Schema::create('governors',function(Blueprint $t){
            $t->foreignId('world_id')->constrained();
            $t->foreignId('province_id')->constrained();
            $t->foreignId('user_id')->constrained();
            $t->string('policy')->default('trade');
            $t->dateTime('expires_at');
            $t->primary(['world_id','province_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('governors');
        Schema::table('campaigns',fn(Blueprint $t)=>$t->dropColumn('hero_bonus'));
        Schema::table('world_players',function(Blueprint $t){
            $t->dropConstrainedForeignId('alliance_id');
            $t->dropColumn(['chests','tokens','defne_level','bora_level','divan_version']);
        });
        Schema::dropIfExists('alliances');
    }
};
