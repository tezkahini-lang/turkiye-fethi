<?php
namespace App\Http\Controllers;

use App\Services\{AdProof,Estate};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RewardController extends Controller
{
    private function player(int $id)
    {
        return DB::table('world_players')->where(['world_id'=>1,'user_id'=>$id]);
    }

    private function perks($p):array
    {
        return json_decode($p->perks??'{}',true)+['power'=>0,'speed'=>0,'sets'=>[],'wear'=>'classic','days'=>0,'last'=>''];
    }

    private function eligible(int $id):bool
    {
        return in_array((string)$id,config('admob.eligible'),true)
            && preg_match('#^ca-app-pub-\d{16}/\d{10}$#D',config('admob.unit'))
            && !str_contains(config('admob.unit'),'3940256099942544');
    }

    private function quests($p,string $day):array
    {
        $ledger=json_decode($p->estate??'{}',true);
        $start=now('Europe/Istanbul')->startOfDay()->timestamp;
        return ['power'=>($ledger['lastTrip']??null)===$day,
            'speed'=>$p->harvest_day===$day,
            'supply'=>DB::table('expeditions')->where('user_id',$p->user_id)->whereBetween('arrival',[$start,now()->timestamp])->exists()];
    }

    private function grant($p,$row,?string $receipt=null):void
    {
        $v=$this->perks($p);
        $changes=[];
        if($row->card==='power')$v['power']=max($v['power'],now()->timestamp+86400);
        if($row->card==='speed')$v['speed']++;
        if($row->card==='supply'){
            $estate=Estate::state($p);
            $estate['wood']+=10;
            $estate['version']++;
            $changes=['estate'=>json_encode($estate),'food'=>$p->food+20];
        }
        DB::table('reward_cards')->where('id',$row->id)->update(['source'=>$receipt?'admob':'quest','receipt'=>$receipt]);
        if(DB::table('reward_cards')->where(['user_id'=>$p->user_id,'day'=>$row->day])->whereNotNull('source')->count()===3){
            $v['days']++;
            $changes['chests']=$p->chests+1;
            if($v['days']%3===0)$changes['tokens']=$p->tokens+3;
        }
        $this->player($p->user_id)->update(['perks'=>json_encode($v)]+$changes);
    }

    public function callback(Request $r)
    {
        [$ticket,$receipt,$ts]=AdProof::verify($r->server('QUERY_STRING',''));
        DB::transaction(function()use($ticket,$receipt,$ts){
            $id=DB::table('reward_cards')->where('ticket',$ticket)->value('user_id');
            if(!$id)return;
            $p=$this->player($id)->lockForUpdate()->first();
            $row=DB::table('reward_cards')->where('ticket',$ticket)->lockForUpdate()->first();
            if(!$p||!$row||$row->source||!$this->eligible($id)||DB::table('reward_cards')->where('receipt',$receipt)->exists())return;
            abort_unless($ts>=$row->issued-30 && $ts<=$row->issued+1800 && $ts<=now()->timestamp+60,403);
            $this->grant($p,$row,$receipt);
        },3);
        return response('OK',200);
    }

    public function manage(Request $r)
    {
        $r->validate(['action'=>'required|in:view,quest,ad,build,equip',
            'card'=>'required_if:action,quest,ad|in:supply,power,speed',
            'style'=>'required_if:action,equip|in:classic,palace,voyager']);
        return DB::transaction(function()use($r){
            $id=auth()->id();
            $p=$this->player($id)->lockForUpdate()->first()??abort(403,'Önce bir kale kur.');
            $day=now('Europe/Istanbul')->toDateString();
            $now=now()->timestamp;
            $ads=$this->eligible($id);
            $quests=$this->quests($p,$day);
            $v=$this->perks($p);
            $cards=DB::table('reward_cards')->where(['user_id'=>$id,'day'=>$day]);
            $ticket=null;
            if(in_array($r->action,['quest','ad'])){
                $card=$r->card;
                $row=(clone $cards)->where('card',$card)->first();
                abort_if($row?->source,409,'Bu paket bugün alındı.');
                abort_if($card==='power'&&$v['power']>$now,409,'Önce mevcut sefer desteğini kullan.');
                if(!$row){
                    $key=compact('day','card')+['user_id'=>$id];
                    $row=(object)(['id'=>DB::table('reward_cards')->insertGetId($key)]+$key);
                }
                if($r->action==='quest'){
                    abort_unless($quests[$card],409,'Önce görevi tamamla.');
                    $this->grant($p,$row);
                }else{
                    abort_unless($ads,403,'Canlı reklamlar bu hesap için açık değil.');
                    abort_if(DB::table('campaigns')->where(['world_id'=>1,'user_id'=>$id,'status'=>'active'])->exists(),409,'Önce kuşatmayı tamamla.');
                    $ticket=($row->issued??0)>$now-1500?$row->ticket:bin2hex(random_bytes(32));
                    if($ticket!==($row->ticket??null))DB::table('reward_cards')->where('id',$row->id)->update(['ticket'=>$ticket,'issued'=>$now]);
                }
            }elseif($r->action==='build'){
                $s=Estate::state($p);
                abort_unless($v['speed']>0 && $s['job'] && $r->integer('version')===$s['version'],409,'Ana kaledeki inşaat veya kupon değişti.');
                $v['speed']--;
                $s['job']['end']=max($now,$s['job']['end']-60);
                Estate::settle($s,$now);
                $s['version']++;
                $this->player($id)->update(['perks'=>json_encode($v),'estate'=>json_encode($s)]);
            }elseif($r->action==='equip'){
                $style=$r->input('style');
                $changes=[];
                if($style!=='classic'&&!in_array($style,$v['sets'])){
                    $price=$style==='palace'?5:8;
                    abort_if($p->tokens<$price||!$r->boolean('buy'),409,'Önce yeterli madalya biriktir.');
                    $v['sets'][]=$style;
                    $changes['tokens']=$p->tokens-$price;
                }
                $v['wear']=$style;
                $this->player($id)->update(['perks'=>json_encode($v)]+$changes);
            }
            $p=$this->player($id)->first();
            $perks=$this->perks($p);
            $claimed=$cards->whereNotNull('source')->pluck('source','card');
            $s=Estate::state($p);
            return compact('day','now','ads','quests','claimed','perks','ticket')+['tokens'=>$p->tokens,'version'=>$s['version'],'job'=>$s['job']];
        },3);
    }
}