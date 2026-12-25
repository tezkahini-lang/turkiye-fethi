<?php
namespace App\Http\Controllers;

use App\Services\Estate;
use App\Services\Caravans;
use App\Services\Siege;
use App\Services\Strategy;
use App\Services\Market;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EstateController extends Controller
{
    private function lands(int $user,int $home)
    {
        return DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$user])->orderBy('district_id')
            ->get(['district_id','settlement'])->map(function($row)use($home){
                $v=json_decode($row->settlement??'{}',true);
                if($v)Estate::settle($v,now()->timestamp);
                return ['id'=>$row->district_id,'built'=>$row->district_id===$home||!!$v,
                    'level'=>$v['levels']['keep']??null,'specialty'=>$v['specialty']??null];
            });
    }

    private function holdings(int $province,int $player):array
    {
        return Strategy::provinceHoldings($province,$player);
    }

    public function manage(Request $request)
    {
        \App\Services\Wars::sync();
        $v=$request->validate(['action'=>'required|in:sync,collect,collect_all,relocate,build,trade,crown,claim,targets,fair,found,send',
            'district'=>'sometimes|integer|min:1','destination'=>'required_if:action,send|integer|min:1',
            'express'=>'required_if:action,send|boolean','goods'=>'required_if:action,send|array:gold,food,wood,stone|size:4',
            'goods.*'=>'integer|min:0|max:350','soldiers'=>'required_if:action,send|array|list|size:4',
            'soldiers.*'=>'integer|min:0|max:17',
            'province'=>'required|integer|between:1,81','site'=>'sometimes|in:'.implode(',',Estate::BUILDINGS),
            'offer'=>'required_if:action,trade|string|max:80','version'=>'sometimes|integer']);
        $action=$v['action'];
        $province=(int)$v['province'];
        return DB::transaction(function()use($request,$v,$action,$province){
            $user=auth()->id();
            $now=now()->timestamp;
            $hasDueCaravans=DB::table('caravans')->where(['world_id'=>1,'status'=>'moving'])->where('arrival','<=',$now)
                ->where(fn($q)=>$q->where('user_id',$user)->orWhere('recipient',$user))->exists();
            $sharedAction=in_array($action,['crown','targets','send','trade','relocate','found','collect_all'],true);
            if($sharedAction||$hasDueCaravans){
                DB::table('worlds')->where('id',1)->lockForUpdate()->first();
                Caravans::settle($user);
            }
            $relDoneNotice=Strategy::settleRelocation($user,$now);
            $query=DB::table('world_players')->where(['world_id'=>1,'user_id'=>$user]);
            $player=$query->lockForUpdate()->first()??abort(403,'Önce bir başlangıç ilçesi seç.');
            $district=(int)($v['district']??$player->district_id);
            $remote=$district!==$player->district_id;
            $land=Caravans::land($user,$district);
            $row=(clone $land)->lockForUpdate()->first()??abort(403,'Bu ilçe artık sana ait değil.');
            $notice=$relDoneNotice??'';
            if($action==='found'){
                abort_if(!$remote||$row->settlement,409,'Burada zaten bir yerleşim var.');
                $main=Estate::state($player);
                $funds=CampaignController::income($player);
                foreach(Caravans::COST as $key=>$n){
                    if(isset($funds[$key]))$funds[$key]-=$n;
                    else $main[$key]-=$n;
                }
                abort_if(min($funds['gold'],$funds['food'],$main['wood'],$main['stone'])<0,409,'Ana kalenin deposunda yeterli kaynak yok.');
                $main['version']++;
                (clone $query)->update($funds+['estate'=>json_encode($main)]);
                $row->settlement=json_encode(Caravans::fresh($district));
                $notice='Yeni yerleşim kuruldu. Üretim başladı.';
            }
            if($remote&&!$row->settlement){
                abort_if($action!=='sync',409,'Önce yerleşim kur.');
                return response()->json(['empty'=>true,'district'=>$district,'cost'=>Caravans::COST,
                    'wallet'=>Estate::wallet($player),'lands'=>$this->lands($user,$player->district_id)]);
            }
            abort_if($remote&&!in_array($action,['sync','found','send','collect','collect_all','relocate','build','trade']),403,'Bu işlem yalnızca ana kalede yapılır.');
            if($action==='relocate'){
                $targetDist=(int)($v['destination']??$district);
                abort_if($targetDist===(int)$player->district_id,409,'Ana kale zaten bu ilçede.');
                abort_if(\App\Services\Wars::active()->where('district_id',$targetDist)->exists(),409,'Kuşatma altındaki ilçeye ana kale taşınamaz.');
                $ownsTarget=DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$user,'district_id'=>$targetDist])->exists();
                abort_unless($ownsTarget,403,'Ana kaleyi yalnızca fethettiğin bir ilçeye taşıyabilirsin.');
                $main=Estate::state($player);
                $today=now('Europe/Istanbul')->toDateString();
                abort_if(!empty($main['relocate']),409,'Ana kale zaten taşınıyor.');
                abort_if(($main['relocateDay']??null)===$today,409,'Ana kale günde yalnızca bir kez taşınabilir. Yarın 00.00 TSİ’de yenilenir.');
                $est=Strategy::relocateEstimate((int)$player->district_id,$targetDist);
                $main['relocate']=['target'=>$targetDist,'start'=>$now,'end'=>$now+$est['seconds'],'km'=>$est['km']];
                $main['relocateDay']=$today;
                $main['version']++;
                (clone $query)->update(['estate'=>json_encode($main),'updated_at'=>now()]);
                $player=$query->first();
                $notice="Ana kale taşıma kervanı yola çıktı ({$est['km']} km · ".intdiv($est['seconds'],60).' dk '.($est['seconds']%60).' sn).';
            }
            $tribute=Estate::tribute($user,(int)$player->district_id);
            if($remote){
                $s=json_decode($row->settlement,true);
                Estate::settle($s,$now);
            }else{
                $s=Estate::state($player);
            }
            if(!in_array($action,['sync','found','collect_all','relocate'])){
                abort_unless((int)($v['version']??-1)===$s['version'],409,'Kale değişti. Güncel durumu kontrol et.');
                $s['version']++;
            }
            $money=$remote?$s['bank']:CampaignController::income($player);
            $day=now('Europe/Istanbul')->toDateString();
            $fair=[
                ['name'=>'Hasat şenliği','food'=>45,'wood'=>15,'stone'=>0],
                ['name'=>'Ustalar pazarı','food'=>10,'wood'=>30,'stone'=>20],
                ['name'=>'Köprü onarımı','food'=>20,'wood'=>15,'stone'=>30],
            ][abs(crc32($day))%3];
            $fair['done']=($s['fairDay']??null)===$day;
            $provinceCount=DB::table('province_ownership')->where(['world_id'=>1,'user_id'=>$user])->count();
            $tasks=[
                'village'=>['Nüfusu 30 kişiye çıkar',Estate::population($s)>=30,120],
                'district'=>['Beş yeni yapıyı da inşa et',min(array_intersect_key($s['levels'],array_flip(Estate::NEW_SITES)))>=1,200],
                'build'=>['İlk yapını yükselt',array_sum($s['levels'])>6,60],
                'road'=>['İlk komşu ticaretini tamamla',$s['trips']>=1,50],
                'win'=>['İlk ilçeni fethet',$player->conquests>=1,100],
                'crown'=>['Bir ilde hâkimiyet kur',$provinceCount>0,250],
            ];
            switch($action){
                case 'targets':
                    abort_unless($request->user()->can('admin'),403,'Yönetici yetkisi gerekiyor.');
                    $ids=$request->validate(['targets'=>'required|array|list|min:2|max:6','targets.*'=>'integer|distinct'])['targets'];
                    $ids=array_map('intval',$ids);
                    abort_unless(DB::table('districts')->where('province_id',$province)->whereIn('id',$ids)->count()===count($ids),409,'İlçeler aynı ilde olmalı.');
                    abort_if(DB::table('province_ownership')->where('province_id',$province)->exists(),409,'Hâkimiyet sürerken hedefler değiştirilemez.');
                    abort_if(DB::table('world_players')->where('world_id',1)->whereIn('district_id',$ids)->count()>1,409,'Birden fazla korumalı ilçeyi hedef yapamazsın.');
                    DB::table('province_targets')->updateOrInsert(['province_id'=>$province],['targets'=>json_encode($ids)]);
                    $notice='İl hedefleri güncellendi.';
                    break;
                case 'send':
                    Caravans::send($player,$district,$s,$money,$v);
                    $notice='Sevkiyat yola çıktı.';
                    break;
                case 'fair':
                    abort_if($fair['done']||Estate::population($s)<26,409,'Bugünkü köy işi kapalı.');
                    $money['food']-=$fair['food'];
                    $s['wood']-=$fair['wood'];
                    $s['stone']-=$fair['stone'];
                    $s['fairDay']=$day;
                    $fair['done']=true;
                    $money['chests']=$player->chests+1;
                    $money['tokens']=$player->tokens+2;
                    $notice='Köy işi tamamlandı. Divan’da 1 sandık ve 2 madalya kazandın.';
                    break;
                case 'collect_all':
                    $mainS=$remote?Estate::state($player):$s;
                    $mainFunds=$remote?CampaignController::income($player):$money;
                    $grand=0;
                    foreach($mainS['stock'] as $key=>$amount){
                        if($amount<=0)continue;
                        if(isset($mainFunds[$key]))$mainFunds[$key]+=$amount;
                        else $mainS[$key]+=$amount;
                        $mainS['stock'][$key]=0;
                        $grand+=$amount;
                    }
                    $remotes=DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$user])->whereNotNull('settlement')->lockForUpdate()->get();
                    foreach($remotes as $rem){
                        $rs=json_decode($rem->settlement,true);
                        if(!$rs)continue;
                        Estate::settle($rs,$now);
                        $taken=0;
                        foreach($rs['stock'] as $key=>$amount){
                            if($amount<=0)continue;
                            if(isset($mainFunds[$key]))$mainFunds[$key]+=$amount;
                            else $mainS[$key]+=$amount;
                            $rs['stock'][$key]=0;
                            $taken+=$amount;
                        }
                        if($taken>0){
                            $rs['version']=($rs['version']??0)+1;
                            DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$user,'district_id'=>$rem->district_id])
                                ->update(['settlement'=>json_encode($rs)]);
                            if($remote&&(int)$rem->district_id===$district)$s=$rs;
                            $grand+=$taken;
                        }
                    }
                    (clone $query)->update(['harvest_day'=>now('Europe/Istanbul')->toDateString()]);
                    abort_unless($grand>0,409,'Hiçbir kalede toplanacak üretim yok.');
                    $mainS['version']++;
                    if($remote){
                        (clone $query)->update($mainFunds+['estate'=>json_encode($mainS),'updated_at'=>now()]);
                    }else{
                        $s=$mainS;
                        $money=$mainFunds;
                    }
                    $notice="Tüm kalelerinden toplam {$grand} birim malzeme ana hazinene toplandı!";
                    break;
                case 'collect':
                    $sum=array_sum($s['stock']);
                    abort_unless($sum,409,'Üretim henüz hazır değil.');
                    foreach($s['stock'] as $key=>$amount){
                        if(isset($money[$key]))$money[$key]+=$amount;
                        else $s[$key]+=$amount;
                        $s['stock'][$key]=0;
                    }
                    (clone $query)->update(['harvest_day'=>now('Europe/Istanbul')->toDateString()]);
                    $notice="$sum birim ürün depoya taşındı.";
                    break;
                case 'build':
                    $site=$v['site']??abort(422);
                    abort_if($s['job'],409,'Usta başka bir yapıda çalışıyor.');
                    $cost=Estate::offer($s,$site,$tribute['count']);
                    abort_if(!$cost||$cost['locked'],409,'Bu yükseltme şu an kapalı.');
                    $money['gold']-=$cost['gold'];
                    $money['food']-=$cost['food'];
                    $s['stone']-=$cost['stone'];
                    $s['wood']-=$cost['wood'];
                    $s['job']=['site'=>$site,'start'=>$now,'end'=>$now+$cost['seconds']];
                    $notice='İnşaat başladı. Çevrimdışıyken de devam eder.';
                    break;
                case 'trade':
                    $notice=Market::deal($player,$district,$s,$money,$v['offer']);
                    break;
                case 'claim':
                    $key=$request->input('task');
                    abort_unless(is_string($key)&&isset($tasks[$key])&&$tasks[$key][1]&&!in_array($key,$s['claims']),409,'Ödül alınamıyor.');
                    $money['gold']+=$tasks[$key][2];
                    $s['claims'][]=$key;
                    $notice='Görev ödülü alındı.';
                    break;
                case 'crown':
                    $h=$this->holdings($province,$user);
                    abort_unless($h['ready']&&!$h['held']&&$s['levels']['keep']>=2,409,'İl koşulları henüz sağlanmadı.');
                    DB::table('province_ownership')->insert(['world_id'=>1,'user_id'=>$user,'province_id'=>$province,'created_at'=>now(),'updated_at'=>now()]);
                    $notice='İl hâkimiyeti kazanıldı. Diğer ilçeler el değiştirmedi.';
                    $provinceCount++;
                    $tasks['crown'][1]=true;
                    break;
            }
            abort_if(min($money['gold'],$money['food'],$s['wood'],$s['stone'])<0,409,'Kaynaklar yetersiz.');
            if($remote){
                $s['bank']=$money;
                $land->update(['settlement'=>json_encode($s)]);
                $guards=$s['guards'];
            }else{
                $query->update($money+['estate'=>json_encode($s),'updated_at'=>now()]);
                $guards=isset($money['barracks'])?json_decode($money['barracks'],true)['stock']:Siege::army($player)['stock'];
                unset($money['barracks']);
            }
            $ledger=$remote?json_decode($player->estate??'{}',true):$s;
            $logistics=['days'=>$ledger['caravanDays']??0,'claimed'=>($ledger['caravanDay']??null)===$day];
            $lands=$this->lands($user,$player->district_id);
            $proposals=Market::offers($district,$s['levels']['market'],$player->alliance_id);
            $destinations=[];
            foreach($lands as $l)if($l['built']&&$l['id']!==$district)
                $destinations[]=Market::journey($district,$l['id'])+['id'=>$l['id'],'ally'=>null];
            foreach(Market::allies($player) as $ally)
                $destinations[]=Market::journey($district,$ally->id)+['id'=>$ally->id,'ally'=>$ally->name];
            $dealsToday=($ledger['lastTrip']??null)===$day?($ledger['dealsToday']??0):0;
            $routes=DB::table('caravans')->where('world_id',1)->where(fn($q)=>$q->where('user_id',$user)->orWhere('recipient',$user))->orderByRaw("case when status='moving' then 0 else 1 end")->orderByDesc('id')->limit(10)->get()
                ->map(function($r)use($user){
                    $r->incoming=$r->recipient===$user;
                    $r->raided=!!$r->raider;
                    unset($r->user_id,$r->recipient,$r->team,$r->raider);
                    $r->cargo=json_decode($r->cargo,true);return $r;});
            $allStock=array_sum(($remote?Estate::state($player):$s)['stock']);
            foreach(DB::table('district_ownership')->where(['world_id'=>1,'user_id'=>$user])->whereNotNull('settlement')->get(['settlement']) as $rem){
                $rs=json_decode($rem->settlement,true);
                if($rs){Estate::settle($rs,$now);$allStock+=array_sum($rs['stock']);}
            }
            $mainLedger=$remote?Estate::state($player):$s;
            $relocateInfo=[
                'active'=>$mainLedger['relocate']??null,
                'used_today'=>($mainLedger['relocateDay']??null)===$day,
                'estimate'=>$remote?Strategy::relocateEstimate((int)$player->district_id,$district):null,
            ];
            $offers=[];
            foreach(Estate::BUILDINGS as $key)$offers[$key]=Estate::offer($s,$key,$tribute['count']);
            return response()->json(['dealsToday'=>$dealsToday]+$s+$money+compact('destinations','proposals','logistics','district','guards','lands','routes','fair','offers','now','tasks','notice','provinceCount','allStock','relocateInfo','tribute')+
                ['home'=>(int)$player->district_id,'population'=>Estate::population($s),'capacity'=>Estate::capacity($s,$remote?0:$tribute['capacity']),'rates'=>Estate::rates($s,$remote?[]:$tribute['rates']),'control'=>$this->holdings($province,$user)])->header('Cache-Control','no-store');
        },3);
    }
}





