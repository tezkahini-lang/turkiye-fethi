<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Estate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\{Cache,DB};
use Tests\TestCase;

class RewardsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        $this->travelTo(now()->setTime(12,0));
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
    }

    private function act($action,$args=[])
    {
        return $this->postJson('/api/rewards',compact('action')+$args);
    }

    public function test_verified_event_rejects_tampering_and_prevents_double_rewards():void
    {
        $this->act('ad',['card'=>'supply'])->assertForbidden();
        config(['admob.eligible'=>[(string)auth()->id()],'admob.unit'=>'ca-app-pub-1234567890123456/1234567890']);
        $token=$this->act('ad',['card'=>'supply'])->assertOk()->json('ticket');
        $params=['curve_name'=>'prime256v1','private_key_type'=>OPENSSL_KEYTYPE_EC];
        if(is_file('C:/xampp/apache/conf/openssl.cnf'))$params['config']='C:/xampp/apache/conf/openssl.cnf';
        $key=openssl_pkey_new($params);
        Cache::put('admob-pem-v1',[77=>openssl_pkey_get_details($key)['key']],60);
        $url=function($token)use($key){
            $q='ad_network=demo&ad_unit=1234567890&custom_data='.$token.'&reward_amount=1&reward_item=paket&timestamp='.now()->getTimestampMs().'&transaction_id=123456789abcdef0';
            openssl_sign($q,$signature,$key,OPENSSL_ALGO_SHA256);
            return '/api/admob/ssv?'.$q.'&signature='.rtrim(strtr(base64_encode($signature),'+/','-_'),'=').'&key_id=77';
        };
        $link=$url($token);
        $this->getJson(str_replace('amount=1','amount=2',$link))->assertForbidden();
        $food=DB::table('world_players')->value('food');
        $this->getJson($link)->assertOk();
        $this->getJson($link)->assertOk();
        $this->assertEquals($food+20,DB::table('world_players')->value('food'));
        $this->act('view')->assertJsonPath('claimed.supply','admob');
        $this->act('quest',['card'=>'supply'])->assertConflict();
        $second=$this->act('ad',['card'=>'speed'])->assertOk()->json('ticket');
        $this->getJson($url($second))->assertOk();
        $this->act('view')->assertJsonPath('perks.speed',0);
    }

    public function test_quests_construction_festival_and_cosmetics():void
    {
        $this->act('quest',['card'=>'speed'])->assertConflict();
        $s=Estate::newGame(now()->timestamp);
        $s['stock']['wood']=15;
        $s['lastTrip']=now('Europe/Istanbul')->toDateString();
        $s['job']=['site'=>'keep','start'=>now()->timestamp,'end'=>now()->timestamp+51];
        DB::table('world_players')->update(['tokens'=>10,'estate'=>json_encode($s)]);
        $this->postJson('/api/estate',['action'=>'collect','province'=>28,'district'=>1835982,'version'=>0])->assertOk();
        $this->act('quest',['card'=>'power'])->assertJsonPath('perks.power',now()->timestamp+86400);
        $version=$this->act('quest',['card'=>'speed'])->assertOk()->json('version');
        $this->act('build',compact('version'))->assertOk()->assertJsonPath('job',null);
        $this->act('build',compact('version'))->assertConflict();
        $this->postJson('/api/explore',['action'=>'start','code'=>'t0-'.intdiv(now()->timestamp,600)])->assertOk();
        $this->travel(230)->seconds();
        $this->act('quest',['card'=>'supply'])->assertOk()->assertJsonPath('perks.days',1);
        $this->assertEquals(2,DB::table('world_players')->value('chests'));
        $this->act('quest',['card'=>'supply'])->assertConflict();
        $this->act('equip',['style'=>'palace','buy'=>true])->assertOk()->assertJsonPath('tokens',5);
        $this->act('equip',['style'=>'classic'])->assertOk();
        $this->act('equip',['style'=>'palace'])->assertJsonPath('tokens',5);
        $this->act('equip',['style'=>'voyager','buy'=>true])->assertConflict();
        $this->postJson('/api/campaigns',['district_id'=>1835989,'army'=>[2,1,1,1],'commander'=>'Defne','use_bonus'=>false])->assertOk()->assertJsonPath('campaigns.0.board.boost',now()->timestamp+86400-230);
        $this->act('view')->assertJsonPath('perks.power',0);
    }
}

