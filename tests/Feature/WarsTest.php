<?php
namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class WarsTest extends TestCase
{
    use RefreshDatabase;
    private array $users=[];
    private int $target=1835989;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        DB::table('starting_locations')->insert(['world_id'=>1,'district_id'=>1835992]);
        foreach([1835982,1835981,1835991,1835992,1826260] as $i=>$home){
            $this->actingAs($this->users[$i]=User::factory()->create())->postJson('/api/start',['district_id'=>$home])->assertOk();
        }
        foreach([0,2] as $i){
            $id=$this->actingAs($this->users[$i])->postJson('/api/divan',['province'=>28,'action'=>'create','version'=>0,'name'=>$i?'Bozok':'Kayı'])->assertOk()->json('me.team');
            $this->actingAs($this->users[$i+1])->postJson('/api/divan',['province'=>28,'action'=>'join','version'=>0,'team'=>$id])->assertOk();
        }
        DB::table('district_ownership')->insert(['world_id'=>1,'user_id'=>$this->users[2]->id,'district_id'=>$this->target]);
    }

    private function startWar(array $army):array
    {
        return $this->actingAs($this->users[0])->postJson('/api/campaigns',[
            'army'=>$army,'district_id'=>$this->target,'commander'=>'Defne','use_bonus'=>false
        ])->assertOk()->json('campaigns.0');
    }

    public function test_both_alliances_march_and_resolve_once():void
    {
        $c=$this->startWar([2,1,1,1]);
        $path='/api/campaigns/'.$c['id'].'/reinforce';
        $this->assertGreaterThanOrEqual(1000,$c['goal']);
        $this->actingAs($this->users[4])->postJson($path,['army'=>[1,0,0,0]])->assertForbidden();
        $this->actingAs($this->users[1])->postJson($path,['army'=>[2,1,1,1]])->assertOk()->assertJsonPath('wars.0.joined',true)->assertJsonPath('army.stock',[0,0,0,0]);
        $this->postJson($path,['army'=>[1,0,0,0]])->assertConflict();
        $this->actingAs($this->users[3])->postJson($path,['army'=>[1,0,0,0]])->assertOk()->assertJsonPath('wars.0.role','defend');
        $this->getJson('/api/traffic')->assertOk()->assertJsonCount(3,'routes');
        $this->actingAs($this->users[0])->getJson('/api/campaigns')->assertJsonCount(5,'campaigns.0.board.soldiers');
        $this->travelTo(now()->setTimestamp($c['war_start']+20));
        $this->getJson('/api/campaigns')->assertJsonCount(10,'campaigns.0.board.soldiers')
            ->assertJsonPath('campaigns.0.board.support.1.arrived',true)->assertJsonCount(2,'campaigns.0.turns');
        $this->travelTo(now()->setTimestamp($c['war_end']-1));
        $this->assertDatabaseHas('district_ownership',['district_id'=>$this->target,'user_id'=>$this->users[2]->id]);
        // Castle falls before war_end: war immediately resolves as won and resolves only once
        for($i=0;$i<2;$i++)$this->getJson('/api/campaigns')->assertJsonPath('campaigns.0.status','won')->assertJsonPath('campaigns.0.board.hp.0',0)->assertJsonPath('wins',1);
        $this->assertDatabaseHas('world_players',['user_id'=>$this->users[1]->id,'chests'=>2]);
        $this->actingAs($this->users[3])->getJson('/api/campaigns')->assertJsonPath('army.stock',[2,1,1,1]);
        $this->assertDatabaseHas('district_ownership',['district_id'=>$this->target,'user_id'=>$this->users[0]->id]);
    }

    public function test_standard_is_single_use_and_dawn_is_limited_to_one_wave():void
    {
        $c=$this->startWar([2,1,1,1]);
        $url='/api/campaigns/'.$c['id'].'/turn';
        $this->postJson($url,['turn'=>1,'card'=>0,'standard'=>'dawn'])->assertConflict();
        $this->travelTo(now()->setTimestamp($c['war_start']+10));
        $this->postJson($url,['turn'=>2,'card'=>0,'standard'=>'dawn'])->assertOk()
            ->assertJsonPath('campaigns.0.board.standard.wave',2);
        $this->postJson($url,['turn'=>2,'card'=>0,'standard'=>'spring'])->assertConflict();
        $this->travelTo(now()->setTimestamp($c['war_start']+20));
        $result=$this->getJson('/api/campaigns')->assertOk()->json('campaigns.0');
        $this->assertEquals($c['board']['power'],$result['board']['power']);
        $this->assertNotEmpty($result['turns'][1]['frames']);
        $this->assertEquals('dawn',$result['turns'][1]['before']['standard']['name']);
    }

    public function test_spring_standard_grants_a_daily_bonus_once():void
    {
        $c=$this->startWar([2,1,1,1]);
        $this->travelTo(now()->setTimestamp($c['war_start']+10));
        $this->postJson('/api/campaigns/'.$c['id'].'/turn',['turn'=>2,'card'=>0,'standard'=>'spring'])->assertOk();
        $row=DB::table('campaigns')->where('id',$c['id']);
        $board=json_decode($row->value('board'),true);
        $board['hp']=[1,0,0];
        $board['fence']=0;
        foreach($board['soldiers'] as &$unit){
            $unit['x']=90;
            $unit['hp']=20;
        }
        unset($unit);
        $row->update(['board'=>json_encode($board)]);
        $this->travelTo(now()->setTimestamp($c['war_start']+20));
        $result=$this->getJson('/api/campaigns')->assertOk()->assertJsonPath('campaigns.0.board.standardPrize',true)->json('campaigns.0');
        $this->assertContains(55,array_column($result['turns'][1]['frames'][0]['soldiers'],'hp'));
        $this->assertSame(2+(int)(\App\Services\Siege::calendar()['event']===2),$result['board']['spoils']['chests']);
        $count=DB::table('world_players')->where('user_id',auth()->id())->value('chests');
        $this->getJson('/api/campaigns')->assertOk();
        $this->assertEquals($count,DB::table('world_players')->where('user_id',auth()->id())->value('chests'));
    }

    public function test_timeout_awards_defence_and_rejects_late_support():void
    {
        $c=$this->startWar([1,0,0,0]);
        $path='/api/campaigns/'.$c['id'].'/reinforce';
        $this->actingAs($this->users[3])->postJson($path,['army'=>[0,1,0,0]])->assertOk();
        $this->travelTo(now()->setTimestamp($c['war_end']-1));
        $this->actingAs($this->users[1])->postJson($path,['army'=>[1,0,0,0]])->assertConflict();
        // When all attacking soldiers die before war_end (with no attack support en route), war immediately ends as lost
        $this->actingAs($this->users[0])->getJson('/api/campaigns')->assertJsonPath('campaigns.0.status','lost');
        $this->assertDatabaseHas('world_players',['user_id'=>$this->users[3]->id,'chests'=>2]);
        $this->assertDatabaseHas('district_ownership',['district_id'=>$this->target,'user_id'=>$this->users[2]->id]);
    }
}

