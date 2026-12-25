<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AkinController extends Controller
{
    private const REGIONS_7 = [
        'marmara' => [10, 11, 16, 17, 22, 34, 39, 41, 54, 59, 77],
        'ege' => [3, 9, 20, 35, 43, 45, 48, 64],
        'akdeniz' => [1, 7, 15, 31, 32, 33, 46, 80],
        'ic_anadolu' => [6, 18, 26, 38, 40, 42, 50, 51, 58, 66, 68, 70, 71],
        'karadeniz' => [5, 8, 14, 19, 28, 29, 37, 52, 53, 55, 57, 60, 61, 67, 69, 74, 78, 81],
        'dogu_anadolu' => [4, 12, 13, 23, 24, 25, 30, 36, 44, 49, 62, 65, 75, 76],
        'guneydogu' => [2, 21, 27, 47, 56, 63, 72, 73, 79],
    ];

    // Opaque solo snapshots never feed the multiplayer economy.
    public function sync(Request $request)
    {
        $id=$request->user()->id;
        $row=DB::table('akin_saves')->where('user_id',$id);
        if ($request->isMethod('post')) {
            $data=$request->validate([
                'revision'=>'required|integer|min:0',
                'payload'=>'required|string|json|max:48000',
            ]);
            $save=json_decode($data['payload'],true);
            abort_unless(strlen($data['payload'])<=48000 && is_array($save['owned']??null)
                && count($save['owned'])<=973 && ($save['owned'][0]??null)===1249249
                && !isset($save['war']) && isset($save['levels']['keep']),422);
            $revision=(int)$data['revision'];
            $values=['revision'=>$revision+1,'payload'=>$data['payload'],'saved_at'=>now()];
            $ok=$revision ? (clone $row)->where('revision',$revision)->update($values)
                          : $row->insertOrIgnore(['user_id'=>$id]+$values);
            abort_unless($ok,409,'Kayıt başka bir cihazda değişti. Listeyi yenile.');
        }
        return response()->json($row->first(['revision','payload','saved_at'])??['revision'=>0])
            ->header('Cache-Control','private, no-store');
    }

    public function rankings()
    {
        $rows = DB::table('akin_saves')
            ->join('users', 'users.id', '=', 'akin_saves.user_id')
            ->select('users.name', 'akin_saves.payload')
            ->limit(250)
            ->get()
            ->map(function ($r) {
                $s = json_decode($r->payload, true) ?: [];
                $owned = is_array($s['owned'] ?? null) ? $s['owned'] : [];
                $crowned = is_array($s['crowned'] ?? null) ? $s['crowned'] : [];
                $crownedSet = array_flip($crowned);
                $regionsCompleted = 0;
                $regionProvCounts = [];
                foreach (self::REGIONS_7 as $rid => $provs) {
                    $have = 0;
                    foreach ($provs as $pid) {
                        if (isset($crownedSet[$pid])) $have++;
                    }
                    $regionProvCounts[$rid] = $have;
                    if ($have === count($provs)) $regionsCompleted++;
                }
                $defended = (int) ($s['record44']['defended'] ?? 0);
                $medals = is_array($s['medals44'] ?? null) ? count($s['medals44']) : 0;
                $fatih = is_array($s['fatih'] ?? null) ? $s['fatih'] : [];
                $istKeys = ['rumeli', 'donanma', 'halic', 'dis_sur', 'ic_kale_1', 'ic_kale_2', 'fatih_son'];
                $istStages = 0;
                foreach ($istKeys as $k) {
                    if (!empty($fatih[$k])) $istStages++;
                }
                $uprisings = (int) ($s['uprising']['defeated'] ?? 0);
                $score = max(0, count($owned) - 1) * 30
                    + count($crowned) * 250
                    + $regionsCompleted * 600
                    + $defended * 25
                    + $medals * 100
                    + $istStages * 400
                    + $uprisings * 180
                    + (!empty($fatih['fatih_son']) ? 2500 : 0);

                return [
                    'name' => !empty($s['hanlik']) ? $s['hanlik'] : $r->name,
                    'points' => max($score, (int) ($s['points'] ?? 0)),
                    'provinces' => count($crowned),
                    'districts' => count($owned),
                    'regions' => $regionProvCounts,
                ];
            })
            ->sortByDesc('points')
            ->values()
            ->take(100);

        return response()->json(['rows' => $rows]);
    }
}
