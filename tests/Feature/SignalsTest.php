<?php
namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SignalsTest extends TestCase
{
    use RefreshDatabase;

    private array $users;
    private int $team;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        foreach([1835982,1835981,1835991] as $i=>$district){
            $this->actingAs($this->users[$i]=User::factory()->create())->postJson('/api/start',['district_id'=>$district])->assertOk();
        }
        $this->team=$this->actingAs($this->users[1])->postJson('/api/divan',['action'=>'create','name'=>'Çağrı','province'=>28,'version'=>0])->assertOk()->json('me.team');
        $this->actingAs($this->users[2])->postJson('/api/divan',['action'=>'join','team'=>$this->team,'province'=>28,'version'=>0])->assertOk();
    }

    private function inbox(int $person,string $action='sync',array $args=[])
    {
        return $this->actingAs($this->users[$person])->postJson('/api/signals',$args+['action'=>$action,'team'=>$this->team]);
    }

    public function test_only_current_members_get_chat_and_own_unread_counts():void
    {
        $this->inbox(0,'post',['text'=>'Merhaba'])->assertForbidden();
        $this->inbox(1,'post',['text'=>str_repeat('a',241)])->assertUnprocessable();
        $sent=$this->inbox(1,'post',['text'=>'  Kale hazır! '])->assertOk()->assertJsonPath('unreadChat',0)->json('chat.0.id');
        $this->inbox(1,'post',['text'=>'Aynı anda'])->assertConflict();
        $this->inbox(0)->assertJsonCount(0,'chat');
        $this->inbox(2)->assertJsonPath('chat.0.body','Kale hazır!')->assertJsonPath('unreadChat',1);
        $this->inbox(2,'read',['channel'=>'chat','cursor'=>$sent])->assertJsonPath('unreadChat',0);
        $this->postJson('/api/divan',['action'=>'leave','version'=>1,'province'=>28])->assertOk();
        $this->inbox(2)->assertJsonCount(0,'chat');
        $this->inbox(2,'post',['text'=>'Kapalı'])->assertForbidden();
    }

    public function test_defence_call_support_and_outcome_are_delivered_once():void
    {
        DB::table('district_ownership')->insert(['world_id'=>1,'district_id'=>1835989,'user_id'=>$this->users[1]->id]);
        $c=$this->actingAs($this->users[0])->postJson('/api/campaigns',['district_id'=>1835989,'army'=>[1,0,0,0],
            'commander'=>'Defne','use_bonus'=>false])->assertOk()->json('campaigns.0');
        $this->inbox(0)->assertJsonPath('alerts.0.kind','attack');
        $this->inbox(1)->assertJsonPath('alerts.0.kind','defend')->assertJsonPath('alerts.0.war.district_id',1835989);
        $alert=$this->inbox(2)->assertJsonPath('alerts.0.kind','defend')->assertJsonPath('unreadAlerts',1)->json('alerts.0.id');
        $this->inbox(0,'read',['cursor'=>$alert,'channel'=>'alerts'])->assertForbidden();
        $this->inbox(2,'read',['cursor'=>$alert,'channel'=>'alerts'])->assertJsonPath('unreadAlerts',0);
        $this->postJson('/api/campaigns/'.$c['id'].'/reinforce',['army'=>[1,0,0,0]])->assertOk();
        $this->inbox(1)->assertJsonPath('alerts.0.kind','support');
        $this->inbox(0)->assertJsonCount(1,'alerts');
        $this->travelTo(now()->setTimestamp($c['war_end']));
        $this->inbox(2)->assertJsonPath('alerts.0.kind','victory')->assertJsonPath('rally.mine',true);
        $this->inbox(0)->assertJsonPath('alerts.0.kind','defeat');
        $this->inbox(1)->assertJsonCount(3,'alerts')->assertJsonPath('alerts.2.war.status','lost');
    }

    public function test_team_goal_requires_distinct_contributors_and_claim_is_daily():void
    {
        foreach([1,2] as $i){
            $this->actingAs($this->users[$i])->postJson('/api/divan',['action'=>'donate','province'=>28,'version'=>1])->assertOk();
            if($i===1)$this->inbox($i,'claim')->assertConflict();
        }
        $this->inbox(0,'claim')->assertForbidden();
        $this->inbox(1,'claim')->assertOk()->assertJsonPath('rally.claimed',true);
        $this->inbox(1,'claim')->assertConflict();
        $this->inbox(2,'claim')->assertOk();
        $this->assertDatabaseHas('world_players',['user_id'=>$this->users[1]->id,'tokens'=>2,'chests'=>2]);
        $this->travel(1)->days();
        $this->inbox(2)->assertJsonPath('rally.count',0)->assertJsonPath('rally.claimed',false);
    }
}
