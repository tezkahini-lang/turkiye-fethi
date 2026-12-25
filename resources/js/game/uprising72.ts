// v0.72 Late-Game 85%+ Conquest "New Uprising / Splinter Structure" Crisis Engine (10 Events Before İstanbul)

import { all, around, district, province, isSeaOnly, istanbulId, home } from './realm20'
import { REGIONS_7 } from './regions7'
import { L, translateText } from './i18n'

export const UPRISING_REQUIRED_COUNT = 10
export const UPRISING_CONQUEST_THRESHOLD = 0.85
export const UPRISING_COOLDOWN_MS = 90_000 // 90s breathing room between consecutive uprisings
export const UPRISING_SPREAD_MS = 2_700_000 // 45m before an ignored uprising strikes a neighbor

export interface UprisingFactionDef {
  id: number
  name: string
  color: string
  tagline: string
  preferredRegionId: string
}

export const UPRISING_FACTIONS: UprisingFactionDef[] = [
  {
    id: 0,
    name: 'Kara Sancak Yapılanması',
    color: '#ff3358',
    tagline: 'Gizli sancak altında toplanan isyancılar bir kalemizi bastı!',
    preferredRegionId: 'ic_anadolu',
  },
  {
    id: 1,
    name: 'Toros Asi Beyliği',
    color: '#ff4b3a',
    tagline: 'Toros geçitlerinden inen asi beyler kalemize bayrak çekti!',
    preferredRegionId: 'akdeniz',
  },
  {
    id: 2,
    name: 'Karadeniz Korsan Ocağı',
    color: '#ff2e63',
    tagline: 'Kıyı hattında türeyen korsan yapılanması hisarımızı ele geçirdi!',
    preferredRegionId: 'karadeniz',
  },
  {
    id: 3,
    name: 'Ege Asi İttifakı',
    color: '#ff5247',
    tagline: 'Batı uçlarında yeni bir isyan ocağı kuruldu ve kalemizi aldı!',
    preferredRegionId: 'ege',
  },
  {
    id: 4,
    name: 'Fırat Serdengeçtileri',
    color: '#e8344e',
    tagline: 'Doğu sınırlarında yeni bir yapılanma baş gösterip kalemizi kuşattı!',
    preferredRegionId: 'dogu_anadolu',
  },
  {
    id: 5,
    name: 'Kızıl Tabya Hareketi',
    color: '#ff3d54',
    tagline: 'Güneydoğu kervan yolunda gizlice güçlenen yapı kalemizi ele geçirdi!',
    preferredRegionId: 'guneydogu',
  },
  {
    id: 6,
    name: 'Bozkır Eşkiya Ocağı',
    color: '#f24333',
    tagline: 'Orta Anadolu bozkırlarında yeni bir yapı türedi ve surlarımıza girdi!',
    preferredRegionId: 'ic_anadolu',
  },
  {
    id: 7,
    name: 'Marmara Direniş Birliği',
    color: '#ff2a55',
    tagline: 'İstanbul öncesi Marmara hattında düşman koalisyonu yeni cephe açtı!',
    preferredRegionId: 'marmara',
  },
  {
    id: 8,
    name: 'Serhat İsyancıları',
    color: '#ff4252',
    tagline: 'Sınır kalelerimizde yeni bir yapı örgütlenip kontrolü ele aldı!',
    preferredRegionId: 'dogu_anadolu',
  },
  {
    id: 9,
    name: 'Son İttifak Koalisyonu',
    color: '#ff1f4b',
    tagline: 'İstanbul düşmeden önce son büyük karşı-yapılanma Anadolu’da patlak verdi!',
    preferredRegionId: 'karadeniz',
  },
]

export interface UprisingActive {
  seq: number // 1..10
  factionIdx: number
  name: string
  color: string
  tagline: string
  provinceId: number
  provinceName: string
  districtIds: number[]
  spawnedAt: number
  lastExpandAt: number
}

export interface UprisingState {
  triggered: number
  defeated: number
  finished: boolean
  nextCheckAt: number
  usedProvinces: number[]
  active: UprisingActive[]
}

export function createUprisingState(): UprisingState {
  return {
    triggered: 0,
    defeated: 0,
    finished: false,
    nextCheckAt: 0,
    usedProvinces: [],
    active: [],
  }
}

export function normalizeUprisingState(raw: any): UprisingState {
  const base = createUprisingState()
  if (!raw || typeof raw !== 'object') return base
  const active: UprisingActive[] = Array.isArray(raw.active)
    ? raw.active
        .filter((u: any) => u && Array.isArray(u.districtIds) && u.districtIds.length > 0)
        .map((u: any) => ({
          seq: Number(u.seq) || 1,
          factionIdx: Math.max(0, Math.min(UPRISING_FACTIONS.length - 1, Number(u.factionIdx) || 0)),
          name: String(u.name || UPRISING_FACTIONS[0].name),
          color: String(u.color || '#ff3358'),
          tagline: String(u.tagline || UPRISING_FACTIONS[0].tagline),
          provinceId: Number(u.provinceId) || 1,
          provinceName: String(u.provinceName || ''),
          districtIds: u.districtIds.map(Number).filter((id: number) => id > 0 && !!district(id)),
          spawnedAt: Number(u.spawnedAt) || Date.now(),
          lastExpandAt: Number(u.lastExpandAt) || Date.now(),
        }))
        .filter((u: UprisingActive) => u.districtIds.length > 0)
    : []
  const triggered = Math.max(0, Math.min(UPRISING_REQUIRED_COUNT, Math.trunc(Number(raw.triggered) || 0)))
  const defeated = Math.max(0, Math.min(UPRISING_REQUIRED_COUNT, Math.trunc(Number(raw.defeated) || 0)))
  const finished = Boolean(raw.finished) || (defeated >= UPRISING_REQUIRED_COUNT && active.length === 0)
  return {
    triggered,
    defeated,
    finished,
    nextCheckAt: Number(raw.nextCheckAt) || 0,
    usedProvinces: Array.isArray(raw.usedProvinces) ? raw.usedProvinces.map(Number).filter(Boolean) : [],
    active,
  }
}

export function allUprisingDistrictIds(state: UprisingState): number[] {
  const out: number[] = []
  for (const u of state.active) {
    for (const id of u.districtIds) {
      if (!out.includes(id)) out.push(id)
    }
  }
  return out
}

export function findUprisingByDistrict(state: UprisingState, districtId: number): UprisingActive | null {
  for (const u of state.active) {
    if (u.districtIds.includes(districtId)) return u
  }
  return null
}

// Check if original 4 robot rivals have no remaining non-Istanbul castles.
export function areRobotRivalsEliminated(lands: number[][]): boolean {
  for (let i = 0; i < lands.length; i++) {
    const arr = lands[i] || []
    for (let j = 0; j < arr.length; j++) {
      if (arr[j] !== istanbulId) return false
    }
  }
  return true
}

export interface UprisingTickEvent {
  kind: 'spawned' | 'spread'
  uprising: UprisingActive
  takenIds: number[]
  takenNames: string[]
  headline: string
  body: string
}

export function stepUprisings(params: {
  state: UprisingState
  owned: number[]
  crowned: number[]
  envoys: number[]
  lands: number[][]
  capital: number
  istanbulConquered: boolean
  reservedIds: number[]
  now: number
}): UprisingTickEvent | null {
  const { state, owned, crowned, envoys, lands, capital, istanbulConquered, reservedIds, now } = params

  if (state.finished || istanbulConquered) return null
  if (owned.length <= 2) return null

  const conquestPct = owned.length / Math.max(1, all.length)
  const rivalsGone = areRobotRivalsEliminated(lands)
  const reserved = new Set<number>([capital || home, istanbulId, ...reservedIds])

  // 1. Check if an active ignored uprising spreads and seizes 1 adjacent owned castle
  for (const u of state.active) {
    if (now - u.lastExpandAt >= UPRISING_SPREAD_MS && u.districtIds.length < 3) {
      u.lastExpandAt = now
      const ownedSet = new Set(owned)
      let victim = 0
      for (const uid of u.districtIds) {
        const nbrs = around.get(uid) || []
        const cand = nbrs.find((n) => ownedSet.has(n) && !reserved.has(n) && !isSeaOnly(n) && district(n).province_id !== 34)
        if (cand) {
          victim = cand
          break
        }
      }
      if (victim) {
        const idx = owned.indexOf(victim)
        if (idx >= 0) owned.splice(idx, 1)
        const pid = district(victim).province_id
        const cIdx = crowned.indexOf(pid)
        if (cIdx >= 0) crowned.splice(cIdx, 1)
        u.districtIds.push(victim)
        if (!envoys.includes(victim)) envoys.push(victim)
        const dName = district(victim).name
        const pName = province(pid) || ''
        return {
          kind: 'spread',
          uprising: u,
          takenIds: [victim],
          takenNames: [dName],
          headline: L(
            `⚠️ ${u.name} YAYILDI! (${u.seq}/${UPRISING_REQUIRED_COUNT})`,
            `⚠️ ${translateText(u.name)} SPREAD! (${u.seq}/${UPRISING_REQUIRED_COUNT})`
          ),
          body: L(
            `${u.name} bastırılmadığı için komşu ${pName} · ${dName} kalemizi de ele geçirdi! Derhal ordu sevk et!`,
            `Left unchecked, ${translateText(u.name)} seized our neighboring castle ${pName} · ${dName}! Dispatch an army immediately!`
          ),
        }
      }
    }
  }

  // 2. Spawn next uprising (1..10) when >=85% conquered, robot rivals eliminated, and no active uprising blocking
  if (
    conquestPct >= UPRISING_CONQUEST_THRESHOLD &&
    rivalsGone &&
    state.triggered < UPRISING_REQUIRED_COUNT &&
    state.active.length === 0 &&
    now >= state.nextCheckAt
  ) {
    const seq = state.triggered + 1
    const factionDef = UPRISING_FACTIONS[(seq - 1) % UPRISING_FACTIONS.length]
    const capProv = district(capital || home)?.province_id || 0
    const prefRegion = REGIONS_7.find((r) => r.id === factionDef.preferredRegionId)
    const prefProvs = new Set(prefRegion ? prefRegion.provinces : [])

    // Group eligible owned districts by province (exclude Istanbul 34 and capital)
    const byProv = new Map<number, number[]>()
    for (const id of owned) {
      if (reserved.has(id) || isSeaOnly(id)) continue
      const d = district(id)
      if (!d || d.province_id === 34) continue
      const list = byProv.get(d.province_id) || []
      list.push(id)
      byProv.set(d.province_id, list)
    }

    const candidates = [...byProv.entries()].filter(([, ids]) => ids.length >= 1)
    if (!candidates.length) return null

    // Prefer unused provinces, non-capital province, and matching geographical region for maximum variety
    const scored = candidates
      .map(([pid, ids]) => {
        let score = 0
        if (!state.usedProvinces.includes(pid)) score += 100
        if (pid !== capProv) score += 40
        if (prefProvs.has(pid)) score += 35
        if (ids.length >= 3) score += 10
        score += ((pid * 37 + seq * 53 + Math.floor(now / 1000)) % 29)
        return { pid, ids, score }
      })
      .sort((a, b) => b.score - a.score)

    const chosen = scored[0]
    const seedId = chosen.ids[(seq * 7 + chosen.ids.length) % chosen.ids.length]
    const takenIds: number[] = [seedId]

    // Seize a 2nd adjacent district in larger provinces (>= 5 owned districts) on later waves (seq >= 4)
    if (seq >= 4 && chosen.ids.length >= 5) {
      const adj = (around.get(seedId) || []).find((n) => chosen.ids.includes(n) && n !== seedId)
      if (adj) takenIds.push(adj)
    }

    // Apply castle loss cleanly to owned & crowned, and auto-unlock envoy for rapid counterattack
    for (const tid of takenIds) {
      const idx = owned.indexOf(tid)
      if (idx >= 0) owned.splice(idx, 1)
      if (!envoys.includes(tid)) envoys.push(tid)
    }
    const cIdx = crowned.indexOf(chosen.pid)
    if (cIdx >= 0) crowned.splice(cIdx, 1)

    const provName = province(chosen.pid) || ''
    const takenNames = takenIds.map((id) => district(id).name)
    const uprising: UprisingActive = {
      seq,
      factionIdx: factionDef.id,
      name: factionDef.name,
      color: factionDef.color,
      tagline: factionDef.tagline,
      provinceId: chosen.pid,
      provinceName: provName,
      districtIds: takenIds,
      spawnedAt: now,
      lastExpandAt: now,
    }

    state.triggered = seq
    if (!state.usedProvinces.includes(chosen.pid)) state.usedProvinces.push(chosen.pid)
    state.active.push(uprising)

    return {
      kind: 'spawned',
      uprising,
      takenIds,
      takenNames,
      headline: L(
        `🔥 YENİ YAPI TÜREDİ! (İsyan ${seq}/${UPRISING_REQUIRED_COUNT})`,
        `🔥 NEW REBELLION ERUPTED! (Uprising ${seq}/${UPRISING_REQUIRED_COUNT})`
      ),
      body: L(
        `${factionDef.name} ayaklandı ve ${provName} ilindeki ${takenNames.join(' ve ')} ${takenIds.length > 1 ? 'kalelerimizi' : 'kalemizi'} ele geçirdi! Ordu sevk edip kalemizi geri al — İstanbul’un nihai fethi için tüm isyanları bastırmalısın!`,
        `${translateText(factionDef.name)} rose up and seized ${takenNames.join(' & ')} in ${provName}! March your army to retake it — crush all rebellions to unlock the final siege of İstanbul!`
      ),
    }
  }

  return null
}

export interface UprisingReconquerResult {
  wasUprising: boolean
  uprisingName: string
  crushed: boolean
  defeatedCount: number
  allDone: boolean
}

export function onDistrictReconquered(state: UprisingState, districtId: number, now: number): UprisingReconquerResult {
  const u = findUprisingByDistrict(state, districtId)
  if (!u) {
    return { wasUprising: false, uprisingName: '', crushed: false, defeatedCount: state.defeated, allDone: state.finished }
  }
  u.districtIds = u.districtIds.filter((id) => id !== districtId)
  if (u.districtIds.length === 0) {
    state.active = state.active.filter((x) => x !== u)
    state.defeated = Math.min(UPRISING_REQUIRED_COUNT, state.defeated + 1)
    if (state.defeated >= UPRISING_REQUIRED_COUNT && state.triggered >= UPRISING_REQUIRED_COUNT && state.active.length === 0) {
      state.finished = true
      return {
        wasUprising: true,
        uprisingName: u.name,
        crushed: true,
        defeatedCount: state.defeated,
        allDone: true,
      }
    }
    state.nextCheckAt = now + UPRISING_COOLDOWN_MS
    return {
      wasUprising: true,
      uprisingName: u.name,
      crushed: true,
      defeatedCount: state.defeated,
      allDone: false,
    }
  }
  return {
    wasUprising: true,
    uprisingName: u.name,
    crushed: false,
    defeatedCount: state.defeated,
    allDone: false,
  }
}
