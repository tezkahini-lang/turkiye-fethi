<?php

namespace App\Http\Controllers;

use App\Services\Exam;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LearningController extends Controller
{
    private function lesson(int $id, bool $lock=false): object
    {
        $query=DB::table('district_lessons')->where('district_id',$id);
        if($lock) $query->lockForUpdate();
        return $query->first() ?? abort(404);
    }

    private function key(int $id): array
    {
        return ['world_id'=>1,'user_id'=>auth()->id(),'district_id'=>$id];
    }

    private function restriction(int $id): ?string
    {
        if (!auth()->check()) return 'Sınav için giriş yap.';
        $mine=DB::table('district_ownership')->where('world_id',1)->where('user_id',auth()->id())->pluck('district_id');
        if ($mine->isEmpty()) return 'Önce başlangıç ilçeni seç.';
        if ($mine->contains($id)) return 'Bu ilçe zaten senin. Sınav için bir komşu seç.';
        if (DB::table('world_players')->where(['world_id'=>1,'district_id'=>$id])->exists()) return 'Başlangıç merkezi koruma altında.';
        if (DB::table('campaigns')->where($this->key($id))->where('status','active')->exists()) return 'Bu ilçede mücadele devam ediyor.';
        $near=DB::table('district_neighbors')
            ->where(fn($q)=>$q->where('a',$id)->whereIn('b',$mine))
            ->orWhere(fn($q)=>$q->where('b',$id)->whereIn('a',$mine))->exists();
        return $near ? null : 'Sınav yalnızca sahip olduğun ilçelerin kara komşuları için açılır.';
    }

    public function show(int $id)
    {
        $lesson=$this->lesson($id);
        $last=auth()->check()?DB::table('exam_attempts')->where($this->key($id))->latest('id')->first():null;
        $read=auth()->check() && DB::table('lesson_reads')->where($this->key($id))->where('revision',$lesson->revision)->exists();
        return response()->json(['content'=>$lesson->content,'source'=>$lesson->source,'revision'=>$lesson->revision,
            'read'=>$read,'restriction'=>$this->restriction($id),'last'=>($last && !$last->consumed_at)?Exam::display($last):null,
            'length'=>Exam::LENGTH,'bonuses'=>Exam::BONUS])->header('Cache-Control','private, no-store');
    }

    public function read(Request $request,int $id)
    {
        $lesson=$this->lesson($id);
        abort_if($request->integer('revision')!==$lesson->revision,409,'Ders güncellendi. Yeniden aç.');
        DB::table('lesson_reads')->updateOrInsert($this->key($id),
            ['revision'=>$lesson->revision,'created_at'=>now(),'updated_at'=>now()]);
        return response()->noContent();
    }

    public function start(int $id)
    {
        return DB::transaction(function() use ($id){
            DB::table('users')->where('id',auth()->id())->lockForUpdate()->first();
            $lesson=$this->lesson($id);
            if ($reason=$this->restriction($id)) abort(403,$reason);
            $key=$this->key($id);
            $last=DB::table('exam_attempts')->where($key)->latest('id')->first();
            if ($last && $last->score===null) return Exam::display($last);
            abort_if($last && $last->bonus && !$last->consumed_at,409,'Bu ilçe için geçerli bir bonusun var.');
            abort_unless(DB::table('lesson_reads')->where($key)->where('revision',$lesson->revision)->exists(),403,'Önce dersi tamamla.');
            $previous=$last?array_column(json_decode($last->snapshot,true),'prompt'):[];
            $questions=Exam::prepare(json_decode($lesson->pool,true),$previous);
            $attempt=DB::table('exam_attempts')->insertGetId($key+[
                'revision'=>$lesson->revision,'snapshot'=>json_encode($questions,JSON_UNESCAPED_UNICODE),
                'created_at'=>now(),'updated_at'=>now()]);
            return Exam::display(DB::table('exam_attempts')->find($attempt));
        },3);
    }

    public function submit(Request $request,int $attempt)
    {
        return DB::transaction(function() use($request,$attempt) {
            $row=DB::table('exam_attempts')->where('world_id',1)->where('user_id',auth()->id())
                ->where('id',$attempt)->lockForUpdate()->first();
            abort_unless($row,404);
            abort_if($row->score!==null,409,'Bu sınav zaten değerlendirildi.');
            if ($reason=$this->restriction($row->district_id)) abort(403,$reason);
            $questions=json_decode($row->snapshot,true);
            $answers=$request->validate(['answers'=>['required','array','list','size:'.count($questions)],
                'answers.*'=>['required','integer','between:0,3']])['answers'];
            $answers=array_map('intval',$answers);
            $score=0;
            foreach ($questions as $i=>$q) {
                if ($answers[$i]===$q['correct']) $score++;
            }
            DB::table('exam_attempts')->where('id',$row->id)->update([
                'answers'=>json_encode($answers),'score'=>$score,'bonus'=>Exam::BONUS[$score]??0,'updated_at'=>now()]);
            return Exam::display(DB::table('exam_attempts')->find($row->id));
        },3);
    }

    public function editor(int $id)
    {
        $lesson=$this->lesson($id);
        $lesson->pool=json_decode($lesson->pool,true);
        return response()->json($lesson)->header('Cache-Control','private, no-store');
    }

    public function save(Request $request,int $id)
    {
        $data=$request->validate([
            'revision'=>'required|integer','content'=>'required|string|max:20000','source'=>'nullable|url:https|max:500',
            'pool'=>'required|array|list|min:11|max:150','pool.*'=>'array:prompt,choices,correct,reason,kind,enabled',
            'pool.*.prompt'=>'required|string|max:500|distinct:ignore_case','pool.*.reason'=>'required|string|max:3000',
            'pool.*.kind'=>'required|string|max:60','pool.*.choices'=>'required|array|list|size:4',
            'pool.*.choices.*'=>'required|string|max:250','pool.*.enabled'=>'required|boolean',
            'pool.*.correct'=>'required|integer|between:0,3',
        ]);
        abort_if(collect($data['pool'])->where('enabled',true)->count()<11,409,'Tekrar sınavı için en az 11 etkin soru bırak.');
        foreach ($data['pool'] as &$q) {
            abort_if(count(array_unique(array_map('mb_strtolower',$q['choices'])))<4,409,'Bir sorudaki seçenekler farklı olmalı.');
            $q['correct']=(int)$q['correct'];
        }
        $updated=DB::table('district_lessons')->where('district_id',$id)->where('revision',$data['revision'])
            ->update(['pool'=>json_encode($data['pool'],JSON_UNESCAPED_UNICODE),'source'=>$data['source']??null,
                'content'=>$data['content'],'revision'=>DB::raw('revision+1')]);
        abort_unless($updated,409,'Ders başka bir oturumda değişti. Yeniden yükle.');
        return response()->noContent();
    }
}

