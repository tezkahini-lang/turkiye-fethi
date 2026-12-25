<?php
namespace Tests\Feature;

use App\Models\User;
use App\Services\Caravans;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CaravansTest extends TestCase
{
    use RefreshDatabase;

    const HOME=1835982, A=1835986, B=1835989;
    private User $user;
    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
        $this->actingAs($this->user=User::factory()->create())->postJson('/api/start',['district_id'=>self::HOME])->assertOk();
        foreach([self::A,self::B] as $id)
            DB::table('district_ownership')->insert(['world_id'=>1,'user_id'=>$this->user->id,'district_id'=>$id]);
    }

    private function act(int $district,string $action='sync',int $version=0,array $extra=[])
    {
        return $this->postJson('/api/estate',compact('district','action','version')+['province'=>28]+$extra);
    }
    private function cargo(int $destination):array
    {
        return compact('destination')+['express'=>true,'goods'=>['wood'=>30,'stone'=>20,'food'=>10,'gold'=>40],'soldiers'=>[1,0,1,0]];
    }

    public function test_found_delivery_upgrade_return_and_no_duplicate():void
    {
        $this->act(self::A)->assertOk()->assertJsonPath('empty',true);
        $this->act(self::A,'found')->assertOk()->assertJsonPath('population',18);
        $this->act(self::A,'found')->assertConflict();
        $this->act(self::HOME)->assertJsonPath('wood',80)->assertJsonPath('gold',240);
        $payload=$this->cargo(self::A);
        $this->act(self::HOME,'send',1,$payload)->assertOk()->assertJsonPath('guards',[1,1,0,1])->assertJsonPath('food',125);
        $this->act(self::HOME,'send',1,$payload)->assertConflict();
        $this->act(self::A)->assertJsonPath('wood',10)->assertJsonPath('guards',[0,0,0,0]);
        $this->travel(\App\Services\Market::journey(self::HOME,self::A)['fast'])->seconds();
        $this->act(self::A)->assertOk()->assertJsonPath('wood',40)->assertJsonPath('guards',[1,0,1,0])->assertJsonPath('gold',60);
        $this->act(self::A)->assertJsonPath('wood',40);
        $this->assertDatabaseHas('world_players',['chests'=>2]);
        $this->act(self::A,'build',1,['site'=>'keep'])->assertOk();
        $this->travel(61)->seconds();
        $this->act(self::A)->assertJsonPath('levels.keep',2);
        $this->act(self::HOME)->assertJsonPath('levels.keep',1);
        $payload['destination']=self::HOME;
        $payload['express']=false;
        $payload['goods']=array_fill_keys(Caravans::GOODS,0);
        $this->act(self::A,'collect',2)->assertOk();
        $this->act(self::A,'send',3,$payload)->assertOk();
        $this->travel(180)->seconds();
        $this->getJson('/api/campaigns')->assertOk()->assertJsonPath('army.stock',[2,1,1,1]);
    }

    public function test_between_two_new_settlements_and_three_delivery_days():void
    {
        $this->travelTo(now('Europe/Istanbul')->startOfDay()->addHours(9)->utc());
        $this->act(self::A,'found')->assertOk();
        $this->act(self::B,'found')->assertOk();
        $this->act(self::HOME,'send',2,$this->cargo(self::A))->assertOk();
        $this->travel(\App\Services\Market::journey(self::HOME,self::A)['fast'])->seconds();
        $this->act(self::A)->assertJsonPath('logistics.days',1);
        $payload=$this->cargo(self::B);
        $payload['express']=false;
        $payload['goods']=['gold'=>50,'food'=>0,'wood'=>0,'stone'=>0];
        $this->travel(2)->days();
        $this->act(self::A,'send',1,$payload)->assertOk();
        $this->travel(180)->seconds();
        $this->act(self::B)->assertJsonPath('gold',70)->assertJsonPath('guards',[1,0,1,0])->assertJsonPath('logistics.days',2);
        $this->travel(1)->days();
        $payload['destination']=self::HOME;
        $this->act(self::B,'send',1,$payload)->assertOk();
        $this->travel(180)->seconds();
        $this->act(self::HOME)->assertJsonPath('logistics.days',3)->assertJsonPath('guards',[2,1,1,1]);
        $this->assertDatabaseHas('world_players',['tokens'=>3,'chests'=>4]);
    }

    public function test_invalid_and_unowned_routes():void
    {
        $this->act(1835981,'found')->assertForbidden();
        $this->act(self::A,'found')->assertOk();
        $this->act(self::HOME,'send',1,$this->cargo(self::B))->assertConflict();
        $this->act(self::HOME,'send',1,$this->cargo(self::HOME))->assertConflict();
        $this->act(self::A,'send',0,$this->cargo(self::HOME))->assertConflict();
        $payload=$this->cargo(self::A);
        $payload['goods']['wood']=-1;
        $this->act(self::HOME,'send',1,$payload)->assertUnprocessable();
        $payload['goods']['wood']=100;
        $this->act(self::HOME,'send',1,$payload)->assertConflict();
        $this->assertDatabaseCount('caravans',0);
    }

    public function test_destination_loss_returns_cargo_and_evacuation_once():void
    {
        $this->act(self::A,'found')->assertOk();
        $this->act(self::HOME,'send',1,$this->cargo(self::A))->assertOk();
        DB::transaction(function(){
            Caravans::settle($this->user->id,self::A);
            Caravans::land($this->user->id,self::A)->update(['user_id'=>User::factory()->create()->id]);
        });
        $this->travel(100)->seconds();
        $this->act(self::HOME)->assertOk()->assertJsonPath('routes.0.status','returned')
            ->assertJsonPath('guards',[2,1,1,1])->assertJsonPath('gold',260)->assertJsonPath('wood',90);
        $this->act(self::A)->assertForbidden();
        $this->assertDatabaseHas('world_players',['chests'=>1]);
    }
}
