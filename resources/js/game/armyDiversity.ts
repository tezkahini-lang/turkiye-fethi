// Combined-arms troop diversity modifier for attacking armies.
// Exact 5-tier scale:
//   5+ distinct troop types -> +30% strength
//   4 distinct troop types  -> +20% strength
//   3 distinct troop types  -> +10% strength
//   2 distinct troop types  ->  0% (neutral)
//   1 distinct troop type   -> -10% strength

import { L } from './i18n'

export interface ArmyDiversity {
  kinds: number
  pct: number
  mult: number
  label: string
  tone: 'high' | 'mid' | 'neutral' | 'low'
}

export function troopDiversityFromCounts(counts: number[], unlockedKinds = 2): ArmyDiversity {
  let kinds = 0
  for (let i = 0; i < counts.length; i++) {
    if ((counts[i] || 0) > 0) kinds++
  }
  return buildDiversity(kinds, unlockedKinds)
}

export function troopDiversityFromSoldiers(soldiers: { type: number; hp?: number }[], unlockedKinds = 2): ArmyDiversity {
  const seen = new Set<number>()
  for (let i = 0; i < soldiers.length; i++) {
    const s = soldiers[i]
    if (s.hp !== undefined && s.hp <= 0) continue
    seen.add(s.type)
  }
  return buildDiversity(seen.size, unlockedKinds)
}

function buildDiversity(kinds: number, unlockedKinds = 2): ArmyDiversity {
  if (kinds <= 0) {
    return { kinds: 0, pct: 0, mult: 1, label: L('Birlik yok', 'No troops'), tone: 'neutral' }
  }
  if (kinds >= 5) {
    return { kinds, pct: 30, mult: 1.3, label: L(`${kinds} çeşit birlik · +%30 güç`, `${kinds} unit types · +30% power`), tone: 'high' }
  }
  if (kinds === 4) {
    return { kinds, pct: 20, mult: 1.2, label: L('4 çeşit birlik · +%20 güç', '4 unit types · +20% power'), tone: 'high' }
  }
  if (kinds === 3) {
    return { kinds, pct: 10, mult: 1.1, label: L('3 çeşit birlik · +%10 güç', '3 unit types · +10% power'), tone: 'mid' }
  }
  if (kinds === 2) {
    return { kinds, pct: 0, mult: 1, label: L('2 çeşit birlik · etki yok', '2 unit types · neutral'), tone: 'neutral' }
  }
  // Do NOT penalize single-unit armies before a 2nd troop class is unlocked!
  if (unlockedKinds < 2) {
    return { kinds: 1, pct: 0, mult: 1, label: L('1 çeşit birlik · etki yok (2. sınıf kilitli)', '1 unit type · neutral (2nd class locked)'), tone: 'neutral' }
  }
  return { kinds: 1, pct: -10, mult: 0.9, label: L('Tek çeşit birlik · −%10 güç', 'Single unit type · −10% power'), tone: 'low' }
}

export interface IstanbulFitResult {
  archetypes: number
  fleetOk: boolean
  balanced: boolean
  mult: number
  label: string
  tone: 'high' | 'mid' | 'low'
}

const CORE_ARCHETYPES = ['infantry', 'cavalry', 'musket', 'sapper', 'cannon'] as const

// Evaluates how closely an army matches the optimal balanced composition for the siege of Istanbul.
// Never exposes a win-chance percentage; only guides composition & computes an internal combat multiplier.
export function evaluateIstanbulArmyFit(
  soldiers: { type: number; hp?: number }[],
  types: readonly { archetype: string }[],
  fleetCount: number,
  fleetReady: boolean,
  requiredShips = 5,
): IstanbulFitResult {
  const counts: Record<string, number> = { infantry: 0, cavalry: 0, musket: 0, sapper: 0, cannon: 0 }
  let total = 0
  for (let i = 0; i < soldiers.length; i++) {
    const s = soldiers[i]
    if (s.hp !== undefined && s.hp <= 0) continue
    total++
    const arch = types[s.type]?.archetype
    if (arch && arch in counts) counts[arch]++
  }
  const archetypes = CORE_ARCHETYPES.filter((a) => counts[a] > 0).length
  const maxShare = total > 0 ? Math.max(...CORE_ARCHETYPES.map((a) => counts[a] / total)) : 1
  const minShare = total > 0 ? Math.min(...CORE_ARCHETYPES.map((a) => counts[a] / total)) : 0
  const balanced = archetypes === 5 && maxShare <= 0.45 && minShare >= 0.05
  const fleetOk = fleetReady && fleetCount >= requiredShips

  let mult = 1
  if (balanced) mult = 1.18
  else if (archetypes >= 4 && maxShare <= 0.55) mult = 1.0
  else if (archetypes >= 3 && maxShare <= 0.65) mult = 0.85
  else mult = 0.72
  if (!fleetOk) mult *= 0.85

  if (balanced && fleetOk) {
    return {
      archetypes, fleetOk, balanced, mult,
      label: L('Denge: 5/5 sınıf · Donanma hazır (Uygun)', 'Balance: 5/5 classes · Fleet ready (Optimal)'),
      tone: 'high',
    }
  }
  if (archetypes >= 4 && fleetOk) {
    return {
      archetypes, fleetOk, balanced, mult,
      label: L(`Denge: ${archetypes}/5 sınıf · Oran iyileştirilebilir`, `Balance: ${archetypes}/5 classes · Ratios can improve`),
      tone: 'mid',
    }
  }
  return {
    archetypes, fleetOk, balanced, mult,
    label: !fleetOk
      ? L(`Uyarı: En az ${requiredShips} hasarsız gemi ve 5 sınıf önerilir`, `Warning: At least ${requiredShips} intact ships and 5 classes advised`)
      : L(`Uyarı: Dengesiz ordu (${archetypes}/5 sınıf) — güç düşer`, `Warning: Unbalanced army (${archetypes}/5 classes) — power reduced`),
    tone: 'low',
  }
}
