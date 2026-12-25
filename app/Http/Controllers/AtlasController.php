<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AtlasController extends Controller
{
    private const WORLD = 1;

    private function table(string $table)
    {
        return DB::table($table)->where('world_id',self::WORLD);
    }

    public function state(Request $request)
    {
        if(auth()->check())\App\Services\Wars::sync();
        $user = $request->user()?->id;
        return response()->json([
            'bonuses'=>$user ? $this->table('exam_attempts')->where('user_id',$user)
                ->where('bonus','>',0)->whereNull('consumed_at')->pluck('bonus','district_id') : [],
            'starts'=>$this->table('starting_locations')->pluck('district_id'),
            'taken'=>$this->table('district_ownership')->pluck('district_id'),
            'mine'=>$user ? $this->table('district_ownership')->where('user_id',$user)->pluck('district_id') : [],
            'home'=>$user ? $this->table('world_players')->where('user_id',$user)->value('district_id') : null,
        ])->header('Cache-Control','private, no-store');
    }

    public function configure(Request $request)
    {
        $data = $request->validate(['district_id'=>'required|integer|exists:districts,id','enabled'=>'required|boolean']);
        DB::transaction(function () use ($data) {
            DB::table('districts')->where('id',$data['district_id'])->lockForUpdate()->first();
            $key = ['world_id'=>self::WORLD,'district_id'=>$data['district_id']];
            if ($data['enabled']) {
                DB::table('worlds')->where('id',1)->lockForUpdate()->first();
                DB::table('house_lands')->where('district_id',$data['district_id'])->delete();
                DB::table('starting_locations')->updateOrInsert($key,['created_at'=>now(),'updated_at'=>now()]);
            } else {
                DB::table('starting_locations')->where($key)->delete();
            }
        });
        return $this->state($request);
    }

    public function start(Request $request)
    {
        $id = $request->validate(['district_id'=>'required|integer|exists:districts,id'])['district_id'];
        $user = $request->user()->id;
        DB::transaction(function () use ($id,$user) {
            // Lock the player first, then the district. Admin edits lock the same district.
            DB::table('users')->where('id',$user)->lockForUpdate()->first();
            DB::table('districts')->where('id',$id)->lockForUpdate()->first();
            abort_if($this->table('world_players')->where('user_id',$user)->exists(),409,'Başlangıç ilçen zaten kayıtlı.');
            abort_unless($this->table('starting_locations')->where('district_id',$id)->exists(),403,'Bu ilçe başlangıca kapalı.');
            abort_if($this->table('district_ownership')->where('district_id',$id)->exists(),409,'Bu ilçe başka bir oyuncuya ait.');
            $row=['world_id'=>self::WORLD,'district_id'=>$id,'user_id'=>$user,'created_at'=>now(),'updated_at'=>now()];
            DB::table('world_players')->insert($row);
            DB::table('district_ownership')->insert($row);
            DB::table('ownership_history')->insert($row+['reason'=>'start']);
        },3);
        return $this->state($request);
    }

    public function neighbors(int $id)
    {
        abort_unless(DB::table('districts')->where('id',$id)->exists(),404);
        return DB::table('district_neighbors')->where('a',$id)->pluck('b')
            ->merge(DB::table('district_neighbors')->where('b',$id)->pluck('a'))->sort()->values();
    }
}



