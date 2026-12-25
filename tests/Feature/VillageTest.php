<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Estate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class VillageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
    }

    private function act(string $action,int $version=0,array $extra=[])
    {
        return $this->postJson('/api/estate',compact('action','version')+['province'=>28]+$extra);
    }

    public function test_existing_village_and_growth():void
    {
        $s=Estate::newGame(now()->timestamp);
        foreach(Estate::NEW_SITES as $key)unset($s['levels'][$key]);
        DB::table('world_players')->update(['estate'=>json_encode($s)]);
        $this->act('sync')->assertJsonPath('population',18)->assertJsonPath('levels.mine',0);
        foreach(Estate::NEW_SITES as $i=>$site){
            $this->act('build',$i,compact('site'))->assertOk()->assertJsonPath('levels.'.$site,0);
            $this->travel(26)->seconds();
            $this->act('sync')->assertOk()->assertJsonPath('levels.'.$site,1);
        }
        $this->act('sync')->assertJsonPath('population',34)->assertJsonPath('capacity',200)
            ->assertJsonPath('rates.food',6)->assertJsonPath('rates.stone',6)->assertJsonPath('rates.wood',4);
        $this->assertSame(1,Estate::defence(DB::table('world_players')->value('estate')));
        $this->act('fair',5)->assertOk()->assertJsonPath('fair.done',true);
        $this->act('fair',6)->assertConflict();
        $this->travel(1)->days();
        $this->act('sync')->assertJsonPath('fair.done',false);
        $this->assertDatabaseHas('world_players',['chests'=>2,'tokens'=>2]);
    }

    public function test_shared_donation_cost_and_insufficient_supplies():void
    {
        $this->postJson('/api/divan',['action'=>'create','version'=>0,'province'=>28,'name'=>'Sedir'])->assertOk()
            ->assertJsonPath('wallet.wood',60)->assertJsonPath('wallet.gold',180);
        foreach([1,2,3] as $v)$this->postJson('/api/divan',['action'=>'donate','version'=>$v,'province'=>28])->assertOk()
            ->assertJsonPath('teams.0.contributions',$v);
        $this->postJson('/api/divan',['action'=>'donate','version'=>4,'province'=>28])->assertConflict();
        $this->act('build',4,['site'=>'house'])->assertConflict();
        $this->act('sync')->assertJsonPath('wood',0)->assertJsonPath('gold',30)->assertJsonPath('job',null);
        $this->assertDatabaseHas('alliances',['contributions'=>3]);
    }
}
