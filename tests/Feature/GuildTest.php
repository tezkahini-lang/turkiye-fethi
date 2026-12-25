<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Market;
use App\Services\Treaties;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class GuildTest extends TestCase
{
    use RefreshDatabase;

    private function founder($district,$name)
    {
        $this->actingAs($user=User::factory()->create())->postJson('/api/start',['district_id'=>$district])->assertOk();
        $team=$this->postJson('/api/divan',['action'=>'create','version'=>0,'province'=>28,'name'=>$name])->assertOk()->json('me.team');
        return [$user,$team];
    }

    private function guild($action,$extra=[])
    {
        return $this->postJson('/api/guild',compact('action')+$extra);
    }

    public function test_banner_scores_and_claims():void
    {
        $this->seed();
        $this->travelTo(now()->setTime(12,0));
        $this->founder(1835982,'Lale');
        $run=$this->guild('start')->assertOk()->json('run');
        $this->guild('start')->assertConflict();
        for($i=0;$i<25;$i++){
            $this->travel(350)->milliseconds();
            $payload=['target'=>$run['target'],'score'=>$i,'run'=>$run['id']];
            $run=$this->guild('hit',$payload)->assertOk()->assertJsonPath('run.score',$i+1)->json('run');
            if(!$i)$this->guild('hit',$payload)->assertJsonPath('run.score',1);
        }
        $this->travel(16)->seconds();
        $this->guild('hit',$payload)->assertConflict();
        foreach(['group','solo'] as $prize){
            $this->guild('claim',compact('prize'))->assertOk();
            $this->guild('claim',compact('prize'))->assertConflict();
        }
        $this->assertEquals(4,DB::table('world_players')->value('chests'));
        foreach([1,0] as $left){
            $this->guild('start')->assertJsonPath('left',$left);
            $this->travel(16)->seconds();
        }
        $this->guild('start')->assertConflict();
        $this->travel(7)->days();
        $this->guild('claim',['prize'=>'rank'])->assertOk()->assertJsonPath('last',1)->assertJsonPath('left',3);
        $this->assertEquals(8,DB::table('world_players')->value('chests'));
    }

    public function test_treaties_and_hall():void
    {
        $this->seed();
        [$a,$one]=$this->founder(1835982,'Lale');
        [$b,$two]=$this->founder(1835981,'Çınar');
        $level=['team'=>$two,'level'=>1];
        $this->guild('raise',$level)->assertConflict();
        DB::table('alliances')->where('id',$two)->update(['contributions'=>3]);
        $this->guild('raise',$level)->assertOk()->assertJsonPath('team.hall',2);
        $this->guild('raise',$level)->assertConflict();
        $base=Market::offers(1835982,1)[0]['gain'];
        foreach(['trade','peace'] as $kind){
            $offer=['kind'=>$kind,'team'=>$one,'other'=>$two];
            $this->actingAs($a);
            $pact=collect($this->guild('offer',$offer)->assertOk()->json('pacts'))->firstWhere('kind',$kind)['id'];
            $this->guild('offer',$offer)->assertConflict();
            $this->guild('accept',['pact'=>$pact,'team'=>$one])->assertForbidden();
            $this->actingAs($b);
            $this->guild('accept',['pact'=>$pact,'team'=>$two])->assertOk();
        }
        $this->assertTrue(Treaties::peace($two,$one));
        $this->assertEquals($base+5,Market::offers(1835982,1,$one)[0]['gain']);
        $this->travel(49)->hours();
        $this->assertFalse(Treaties::peace($two,$one));
        $this->assertEquals($base,Market::offers(1835982,1,$one)[0]['gain']);
    }
}
