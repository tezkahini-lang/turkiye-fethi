<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Siege;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SiegeTest extends TestCase
{
    use RefreshDatabase;
    private User $user;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        $this->actingAs($this->user=User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
    }

    private function launch(array $extra=[])
    {
        return $this->postJson('/api/campaigns',$extra+['district_id'=>1835989,'commander'=>'Defne','army'=>[2,1,1,1],'use_bonus'=>false]);
    }

    private function action($action,$version,$extra=[])
    {
        return $this->postJson('/api/barracks',compact('action','version')+$extra);
    }

    public function test_exam_optional_orders_and_league():void
    {
        $this->launch(['army'=>[8,0,0,0]])->assertConflict();
        $this->launch(['commander'=>'Ayça'])->assertForbidden();
        $this->launch(['use_bonus'=>true])->assertConflict();
        $id=$this->launch()->assertOk()->assertJsonPath('campaigns.0.bonus',0)->assertJsonPath('army.stock',[0,0,0,0])->json('campaigns.0.id');
        $this->launch()->assertConflict();
        $path="/api/campaigns/$id/turn";
        $this->postJson($path,['card'=>5,'turn'=>1])->assertUnprocessable();
        $this->postJson($path,['card'=>1,'turn'=>1])->assertOk()->assertJsonCount(0,'campaigns.0.turns');
        $war=DB::table('campaigns')->find($id);
        $this->assertSame(60,$war->war_end-$war->war_start);
        // When the castle falls before war_end, the siege immediately concludes as won without waiting for the timer
        $this->travelTo(now()->setTimestamp($war->war_end-1));
        $response=$this->getJson('/api/campaigns')->assertOk()
            ->assertJsonPath('campaigns.0.status','won')
            ->assertJsonPath('campaigns.0.board.hp.0',0)
            ->assertJsonPath('league.mine',30);
        $this->assertLessThanOrEqual(5,count($response->json('campaigns.0.turns')));
        $this->assertDatabaseHas('district_ownership',['district_id'=>1835989,'user_id'=>$this->user->id]);
        $this->assertDatabaseCount('exam_attempts',0);
        $this->travel(15)->days();
        $this->getJson('/api/campaigns')->assertJsonPath('league.mine',0);
    }

    public function test_training_daily_and_rare():void
    {
        $type=$this->getJson('/api/campaigns')->json('mission.type');
        $this->action('claim',0)->assertConflict();
        $this->action('train',0,compact('type'))->assertOk()->assertJsonPath('mission.ready',true);
        $this->action('train',0,compact('type'))->assertConflict();
        $this->action('claim',1)->assertOk();
        $this->action('claim',2)->assertConflict();
        $this->assertDatabaseHas('world_players',['chests'=>2]);
        DB::table('world_players')->update(['tokens'=>6]);
        $this->action('unlock',2,['hero'=>'Ayça'])->assertOk()->assertJsonPath('tokens',0);
        $this->launch(['commander'=>'Ayça'])->assertOk();
        $this->travel(1)->days();
        $this->getJson('/api/campaigns')->assertJsonPath('mission.ready',false)->assertJsonPath('mission.claimed',false);
    }

    public function test_ally_protection_and_change_of_owner():void
    {
        $team=$this->postJson('/api/divan',['action'=>'create','name'=>'Lale','province'=>28,'version'=>0])->assertOk()->json('me.team');
        $other=User::factory()->create();
        $this->actingAs($other)->postJson('/api/start',['district_id'=>1835981])->assertOk();
        $this->postJson('/api/divan',['action'=>'join','team'=>$team,'province'=>28,'version'=>0])->assertOk();
        DB::table('district_ownership')->insert(['world_id'=>1,'district_id'=>1835989,'user_id'=>$other->id]);
        $this->actingAs($this->user);
        $this->launch()->assertForbidden();
        $this->launch(['district_id'=>1835981])->assertForbidden();
        DB::table('world_players')->where('user_id',$other->id)->update(['alliance_id'=>null]);
        $id=$this->launch()->assertOk()->json('campaigns.0.id');
        DB::table('district_ownership')->where('district_id',1835989)->delete();
        $this->getJson('/api/campaigns')->assertOk()->assertJsonPath('army.stock',[2,1,1,1])->assertJsonPath('campaigns.0.status','cancelled');
    }

    public function test_league_prizes_once():void
    {
        $this->postJson('/api/divan',['action'=>'create','name'=>'Lale','province'=>28,'version'=>0])->assertOk();
        $this->action('team',0)->assertConflict();
        $this->launch()->assertOk();
        DB::table('campaigns')->update(['status'=>'won','league_points'=>90]);
        $this->action('league',1)->assertOk();
        $this->action('team',2)->assertOk();
        $this->action('team',3)->assertConflict();
        $this->action('league',3)->assertConflict();
        $this->assertDatabaseHas('world_players',['chests'=>6]);
    }

    public function test_foundry_upgrade_cap():void
    {
        DB::table('world_players')->update(['tokens'=>20]);
        $this->action('foundry',0)->assertOk()->assertJsonPath('types.3.hp',100);
        $this->action('foundry',1)->assertOk()->assertJsonPath('types.3.hit',34)->assertJsonPath('tokens',8);
        $this->action('foundry',2)->assertConflict();
    }

    public function test_bonus_changes_outcome():void
    {
        foreach([0=>'lost',30=>'won'] as $power=>$expected){
            $b=Siege::start([2,1,1,1],0,false,$power);
            for($r=0;$r<3;$r++){
                [$b,,$status]=Siege::wave($b,0,$r,'Defne');
                if($status!=='active')break;
            }
            $this->assertSame($expected,$status);
        }
    }

    public function test_province_center_overwhelms_premature_attack():void
    {
        // Giresun Merkez (1835986) has outer fence + heavy garrison when attacked prematurely
        $id=$this->launch(['district_id'=>1835986])->assertOk()->json('campaigns.0.id');
        $this->postJson("/api/campaigns/$id/turn",['turn'=>1,'card'=>0])->assertOk();
        $this->travel(10)->minutes();
        $response=$this->getJson('/api/campaigns')->assertOk();
        $response->assertJsonPath('campaigns.0.status','lost');
        $this->assertDatabaseMissing('district_ownership',['district_id'=>1835986,'user_id'=>$this->user->id]);
    }

    public function test_proximity_bonus_and_daily_relocation_timer():void
    {
        $near=\App\Services\Strategy::proximity(1835982,1835989);
        $this->assertGreaterThan(0,$near['bonus']);
        $far=\App\Services\Strategy::proximity(1835982,1747177);
        $this->assertLessThanOrEqual($near['bonus'],$far['bonus']);
        $est=\App\Services\Strategy::relocateEstimate(1835982,1835989);
        $this->assertGreaterThanOrEqual(60,$est['seconds']);
    }
}
