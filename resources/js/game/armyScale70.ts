// Ottoman Military Hierarchy & Istanbul 300,000+ Troop Scaling System
// Manga (10) -> Bölük (100) -> Alay (1,000) -> Tümen (2,500)
// At Keep Lv. 60-81 (125-175 Tümen), full imperial army reaches 312,500 - 437,500 soldiers!

import { L, lang } from './i18n'

export interface ArmyTierSpec {
  id: 'manga' | 'boluk' | 'alay' | 'tumen'
  unitLabel: string
  pluralLabel: string
  unitLabelEn: string
  pluralLabelEn: string
  menPerUnit: number
  eraTitle: string
  eraTitleEn: string
  minKeep: number
}

export const ARMY_SCALE_TIERS: ArmyTierSpec[] = [
  { id: 'manga', unitLabel: 'Manga', pluralLabel: 'manga', unitLabelEn: 'Squad', pluralLabelEn: 'squads', menPerUnit: 10, eraTitle: 'Beylik Çağı', eraTitleEn: 'Beylik Era', minKeep: 1 },
  { id: 'boluk', unitLabel: 'Bölük', pluralLabel: 'bölük', unitLabelEn: 'Company', pluralLabelEn: 'companies', menPerUnit: 100, eraTitle: 'Sancak Çağı', eraTitleEn: 'Sanjak Era', minKeep: 10 },
  { id: 'alay', unitLabel: 'Alay', pluralLabel: 'alay', unitLabelEn: 'Regiment', pluralLabelEn: 'regiments', menPerUnit: 1000, eraTitle: 'Beylerbeyi Çağı', eraTitleEn: 'Beylerbey Era', minKeep: 30 },
  { id: 'tumen', unitLabel: 'Tümen', pluralLabel: 'tümen', unitLabelEn: 'Division', pluralLabelEn: 'divisions', menPerUnit: 2500, eraTitle: 'Fatih / Cihan Devleti', eraTitleEn: 'Fatih / Imperial Era', minKeep: 60 },
]

export function getArmyScale(keepLevel: number): ArmyTierSpec {
  let cur = ARMY_SCALE_TIERS[0]
  for (let i = 0; i < ARMY_SCALE_TIERS.length; i++) {
    if (keepLevel >= ARMY_SCALE_TIERS[i].minKeep) cur = ARMY_SCALE_TIERS[i]
  }
  return cur
}

export function headcountOf(units: number, keepLevel: number): number {
  return Math.max(0, Math.round(units)) * getArmyScale(keepLevel).menPerUnit
}

export function formatMen(men: number): string {
  const isEn = lang.value === 'en'
  if (men >= 1000000) return isEn ? (men / 1000000).toFixed(1) + 'M' : (men / 1000000).toFixed(1).replace('.', ',') + ' Mn'
  return Math.max(0, Math.round(men)).toLocaleString(isEn ? 'en-US' : 'tr-TR')
}

export function formatForce(units: number, keepLevel: number): string {
  const tier = getArmyScale(keepLevel)
  const men = units * tier.menPerUnit
  return L(`${units} ${tier.pluralLabel} (${formatMen(men)} nefer)`, `${units} ${tier.pluralLabelEn} (${formatMen(men)} troops)`)
}

export function formatShortForce(units: number, keepLevel: number): string {
  const tier = getArmyScale(keepLevel)
  return L(`${units} ${tier.pluralLabel}`, `${units} ${tier.pluralLabelEn}`)
}

// Istanbul final assault recommended imperial army headcount
export const ISTANBUL_REQUIRED_MEN = 300000
