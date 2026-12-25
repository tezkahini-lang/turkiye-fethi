<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;
use App\Http\Controllers\CampaignController;

class Caravans
{
    public const GOODS=['gold','food','wood','stone'];
    public const COST=['gold'=>60,'food'=>30,'wood'=>30,'stone'=>20];

    public static function land(int $user,int $district)
    {
        return DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$user,'district_id'=>$district]);
    }

    public static function routes(int $user)
    {
        return DB::table('caravans')->where(['world_id'=>1,'user_id'=>$user]);
    }

    public static function fresh(int $id):array
    {
        $s=Estate::newGame(now()->timestamp);
        $s['wood']=10;
        $s['stone']=5;
        $s['specialty']=self::GOODS[$id%4];
        $s['bank']=['gold'=>20,'food'=>10];
        $s['guards']=[0,0,0,0];
        return $s;
    }

    public static function defence(?string $json):int
    {
        if(!$json)return 0;
        $s=json_decode($json,true);
        return Estate::defence($json)+min(3,intdiv(array_sum($s['guards'])+1,2));
    }

    public static function send($p,int $from,array &$s,array &$money,array $data):void
    {
        $to=(int)$data['destination'];
        $u=$p->user_id;
        abort_if($to===$from,409,'Farklı bir hedef seç.');
        $ally=Market::allies($p)->firstWhere('id',$to);
        abort_unless($ally||$to===$p->district_id||self::land($u,$to)->whereNotNull('settlement')->exists(),409,'Kendi yerleşimini veya bir ittifak üyesinin ana kalesini seç.');
        abort_if(self::routes($u)->where('status','moving')->count()>=3,409,'Zaten üç sevkiyat yolda.');
        $cargo=array_map('intval',$data['goods']);
        $units=array_map('intval',$data['soldiers']);
        $load=array_sum($cargo)+20*array_sum($units);
        $limit=100+50*$s['levels']['market'];
        abort_if($load<1||$load>$limit,409,'Yük boş veya kapasite aşıldı.');
        $home=$from===$p->district_id;
        $army=Siege::army($p);
        $stock=$home?$army['stock']:$s['guards'];
        foreach($units as $i=>$n)$stock[$i]-=$n;
        abort_if(min($stock)<0,409,'Garnizonda yeterli birlik yok.');
        foreach($cargo as $key=>$n){
            if(isset($money[$key])) $money[$key]-=$n;
            else $s[$key]-=$n;
        }
        $fast=$data['express'];
        $money['food']-=$fast?15:5;
        if($home){
            $army['stock']=$stock;
            $army['version']++;
            $money['barracks']=json_encode($army);
        }else $s['guards']=$stock;
        $now=now()->timestamp;
        self::routes($u)->insert(['world_id'=>1,'user_id'=>$u,'origin'=>$from,'destination'=>$to,
            'kind'=>$ally?'aid':'internal','recipient'=>$ally?->user_id,'team'=>$ally?$p->alliance_id:null,
            'sent'=>$now,'arrival'=>$now+Market::journey($from,$to)[$fast?'fast':'seconds'],'cargo'=>json_encode($cargo+['soldiers'=>$units])]);
    }

    // Call under the world lock, before loading either endpoint for a write.
    public static function settle(int $user,?int $lost=null):void
    {
        $now=now()->timestamp;
        $senders=DB::table('caravans')->where(['world_id'=>1,'recipient'=>$user,'status'=>'moving'])
            ->where('arrival','<=',$now)->distinct()->pluck('user_id');
        foreach($senders as $sender)self::process($sender,null,$now);
        self::process($user,$lost,$now);
    }

    private static function process(int $user,?int $lost,int $now):void
    {
        $rows=self::routes($user)->where('status','moving')->where(function($q)use($now,$lost){
            $q->where('arrival','<=',$now);
            if($lost)$q->orWhere(fn($route)=>$route->where('destination',$lost)->where('kind','!=','trade'));
        })->orderBy('arrival')->orderBy('id')->lockForUpdate()->get();
        if(!$rows->count()&&!$lost)return;
        $player=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$user]);
        $p=(clone $player)->lockForUpdate()->first();
        if(!$p)return;
        $main=Estate::state($p);
        $army=Siege::army($p);
        $cash=CampaignController::income($p);

        foreach($rows as $row){
            $cargo=json_decode($row->cargo,true);
            $to=$row->destination;
            if($row->kind==='aid'){
                $dest=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$row->recipient,'district_id'=>$to]);
                $other=(clone $dest)->lockForUpdate()->first();
                if($other&&$row->team&&$row->team==$p->alliance_id&&$row->team==$other->alliance_id){
                    $target=Estate::state($other);
                    $units=Siege::army($other);
                    $funds=CampaignController::income($other);
                    self::add($target,$funds,$units['stock'],$cargo);
                    $units['version']++;
                    $dest->update($funds+['estate'=>json_encode($target),'barracks'=>json_encode($units)]);
                    $date=now('Europe/Istanbul')->setTimestamp($row->arrival)->toDateString();
                    $gift=($main['aidDay']??null)!==$date && (array_sum($cargo['soldiers'])>0 || array_sum(array_intersect_key($cargo,self::COST))>=40);
                    if(array_sum($cargo['soldiers'])>0||array_sum(array_intersect_key($cargo,self::COST))>=40)Signals::credit($row->team,$user,$date);
                    if($gift){
                        $main['aidDay']=$date;
                        $p->tokens++;
                    }
                    self::routes($user)->where('id',$row->id)->update(['status'=>'delivered','reward'=>$gift]);
                }else{
                    self::add($main,$cash,$army['stock'],$cargo);
                    self::routes($user)->where('id',$row->id)->update(['status'=>'returned']);
                }
                continue;
            }
            $remote=$to!==$p->district_id;
            $q=self::land($user,$to);
            $raw=$remote?(clone $q)->value('settlement'):null;
            $returned=$remote&&(!$raw||$to===$lost);
            if($remote&&!$returned){
                $s=json_decode($raw,true);
                Estate::settle($s,$now);
                self::add($s,$s['bank'],$s['guards'],$cargo);
                $q->update(['settlement'=>json_encode($s)]);
            }else self::add($main,$cash,$army['stock'],$cargo);
            $today=now('Europe/Istanbul')->setTimestamp($row->arrival)->toDateString();
            if($row->kind==='trade'&&!$returned){
                if(($main['lastTrip']??null)!==$today)$main['dealsToday']=0;
                $main['lastTrip']=$today;
                $main['trips']++;
                $main['dealsToday']=($main['dealsToday']??0)+1;
                $reward=$main['dealsToday']===3;
                if($reward)$p->chests++;
                self::routes($user)->where('id',$row->id)->update(['status'=>'delivered','reward'=>$reward]);
                continue;
            }
            $reward=!$returned&&($main['caravanDay']??null)!==$today&&array_sum(array_intersect_key($cargo,self::COST))>=50;
            if($reward){
                $main['caravanDay']=$today;
                $main['caravanDays']=($main['caravanDays']??0)+1;
                $p->chests++;
                if($main['caravanDays']%3===0)$p->tokens+=3;
            }
            self::routes($user)->where('id',$row->id)->update(['status'=>$returned?'returned':'delivered','reward'=>$reward]);
        }
        if($lost){
            $land=self::land($user,$lost);
            $raw=(clone $land)->value('settlement');
            if($raw){
                $s=json_decode($raw,true);
                Estate::settle($s,$now);
                $cargo=$s['bank']+['wood'=>$s['wood'],'stone'=>$s['stone'],'soldiers'=>$s['guards']];
                foreach($s['stock'] as $k=>$n)$cargo[$k]+=$n;
                self::add($main,$cash,$army['stock'],$cargo);
                $empty=self::fresh($lost);
                $empty['wood']=$empty['stone']=$empty['bank']['gold']=$empty['bank']['food']=0;
                $empty['levels']=$s['levels'];
                $empty['job']=$s['job'];
                $empty['version']=$s['version']+1;
                $land->update(['settlement'=>json_encode($empty)]);
            }
        }
        $army['version']++;
        $player->update($cash+['estate'=>json_encode($main),'barracks'=>json_encode($army),'chests'=>$p->chests,'tokens'=>$p->tokens]);
    }

    private static function add(array &$s,array &$bank,array &$stock,array $cargo):void
    {
        $bank['gold']+=$cargo['gold'];
        $bank['food']+=$cargo['food'];
        $s['wood']+=$cargo['wood'];
        $s['stone']+=$cargo['stone'];
        foreach($cargo['soldiers'] as $i=>$n)$stock[$i]+=$n;
        $s['version']++;
    }
}


