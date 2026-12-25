<?php
namespace App\Services;
use Illuminate\Support\Facades\DB;
use Minishlink\WebPush\{WebPush,Subscription};

class DevicePush
{
    private static bool $pending=false;
    public static function dispatchAfterResponse():void
    {
        if(app()->runningInConsole()||self::$pending)return;
        self::$pending=true;
        app()->terminating(function(){
            self::$pending=false;
            try{
                if(!getenv('OPENSSL_CONF')&&is_file('C:/xampp/apache/conf/openssl.cnf')){
                    putenv('OPENSSL_CONF=C:/xampp/apache/conf/openssl.cnf');
                }
                \Illuminate\Support\Facades\Artisan::call('push:deliver');
            }catch(\Throwable $e){
                logger()->warning('Bildirim gönderimi bekliyor',['type'=>get_class($e)]);
            }
        });
    }

    public static function keys():array
    {
        $path=\Illuminate\Support\Facades\Storage::disk('local')->path('vapid.json');
        return is_file($path)?json_decode(file_get_contents($path),true):[];
    }
    public static function allowed(string $endpoint):bool
    {
        return (bool)preg_match('~^https://(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[A-Za-z0-9_:.%/?=&+-]+$~iD',$endpoint);
    }
    public static function process(?WebPush $push=null):void
    {
        if(!DB::table('push_devices')->exists())return;
        if(Wars::active()->where('war_start','<=',now()->timestamp)->exists())Wars::sync();

        $now=now()->timestamp;
        foreach(DB::table('push_devices')->where('retry','<=',$now)->get() as $device){
            $row=DB::table('push_devices')->where('fingerprint',$device->fingerprint)->where('user_id',$device->user_id);
            $team=DB::table('world_players')->where(['user_id'=>$device->user_id,'world_id'=>1])->value('alliance_id');
            $events=DB::table('signals')->where('recipient',$device->user_id)->where('world_id',1)
                ->where(fn($q)=>$q->whereNull('team')->orWhere('team',$team))
                ->where('id','>',$device->cursor)->where('sent','>=',$now-300)->orderBy('id')->limit(12)->get();
            foreach($events as $e){
                $war=$e->campaign?DB::table('campaigns')->find($e->campaign):null;
                $live=in_array($e->kind,['defend','attack','support']);
                $ttl=$live?min(60,($war->war_end??0)-$now):($e->kind==='realm'?90:300)-($now-$e->sent);
                if($ttl<1||($live&&$war->status!=='active')){
                    (clone $row)->update(['cursor'=>$e->id]);
                    continue;
                }
                try{
                    $data=decrypt($device->subscription);
                    if(!self::allowed($data['endpoint']))break;
                    $push??=new WebPush(['VAPID'=>self::keys()+['subject'=>config('app.url')]],[],5,['allow_redirects'=>false]);
                    $message=['body'=>$e->body,'kind'=>$e->kind,'id'=>$e->id,'campaign'=>$e->campaign,'district'=>$war?->district_id];
                    $report=$push->sendOneNotification(Subscription::create($data),json_encode($message),['TTL'=>$ttl,'urgency'=>'high']);
                    if($report->isSubscriptionExpired()){$row->delete();break;}
                    if(!$report->isSuccess())throw new \RuntimeException();
                    (clone $row)->update(['cursor'=>$e->id,'retry'=>0]);
                }catch(\Throwable $err){
                    logger()->warning('Bildirim gönderilemedi',['signal'=>$e->id,'error'=>get_class($err)]);
                    $row->update(['retry'=>$now+12]);
                    break;
                }
            }
        }
    }
}


