<?php
namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class Standings
{
    public static function rows(?int $province=null, ?int $district=null): array
    {
        $compute=static function()use($province,$district):array{
            $ids=DB::table('districts')->when($province,fn($q)=>$q->where('province_id',$province))
                ->when($district,fn($q)=>$q->where('id',$district))->pluck('id')->flip();
            $local=fn($table)=>DB::table($table)->where('world_id',1)
                ->when($province,fn($q)=>$q->whereIn('district_id',$ids->keys()));
            $owned=$local('district_ownership')->selectRaw('user_id,count(*) as n')->groupBy('user_id')->pluck('n','user_id');
            $best=$local('exam_attempts')->whereNotNull('score')->selectRaw('user_id,district_id,max(score) as best')
                ->groupBy('user_id','district_id')->get()->groupBy('user_id');
            $battles=$local('campaigns')->whereIn('status',['won','lost'])
                ->selectRaw("user_id,count(*) as n,sum(case when status='won' then 1 else 0 end) as wins,count(distinct case when status='won' then district_id end) as captures")
                ->groupBy('user_id')->get()->keyBy('user_id');
            $rows=[];
            foreach(DB::table('world_players as p')->join('users as u','u.id','=','p.user_id')
                ->where('p.world_id',1)->get(['u.name','p.user_id','p.district_id','p.estate']) as $p){
                $id=$p->user_id;
                $lands=$owned[$id]??0;
                $b=$battles[$id]??null;
                if(!$lands && !$b && !isset($best[$id])) continue;
                $estate=$ids->has($p->district_id)?json_decode($p->estate??'{}',true):[];
                $levels=$estate['levels']??[];
                $knowledge=isset($best[$id])?round(10*$best[$id]->avg('best')):0;
                $conquest=min(100,($b->captures??0)*($district?100:20));
                $economy=min(100,10*$lands+3*(max(0,array_sum($levels)-6))+2*($estate['trips']??0));
                $military=$b?round(100*$b->wins/$b->n):0;
                $score=round(($knowledge*25+$conquest*30+$economy*20+$military*25)/100,2);
                $rows[]=compact('id','lands','knowledge','conquest','economy','military','score')+['name'=>$p->name];
            }
            usort($rows,fn($a,$b)=>$b['score']<=>$a['score'] ?: $b['knowledge']<=>$a['knowledge'] ?: $a['id']<=>$b['id']);
            return $rows;
        };
        if(app()->runningUnitTests())return $compute();
        return Cache::remember('standings:'.($province??0).':'.($district??0),45,$compute);
    }
}

