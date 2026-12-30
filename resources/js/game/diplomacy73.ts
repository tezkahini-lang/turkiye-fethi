// v0.76 Envoy Diplomacy, Peaceful District Surrender & Rare (~0.5%) Gold Buyout Engine
// Strict Rules:
//   - NEVER surrenders ANY Province Center (İl Kalesi ALWAYS fought by war!)
//   - NEVER surrenders Marmara Region (incl. İstanbul), 30 Metropolitan cities, sea-only/islands, or uprisings
//   - Penultimate district (last remaining non-center district before İl Kalesi) in eligible provinces surrenders peacefully
//   - 7 small Anatolian provinces' non-center districts can surrender together (leaving their İl Kalesi for battle)
//   - 90 small Anatolian non-center castles can surrender peacefully
//   - 5 rare (~0.5% of 973) castles offer a secret Gold Buyout deal through the envoy!

import { all, district, province, groups, provinceCenterSet, isSeaOnly } from './realm20'
import { islands44 } from './cities44'
import { L } from './i18n'

export const MARMARA_EXCLUDED_PROVINCES = new Set<number>([10, 11, 16, 17, 22, 34, 39, 41, 54, 59, 77])

export const METRO_EXCLUDED_PROVINCES = new Set<number>([
  1, 6, 7, 9, 10, 16, 20, 21, 25, 26, 27, 31, 33, 34, 35, 38,
  41, 42, 44, 45, 46, 47, 48, 52, 54, 55, 59, 61, 63, 65,
])

// 7 small non-Marmara, non-metropolitan Anatolian provinces (their surrounding districts surrender; İl Kalesi fought!)
export const SMALL_SURRENDER_PROVINCES = new Set<number>([69, 74, 76, 79, 29, 75, 78])
// 4 smallest Anatolian provinces (Bayburt 3, Bartın 4, Iğdır 4, Kilis 4) — kept as fallback/legacy reference
export const BUYOUT_SMALL_PROVINCES = new Set<number>([69, 74, 76, 79])

// Per-player unique set of 4 Anatolian non-Marmara, non-Metro province centers eligible for a 60%-storage Gold Buyout!
const BUYOUT_CANDIDATE_PROVINCES: number[] = groups
  .filter((g) => g.id !== 34 && !MARMARA_EXCLUDED_PROVINCES.has(g.id) && !METRO_EXCLUDED_PROVINCES.has(g.id) && g.ids.length >= 2)
  .map((g) => g.id)

export function playerBuyoutProvinces(seed: number | string, originProvinceId = 0): Set<number> {
  const pool = BUYOUT_CANDIDATE_PROVINCES.filter((pid) => pid !== originProvinceId)
  let h = 2166136261 >>> 0
  const sStr = String(seed || 'akin')
  for (let i = 0; i < sStr.length; i++) {
    h ^= sStr.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  const picked = new Set<number>()
  let idx = 0
  while (picked.size < Math.min(4, pool.length) && idx < pool.length * 4) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0
    picked.add(pool[h % pool.length])
    idx++
  }
  return picked
}

export function calcProvinceBuyoutPrice(goldCap: number): number {
  const cap = Math.max(0, Number(goldCap) || 0)
  return Math.max(100, Math.round((cap * 0.60) / 10) * 10)
}

export function isProvinceDiplomacyExcluded(provinceId: number): boolean {
  return MARMARA_EXCLUDED_PROVINCES.has(provinceId) || METRO_EXCLUDED_PROVINCES.has(provinceId)
}

export function isDistrictDiplomacyExcluded(districtId: number, uprisingIds: number[] = []): boolean {
  const d = district(districtId)
  if (!d) return true
  // Province Centers (İl Kalesi) ALWAYS require war — NEVER peaceful surrender!
  if (provinceCenterSet.has(districtId)) return true
  if (isProvinceDiplomacyExcluded(d.province_id)) return true
  if (isSeaOnly(districtId) || islands44.has(districtId)) return true
  if (uprisingIds.includes(districtId)) return true
  return false
}

// Eligible non-center Anatolian districts sorted by area
const eligibleNonCenter = all
  .filter(
    (d) =>
      !provinceCenterSet.has(d.id) &&
      !isProvinceDiplomacyExcluded(d.province_id) &&
      !SMALL_SURRENDER_PROVINCES.has(d.province_id) &&
      !isSeaOnly(d.id) &&
      !islands44.has(d.id)
  )
  .slice()
  .sort((a, b) => a.area - b.area || a.id - b.id)

// 90 smallest non-center Anatolian castles eligible for peaceful surrender
export const SMALL_SURRENDER_CASTLES: Set<number> = new Set(eligibleNonCenter.slice(0, 90).map((d) => d.id))

// Rare ~0.5% of 973 (~5 castles) offering a secret Gold Buyout through the envoy (non-overlapping with free surrender!)
const midRangeForGold = eligibleNonCenter.slice(95, 195)
export const GOLD_BUYOUT_CASTLES: Set<number> = new Set(
  [0, 20, 40, 60, 80].map((idx) => midRangeForGold[idx]?.id).filter((id): id is number => !!id)
)

export type EnvoySurrenderKind = 'penultimate_district' | 'small_province_districts' | 'small_castle' | 'gold_buyout'

export interface EnvoyOutcome {
  surrendered: boolean
  goldOffer?: number
  kind?: EnvoySurrenderKind
  acquiredIds: number[]
  targetName: string
  provinceName: string
  provinceId: number
  headline: string
  message: string
  tribute: [number, number, number, number]
  xp: number
}

export function evaluateEnvoyNegotiation(params: {
  districtId: number
  owned: number[]
  originProvinceId: number
  uprisingIds: number[]
  totalForceSquads: number
  currentGold?: number
  goldCap?: number
  buyoutSeed?: number | string
  buyoutRejected?: number[]
}): EnvoyOutcome {
  const {
    districtId,
    owned,
    originProvinceId,
    uprisingIds,
    totalForceSquads,
    goldCap = 1000,
    buyoutSeed = '',
    buyoutRejected = [],
  } = params
  const rejectedSet = new Set(buyoutRejected)
  const d = district(districtId)
  const targetName = d?.name || L('Kale', 'Castle')
  const provinceId = d?.province_id || 0
  const provinceName = province(provinceId) || ''

  const refused = (): EnvoyOutcome => ({
    surrendered: false,
    acquiredIds: [],
    targetName,
    provinceName,
    provinceId,
    headline: L(`${targetName} Teslim Olmayı Reddetti!`, `${targetName} Refused to Surrender!`),
    message: L(
      `Elçimiz ${targetName} kalesinden döndü. Kale muhafızları teslim olmayı reddetti — artık savaşarak alacağız!`,
      `Our envoy returned from ${targetName}. The garrison refused to yield — we shall take it by force!`
    ),
    tribute: [0, 0, 0, 0],
    xp: 0,
  })

  const ownedSet = new Set(owned)
  const g = groups.find((x) => x.id === provinceId)
  if (!g) return refused()

  // Remaining non-center (surrounding district) castles in this province
  const remainingSubs = g.ids.filter(
    (id) => !provinceCenterSet.has(id) && !ownedSet.has(id) && !uprisingIds.includes(id)
  )

  // SPECIAL: Per-player unique set of 4 Anatolian province centers offer peaceful buyout for 60% of Gold Storage Capacity once ALL sub-districts are conquered!
  // If previously explicitly rejected by the player, NO second offer is ever made.
  const myBuyoutProvs = buyoutSeed ? playerBuyoutProvinces(buyoutSeed, originProvinceId) : BUYOUT_SMALL_PROVINCES
  if (
    provinceCenterSet.has(districtId) &&
    myBuyoutProvs.has(provinceId) &&
    !rejectedSet.has(districtId) &&
    remainingSubs.length === 0 &&
    !uprisingIds.includes(districtId)
  ) {
    const price = calcProvinceBuyoutPrice(goldCap)
    return {
      surrendered: false,
      goldOffer: price,
      kind: 'gold_buyout',
      acquiredIds: [districtId],
      targetName,
      provinceName,
      provinceId,
      headline: L(`${provinceName} İl Kalesi Barış Teklifi!`, `${provinceName} Fortress Peace Offer!`),
      message: L(
        `${provinceName} ilinin tüm ilçeleri fethedildi! İl beyi altın depo kapasitenin %60’ı (${price} Altın) karşılığında ${targetName} kalesini 24 saat içinde savaşmadan teslim etmeyi teklif ediyor. Reddedersen ikinci bir teklif sunulmaz.`,
        `All districts of ${provinceName} are conquered! The lord offers to yield ${targetName} peacefully within 24 hours for 60% of your gold storage capacity (${price} Gold). Rejecting ends future offers.`
      ),
      tribute: [0, 30, 30, 25],
      xp: 45,
    }
  }

  if (!d || isDistrictDiplomacyExcluded(districtId, uprisingIds)) {
    return refused()
  }

  // RARE GOLD BUYOUT (~0.5% of districts): Envoy brings a secret gold-buyout offer based on 60% storage capacity!
  if (GOLD_BUYOUT_CASTLES.has(districtId) && !rejectedSet.has(districtId) && owned.length >= 4) {
    const price = Math.max(200, Math.round((goldCap * 0.60) / 10) * 10)
    return {
      surrendered: false,
      goldOffer: price,
      kind: 'gold_buyout',
      acquiredIds: [districtId],
      targetName,
      provinceName,
      provinceId,
      headline: L(`${targetName} Kalesinden Altınla Teslim Teklifi!`, `Gold Surrender Offer from ${targetName}!`),
      message: L(
        `Elçimiz ${targetName} (${provinceName}) kalesinden gizli bir teklifle döndü: Kale beyi altın depo kapasitenin %60’ı (${price} Altın) karşılığında kaleyi 24 saat içinde savaşsız teslim etmeye razı! Reddedersen bir daha teklif yapılmaz.`,
        `Our envoy returned from ${targetName} (${provinceName}) with a secret offer: yield without battle within 24 hours for 60% of your gold storage capacity (${price} Gold)! Rejecting ends future offers.`
      ),
      tribute: [0, 20, 20, 18],
      xp: 30,
    }
  }

  // RULE 1: Penultimate castle — the LAST remaining surrounding district before the Province Center (İl Kalesi)!
  // (The İl Kalesi itself ALWAYS stays for battle!)
  if (remainingSubs.length === 1 && remainingSubs[0] === districtId && owned.length >= 2) {
    return {
      surrendered: true,
      kind: 'penultimate_district',
      acquiredIds: [districtId],
      targetName,
      provinceName,
      provinceId,
      headline: L(`${targetName} Kalesi Artık Bizimdir!`, `${targetName} Castle Is Now Ours!`),
      message: L(
        `Elçi ile yapılan görüşmeler sonucunda ${provinceName} ilinde son kalan ilçe kalesi ${targetName} savaşmadan teslim oldu — savaşmamıza gerek kalmadı! Şimdi ${provinceName} İl Kalesi seni bekliyor!`,
        `Following envoy talks, the last remaining district castle ${targetName} in ${provinceName} surrendered peacefully — no bloodshed needed! Now the ${provinceName} Provincial Fortress awaits you!`
      ),
      tribute: [44, 34, 26, 26],
      xp: 35,
    }
  }

  // RULE 2: Small Anatolian provinces' surrounding districts submit together (İl Kalesi still requires battle!)
  if (
    SMALL_SURRENDER_PROVINCES.has(provinceId) &&
    provinceId !== originProvinceId &&
    owned.length >= 6 &&
    totalForceSquads >= 3 &&
    remainingSubs.length > 0 &&
    remainingSubs.every((id) => !isDistrictDiplomacyExcluded(id, uprisingIds))
  ) {
    const count = remainingSubs.length
    return {
      surrendered: true,
      kind: 'small_province_districts',
      acquiredIds: remainingSubs,
      targetName,
      provinceName,
      provinceId,
      headline: L(`${provinceName} Çevre Kaleleri (${count} Kale) Teslim Oldu!`, `${provinceName} Surrounding Castles (${count}) Surrendered!`),
      message: L(
        `Elçi ile yapılan görüşmeler sonucunda ${provinceName} ilinin ${count} ilçe kalesi savaşmadan sancağımıza katıldı — savaşmamıza gerek kalmadı! Artık doğrudan ${provinceName} İl Kalesine yürüyebilirsin!`,
        `Through envoy diplomacy, all ${count} surrounding district castles of ${provinceName} pledged allegiance peacefully! You may now march straight on the ${provinceName} Provincial Fortress!`
      ),
      tribute: [32 + count * 12, 26 + count * 9, 22 + count * 8, 22 + count * 8],
      xp: 30 + count * 14,
    }
  }

  // RULE 3: Small Anatolian non-center castles peacefully accept the envoy's ultimatum
  if (SMALL_SURRENDER_CASTLES.has(districtId) && owned.length >= 3 && totalForceSquads >= 2) {
    const ownedInOrigin = owned.filter((id) => district(id)?.province_id === originProvinceId).length
    if (provinceId === originProvinceId && ownedInOrigin < 3) {
      return refused()
    }
    return {
      surrendered: true,
      kind: 'small_castle',
      acquiredIds: [districtId],
      targetName,
      provinceName,
      provinceId,
      headline: L(`${targetName} Kalesi Artık Bizimdir!`, `${targetName} Castle Is Now Ours!`),
      message: L(
        `Elçi ile yapılan görüşmeler sonucunda ${targetName} kalesi (${provinceName}) artık bizimdir — savaşmamıza gerek kalmadı! Garnizon tek damla kan dökülmeden sancağımıza biat etti.`,
        `Following envoy negotiations, ${targetName} (${provinceName}) surrendered peacefully — no battle required! The garrison pledged fealty to our banner without bloodshed.`
      ),
      tribute: [36, 28, 22, 20],
      xp: 25,
    }
  }

  return refused()
}
