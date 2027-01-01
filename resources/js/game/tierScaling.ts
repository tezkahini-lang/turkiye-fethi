// Automatic K1..K9 Tier Scaling every 10 Inner Keep levels (for both Troops and Ships)
import type { TroopClass } from './roster26'

export interface TierMultiplier {
  tier: number // 1..9
  label: string // 'K1'..'K9'
  minKeep: number
  maxKeep: number
  power: number // HP & Damage multiplier
  cost: number // Gold/Food/Wood/Stone cost multiplier
  time: number // Training / Build / Research time multiplier
}

export const TROOP_TIERS: TierMultiplier[] = [
  { tier: 1, label: 'K1', minKeep: 0, maxKeep: 9, power: 1.0, cost: 1.0, time: 1.0 },
  { tier: 2, label: 'K2', minKeep: 10, maxKeep: 19, power: 1.12, cost: 1.15, time: 1.08 },
  { tier: 3, label: 'K3', minKeep: 20, maxKeep: 29, power: 1.25, cost: 1.32, time: 1.16 },
  { tier: 4, label: 'K4', minKeep: 30, maxKeep: 39, power: 1.4, cost: 1.52, time: 1.25 },
  { tier: 5, label: 'K5', minKeep: 40, maxKeep: 49, power: 1.56, cost: 1.75, time: 1.35 },
  { tier: 6, label: 'K6', minKeep: 50, maxKeep: 59, power: 1.74, cost: 2.0, time: 1.45 },
  { tier: 7, label: 'K7', minKeep: 60, maxKeep: 69, power: 1.94, cost: 2.3, time: 1.58 },
  { tier: 8, label: 'K8', minKeep: 70, maxKeep: 79, power: 2.16, cost: 2.65, time: 1.72 },
  { tier: 9, label: 'K9', minKeep: 80, maxKeep: 81, power: 2.4, cost: 3.05, time: 1.88 },
]

export const SHIP_TIERS: TierMultiplier[] = [
  { tier: 1, label: 'K1', minKeep: 0, maxKeep: 9, power: 1.0, cost: 1.0, time: 1.0 },
  { tier: 2, label: 'K2', minKeep: 10, maxKeep: 19, power: 1.12, cost: 1.12, time: 1.08 },
  { tier: 3, label: 'K3', minKeep: 20, maxKeep: 29, power: 1.25, cost: 1.25, time: 1.16 },
  { tier: 4, label: 'K4', minKeep: 30, maxKeep: 39, power: 1.4, cost: 1.4, time: 1.25 },
  { tier: 5, label: 'K5', minKeep: 40, maxKeep: 49, power: 1.55, cost: 1.55, time: 1.35 },
  { tier: 6, label: 'K6', minKeep: 50, maxKeep: 59, power: 1.72, cost: 1.72, time: 1.45 },
  { tier: 7, label: 'K7', minKeep: 60, maxKeep: 69, power: 1.9, cost: 1.9, time: 1.55 },
  { tier: 8, label: 'K8', minKeep: 70, maxKeep: 79, power: 2.1, cost: 2.1, time: 1.68 },
  { tier: 9, label: 'K9', minKeep: 80, maxKeep: 81, power: 2.32, cost: 2.3, time: 1.8 },
]

export function tierIndexForKeep(keep: number): number {
  const k = Math.max(0, Math.floor(Number(keep) || 0))
  return Math.min(8, Math.floor(k / 10))
}

export function troopTierForKeep(keep: number): TierMultiplier {
  return TROOP_TIERS[tierIndexForKeep(keep)]
}

export function shipTierForKeep(keep: number): TierMultiplier {
  return SHIP_TIERS[tierIndexForKeep(keep)]
}

export function scaleTroop(u: TroopClass, keep: number): TroopClass {
  const t = troopTierForKeep(keep)
  // Scale Wheat steeper in mid/late tiers so large empires actively consume Wheat instead of capping!
  const foodScale = t.tier === 1 ? 1 : Number((t.cost * (1 + (t.tier - 1) * 0.09)).toFixed(2))
  if (t.tier === 1) return u
  return {
    ...u,
    hp: Math.round(u.hp * t.power),
    damage: Math.round(u.damage * t.power),
    cost: Math.round(u.cost * t.cost),
    food: Math.round(u.food * foodScale),
    sec: Math.round(u.sec * t.time),
  }
}

// Additional Wood & Stone material requirements for specialized / siege troop classes (scaled by K tier)
export function troopExtraMaterials(u: TroopClass, keep: number): { wood: number; stone: number; extraFood: number } {
  const t = troopTierForKeep(keep)
  const base =
    u.archetype === 'cannon'
      ? { wood: 22, stone: 20, extraFood: 6 }
      : u.archetype === 'sapper'
        ? { wood: 14, stone: 10, extraFood: 4 }
        : u.archetype === 'musket'
          ? { wood: 6, stone: 2, extraFood: 2 }
          : u.archetype === 'cavalry'
            ? { wood: 0, stone: 0, extraFood: 10 }
            : { wood: 0, stone: 0, extraFood: 0 }
  return {
    wood: Math.round(base.wood * t.cost),
    stone: Math.round(base.stone * t.cost),
    extraFood: Math.round(base.extraFood * t.cost),
  }
}
