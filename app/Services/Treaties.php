<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Treaties
{
    public static function involving(int $team)
    {
        return DB::table('pacts')->where('expires','>',now()->timestamp)
            ->where(fn($q)=>$q->where('sender',$team)->orWhere('receiver',$team))
            ->whereIn('sender',DB::table('alliances')->select('id')->where('world_id',1))
            ->whereIn('receiver',DB::table('alliances')->select('id')->where('world_id',1));
    }

    public static function peace(?int $a,?int $b):bool
    {
        return $a && $b && $a!=$b && self::involving($a)->where(['accepted'=>true,'kind'=>'peace'])
            ->where(fn($q)=>$q->where('sender',$b)->orWhere('receiver',$b))->exists();
    }

    public static function trade(?int $team):int
    {
        return $team && self::involving($team)->where(['accepted'=>true,'kind'=>'trade'])->exists()?5:0;
    }
}
