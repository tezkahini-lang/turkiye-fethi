<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Market
{
    public static function journey(int $a,int $b):array
    {
        $km=Strategy::distanceKm($a,$b);
        $seconds=20+2*$km;
        return compact('km','seconds')+['fast'=>intdiv($seconds+1,2)];
    }

    public static function offers(int $district,int $level,?int $team=null):array
    {
        $ids=DB::table('district_neighbors')->where('a',$district)->orWhere('b',$district)
            ->get()->map(fn($edge)=>$edge->a==$district?$edge->b:$edge->a)->sort()->values();
        $day=now('Europe/Istanbul')->toDateString();
        $offers=[];
        $bonus=Treaties::trade($team);
        foreach($ids as $i=>$id){
            $goods=Caravans::GOODS;
            $give=$goods[($i+abs(crc32($day)))%4];
            $take=$goods[($i+abs(crc32($day))+1+($id%3))%4];
            $gain=$bonus+20+3*$level+($i===0?10:0);
            $offers[]=self::journey($district,$id)+['id'=>$id,'give'=>$give,'take'=>$take,'gain'=>$gain,'price'=>10,
                'featured'=>$i===0,'key'=>$day.'-'.$district.'-'.$id.'-'.$level.($bonus?'-pact':'')];
        }
        return $offers;
    }

    public static function deal($p,int $district,array &$s,array &$money,string $key):string
    {
        $offer=collect(self::offers($district,$s['levels']['market'],$p->alliance_id))->firstWhere('key',$key);
        abort_unless($offer,409,'Teklif güncellendi. Tekrar seç.');
        $now=now()->timestamp;
        abort_if($s['cooldown']>$now,409,'Pazarın yenilenmesini bekle.');
        abort_if(Caravans::routes($p->user_id)->where('status','moving')->count()>=3,409,'Zaten üç sevkiyat yolda.');
        $give=$offer['give'];
        if(isset($money[$give]))$money[$give]-=$offer['price'];
        else $s[$give]-=$offer['price'];
        $cargo=array_fill_keys(Caravans::GOODS,0);
        $cargo[$offer['take']]=$offer['gain'];
        $cargo['soldiers']=[0,0,0,0];
        Caravans::routes($p->user_id)->insert(['world_id'=>1,'user_id'=>$p->user_id,'kind'=>'trade',
            'origin'=>$offer['id'],'destination'=>$district,'sent'=>$now,'arrival'=>$now+$offer['seconds'],'cargo'=>json_encode($cargo)]);
        $s['cooldown']=$now+$offer['seconds'];
        return 'Sipariş yola çıktı. Ürünler varışta depoya eklenecek.';
    }

    public static function allies($p)
    {
        if(!$p->alliance_id)return collect();
        return DB::table('world_players as p')->join('users as u','p.user_id','=','u.id')
            ->where(['p.world_id'=>1,'p.alliance_id'=>$p->alliance_id])->where('p.user_id','!=',$p->user_id)
            ->get(['u.name','p.district_id as id','p.user_id']);
    }

    public static function loot($row):array
    {
        $cargo=json_decode($row->cargo,true);
        $divisor=array_sum($cargo['soldiers'])?10:5;
        $loot=[];
        foreach(Caravans::GOODS as $key)$loot[$key]=intdiv($cargo[$key],$divisor);
        return $loot;
    }
}


