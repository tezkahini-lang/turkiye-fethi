<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('map_versions', function (Blueprint $t) {
            $t->string('version')->primary();
            $t->date('source_date');
            $t->string('sha256',64);
        });
        Schema::create('provinces', function (Blueprint $t) {
            $t->unsignedBigInteger('id')->primary();
            $t->string('name')->unique();
        });
        Schema::create('districts', function (Blueprint $t) {
            $t->unsignedBigInteger('id')->primary();
            $t->foreignId('province_id')->constrained();
            $t->string('name');
            $t->decimal('area',12,3);
            $t->unique(['province_id','name']);
        });
        Schema::create('district_neighbors', function (Blueprint $t) {
            $t->foreignId('a')->constrained('districts');
            $t->foreignId('b')->constrained('districts');
            $t->primary(['a','b']);
            $t->index('b');
        });
        Schema::create('worlds', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('map_version');
            $t->foreign('map_version')->references('version')->on('map_versions');
        });
        foreach (['starting_locations','world_players','district_ownership','province_ownership','ownership_history'] as $table) {
            Schema::create($table, function (Blueprint $t) use ($table) {
                $t->id();
                $t->foreignId('world_id')->constrained();
                if ($table !== 'starting_locations') {
                    $t->foreignId('user_id')->constrained();
                }
                if ($table === 'province_ownership') {
                    $t->foreignId('province_id')->constrained();
                    $t->unique(['world_id','province_id']);
                } else {
                    $t->foreignId('district_id')->constrained();
                    if ($table !== 'ownership_history') {
                        $t->unique(['world_id','district_id']);
                    } else {
                        $t->string('reason');
                    }
                }
                if ($table === 'world_players') $t->unique(['world_id','user_id']);
                $t->timestamps();
            });
        }
    }

    public function down(): void
    {
        foreach (['ownership_history','province_ownership','district_ownership','world_players',
            'starting_locations','worlds','district_neighbors','districts','provinces','map_versions'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
