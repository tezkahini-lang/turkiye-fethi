<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $map = json_decode(file_get_contents(public_path('atlas/index.json')), true, 512, JSON_THROW_ON_ERROR);
        if (count($map['regions']) !== 81 || count($map['districts']) !== 973 || count($map['edges']) !== 2618) {
            throw new \RuntimeException('Harita dosyası eksik.');
        }
        DB::transaction(function () use ($map) {
            $old = DB::table('map_versions')->first();
            if ($old && $old->sha256 !== $map['sha256']) {
                throw new \RuntimeException('Harita değişikliği için sürüm geçişi gerekiyor.');
            }
            DB::table('map_versions')->updateOrInsert(['version'=>$map['version']],
                ['source_date'=>$map['date'],'sha256'=>$map['sha256']]);
            DB::table('provinces')->upsert($map['regions'], ['id'], ['name']);
            foreach (array_chunk($map['districts'], 200) as $chunk) {
                DB::table('districts')->upsert($chunk, ['id'], ['province_id','name','area']);
            }
            DB::table('district_neighbors')->delete();
            foreach (array_chunk($map['edges'], 300) as $pairs) {
                DB::table('district_neighbors')->insert(array_map(fn ($p)=>['a'=>$p[0],'b'=>$p[1]],$pairs));
            }
            if (!DB::table('worlds')->where('id',1)->exists()) {
                DB::table('worlds')->insert(['id'=>1,'name'=>'Kalıcı dünya','map_version'=>$map['version']]);
                // Equidistant starting arc (~770-800 km from Istanbul): Black Sea, Central-East, Mediterranean
                foreach ([1835982,1835981,1835991,1826260,1341120,1240894] as $id) {
                    DB::table('starting_locations')->insert([
                        'world_id'=>1,'district_id'=>$id,'created_at'=>now(),'updated_at'=>now(),
                    ]);
                }
            }
        });
        $this->call(LessonSeeder::class);
    }
}

