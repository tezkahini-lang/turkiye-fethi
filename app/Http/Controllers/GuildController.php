<?php
namespace App\Http\Controllers;

use App\Services\Treaties;
use App\Services\Wars;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GuildController extends Controller
{
    private function pact(Request $r,int $id)
    {
        $list=Treaties::involving($id);
        if($r->action==='offer'){
            $other=$r->integer('other');
            abort_unless($other!==$id && DB::table('alliances')->where(['world_id'=>1,'id'=>$other])->exists(),422,'Başka bir ittifak seç.');
            $r->validate(['kind'=>'required|in:trade,peace']);
            abort_if($list->where('kind',$r->kind)->where(fn($q)=>$q->where('sender',$other)->orWhere('receiver',$other))->exists(),409,'Mevcut teklif veya anlaşma var.');
            DB::table('pacts')->insert(['sender'=>$id,'receiver'=>$other,'kind'=>$r->kind,'expires'=>now()->timestamp+86400]);
            return;
        }
        $pact=$list->where('accepted',false)->find($r->integer('pact'))??abort(409,'Teklif artık geçerli değil.');
        $row=DB::table('pacts')->where('id',$pact->id);
        if($r->action==='dismiss'){
            $row->delete();
            return;
        }
        abort_unless($pact->receiver==$id,403,'Yalnızca gelen teklifi kabul edebilirsin.');
        if($pact->kind==='peace'){
            $pair=[$id,$pact->sender];
            abort_if(Wars::active()->whereIn('team_at_start',$pair)->whereIn('defending_team',$pair)
                ->where('war_end','>',now()->timestamp)->exists(),409,'Önce devam eden savaş bitmeli.');
        }
        $row->update(['accepted'=>true,'expires'=>now()->timestamp+172800]);
    }

    private function board(string $week,bool $teams=false)
    {
        $key=$teams?'team':'user_id';
        return DB::table('banner_runs as r')->where('week',$week)
            ->join(($teams?'alliances':'users').' as n','n.id','=','r.'.$key)
            ->selectRaw('n.id, n.name, sum(r.score) as points')->where('r.score','>',0)
            ->groupBy('n.id','n.name')->orderByDesc('points')->orderBy('n.id')->get()
            ->each(function($item,$i){$item->points=(int)$item->points;$item->rank=$i+1;});
    }

    public function manage(Request $r)
    {
        $r->validate(['action'=>'required|in:view,raise,offer,accept,dismiss,start,hit,claim']);
        return DB::transaction(function()use($r){
            $id=auth()->id();
            $hit=$r->action==='hit';
            if(!$hit && $r->action!=='view')DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $players=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$id]);
            $p=(clone $players)->lockForUpdate()->first()??abort(403,'Başlangıç ilçeni seç.');
            $now=now('Europe/Istanbul');
            $ms=$now->getTimestampMs();
            $day=$now->toDateString();
            $week=$now->copy()->startOfWeek(1)->toDateString();
            $runs=DB::table('banner_runs')->where(['user_id'=>$id,'day'=>$day]);
            $run=(clone $runs)->orderByDesc('id')->first();
            $active=$run && $run->ends>$ms;
            if($hit){
                abort_unless($active && $run->id===$r->integer('run'),409,'Tur sona erdi.');
                $r->validate(['target'=>'required|integer|between:0,8','score'=>'required|integer|min:0']);
                if($r->integer('target')===$run->target && $r->integer('score')===$run->score && $ms-$run->last_hit>=250){
                    $run->score++;
                    $run->target=($run->target+random_int(1,8))%9;
                    DB::table('banner_runs')->where('id',$run->id)->update(['target'=>$run->target,'score'=>$run->score,'last_hit'=>$ms]);
                }
                return compact('ms','run');
            }
            $teams=DB::table('alliances')->where('world_id',1)->get(['id','name','leader_id','hall','contributions']);
            $team=$teams->firstWhere('id',$p->alliance_id);
            if(in_array($r->action,['raise','offer','accept','dismiss'])){
                abort_unless($team && $team->leader_id==$id && $r->integer('team')==$team->id,403,'Bu işlem ittifak liderine ait.');
                if($r->action==='raise'){
                    abort_unless($team->hall<5 && $team->hall==$r->integer('level') && $team->contributions>=3*$team->hall,409,'Kale seviyesini ve bağışları kontrol et.');
                    DB::table('alliances')->where('id',$team->id)->increment('hall');
                    $team->hall++;
                }else $this->pact($r,$team->id);
            }
            $left=3-$runs->count();
            if($r->action==='start'){
                abort_if($active || $left<=0,409,'Yeni tur başlatılamıyor.');
                abort_if($now->copy()->endOfDay()->getTimestampMs()-$ms<15000,409,'Gece yarısından sonra tekrar dene.');
                $runs->insert(['user_id'=>$id,'team'=>$team?->id,'week'=>$week,'day'=>$day,'ends'=>$ms+15000,'target'=>random_int(0,8)]);
                $run=$runs->orderByDesc('id')->first();
                $active=true;
                $left--;
            }
            $solo=$this->board($week);
            $group=$this->board($week,true);
            $mine=$solo->firstWhere('id',$id);
            $ours=$group->firstWhere('id',$team?->id);
            $last=$this->board($now->copy()->subWeek()->startOfWeek(1)->toDateString())->firstWhere('id',$id)?->rank;
            $eligible=$ours && $ours->points>=25 && DB::table('banner_runs')->where(['week'=>$week,'user_id'=>$id,'team'=>$team->id])->where('score','>',0)->exists();
            $rewards=['solo'=>($mine?->points??0)>=10?1:0,'group'=>$eligible?2:0,'rank'=>$last && $last<=10?($last<=3?4:2):0];
            $claims=DB::table('banner_prizes')->where(['user_id'=>$id,'week'=>$week]);
            if($r->action==='claim'){
                $r->validate(['prize'=>'required|in:solo,group,rank']);
                $count=$rewards[$r->prize];
                abort_unless($count && !(clone $claims)->where('prize',$r->prize)->exists(),409,'Bu ödül alınamıyor.');
                $claims->insert(['user_id'=>$id,'week'=>$week,'prize'=>$r->prize]);
                $players->increment('chests',$count);
            }
            $claimed=$claims->pluck('prize');
            $pacts=$team?Treaties::involving($team->id)->get():[];
            $solo=$solo->take(10);
            $group=$group->take(10);
            return compact('id','ms','week','left','run','active','team','teams','pacts','solo','group','mine','ours','last','rewards','claimed')+['version'=>$p->divan_version];
        });
    }
}