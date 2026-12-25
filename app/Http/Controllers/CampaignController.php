<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\Siege;
use App\Services\Wars;
use App\Services\Strategy;
use App\Services\Estate;
use App\Services\Caravans;
use Illuminate\Support\Facades\DB;

class CampaignController extends Controller
{
    private const COMMANDERS=['Defne','Bora'];
    private const WORLD=1;

    private function mine(string $table)
    {
        return DB::table($table)->where(['world_id'=>self::WORLD,'user_id'=>auth()->id()]);
    }

    private function player()
    {
        return $this->mine('world_players')->lockForUpdate()->first() ?? abort(403,'Önce bir başlangıç ilçesi seç.');
    }

    public static function income($player):array
    {
        $clock=strtotime($player->income_at ?? $player->created_at);
        $ticks=max(0,intdiv(now()->timestamp-$clock,300));
        return ['gold'=>$player->gold+$ticks*20,'food'=>$player->food+$ticks*12,
            'income_at'=>date('Y-m-d H:i:s',$clock+$ticks*300)];
    }

    private function breach($p):array
    {
        $start=now('Europe/Istanbul')->startOfWeek(1);
        $week=$start->toDateString();
        $count=$this->mine('campaigns')->where('status','won')->where('updated_at','>=',$start->utc())
            ->distinct()->count('district_id');
        return ['count'=>$count,'week'=>$week,'claimed'=>$p->breach_week===$week];
    }

    public function summary()
    {
        Wars::sync();
        if(DB::table('caravans')->where('world_id',1)->where(fn($q)=>$q->where('user_id',auth()->id())->orWhere('recipient',auth()->id()))->where('status','moving')->where('arrival','<=',now()->timestamp)->exists()){
            DB::transaction(function(){
                DB::table('worlds')->where('id',1)->lockForUpdate()->first();
                Caravans::settle(auth()->id());
            },3);
        }
        DB::transaction(fn()=>Strategy::settleRelocation(auth()->id(),now()->timestamp),3);
        $p=$this->mine('world_players')->first();
        if(!$p) return response()->json(null);
        $rows=$this->mine('campaigns')->orderByDesc('id')->limit(10)->get()->map(function($c){
            $c->turns=json_decode($c->turns,true);
            $c->board=json_decode($c->board,true);
            unset($c->previous_owner,$c->exam_attempt_id,$c->user_id);
            return $c;
        });
        $army=Siege::army($p);
        $village=Estate::state($p);
        $targetId=(int)request()->query('target',0);
        $assessment=$targetId?Strategy::assess($targetId,auth()->id()):null;
        $powerUntil=json_decode($p->perks??'{}',true)['power']??0;
        $powerHere=$powerUntil>now()->timestamp && ($assessment['tier']??'')==='district'
            && !DB::table('house_lands')->where('district_id',$targetId)->exists()
            && !DB::table('district_ownership')->where(['world_id'=>1,'district_id'=>$targetId])->exists();
        $provincesOwned=DB::table('province_ownership')->where(['world_id'=>1,'user_id'=>auth()->id()])->where('province_id','!=',Strategy::ISTANBUL)->count();
        $league=Siege::league($p);
        $myRank=null;
        foreach($league['players'] as $idx=>$pl){if((int)$pl->id===auth()->id()){$myRank=$idx+1;break;}}
        return response()->json(self::income($p)+['village'=>['levels'=>$village['levels'],'population'=>Estate::population($village),'job'=>$village['job']],'wallet'=>Estate::wallet($p),'foundryPrice'=>Estate::price('foundry',$army['foundry']),'rarePrice'=>Estate::price('rare'),'army'=>$army,'types'=>Siege::types($army['foundry']),'rare'=>Siege::RARE,
            'powerUntil'=>$powerUntil,'powerHere'=>$powerHere,'breach'=>$this->breach($p),'mission'=>Siege::mission($p,$army),'league'=>$league,'tokens'=>$p->tokens,'heroes'=>['Defne'=>$p->defne_level-1,'Bora'=>$p->bora_level-1],'wins'=>$p->conquests,'campaigns'=>$rows,
            'homes'=>DB::table('world_players')->where('world_id',1)->pluck('district_id'),
            'assessment'=>$assessment,'now'=>now()->timestamp,'wars'=>Wars::visible($p,true),'warReports'=>Wars::reports($p),
            'border_alert'=>Strategy::borderAlert(auth()->id()),
            'grand_goal'=>['provinces'=>$provincesOwned,'needed'=>80,'rank'=>$myRank,'total_players'=>count($league['players'])]])
            ->header('Cache-Control','private, no-store');
    }

    private function adjacent(int $id):bool
    {
        $owned=$this->mine('district_ownership')->pluck('district_id');
        return DB::table('district_neighbors')->where(fn($q)=>$q->where('a',$id)->whereIn('b',$owned))
            ->orWhere(fn($q)=>$q->where('b',$id)->whereIn('a',$owned))->exists();
    }

    private function target(int $id)
    {
        DB::table('districts')->where('id',$id)->lockForUpdate()->firstOrFail();
        return DB::table('district_ownership')->where(['world_id'=>1,'district_id'=>$id])->first();
    }

    public function barracks(Request $request)
    {
        $data=$request->validate(['action'=>'required|in:train,unlock,claim,league,team,foundry,breach','type'=>'required_if:action,train|integer|between:0,3',
            'hero'=>'required_if:action,unlock|in:Ayça,Turgut','version'=>'required|integer']);
        DB::transaction(function() use($data){
            $p=$this->player();
            $a=Siege::army($p);
            abort_if($data['version']!=$a['version'],409,'Kışla değişti. Yeniden dene.');
            $changes=self::income($p);
            $cal=Siege::calendar();
            if($data['action']==='train'){
                $i=(int)$data['type'];
                $cost=Siege::TYPES[$i];
                $changes['gold']-=$cost['gold']-($cal['event']===0?10:0);
                $changes['food']-=$cost['food'];
                abort_if(min($changes['gold'],$changes['food'])<0,409,'Altın veya erzak yetersiz.');
                abort_if(array_sum($a['stock'])>=80,409,'Kışla dolu (en fazla 80 birlik).');
                $a['stock'][$i]++;
                $a['trained']=[$cal['day']=>array_values(array_unique([...($a['trained'][$cal['day']]??[]),$i]))];
            }elseif($data['action']==='foundry'){
                $cost=$a['foundry']*4;
                abort_if($a['foundry']>=3||$p->tokens<$cost,409,'Yeterli madalya yok veya ocak en yüksek seviyede.');
                abort_if($this->mine('campaigns')->where('status','active')->exists(),409,'Önce seferi tamamla.');
                Estate::charge($p,$changes,'foundry',$a['foundry']);
                $a['foundry']++;
                $changes['tokens']=$p->tokens-$cost;
            }elseif(in_array($data['action'],['league','team'])){
                $league=Siege::league($p);
                $team=$data['action']==='team';
                $key=$team?'teamSeason':'personalSeason';
                $eligible=$team?($league['team']>=90 && $this->mine('campaigns')->where('team_at_start',$p->alliance_id)
                    ->where('updated_at','>=',$cal['start'])->where('league_points','>',0)->exists()):$league['mine']>=60;
                abort_if(!$eligible||($a[$key]??null)===$cal['season'],409,'Bu sezon ödülü alınamıyor.');
                $a[$key]=$cal['season'];
                $changes['chests']=$p->chests+($team?3:2);
            }elseif($data['action']==='breach'){
                $goal=$this->breach($p);
                abort_if($goal['claimed']||$goal['count']<3,409,'Haftalık ödül henüz alınamıyor.');
                $changes['breach_week']=$goal['week'];
                $changes['chests']=$p->chests+2;
                $changes['tokens']=$p->tokens+3;
            }elseif($data['action']==='claim'){
                $m=Siege::mission($p,$a);
                abort_if(!$m['ready']||$m['claimed'],409,'Görev ödülü alınamıyor.');
                $a['claimed']=$cal['day'];
                $changes['chests']=$p->chests+1;
            }else{
                abort_if(in_array($data['hero'],$a['rare'])||$p->tokens<6,409,'Kahraman açık veya madalya yetersiz.');
                Estate::charge($p,$changes,'rare');
                $a['rare'][]=$data['hero'];
                $changes['tokens']=$p->tokens-6;
            }
            $a['version']++;
            $this->mine('world_players')->update($changes+['barracks'=>json_encode($a)]);
        },3);
        return $this->summary();
    }

    public function reinforce(Request $request,int $id)
    {
        $data=$request->validate(['army'=>'required|array|list|size:4','army.*'=>'required|integer|between:0,6']);
        Wars::sync();
        Wars::join($id,auth()->id(),array_map('intval',$data['army']));
        return $this->summary();
    }

    public function launch(Request $request)
    {
        Wars::sync();
        $data=$request->validate(['district_id'=>'required|integer|exists:districts,id','commander'=>'required|in:Defne,Bora,Ayça,Turgut,Umay,Alaz',
            'army'=>'required|array|list|size:4','army.*'=>'required|integer|between:0,24','use_bonus'=>'required|boolean']);
        DB::transaction(function() use($data){
            DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            Caravans::settle(auth()->id());
            Strategy::settleRelocation(auth()->id(),now()->timestamp);
            $p=$this->player();
            $a=Siege::army($p);
            $hero=$data['commander'];
            abort_unless(in_array($hero,[...self::COMMANDERS,...$a['rare']]),403,'Kahraman henüz açılmadı.');
            $id=(int)$data['district_id'];
            $owner=$this->target($id);
            abort_if($this->mine('campaigns')->where('status','active')->exists(),409,'Önce açık mücadeleyi tamamla.');
            abort_if($owner?->user_id===auth()->id()||!$this->adjacent($id),403,'Yalnızca komşu bir hedef seçebilirsin.');
            abort_if(DB::table('world_players')->where(['world_id'=>1,'district_id'=>$id])->exists(),403,'Başlangıç merkezi koruma altında.');
            if($owner){
                Caravans::settle($owner->user_id);
                $owner=$this->target($id);
            }
            abort_if(DB::table('campaigns')->where(['world_id'=>1,'district_id'=>$id,'status'=>'active'])->exists(),409,'Bu kalede kuşatma sürüyor. İttifak savaşları panelinden katılabilirsin.');
            $defender=$owner?DB::table('world_players')->where(['world_id'=>1,'user_id'=>$owner->user_id])->first():null;
            abort_if(\App\Services\Treaties::peace($p->alliance_id,$defender?->alliance_id),403,'Barış anlaşması sürüyor.');
            abort_if($defender && $p->alliance_id && $p->alliance_id==$defender->alliance_id,403,'İttifak üyesine saldıramazsın.');
            $assessment=Strategy::assess($id,auth()->id());
            abort_if($assessment['locked'],403,$assessment['lock_reason']);
            $units=array_sum($data['army']);
            $maxArmy=$assessment['max_army'];
            abort_if($units<1||$units>$maxArmy,409,"1–{$maxArmy} birlik seç.");
            foreach($data['army'] as $i=>$n){
                $a['stock'][$i]-=$n;
                abort_if($a['stock'][$i]<0,409,'Kışlada yeterli birlik yok.');
            }
            $exam=null;
            if($data['use_bonus']){
                $exam=$this->mine('exam_attempts')->where('district_id',$id)->whereNull('consumed_at')
                    ->where('bonus','>',0)->lockForUpdate()->latest('id')->first()??abort(409,'Bu hedefte kullanılabilir bonus yok.');
                DB::table('exam_attempts')->where('id',$exam->id)->update(['consumed_at'=>now()]);
            }
            $a['version']++;
            $this->mine('world_players')->update(['barracks'=>json_encode($a)]);
            $castle=Estate::power($p->estate);
            $skill=match($hero){'Defne'=>8+3*($p->defne_level-1),'Bora'=>3*($p->bora_level-1),'Turgut'=>15,'Umay'=>16,'Alaz'=>22,default=>0};
            $proxBonus=(int)($assessment['proximity']['bonus']??0);
            $hall=$p->alliance_id?DB::table('alliances')->where('id',$p->alliance_id)->value('hall'):1;
            $sky=\App\Services\Realm::sky(now()->timestamp);
            $house=DB::table('house_lands')->where('district_id',$id)->value('house');
            $perks=json_decode($p->perks??'{}',true);
            $expiry=$perks['power']??0;
            $boost=!$owner&&$house===null&&($assessment['tier']??'district')==='district'&&$expiry>now()->timestamp;
            if($boost){
                $perks['power']=0;
                $this->mine('world_players')->update(['perks'=>json_encode($perks)]);
            }
            $power=($boost?5:0)+(\App\Services\Realm::state($p)['empire']?5:0)+3*($hall-1)+$castle*5+$skill+($exam?->bonus??0)+(Siege::calendar()['event']===1?10:0)+$proxBonus;
            $defence=$owner?->settlement?Caravans::defence($owner->settlement):Estate::defence($defender?->estate);
            $board=Siege::start(
                $data['army'],
                $defence,
                !!$owner,
                $power,
                $a['foundry'],
                $assessment['fence'],
                $assessment['hp_mult']*($house!==null?1.12:1),
                $assessment['garrison_mult'],
                $assessment['tier'],
                $assessment['overwhelmed']
            );
            $board['sky']=$sky;
            $board['house']=$house;
            if($boost)$board['boost']=$expiry;
            $march=Wars::march($p->district_id,$id);
            $board['march']=$march+['user'=>$p->user_id,'name'=>auth()->user()->name,'count'=>$units,'side'=>'attack'];
            $board['support']=[];
            $board['max']=$board['hp']=array_map(fn($n,$k)=>(int)round($n*($k===0?2.5:1.6)),$board['hp'],[0,1,2]);
            $board['garrison_mult']*=0.62;
            $warId=DB::table('campaigns')->insertGetId(['district_id'=>$id,'war_start'=>$march['arrival'],'war_end'=>$march['arrival']+60,
                'defending_team'=>$defender?->alliance_id,'units'=>$units,'commander'=>$hero,'world_id'=>1,'user_id'=>auth()->id(),
                'team_at_start'=>$p->alliance_id,'exam_attempt_id'=>$exam?->id,'hero_bonus'=>$skill,'castle_bonus'=>$castle,
                'previous_owner'=>$owner?->user_id,'goal'=>$board['hp'][0],'bonus'=>$exam?->bonus??0,
                'board'=>json_encode($board),'turns'=>'[]','created_at'=>now(),'updated_at'=>now()]);
            \App\Services\Signals::launch($warId);
        },3);
        return $this->summary();
    }

    public function turn(Request $request,int $id)
    {
        Wars::sync();
        $data=$request->validate(['turn'=>'required|integer|between:1,6','card'=>'required|integer|between:0,4','standard'=>'sometimes|required|in:dawn,spring']);
        DB::transaction(function() use($id,$data){
            // Serialize ownership changes so simultaneous claims see the latest owner.
            DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $p=$this->player();
            $c=$this->mine('campaigns')->where('id',$id)->lockForUpdate()->first() ?? abort(404);
            $turns=json_decode($c->turns,true);
            $round=count($turns);
            $card=(int)$data['card'];
            abort_if($c->status!=='active'||$round+1!==(int)$data['turn'],409,'Bu tur zaten işlendi.');
            $board=json_decode($c->board,true);
            if($c->war_end){
                abort_if(now()->timestamp>=$c->war_end,409,'Savaş sona erdi.');
                $changes=['war_order'=>$card];
                if(isset($data['standard'])){
                    abort_if(isset($board['standard'])||$round<1||$round>=6||!$board['hp'][0]||!array_sum(array_column($board['soldiers'],'hp')),409,'Sancak şu anda açılamıyor.');
                    $board['standard']=['name'=>$data['standard'],'wave'=>$round+1];
                    $changes['board']=json_encode($board);
                }
                DB::table('campaigns')->where('id',$id)->update($changes);
                return;
            }
            $siege=isset($board['siege']);
            abort_if($siege&&$card>4,409,'Geçersiz emir.');
            abort_if(!$siege&&in_array($card,array_column($turns,'card'),true),409,'Kart zaten kullanıldı.');
            $owner=$this->target($c->district_id);
            $campaign=DB::table('campaigns')->where('id',$id);
            $allied=$owner && $p->alliance_id && DB::table('world_players')->where(['user_id'=>$owner->user_id,
                'world_id'=>1,'alliance_id'=>$p->alliance_id])->exists();
            if($allied || $owner?->user_id!==$c->previous_owner || !$this->adjacent($c->district_id)){
                $campaign->update(['status'=>'cancelled','updated_at'=>now()]);
                if($siege){
                    $a=Siege::army($p);
                    foreach($board['soldiers'] as $s)$a['stock'][$s['type']]++;
                    $a['version']++;
                    $this->mine('world_players')->update(['barracks'=>json_encode($a)]);
                }else $this->mine('world_players')->update(['gold'=>$p->gold+40*$c->units,'food'=>$p->food+20*$c->units]);
                DB::table('exam_attempts')->where('id',$c->exam_attempt_id)->update(['consumed_at'=>null]);
                return;
            }
            if($siege){
                $before=$board;
                [$board,$frames,$status]=Siege::wave($board,$card,$round,$c->commander);
                $score=$c->goal-$board['hp'][0];
                $turns[]=['card'=>$card,'points'=>$score-$c->score,'before'=>$before,'frames'=>$frames];
                $points=$status==='won'?30:0;
                $campaign->update(compact('score','status')+['board'=>json_encode($board),'turns'=>json_encode($turns),
                    'league_points'=>$points,'updated_at'=>now()]);
                if($status!=='active'){
                    $a=Siege::army($p);
                    foreach($board['soldiers'] as $s)if($s['hp'])$a['stock'][$s['type']]++;
                    $a['version']++;
                    $this->mine('world_players')->update(['barracks'=>json_encode($a)]);
                }
            }else{
                $value=json_decode($c->board,true)[$round][$card];
                $extra=$c->commander==='Defne'?($value>=8?4:0):($value<=4?8:0);
                $base=18+$c->hero_bonus+$c->castle_bonus+2*$c->units+$value+$extra;
                $points=(int)round($base*(100+$c->bonus)/100);
                $turns[]=compact('card','value','extra','base','points');
                $score=$c->score+$points;
                $status=$round<2?'active':($score>=$c->goal?'won':'lost');
                $campaign->update(compact('score','status')+['turns'=>json_encode($turns),'updated_at'=>now()]);
            }
            if($status==='won'){
                Wars::conquer($c,$board);
                $campaign->update(['board'=>json_encode($board)]);
            }
        },3);
        return $this->summary();
    }
}









