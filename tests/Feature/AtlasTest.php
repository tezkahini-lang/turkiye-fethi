<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AtlasTest extends TestCase
{
    use RefreshDatabase;

    private const DERELI = 1835982;
    private const KOYULHISAR = 1493876;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_import_and_neighbors(): void
    {
        $this->assertDatabaseCount('provinces',81);
        $this->assertDatabaseCount('districts',973);
        $this->assertDatabaseCount('district_neighbors',2618);
        $this->assertFalse(DB::table('district_neighbors')->whereColumn('a','>=','b')->exists());
        $this->getJson('/api/districts/1835982/neighbors')->assertOk()
            ->assertExactJson([1493876,1806620,1835981,1835986,1835989,1835992]);
        $this->getJson('/api/districts/1493876/neighbors')->assertOk()->assertJsonFragment([self::DERELI]);
        $island = DB::table('districts')->where('name','Gökçeada')->value('id');
        $this->getJson("/api/districts/$island/neighbors")->assertExactJson([]);
        $this->getJson('/api/districts/999999999/neighbors')->assertNotFound();
    }

    public function test_start_is_exclusive_and_province_is_independent(): void
    {
        $player = User::factory()->create();
        $rival = User::factory()->create();
        $input = ['district_id'=>self::DERELI,'user_id'=>$rival->id,'world_id'=>5];
        $this->postJson('/api/start',$input)->assertUnauthorized();
        $this->actingAs($player)->postJson('/api/start',$input)->assertOk()->assertJsonPath('home',self::DERELI);
        $this->getJson('/api/atlas')->assertJsonPath('mine.0',self::DERELI);
        $this->postJson('/api/start',['district_id'=>1835981])->assertConflict();
        $this->actingAs($rival)->postJson('/api/start',$input)->assertConflict();
        $this->getJson('/api/atlas')->assertJsonPath('home',null)->assertJsonPath('mine',[]);
        $this->assertDatabaseHas('district_ownership',['world_id'=>1,'district_id'=>self::DERELI,'user_id'=>$player->id]);
        $this->assertDatabaseCount('province_ownership',0);
        $this->assertDatabaseCount('ownership_history',1);
        $this->assertDatabaseCount('world_players',1);
    }

    public function test_starting_locations_require_admin_and_survive_reimport(): void
    {
        $player = User::factory()->create();
        $admin = User::factory()->create(['is_admin'=>true]);
        $data = ['district_id'=>self::KOYULHISAR,'enabled'=>true];
        $this->actingAs($player)->postJson('/api/admin/starts',$data)->assertForbidden();
        $this->postJson('/api/start',$data)->assertForbidden();
        $this->postJson('/api/start',['district_id'=>-1])->assertUnprocessable();
        $this->actingAs($admin)->postJson('/api/admin/starts',$data)->assertOk();
        $this->actingAs($player)->postJson('/api/start',$data)->assertOk();
        $data['enabled']=false;
        $this->actingAs($admin)->postJson('/api/admin/starts',$data)->assertOk();
        $this->seed();
        $this->assertDatabaseMissing('starting_locations',['district_id'=>self::KOYULHISAR]);
        $this->assertDatabaseHas('district_ownership',['user_id'=>$player->id,'district_id'=>self::KOYULHISAR]);
    }
}
