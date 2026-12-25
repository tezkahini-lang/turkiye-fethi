<?php
namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DivanTest extends TestCase
{
    use RefreshDatabase;
    private function action($action,$version=0,$extra=[])
    {
        return $this->postJson('/api/divan',compact('action','version')+['province'=>28,'district'=>1835982]+$extra);
    }

    public function test_chests_and_heroes():void
    {
        $this->seed();
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
        $this->action('view')->assertOk()->assertJsonCount(1,'district');
        $this->action('open')->assertOk()->assertJsonPath('me.chests',0);
        $this->action('open')->assertConflict();
        $this->action('open',1)->assertConflict();
        $this->action('upgrade',1,['hero'=>'Defne'])->assertOk()->assertJsonPath('me.heroes.Defne',2);
        $this->getJson('/api/campaigns')->assertJsonPath('heroes.Defne',1);
    }

    public function test_rewards_survive_breaks_and_restart_after_seventh_day():void
    {
        $this->seed();
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
        for($i=0;$i<8;$i++){
            $this->action('daily',$i)->assertConflict();
            \Illuminate\Support\Facades\DB::table('world_players')->update(['estate'=>json_encode(['lastTrip'=>now('Europe/Istanbul')->toDateString()])]);
            $this->action('daily',$i)->assertOk()->assertJsonPath('me.chests',2+$i+($i>=6?2:0));
            $this->action('daily',$i+1)->assertConflict();
            $this->travel($i===2?4:1)->days();
        }
    }

    public function test_hero_and_victory_chest():void
    {
        $this->travelTo(now('Europe/Istanbul')->setTime(12,0));
        $this->seed();
        $this->actingAs($u=User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
        $this->action('open')->assertOk();
        $this->action('upgrade',1,['hero'=>'Bora'])->assertOk();
        \Illuminate\Support\Facades\DB::table('exam_attempts')->insert(['world_id'=>1,'user_id'=>$u->id,'district_id'=>1835989,
            'score'=>10,'bonus'=>30,'snapshot'=>'[]','revision'=>1,'updated_at'=>now()]);
        $match=$this->postJson('/api/campaigns',['district_id'=>1835989,'commander'=>'Bora','army'=>[2,1,1,1],'use_bonus'=>true])
            ->assertOk()->assertJsonPath('campaigns.0.hero_bonus',3)->json('campaigns.0.id');
        $this->postJson("/api/campaigns/$match/turn",['turn'=>1,'card'=>0])->assertOk();
        $this->travel(3)->minutes();
        $response=$this->getJson('/api/campaigns')->assertOk();
        $response->assertJsonPath('campaigns.0.status','won');
        $expectedChests=\App\Services\Siege::calendar()['event']===2?2:1;
        $this->action('view')->assertOk()->assertJsonPath('me.chests',$expectedChests)->assertJsonPath('daily.quests',[true,false,true]);
    }

    public function test_alliance_name_guard_blocks_invalid_names():void
    {
        $this->seed();
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
        $this->action('create',0,['name'=>'Klan123'])->assertUnprocessable();
        $this->action('create',0,['name'=>'Xanlık'])->assertUnprocessable();
        $this->action('create',0,['name'=>'Ordu Amk'])->assertUnprocessable();
        $this->action('create',0,['name'=>'Alparslan Ocağı'])->assertOk();
    }

    public function test_governor_and_succession():void
    {
        $this->seed();
        $this->actingAs($a=User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
        $team=$this->action('create',0,['name'=>'Yayla'])->assertOk()->json('me.team');
        $this->actingAs($b=User::factory()->create())->postJson('/api/start',['district_id'=>1835981])->assertOk();
        $this->action('join',0,compact('team'))->assertOk()->assertJsonCount(2,'teams.0.members');
        $this->action('elect',1)->assertOk()->assertJsonPath('governor.user_id',$a->id);
        $this->action('policy',2,['policy'=>'harvest'])->assertForbidden();
        $this->actingAs($a);
        $this->action('policy',1,['policy'=>'harvest'])->assertOk()->assertJsonPath('governor.policy','harvest');
        $this->action('leave',2)->assertOk()->assertJsonPath('teams.0.leader_id',$b->id);
        $this->action('elect',3)->assertConflict();
        $this->travel(8)->days();
        $this->action('elect',3)->assertOk();
        $this->assertDatabaseCount('province_ownership',0);
    }
}
