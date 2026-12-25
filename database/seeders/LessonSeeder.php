<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class LessonSeeder extends Seeder
{
    public function run(): void
    {
        $extra=json_decode(file_get_contents(__DIR__.'/yerel.json'),true,512,JSON_THROW_ON_ERROR);
        $map=json_decode(file_get_contents(public_path('atlas/index.json')),true,512,JSON_THROW_ON_ERROR);
        $regions=array_column($map['regions'],'name','id');
        $all=collect($map['districts'])->keyBy('id');
        $groups=$all->groupBy('province_id');
        $edges=[];
        foreach ($map['edges'] as [$a,$b]) {
            $edges[$a][]=$b;
            $edges[$b][]=$a;
        }
        $existing=DB::table('district_lessons')->pluck('district_id')->flip();
        $rows=[];
        foreach ($all as $id=>$d) {
            if ($existing->has($id)) continue;
            $p=$d['province_id'];
            $city=$regions[$p];
            $name=$d['name'];
            $local=$groups[$p]->sortByDesc('area')->values();
            $rank=$local->search(fn($v)=>$v['id']===$id)+1;
            $size=$local->count();
            $large=$local->first()['name'];
            $small=$local->last()['name'];
            $ns=$all->only($edges[$id]??[])->sortByDesc('area');
            $inside=$ns->where('province_id',$p)->count();
            $outside=$ns->count()-$inside;
            $num=$ns->count();
            $area=round($d['area']);
            $plate=sprintf('%02d',$p);
            $facts=["$name, $city iline bağlıdır. İlin plaka kodu $plate. Harita verisinde $city için $size ilçe bulunur.",
                "Haritada yaklaşık $area km² alan kaplayan $name, il içinde yüzölçümüne göre büyükten küçüğe $rank. sırada. En geniş ilçe $large, en küçük ilçe $small.",
                ($num?"Kara komşusu sayısı $num. Aynı ildeki komşu sayısı $inside, il sınırı dışındaki komşu sayısı $outside.":"Bu ada ilçesinin kara komşusu yoktur.")];
            $questions=[];
            $add=function($prompt,$correct,$wrong,$reason,$kind='Harita') use (&$questions) {
                $correct=(string)$correct;
                $others=array_values(array_unique(array_diff(array_map('strval',$wrong),[$correct])));
                if (count($others)<3) return;
                $choices=array_merge([$correct],array_slice($others,0,3));
                $questions[]=compact('prompt','choices','reason','kind')+['correct'=>0,'enabled'=>true];
            };
            $numbers=fn($n)=>array_filter([$n-1,$n+2,$n+1,$n-2,$n+3],fn($v)=>$v>=0);
            $provinces=array_values(array_unique(array_merge($ns->map(fn($x)=>$regions[$x['province_id']])->values()->all(),array_values($regions))));
            $add("$name hangi ile bağlıdır?",$city,$provinces,$facts[0]);
            $add("$city ilinin plaka kodu hangisi?",$plate,array_map(fn($n)=>sprintf('%02d',$n),array_filter($numbers($p),fn($n)=>$n>0&&$n<=81)),$facts[0]);
            $add("$city ilinde kaç ilçe var?",$size,$numbers($size),$facts[0]);
            $add("$name haritada yaklaşık kaç km² yer kaplar?",$area,[round($area*1.7),round($area*.4),round($area*2.6)],$facts[1]);
            $add("$name, ilde yüzölçümüne göre büyükten küçüğe kaçıncı sırada?",$rank,array_filter($numbers($rank),fn($x)=>$x>0&&$x<=$size),$facts[1]);
            $list=$local->pluck('name')->all();
            $add("$city ilinin en geniş ilçesi hangisi?",$large,array_slice($list,1),$facts[1]);
            $add("$city ilinde en az alan kaplayan ilçe hangisi?",$small,array_reverse(array_slice($list,0,-1)),$facts[1]);
            $add("$name kaç ilçeyle kara sınırı paylaşır?",$num,$numbers($num),$facts[2]);
            $add("Komşulardan kaçı $city sınırları dışındadır?",$outside,$numbers($outside),$facts[2]);
            $add("Aynı ildeki kara komşularının sayısı kaçtır?",$inside,$numbers($inside),$facts[2]);
            $others=$local->whereNotIn('id',array_merge([$id],$edges[$id]??[]))->pluck('name')->all();
            $names=$ns->pluck('name')->all();
            $bad=array_diff(array_merge($others,$all->take(35)->pluck('name')->all()),$names,[$name]);
            $adjacent=[];
            foreach ($ns as $n) {
                $place=$n['name'];
                $province=$regions[$n['province_id']];
                $km=number_format($n['area'],3,',','.');
                $line="$place ($province) · $km km²";
                $adjacent[]=$line;
                $add("$place hangi ilin ilçesidir?",$province,$provinces,"$place, $province ilindedir ve $name ile sınır paylaşır.",'Komşular');
            }
            if ($num) {
                $facts[]="Komşuların yaklaşık yüzölçümleri, büyükten küçüğe\n".implode("\n",$adjacent);
                $add("Hangisi $name ile doğrudan sınır paylaşır?",$names[0],$bad,"$name ile komşu ilçeler: ".implode(', ',$names).'.','Komşular');
                if ($num>=3 && $bad) $add("Hangisine $name üzerinden tek adımda geçilemez?",reset($bad),$names,"Kara komşuları: ".implode(', ',$names).'.','Komşular');
                if ($num>=4) {
                    $add('Kara komşuları arasında yüzölçümü en büyük olan hangisi?',$names[0],$names,$facts[3],'Komşular');
                    $add('Kara komşuları arasında yüzölçümü en küçük olan hangisi?',end($names),$names,$facts[3],'Komşular');
                }
            }
            $facts[]=($size===3?"İldeki üç ilçe büyükten küçüğe ":"İldeki en geniş dört ilçe sırasıyla ").implode(', ',array_slice($list,0,4)).'.';
            foreach ([1,2,3] as $i) {
                if (isset($list[$i])) $add("$city ilinde yüzölçümüne göre ".($i+1).". sırada hangi ilçe var?",$list[$i],$list,end($facts),'İl bilgisi');
            }
            $source=null;
            if (isset($extra[$id])) {
                [$source,$story,$prompt,$correct]=$extra[$id];
                array_unshift($facts,$story);
                $add($prompt,$correct,array_slice($extra[$id],4,3),$story,'Yerel yaşam');
                $more=$extra[$id][7];
                $add($more[0],$more[1],array_slice($more,2),$story,'Yerel yaşam');
            }
            if(count($questions)<11) throw new \RuntimeException("Eksik havuz: $name");
            $rows[]=['district_id'=>$id,'content'=>implode("\n\n",$facts),'source'=>$source,
                'pool'=>json_encode($questions,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)];
        }
        foreach (array_chunk($rows,40) as $chunk) DB::table('district_lessons')->insert($chunk);
    }
}

