<?php
namespace App\Services;
use Illuminate\Support\Facades\{Cache,Http};

class AdProof
{
    public static function verify(string $query):array
    {
        abort_unless(strlen($query)<4096 && preg_match('/^(.+)&signature=([^&]+)&key_id=(\d+)$/D',$query,$parts),403);
        [, $signed,$signature,$key]=$parts;
        abort_if(str_contains($signed,'signature=')||str_contains($signed,'key_id='),403);
        $keys=Cache::remember('admob-pem-v1',3600,fn()=>collect(
            Http::timeout(5)->get('https://www.gstatic.com/admob/reward/verifier-keys.json')->throw()->json('keys')
        )->pluck('pem','keyId')->all());
        $sig=base64_decode(strtr(rawurldecode($signature),'-_','+/'),true);
        abort_unless($sig && isset($keys[$key]) && openssl_verify($signed,$sig,$keys[$key],OPENSSL_ALGO_SHA256)===1,403);
        parse_str($signed,$v);
        $unit=config('admob.unit');
        abort_unless(preg_match('#^ca-app-pub-\d{16}/(\d{10})$#D',$unit,$unitId)
            && !str_contains($unit,'3940256099942544') && ($v['ad_unit']??'')===$unitId[1]
            && ($v['reward_amount']??'')==='1' && ($v['reward_item']??'')==='paket'
            && preg_match('/^[a-f0-9]{64}$/D',$v['custom_data']??'')
            && preg_match('/^[a-fA-F0-9]{16,128}$/D',$v['transaction_id']??''),403);
        $stamp=(int)($v['timestamp']??0);
        return [$v['custom_data'],$v['transaction_id'],intdiv($stamp,$stamp>100000000000000?1000000:1000)];
    }
}
