<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Signals
{
    public static function credit(?int $team,int $user,?string $day=null):void
    {
        if(!$team)return;
        DB::table('rally_credits')->insertOrIgnore(['world_id'=>1,'team'=>$team,'user_id'=>$user,
            'day'=>$day??now('Europe/Istanbul')->toDateString()]);
    }

    public static function rally($p):array
    {
        $today=now('Europe/Istanbul')->toDateString();
        $ids=DB::table('rally_credits')->where(['world_id'=>1,'team'=>$p->alliance_id,'day'=>$today])->pluck('user_id');
        return ['count'=>$ids->count(),'mine'=>$ids->contains($p->user_id),'claimed'=>$p->rally_claim===$today];
    }

    private static function notify($c,bool $defend,string $kind,string $text):void
    {
        $team=$defend?$c->defending_team:$c->team_at_start;
        $owner=$defend?$c->previous_owner:$c->user_id;
        if(!$owner)return;
        $ids=DB::table('world_players')->where('world_id',1)->where(function($q)use($team,$owner){
            $q->where('user_id',$owner);
            if($team)$q->orWhere('alliance_id',$team);
        })->pluck('user_id');
        $rows=[];
        foreach($ids as $recipient)$rows[]=['world_id'=>1,'recipient'=>$recipient,'campaign'=>$c->id,
            'team'=>$recipient==$owner?null:$team,'kind'=>$kind,'body'=>$text,'sent'=>now()->timestamp];
        foreach(array_chunk($rows,100) as $batch)DB::table('signals')->insert($batch);
        DevicePush::dispatchAfterResponse();
    }

    public static function launch(int $id):void
    {
        $c=DB::table('campaigns')->find($id);
        self::notify($c,true,'defend','Kale saldırı altında. Savunma için takviye bekleniyor.');
        self::notify($c,false,'attack','Ordu yola çıktı. İttifak üyeleri kuşatmaya katılabilir.');
    }

    public static function support($c,array $entry):void
    {
        $defend=$entry['side']==='defend';
        $action=$defend?'savunmaya':'kuşatmaya';
        $time=now('Europe/Istanbul')->setTimestamp($entry['arrival'])->format('H:i:s');
        self::notify($c,$defend,'support',"{$entry['name']} $action {$entry['count']} birlik gönderdi. Varış $time TSİ.");
    }

    public static function finish($c,string $status):void
    {
        foreach([true,false] as $defend){
            $won=$status===($defend?'lost':'won');
            $kind=$status==='cancelled'?'cancelled':($won?'victory':'defeat');
            $message=match($status){
                'cancelled'=>'Kuşatma iptal edildi. Birlikler geri döndü.',
                'won'=>$defend?'Kale el değiştirdi.':'Zafer! Kale fethedildi.',
                default=>$defend?'Savunma başarılı! Kale korundu.':'Kuşatma sona erdi. Kale alınamadı.',
            };
            self::notify($c,$defend,$kind,$message);
        }
    }
}


