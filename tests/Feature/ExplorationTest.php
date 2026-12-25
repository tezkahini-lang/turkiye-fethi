<?php
namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ExplorationTest extends TestCase
{
    use RefreshDatabase;

    private function begin()
    {
        $this->seed();
        $this->travelTo(now('Europe/Istanbul')->setTime(12,0)->utc());
        $this->actingAs($u=User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
        return $u;
    }

    private function explore($action='view',$extra=[])
    {
        return $this->postJson('/api/explore',compact('action')+$extra);
    }

    public function test_timed_treasure_and_night_bonus():void
    {
        $this->begin();
        $d=$this->explore()->assertOk()->assertJsonCount(6,'options')->json();
        $o=$d['options'][2];
        $code=$o['code'];
        $this->explore('start',['code'=>'unknown'])->assertConflict();
        $r=$this->explore('start',compact('code'))->assertOk()->assertJsonPath('food',$d['food']-14)->json('trip');
        $trip=$r['id'];
        $this->assertEquals($d['now']+$o['seconds'],$r['arrival']);
        $this->explore('start',['code'=>$d['options'][0]['code']])->assertConflict();
        $this->explore('collect',compact('trip'))->assertConflict();
        $this->travel($o['seconds'])->seconds();
        $this->explore()->assertJsonPath('event.mine',15);
        $this->explore('collect',compact('trip'))->assertOk()->assertJsonPath('trip',null);
        $this->assertEquals(2,DB::table('world_players')->value('chests'));
        $this->explore('collect',compact('trip'))->assertConflict();
        $this->explore('start',compact('code'))->assertConflict();
        $this->travel(800)->seconds();
        $this->explore()->assertJsonPath('options.2.gold',$o['gold']+8);
    }

    public function test_race_denies_house_points_and_expires():void
    {
        $this->begin();
        $d=$this->explore()->assertOk()->json();
        $o=$d['options'][3];
        $this->assertGreaterThan(0,\App\Services\Strategy::distanceKm(1835982,6));
        $this->explore('start',['code'=>$o['code']])->assertOk();
        $this->travel(239)->seconds();
        $this->explore('collect',['trip'=>DB::table('expeditions')->value('id')])->assertOk();
        $this->travel(60)->seconds();
        $this->explore('start',['code'=>$d['options'][4]['code']])->assertConflict();
        $this->travel(61)->seconds();
        $this->explore()->assertOk()->assertJsonPath('event.scores.0.points',0)->assertJsonPath('event.scores.2.points',4)
            ->assertJsonPath('options.3.origin',$o['destination']);
    }

    public function test_shared_festival_prize_requires_participation_and_can_only_be_collected_once():void
    {
        $user=$this->begin();
        $d=$this->explore()->assertOk()->json();
        $festival=$d['event']['festival'];
        $this->explore('claim',compact('festival'))->assertConflict();
        DB::table('expeditions')->insert(['user_id'=>$user->id,'code'=>'t1-test','festival'=>$festival,'points'=>241,
            'sent'=>$d['now'],'arrival'=>$d['now']+10,'origin'=>1835982,'destination'=>6,'gold'=>1,'chests'=>0,'collected'=>true]);
        $this->travel(6)->hours();
        $this->explore()->assertJsonPath('event.points',0)->assertJsonPath('previous.prize',4);
        $this->explore('claim',compact('festival'))->assertOk();
        $this->explore('claim',compact('festival'))->assertConflict();
        $this->assertEquals(5,DB::table('world_players')->value('chests'));
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835981])->assertOk();
        $this->explore('claim',compact('festival'))->assertConflict();
    }
}


