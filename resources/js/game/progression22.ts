// Progressive Rank, Unit Unlocks, Per-Castle Discoveries & 8-Stage Epic Istanbul Conquest Chain
import { ARMY_ROSTER, isTroopUnlocked } from './roster26'
import { L, translateText } from './i18n'

export interface RankTier {
  title: string
  minCastles: number
  powerBonus: number
  critBonus: number
  workerBonus: number
}

// Commander Ranks strictly determined by Conquered Castles (Fethedilen Kale Sayısı)!
// Each new Dynasty Rank grants +1 permanent worker!
export const RANKS: RankTier[] = [
  { title: 'Nefer', minCastles: 1, powerBonus: 0, critBonus: 4, workerBonus: 0 },
  { title: 'Bölükbaşı', minCastles: 3, powerBonus: 5, critBonus: 7, workerBonus: 1 },
  { title: 'Sancak Beyi', minCastles: 7, powerBonus: 10, critBonus: 10, workerBonus: 2 },
  { title: 'Uç Beyi', minCastles: 15, powerBonus: 15, critBonus: 13, workerBonus: 3 },
  { title: 'Beylerbeyi', minCastles: 35, powerBonus: 22, critBonus: 17, workerBonus: 4 },
  { title: 'Vezir', minCastles: 80, powerBonus: 30, critBonus: 21, workerBonus: 5 },
  { title: 'Serdar-ı Ekrem', minCastles: 600, powerBonus: 40, critBonus: 26, workerBonus: 6 },
  { title: 'Fatih', minCastles: 973, powerBonus: 55, critBonus: 32, workerBonus: 7 },
]

export function getRank(castles: number) {
  let current = RANKS[0]
  let next: RankTier | null = RANKS[1]
  for (let i = 0; i < RANKS.length; i++) {
    if (castles >= RANKS[i].minCastles) {
      current = RANKS[i]
      next = RANKS[i + 1] ?? null
    }
  }
  const span = next ? Math.max(1, next.minCastles - current.minCastles) : 1
  const pct = next ? Math.min(100, Math.round(((castles - current.minCastles) / span) * 100)) : 100
  return { current, next, pct }
}

export interface UnitUnlockRule {
  minKeep: number
  minOwned: number
  label: string
}

export const UNIT_UNLOCKS: UnitUnlockRule[] = ARMY_ROSTER.map((u) => ({
  minKeep: u.minKeep,
  minOwned: u.minOwned,
  label: u.unlockLabel,
}))

export function isUnitUnlocked(typeIndex: number, keepLevel: number, ownedCount: number, sahiReady = false): boolean {
  return isTroopUnlocked(typeIndex, keepLevel, ownedCount, sahiReady)
}

// 8-Stage Historical Istanbul Conquest Chain (NOT a regular 1-battle province!)
export type IstanbulStageId = 'rumeli' | 'donanma' | 'halic' | 'mancinik' | 'dis_sur' | 'ic_kale_1' | 'ic_kale_2' | 'fatih_son'

export interface IstanbulMilestone {
  id: IstanbulStageId
  step: number
  kind: 'prep' | 'battle'
  title: string
  subtitle: string
  effect: string
  minKeep: number
  minProvinces: number
  minMen?: number
  minShips?: number
  minDiversity?: number
  cost: [number, number, number, number] // gold, food, wood, stone
}

export const ISTANBUL_STAGES: IstanbulMilestone[] = [
  {
    id: 'rumeli',
    step: 1,
    kind: 'prep',
    title: '1. Rumeli Hisarı’nın Fethi ve İnşası',
    subtitle: 'Boğaz’ın Avrupa yakasında Rumeli Hisarı’nı kurarak Karadeniz ikmal hattını tamamen kes',
    effect: 'Ordu gücü +%8 · Boğaz ablukası başlar',
    minKeep: 65,
    minProvinces: 65,
    cost: [1200, 800, 1400, 1600],
  },
  {
    id: 'donanma',
    step: 2,
    kind: 'prep',
    title: '2. En Son Seviye Donanma Görevi',
    subtitle: 'İstanbul dışındaki 26 kıyı ilinin tamamında Liman Sv. 3 kur; en az 26 hasarsız Sv. 3 Bombardıman Gemisi hazırla',
    effect: 'Haliç çıkarma ve deniz bombardımanı kilidi açılır',
    minKeep: 72,
    minProvinces: 72,
    minShips: 26,
    cost: [1600, 1000, 2000, 1400],
  },
  {
    id: 'halic',
    step: 3,
    kind: 'prep',
    title: '3. Gemileri Karadan Haliç’e İndirme',
    subtitle: 'Beyoğlu/Pera sırtlarından yağlı kızaklarla 41 adet hasarsız Sv. 3 Bombardıman Gemisini karadan Haliç sularına indir',
    effect: 'Karadan kızak rotası açılır · İstanbul sur direnci −%15',
    minKeep: 76,
    minProvinces: 76,
    minShips: 41,
    cost: [2000, 1200, 2400, 1600],
  },
  {
    id: 'mancinik',
    step: 4,
    kind: 'prep',
    title: '4. Mancınık & Okçu Kulelerinin İnşası',
    subtitle: 'Sur önüne hareketli kuşatma kuleleri, ağır mancınıklar ve okçu siperleri kurarak dış hattı yumuşat',
    effect: 'Kule baskısı kurulur · Sur & kule hasarı +%15',
    minKeep: 78,
    minProvinces: 78,
    minMen: 120000,
    minDiversity: 3,
    cost: [2400, 1400, 2800, 2000],
  },
  {
    id: 'dis_sur',
    step: 5,
    kind: 'battle',
    title: '5. Şahi Topları & Dış Surların Yıkılması',
    subtitle: 'Edirne’de dev Şahi toplarını döktür; en az 3 farklı birlik çeşidiyle Theodosius Dış Surları’nı yık',
    effect: 'Şahi Topu doktrini açılır (+%40 top hasarı) · Dış surlar çöker',
    minKeep: 79,
    minProvinces: 79,
    minMen: 150000,
    minDiversity: 3,
    cost: [2800, 1800, 2400, 2800],
  },
  {
    id: 'ic_kale_1',
    step: 6,
    kind: 'battle',
    title: '6. 1. İç Kalenin (Orta Sur) Fethi',
    subtitle: 'Çevre İstanbul ilçelerini güvende tut; en az 4 birlik çeşidiyle 1. İç Kale hattını ele geçir',
    effect: 'Orta sur hattı aşılır · Topkapı gediği açılır',
    minKeep: 80,
    minProvinces: 80,
    minMen: 220000,
    minDiversity: 4,
    cost: [3200, 2200, 2600, 3000],
  },
  {
    id: 'ic_kale_2',
    step: 7,
    kind: 'battle',
    title: '7. 2. İç Kalenin (Haliç / Blakhernai) Fethi',
    subtitle: '26+ hasarsız Sv. 3 gemilik Haliç donanması ve 5 çeşit dengeli orduyla 2. İç Kale tabyalarını düşür',
    effect: 'Son iç kalede dev gedikler açılır · Fatih yolu hazır',
    minKeep: 80,
    minProvinces: 80,
    minMen: 260000,
    minShips: 26,
    minDiversity: 5,
    cost: [3800, 2600, 3000, 3400],
  },
  {
    id: 'fatih_son',
    step: 8,
    kind: 'battle',
    title: '8. Gedikler Açılmış Son İç Kale — Kostantiniyye Fethi',
    subtitle: '300.000+ kişilik 5 çeşit dengeli ordu ve 26+ hasarsız Sv. 3 gemilik filoyla gir; zafer son stratejine bağlıdır!',
    effect: '81. Fetih tamamlanır · Oran gösterilmez, zafer son taktiğe bağlı!',
    minKeep: 80,
    minProvinces: 80,
    minMen: 300000,
    minShips: 26,
    minDiversity: 5,
    cost: [4500, 3200, 3600, 4000],
  },
]

export function istanbulPrepsCount(fatih: Record<string, boolean>): number {
  return ISTANBUL_STAGES.filter((st) => !!fatih[st.id]).length
}

// Ready for the final Fatih assault once stages 1..7 are complete!
export function istanbulReady(fatih: Record<string, boolean>): boolean {
  return Boolean(fatih.rumeli && fatih.donanma && fatih.halic && fatih.mancinik && fatih.dis_sur && fatih.ic_kale_1 && fatih.ic_kale_2)
}

export interface CastleDiscovery {
  title: string
  detail: string
  badge: string
  bag?: [number, number, number, number]
  xp?: number
  chests?: number
  freeUnit?: number
  isUnlock?: boolean
}

const UNIT_DISCOVERY_COPY: Record<
  number,
  {
    title: [string, string]
    castleLead: (place: string) => string
    keepLead: (source: string) => string
  }
> = {
  1: {
    title: ['Akıncı Sipahi Harası Açıldı!', 'Akinci Cavalry Stables Unlocked!'],
    castleLead: (p) => L(`${p} ahırlarında safkan akıncı atları bulundu.`, `Swift warhorses were captured in the stables of ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle hanlığın süvari harası kuruldu.`, `Upgrading ${translateText(s)} established your Khanate’s cavalry stables.`),
  },
  2: {
    title: ['Tüfekli Yeniçeri Ocağı Açıldı!', 'Janissary Musketeer Corps Unlocked!'],
    castleLead: (p) => L(`${p} cephaneliğinden fitilli tüfek kalıpları çıktı.`, `Matchlock musket molds were seized from the armory of ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle yeniçeri tüfek talimhanesi açıldı.`, `Upgrading ${translateText(s)} opened the Janissary musket firing grounds.`),
  },
  3: {
    title: ['Lağımcı Ocağı Açıldı!', 'Sapper Engineering Corps Unlocked!'],
    castleLead: (p) => L(`${p} surlarının altında lağım tünelleri ve barut ustaları bulundu.`, `Siege tunnels and powder masters were recruited beneath ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle sur yıkan lağımcı bölüğü kuruldu.`, `Upgrading ${translateText(s)} formed the wall-breaching sapper corps.`),
  },
  4: {
    title: ['Balyemez Top Dökümhanesi Açıldı!', 'Balyemez Field Foundry Unlocked!'],
    castleLead: (p) => L(`${p} kalesinde tunç sahra topu kalıpları ele geçirildi.`, `Bronze field-cannon molds were captured inside ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle tophane döküm ocağı faaliyete geçti.`, `Upgrading ${translateText(s)} ignited the imperial cannon foundry.`),
  },
  5: {
    title: ['Deli Süvarisi Ocağı Açıldı!', 'Winged Deli Cavalry Unlocked!'],
    castleLead: (p) => L(`${p} uç boylarından kanatlı deliler sancağının altına katıldı.`, `Fearless winged shock riders from the frontier of ${p} joined your banner.`),
    keepLead: (s) => L(`${s} yükseltmesiyle kanatlı şok süvarileri orduna katıldı.`, `Upgrading ${translateText(s)} rallied winged shock cavalry to your army.`),
  },
  6: {
    title: ['Humbaracı Ocağı Açıldı!', 'Humbaraci Bombardiers Unlocked!'],
    castleLead: (p) => L(`${p} baruthanesinde humbara ustaları bulundu.`, `Elite explosive-mortar masters were recruited from ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle elit sur yıkıcı humbaracı ocağı kuruldu.`, `Upgrading ${translateText(s)} formed the elite wall-shattering bombardiers.`),
  },
  7: {
    title: ['Solak Yeniçeri Bölüğü Açıldı!', 'Imperial Solak Guard Unlocked!'],
    castleLead: (p) => L(`${p} garnizonundan seçkin solak nişancıları katıldı.`, `Elite Solak marksmen joined your ranks from ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle seçkin solak tüfekçi bölüğü açıldı.`, `Upgrading ${translateText(s)} unlocked the Sultan’s elite Solak guard.`),
  },
  8: {
    title: ['Kapıkulu Sipahisi Açıldı!', 'Kapikulu Heavy Cavalry Unlocked!'],
    castleLead: (p) => L(`${p} zırhhanelerinde ağır süvari zırhları ele geçirildi.`, `Gilded heavy cavalry armor was recovered from ${p}.`),
    keepLead: (s) => L(`${s} yükseltmesiyle zırhlı kapıkulu süvari ocağı kuruldu.`, `Upgrading ${translateText(s)} formed the gilded Kapikulu heavy cavalry.`),
  },
  9: {
    title: ['Büyük Şahi Topu Açıldı!', 'Great Shahi Cannon Unlocked!'],
    castleLead: (p) => L(`${p} dökümhanesinde dev Şahi kuşatma topları tamamlandı.`, `Colossal Shahi siege cannons were cast at the foundry of ${p}.`),
    keepLead: (s) => L(`${s} hazırlığıyla İstanbul surlarını yıkan Büyük Şahi Topu açıldı.`, `Completing ${translateText(s)} unlocked the Great Shahi Cannon built to shatter İstanbul’s walls.`),
  },
}

export function makeUnitUnlockDiscovery(unitId: number, place: string, fromKeep = false): CastleDiscovery {
  const unit = ARMY_ROSTER[unitId]
  const copy = UNIT_DISCOVERY_COPY[unitId]
  if (!unit || !copy) {
    return {
      title: L('Yeni Birlik Sınıfı Açıldı!', 'New Unit Class Unlocked!'),
      detail: L(`${place} fethiyle yeni birlikler kışlada eğitime hazır.`, `Conquering ${place} unlocked new units in the Barracks.`),
      badge: L('YENİ BİRLİK', 'NEW UNIT'),
      xp: 45,
      isUnlock: true,
    }
  }
  const lead = fromKeep ? copy.keepLead(place) : copy.castleLead(place)
  const unitName = translateText(unit.name)
  const unitRole = translateText(unit.role)
  const unitShort = translateText(unit.shortName).toUpperCase()
  return {
    title: L(copy.title[0], copy.title[1]),
    detail: L(`${lead} Artık Kışla’da ${unit.name} (${unit.role}) eğitebilirsin!`, `${lead} You can now train ${unitName} (${unitRole}) in the Barracks!`),
    badge: L(`YENİ BİRLİK · ${unit.shortName.toUpperCase()}`, `NEW UNIT · ${unitShort}`),
    xp: 40 + unitId * 10,
    freeUnit: unitId,
    isUnlock: true,
  }
}

export function rollCastleDiscovery(ownedCount: number, districtName: string, keepLevel: number, sahiReady = false): CastleDiscovery {
  const exactUnlock = ARMY_ROSTER.find((u) => u.id > 0 && u.id < 9 && u.minOwned === ownedCount && isTroopUnlocked(u.id, keepLevel, ownedCount, sahiReady))
  if (exactUnlock) return makeUnitUnlockDiscovery(exactUnlock.id, districtName, false)

  const pool: CastleDiscovery[] = [
    {
      title: L('Gizli Kale Hazinesi!', 'Hidden Castle Treasury!'),
      detail: L(`${districtName} mahzenlerinde saklı altın keseleri ve erzak ambarı bulundu.`, `Hidden gold pouches and grain stores were found in the vaults of ${districtName}.`),
      badge: L('HAZİNE KEŞFİ', 'TREASURE FOUND'),
      bag: [75, 55, 40, 40],
      xp: 25,
    },
    {
      title: L('Tımarlı Destek Birliği', 'Timarli Volunteer Regiment'),
      detail: L(`${districtName} civarındaki gönüllü akıncılar orduna katıldı!`, `Volunteer riders near ${districtName} rallied to your banner!`),
      badge: L('GÖNÜLLÜ BİRLİK', 'VOLUNTEER TROOPS'),
      freeUnit: isTroopUnlocked(1, keepLevel, ownedCount, sahiReady) ? 1 : 0,
      xp: 25,
    },
    {
      title: L('Usta Duvarcı Loncası', 'Master Masons Guild'),
      detail: L(`${districtName} taş ustaları kalene malzeme ve inşa tecrübesi kazandırdı.`, `Stone masons from ${districtName} delivered supplies and craftsmanship to your keep.`),
      badge: L('MİMARİ KEŞİF', 'MASONRY BONUS'),
      bag: [45, 35, 70, 80],
      xp: 30,
    },
    {
      title: L('Kervansaray Ganimeti', 'Caravanserai Spoils'),
      detail: L(`${districtName} kervan yolundaki vergi sandıkları hazinene eklendi.`, `Tax chests from the trade road near ${districtName} were added to your treasury.`),
      badge: L('KERVAN GANİMETİ', 'CARAVAN LOOT'),
      bag: [85, 65, 45, 35],
      chests: 1,
      xp: 30,
    },
  ]
  return pool[ownedCount % pool.length]
}
