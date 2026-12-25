<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Estate;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class EstateTest extends TestCase
{
    use RefreshDatabase;
    private function enter():void
    {
        $this->seed();
        $this->actingAs(User::factory()->create())->postJson('/api/start',['district_id'=>1835982])->assertOk();
    }
    private function action(string $action,int $version=0,array $extra=[])
    {
        return $this->postJson('/api/estate',compact('action','version')+['province'=>28]+$extra);
    }
    public function test_build_and_income():void
    {
        $this->enter();
        $this->action('sync')->assertOk()->assertJsonPath('wood',110);
        $this->action('build',0,['site'=>'keep'])->assertOk()->assertJsonPath('gold',240);
        $this->action('build',1,['site'=>'mill'])->assertConflict();
        $this->travel(61)->seconds();
        $this->action('sync')->assertJsonPath('levels.keep',2)->assertJsonPath('job',null);
        $this->action('collect',1)->assertOk()->assertJsonPath('wood',77);
        $this->action('collect',1)->assertConflict();
        $this->action('claim',2,['task'=>'build'])->assertOk()->assertJsonPath('gold',303);
        $this->action('claim',3,['task'=>'build'])->assertConflict();
        $this->action('sync')->assertJsonPath('levels.keep',2);
    }
    public function test_market_delivery_only_after_distance_timer():void
    {
        $this->enter();
        $s=$this->action('sync')->assertOk()->json();
        $offers=collect($s['proposals']);
        $this->assertGreaterThan(1,$offers->pluck('seconds')->unique()->count());
        $o=$offers->first();
        $this->assertSame(20+2*$o['km'],$o['seconds']);
        $input=['offer'=>$o['key'],'seconds'=>0,'gain'=>9999];
        $this->action('trade',0,$input)->assertOk()->assertJsonPath($o['give'],$s[$o['give']]-10)
            ->assertJsonPath($o['take'],$s[$o['take']])->assertJsonPath('trips',0);
        $this->action('trade',1,$input)->assertConflict();
        $this->travel($o['seconds']-1)->seconds();
        $this->action('sync')->assertJsonPath('trips',0)->assertJsonPath($o['take'],$s[$o['take']]);
        $this->travel(1)->seconds();
        for($i=0;$i<2;$i++)$this->action('sync')->assertOk()->assertJsonPath('trips',1)
            ->assertJsonPath($o['take'],$s[$o['take']]+$o['gain'])->assertJsonPath('routes.0.status','delivered');
    }
    public function test_province_does_not_take_unrelated_districts():void
    {
        $this->enter();
        $this->action('crown',0)->assertConflict();
        $this->action('build',0,['site'=>'keep'])->assertOk();
        $this->travel(61)->seconds();
        foreach(Estate::targets(28) as $id){
            DB::table('district_ownership')->insert(['district_id'=>$id,'user_id'=>auth()->id(),'world_id'=>1]);
        }
        $other=User::factory()->create();
        DB::table('district_ownership')->insert(['district_id'=>1835981,'user_id'=>$other->id,'world_id'=>1]);
        $this->action('crown',1)->assertOk()->assertJsonPath('control.mine',true);
        $this->assertDatabaseHas('district_ownership',['district_id'=>1835981,'user_id'=>$other->id]);
        $this->assertDatabaseCount('province_ownership',1);
    }

    public function test_vassal_tribute_accumulates_and_protected_home_does_not_deadlock_province():void
    {
        $this->enter();
        // Initialize main castle clock first, then add a conquered vassal (1835989 % 4 === 1 -> food +2/dk)
        $this->action('sync')->assertOk();
        DB::table('district_ownership')->insert(['world_id'=>1,'user_id'=>auth()->id(),'district_id'=>1835989]);
        $this->travel(65)->seconds();
        $res=$this->action('sync')->assertOk()->json();
        // Base food rate (3) + vassal tribute (+2) = 5 food produced in 1 minute!
        $this->assertSame(5,$res['stock']['food']);
        $this->assertSame(150,$res['capacity']); // 120 base + 30 vassal capacity

        // Verify a protected enemy home inside a province's strategic targets never deadlocks crowning
        $firstUser=\App\Models\User::find(auth()->id());
        $targets=Estate::targets(28);
        $protectedTarget=collect($targets)->first(fn($id)=>$id!==1835982&&$id!==1835989);
        $enemy=User::factory()->create();
        DB::table('starting_locations')->insertOrIgnore(['world_id'=>1,'district_id'=>$protectedTarget]);
        $this->actingAs($enemy)->postJson('/api/start',['district_id'=>$protectedTarget])->assertOk();

        // Original user upgrades keep to Lv.2 and owns all non-exempt targets
        $this->actingAs($firstUser);
        $this->action('build',0,['site'=>'keep'])->assertOk();
        $this->travel(61)->seconds();
        foreach($targets as $id){
            if($id!==$protectedTarget){
                DB::table('district_ownership')->insertOrIgnore(['world_id'=>1,'user_id'=>$firstUser->id,'district_id'=>$id]);
            }
        }
        $this->action('crown',1)->assertOk()->assertJsonPath('control.mine',true);
    }
}
