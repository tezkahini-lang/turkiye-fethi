<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Estate
{
    public const BUILDINGS=['keep','mill','quarry','farm','mint','market','house','wind','mine','fence','barn'];
    public const NEW_SITES=['house','wind','mine','fence','barn'];
    public const PRODUCTS=['mill'=>'wood','quarry'=>'stone','farm'=>'food','mint'=>'gold'];

    public static function targets(int $province):array
    {
        $custom=DB::table('province_targets')->where('province_id',$province)->value('targets');
        return $custom?json_decode($custom,true):json_decode(file_get_contents(database_path('seeders/provinces.json')),true)[$province];
    }

    public static function newGame(int $now):array
    {
        return ['levels'=>array_fill_keys(array_slice(self::BUILDINGS,0,6),1)+array_fill_keys(self::NEW_SITES,0),'wood'=>110,'stone'=>85,
            'stock'=>['wood'=>0,'stone'=>0,'gold'=>0,'food'=>0],'clock'=>$now,
            'job'=>null,'cooldown'=>0,'journey'=>null,'trips'=>0,'claims'=>[],'version'=>0];
    }

    public static function state($player,bool $withTribute=true):array
    {
        $s=($player->estate?json_decode($player->estate,true):[])+self::newGame(now()->timestamp);
        $rates=[];
        $cap=0;
        if($withTribute&&!empty($player->user_id)&&!empty($player->district_id)){
            $tribute=self::tribute((int)$player->user_id,(int)$player->district_id);
            $rates=$tribute['rates'];
            $cap=$tribute['capacity'];
        }
        self::settle($s,now()->timestamp,$rates,$cap);
        return $s;
    }

    public static function population(array $s):int
    {
        return 18+2*(array_sum($s['levels'])-6)+6*$s['levels']['house'];
    }

    public static function tribute(int $userId,int $homeId):array
    {
        $ids=DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$userId])
            ->where('district_id','!=',$homeId)->orderBy('district_id')->pluck('district_id')->all();
        $rates=['gold'=>0,'food'=>0,'wood'=>0,'stone'=>0];
        $vassals=[];
        $keys=['gold','food','wood','stone'];
        foreach($ids as $id){
            $spec=$keys[(int)$id%4];
            $rates[$spec]+=2;
            $est=Strategy::relocateEstimate($homeId,(int)$id);
            $vassals[]=['id'=>(int)$id,'specialty'=>$spec,'km'=>$est['km'],'seconds'=>$est['seconds']];
        }
        return ['count'=>count($ids),'rates'=>$rates,'capacity'=>count($ids)*30,'vassals'=>$vassals];
    }

    public static function capacity(array $s,int $extraCap=0):int
    {
        return $s['levels']['keep']*120+$s['levels']['barn']*80+$extraCap;
    }

    public static function price(string $kind,int $level=1):array
    {
        [$gold,$food,$wood,$stone]=match($kind){
            'legend'=>[80,30,25,15], 'empire'=>[250,100,80,60], 'found'=>[120,40,50,35], 'donate'=>[50,20,20,15],
            'hero'=>[20,10,8,6], 'rare'=>[50,25,20,15], 'foundry'=>[40,15,20,20]
        };
        return array_map(fn($n)=>$n*$level,compact('gold','food','wood','stone'));
    }

    public static function charge($p,array &$changes,string $kind,int $level=1):void
    {
        $s=self::state($p);
        $changes+=\App\Http\Controllers\CampaignController::income($p);
        foreach(self::price($kind,$level) as $key=>$amount){
            if(isset($s[$key])) $s[$key]-=$amount;
            else $changes[$key]-=$amount;
        }
        abort_if(min($s['wood'],$s['stone'],$changes['gold'],$changes['food'])<0,409,'Malzeme eksik. Kalenden üretimi topla.');
        $s['version']++;
        $changes['estate']=json_encode($s);
    }

    public static function wallet($p):array
    {
        $s=self::state($p);
        $money=\App\Http\Controllers\CampaignController::income($p);
        return ['gold'=>$money['gold'],'food'=>$money['food'],'wood'=>$s['wood'],'stone'=>$s['stone']];
    }

    public static function rates(array $s,array $tributeRates=[]):array
    {
        $rates=[];
        foreach(self::PRODUCTS as $site=>$product) {
            $rates[$product]=[3,5,8,12,17][$s['levels'][$site]-1];
        }
        if(isset($s['specialty']))$rates[$s['specialty']]+=2;
        $rates['food']+=2*$s['levels']['wind'];
        $rates['stone']+=2*$s['levels']['mine'];
        $rates['gold']+=$s['levels']['mine'];
        foreach($tributeRates as $k=>$v){
            if(isset($rates[$k]))$rates[$k]+=$v;
        }
        return array_map(fn($n)=>$n+intdiv(self::population($s),30),$rates);
    }

    public static function settle(array &$s,int $now,array $tributeRates=[],int $extraCap=0):void
    {
        $s['levels']+=array_fill_keys(self::NEW_SITES,0);
        $end=$s['job']['end']??PHP_INT_MAX;
        if($end<=$now){
            self::produce($s,$end,$tributeRates,$extraCap);
            $s['levels'][$s['job']['site']]++;
            $s['job']=null;
        }
        self::produce($s,$now,$tributeRates,$extraCap);
    }

    private static function produce(array &$s,int $now,array $tributeRates=[],int $extraCap=0):void
    {
        $ticks=max(0,intdiv($now-$s['clock'],60));
        foreach(self::rates($s,$tributeRates) as $res=>$rate){
            $s['stock'][$res]=min(self::capacity($s,$extraCap),$s['stock'][$res]+$ticks*$rate);
        }
        $s['clock']+=$ticks*60;
    }

    public static function offer(array $s,string $site,int $vassalCount=0):?array
    {
        $n=$s['levels'][$site];
        if($n>=5)return null;
        if(!$n)return ['wood'=>15,'stone'=>10,'gold'=>25,'food'=>10,'seconds'=>25,'locked'=>false,'req_lands'=>0];
        if($site==='keep'){
            $factors=[2,5,11,22];
            $times=[60,900,2700,7200];
            $reqLands=[0,2,5,10];
            $f=$factors[$n-1];
            $need=$reqLands[$n-1];
            return [
                'wood'=>18*$f,'stone'=>12*$f,'gold'=>30*$f,'food'=>8*$f,
                'seconds'=>$times[$n-1],
                'locked'=>$vassalCount<$need,
                'req_lands'=>$need,
            ];
        }
        $factor=[1,3,7,14][$n-1];
        return ['wood'=>18*$factor,'stone'=>12*$factor,'gold'=>30*$factor,'food'=>8*$factor,
            'seconds'=>[30,120,480,1200][$n-1],
            'locked'=>$n>$s['levels']['keep'],
            'req_lands'=>0];
    }

    public static function defence(?string $estate):int
    {
        if(!$estate)return 0;
        $s=json_decode($estate,true);
        self::settle($s,now()->timestamp);
        return $s['levels']['keep']-1+$s['levels']['fence'];
    }

    public static function power(?string $estate):int
    {
        if(!$estate)return 0;
        $s=json_decode($estate,true);
        self::settle($s,now()->timestamp);
        return $s['levels']['keep']-1;
    }

    public static function board(int $province):array
    {
        $grid=[];
        $best=[0,0,0,0];
        for($r=0;$r<($province?7:5);$r++){
            $row=[];
            for($i=0;$i<4;$i++){
                $row[$i]=random_int(1,9);
                $next[$i]=$row[$i]+max($best[$i-1]??0,$best[$i],$best[$i+1]??0);
            }
            $best=$next;
            $grid[]=$row;
        }
        return ['id'=>bin2hex(random_bytes(10)),'grid'=>$grid,'province'=>$province,
            'goal'=>max($best)-($province?0:3)];
    }

    public static function score(array $board,array $path):int
    {
        abort_unless(count($board['grid'])===count($path),422,'Rotayı tamamla.');
        $total=0;
        foreach($path as $i=>$col){
            abort_if($i && abs($col-$path[$i-1])>1,422,'Geçersiz rota.');
            $total+=$board['grid'][$i][$col];
        }
        return $total;
    }
}

