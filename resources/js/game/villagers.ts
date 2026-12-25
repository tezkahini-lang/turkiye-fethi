export type VillagerRole = 'farmer' | 'woodcutter' | 'miner' | 'merchant' | 'guard' | 'builder'
export type CarryKind = 'none' | 'wheat' | 'wood' | 'stone' | 'gold'
export type VillagerState = 'walk' | 'work' | 'chat' | 'idle'
export type BubbleKind = '' | 'coin' | 'wheat' | 'wood' | 'stone' | 'hammer' | 'heart' | 'shield'

export interface Point {
  x: number
  y: number
}

export interface Villager {
  id: number
  role: VillagerRole
  tunic: string
  trim: string
  hat: 'turban' | 'cap' | 'helmet'
  x: number
  y: number
  facing: 1 | -1
  speed: number
  state: VillagerState
  timer: number
  phase: number
  carrying: CarryKind
  route: Point[]
  routeIndex: number
  leg: 'toWork' | 'toDrop'
  homeKey: string
  workKey: string
  dropKey: string
  bubble: BubbleKind
  bubbleTimer: number
}

export interface Sheep {
  id: number
  x: number
  y: number
  targetX: number
  targetY: number
  facing: 1 | -1
  grazing: boolean
  timer: number
  phase: number
}

export const NODES: Record<string, Point> = {
  plaza: { x: 500, y: 392 },
  keepGate: { x: 500, y: 336 },
  keepLeft: { x: 396, y: 274 },
  keepRight: { x: 604, y: 274 },
  keepTop: { x: 500, y: 170 },
  farm: { x: 248, y: 326 },
  wind: { x: 256, y: 204 },
  mill: { x: 204, y: 454 },
  market: { x: 374, y: 416 },
  house: { x: 486, y: 488 },
  barn: { x: 632, y: 432 },
  mint: { x: 676, y: 256 },
  quarry: { x: 786, y: 344 },
  mine: { x: 790, y: 472 },
  southGate: { x: 500, y: 552 },
}

const GUARD_PATROL: Point[] = [
  { x: 420, y: 340 },
  { x: 390, y: 278 },
  { x: 422, y: 186 },
  { x: 578, y: 186 },
  { x: 610, y: 278 },
  { x: 580, y: 340 },
  { x: 500, y: 350 },
]

function jitter(p: Point, amount = 14): Point {
  return {
    x: p.x + (Math.random() - 0.5) * amount * 2,
    y: p.y + (Math.random() - 0.5) * amount * 2,
  }
}

export function buildRoadPath(fromKey: string, toKey: string): Point[] {
  const start = NODES[fromKey] ?? NODES.plaza
  const end = NODES[toKey] ?? NODES.plaza
  if (fromKey === toKey) return [jitter(end, 10)]
  const pts: Point[] = []
  // Route through the central plaza so villagers follow cobbled roads cleanly
  const isNorth = (k: string) => ['keepGate', 'keepLeft', 'keepRight', 'keepTop', 'mint', 'wind'].includes(k)
  if (fromKey !== 'plaza' && toKey !== 'plaza') {
    if (isNorth(fromKey) && isNorth(toKey)) {
      pts.push(jitter(NODES.keepGate, 10))
    } else {
      pts.push(jitter(NODES.plaza, 16))
    }
  }
  pts.push(jitter(end, 12))
  return pts
}

const ROLE_CONFIG: Record<
  VillagerRole,
  { tunics: string[]; trim: string; hat: 'turban' | 'cap' | 'helmet'; speed: number; carry: CarryKind; bubble: BubbleKind }
> = {
  farmer: { tunics: ['#2d7a64', '#4e8a4d', '#b87d32'], trim: '#f5d78c', hat: 'cap', speed: 34, carry: 'wheat', bubble: 'wheat' },
  woodcutter: { tunics: ['#7a4d32', '#5c4632', '#3a6652'], trim: '#e0b878', hat: 'cap', speed: 35, carry: 'wood', bubble: 'wood' },
  miner: { tunics: ['#475b6e', '#5d5366', '#6b4d3e'], trim: '#f0c56e', hat: 'cap', speed: 33, carry: 'stone', bubble: 'stone' },
  merchant: { tunics: ['#9e2f3c', '#265c78', '#75417a'], trim: '#ffd67a', hat: 'turban', speed: 38, carry: 'gold', bubble: 'coin' },
  guard: { tunics: ['#a82632', '#94212c'], trim: '#ffda7a', hat: 'helmet', speed: 31, carry: 'none', bubble: 'shield' },
  builder: { tunics: ['#c47d2b', '#b06424'], trim: '#fff0b8', hat: 'cap', speed: 44, carry: 'wood', bubble: 'hammer' },
}

export function workerLimit(population: number): number {
  if (population >= 75) return 3
  if (population >= 40) return 2
  return 1
}

export function createVillagers(population: number, levels: Record<string, number>, job?: string): Villager[] {
  // Hard cap: max 3 active workers (very slow progression: 1 -> 2 at 40 pop -> 3 at 75 pop)
  const workers = workerLimit(population)
  const roles: VillagerRole[] = ['guard']
  if (job) roles.push('builder')
  const pool: VillagerRole[] = ['farmer', 'woodcutter', 'miner']
  for (let i = 0; i < workers; i++) {
    roles.push(pool[i % pool.length])
  }

  return roles.map((role, idx) => {
    const cfg = ROLE_CONFIG[role]
    let workKey = 'farm'
    let dropKey = levels.barn ? 'barn' : 'keepGate'

    if (role === 'farmer') {
      workKey = idx % 2 === 0 || !levels.wind ? 'farm' : 'wind'
      dropKey = levels.barn ? 'barn' : 'market'
    } else if (role === 'woodcutter') {
      workKey = 'mill'
      dropKey = levels.barn ? 'barn' : 'keepGate'
    } else if (role === 'miner') {
      workKey = levels.mine && idx % 2 === 1 ? 'mine' : 'quarry'
      dropKey = 'mint'
    } else if (role === 'merchant') {
      workKey = 'market'
      dropKey = idx % 2 === 0 ? 'mint' : 'southGate'
    } else if (role === 'builder') {
      workKey = job && NODES[job] ? job : 'keepGate'
      dropKey = 'mill'
    } else if (role === 'guard') {
      workKey = 'keepGate'
      dropKey = 'keepGate'
    }

    const startNode =
      role === 'guard'
        ? GUARD_PATROL[idx % GUARD_PATROL.length]
        : jitter(NODES[idx % 2 === 0 ? workKey : 'plaza'] ?? NODES.plaza, 22)

    const initialRoute =
      role === 'guard'
        ? [GUARD_PATROL[(idx + 1) % GUARD_PATROL.length]]
        : buildRoadPath('plaza', workKey)

    return {
      id: idx + 1,
      role,
      tunic: cfg.tunics[idx % cfg.tunics.length],
      trim: cfg.trim,
      hat: cfg.hat,
      x: startNode.x,
      y: startNode.y,
      facing: idx % 2 === 0 ? 1 : -1,
      speed: cfg.speed + (idx % 5) * 2.2,
      state: 'walk',
      timer: 0,
      phase: idx * 1.3,
      carrying: 'none',
      route: initialRoute,
      routeIndex: 0,
      leg: 'toWork',
      homeKey: levels.house ? 'house' : 'plaza',
      workKey,
      dropKey,
      bubble: '',
      bubbleTimer: 0,
    }
  })
}

export function createSheep(): Sheep[] {
  const base = [
    { x: 112, y: 248 },
    { x: 138, y: 266 },
    { x: 102, y: 278 },
    { x: 158, y: 244 },
  ]
  return base.map((p, i) => ({
    id: i + 1,
    x: p.x,
    y: p.y,
    targetX: p.x,
    targetY: p.y,
    facing: i % 2 === 0 ? 1 : -1,
    grazing: i % 2 === 0,
    timer: 1.5 + i * 1.1,
    phase: i * 1.7,
  }))
}

export function stepVillagers(villagers: Villager[], dt: number, job?: string) {
  for (const v of villagers) {
    v.phase += dt * (v.state === 'walk' ? 9.5 : v.state === 'work' ? 7.2 : 2.2)

    if (v.bubbleTimer > 0) {
      v.bubbleTimer = Math.max(0, v.bubbleTimer - dt)
      if (v.bubbleTimer === 0) v.bubble = ''
    }

    if (v.state === 'work' || v.state === 'chat' || v.state === 'idle') {
      v.timer -= dt
      if (v.timer <= 0) {
        if (v.role === 'guard') {
          const nextIdx = (v.routeIndex + 1) % GUARD_PATROL.length
          v.routeIndex = nextIdx
          v.route = [GUARD_PATROL[nextIdx]]
          v.state = 'walk'
        } else if (v.role === 'builder' && job && NODES[job]) {
          // Stay mostly at the construction site, occasionally fetch supplies
          if (Math.random() < 0.72) {
            v.state = 'work'
            v.timer = 2.6 + Math.random() * 2.2
            v.bubble = 'hammer'
            v.bubbleTimer = 1.6
          } else {
            v.leg = v.leg === 'toWork' ? 'toDrop' : 'toWork'
            const from = v.leg === 'toDrop' ? job : 'mill'
            const to = v.leg === 'toDrop' ? 'mill' : job
            v.carrying = v.leg === 'toWork' ? 'wood' : 'none'
            v.route = buildRoadPath(from, to)
            v.routeIndex = 0
            v.state = 'walk'
          }
        } else {
          const cfg = ROLE_CONFIG[v.role]
          if (v.leg === 'toWork') {
            v.carrying = cfg.carry
            v.bubble = cfg.bubble
            v.bubbleTimer = 1.8
            v.leg = 'toDrop'
            v.route = buildRoadPath(v.workKey, v.dropKey)
          } else {
            v.carrying = 'none'
            if (Math.random() < 0.35) {
              v.bubble = v.role === 'merchant' ? 'coin' : 'heart'
              v.bubbleTimer = 1.5
            }
            v.leg = 'toWork'
            v.route = buildRoadPath(v.dropKey, v.workKey)
          }
          v.routeIndex = 0
          v.state = 'walk'
        }
      }
      continue
    }

    // Walking state
    const target = v.route[v.routeIndex]
    if (!target) {
      v.state = 'idle'
      v.timer = 1
      continue
    }

    const dx = target.x - v.x
    const dy = target.y - v.y
    const dist = Math.hypot(dx, dy)

    if (dist < 4.5) {
      v.x = target.x
      v.y = target.y
      if (v.role === 'guard') {
        if (Math.random() < 0.38) {
          v.state = 'idle'
          v.timer = 1.8 + Math.random() * 2.2
          if (Math.random() < 0.4) {
            v.bubble = 'shield'
            v.bubbleTimer = 1.4
          }
        } else {
          const nextIdx = (v.routeIndex + 1) % GUARD_PATROL.length
          v.routeIndex = nextIdx
          v.route = [GUARD_PATROL[nextIdx]]
        }
      } else if (v.routeIndex < v.route.length - 1) {
        v.routeIndex++
        // Occasional quick social pause at the central plaza!
        if (Math.hypot(v.x - NODES.plaza.x, v.y - NODES.plaza.y) < 28 && Math.random() < 0.22) {
          v.state = 'chat'
          v.timer = 1.4 + Math.random() * 1.4
          v.bubble = Math.random() < 0.5 ? 'heart' : 'coin'
          v.bubbleTimer = 1.4
        }
      } else {
        // Arrived at destination
        if (v.leg === 'toWork') {
          v.state = 'work'
          v.timer = 2.4 + Math.random() * 2.5
        } else {
          v.state = 'idle'
          v.timer = 1.1 + Math.random() * 1.3
        }
      }
    } else {
      const step = Math.min(dist, v.speed * dt)
      v.x += (dx / dist) * step
      v.y += (dy / dist) * step
      if (Math.abs(dx) > 0.5) v.facing = dx >= 0 ? 1 : -1
    }
  }
}

export function stepSheep(herd: Sheep[], dt: number) {
  for (const s of herd) {
    s.phase += dt * (s.grazing ? 2.1 : 6.2)
    if (s.grazing) {
      s.timer -= dt
      if (s.timer <= 0) {
        s.grazing = false
        s.targetX = 88 + Math.random() * 84
        s.targetY = 232 + Math.random() * 58
      }
    } else {
      const dx = s.targetX - s.x
      const dy = s.targetY - s.y
      const dist = Math.hypot(dx, dy)
      if (dist < 2.5) {
        s.grazing = true
        s.timer = 2.4 + Math.random() * 3.2
      } else {
        const step = Math.min(dist, 12 * dt)
        s.x += (dx / dist) * step
        s.y += (dy / dist) * step
        if (Math.abs(dx) > 0.3) s.facing = dx >= 0 ? 1 : -1
      }
    }
  }
}
