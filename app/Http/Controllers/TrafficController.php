<?php
namespace App\Http\Controllers;

use App\Services\Caravans;
use App\Services\Estate;
use App\Services\Market;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TrafficController extends Controller
{
    private function relation($p,$row):string
    {
        if($p->user_id==$row->user_id)return 'own';
        if($p->user_id==$row->recipient)return 'incoming';
        if($p->alliance_id&&($row->sender_team==$p->alliance_id||$row->receiver_team==$p->alliance_id||$row->team==$p->alliance_id))return 'ally';
        foreach([$row->sender_team,$row->receiver_team,$row->team] as $team){
            if(\App\Services\Treaties::peace($p->alliance_id,$team))return 'ally';
        }
        return 'rival';
    }

    private function active()
    {
        return DB::table('caravans as c')->join('world_players as a',function($join){
            $join->on('c.user_id','=','a.user_id')->on('c.world_id','=','a.world_id');
        })->leftJoin('world_players as b',function($join){
            $join->on('c.recipient','=','b.user_id')->on('c.world_id','=','b.world_id');
        })->where(['c.world_id'=>1,'c.status'=>'moving'])->where('c.arrival','>',now()->timestamp)
            ->select('c.*','a.alliance_id as sender_team','b.alliance_id as receiver_team');
    }

    public function index(Request $r)
    {
        \App\Services\Wars::sync();
        $id=$r->user()->id;
        if(DB::table('caravans')->where(['world_id'=>1,'status'=>'moving'])->where('arrival','<=',now()->timestamp)
            ->where(fn($q)=>$q->where('recipient',$id)->orWhere('user_id',$id))->exists()){
            DB::transaction(function()use($id){
                DB::table('worlds')->where('id',1)->lockForUpdate()->first();
                Caravans::settle($id);
            },3);
        }
        $p=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$id])->first()??abort(403);
        $routes=$this->active()->get()->map(function($row)use($p){
            $relation=$this->relation($p,$row);
            $loot=Market::loot($row);
            return ['id'=>$row->id,'origin'=>$row->origin,'destination'=>$row->destination,
                'sent'=>$row->sent,'arrival'=>$row->arrival,'kind'=>$row->kind,'relation'=>$relation,
                'raided'=>!!$row->raider,'loot'=>$relation==='rival'&&!$row->raider?$loot:null];
        });
        foreach(\App\Services\Wars::visible($p) as $war){
            foreach($war['marches'] as $i=>$m){
                if($m['arrival']<=now()->timestamp)continue;
                $side=$war['role']==='defend'?'defend':'attack';
                $routes->push(['id'=>-($war['id']*100+$i),'origin'=>$m['origin'],'destination'=>$war['target'],
                    'sent'=>$m['sent'],'arrival'=>$m['arrival'],'kind'=>$m['side'],
                    'relation'=>$m['user']==$id?'own':($side===$m['side']?'ally':'rival'),'raided'=>false,'loot'=>null]);
            }
        }
        return response()->json(['now'=>now()->timestamp,'routes'=>$routes,'food'=>CampaignController::income($p)['food'],
            'cooldown'=>Estate::state($p)['raidUntil']??0])->header('Cache-Control','no-store');
    }

    public function raid(Request $r,int $id)
    {
        return DB::transaction(function()use($r,$id){
            DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $query=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$r->user()->id]);
            $p=(clone $query)->lockForUpdate()->first()??abort(403);
            $row=$this->active()->where('c.id',$id)->lockForUpdate()->first()??abort(409,'Sevkiyat artık yolda değil.');
            abort_unless($this->relation($p,$row)==='rival',403,'Yalnızca rakip sevkiyatına baskın yapılabilir.');
            abort_if($row->raider,409,'Bu sevkiyata zaten baskın yapıldı.');
            $s=Estate::state($p);
            $funds=CampaignController::income($p);
            abort_if(($s['raidUntil']??0)>now()->timestamp||$funds['food']<5,409,'Bekleme süresi dolmadı veya 5 erzak eksik.');
            $loot=Market::loot($row);
            abort_unless(array_sum($loot)>0,409,'Bu sevkiyatta alınabilecek malzeme yok.');
            $cargo=json_decode($row->cargo,true);
            $funds['food']-=5;
            foreach($loot as $k=>$n){
                $cargo[$k]-=$n;
                if(isset($funds[$k]))$funds[$k]+=$n;
                else $s[$k]+=$n;
            }
            $s['raidUntil']=now()->timestamp+60;
            $s['version']++;
            $query->update($funds+['estate'=>json_encode($s)]);
            DB::table('caravans')->where('id',$id)->update(['cargo'=>json_encode($cargo),'raider'=>$p->user_id,'loot'=>json_encode($loot)]);
            return ['loot'=>$loot];
        },3);
    }
}

