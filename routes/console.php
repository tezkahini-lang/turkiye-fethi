<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;

Artisan::command('player:admin {email} {--revoke}', function () {
    $user = User::where('email', strtolower($this->argument('email')))->firstOrFail();
    $user->is_admin = ! $this->option('revoke');
    $user->save();
    $this->info('Yetki güncellendi.');
});
Artisan::command('push:keys', function(){
    $path=storage_path('app/private/vapid.json');
    if(is_file($path))return;
    $keys=\Minishlink\WebPush\VAPID::createVapidKeys();
    $handle=fopen($path,'x');
    fwrite($handle,json_encode($keys));
    fclose($handle);
    chmod($path,0600);
    $this->info('VAPID hazır.');
});
Artisan::command('push:deliver {--loop}', function(){
    $lock=fopen(storage_path('app/private/push.lock'),'c');
    if(!flock($lock,LOCK_EX|LOCK_NB))return;
    do{
        try{\App\Services\DevicePush::process();}
        catch(\Throwable $e){
            if(!$this->option('loop'))throw $e;
            logger()->warning('Bildirim döngüsü bekliyor',['type'=>get_class($e)]);
            sleep(12);
        }
        if(!$this->option('loop'))break;
        sleep(3);
    }while(true);
});
