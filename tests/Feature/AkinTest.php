<?php
namespace Tests\Feature;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
class AkinTest extends TestCase
{
    use RefreshDatabase;
    public function test_solo_saves_are_private_and_versioned(): void {
        $uri='/api/akin';
        $this->getJson($uri)->assertUnauthorized();
        $this->actingAs(User::factory()->create());
        $input=['revision'=>0,'payload'=>json_encode(['owned'=>[1249249],'levels'=>['keep'=>1]])];
        $this->postJson($uri,$input)->assertOk()->assertJsonPath('revision',1);
        $this->postJson($uri,$input)->assertConflict();
        $input['revision']=1;
        $this->postJson($uri,$input)->assertOk()->assertJsonPath('revision',2);
        $this->postJson($uri,$input)->assertConflict();
        $this->getJson($uri)->assertJsonPath('payload',$input['payload']);
        $this->actingAs(User::factory()->create())->getJson($uri)->assertExactJson(['revision'=>0]);
    }
}
