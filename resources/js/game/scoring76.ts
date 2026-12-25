// Unified, transparent General Ranking Score calculation shared across Solo HUD, Leaderboard & Cloud sync.

import { completedRegions } from './regions7'
import { istanbulPrepsCount } from './progression22'

export function computeGeneralScore(s: {
  owned?: number[]
  crowned?: number[]
  medals44?: number[]
  record44?: { defended?: number; diplomaticWins?: number }
  fatih?: Record<string, boolean>
  uprising?: { defeated?: number }
}): number {
  const ownedCount = Array.isArray(s.owned) ? s.owned.length : 0
  const crownedList = Array.isArray(s.crowned) ? s.crowned : []
  const crownedCount = crownedList.length
  const regionsCount = completedRegions(crownedList).length
  const defended = Math.max(0, Number(s.record44?.defended) || 0)
  const medalsCount = Array.isArray(s.medals44) ? s.medals44.length : 0
  const istStages = s.fatih ? istanbulPrepsCount(s.fatih) : 0
  const fatihCrown = s.fatih?.fatih_son ? 2500 : 0
  const uprisings = Math.max(0, Number(s.uprising?.defeated) || 0)

  return (
    Math.max(0, ownedCount - 1) * 30 +
    crownedCount * 250 +
    regionsCount * 600 +
    defended * 25 +
    medalsCount * 100 +
    istStages * 400 +
    uprisings * 180 +
    fatihCrown
  )
}
