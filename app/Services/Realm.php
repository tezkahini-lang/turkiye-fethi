<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Realm
{
    public const NAMES=['Mercan','Bozkır','Gökay'];
    public const WEATHER=['Güneş','Yağmur','Kar','Sis'];

    public static function sky(int $now):int
    {
        return intdiv($now,900)%4;
    }

    // The world row is locked by the caller. Never occupy a player, starting site or active campaign.
    public static function expand(int $house,int $now):void
    {
        $owned=DB::table('house_lands')->where('house',$house)->pluck('district_id');
        if($owned->count()>=36)return;
        $free=DB::table('districts')->where('province_id','!=',34)
            ->whereNotIn('id',DB::table('house_lands')->select('district_id'));
        foreach(['district_ownership','starting_locations','campaigns'] as $table){
            $used=DB::table($table)->where('world_id',1)->select('district_id');
            if($table==='campaigns')$used->where('status','active');
            $free->whereNotIn('id',$used);
        }
        if($owned->isEmpty()){
            $province=[35,58,25][$house];
            $target=(clone $free)->where('province_id',$province)->orderBy('id')->value('id')??$free->orderBy('id')->value('id');
        }else{
            $adj=DB::table('district_neighbors')->whereIn('a',$owned)->pluck('b')
                ->merge(DB::table('district_neighbors')->whereIn('b',$owned)->pluck('a'));
            $target=$free->whereIn('id',$adj)->orderBy('id')->value('id');
        }
        if($target)DB::table('house_lands')->insert(['district_id'=>$target,'house'=>$house,'since'=>$now]);
    }

    public static function advance($world,int $now):void
    {
        $slot=intdiv($now,900);
        $steps=$world->expansion===null?2:min(4,$slot-$world->expansion);
        if($steps<=0)return;
        for($i=0;$i<$steps;$i++){
            foreach(array_keys(self::NAMES) as $house)self::expand($house,$now);
        }
        DB::table('worlds')->where('id',1)->update(['expansion'=>$slot]);
    }

    public static function state($p):array
    {
        return json_decode($p->dynasty??'{}',true)+['next'=>now()->timestamp+120,'raid'=>null,'report'=>null,
            'wins'=>0,'seals'=>0,'empire'=>'','tribute'=>'','streak'=>0];
    }
}
