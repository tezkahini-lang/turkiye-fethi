<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Services\DevicePush;

class PushController extends Controller
{
    public function manage(Request $r)
    {
        $r->validate(['action'=>'required|in:status,enable,disable','endpoint'=>'nullable|required_if:action,enable,disable|string|max:2048']);
        $endpoint=$r->input('endpoint');
        $fingerprint=hash('sha256',$endpoint??'');
        $id=$r->user()->id;
        $device=DB::table('push_devices')->where(compact('fingerprint'))->where('user_id',$id);
        if($r->action==='disable'){
            $device->delete();
            $r->session()->forget('push_device');
        }
        $key=DevicePush::keys()['publicKey']??null;
        if($r->action==='enable'){
            abort_unless($key,409,'Bildirim anahtarı henüz kurulmadı.');
            $keys=$r->validate(['keys.p256dh'=>['required','regex:/^[a-zA-Z0-9_-]{87}$/D'],
                'keys.auth'=>['required','regex:/^[a-zA-Z0-9_-]{22}$/D']])['keys'];
            abort_unless(DevicePush::allowed($endpoint),422,'Desteklenmeyen bildirim sağlayıcısı.');
            DB::table('push_devices')->updateOrInsert(compact('fingerprint'),[
                'user_id'=>$id,'subscription'=>encrypt(['endpoint'=>$endpoint,'keys'=>$keys,'contentEncoding'=>'aes128gcm']),
                'cursor'=>DB::table('signals')->max('id')??0,'retry'=>0]);
        }
        $enabled=$device->exists();
        if($enabled)$r->session()->put('push_device',$fingerprint);
        return compact('key','enabled');
    }
}
