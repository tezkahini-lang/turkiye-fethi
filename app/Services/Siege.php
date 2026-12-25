<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Siege
{
    public const TYPES=[
        ['name'=>'Kılıçlı azap','hp'=>115,'hit'=>9,'pace'=>16,'reach'=>9,'gold'=>32,'food'=>20],
        ['name'=>'Tüfekli yeniçeri','hp'=>76,'hit'=>11,'pace'=>11,'reach'=>48,'gold'=>46,'food'=>24],
        ['name'=>'Atlı sipahi','hp'=>100,'hit'=>12,'pace'=>24,'reach'=>10,'gold'=>58,'food'=>32],
        ['name'=>'Topçu ocağı','hp'=>88,'hit'=>26,'pace'=>8,'reach'=>70,'gold'=>80,'food'=>35]
    ];
    public const RARE=['Ayça'=>'Her dalgada birliklere 12 can kazandırır.','Turgut'=>'Kulelere ve kaleye %15 ek güç verir.'];
    public static function army($p):array
    {
        return json_decode($p->barracks??'{}',true)+['foundry'=>1,'stock'=>[2,1,1,1],'rare'=>[],'version'=>0,'claimed'=>'','trained'=>[]];
    }

    public static function calendar():array
    {
        $day=now('Europe/Istanbul')->startOfDay();
        $number=(int)floor(($day->timestamp+10800)/86400);
        $start=$day->copy()->subDays($number%14);
        return ['day'=>$day->toDateString(),'event'=>$number%3,'season'=>intdiv($number,14),
            'start'=>$start->copy()->utc()->toDateTimeString(),'end'=>$start->addDays(14)->format('d.m.Y')];
    }

    public static function mission($p,array $a):array
    {
        $cal=self::calendar();
        $type=abs(crc32($cal['day'].'-'.$p->user_id))%4;
        return ['type'=>$type,'ready'=>in_array($type,$a['trained'][$cal['day']]??[],true),'claimed'=>$a['claimed']===$cal['day']];
    }

    public static function league($p):array
    {
        $cal=self::calendar();
        $q=DB::table('campaigns as c')->where('c.world_id',1)->where('c.updated_at','>=',$cal['start'])->where('league_points','>',0);
        $players=(clone $q)->join('users as u','u.id','=','c.user_id')->groupBy('u.id','u.name')
            ->selectRaw('u.id,u.name,sum(league_points) as points')->orderByDesc('points')->orderBy('u.id')->get();
        $teams=(clone $q)->join('alliances as a','a.id','=','c.team_at_start')->groupBy('a.id','a.name')
            ->selectRaw('a.id,a.name,sum(league_points) as points')->orderByDesc('points')->orderBy('a.id')->get();
        return $cal+['players'=>$players,'teams'=>$teams,'mine'=>$players->firstWhere('id',$p->user_id)?->points??0,
            'team'=>$teams->firstWhere('id',$p->alliance_id)?->points??0];
    }

    public static function types(int $level):array
    {
        $types=self::TYPES;
        $types[3]['hp']+=12*($level-1);
        $types[3]['hit']+=4*($level-1);
        return $types;
    }

    public const DEFENSE_MODES=[
        0=>['name'=>'Ok Yağmuru','desc'=>'Ön saftaki birden fazla birliğe yaylım ateşi!'],
        1=>['name'=>'Kale Hurucu','desc'=>'Savunmacılar kapıdan çıkıp ön safa ağır darbe vurur!'],
        2=>['name'=>'Karşı Topçu','desc'=>'Arka saftaki menzilli birlikleri hedef alır!'],
        3=>['name'=>'Sur Tahkimatı','desc'=>'Kale ve kuleler bu dalgada %18 daha az hasar alır!'],
    ];

    public static function start(
        array $army,
        int $defence,
        bool $held,
        int $power,
        int $level=1,
        int $fence=0,
        float $hpMult=1.0,
        float $garrisonMult=1.0,
        string $tier='district',
        bool $overwhelmed=false
    ):array
    {
        $soldiers=[];
        $types=self::types($level);
        foreach($army as $type=>$count){
            for($i=0;$i<$count;$i++) $soldiers[]=['type'=>$type,'hp'=>$types[$type]['hp'],'x'=>0];
        }
        $unitCount=count($soldiers);
        // Proportional fortress scaling: stronger/larger armies face proportionally tougher defenses
        $armyScale=$unitCount>5?(1.0+($unitCount-5)*0.08):1.0;
        $garrisonScale=$unitCount>5?(1.0+($unitCount-5)*0.06):1.0;
        $tower=(int)round((74+13*$defence)*$hpMult*$armyScale);
        $keep=(int)round((320+($held?85:0)+$defence*48)*$hpMult*$armyScale);
        $hp=[$keep,$tower,$tower];
        $fenceHp=$fence>0?(int)round($fence*$armyScale):($defence>0&&$held?$defence*55:0);
        return [
            'level'=>$level,
            'siege'=>true,
            'tier'=>$tier,
            'overwhelmed'=>$overwhelmed,
            'garrison_mult'=>round($garrisonMult*$garrisonScale,2),
            'initial'=>$army,
            'soldiers'=>$soldiers,
            'fence'=>$fenceHp,
            'fence_max'=>$fenceHp,
            'hp'=>$hp,
            'max'=>$hp,
            'defence'=>$defence,
            'power'=>$power,
            'defense_mode'=>null,
        ];
    }

    public static function wave(array $b,int $order,int $round,string $hero):array
    {
        $frames=[];
        $types=self::types($b['level']??1);
        $b['fence']=$b['fence']??0;
        $b['fence_max']=$b['fence_max']??$b['fence'];
        $garrisonMult=(float)($b['garrison_mult']??1.0);
        // Adaptive castle defense AI: reacts to player's army & tactics as difficulty escalates
        $seed=abs((int)($b['hp'][0]+$b['fence']+($round+1)*31+$order*17));
        if($garrisonMult>=1.05){
            $livingCount=0; $rangedCount=0;
            foreach($b['soldiers'] as $s){
                if($s['hp']>0){ $livingCount++; if(in_array($s['type'],[1,3],true))$rangedCount++; }
            }
            if($order===3 || ($livingCount>0 && $rangedCount/$livingCount>=0.55)){
                $defMode=2; // Karşı Topçu against ranged-heavy / barrage
            }elseif($order===2){
                $defMode=3; // Sur Tahkimatı against shield wall
            }elseif($order===0 || $order===4){
                $defMode=($round%2===0)?1:0; // Kale Hurucu / Ok Yağmuru against charges
            }else{
                $defMode=$seed%4;
            }
        }else{
            $defMode=$seed%4;
        }
        $b['defense_mode']=self::DEFENSE_MODES[$defMode]+['id'=>$defMode];

        if($hero==='Ayça'){
            foreach($b['soldiers'] as &$s) if($s['hp']) $s['hp']=min($types[$s['type']]['hp'],$s['hp']+12);
            unset($s);
        }
        $status='active';
        for($tick=0;$tick<5;$tick++){
            $hits=[];
            foreach($b['soldiers'] as $i=>&$s){
                if(!$s['hp'])continue;
                $t=isset($s['level'])?self::types($s['level'])[$s['type']]:$types[$s['type']];
                $pace=($order===3&&in_array($s['type'],[0,2],true))?max(4,(int)round($t['pace']*0.5)):$t['pace'];
                $s['x']=min(100-$t['reach'],$s['x']+$pace);
                if($s['x']+$t['reach']<100 || ($s['type']===3&&($round*5+$tick)%2))continue;

                $orderBonus=match($order){
                    0=>22,
                    1=>($b['fence']>0||$b['hp'][1]||$b['hp'][2])?18:0,
                    2=>-15,
                    3=>in_array($s['type'],[1,3],true)?35:-15,
                    4=>in_array($s['type'],[0,2],true)?30:0,
                    default=>0,
                };
                $factor=100+$b['power']+$orderBonus;
                if($defMode===3)$factor*=0.90; // Sur Tahkimatı

                // Stage 1: Breach outer fence/palisade FIRST if it stands!
                if($b['fence']>0){
                    $hit=max(1,(int)round($t['hit']*$factor/100));
                    $b['fence']=max(0,$b['fence']-$hit);
                    $hits[]=[$i,3];
                    continue;
                }
                // Stage 2 & 3: Towers first (when ordered) then Keep
                $target=$order===1?($b['hp'][1]?1:($b['hp'][2]?2:0)):0;
                if($target===0&&($b['hp'][1]||$b['hp'][2])){
                    $factor*=($order===4?0.86:0.72);
                }
                $hit=max(1,(int)round($t['hit']*$factor/100));
                $b['hp'][$target]=max(0,$b['hp'][$target]-$hit);
                $hits[]=[$i,$target];
                if(!$b['hp'][0])break;
            }
            unset($s);
            $shots=[];
            if($b['hp'][0]){
                foreach($b['hp'] as $k=>$hp){
                    if(!$hp)continue;
                    $living=array_filter($b['soldiers'],fn($s)=>$s['hp']>0);
                    if(!$living)break;
                    // Counter-Battery (defMode 2): Keep targets rearmost ranged unit; Towers engage frontline
                    if($defMode===2&&$k===0){
                        uasort($living,fn($a,$z)=>$a['x']<=>$z['x']);
                    }else{
                        uasort($living,fn($a,$z)=>$z['x']<=>$a['x']);
                    }
                    $keys=array_keys($living);
                    $targets=($defMode===0&&$k>0)?array_slice($keys,0,2):[$keys[0]];
                    foreach($targets as $idx=>$i){
                        $base=(($k?11:8)+$b['defence']*2)*$garrisonMult;
                        if($defMode===1&&$k===0)$base*=1.25; // Kale Hurucu from Keep gate
                        elseif($defMode===2&&$k===0)$base*=1.20; // Karşı Topçu from Keep
                        elseif($defMode===0&&$idx===1)$base*=0.45; // Secondary arrow storm hit
                        $orderDef=match($order){0=>1.06,2=>0.55,3=>(in_array($b['soldiers'][$i]['type'],[0,2],true)?0.80:1.0),default=>1.0};
                        $damage=$base*$orderDef*($hero==='Bora'?0.92:1);
                        $b['soldiers'][$i]['hp']=max(0,$b['soldiers'][$i]['hp']-(int)round($damage));
                        $shots[]=[$k,$i];
                    }
                }
            }
            $frames[]=['soldiers'=>$b['soldiers'],'hp'=>$b['hp'],'fence'=>$b['fence'],'hits'=>$hits,'shots'=>$shots];
            if(!$b['hp'][0]){$status='won';break;}
            if(!array_sum(array_column($b['soldiers'],'hp'))){$status='lost';break;}
        }
        if($round===2&&$status==='active')$status='lost';

        // Enforce realistic gritty siege attrition:
        // Normal districts: 30%-70% casualties; Major cities (center/metro/capital/istanbul): 60%-90% casualties
        if($status==='won'){
            $totalSoldiers=count($b['soldiers']);
            if($totalSoldiers>=2){
                $isMajor=in_array($b['tier']??'district',['center','metro','capital','istanbul'],true);
                $minRatio=$isMajor?0.60:($order===2?0.30:0.38);
                $maxRatio=$isMajor?0.88:0.68;
                $targetDead=min($totalSoldiers-1,max(1,(int)round($totalSoldiers*min($maxRatio,$minRatio+($defMode*0.06)))));
                $deadNow=count(array_filter($b['soldiers'],fn($s)=>$s['hp']<=0));
                if($deadNow<$targetDead){
                    // Frontline troops fall during the final gate storming
                    $aliveIdx=[];
                    foreach($b['soldiers'] as $idx=>$s){
                        if($s['hp']>0)$aliveIdx[$idx]=$s['x']*1000-$s['hp'];
                    }
                    arsort($aliveIdx);
                    foreach(array_keys($aliveIdx) as $idx){
                        if($deadNow>=$targetDead)break;
                        $b['soldiers'][$idx]['hp']=0;
                        $deadNow++;
                    }
                    if(!empty($frames)){
                        $frames[count($frames)-1]['soldiers']=$b['soldiers'];
                    }
                }
            }
        }
        return [$b,$frames,$status];
    }
}


