<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LearningTest extends TestCase
{
    use RefreshDatabase;
    private const ROOT='/api/lessons/';
    private const TARGET=1835981;
    private const HOME=1835982;

    protected function setUp():void
    {
        parent::setUp();
        $this->seed();
    }

    private function player():User
    {
        $u=User::factory()->create();
        $this->actingAs($u)->postJson('/api/start',['district_id'=>self::HOME])->assertOk();
        return $u;
    }

    private function startExam(int $id=self::TARGET):array
    {
        $url=self::ROOT.$id;
        $this->postJson($url.'/read',['revision'=>1])->assertNoContent();
        return $this->postJson($url.'/exam')->assertOk()->assertJsonCount(10,'questions')
            ->assertJsonMissingPath('questions.0.correct')->assertJsonMissingPath('questions.0.reason')->json();
    }

    private function responses(int $id,int $score):array
    {
        $snap=json_decode(DB::table('exam_attempts')->find($id)->snapshot,true);
        return array_map(fn($q,$i)=>($q['correct']+($i<$score?0:1))%4,$snap,array_keys($snap));
    }

    public function test_all_lessons_and_access_conditions():void
    {
        $this->assertDatabaseCount('district_lessons',973);
        $url=self::ROOT.self::TARGET;
        $this->getJson($url)->assertOk()->assertJsonMissingPath('pool');
        $this->postJson($url.'/exam')->assertUnauthorized();
        $u=$this->player();
        $this->postJson($url.'/exam')->assertForbidden();
        foreach ([self::HOME,1835991] as $id) {
            $this->postJson(self::ROOT.$id.'/read',['revision'=>1])->assertNoContent();
            $this->postJson(self::ROOT.$id.'/exam')->assertForbidden();
        }
        $this->getJson('/api/admin/lessons/'.self::TARGET)->assertForbidden();
        $this->postJson('/api/admin/lessons/'.self::TARGET,[])->assertForbidden();
        $exam=$this->startExam();
        $this->postJson($url.'/exam')->assertExactJson($exam);
        $this->getJson($url)->assertJsonMissingPath('last.questions.0.correct');
        $this->postJson('/api/exams/'.$exam['id'].'/submit',['answers'=>[0]])->assertUnprocessable();
        $this->actingAs(User::factory()->create())->postJson('/api/exams/'.$exam['id'].'/submit',
            ['answers'=>$this->responses($exam['id'],10)])->assertNotFound();
    }

    public function test_failure_retry_and_server_side_bonus():void
    {
        $this->player();
        $exam=$this->startExam();
        $url='/api/exams/'.$exam['id'].'/submit';
        $input=['answers'=>$this->responses($exam['id'],7),'score'=>10,'bonus'=>30];
        $this->postJson($url,$input)->assertOk()->assertJsonPath('score',7)->assertJsonPath('bonus',0)
            ->assertJsonStructure(['questions'=>[['correct','reason']]]);
        $this->postJson($url,$input)->assertConflict();
        $again=$this->startExam();
        $this->assertNotEmpty(array_diff(array_column($again['questions'],'prompt'),array_column($exam['questions'],'prompt')));
        foreach ([self::TARGET=>8,1835986=>9,1493876=>10] as $district=>$score) {
            $attempt=$this->startExam($district);
            $answers=$this->responses($attempt['id'],$score);
            $this->postJson('/api/exams/'.$attempt['id'].'/submit',compact('answers'))
                ->assertOk()->assertJsonPath('score',$score)->assertJsonPath('bonus',10*($score-7));
            $this->postJson(self::ROOT.$district.'/exam')->assertConflict();
            $this->getJson(self::ROOT.$district)->assertJsonPath('last.score',$score);
        }
        $this->assertDatabaseCount('district_ownership',1);
        $this->assertDatabaseCount('ownership_history',1);
        $this->assertDatabaseCount('exam_attempts',4);
        $this->getJson('/api/atlas')->assertJsonPath('bonuses.1835981',10)->assertJsonPath('bonuses.1493876',30);
        $this->actingAs(User::factory()->create())->getJson('/api/atlas')->assertJsonPath('bonuses',[]);
    }

    public function test_admin_edits_do_not_change_active_exams():void
    {
        $player=$this->player();
        $exam=$this->startExam();
        $admin=User::factory()->create(['is_admin'=>true]);
        $url='/api/admin/lessons/'.self::TARGET;
        $data=$this->actingAs($admin)->getJson($url)->assertOk()->json();
        $bad=$data;
        $bad['pool'][0]['choices'][0]=$bad['pool'][0]['choices'][1];
        $this->postJson($url,$bad)->assertConflict();
        $data['pool'][0]['enabled']=false;
        $data['content'].=' Ek bilgi.';
        $this->postJson($url,$data)->assertNoContent();
        $this->postJson($url,$data)->assertConflict();
        $this->actingAs($player)->getJson(self::ROOT.self::TARGET)->assertJsonPath('read',false);
        $this->postJson('/api/exams/'.$exam['id'].'/submit',['answers'=>$this->responses($exam['id'],9)])
            ->assertOk()->assertJsonPath('bonus',20);
        $this->seed();
        $this->assertDatabaseHas('district_lessons',['district_id'=>self::TARGET,'revision'=>2]);
    }
}

