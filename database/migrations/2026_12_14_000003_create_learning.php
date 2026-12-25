<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('district_lessons', function(Blueprint $t) {
            $t->foreignId('district_id')->primary()->constrained();
            $t->text('content');
            $t->text('source')->nullable();
            $t->longText('pool');
            $t->unsignedInteger('revision')->default(1);
        });
        foreach (['lesson_reads','exam_attempts'] as $table) {
            Schema::create($table, function(Blueprint $t) use ($table) {
                $t->id();
                $t->foreignId('world_id')->constrained();
                $t->foreignId('user_id')->constrained()->cascadeOnDelete();
                $t->foreignId('district_id')->constrained();
                $t->unsignedInteger('revision');
                $t->timestamps();
                $keys=['world_id','user_id','district_id'];
                if ($table==='lesson_reads') {
                    $t->unique($keys);
                } else {
                    $t->index($keys);
                    $t->longText('snapshot');
                    $t->text('answers')->nullable();
                    $t->unsignedTinyInteger('score')->nullable();
                    $t->unsignedTinyInteger('bonus')->default(0);
                    $t->timestamp('consumed_at')->nullable();
                }
            });
        }
    }
    public function down(): void
    {
        foreach (['exam_attempts','lesson_reads','district_lessons'] as $table) Schema::dropIfExists($table);
    }
};
