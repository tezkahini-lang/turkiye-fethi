import {ships46} from './ports46'
import {L} from './i18n'
import {shipTierForKeep} from './tierScaling'

export interface FleetShip {
  id: number
  kind: number
  hp: number
  maxHp: number
}

export type NavalHit = { enemy:boolean; from:number; to:number; amount:number }
export type Sea45 = {
  kinds?:number[]
  hulls?:number[]
  style46?: number
  round: number
  player: number[]
  enemy: number[]
  playerMax: number
  enemyMax: number
  status: 'active' | 'won' | 'lost'
  next: number
  order: number
  intent: number
  log: string[]
  losses?: number
  sunkCount?: number
  settled?: boolean
  tierPower?: number
}

export function shipMaxHpFor(kind: number, navyLevel = 0, keepLevel = 0): number {
  const spec = ships46[kind] || ships46[0]
  const tier = shipTierForKeep(keepLevel)
  return Math.round((100 + Math.max(0, navyLevel) * 18) * spec.hp * tier.power)
}

export function syncFleetTier(s: any, keepLevel = 0): boolean {
  const fleet = ensureFleet(s)
  let changed = false
  const navy = Number(s.navy45) || 0
  for (const sh of fleet) {
    const newMax = shipMaxHpFor(sh.kind, navy, keepLevel)
    if (sh.maxHp !== newMax) {
      const ratio = sh.maxHp > 0 ? Math.max(0, Math.min(1, sh.hp / sh.maxHp)) : 1
      sh.maxHp = newMax
      sh.hp = ratio <= 0 ? 0 : Math.min(newMax, Math.max(1, Math.round(newMax * ratio)))
      changed = true
    }
  }
  return changed
}

export function ensureFleet(s: any): FleetShip[] {
  if (!Array.isArray(s.fleet70)) {
    const count = Math.max(0, Number(s.navy45) + 1)
    const kind = Number(s.ship46) || 0
    const maxHp = shipMaxHpFor(kind, Number(s.navy45) || 0)
    const pct = Math.max(0, Math.min(100, Number(s.hull45 ?? 100)))
    const hasAnyPort = Object.values(s.ports46 || {}).some((p: any) => (p?.level || 0) >= 1)
    s.fleet70 = hasAnyPort && pct > 0
      ? Array.from({ length: Math.max(1, count) }, (_, idx) => ({
          id: idx + 1,
          kind,
          hp: Math.max(1, Math.round((maxHp * pct) / 100)),
          maxHp,
        }))
      : []
  }
  return s.fleet70 as FleetShip[]
}

export interface FleetStatus {
  ships: FleetShip[]
  count: number
  maxSlots: number
  damagedCount: number
  missingHp: number
  totalMaxHp: number
  hullPct: number
  isDamaged: boolean
  isEmpty: boolean
  ready: boolean
  repairCost: [number, number, number, number]
  buildCost: [number, number, number, number]
}

export function fleetStatus(s: any, maxPortLevel: number, keepLevel = Number(s?.levels?.keep) || 0): FleetStatus {
  const ships = ensureFleet(s)
  const tier = shipTierForKeep(keepLevel)
  const totalPortLevels = Object.values(s.ports46 || {}).reduce((sum: number, p: any) => sum + Math.max(0, Number(p?.level) || 0), 0)
  // Scale max ship slots cleanly with coastal harbors up to 41 (needed for Haliç overland hauling!)
  const maxSlots = maxPortLevel <= 0 ? 0 : Math.min(41, Math.max(2 + maxPortLevel + Math.min(2, Number(s.navy45) || 0), totalPortLevels))
  let hpSum = 0
  let maxSum = 0
  let damagedCount = 0
  for (const sh of ships) {
    hpSum += Math.max(0, sh.hp)
    maxSum += Math.max(1, sh.maxHp)
    if (sh.hp < sh.maxHp) damagedCount++
  }
  const missingHp = Math.max(0, maxSum - hpSum)
  const hullPct = ships.length ? Math.round((hpSum / Math.max(1, maxSum)) * 100) : 0
  const dmgRatio = maxSum > 0 ? missingHp / maxSum : 0
  const repairCost: [number, number, number, number] = missingHp > 0
    ? [
        Math.max(25, Math.round(90 * dmgRatio * Math.max(1, ships.length * 0.5) * tier.cost)),
        Math.max(10, Math.round(35 * dmgRatio * Math.max(1, ships.length * 0.5) * tier.cost)),
        Math.max(35, Math.round(130 * dmgRatio * Math.max(1, ships.length * 0.5) * tier.cost)),
        Math.max(15, Math.round(55 * dmgRatio * Math.max(1, ships.length * 0.5) * tier.cost)),
      ]
    : [0, 0, 0, 0]
  const curKind = Number(s.ship46) || 0
  const mult = ([1, 1.45, 1.85][curKind] || 1) * tier.cost
  const buildCost: [number, number, number, number] = [
    Math.round(95 * mult),
    Math.round(40 * mult),
    Math.round(140 * mult),
    Math.round(65 * mult),
  ]
  const isEmpty = ships.length === 0
  const isDamaged = damagedCount > 0 || hullPct < 100
  return {
    ships,
    count: ships.length,
    maxSlots,
    damagedCount,
    missingHp,
    totalMaxHp: maxSum,
    hullPct,
    isDamaged,
    isEmpty,
    ready: !isEmpty && !isDamaged && maxPortLevel >= 1,
    repairCost,
    buildCost,
  }
}

export function enemyFleetCountFor(keep: number, corridorEnemyMult = 1): number {
  const mult = Math.max(1, corridorEnemyMult || 1)
  return Math.min(18, 4 + Math.floor(Math.max(1, keep) / 7) + (mult >= 1.3 ? 3 : 0))
}

export function seaAmbushChance(km: number, corridorEnemyMult = 1, hasHistoryBoost = false): number {
  const base = corridorEnemyMult >= 1.3 ? 0.42 : km >= 180 ? 0.25 : 0.14
  return Number((hasHistoryBoost ? base * 0.5 : base).toFixed(2))
}

export function seaStart45(level: number, keep: number, condition: number, style46 = 0, fleet?: FleetShip[], corridorEnemyMult = 1, playerKeep = 0): Sea45 {
  const tier = shipTierForKeep(playerKeep)
  const playerMax = shipMaxHpFor(style46, level, playerKeep)
  const mult = Math.max(1, corridorEnemyMult || 1)
  const enemyMax = Math.round((130 + Math.round(Math.max(1, keep) * 2.4)) * mult)
  const enemyCount = enemyFleetCountFor(keep, mult)
  const playerArr = fleet && fleet.length
    ? fleet.map((sh) => Math.max(1, sh.hp))
    : Array.from({ length: Math.max(1, level + 1) }, () => Math.max(1, Math.round((playerMax * condition) / 100)))
  return {
    style46,
    round: 0,
    player: playerArr,
    kinds: fleet?.map(sh=>sh.kind),
    hulls: fleet?.map(sh=>sh.maxHp),
    enemy: Array.from({ length: enemyCount }, () => enemyMax),
    playerMax: fleet && fleet.length ? fleet[0].maxHp : playerMax,
    enemyMax,
    status: 'active',
    next: Date.now() + 12000,
    order: 0,
    intent: 0,
    tierPower: tier.power,
    log: [mult >= 1.3
      ? L(`Düşman deniz sınırındaki ${enemyCount} gemilik devriye filosu hattımızı kesti!`, `A ${enemyCount}-ship rival maritime border fleet intercepted our ships!`)
      : L(`${enemyCount} gemilik düşman savaş filosu deniz hattımızı kesti!`, `A ${enemyCount}-ship enemy war fleet intercepted our sea route!`)],
  }
}

export interface NavalOddsEstimate {
  seaWinPct: number
  estShipsLost: number
  enemyShips: number
  fleetCount: number
}

export function estimateNavalWinPct(
  fleet: FleetShip[],
  navyLevel: number,
  shipStyle: number,
  targetLevel: number,
  corridorBlocked: boolean,
  corridorEnemyMult = 1,
  playerKeep = 0,
): NavalOddsEstimate {
  const fleetCount = fleet.filter((sh) => sh.hp > 0).length
  const mult = Math.max(1, corridorEnemyMult || 1)
  const enemyCount = enemyFleetCountFor(targetLevel, mult)
  if (corridorBlocked || fleetCount <= 0) {
    return { seaWinPct: 0, estShipsLost: fleetCount, enemyShips: enemyCount, fleetCount }
  }
  const sim = seaStart45(navyLevel, Math.max(1, targetLevel), 100, shipStyle, fleet, mult, playerKeep)
  // Simulate balanced autonomous engagement matching offline sea auto-resolution
  let guard = 0
  while (sim.status === 'active' && guard < 24) {
    const pickOrder = (sim.intent + 1) % 3
    seaRound45(sim, pickOrder)
    guard++
  }
  const alive = sim.player.filter((h) => h > 0).length
  const estShipsLost = Math.max(0, sim.player.length - alive)
  const pHpLeft = sim.player.reduce((a, b) => a + Math.max(0, b), 0)
  const pHpMax = Math.max(1, fleet.reduce((a, b) => a + Math.max(1, b.maxHp), 0))
  const eHpLeft = sim.enemy.reduce((a, b) => a + Math.max(0, b), 0)
  const eHpMax = Math.max(1, enemyCount * sim.enemyMax)
  let seaWinPct: number
  if (sim.status === 'won') {
    seaWinPct = Math.round(Math.min(96, 62 + (pHpLeft / pHpMax) * 34))
  } else {
    const dmgRatio = Math.max(0, Math.min(1, (eHpMax - eHpLeft) / eHpMax))
    seaWinPct = Math.round(Math.max(5, Math.min(48, 5 + dmgRatio * 43)))
  }
  return { seaWinPct, estShipsLost, enemyShips: enemyCount, fleetCount }
}

export function seaRound45(b: Sea45, order: number, record?: (hit:NavalHit)=>void) {
  if (b.status !== 'active' || ![0, 1, 2].includes(order)) return
  b.round++
  b.order = order
  const advantage = (order - b.intent + 3) % 3
  const factor = advantage === 1 ? 1.24 : advantage === 2 ? 0.86 : 1
  let dealt = 0
  let taken = 0
  for (let i = 0; i < b.player.length; i++) {
    if (b.player[i] <= 0) continue
    const target = b.enemy.findIndex((x) => x > 0)
    if (target < 0) break
    const ship = b.style46 === undefined ? null : ships46[b.style46]
    const tierPow = Math.max(1, Number(b.tierPower) || 1)
    const hit = Math.round((ship?.damage[order] || 1) * tierPow * (27 + b.player.length * 3 + ((b.round * 7 + i * 11) % 9)) * [1.22, 0.82, 1.08][order] * factor)
    const actual = Math.min(hit, b.enemy[target])
    b.enemy[target] -= actual
    record?.({enemy:false,from:i,to:target,amount:actual})
    dealt += actual
  }
  for (let i = 0; i < b.enemy.length; i++) {
    if (b.enemy[i] <= 0) continue
    const target = b.player.findIndex((x) => x > 0)
    if (target < 0) break
    const hit = Math.round((b.style46 === 1 ? 0.88 : 1) * (28 + Math.min(26, b.enemy.length * 1.9) + ((b.round * 5 + i * 7) % 10)) * (order === 1 ? 0.56 : order === 0 ? 1.15 : 1) * (b.intent === 2 ? 1.15 : 1))
    const actual = Math.min(hit, b.player[target])
    b.player[target] -= actual
    record?.({enemy:true,from:i,to:target,amount:actual})
    taken += actual
  }
  const sunkNow = b.player.filter((hp) => hp <= 0).length
  b.sunkCount = sunkNow
  b.log.unshift(
    L(
      ['Gülle salvosu', 'Koruma düzeni', 'Borda manevrası'][order] +
        ' · ' +
        dealt +
        ' hasar · ' +
        taken +
        ' alınan hasar' +
        (sunkNow ? ' · ' + sunkNow + ' gemimiz battı!' : ''),
      ['Cannon Salvo', 'Defensive Formation', 'Broadside Maneuver'][order] +
        ' · ' +
        dealt +
        ' dmg · ' +
        taken +
        ' taken' +
        (sunkNow ? ' · ' + sunkNow + ' ships sunk!' : '')
    )
  )
  b.log = b.log.slice(0, 3)
  if (!b.enemy.some((x) => x > 0)) b.status = 'won'
  else if (!b.player.some((x) => x > 0) || b.round >= 10) b.status = 'lost'
  b.intent = b.round % 3
  b.next = Date.now() + 12000
}

export function applySeaOutcomeToFleet(s: any, b: Sea45): { sunk: number; remaining: number; hullPct: number } {
  const fleet = ensureFleet(s)
  let sunk = 0
  const survivors: FleetShip[] = []
  for (let i = 0; i < fleet.length; i++) {
    const newHp = Math.max(0, Math.round(b.player[i] ?? fleet[i].hp))
    if (newHp <= 0) {
      sunk++
    } else {
      survivors.push({ ...fleet[i], hp: Math.min(fleet[i].maxHp, newHp) })
    }
  }
  s.fleet70 = survivors
  const pct = survivors.length
    ? Math.round((survivors.reduce((a, sh) => a + sh.hp, 0) / Math.max(1, survivors.reduce((a, sh) => a + sh.maxHp, 0))) * 100)
    : 0
  s.hull45 = pct
  return { sunk, remaining: survivors.length, hullPct: pct }
}

export function hull45(b: Sea45) {
  return Math.max(0, Math.min(100, Math.round((100 * b.player.reduce((a, v) => a + v, 0)) / Math.max(1, b.player.reduce((sum,_,i)=>sum+(b.hulls?.[i]||b.playerMax),0)))))
}
