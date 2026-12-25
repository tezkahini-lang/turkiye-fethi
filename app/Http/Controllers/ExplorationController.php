<?php
namespace App\Http\Controllers;

use App\Services\Strategy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ExplorationController extends Controller
{
    // Durations divide the six-hour festival. Routes continue across festival boundaries.
    private const HOUSES=[
        ['Mercan Beyliği',240,[17,10,35,20,3,43,16]],
        ['Bozkır Beyliği',300,[6,18,55,60,58,38,50,68,42]],
        ['Gökay Beyliği',360,[25,36,4,65,13,21,23,24]],
    ];
    private const EVENTS=[
        ['Altın Ufuklar','Her keşif +15 altın kazandırır.'],
        ['Büyük Göç','Bütün keşifler %25 daha kısa sürer.'],
        ['Sancak Şenliği','Beylik yarışlarında iki kat şan kazanılır.']
    ];

    private function options($p,int $now,int $festival):array
    {
        $home=$p->district_id;
        $round=intdiv($now,600);
        $near=DB::table('district_neighbors')->where('a',$home)->orWhere('b',$home)->get()
            ->map(fn($edge)=>$edge->a==$home?$edge->b:$edge->a)->sort()->values();
        $destinations=range(1,81);
        usort($destinations,fn($a,$b)=>crc32("$round:$a")<=>crc32("$round:$b"));
        $options=[];
        foreach(['Kayıp kese','Mühürlü sandık','Efsanevi emanet'] as $i=>$name){
            $destination=$i===0&&$near->count()?$near[$round%$near->count()]:$destinations[$i];
            $options[]=['code'=>"t$i-$round",'name'=>$name,'destination'=>$destination,'deadline'=>($round+1)*600,
                'points'=>[5,10,15][$i],'cost'=>[3,8,14][$i],'gold'=>[12,25,45][$i],'chests'=>$i===2?1:0];
        }
        foreach(self::HOUSES as $i=>[$name,$duration,$route]){
            $leg=intdiv($now,$duration);
            $options[]=['code'=>"b$i-$leg",'name'=>$name,'origin'=>$route[$leg%count($route)],
                'destination'=>$route[($leg+1)%count($route)],'sent'=>$leg*$duration,'deadline'=>($leg+1)*$duration,
                'points'=>$festival%3===2?24:12,'cost'=>6,'gold'=>22,'chests'=>0];
        }
        $used=DB::table('expeditions')->where('user_id',$p->user_id)->whereIn('code',array_column($options,'code'))->pluck('code');
        foreach($options as &$option){
            $km=Strategy::distanceKm($home,$option['destination']);
            $option['km']=$km;
            $option['seconds']=(int)ceil((20+$km/9)*[.9,1.1,1.2,1][\App\Services\Realm::sky($now)]*($festival%3===1?.75:1));
            $option['used']=$used->contains($option['code']);
            if($festival%3===0)$option['gold']+=15;
            if(\App\Services\Realm::sky($now)===3)$option['gold']+=6;
            if($now%1200>=780)$option['gold']+=8;
        }
        return $options;
    }

    private function standings(int $festival,int $now,int $id):array
    {
        $begin=$festival*21600-10800;
        $ends=$begin+21600;
        $rows=DB::table('expeditions')->where('festival',$festival)->where('arrival','<=',$now);
        $points=(int)(clone $rows)->sum('points');
        $mine=(int)(clone $rows)->where('user_id',$id)->sum('points');
        $scores=[];
        foreach(self::HOUSES as $i=>[$name,$duration]){
            $legs=intdiv(min($now,$ends)-$begin,$duration);
            $blocked=(clone $rows)->where('code','like',"b$i-%")->where('sent','<',$begin+$legs*$duration)->distinct()->count('code');
            $scores[]=['name'=>$name,'points'=>($legs-$blocked)*($i+2)];
        }
        $claimed=DB::table('festival_rewards')->where(['user_id'=>$id,'festival'=>$festival])->exists();
        $won=$points>max(array_column($scores,'points'));
        $prize=$mine>=20 && $points>=100?($won?4:2):0;
        [$name,$effect]=self::EVENTS[$festival%3];
        return compact('festival','name','effect','ends','points','mine','scores','claimed','won','prize');
    }

    public function manage(Request $r)
    {
        $r->validate(['action'=>'required|in:view,start,collect,claim','code'=>'required_if:action,start|string|max:40']);
        return DB::transaction(function()use($r){
            $id=auth()->id();
            if($r->action!=='view')DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $player=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$id]);
            $p=(clone $player)->lockForUpdate()->first()??abort(403,'Başlangıç ilçeni seç.');
            $now=now()->timestamp;
            $festival=intdiv($now+10800,21600);
            $options=$this->options($p,$now,$festival);
            $event=$this->standings($festival,$now,$id);
            $previous=$this->standings($festival-1,$now,$id);
            $pending=DB::table('expeditions')->where(['user_id'=>$id,'collected'=>false]);
            $trip=(clone $pending)->first();
            $funds=CampaignController::income($p);
            $food=$funds['food'];
            $home=$p->district_id;
            $notice='';
            if($r->action==='start'){
                abort_if($trip,409,'Önce keşfi tamamlayıp ödülünü al.');
                $o=collect($options)->firstWhere('code',$r->code);
                abort_if(!$o||$o['used'],409,'Bu fırsat yenilendi veya kullanıldı.');
                $arrival=$now+$o['seconds'];
                abort_if($arrival>=$event['ends'] || (isset($o['origin']) && $arrival>=$o['deadline']),409,'Yetişemiyorsun. Yeni rotayı bekle.');
                abort_if($food<$o['cost'],409,'Yeterli erzak yok.');
                $food=$funds['food']-=$o['cost'];
                $player->update($funds);
                $pending->insert(['user_id'=>$id,'festival'=>$festival,'origin'=>$home,'sent'=>$now,'arrival'=>$arrival]
                    +array_intersect_key($o,array_flip(['code','destination','points','gold','chests'])));
                $trip=$pending->first();
                $notice='Keşif ekibi yola çıktı.';
            }elseif($r->action==='collect'){
                abort_unless($trip && $trip->id==$r->integer('trip') && $trip->arrival<=$now,409,'Keşif henüz tamamlanmadı veya ödülü alındı.');
                $pending->where('id',$trip->id)->update(['collected'=>true]);
                $player->update(['gold'=>$p->gold+$trip->gold,'chests'=>$p->chests+$trip->chests]);
                $notice="+$trip->gold altın · +$trip->points şan".($trip->chests?' · +1 sandık':'');
                $trip=null;
            }elseif($r->action==='claim'){
                abort_unless($r->integer('festival')===$festival-1 && $previous['prize'] && !$previous['claimed'],409,'Etkinlik ödülü alınamıyor.');
                DB::table('festival_rewards')->insert(['festival'=>$festival-1,'user_id'=>$id]);
                $player->increment('chests',$previous['prize']);
                $previous['claimed']=true;
                $notice='+'.$previous['prize'].' etkinlik sandığı kazandın!';
            }
            return compact('now','home','food','event','previous','options','trip','notice');
        },3);
    }
}
