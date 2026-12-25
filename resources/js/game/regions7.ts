// Official 7 Geographical Regions of Turkey ("Bölge Fatihi" System)
// Every province (plate 01..81) belongs to one region.
// Conquering all provinces of a region grants a permanent +8% castle defense bonus (up to +56%),
// Region Conqueror title, chests, gold, and a dedicated regional medal & leaderboard!

export interface GeoRegion7 {
  id: 'marmara' | 'ege' | 'akdeniz' | 'ic_anadolu' | 'karadeniz' | 'dogu_anadolu' | 'guneydogu'
  name: string
  title: string
  rankTitle: string
  color: string
  defenseBonusPct: number
  rewardGold: number
  rewardChests: number
  provinces: number[]
}

export const REGIONS_7: GeoRegion7[] = [
  {
    id: 'marmara',
    name: 'Marmara Bölgesi',
    title: 'Marmara Fatihi',
    rankTitle: 'Marmara Fatihleri',
    color: '#f2c265',
    defenseBonusPct: 8,
    rewardGold: 450,
    rewardChests: 4,
    provinces: [10, 11, 16, 17, 22, 34, 39, 41, 54, 59, 77],
  },
  {
    id: 'ege',
    name: 'Ege Bölgesi',
    title: 'Ege Fatihi',
    rankTitle: 'Ege Fatihleri',
    color: '#5ec9e6',
    defenseBonusPct: 8,
    rewardGold: 320,
    rewardChests: 3,
    provinces: [3, 9, 20, 35, 43, 45, 48, 64],
  },
  {
    id: 'akdeniz',
    name: 'Akdeniz Bölgesi',
    title: 'Akdeniz Fatihi',
    rankTitle: 'Akdeniz Fatihleri',
    color: '#ff9b6a',
    defenseBonusPct: 8,
    rewardGold: 320,
    rewardChests: 3,
    provinces: [1, 7, 15, 31, 32, 33, 46, 80],
  },
  {
    id: 'ic_anadolu',
    name: 'İç Anadolu Bölgesi',
    title: 'İç Anadolu Fatihi',
    rankTitle: 'İç Anadolu Fatihleri',
    color: '#e8b96a',
    defenseBonusPct: 8,
    rewardGold: 380,
    rewardChests: 3,
    provinces: [6, 18, 26, 38, 40, 42, 50, 51, 58, 66, 68, 70, 71],
  },
  {
    id: 'karadeniz',
    name: 'Karadeniz Bölgesi',
    title: 'Karadeniz Fatihi',
    rankTitle: 'Karadeniz Fatihleri',
    color: '#57d49c',
    defenseBonusPct: 8,
    rewardGold: 420,
    rewardChests: 4,
    provinces: [5, 8, 14, 19, 28, 29, 37, 52, 53, 55, 57, 60, 61, 67, 69, 74, 78, 81],
  },
  {
    id: 'dogu_anadolu',
    name: 'Doğu Anadolu Bölgesi',
    title: 'Doğu Anadolu Fatihi',
    rankTitle: 'Doğu Anadolu Fatihleri',
    color: '#b494ff',
    defenseBonusPct: 8,
    rewardGold: 400,
    rewardChests: 4,
    provinces: [4, 12, 13, 23, 24, 25, 30, 36, 44, 49, 62, 65, 75, 76],
  },
  {
    id: 'guneydogu',
    name: 'Güneydoğu Anadolu Bölgesi',
    title: 'Güneydoğu Fatihi',
    rankTitle: 'Güneydoğu Fatihleri',
    color: '#ff7e7e',
    defenseBonusPct: 8,
    rewardGold: 340,
    rewardChests: 3,
    provinces: [2, 21, 27, 47, 56, 63, 72, 73, 79],
  },
]

const provinceToRegion = new Map<number, GeoRegion7>()
for (const r of REGIONS_7) {
  for (const pid of r.provinces) provinceToRegion.set(pid, r)
}

export function regionOfProvince(provinceId: number): GeoRegion7 {
  return provinceToRegion.get(provinceId) || REGIONS_7[3]
}

export interface RegionProgress {
  region: GeoRegion7
  crowned: number
  total: number
  completed: boolean
  pct: number
}

export function computeRegionProgress(crownedProvinces: number[]): RegionProgress[] {
  const set = new Set(crownedProvinces)
  return REGIONS_7.map((region) => {
    const crowned = region.provinces.filter((pid) => set.has(pid)).length
    const total = region.provinces.length
    return {
      region,
      crowned,
      total,
      completed: crowned >= total,
      pct: Math.round((crowned / Math.max(1, total)) * 100),
    }
  })
}

export function completedRegions(crownedProvinces: number[]): GeoRegion7[] {
  return computeRegionProgress(crownedProvinces)
    .filter((x) => x.completed)
    .map((x) => x.region)
}

export function regionDefenseBonusPct(crownedProvinces: number[]): number {
  return completedRegions(crownedProvinces).reduce((sum, r) => sum + r.defenseBonusPct, 0)
}
