<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Estate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RealmTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        $this->travelTo(now()->setTime(12,0));
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
    }

    private function realm($action='view',$args=[])
    {
        return $this->postJson('/api/realm',compact('action')+$args);
    }

    public function test_new_frontiers_siege_and_weather():void
    {
        $this->realm()->assertOk()->assertJsonCount(6,'lands')->assertJsonPath('sky',0);
        $this->travel(120)->seconds();
        $this->realm()->assertOk()->assertJsonPath('raid.score',0);
        $this->travel(90)->seconds();
        $this->realm()->assertOk()->assertJsonPath('report.won',false)->assertJsonCount(7,'lands');
        $this->realm('challenge')->assertConflict();
        $this->travel(690)->seconds();
        $this->realm()->assertOk()->assertJsonPath('sky',1)->assertJsonCount(10,'lands');
        $this->realm()->assertJsonCount(10,'lands');
        $this->assertDatabaseMissing('house_lands',['district_id'=>1835982]);
        $this->assertDatabaseHas('district_ownership',['district_id'=>1835982]);
    }

    public function test_guard_once_per_wave_unlock_and_command_legend():void
    {
        $hero=['hero'=>'Alaz'];
        $this->realm('recruit',$hero)->assertConflict();
        $raid=$this->realm('challenge')->assertOk()->json('raid');
        $start=$raid['start'];
        for($wave=0;$wave<6;$wave++){
            $sign=$raid['signs'][$wave];
            $this->realm('guard',compact('start','sign','wave'))->assertOk()->assertJsonPath('raid.score',$wave+1);
            $this->realm('guard',compact('start','sign','wave'))->assertConflict();
            $this->travel(15)->seconds();
        }
        $this->realm()->assertOk()->assertJsonPath('report.won',true)->assertJsonPath('seals',1);
        $this->realm()->assertJsonPath('seals',1);
        $this->realm('recruit',$hero)->assertOk()->assertJsonPath('seals',0)->assertJsonPath('heroes.0','Alaz');
        $this->realm('recruit',$hero)->assertConflict();
        DB::table('house_lands')->insert(['district_id'=>1835989,'house'=>0,'since'=>now()->timestamp]);
        $this->postJson('/api/campaigns',['commander'=>'Alaz','district_id'=>1835989,'army'=>[2,1,1,1],'use_bonus'=>false])
            ->assertOk()->assertJsonPath('campaigns.0.hero_bonus',22)->assertJsonPath('campaigns.0.board.house',0);
    }

    public function test_empire_cost_and_tribute():void
    {
        $name=['name'=>'Ay Hanlığı'];
        $this->realm('found',$name)->assertConflict();
        $s=Estate::newGame(now()->timestamp);
        $s['levels']['keep']=2;
        DB::table('world_players')->update(['gold'=>500,'food'=>200,'estate'=>json_encode($s),'dynasty'=>json_encode(['wins'=>2])]);
        foreach(DB::table('districts')->where('province_id',28)->where('id','!=',1835982)->limit(4)->pluck('id') as $district){
            DB::table('district_ownership')->insert(['user_id'=>auth()->id(),'world_id'=>1,'district_id'=>$district]);
        }
        $this->realm('found',$name)->assertOk()->assertJsonPath('empire',$name['name'])->assertJsonPath('wallet.gold',250)->assertJsonPath('wallet.wood',30);
        $this->realm('found',$name)->assertConflict();
        $this->realm('tribute')->assertOk()->assertJsonPath('wallet.gold',315);
        $this->realm('tribute')->assertConflict();
    }
}
