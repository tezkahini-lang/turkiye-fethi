<?php
namespace App\Http\Controllers;

use App\Services\{Estate,Realm,Siege};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RealmController extends Controller
{
    private function signal(int $id,string $body,int $now):void
    {
        \App\Services\DevicePush::dispatchAfterResponse();
        DB::table('signals')->insert(['world_id'=>1,'recipient'=>$id,'kind'=>'realm','body'=>$body,'sent'=>$now]);
    }

    public function manage(Request $r)
    {
        $r->validate(['action'=>'required|in:view,challenge,guard,recruit,found,tribute',
            'hero'=>'required_if:action,recruit|in:Umay,Alaz',
            'name'=>['required_if:action,found','string','min:3','max:22'],
            'wave'=>'required_if:action,guard|integer|between:0,5','sign'=>'required_if:action,guard|integer|between:0,2']);
        return DB::transaction(function()use($r){
            $world=DB::table('worlds')->where('id',1)->lockForUpdate()->first();
            $id=auth()->id();
            $key=['world_id'=>1,'user_id'=>$id];
            $players=DB::table('world_players')->where($key);
            $p=(clone $players)->lockForUpdate()->first()??abort(403,'Önce ilçeni seç.');
            $now=now()->timestamp;
            Realm::advance($world,$now);
            $s=Realm::state($p);
            $army=Siege::army($p);
            $changes=[];
            $today=now('Europe/Istanbul')->toDateString();
            $land=DB::table('district_ownership')->where($key)->count();
            $keep=Estate::state($p)['levels']['keep'];
            $sky=Realm::sky($now);
            $notice='';
            $raid=$s['raid'];
            if($raid && $raid['end']<=$now){
                $won=$raid['score']>=4;
                if($won){
                    $s['wins']++;$s['streak']++;$s['seals']++;
                    $count=$s['streak']%3===0?3:1;
                    $changes['chests']=$p->chests+$count;
                    $notice="Kale korundu! +1 mühür · +$count sandık";
                }else{
                    $s['streak']=0;
                    Realm::expand($raid['house'],$now);
                    $notice='Savunma düştü. Beylik ek genişleme hakkı kazandı.';
                }
                $s['report']=['won'=>$won,'text'=>$notice,'score'=>$raid['score']];
                $this->signal($id,$notice,$now);
                $s['raid']=null;
                $s['next']=$now+1800;
            }
            if($r->action==='challenge'){
                abort_if($raid||$s['next']-$now>1500,409,'Yeni meydan okuma için dinlenme süresini bekle.');
                $s['next']=$now;
            }
            if(!$s['raid'] && $now>=$s['next']){
                $counts=DB::table('house_lands')->selectRaw('house,count(*) as n')->groupBy('house')->orderByDesc('n')->orderBy('house')->pluck('house');
                if($counts->count()){
                    $house=$counts[($id+$s['wins']+intdiv($now,1800))%$counts->count()];
                    $passive=min(2,intdiv($keep,3)+($s['empire']?1:0)+(int)in_array('Umay',$army['rare']));
                    $s['raid']=['house'=>$house,'start'=>$now,'end'=>$now+90,'score'=>$passive,'orders'=>[],
                        'signs'=>array_map(fn()=>random_int(0,2),range(1,6))];
                    $this->signal($id,Realm::NAMES[$house].' Beyliği kaleni kuşattı. Savunma ekranına geç!',$now);
                }else $s['next']=$now+900;
            }
            if($r->action==='guard'){
                $a=&$s['raid'];
                $wave=$r->integer('wave');
                abort_unless($a && $a['start']===$r->integer('start') && intdiv($now-$a['start'],15)===$wave && !isset($a['orders'][$wave]),409,'Dalga değişti veya emir verildi.');
                $ok=$a['signs'][$wave]===$r->integer('sign');
                $a['orders'][$wave]=$ok;
                if($ok)$a['score']++;
                $notice=$ok?'Dalga durduruldu!':'Sancak eşleşmedi.';
            }
            if($r->action==='recruit'){
                abort_if($s['seals']<1||in_array($r->hero,$army['rare']),409,'Mühür eksik veya kahraman zaten kadroda.');
                Estate::charge($p,$changes,'legend');
                $army['rare'][]=$r->hero;
                $army['version']++;
                $s['seals']--;
                $changes['barracks']=json_encode($army);
                $notice=$r->hero.' artık ordunun komutanları arasında!';
            }
            if($r->action==='found'){
                abort_if($s['empire']||$land<5||$keep<2||$s['wins']<2,409,'İmparatorluk şartlarını kontrol et.');
                $cleanEmpire=\App\Services\NameGuard::validateCleanName((string)$r->name,'İmparatorluk adı',3,22);
                Estate::charge($p,$changes,'empire');
                $s['empire']=$cleanEmpire;
                $notice=$s['empire'].' İmparatorluğu kuruldu!';
            }
            if($r->action==='tribute'){
                abort_if(!$s['empire']||$s['tribute']===$today,409,'Bugün vergi alınamıyor.');
                $s['tribute']=$today;
                $amount=min(200,40+5*$land);
                $changes['gold']=$p->gold+$amount;
                $notice="+$amount altın toplandı.";
            }
            $json=json_encode($s);
            if($json!==$p->dynasty)$changes['dynasty']=$json;
            if($changes)$players->update($changes);
            $lands=DB::table('house_lands')->orderBy('district_id')->pluck('house','district_id');
            $heroes=$army['rare'];
            $wallet=Estate::wallet((clone $players)->first());
            return compact('now','sky','land','lands','keep','heroes','wallet','today','notice')+$s;
        },3);
    }
}
