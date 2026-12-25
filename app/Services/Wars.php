<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Wars
{
    public static function march(int $from,int $to):array
    {
        $km=Strategy::distanceKm($from,$to);
        return ['origin'=>$from,'km'=>$km,'sent'=>now()->timestamp,'arrival'=>now()->timestamp+8+(int)ceil($km/3)];
    }

    public static function active()
    {
        return DB::table('campaigns')->where(['world_id'=>1,'status'=>'active'])->whereNotNull('war_end');
    }

    private static function player(int $id)
    {
        return DB::table('world_players')->where(['world_id'=>1,'user_id'=>$id]);
    }

    private static function role($c,$p):?string
    {
        if($p->user_id==$c->user_id)return 'leader';
        if($p->user_id==$c->previous_owner)return 'defend';
        if(!$p->alliance_id)return null;
        if($p->alliance_id==$c->defending_team)return 'defend';
        if($p->alliance_id==$c->team_at_start)return 'attack';
        return null;
    }

    public static function visible($p,bool $stream=false):array
    {
        $list=[];
        foreach(self::active()->get() as $c){
            $role=self::role($c,$p);
            $b=json_decode($c->board,true);
            $joined=false;
            $marches=[$b['march']];
            foreach($b['support'] as $entry){
                if($entry['user']==$p->user_id)$joined=true;
                $marches[]=$entry;
            }
            if(!$role&&!$joined)continue;
            $eta=self::march($p->district_id,$c->district_id);
            $turns=json_decode($c->turns,true);
            $feed=[];
            if($stream&&$role!=='leader'){
                $feed=['board'=>$b,'last'=>end($turns)?:null];
            }
            $list[]=$feed+['id'=>$c->id,'target'=>$c->district_id,'role'=>$role,'joined'=>$joined,
                'start'=>$c->war_start,'end'=>$c->war_end,'hp'=>$b['hp'][0],'max'=>$c->goal,
                'eta'=>$eta,'marches'=>$marches,'round'=>count($turns)];
        }
        return $list;
    }

    public static function reports($p):array
    {
        $rows=DB::table('campaigns')->where('world_id',1)->whereNotNull('war_end')
            ->where('status','!=','active')->where('war_end','>',now()->timestamp-86400)
            ->where(function($q)use($p){
                $q->where('previous_owner',$p->user_id);
                if($p->alliance_id)$q->orWhere('team_at_start',$p->alliance_id)->orWhere('defending_team',$p->alliance_id);
            })->orderByDesc('war_end')->limit(3)->get();
        return $rows->map(function($c)use($p){
            $b=json_decode($c->board,true);
            $member=collect($b['support'])->firstWhere('user',$p->user_id);
            $side=$member['side']??(self::role($c,$p)==='defend'?'defend':'attack');
            $victory=$c->status===($side==='attack'?'won':'lost');
            return ['id'=>$c->id,'target'=>$c->district_id,'victory'=>$victory,'cancelled'=>$c->status==='cancelled',
                'reward'=>$member&&$victory,'hp'=>$b['hp'][0]];
        })->all();
    }

    public static function join(int $id,int $user,array $army):void
    {
        DB::transaction(function()use($id,$user,$army){
            DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $c=self::active()->where('id',$id)->lockForUpdate()->first()??abort(409,'Savaş sona erdi.');
            Caravans::settle($user);
            $p=self::player($user)->lockForUpdate()->first()??abort(403);
            $side=self::role($c,$p);
            abort_unless(in_array($side,['attack','defend'],true),403,'Bu savaşa destek veremezsin.');
            $b=json_decode($c->board,true);
            abort_if(in_array($user,array_column($b['support'],'user')),409,'Bu savaş için zaten birlik gönderdin.');
            $march=self::march($p->district_id,$c->district_id);
            abort_if($march['arrival']>=$c->war_end,409,'Birlikler süre dolmadan yetişemiyor.');
            $count=array_sum($army);
            $sent=collect($b['support'])->where('side',$side)->sum('count');
            abort_if(!$count||$count>6||$sent+$count>18,409,'Kişi başı 1–6, taraf başı en fazla 18 destek birliği.');
            $a=Siege::army($p);
            foreach($army as $i=>$n)$a['stock'][$i]-=$n;
            abort_if(min($a['stock'])<0,409,'Kışlada yeterli birlik yok.');
            $a['version']++;
            self::player($user)->update(['barracks'=>json_encode($a)]);
            $b['support'][]=$march+compact('user','side','count','army')+['arrived'=>false,'level'=>$a['foundry'],
                'name'=>DB::table('users')->where('id',$user)->value('name')];
            DB::table('campaigns')->where('id',$id)->update(['board'=>json_encode($b)]);
            Signals::support($c,last($b['support']));
        },3);
    }

    public static function sync():void
    {
        if(!self::active()->exists())return;
        DB::transaction(function(){
            DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $now=now()->timestamp;
            foreach(self::active()->orderBy('war_end')->orderBy('id')->lockForUpdate()->get() as $c){
                self::advance($c,$now);
            }
        },3);
    }

    private static function advance($c,int $now):void
    {
        $b=json_decode($c->board,true);
        $turns=json_decode($c->turns,true);
        $owner=DB::table('district_ownership')->where(['world_id'=>1,'district_id'=>$c->district_id])->first();
        $p=self::player($c->user_id)->first();
        $owned=DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$c->user_id])->pluck('district_id');
        $adjacent=DB::table('district_neighbors')->where(fn($q)=>$q->where('a',$c->district_id)->whereIn('b',$owned))
            ->orWhere(fn($q)=>$q->where('b',$c->district_id)->whereIn('a',$owned))->exists();
        $allied=$owner&&$p->alliance_id&&self::player($owner->user_id)->where('alliance_id',$p->alliance_id)->exists();
        $protected=DB::table('world_players')->where(['world_id'=>1,'district_id'=>$c->district_id])->exists();
        $cancel=$protected||$allied||!$adjacent||$owner?->user_id!==$c->previous_owner;
        $due=max(0,min(6,(int)floor(($now-$c->war_start)/10)));
        if(!$cancel&&count($turns)>=$due&&$now<$c->war_end)return;
        $hasPendingAttack=static function(array $board):bool{
            foreach($board['support']??[] as $m){
                if(!$m['arrived']&&$m['side']==='attack')return true;
            }
            return false;
        };
        while(!$cancel&&count($turns)<$due){
            $round=count($turns);
            $stamp=$c->war_start+10*($round+1);
            foreach($b['support'] as &$m){
                if($m['arrived']||$m['arrival']>$stamp)continue;
                $m['arrived']=true;
                Signals::credit($m['side']==='defend'?$c->defending_team:$c->team_at_start,$m['user'],now('Europe/Istanbul')->setTimestamp($m['arrival'])->toDateString());
                if($m['side']==='defend'){
                    $b['hp'][0]=min($c->goal,$b['hp'][0]+70*$m['count']);
                    $b['fence']+=35*$m['count'];
                    $b['fence_max']=max($b['fence_max'],$b['fence']);
                }else{
                    foreach($m['army'] as $type=>$count){
                        for($j=0;$j<$count;$j++)$b['soldiers'][]=['type'=>$type,'hp'=>Siege::types($m['level'])[$type]['hp'],
                            'x'=>0,'user'=>$m['user'],'level'=>$m['level']];
                    }
                }
            }
            unset($m);
            $before=$b;
            $frames=[];
            if($b['hp'][0]&&array_sum(array_column($b['soldiers'],'hp'))){
                $standard=($b['standard']['wave']??0)===$round+1?$b['standard']['name']:null;
                $power=$b['power'];
                if($standard==='dawn')$b['power']+=25;
                if($standard==='spring'){
                    foreach($b['soldiers'] as &$unit){
                        if(!$unit['hp'])continue;
                        $max=Siege::types($unit['level']??$b['level']??1)[$unit['type']]['hp'];
                        $unit['hp']=min($max,$unit['hp']+35);
                    }
                    unset($unit);
                }
                [$b,$frames]=Siege::wave($b,$c->war_order,$round,$c->commander);
                $b['power']=$power;
            }
            unset($before['support']);
            $turns[]=['card'=>$c->war_order,'points'=>$before['hp'][0]-$b['hp'][0],'before'=>$before,'frames'=>$frames];
            $aliveAttackers=array_sum(array_column($b['soldiers'],'hp'));
            if($b['hp'][0]<=0||($aliveAttackers<=0&&!$hasPendingAttack($b)))break;
        }
        $attackersWiped=array_sum(array_column($b['soldiers'],'hp'))<=0&&!$hasPendingAttack($b);
        $status=$cancel?'cancelled':($b['hp'][0]<=0?'won':($attackersWiped?'lost':($now<$c->war_end?'active':'lost')));
        if($status!=='active'){
            self::finish($c,$b,$status);
        }
        $finishedAt=min($now,$c->war_end);
        DB::table('campaigns')->where('id',$c->id)->update(['status'=>$status,'board'=>json_encode($b),
            'score'=>$c->goal-$b['hp'][0],'turns'=>json_encode($turns),'league_points'=>$status==='won'?30:0,
            'war_end'=>$status==='active'?$c->war_end:$finishedAt,
            'updated_at'=>now()->setTimestamp($finishedAt)]);
    }

    private static function finish($c,array &$b,string $status):void
    {
        $returns=[$c->user_id=>[0,0,0,0]];
        $awards=[];
        foreach($b['support'] as $m){
            $returns[$m['user']]=$m['side']==='defend'||!$m['arrived']?$m['army']:[0,0,0,0];
            $wonSide=($status==='won'&&$m['side']==='attack')||($status==='lost'&&$m['side']==='defend');
            if($wonSide){
                $awards[$m['user']]=1;
                if(!$m['arrived']){
                    Signals::credit($m['side']==='defend'?$c->defending_team:$c->team_at_start,$m['user'],now('Europe/Istanbul')->setTimestamp(min(now()->timestamp,$c->war_end))->toDateString());
                }
            }
        }
        foreach($b['soldiers'] as $s){
            if($s['hp']||$status==='cancelled')$returns[$s['user']??$c->user_id][$s['type']]++;
        }
        foreach($returns as $user=>$units){
            $p=self::player($user)->lockForUpdate()->first();
            $a=Siege::army($p);
            foreach($units as $type=>$n)$a['stock'][$type]+=$n;
            $a['version']++;
            self::player($user)->update(['barracks'=>json_encode($a),'chests'=>$p->chests+($awards[$user]??0)]);
        }
        if($status==='cancelled'&&isset($b['boost'])){
            $perks=json_decode(self::player($c->user_id)->value('perks')??'{}',true);
            $perks['power']=max($perks['power']??0,$b['boost']);
            self::player($c->user_id)->update(['perks'=>json_encode($perks)]);
        }
        if($status==='cancelled'&&$c->exam_attempt_id)DB::table('exam_attempts')->where('id',$c->exam_attempt_id)->update(['consumed_at'=>null]);
        if($status==='won')self::conquer($c,$b);
        Signals::finish($c,$status);
    }

    public static function conquer($c,array &$board):void
    {
        $key=['world_id'=>1,'district_id'=>$c->district_id];
        $row=['user_id'=>$c->user_id,'updated_at'=>now(),'created_at'=>now()];
        if($c->previous_owner)Caravans::settle($c->previous_owner,$c->district_id);
        DB::table('district_ownership')->updateOrInsert($key,$row);
        DB::table('ownership_history')->insert($key+$row+['reason'=>'conquest']);
        $chestsGain=Siege::calendar()['event']===2?2:1;
        if(DB::table('house_lands')->where('district_id',$c->district_id)->delete())$chestsGain++;
        // Conquest spoils directly into conqueror's main treasury
        $spoils=['gold'=>45,'food'=>25,'wood'=>20,'stone'=>15];
        $p=self::player($c->user_id)->lockForUpdate()->first();
        $dynasty=json_decode($p->dynasty??'{}',true);
        $day=now('Europe/Istanbul')->setTimestamp(min(now()->timestamp,$c->war_end??now()->timestamp))->toDateString();
        if(isset($board['standard'])&&($dynasty['standardDay']??'')<$day){
            $chestsGain++;
            $board['standardPrize']=true;
            $dynasty['standardDay']=$day;
            self::player($c->user_id)->update(['dynasty'=>json_encode($dynasty)]);
        }
        $mainEstate=Estate::state($p);
        $mainEstate['wood']+=$spoils['wood'];
        $mainEstate['stone']+=$spoils['stone'];
        $mainEstate['version']++;
        self::player($c->user_id)->increment('conquests',1,[
            'chests'=>$p->chests+$chestsGain,
            'gold'=>$p->gold+$spoils['gold'],
            'food'=>$p->food+$spoils['food'],
            'estate'=>json_encode($mainEstate),
        ]);
        $board['spoils']=$spoils+['chests'=>$chestsGain,'league'=>30];
        $province=(int)DB::table('districts')->where('id',$c->district_id)->value('province_id');
        if($c->previous_owner){
            if(in_array($c->district_id,\App\Services\Estate::targets($province))){
                DB::table('province_ownership')->where(['world_id'=>1,'province_id'=>$province,'user_id'=>$c->previous_owner])->delete();
            }
        }
        if($province){
            $crowned=Strategy::tryAutoCrown($province,(int)$c->user_id);
            if($crowned)$board['crowned_province']=$crowned;
        }
    }
}






