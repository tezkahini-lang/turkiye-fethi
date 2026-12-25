<?php
namespace App\Http\Controllers;

use App\Services\Signals;
use App\Services\Wars;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SignalController extends Controller
{
    public function inbox(Request $r)
    {
        $v=$r->validate([
            'action'=>'required|in:sync,post,read,claim',
            'team'=>'required_if:action,post,claim|nullable|integer',
            'text'=>'required_if:action,post|string|max:240',
            'channel'=>'required_if:action,read|in:alerts,chat',
            'cursor'=>'required_if:action,read|integer|min:1'
        ]);
        if(Wars::active()->where('war_start','<=',now()->timestamp)->exists())Wars::sync();
        return DB::transaction(function()use($v,$r){
            $id=$r->user()->id;
            $query=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$id]);
            $p=(clone $query)->lockForUpdate()->first()??abort(403,'Önce bir başlangıç ilçesi seç.');
            $team=$p->alliance_id;
            $alerts=DB::table('signals')->where(['world_id'=>1,'recipient'=>$id])
                ->where(function($q)use($team){
                    $q->whereNull('team');
                    if($team)$q->orWhere('team',$team);
                });
            $chat=DB::table('signals')->where(['world_id'=>1,'kind'=>'chat','team'=>$team])->whereNull('recipient');
            if(in_array($v['action'],['post','claim'])||($v['channel']??null)==='chat'){
                abort_unless($team&&$team==($v['team']??null),403,'İttifak üyeliğin değişti. Ekranı yenile.');
            }
            if($v['action']==='post'){
                $body=trim(preg_replace('/[\p{C}\s]+/u',' ',$v['text']));
                abort_if($body==='',409,'Mesaj boş olamaz.');
                $last=(clone $chat)->where('author',$id)->latest('id')->first();
                abort_if($last&&$last->sent+2>now()->timestamp,409,'Mesajlar arasında iki saniye bekle.');
                DB::table('signals')->insert(['world_id'=>1,'team'=>$team,'author'=>$id,'kind'=>'chat','body'=>$body,'sent'=>now()->timestamp]);
            }
            if($v['action']==='read'){
                $room=$v['channel']==='chat';
                $field=$room?'chat_cursor':'alert_cursor';
                $source=$room?$chat:$alerts;
                abort_unless((clone $source)->where('id',$v['cursor'])->exists(),403,'Bu kayıt görüntülenemiyor.');
                $p->$field=max($p->$field,(int)$v['cursor']);
                $query->update([$field=>$p->$field]);
            }
            if($v['action']==='claim'){
                $goal=Signals::rally($p);
                abort_if(!$goal['mine']||$goal['count']<2||$goal['claimed'],409,'Ortak görev ödülü alınamıyor.');
                $p->rally_claim=now('Europe/Istanbul')->toDateString();
                $query->update(['rally_claim'=>$p->rally_claim,'tokens'=>$p->tokens+2,'chests'=>$p->chests+1]);
            }
            $messages=$team?(clone $chat)->join('users','users.id','=','signals.author')->orderByDesc('signals.id')
                ->limit(60)->get(['signals.id','users.name','author','body','sent'])->reverse()->values():[];
            $events=(clone $alerts)->orderByDesc('id')->limit(50)->get(['id','kind','body','sent','campaign']);
            $wars=DB::table('campaigns')->where('world_id',1)->whereIn('id',$events->pluck('campaign'))->get(['id','district_id','war_start','war_end','status'])->keyBy('id');
            foreach($events as $e)$e->war=$wars[$e->campaign]??null;
            return response()->json(['me'=>$id,'now'=>now()->timestamp,'serverMs'=>now()->getTimestampMs(),'team'=>$team,
                'name'=>$team?DB::table('alliances')->where('id',$team)->value('name'):null,
                'chat'=>$messages,'alerts'=>$events,'rally'=>Signals::rally($p),
                'unreadChat'=>$team?(clone $chat)->where('author','!=',$id)->where('id','>',$p->chat_cursor)->count():0,
                'unreadAlerts'=>(clone $alerts)->where('id','>',$p->alert_cursor)->count(),'cursor'=>$p->alert_cursor])
                ->header('Cache-Control','private, no-store');
        },3);
    }
}

