// 10-Class Ottoman Army Roster, 5 Commander Classes, Tactical Order Combos & Dynamic Weather

export type UnitArchetype = 'infantry' | 'cavalry' | 'musket' | 'sapper' | 'cannon'

// Balanced proportional class cap inside the barracks (always lets players fill 100% capacity with a mix!).
// Example at capacity=10: Infantry <= 4, Cavalry <= 3, Musket <= 3, Cannon <= 3, Sapper <= 1.
// Left completely open during Istanbul prep (80 provinces conquered) so players discover the optimal ratio!
export function unitClassCap(
  unitId: number,
  capacity: number,
  unlockedCount: number,
  types: readonly { archetype: UnitArchetype }[],
  istanbulOpen = false
): number {
  const cap = Math.max(1, Math.floor(capacity || 1))
  if (istanbulOpen || unlockedCount <= 1) return cap
  const arch = types[unitId]?.archetype || 'infantry'
  const baseShare: Record<UnitArchetype, number> = {
    infantry: 0.4,
    cavalry: 0.3,
    musket: 0.3,
    cannon: 0.3,
    sapper: 0.15,
  }
  if (unlockedCount === 2) return Math.max(1, Math.ceil(cap * 0.6))
  if (unlockedCount === 3) return Math.max(1, Math.ceil(cap * 0.45))
  const raw = baseShare[arch] * cap
  return arch === 'sapper' ? Math.max(1, Math.floor(raw)) : Math.max(1, Math.round(raw))
}

export interface TroopClass {
  id: number
  name: string
  shortName: string
  role: string
  archetype: UnitArchetype
  tier: 1 | 2 | 3
  marchOrder: number // 0: Vanguard infantry, 1: Cavalry, 2: Sappers, 3: Musketeers, 4: Artillery
  hp: number
  damage: number
  wallMult: number // Bonus damage multiplier vs fence & towers (Lağımcı / Humbaracı / Topçu)
  cost: number // Gold
  food: number // Food
  sec: number // Training seconds
  minKeep: number
  minOwned: number
  unlockLabel: string
  stopX: number // Target x on battlefield (0..92)
  speed: number // Advance per tick
  rangeX: number // Min x to fire/strike
  slowFire?: boolean // Fires every 2nd beat (artillery)
  colors: [string, string, string] // primary, sky, dark
}

export const ARMY_ROSTER: TroopClass[] = [
  {
    id: 0,
    name: 'Kılıçlı Azap',
    shortName: 'Azap',
    role: 'Ön Hat Piyade',
    archetype: 'infantry',
    tier: 1,
    marchOrder: 0,
    hp: 125,
    damage: 12,
    wallMult: .82,
    cost: 25,
    food: 20,
    sec: 30,
    minKeep: 0,
    minOwned: 1,
    unlockLabel: 'Başlangıç birliği',
    stopX: 91,
    speed: 15,
    rangeX: 74,
    colors: ['#ad4045', '#e27f58', '#582631'],
  },
  {
    id: 1,
    name: 'Akıncı Sipahi',
    shortName: 'Akıncı',
    role: 'Hızlı Süvari',
    archetype: 'cavalry',
    tier: 1,
    marchOrder: 1,
    hp: 105,
    damage: 13,
    wallMult: .9,
    cost: 40,
    food: 20,
    sec: 42,
    minKeep: 2,
    minOwned: 3,
    unlockLabel: 'İç Kale Sv. 2',
    stopX: 90,
    speed: 22,
    rangeX: 70,
    colors: ['#765790', '#cb8e86', '#422748'],
  },
  {
    id: 2,
    name: 'Tüfekli Yeniçeri',
    shortName: 'Yeniçeri',
    role: 'Fitilli Tüfekçi',
    archetype: 'musket',
    tier: 1,
    marchOrder: 3,
    hp: 80,
    damage: 12,
    wallMult: 1,
    cost: 36,
    food: 20,
    sec: 38,
    minKeep: 3,
    minOwned: 5,
    unlockLabel: 'İç Kale Sv. 3',
    stopX: 52,
    speed: 11,
    rangeX: 20,
    colors: ['#297887', '#85bbbc', '#154453'],
  },
  {
    id: 3,
    name: 'Lağımcı Neferi',
    shortName: 'Lağımcı',
    role: 'Çit & Sur Yıkıcı',
    archetype: 'sapper',
    tier: 1,
    marchOrder: 2,
    hp: 98,
    damage: 16,
    wallMult: 2.0,
    cost: 48,
    food: 20,
    sec: 48,
    minKeep: 5,
    minOwned: 8,
    unlockLabel: 'İç Kale Sv. 5',
    stopX: 86,
    speed: 16,
    rangeX: 68,
    colors: ['#b56129', '#e8a864', '#4e2b18'],
  },
  {
    id: 4,
    name: 'Balyemez Topu',
    shortName: 'Balyemez',
    role: 'Sahra Topçusu',
    archetype: 'cannon',
    tier: 1,
    marchOrder: 4,
    hp: 92,
    damage: 28,
    wallMult: 1.35,
    cost: 68,
    food: 22,
    sec: 68,
    minKeep: 8,
    minOwned: 12,
    unlockLabel: 'İç Kale Sv. 8',
    stopX: 20,
    speed: 6,
    rangeX: 0,
    slowFire: true,
    colors: ['#776344', '#eeb166', '#50362d'],
  },
  {
    id: 5,
    name: 'Deli Süvarisi',
    shortName: 'Deliler',
    role: 'Kanatlı Şok Süvari',
    archetype: 'cavalry',
    tier: 2,
    marchOrder: 1,
    hp: 165,
    damage: 22,
    wallMult: 1.15,
    cost: 86,
    food: 26,
    sec: 65,
    minKeep: 10,
    minOwned: 18,
    unlockLabel: 'İç Kale Sv. 10',
    stopX: 90,
    speed: 25,
    rangeX: 70,
    colors: ['#9b2938', '#e58e73', '#491420'],
  },
  {
    id: 6,
    name: 'Humbaracı Ocağı',
    shortName: 'Humbaracı',
    role: 'Elit Sur & Kule Yıkıcı',
    archetype: 'sapper',
    tier: 2,
    marchOrder: 2,
    hp: 148,
    damage: 28,
    wallMult: 2.35,
    cost: 110,
    food: 30,
    sec: 78,
    minKeep: 20,
    minOwned: 35,
    unlockLabel: 'İç Kale Sv. 20',
    stopX: 76,
    speed: 14,
    rangeX: 52,
    colors: ['#c45724', '#f2b866', '#522212'],
  },
  {
    id: 7,
    name: 'Solak Yeniçeri',
    shortName: 'Solak',
    role: 'Padişah Muhafızı',
    archetype: 'musket',
    tier: 2,
    marchOrder: 3,
    hp: 138,
    damage: 26,
    wallMult: 1.1,
    cost: 125,
    food: 30,
    sec: 75,
    minKeep: 30,
    minOwned: 55,
    unlockLabel: 'İç Kale Sv. 30',
    stopX: 56,
    speed: 12,
    rangeX: 22,
    colors: ['#186d78', '#8ad6d0', '#0d3642'],
  },
  {
    id: 8,
    name: 'Kapıkulu Sipahisi',
    shortName: 'Kapıkulu',
    role: 'Altın Zırhlı Süvari',
    archetype: 'cavalry',
    tier: 3,
    marchOrder: 1,
    hp: 240,
    damage: 36,
    wallMult: 1.2,
    cost: 150,
    food: 35,
    sec: 90,
    minKeep: 40,
    minOwned: 80,
    unlockLabel: 'İç Kale Sv. 40',
    stopX: 90,
    speed: 24,
    rangeX: 70,
    colors: ['#a87728', '#ffe194', '#4d3311'],
  },
  {
    id: 9,
    name: 'Büyük Şahi Topu',
    shortName: 'Şahi Topu',
    role: 'Dev Kuşatma Topu',
    archetype: 'cannon',
    tier: 3,
    marchOrder: 4,
    hp: 185,
    damage: 62,
    wallMult: 1.6,
    cost: 190,
    food: 40,
    sec: 110,
    minKeep: 50,
    minOwned: 110,
    unlockLabel: 'Sv. 50 + Şahi',
    stopX: 12,
    speed: 4,
    rangeX: 0,
    slowFire: true,
    colors: ['#8a4b22', '#ffd182', '#3c1e12'],
  },
]

export function isTroopUnlocked(id: number, keepLevel: number, ownedCount: number, sahiReady = false): boolean {
  const u = ARMY_ROSTER[id]
  if (!u) return false
  return keepLevel >= u.minKeep && (id !== 9 || sahiReady)
}

export interface CommanderClass {
  id: number
  title: string
  specialty: string
  minKeep: number
  archetypeBonus?: UnitArchetype[]
  dmgMult: number // e.g. 1.2 for matching archetype
  allPowerBonus: number // flat % power
  armorBonus: number // flat % armor
  critBonus: number // flat % crit
}

export const COMMANDER_CLASSES: CommanderClass[] = [
  {
    id: 0,
    title: 'Yeniçeri Ağası',
    specialty: 'Piyade ve tüfekçiler · +%20 hasar',
    minKeep: 1,
    archetypeBonus: ['infantry', 'musket'],
    dmgMult: 1.2,
    allPowerBonus: 4,
    armorBonus: 0,
    critBonus: 0,
  },
  {
    id: 1,
    title: 'Akıncı Beyi',
    specialty: 'Akıncı, Deli ve Kapıkulu Sipahileri (+%25 Hasar, +%4 Kritik)',
    minKeep: 2,
    archetypeBonus: ['cavalry'],
    dmgMult: 1.25,
    allPowerBonus: 4,
    armorBonus: 0,
    critBonus: 4,
  },
  {
    id: 2,
    title: 'Lağımcıbaşı',
    specialty: 'Lağımcı Neferi ve Humbaracı Ocağı (+%35 Sur/Kule Hasarı)',
    minKeep: 5,
    archetypeBonus: ['sapper'],
    dmgMult: 1.35,
    allPowerBonus: 4,
    armorBonus: 0,
    critBonus: 3,
  },
  {
    id: 3,
    title: 'Topçubaşı',
    specialty: 'Balyemez Topu ve Büyük Şahi Topu (+%30 Gülle Hasarı)',
    minKeep: 8,
    archetypeBonus: ['cannon'],
    dmgMult: 1.3,
    allPowerBonus: 4,
    armorBonus: 0,
    critBonus: 5,
  },
  {
    id: 4,
    title: 'Ordu Müşiri',
    specialty: 'Tüm Ordu Sınıfları (+%15 Güç, +%10 Zırh, +%8 Kritik)',
    minKeep: 60,
    dmgMult: 1.0,
    allPowerBonus: 15,
    armorBonus: 10,
    critBonus: 8,
  },
]

export interface OrderCombo {
  name: string
  dmgMult: number
  takenMult: number
  desc: string
}

export function evaluateOrderCombo(prev: number | undefined, current: number): OrderCombo | null {
  if (prev === undefined) return null
  if (prev === 1 && current === 0) return { name: 'Gedik Hücumu', dmgMult: 1.3, takenMult: 0.9, desc: 'Kuleler sustuktan sonra yıkıcı hücum (+%30 hasar)' }
  if (prev === 3 && current === 4) return { name: 'Turan Kıskacı', dmgMult: 1.35, takenMult: 0.75, desc: 'Baraj sonrası kanat baskını (+%35 hasar, −%25 kayıp)' }
  if (prev === 2 && current === 3) return { name: 'Demir Siper Ateşi', dmgMult: 1.25, takenMult: 0.8, desc: 'Kalkan hattı gerisinden top ateşi (+%25 hasar)' }
  if (prev === 4 && current === 0) return { name: 'Yıldırım Yarma', dmgMult: 1.25, takenMult: 0.92, desc: 'Hilal sonrası cepheden yarma (+%25 hasar)' }
  if (prev === 0 && current === 2) return { name: 'Düzenli Kalkan Hattı', dmgMult: 1.05, takenMult: 0.65, desc: 'Hücum sonrası zayiatı kesen savunma (−%35 kayıp)' }
  return null
}

// Balanced Weather Cycle changing every 90 seconds (50% sunny, rotating through mist, rain, snow, storm)
export const WEATHER_SEQUENCE = [0, 0, 3, 1, 0, 2, 0, 4] as const
export const WEATHER_META: Record<number, { name: string; icon: string; note: string }> = {
  0: { name: 'Güneşli', icon: '☀', note: 'Açık gökyüzü · Görüş net, her 90 sn’de hava değişir.' },
  1: { name: 'Yağmurlu', icon: '🌧', note: 'Anadolu sağanağı · Hava durumu 90 saniyede bir otomatik değişir.' },
  2: { name: 'Karlı', icon: '❄', note: 'Yüksek yayla karı · Hava durumu 90 saniyede bir otomatik değişir.' },
  3: { name: 'Sisli', icon: '🌫', note: 'Sabah sisi · Hava durumu 90 saniyede bir otomatik değişir.' },
  4: { name: 'Fırtına', icon: '⛈', note: 'Şimşekli fırtına · Kısa süre sonra güneş açacak.' },
}
