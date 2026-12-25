<?php
namespace App\Http\Controllers;

use App\Services\Standings;
use App\Services\Estate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DivanController extends Controller
{
    private function governor(int $province)
    {
        return DB::table('governors as g')->join('users as u','u.id','=','g.user_id')
            ->where(['g.world_id'=>1,'g.province_id'=>$province])->where('expires_at','>',now())
            ->whereExists(fn($q)=>$q->from('district_ownership as o')->join('districts as d','d.id','=','o.district_id')
                ->whereColumn('o.user_id','g.user_id')->whereColumn('d.province_id','g.province_id')->where('o.world_id',1))
            ->first(['u.name','g.user_id','policy','expires_at']);
    }

    public function manage(Request $r)
    {
        $r->validate([
            'province'=>'required|integer|exists:provinces,id',
            'district'=>'nullable|integer|exists:districts,id',
            'action'=>'required|in:view,create,donate,join,leave,open,upgrade,elect,policy,daily',
            'version'=>'required_unless:action,view|integer',
            'name'=>['required_if:action,create','string','min:3','max:24'],
            'team'=>'required_if:action,join|integer',
            'hero'=>'required_if:action,upgrade|in:Defne,Bora',
            'policy'=>'required_if:action,policy|in:trade,harvest'
        ]);
        return DB::transaction(function() use($r){
            $province=$r->integer('province');
            $district=$r->integer('district');
            if($district) abort_unless(DB::table('districts')->where(['province_id'=>$province,'id'=>$district])->exists(),409,'İlçe bu ilde değil.');
            $id=auth()->id();
            $player=DB::table('world_players')->where(['user_id'=>$id,'world_id'=>1]);
            DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            \App\Services\Caravans::settle($id);
            if($r->action!=='view')$player->lockForUpdate();
            $p=$player->first()??abort(403,'Önce bir başlangıç ilçesi seç.');
            $teams=DB::table('alliances')->where('world_id',1);
            $members=DB::table('world_players')->where('world_id',1);
            $seat=['world_id'=>1,'province_id'=>$province];
            $changes=[];
            $reward=null;
            $today=now('Europe/Istanbul')->startOfDay();
            $since=$today->copy()->utc();
            $recent=fn($table)=>DB::table($table)->where(['world_id'=>1,'user_id'=>$id])->where('updated_at','>=',$since);
            $quests=[
                $recent('exam_attempts')->where('score','>=',8)->exists(),
                (json_decode($p->estate??'{}',true)['lastTrip']??null)===$today->toDateString(),
                $recent('campaigns')->where('status','won')->exists()
            ];
            if($r->action!=='view'){
                abort_if($p->divan_version!=$r->integer('version'),409,'Divan değişti. Yenile ve tekrar dene.');
                $changes['divan_version']=$p->divan_version+1;
                switch($r->action){
                    case 'create':
                    case 'join':
                        abort_if($p->alliance_id,409,'Zaten bir ittifaktasın.');
                        if($r->action==='create'){
                            $cleanName=\App\Services\NameGuard::validateCleanName((string)$r->name,'İttifak adı',3,24);
                            abort_if((clone $teams)->where('name',$cleanName)->exists(),409,'Bu ad kullanılıyor.');
                            Estate::charge($p,$changes,'found');
                            $changes['alliance_id']=$teams->insertGetId(['world_id'=>1,'leader_id'=>$id,'name'=>$cleanName]);
                        }else{
                            abort_unless((clone $teams)->where('id',$r->team)->exists(),409,'İttifak bulunamadı.');
                            $changes['alliance_id']=$r->integer('team');
                        }
                        break;
                    case 'donate':
                        $team=(clone $teams)->find($p->alliance_id)??abort(409,'Önce bir ittifaka katıl.');
                        abort_if($team->contributions>=12,409,'İttifak hazinesi en yüksek seviyede.');
                        Estate::charge($p,$changes,'donate');
                        (clone $teams)->where('id',$team->id)->increment('contributions');
                        \App\Services\Signals::credit($team->id,$id);
                        break;
                    case 'leave':
                        $team=(clone $teams)->find($p->alliance_id)??abort(409,'Bir ittifakta değilsin.');
                        if($team->leader_id==$id){
                            $next=(clone $members)->where('alliance_id',$team->id)->where('user_id','!=',$id)->min('user_id');
                            $q=(clone $teams)->where('id',$team->id);
                            $next?$q->update(['leader_id'=>$next]):$q->delete();
                        }
                        $changes['alliance_id']=null;
                        break;
                    case 'daily':
                        abort_if($p->last_reward===$today->toDateString()||!in_array(true,$quests,true),409,'Bugünkü ödül henüz alınamaz.');
                        $changes['last_reward']=$today->toDateString();
                        $changes['reward_days']=$p->reward_days+1;
                        $changes['chests']=$p->chests+($changes['reward_days']%7===0?3:1);
                        break;
                    case 'open':
                        abort_unless($p->chests,409,'Sandığın kalmadı.');
                        $home=DB::table('districts')->where('id',$p->district_id)->value('province_id');
                        $policy=$this->governor($home)?->policy;
                        $teamBonus=$p->alliance_id && (clone $members)->where('alliance_id',$p->alliance_id)->count()>=2;
                        $fund=$p->alliance_id?(clone $teams)->where('id',$p->alliance_id)->value('contributions'):0;
                        $reward=['gold'=>5*intdiv($fund,3)+random_int(45,90)+($policy==='trade'?20:0)+($teamBonus?10:0),
                            'food'=>random_int(20,50)+($policy==='harvest'?20:0),'tokens'=>random_int(2,4)];
                        foreach($reward as $k=>$n) $changes[$k]=$p->$k+$n;
                        $changes['chests']=$p->chests-1;
                        break;
                    case 'upgrade':
                        $key=strtolower($r->hero).'_level';
                        $cost=2*$p->$key;
                        abort_if($p->$key>=5||$p->tokens<$cost,409,'Azami seviye veya yetersiz madalya.');
                        Estate::charge($p,$changes,'hero',$p->$key);
                        $changes[$key]=$p->$key+1;
                        $changes['tokens']=$p->tokens-$cost;
                        break;
                    case 'elect':
                        abort_if($this->governor($province),409,'Valinin dönemi devam ediyor.');
                        $candidate=collect(Standings::rows($province))->firstWhere('lands','>',0);
                        abort_unless($candidate,409,'Bu ilde aday yok.');
                        DB::table('governors')->updateOrInsert($seat,['user_id'=>$candidate['id'],'expires_at'=>now()->addDays(7),'policy'=>'trade']);
                        break;
                    case 'policy':
                        abort_unless($this->governor($province)?->user_id==$id,403,'Yalnızca görevdeki vali karar verebilir.');
                        DB::table('governors')->where($seat)->update(['policy'=>$r->policy]);
                        break;
                }
                (clone $player)->update($changes);
                $p=$player->first();
            }
            $groups=$members->join('users as u','u.id','=','world_players.user_id')->whereNotNull('alliance_id')
                ->get(['alliance_id','user_id','u.name','conquests'])->groupBy('alliance_id');
            $alliances=$teams->get()->map(function($team) use($groups){
                $team->members=$groups->get($team->id,collect());
                $team->wins=$team->members->sum('conquests');
                return $team;
            })->sortByDesc('wins')->values();
            $local=Standings::rows($province);
            return response()->json([
                'wallet'=>Estate::wallet($p),'found'=>Estate::price('found'),'donate'=>Estate::price('donate'),'heroPrice'=>Estate::price('hero'),
                'daily'=>['quests'=>$quests,'claimed'=>$p->last_reward===$today->toDateString(),'days'=>$p->reward_days],
                'me'=>['id'=>$id,'team'=>$p->alliance_id,'version'=>$p->divan_version,'tokens'=>$p->tokens,
                    'chests'=>$p->chests,'heroes'=>['Defne'=>$p->defne_level,'Bora'=>$p->bora_level]],
                'teams'=>$alliances,'reward'=>$reward,'governor'=>$this->governor($province),
                'local'=>$local,'national'=>Standings::rows(),'district'=>$district?Standings::rows($province,$district):[]
            ]);
        },3);
    }
}





