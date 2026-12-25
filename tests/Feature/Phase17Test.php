<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\DevicePush;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\{DB,Storage};
use Minishlink\WebPush\WebPush;
use Tests\TestCase;

class Phase17Test extends TestCase
{
    use RefreshDatabase;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
    }

    public function test_distinct_weekly_districts_and_claim_limit():void
    {
        $row=['world_id'=>1,'user_id'=>auth()->id(),'status'=>'won','units'=>4,'commander'=>'Defne','bonus'=>0,
            'goal'=>100,'board'=>'{}','turns'=>'[]','updated_at'=>now()];
        foreach([1835981,1835981,1835989] as $id)DB::table('campaigns')->insert($row+['district_id'=>$id]);
        $claim=['action'=>'breach','version'=>0];
        $this->postJson('/api/barracks',$claim)->assertConflict();
        DB::table('campaigns')->insert($row+['district_id'=>1835991]);
        $this->postJson('/api/barracks',$claim)->assertOk()->assertJsonPath('breach.count',3)->assertJsonPath('breach.claimed',true);
        $claim['version']=1;
        $this->postJson('/api/barracks',$claim)->assertConflict();
        $this->assertEquals(3,DB::table('world_players')->value('chests'));
        $this->travel(7)->days();
        $this->getJson('/api/campaigns')->assertJsonPath('breach.count',0)->assertJsonPath('breach.claimed',false);
    }

    public function test_alert_clock_distinguishes_arrival_from_timeout():void
    {
        $war=$this->postJson('/api/campaigns',['district_id'=>1835989,'army'=>[1,0,0,0],'commander'=>'Defne','use_bonus'=>false])->assertOk()->json('campaigns.0');
        $this->travelTo(now()->setTimestamp($war['war_start']-1));
        $r=$this->postJson('/api/signals',['action'=>'sync'])->assertOk()->json();
        $this->assertSame(1,$r['alerts'][0]['war']['war_start']-intdiv($r['serverMs'],1000));
        $this->travel(1)->seconds();
        $r=$this->postJson('/api/signals',['action'=>'sync'])->assertOk()->json();
        $this->assertSame(60,$r['alerts'][0]['war']['war_end']-intdiv($r['serverMs'],1000));
        $this->travel(60)->seconds();
        $this->postJson('/api/signals',['action'=>'sync'])->assertJsonPath('alerts.0.war.status','lost');
    }

    public function test_device_subscription_delivery_expiry_and_logout():void
    {
        Storage::fake('local')->put('vapid.json',json_encode(['publicKey'=>'sample']));
        $keys=['auth'=>str_repeat('a',22),'p256dh'=>str_repeat('b',87)];
        $endpoint='https://fcm.googleapis.com/fcm/send/sample';
        $this->postJson('/api/push',['action'=>'enable','endpoint'=>'https://untrusted.invalid/path','keys'=>$keys])->assertUnprocessable();
        $enable=['action'=>'enable','endpoint'=>$endpoint,'keys'=>$keys];
        $this->postJson('/api/push',$enable)->assertOk()->assertJsonPath('enabled',true);
        $this->postJson('/api/push',$enable)->assertOk();
        $this->assertDatabaseCount('push_devices',1);
        $this->postJson('/api/push',['action'=>'disable','endpoint'=>$endpoint])->assertJsonPath('enabled',false);
        $this->assertDatabaseCount('push_devices',0);
        $this->postJson('/api/push',$enable)->assertOk();
        DB::table('signals')->insert(['world_id'=>1,'recipient'=>auth()->id(),'kind'=>'realm','sent'=>now()->timestamp-91,'body'=>'Test']);
        $push=\Mockery::mock(WebPush::class);
        $push->shouldNotReceive('sendOneNotification');
        DevicePush::process($push);
        $this->assertEquals(DB::table('signals')->max('id'),DB::table('push_devices')->value('cursor'));
        $this->postJson('/api/logout')->assertNoContent();
        $this->assertDatabaseCount('push_devices',0);
    }
}
