<?php

namespace App\Services;

class Exam
{
    public const LENGTH = 10;
    public const BONUS = [8=>10,9=>20,10=>30];

    public static function prepare(array $pool, array $previous): array
    {
        $active = collect($pool)->filter(fn($q)=>$q['enabled'])->shuffle();
        abort_if($active->count() < self::LENGTH, 409, 'Nitelikli soru sayısı yetersiz.');
        // Keep new questions ahead of repeats. Include a local topic on the first attempt.
        $selected=$active->sortBy(fn($q)=>in_array($q['prompt'],$previous,true)
            ? 2 : ($q['kind']==='Yerel yaşam'?0:1))->take(self::LENGTH)->shuffle();
        return $selected->map(function($q) {
            $answer=$q['choices'][$q['correct']];
            shuffle($q['choices']);
            $q['correct']=array_search($answer,$q['choices'],true);
            return $q;
        })->values()->all();
    }

    public static function display(object $row): array
    {
        $questions=json_decode($row->snapshot,true);
        $done=$row->score!==null;
        if (!$done) {
            $questions=array_map(fn($q)=>array_intersect_key($q,array_flip(['prompt','choices','kind'])),$questions);
        }
        return ['id'=>$row->id,'questions'=>$questions,'score'=>$row->score,'bonus'=>$row->bonus,
            'answers'=>$done?json_decode($row->answers,true):null];
    }
}
