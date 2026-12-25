<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Market;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TrafficTest extends TestCase
{
    use RefreshDatabase;
    private User $sender;
    private User $friend;
    private User $other;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        foreach(['sender'=>1835982,'friend'=>1835981,'other'=>1835991] as $name=>$id){
            $this->actingAs($this->$name=User::factory()->create())->postJson('/api/start',['district_id'=>$id])->assertOk();
        }
        $team=$this->actingAs($this->sender)->postJson('/api/divan',['action'=>'create','province'=>28,'version'=>0,'name'=>'Çınar'])->assertOk()->json('me.team');
        $this->actingAs($this->friend)->postJson('/api/divan',['action'=>'join','province'=>28,'version'=>0,'team'=>$team])->assertOk();
    }

    private function send(int $destination=1835981)
    {
        $v=$this->actingAs($this->sender)->postJson('/api/estate',['action'=>'sync','province'=>28])->json('version');
        return $this->postJson('/api/estate',['action'=>'send','province'=>28,'version'=>$v,'destination'=>$destination,
            'express'=>false,'goods'=>['gold'=>40,'food'=>0,'wood'=>10,'stone'=>0],'soldiers'=>[1,0,0,0]]);
    }

    public function test_aid_raid_and_timed_arrival():void
    {
        $this->send(1835991)->assertConflict();
        $id=$this->send()->assertOk()->json('routes.0.id');
        $url="/api/traffic/$id/raid";
        $this->postJson($url)->assertForbidden();
        $this->actingAs($this->friend)->getJson('/api/traffic')->assertOk()->assertJsonPath('routes.0.relation','incoming');
        $this->postJson($url)->assertForbidden();
        $this->actingAs($this->other)->postJson($url)->assertOk()->assertJsonPath('loot.gold',4);
        $this->postJson($url)->assertConflict();
        $this->travel(Market::journey(1835982,1835981)['seconds']-1)->seconds();
        $this->actingAs($this->friend)->getJson('/api/campaigns')->assertJsonPath('army.stock.0',2)->assertJsonPath('gold',300);
        $this->travel(1)->seconds();
        $this->getJson('/api/traffic')->assertJsonCount(0,'routes');
        $this->getJson('/api/campaigns')->assertJsonPath('army.stock.0',3)->assertJsonPath('gold',336);
        $this->assertDatabaseHas('world_players',['user_id'=>$this->sender->id,'tokens'=>1]);
        $this->actingAs($this->other)->postJson($url)->assertConflict();
    }

    public function test_alliance_break_returns_supplies():void
    {
        $this->send()->assertOk();
        $this->actingAs($this->friend)->postJson('/api/divan',['action'=>'leave','province'=>28,'version'=>1])->assertOk();
        $this->travel(20)->minutes();
        $this->actingAs($this->sender)->getJson('/api/campaigns')->assertJsonPath('army.stock.0',2);
        $this->assertDatabaseHas('caravans',['status'=>'returned']);
    }
}
