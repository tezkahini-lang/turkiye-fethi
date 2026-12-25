<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class Strategy
{
    public const ISTANBUL = 34;
    public const ANKARA = 6;
    // Regional metropolises (Bölge merkezleri / Büyükşehirler)
    public const METROS = [1, 7, 16, 21, 25, 26, 27, 33, 35, 38, 42, 55, 61];
    // Surrounding provinces required to isolate Ankara
    public const ANKARA_RING = [14, 18, 26, 40, 42, 68, 71];
    // Border provinces exposed to foreign power raids
    public const BORDER_PROVINCES = [4, 8, 22, 27, 30, 31, 36, 39, 47, 63, 65, 73, 75, 76, 79];

    private static ?array $centersCache = null;

    private static function centers(): array
    {
        if (self::$centersCache === null) {
            $path = public_path('atlas/index.json');
            $data = is_file($path) ? json_decode(file_get_contents($path), true) : [];
            self::$centersCache = $data['centers'] ?? [];
        }
        return self::$centersCache;
    }

    public static function distanceKm(int $a, int $b): int
    {
        if ($a === $b || $a <= 0 || $b <= 0) {
            return 0;
        }
        $centers = self::centers();
        $ca = $centers[str_pad((string)$a,2,'0',STR_PAD_LEFT)] ?? null;
        $cb = $centers[str_pad((string)$b,2,'0',STR_PAD_LEFT)] ?? null;
        if (!$ca || !$cb) {
            return 0;
        }
        [$lon1, $lat1] = $ca;
        [$lon2, $lat2] = $cb;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        $h = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;
        return (int) round(6371 * 2 * atan2(sqrt($h), sqrt(max(0.0, 1 - $h))));
    }

    public static function proximity(int $homeId, int $targetId): array
    {
        $km = self::distanceKm($homeId, $targetId);
        if ($km <= 60) return ['km' => $km, 'bonus' => 15, 'label' => 'Yakın ikmal hattı'];
        if ($km <= 140) return ['km' => $km, 'bonus' => 10, 'label' => 'Güçlü ikmal hattı'];
        if ($km <= 260) return ['km' => $km, 'bonus' => 5, 'label' => 'Dengeli mesafe'];
        if ($km <= 420) return ['km' => $km, 'bonus' => 0, 'label' => 'Standart mesafe'];
        if ($km <= 650) return ['km' => $km, 'bonus' => -8, 'label' => 'Uzak sefer · İkmal zorluğu'];
        return ['km' => $km, 'bonus' => -15, 'label' => 'Çok uzak sefer · Ana kaleyi yakına taşı'];
    }

    public static function relocateEstimate(int $homeId, int $targetId): array
    {
        $km = self::distanceKm($homeId, $targetId);
        $seconds = max(60, min(1800, 60 + $km));
        return ['km' => $km, 'seconds' => $seconds];
    }

    public static function settleRelocation(int $userId, int $now): ?string
    {
        $query = DB::table('world_players')->where(['world_id' => 1, 'user_id' => $userId]);
        $player = (clone $query)->lockForUpdate()->first();
        if (!$player || !$player->estate) {
            return null;
        }
        $main = Estate::state($player);
        $rel = $main['relocate'] ?? null;
        if (!$rel || ($rel['end'] ?? PHP_INT_MAX) > $now) {
            return null;
        }
        $targetId = (int) $rel['target'];
        if(Wars::active()->where('district_id',$targetId)->exists())return null;
        $oldHome = (int) $player->district_id;
        $land = DB::table('district_ownership')->where(['world_id' => 1, 'user_id' => $userId, 'district_id' => $targetId]);
        $row = (clone $land)->lockForUpdate()->first();
        if (!$row || $targetId === $oldHome) {
            unset($main['relocate']);
            $main['version']++;
            (clone $query)->update(['estate' => json_encode($main), 'updated_at' => now()]);
            return null;
        }

        unset($main['relocate']);
        $main['version'] = ($main['version'] ?? 0) + 1;
        // Single Hanlık Castle moves intact to the new capital district!
        (clone $query)->update([
            'district_id' => $targetId,
            'estate' => json_encode($main),
            'updated_at' => now(),
        ]);

        return 'Hanlık ana kalesi yeni başkentine taşındı!';
    }

    public static function assess(int $districtId, int $userId): array
    {
        $district = DB::table('districts')->where('id', $districtId)->first();
        if (!$district) {
            return [
                'tier' => 'district',
                'label' => 'İlçe Kalesi',
                'locked' => false,
                'lock_reason' => null,
                'overwhelmed' => false,
                'warning' => null,
                'max_army' => 12,
                'recommended' => 5,
                'fence' => 0,
                'hp_mult' => 1.0,
                'garrison_mult' => 1.0,
                'is_border' => false,
            ];
        }

        $provinceId = (int) $district->province_id;
        $playerRow = DB::table('world_players')->where(['world_id' => 1, 'user_id' => $userId])->first();
        $homeId = (int) ($playerRow->district_id ?? 0);
        $conquests = (int) ($playerRow->conquests ?? 0);
        $prox = self::proximity($homeId, $districtId);
        // Progressive difficulty: scales smoothly after first 2 conquests + as you approach Istanbul
        $istKm = self::distanceKm(1747177, $districtId);
        $conquestScale = $conquests >= 2 ? min(0.35, ($conquests - 1) * 0.03) : 0.0;
        $westScale = ($istKm > 0 && $istKm < 300) ? 0.12 : 0.0;
        $escalation = 1.0 + $conquestScale + $westScale;
        $targets = Estate::targets($provinceId);
        $isCenter = isset($targets[0]) && (int) $targets[0] === $districtId;
        $isBorder = in_array($provinceId, self::BORDER_PROVINCES, true);

        $ownedInProvince = DB::table('district_ownership as o')
            ->join('districts as d', 'd.id', '=', 'o.district_id')
            ->where(['o.world_id' => 1, 'o.user_id' => $userId, 'd.province_id' => $provinceId])
            ->count();
        $totalInProvince = max(1, DB::table('districts')->where('province_id', $provinceId)->count());
        $ownedProvinces = DB::table('province_ownership')
            ->where(['world_id' => 1, 'user_id' => $userId])
            ->pluck('province_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        // 1. ISTANBUL — 81st & Final Locked Grand Conquest
        if ($provinceId === self::ISTANBUL) {
            $otherProvinces = count(array_filter($ownedProvinces, fn ($p) => $p !== self::ISTANBUL));
            $locked = $otherProvinces < 80;
            return [
                'tier' => 'istanbul',
                'label' => 'İstanbul · 81. Son Fetih',
                'locked' => $locked,
                'lock_reason' => $locked
                    ? "İstanbul 81. ve son büyük hedeftir. Saldırmak için diğer 80 ilin hâkimiyetini tamamla ({$otherProvinces} / 80 il)."
                    : null,
                'overwhelmed' => false,
                'warning' => $locked ? null : 'Cihan surları: Dış çit, çift ağır kule ve başkent garnizonu. En az 20 birlik önerilir.',
                'max_army' => 24,
                'recommended' => 22,
                'fence' => 420,
                'hp_mult' => 3.2,
                'garrison_mult' => 2.2,
                'is_border' => false,
                'proximity' => $prox,
            ];
        }

        // 2. ANKARA CENTER — Requires surrounding Anatolian provinces & outer districts
        if ($provinceId === self::ANKARA && $isCenter) {
            $missingRing = array_diff(self::ANKARA_RING, $ownedProvinces);
            $outerRequired = max(2, (int) floor(($totalInProvince - 1) * 0.6));
            $ready = count($missingRing) === 0 && $ownedInProvince >= $outerRequired;
            return [
                'tier' => 'capital',
                'label' => 'Ankara · Başkent Kalesi',
                'locked' => false,
                'lock_reason' => null,
                'overwhelmed' => !$ready,
                'warning' => $ready
                    ? 'Başkent kuşatmasına hazır! Çevre iller kuşatıldı. En az 18 birlikle saldır.'
                    : 'UYARI: Ankara’yı çevreleyen 7 il ve çevre ilçeler alınmadan saldırırsan başkent garnizonu ordunu imha eder!',
                'max_army' => 24,
                'recommended' => 20,
                'fence' => $ready ? 300 : 600,
                'hp_mult' => $ready ? 2.4 : 4.2,
                'garrison_mult' => $ready ? 1.7 : 3.8,
                'is_border' => false,
                'proximity' => $prox,
            ];
        }

        // 3. REGIONAL METROPOLIS CENTER (Bölge Merkezi / Büyükşehir)
        if (in_array($provinceId, self::METROS, true) && $isCenter) {
            $needed = max(2, (int) ceil(($totalInProvince - 1) * 0.55));
            $ready = $ownedInProvince >= $needed;
            return [
                'tier' => 'metro',
                'label' => 'Bölge Merkezi · Büyükşehir',
                'locked' => false,
                'lock_reason' => null,
                'overwhelmed' => !$ready,
                'warning' => $ready
                    ? 'Çevre ilçeler kontrol altında. Büyük şehir surları için en az 14 birlik önerilir.'
                    : "UYARI: Bölge merkezine saldırmadan önce ilde en az {$needed} ilçeyi almalısın (sende {$ownedInProvince}). Erken saldırı ordunu yok eder!",
                'max_army' => 20,
                'recommended' => 16,
                'fence' => $ready ? 220 : 480,
                'hp_mult' => $ready ? 1.9 : 3.5,
                'garrison_mult' => $ready ? 1.5 : 3.4,
                'is_border' => $isBorder,
                'proximity' => $prox,
            ];
        }

        // 4. STANDARD PROVINCE CENTER (İl Merkezi Kalesi)
        if ($isCenter) {
            $needed = max(2, (int) ceil(($totalInProvince - 1) * 0.45));
            $ready = $ownedInProvince >= $needed;
            return [
                'tier' => 'center',
                'label' => 'İl Merkezi Kalesi',
                'locked' => false,
                'lock_reason' => null,
                'overwhelmed' => !$ready,
                'warning' => $ready
                    ? 'İl merkezi kuşatmaya hazır! Önce dış çit, sonra kuleler, ardından iç kale yıkılır.'
                    : "UYARI: İl merkezine saldırmak için önce ilde en az {$needed} ilçe ele geçirmelisin (sende {$ownedInProvince}). Hazırlıksız saldırıda askerlerin ağır kayıp verir!",
                'max_army' => 16,
                'recommended' => 12,
                'fence' => $ready ? 150 : 340,
                'hp_mult' => $ready ? 1.55 : 2.8,
                'garrison_mult' => $ready ? 1.3 : 3.1,
                'is_border' => $isBorder,
                'proximity' => $prox,
            ];
        }

        // 5. NORMAL DISTRICT
        return [
            'tier' => 'district',
            'label' => $isBorder ? 'Sınır İlçesi' : ($escalation > 1.05 ? 'Tahkimli İlçe' : 'İlçe Kalesi'),
            'locked' => false,
            'lock_reason' => null,
            'overwhelmed' => false,
            'warning' => $isBorder
                ? 'Sınır hattı bölgesi: Ele geçirdiğinde dış güç akınlarına karşı garnizon ve çit kur.'
                : ($escalation > 1.08 ? 'Fetihlerin arttıkça düşman kaleleri daha akıllı ve sert savunuyor (+%' . (int) round(($escalation - 1) * 100) . ' direnç).' : null),
            'max_army' => 12,
            'recommended' => $conquests >= 4 ? 8 : 6,
            'fence' => $conquests >= 5 ? 85 : 0,
            'hp_mult' => round($escalation, 2),
            'garrison_mult' => round($escalation, 2),
            'is_border' => $isBorder,
            'proximity' => $prox,
            'istanbul_km' => $istKm,
        ];
    }

    public static function provinceHoldings(int $province, int $userId): array
    {
        $ids = Estate::targets($province);
        $owned = DB::table('district_ownership')
            ->where(['world_id' => 1, 'user_id' => $userId])
            ->whereIn('district_id', $ids)
            ->pluck('district_id')
            ->map(fn ($id) => (int) $id)
            ->all();
        // Exempt other players' protected starting/main capitals so no province (or Istanbul 80/80) can ever deadlock
        $protectedOtherHomes = DB::table('world_players')
            ->where('world_id', 1)
            ->where('user_id', '!=', $userId)
            ->whereIn('district_id', $ids)
            ->pluck('district_id')
            ->map(fn ($id) => (int) $id)
            ->all();
        $required = array_values(array_diff($ids, $protectedOtherHomes));
        $owner = DB::table('province_ownership')->where(['world_id' => 1, 'province_id' => $province])->value('user_id');
        if (empty($required)) {
            $ready = DB::table('district_ownership as o')
                ->join('districts as d', 'd.id', '=', 'o.district_id')
                ->where(['o.world_id' => 1, 'o.user_id' => $userId, 'd.province_id' => $province])
                ->exists();
        } else {
            $ready = empty(array_diff($required, $owned));
        }
        return [
            'ids' => $ids,
            'owned' => $owned,
            'exempt' => $protectedOtherHomes,
            'mine' => $owner === $userId,
            'held' => $owner !== null,
            'ready' => $ready,
        ];
    }

    public static function tryAutoCrown(int $province, int $userId): ?string
    {
        $p = DB::table('world_players')->where(['world_id' => 1, 'user_id' => $userId])->first();
        if (!$p) return null;
        $s = Estate::state($p);
        if (($s['levels']['keep'] ?? 1) < 2) return null;
        $h = self::provinceHoldings($province, $userId);
        if (!$h['ready'] || $h['held']) return null;
        DB::table('province_ownership')->insert([
            'world_id' => 1,
            'user_id' => $userId,
            'province_id' => $province,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        return (string) DB::table('provinces')->where('id', $province)->value('name');
    }

    public static function borderAlert(int $userId): ?array
    {
        $borderOwned = DB::table('district_ownership as o')
            ->join('districts as d', 'd.id', '=', 'o.district_id')
            ->join('provinces as p', 'p.id', '=', 'd.province_id')
            ->where(['o.world_id' => 1, 'o.user_id' => $userId])
            ->whereIn('d.province_id', self::BORDER_PROVINCES)
            ->get(['d.id', 'd.name', 'p.name as province_name']);

        if ($borderOwned->isEmpty()) {
            return null;
        }

        $player = DB::table('world_players')->where(['world_id' => 1, 'user_id' => $userId])->first();
        $mainEstate = $player ? Estate::state($player) : null;
        $fenceLvl = (int) ($mainEstate['levels']['fence'] ?? 0);
        $guards = $player ? array_sum(Siege::army($player)['stock']) : 0;
        $secured = $fenceLvl >= 1 && $guards >= 6;

        $slot = (int) floor(now()->timestamp / 3600);
        $picked = $borderOwned[$slot % $borderOwned->count()];

        return [
            'district_id' => (int) $picked->id,
            'district_name' => $picked->name,
            'province_name' => $picked->province_name,
            'secured' => $secured,
            'message' => $secured
                ? "{$picked->province_name} / {$picked->name} sınır hattı güvende (Çit Sv.{$fenceLvl} · {$guards} birlik)."
                : "Sınır tehdidi · {$picked->province_name} / {$picked->name}: Ana kalede Çit kur ve en az 6 birlik hazırla.",
        ];
    }
}



