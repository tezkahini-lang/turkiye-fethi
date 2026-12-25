// v0.72 Progressive 5-Tier Castle Architecture & Multi-Layer Siege Defense Specs

import { L } from './i18n'

export type FortTierId = 0 | 1 | 2 | 3 | 4

export interface FortTierSpec {
  id: FortTierId
  name: string
  shortName: string
  hasStoneOuter: boolean
  hasInnerWall: boolean
  extraTowers: number // 0 for tiers 0-1 (2 towers), 2 for tiers 2-4 (4 towers total)
  outerLabel: string
  innerLabel: string
  towerLabel: string
  isIstanbul: boolean
  moatStyle: 'none' | 'earth' | 'water' | 'imperial'
}

export const FORT_TIERS: Record<FortTierId, FortTierSpec> = {
  0: {
    id: 0,
    name: 'Ahşap Hisar Çiti',
    shortName: 'Ahşap Hisar',
    hasStoneOuter: false,
    hasInnerWall: false,
    extraTowers: 0,
    outerLabel: 'Çit',
    innerLabel: '',
    towerLabel: 'Kule',
    isIstanbul: false,
    moatStyle: 'earth',
  },
  1: {
    id: 1,
    name: '1. Kademe Taş Sur',
    shortName: '1. Kademe Sur',
    hasStoneOuter: true,
    hasInnerWall: false,
    extraTowers: 0,
    outerLabel: '1. Sur',
    innerLabel: '',
    towerLabel: 'Burç',
    isIstanbul: false,
    moatStyle: 'earth',
  },
  2: {
    id: 2,
    name: '2. Kademe Çift Sur & 4 Kule',
    shortName: 'Çift Sur + 4 Kule',
    hasStoneOuter: true,
    hasInnerWall: true,
    extraTowers: 2,
    outerLabel: '1. Sur',
    innerLabel: '2. Sur',
    towerLabel: '4 Kule',
    isIstanbul: false,
    moatStyle: 'water',
  },
  3: {
    id: 3,
    name: 'Büyük Eyalet Hisarı',
    shortName: 'Eyalet Hisarı',
    hasStoneOuter: true,
    hasInnerWall: true,
    extraTowers: 2,
    outerLabel: 'Dış Sur',
    innerLabel: 'İç Sur',
    towerLabel: '4 Burç',
    isIstanbul: false,
    moatStyle: 'water',
  },
  4: {
    id: 4,
    name: 'Kostantiniyye Theodosius Surları',
    shortName: 'İstanbul Surları',
    hasStoneOuter: true,
    hasInnerWall: true,
    extraTowers: 2,
    outerLabel: 'Dış Sur',
    innerLabel: 'İç Sur',
    towerLabel: '4 Dev Burç',
    isIstanbul: true,
    moatStyle: 'imperial',
  },
}

export function getFortTier(level: number, scenario?: string, istanbulStage?: string): FortTierSpec {
  if (scenario === 'fatih' || !!istanbulStage) return FORT_TIERS[4]
  if (level >= 35) return FORT_TIERS[3]
  if (level >= 15) return FORT_TIERS[2]
  if (level >= 5) return FORT_TIERS[1]
  return FORT_TIERS[0]
}

export interface CastleLayerPool {
  tier: FortTierSpec
  hp: number[] // [keep, leftTower, rightTower] or [keep, leftTower, rightTower, frontLeftBastion, frontRightBastion]
  outerWall: number
  innerWall: number
}

// Distributes base keep/tower/fence HP across architectural layers cleanly without breaking balance curves.
export function buildCastleLayers(
  keep: number,
  tower: number,
  fence: number,
  level: number,
  scenario?: string,
  istanbulStage?: string
): CastleLayerPool {
  const tier = getFortTier(level, scenario, istanbulStage)

  if (tier.id === 0) {
    return {
      tier,
      hp: [keep, tower, tower],
      outerWall: fence,
      innerWall: 0,
    }
  }

  if (tier.id === 1) {
    return {
      tier,
      hp: [keep, tower, tower],
      outerWall: Math.round(fence * 1.08),
      innerWall: 0,
    }
  }

  if (tier.id === 2) {
    const mainT = Math.round(tower * 0.84)
    const flankT = Math.round(tower * 0.56)
    return {
      tier,
      hp: [keep, mainT, mainT, flankT, flankT],
      outerWall: Math.round(fence * 0.58),
      innerWall: Math.round(fence * 0.54),
    }
  }

  if (tier.id === 3) {
    const mainT = Math.round(tower * 0.90)
    const flankT = Math.round(tower * 0.66)
    return {
      tier,
      hp: [keep, mainT, mainT, flankT, flankT],
      outerWall: Math.round(fence * 0.62),
      innerWall: Math.round(fence * 0.60),
    }
  }

  // Tier 4: Magnificent multi-stage Istanbul / Kostantiniyye fortress
  const mainT = Math.round(tower * 0.95)
  const flankT = Math.round(tower * 0.78)
  if (istanbulStage === 'dis_sur') {
    return {
      tier,
      hp: [keep, mainT, mainT, flankT, flankT],
      outerWall: Math.round(fence * 0.90),
      innerWall: Math.round(fence * 0.55),
    }
  }
  if (istanbulStage === 'ic_kale_1') {
    return {
      tier,
      hp: [keep, mainT, mainT, flankT, flankT],
      outerWall: Math.round(fence * 0.42),
      innerWall: Math.round(fence * 0.92),
    }
  }
  if (istanbulStage === 'ic_kale_2') {
    return {
      tier,
      hp: [keep, mainT, mainT, Math.round(tower * 0.88), Math.round(tower * 0.88)],
      outerWall: Math.round(fence * 0.30),
      innerWall: Math.round(fence * 0.82),
    }
  }
  // fatih_son or generic fatih battle
  return {
    tier,
    hp: [keep, Math.round(tower * 1.0), Math.round(tower * 1.0), Math.round(tower * 0.82), Math.round(tower * 0.82)],
    outerWall: Math.round(fence * 0.40),
    innerWall: Math.round(fence * 0.78),
  }
}

export function getIstanbulStageLabel(stage?: string): string {
  switch (stage) {
    case 'dis_sur':
      return L('THEODOSİUS DIŞ SURLARI', 'THEODOSIAN OUTER WALLS')
    case 'ic_kale_1':
      return L('1. İÇ KALE · TOPKAPI GEDİĞİ', '1ST INNER CITADEL · TOPKAPI BREACH')
    case 'ic_kale_2':
      return L('2. İÇ KALE · HALİÇ & BLAKHERNAİ', '2ND INNER CITADEL · GOLDEN HORN')
    case 'fatih_son':
      return L('KOSTANTİNİYYE SON FETHİ', 'FINAL CONQUEST OF CONSTANTINOPLE')
    default:
      return L('KOSTANTİNİYYE SURLARI', 'WALLS OF CONSTANTINOPLE')
  }
}
