// Unified Titles & Honors Engine for BOTH the Player AND all AI Rival Beyliks!
// Computes Dynasty Rank (by castle count), Regional Conqueror titles (7 Regions),
// Province count, and Istanbul Fatih status — visible everywhere (Rankings, Map, Raid, Diplomacy).

import { getRank } from './progression22'
import { completedRegions, REGIONS_7 } from './regions7'
import { groups, istanbulId } from './realm20'
import { L, translateText } from './i18n'

export interface RealmTitleProfile {
  castles: number
  provinces: number
  crownedProvs: number[]
  rankTitle: string
  isIstanbulFatih: boolean
  regionTitles: string[]
  regionCount: number
  headlineTitle: string
  badges: string[]
  shortTag: string
}

export function crownedProvincesOf(ownedIds: number[]): number[] {
  if (!ownedIds || !ownedIds.length) return []
  const set = new Set(ownedIds)
  const out: number[] = []
  for (const g of groups) {
    if (g.ids.length > 0 && g.ids.every((id) => set.has(id))) out.push(g.id)
  }
  return out
}

export function computeRealmTitles(ownedIds: number[], precomputedCrowned?: number[]): RealmTitleProfile {
  const list = Array.isArray(ownedIds) ? ownedIds : []
  const castles = list.length
  const crownedProvs = precomputedCrowned ? precomputedCrowned.slice() : crownedProvincesOf(list)
  const provinces = crownedProvs.length
  const rankTitle = castles > 0 ? translateText(getRank(castles).current.title) : L('Dağıldı', 'Fallen')
  const isIstanbulFatih = list.includes(istanbulId) || crownedProvs.includes(34)
  const doneRegs = completedRegions(crownedProvs)
  const regionTitles = doneRegs.map((r) => translateText(r.title))
  const regionCount = doneRegs.length

  const fatihLbl = L('İstanbul Fatihi', 'Conqueror of İstanbul')
  const badges: string[] = []
  if (isIstanbulFatih) badges.push(fatihLbl)
  if (castles > 0) badges.push(rankTitle)
  for (const rt of regionTitles) badges.push(rt)
  if (provinces > 0 && badges.length < 3) badges.push(L(provinces + ' İl Hâkimi', provinces + ' Prov. Ruler'))

  // Highest prestige single-line title for compact badges (Map, Raid Banner, Legend)
  const headlineTitle = isIstanbulFatih
    ? fatihLbl
    : regionTitles.length > 0
      ? regionTitles[0]
      : rankTitle

  const shortTag = isIstanbulFatih
    ? '👑 ' + fatihLbl
    : regionTitles.length > 0
      ? '★ ' + regionTitles[0]
      : rankTitle

  return {
    castles,
    provinces,
    crownedProvs,
    rankTitle,
    isIstanbulFatih,
    regionTitles,
    regionCount,
    headlineTitle,
    badges,
    shortTag,
  }
}

// Unique prestige titles awarded when an AI rival beylik is completely eliminated (0 castles remaining!)
export const BOT_CONQUERED_TITLES: [string, string][] = [
  ['Kızıl Börü Fatihi', 'Conqueror of Kızıl Börü'],
  ['Gökdoğan Serdarı', 'Serdar of Gökdoğan'],
  ['Mor Hilal Muzafferi', 'Victor of Mor Hilal'],
  ['Kehribar Hâkimi', 'Ruler of Kehribar'],
]

export function conqueredBotTitlesOf(lands: number[][] | undefined): string[] {
  if (!Array.isArray(lands)) return []
  const out: string[] = []
  for (let i = 0; i < BOT_CONQUERED_TITLES.length; i++) {
    if (Array.isArray(lands[i]) && lands[i].length === 0) {
      out.push(L(BOT_CONQUERED_TITLES[i][0], BOT_CONQUERED_TITLES[i][1]))
    }
  }
  return out
}

// Find which AI beylik (if any) currently holds full control of each geographical region
export function rivalRegionOwners(lands: number[][], factionList: readonly { name: string; color: string }[]): Record<string, { bot: number; name: string; color: string; title: string }> {
  const out: Record<string, { bot: number; name: string; color: string; title: string }> = {}
  if (!Array.isArray(lands)) return out
  lands.forEach((ids, idx) => {
    const f = factionList[idx]
    if (!f || !ids?.length) return
    const crowned = crownedProvincesOf(ids)
    if (!crowned.length) return
    const set = new Set(crowned)
    for (const r of REGIONS_7) {
      if (r.provinces.every((pid) => set.has(pid))) {
        out[r.id] = { bot: idx, name: f.name + ' ' + L('Beyliği', 'Beylik'), color: f.color, title: translateText(r.title) }
      }
    }
  })
  return out
}
