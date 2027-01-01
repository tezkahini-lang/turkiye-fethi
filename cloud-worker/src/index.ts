import {verify93} from './stores93'
// Türkiye Fethi · Akın — Permanent Standalone Cloudflare Worker + D1 API
// Replaces temporary staging host with your permanent custom domain or *.workers.dev URL.

export interface Env {
  DB: D1Database
  PLAY_SERVICE_ACCOUNT?: string
  APPLE_STORE_CREDENTIALS?: string
}

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Akin',
  'Cache-Control': 'private, no-store',
}

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: CORS })
const bad = (message: string) => reply({ error: message }, 422)
const conflict = () =>
  reply({ code:'SAVE_CONFLICT', error: 'Kayıt başka cihazda değişti. Eşitleme panelini aç.' }, 409)
const hex = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('')
const clean = (name: unknown) =>
  typeof name === 'string' && /^[\p{L}0-9][\p{L}0-9 _-]{2,23}$/u.test(name.trim())
    ? name.trim()
    : ''
const fresh = (week: number) => ({
  week,
  max: 12000,
  hp: 12000,
  last: {} as Record<string, number>,
  damage: {} as Record<string, number>,
  names: {} as Record<string, string>,
  weak: 'cannon',
})
const amounts = (a: unknown, n: number) =>
  Array.isArray(a) && a.length === n && a.every((v) => Number.isSafeInteger(v) && v >= 0)
const valid = (s: any) =>
  Boolean(
    s &&
      s.world &&
      Array.isArray(s.owned) &&
      s.owned.length > 0 &&
      s.owned.length <= 973 &&
      s.owned.every((id: unknown) => Number.isSafeInteger(id) && (id as number) > 0) &&
      new Set(s.owned).size === s.owned.length &&
      s.levels &&
      Number.isInteger(s.levels.keep) &&
      s.levels.keep >= 0 && s.levels.keep <= 81 &&
      amounts(s.bag, 4) &&
      (amounts(s.troops, 4) || amounts(s.troops, 10)) &&
      Number.isSafeInteger(s.chests) &&
      s.chests >= 0 &&
      JSON.stringify(s).length <= 90000
  )

const HOURS = 3600000
const DAILY = 24 * HOURS
const ATTACK_TYPES = ['charge', 'cannon', 'flank']

// Unicode-aware word boundaries so Turkish letters (ç, ğ, ı, ö, ş, ü) are handled properly without false positives.
const BLOCKED_TERMS_RE = /(^|[^\p{L}\p{N}])(amk|aq|oç|oc|siktir|sikim|yarrak|orospu|piç|pezevenk|fuck|shit|bitch|nigger|faggot|kys|kill\s*yourself)(?=$|[^\p{L}\p{N}])/iu
function hasObjectionableText(text: string): boolean {
  return BLOCKED_TERMS_RE.test(text)
}

const REGIONS_PROVINCES: number[][] = [
  [10, 11, 16, 17, 22, 34, 39, 41, 54, 59, 77],
  [3, 9, 20, 35, 43, 45, 48, 64],
  [1, 7, 15, 31, 32, 33, 46, 80],
  [6, 18, 26, 38, 40, 42, 50, 51, 58, 66, 68, 70, 71],
  [5, 8, 14, 19, 28, 29, 37, 52, 53, 55, 57, 60, 61, 67, 69, 74, 78, 81],
  [4, 12, 13, 23, 24, 25, 30, 36, 44, 49, 62, 65, 75, 76],
  [2, 21, 27, 47, 56, 63, 72, 73, 79],
]

const ISTANBUL_STAGE_IDS = ['rumeli', 'donanma', 'halic', 'dis_sur', 'ic_kale_1', 'ic_kale_2', 'fatih_son']
const RANKINGS_TOP_LIMIT = 100
const ONLINE_WINDOW_MS = 120000 // 2 minutes strict active-presence window

const HTML_HEADERS: Record<string, string> = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch)
  )
}

function renderLandingPage(inviteCode: string): Response {
  const safeInvite = clean(inviteCode) || (inviteCode && /^[a-f0-9]{4,24}$/i.test(inviteCode) ? inviteCode : '')
  const inviteBlock = safeInvite
    ? `<div class="invite"><span>İttifak Davet Kodu</span><strong>${escapeHtml(safeInvite)}</strong><small>Oyunu açıp İttifak Merkezi’nden katılabilirsiniz.</small></div>`
    : ''
  const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Türkiye Fethi: İstanbul</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:radial-gradient(circle at top,#143a47,#07161c 70%);color:#f2efe6;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
    main{max-width:460px;width:100%;padding:28px 24px;border-radius:18px;background:rgba(10,30,38,.92);border:1px solid #d5ab64;box-shadow:0 18px 48px rgba(0,0,0,.45);text-align:center}
    h1{margin:0 0 8px;color:#ffe2a0;font-size:26px;letter-spacing:.3px}
    p{margin:0 0 18px;color:#c9ded9;line-height:1.5;font-size:14px}
    .invite{margin:16px 0 20px;padding:14px;border-radius:12px;background:rgba(242,198,117,.12);border:1px solid rgba(242,198,117,.45)}
    .invite span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#e8c783;margin-bottom:4px}
    .invite strong{display:block;font-size:20px;color:#fff3d1;font-family:ui-monospace,monospace}
    .invite small{display:block;margin-top:6px;font-size:12px;color:#bdd5cf}
    a.btn{display:inline-block;padding:12px 22px;border-radius:11px;background:linear-gradient(145deg,#ecc274,#c18636);color:#201106;font-weight:800;text-decoration:none;font-size:14px}
    .meta{margin-top:18px;font-size:11px;color:#89aaa5}
  </style>
</head>
<body>
  <main>
    <h1>Türkiye Fethi: İstanbul</h1>
    <p>81 il, 973 kale! Stratejini kur, ittifakına katıl ve İstanbul’un fethi için yarış.</p>
    ${inviteBlock}
    <a class="btn" href="https://comforting-florentine-d5a583.netlify.app/">Oyun Sayfasına Git</a>
    <div class="meta">Conquest of Türkiye: İstanbul · Cloud API Aktif</div>
  </main>
</body>
</html>`
  return new Response(html, { status: 200, headers: HTML_HEADERS })
}

function computeRankingStats(st: any) {
  const ownedCount = Array.isArray(st?.owned) ? st.owned.length : 0
  const crownedList: number[] = Array.isArray(st?.crowned) ? st.crowned : []
  const crownedSet = new Set(crownedList)
  const provinces = crownedList.length
  const regions = REGIONS_PROVINCES.filter((list) => list.every((pid) => crownedSet.has(pid))).length
  const defended = Math.max(0, Number(st?.record44?.defended) || 0)
  const medalsCount = Array.isArray(st?.medals44) ? st.medals44.length : 0
  const fatih = st?.fatih && typeof st.fatih === 'object' ? st.fatih : {}
  const istStages = ISTANBUL_STAGE_IDS.filter((id) => Boolean(fatih[id])).length
  const istanbul = Boolean(fatih.fatih_son)
  const uprisings = Math.max(0, Number(st?.uprising?.defeated) || 0)
  const keepLevel = Math.max(0, Number(st?.levels?.keep ?? 1))
  const wins = Math.max(0, Number(st?.wins) || 0)
  const points =
    Math.max(0, ownedCount - 1) * 30 +
    provinces * 250 +
    regions * 600 +
    defended * 25 +
    medalsCount * 100 +
    istStages * 400 +
    uprisings * 180 +
    (istanbul ? 2500 : 0)
  return {
    districts: ownedCount,
    provinces,
    regions,
    keepLevel,
    wins,
    istanbul: istanbul ? 1 : 0,
    points,
  }
}

function upsertRankingStmt(db: D1Database, uid: string, name: string, st: any, updated: number, preserveUpdated = false) {
  const r = computeRankingStats(st)
  const hanlik = typeof st?.hanlik === 'string' && st.hanlik.trim() ? st.hanlik.trim().slice(0, 40) : name
  return db
    .prepare(
      `INSERT INTO rankings22 (uid, name, hanlik, districts, provinces, regions, keep_level, wins, istanbul, points, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(uid) DO UPDATE SET
         name=excluded.name,
         hanlik=excluded.hanlik,
         districts=excluded.districts,
         provinces=excluded.provinces,
         regions=excluded.regions,
         keep_level=excluded.keep_level,
         wins=excluded.wins,
         istanbul=excluded.istanbul,
         points=excluded.points,
         updated=${preserveUpdated ? 'rankings22.updated' : 'excluded.updated'}`
    )
    .bind(uid, name, hanlik, r.districts, r.provinces, r.regions, r.keepLevel, r.wins, r.istanbul, r.points, updated)
}

function extractTenureStats(rawState: string | null | undefined, fallbackTs: number, now: number) {
  let startedAt = 0
  let loginDays = 0
  let chain = 0
  let istanbulConqueredAt = 0
  if (rawState) {
    try {
      const st = JSON.parse(rawState)
      if (Number.isFinite(Number(st?.startedAt)) && Number(st.startedAt) > 1600000000000) startedAt = Number(st.startedAt)
      if (Number.isFinite(Number(st?.world?.startedAt)) && Number(st.world.startedAt) > 1600000000000) {
        startedAt = startedAt ? Math.min(startedAt, Number(st.world.startedAt)) : Number(st.world.startedAt)
      }
      if (Array.isArray(st?.warHistory) && st.warHistory.length) {
        for (const h of st.warHistory) {
          const at = Number(h?.at)
          if (Number.isFinite(at) && at > 1600000000000) startedAt = startedAt ? Math.min(startedAt, at) : at
        }
      }
      if (!startedAt && Number.isFinite(Number(st?.last)) && Number(st.last) > 1600000000000) startedAt = Number(st.last)
      loginDays = Math.max(0, Math.floor(Number(st?.loginDays) || 0))
      chain = Math.max(0, Math.floor(Number(st?.chain) || 0))
      if (Number.isFinite(Number(st?.istanbulConqueredAt)) && Number(st.istanbulConqueredAt) > 1600000000000) {
        istanbulConqueredAt = Number(st.istanbulConqueredAt)
      }
    } catch {}
  }
  if (!startedAt && fallbackTs > 1600000000000) startedAt = fallbackTs
  const rawDaysSinceJoin = startedAt > 0 ? Math.max(1, Math.floor((Math.max(now, startedAt) - startedAt) / 86400000) + 1) : 1
  const resolvedLoginDays = Math.max(1, loginDays || chain || 1)
  const daysSinceJoin = Math.max(rawDaysSinceJoin, resolvedLoginDays)
  const daysToIstanbul =
    istanbulConqueredAt > 0 && startedAt > 0
      ? Math.max(1, Math.floor((Math.max(istanbulConqueredAt, startedAt) - startedAt) / 86400000) + 1)
      : 0
  return {
    startedAt,
    daysSinceJoin,
    loginDays: resolvedLoginDays,
    istanbulConqueredAt,
    daysToIstanbul,
  }
}

const REGION_PROVINCES_7: Record<string, number[]> = {
  marmara: [10, 11, 16, 17, 22, 34, 39, 41, 54, 59, 77],
  ege: [3, 9, 20, 35, 43, 45, 48, 64],
  akdeniz: [1, 7, 15, 31, 32, 33, 46, 80],
  ic_anadolu: [6, 18, 26, 38, 40, 42, 50, 51, 58, 66, 68, 70, 71],
  karadeniz: [5, 8, 14, 19, 28, 29, 37, 52, 53, 55, 57, 60, 61, 67, 69, 74, 78, 81],
  dogu_anadolu: [4, 12, 13, 23, 24, 25, 30, 36, 44, 49, 62, 65, 75, 76],
  guneydogu: [2, 21, 27, 47, 56, 63, 72, 73, 79],
}
const PROV_TO_REGION = new Map<number, string>()
for (const [rid, provs] of Object.entries(REGION_PROVINCES_7)) {
  for (const pid of provs) PROV_TO_REGION.set(pid, rid)
}
function extractRegionCounts(rawState: string | null | undefined): Record<string, number> {
  const counts: Record<string, number> = {
    marmara: 0, ege: 0, akdeniz: 0, ic_anadolu: 0, karadeniz: 0, dogu_anadolu: 0, guneydogu: 0,
  }
  if (!rawState) return counts
  try {
    const st = JSON.parse(rawState)
    const crowned: any[] = Array.isArray(st?.crowned) ? st.crowned : []
    for (const pid of crowned) {
      const rid = PROV_TO_REGION.get(Number(pid))
      if (rid) counts[rid] = (counts[rid] || 0) + 1
    }
  } catch {}
  return counts
}

function mapRankingRow(r: any, rank: number, now = Date.now(), precomputedRegions?: Record<string, number>) {
  const lastSeen = Number(r.updated) || 0
  const tenure = extractTenureStats(r.save_state, lastSeen, now)
  const regions = precomputedRegions || extractRegionCounts(r.save_state)
  return {
    rank,
    uid: r.uid,
    name: r.name,
    hanlik: r.hanlik || r.name,
    districts: Number(r.districts) || 0,
    castles: Number(r.districts) || 0,
    provinces: Number(r.provinces) || 0,
    regionsCount: Number(r.regions) || 0,
    regions,
    keepLevel: Number(r.keep_level ?? 1),
    wins: Number(r.wins) || 0,
    istanbul: Boolean(r.istanbul),
    points: Number(r.points) || 0,
    score: Number(r.points) || 0,
    updated: lastSeen,
    lastSeen,
    online: lastSeen > 0 && now - lastSeen < ONLINE_WINDOW_MS,
    startedAt: tenure.startedAt,
    daysSinceJoin: tenure.daysSinceJoin,
    loginDays: tenure.loginDays,
    daysToIstanbul: tenure.daysToIstanbul,
  }
}

async function buildOnlineRankings(db: D1Database, myUid = '', board = 'points') {
  const now = Date.now()
  const safeBoard = (board === 'provinces' || board === 'districts' || board in REGION_PROVINCES_7) ? board : 'points'
  const isRegionBoard = safeBoard in REGION_PROVINCES_7

  if (isRegionBoard) {
    // Compute regional rankings across ALL players (never sliced by global top 100!)
    const allRes = await db
      .prepare(
        `SELECT r.uid, r.name, r.hanlik, r.districts, r.provinces, r.regions, r.keep_level, r.wins, r.istanbul, r.points, r.updated, s.state AS save_state
         FROM rankings22 r
         LEFT JOIN players22 p ON p.uid = r.uid
         LEFT JOIN saves s ON s.owner = p.owner`
      )
      .all<any>()
    const scored = (allRes.results || []).map((r: any) => {
      const regions = extractRegionCounts(r.save_state)
      return { raw: r, regions, rVal: regions[safeBoard] || 0 }
    })
    scored.sort((a, b) =>
      b.rVal - a.rVal ||
      (Number(b.raw.provinces) || 0) - (Number(a.raw.provinces) || 0) ||
      (Number(b.raw.districts) || 0) - (Number(a.raw.districts) || 0) ||
      (Number(b.raw.points) || 0) - (Number(a.raw.points) || 0) ||
      String(a.raw.uid).localeCompare(String(b.raw.uid))
    )
    const mappedAll = scored.map((it, idx) => mapRankingRow(it.raw, idx + 1, now, it.regions))
    const list = mappedAll.slice(0, RANKINGS_TOP_LIMIT)
    const me = myUid ? mappedAll.find((x) => x.uid === myUid) || null : null
    return {
      rows: list,
      me,
      board: safeBoard,
      total: mappedAll.length,
      limit: RANKINGS_TOP_LIMIT,
      onlineWindowMs: ONLINE_WINDOW_MS,
    }
  }

  const orderSql =
    safeBoard === 'provinces'
      ? 'r.provinces DESC, r.districts DESC, r.points DESC, r.uid ASC'
      : safeBoard === 'districts'
        ? 'r.districts DESC, r.provinces DESC, r.points DESC, r.uid ASC'
        : 'r.points DESC, r.districts DESC, r.uid ASC'

  const [topRes, totalRes, meRow] = await Promise.all([
    db
      .prepare(
        `SELECT r.uid, r.name, r.hanlik, r.districts, r.provinces, r.regions, r.keep_level, r.wins, r.istanbul, r.points, r.updated, s.state AS save_state
         FROM rankings22 r
         LEFT JOIN players22 p ON p.uid = r.uid
         LEFT JOIN saves s ON s.owner = p.owner
         ORDER BY ${orderSql}
         LIMIT ?`
      )
      .bind(RANKINGS_TOP_LIMIT)
      .all<any>(),
    db.prepare('SELECT COUNT(*) AS total FROM rankings22').first<{ total: number }>(),
    myUid
      ? db
          .prepare(
            `SELECT r.uid, r.name, r.hanlik, r.districts, r.provinces, r.regions, r.keep_level, r.wins, r.istanbul, r.points, r.updated, s.state AS save_state
             FROM rankings22 r
             LEFT JOIN players22 p ON p.uid = r.uid
             LEFT JOIN saves s ON s.owner = p.owner
             WHERE r.uid = ?`
          )
          .bind(myUid)
          .first<any>()
      : Promise.resolve(null),
  ])

  const list = (topRes.results || []).map((r: any, idx: number) => mapRankingRow(r, idx + 1, now))
  let me: any = list.find((r) => myUid && r.uid === myUid) || null
  if (!me && meRow) {
    const rankWhere =
      safeBoard === 'provinces'
        ? `WHERE provinces > ? OR (provinces = ? AND districts > ?) OR (provinces = ? AND districts = ? AND points > ?) OR (provinces = ? AND districts = ? AND points = ? AND uid < ?)`
        : safeBoard === 'districts'
          ? `WHERE districts > ? OR (districts = ? AND provinces > ?) OR (districts = ? AND provinces = ? AND points > ?) OR (districts = ? AND provinces = ? AND points = ? AND uid < ?)`
          : `WHERE points > ? OR (points = ? AND districts > ?) OR (points = ? AND districts = ? AND uid < ?)`
    const bindVals =
      safeBoard === 'provinces'
        ? [meRow.provinces, meRow.provinces, meRow.districts, meRow.provinces, meRow.districts, meRow.points, meRow.provinces, meRow.districts, meRow.points, meRow.uid]
        : safeBoard === 'districts'
          ? [meRow.districts, meRow.districts, meRow.provinces, meRow.districts, meRow.provinces, meRow.points, meRow.districts, meRow.provinces, meRow.points, meRow.uid]
          : [meRow.points, meRow.points, meRow.districts, meRow.points, meRow.districts, meRow.uid]
    const rankRes = await db.prepare(`SELECT COUNT(*) + 1 AS rank FROM rankings22 ${rankWhere}`).bind(...bindVals).first<{ rank: number }>()
    me = mapRankingRow(meRow, Number(rankRes?.rank) || list.length + 1, now)
  }

  return {
    rows: list,
    me,
    board: safeBoard,
    total: Number(totalRes?.total) || list.length,
    limit: RANKINGS_TOP_LIMIT,
    onlineWindowMs: ONLINE_WINDOW_MS,
  }
}

async function buildAllianceRankings(db: D1Database) {
  const [guildRes, rankRes] = await Promise.all([
    db.prepare('SELECT id, name, body FROM guilds22').all<any>(),
    db.prepare('SELECT uid, districts, provinces, points, keep_level, wins FROM rankings22').all<any>(),
  ])
  const byUid = new Map<string, any>()
  for (const r of rankRes.results || []) byUid.set(r.uid, r)
  const list = (guildRes.results || []).map((gr: any) => {
    let body: any = {}
    try { body = JSON.parse(gr.body) } catch {}
    const people: any[] = Array.isArray(body.people) ? body.people : []
    let totalPoints = 0
    let totalCastles = 0
    let totalProvinces = 0
    let totalWins = 0
    let maxKeep = 0
    for (const m of people) {
      const stats = byUid.get(m.uid)
      if (!stats) continue
      totalPoints += Number(stats.points) || 0
      totalCastles += Number(stats.districts) || 0
      totalProvinces += Number(stats.provinces) || 0
      totalWins += Number(stats.wins) || 0
      const kl = Number(stats.keep_level) || 0
      if (kl > maxKeep) maxKeep = kl
    }
    return {
      id: gr.id,
      name: gr.name,
      hall: Number(body.hall) || 1,
      fund: Number(body.fund) || 0,
      memberCount: people.length,
      totalPoints,
      totalCastles,
      totalProvinces,
      totalWins,
      maxKeep,
    }
  })
  list.sort(
    (a, b) =>
      b.totalPoints - a.totalPoints ||
      b.hall - a.hall ||
      b.totalCastles - a.totalCastles ||
      String(a.id).localeCompare(String(b.id))
  )
  return {
    rows: list.slice(0, 100).map((row, idx) => ({ ...row, rank: idx + 1 })),
    total: list.length,
    limit: 100,
  }
}

const DAILY_DONATE_MAX = 3
const DAILY_GIFT_SEND_MAX = 3
const DAILY_GIFT_RECV_DISTINCT_MAX = 3
const DAILY_STRIKE_MAX = 3

function trDayOf(ts: number): number {
  return Math.floor((ts + 10800000) / 86400000)
}

function pruneOldDays(obj: Record<string, any> | undefined, today: number) {
  if (!obj || typeof obj !== 'object') return {}
  const out: Record<string, any> = {}
  for (const k of Object.keys(obj)) {
    const dk = Number(k)
    if (Number.isFinite(dk) && dk >= today - 2) out[k] = obj[k]
  }
  return out
}

function memberDailyUsed(m: any, dayField: string, countField: string, today: number): number {
  return m && Number(m[dayField]) === today ? Number(m[countField]) || 0 : 0
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
    const url = new URL(req.url)

    if (url.pathname === '/' && req.method === 'GET') {
      return renderLandingPage(url.searchParams.get('ittifak') || '')
    }

    if (url.pathname === '/health') {
      return reply({ ok: true, service: 'turkiye-fethi-cloud', version: '1.0.10', rewardLedger: 1, now: Date.now() })
    }

    if (url.pathname === '/api/akin/rankings' && req.method === 'GET') {
      const uid = (url.searchParams.get('uid') || '').trim()
      const safeUid = /^[a-f0-9]{16}$/i.test(uid) ? uid : ''
      const board = (url.searchParams.get('board') || 'points').trim()
      const data = await buildOnlineRankings(env.DB, safeUid, board)
      return reply({ ...data, now: Date.now() })
    }

    if (url.pathname === '/api/akin/alliance-rankings' && req.method === 'GET') {
      const data = await buildAllianceRankings(env.DB)
      return reply({ ...data, now: Date.now() })
    }

    if (url.pathname !== '/api/akin' || req.method !== 'POST') {
      return reply({ error: 'Not found' }, 404)
    }

    if (
      req.headers.get('x-akin') !== '22' ||
      !req.headers.get('content-type')?.includes('application/json')
    ) {
      return reply({ error: 'Forbidden' }, 403)
    }
    if (Number(req.headers.get('content-length')) > 110000) {
      return reply({ error: 'Payload too large' }, 413)
    }

    const x = (await req.json().catch(() => null)) as any
    if (!x) return bad('Geçersiz istek.')

    // Public rankings op (no key required; optional uid returns exact personal rank outside Top 100)
    if (x.op === 'rankings') {
      const uid = typeof x.uid === 'string' && /^[a-f0-9]{16}$/i.test(x.uid.trim()) ? x.uid.trim() : ''
      const board = typeof x.board === 'string' ? x.board.trim() : 'points'
      const data = await buildOnlineRankings(env.DB, uid, board)
      return reply({ ...data, now: Date.now() })
    }
    if (x.op === 'allianceRankings') {
      const data = await buildAllianceRankings(env.DB)
      return reply({ ...data, now: Date.now() })
    }

    if (typeof x.key !== 'string' || !/^[0-9a-f]{48}$/.test(x.key)) {
      return reply({ code:'INVALID_KEY', error: 'Komutan anahtarını kontrol et.' }, 401)
    }

    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(x.key)
    )
    const owner =
      'k22-' +
      Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')

    const sql = (s: string, ...args: any[]) =>
      args.length ? env.DB.prepare(s).bind(...args) : env.DB.prepare(s)
    const one = (s: string, ...a: any[]) => sql(s, ...a).first<any>()
    const rows = async (s: string, ...a: any[]) =>
      (await sql(s, ...a).all<any>()).results || []

    const now = Date.now()
    const day = Math.floor((now + 3 * HOURS) / DAILY)
    const week = Math.floor((day + 3) / 7)
    const ends = (week * 7 + 4) * DAILY - 3 * HOURS
    const op = String(x.op || '')

    try {
      let p = await one('SELECT uid,name,guild,ver FROM players22 WHERE owner=?', owner)

      // Account Deletion (Apple App Store Guideline 5.1.1(v))
      if (op === 'deleteAccount') {
        if (!p) return reply({ ok: true, deleted: false })
        const batch: D1PreparedStatement[] = [
          sql('DELETE FROM saves WHERE owner=?', owner),
          sql('DELETE FROM reward93 WHERE uid=?', p.uid),
          sql('DELETE FROM players22 WHERE owner=?', owner),
          sql('DELETE FROM tourney22 WHERE uid=?', p.uid),
          sql('DELETE FROM prizes22 WHERE uid=?', p.uid),
          sql('DELETE FROM referrals41 WHERE invited=? OR inviter=?', p.uid, p.uid),
          sql('DELETE FROM rankings22 WHERE uid=?', p.uid),
        ]
        if (p.guild) {
          const gr = await one('SELECT * FROM guilds22 WHERE id=?', p.guild)
          if (gr) {
            const g = JSON.parse(gr.body)
            g.people = (g.people || []).filter((m: any) => m.uid !== p.uid)
            if (!g.people.length) {
              batch.push(
                sql('DELETE FROM guilds22 WHERE id=?', p.guild),
                sql('DELETE FROM pacts22 WHERE sender=? OR receiver=?', p.guild, p.guild)
              )
            } else {
              if (g.leader === p.uid) g.leader = g.people[0].uid
              batch.push(
                sql(
                  'UPDATE guilds22 SET body=?, rev=rev+1 WHERE id=?',
                  JSON.stringify(g),
                  p.guild
                )
              )
            }
          }
        }
        await env.DB.batch(batch)
        return reply({ ok: true, deleted: true })
      }

      if (!p && op === 'register') {
        const name = clean(x.name)
        if (!valid(x.state)) return bad('Oyun kaydı okunamadı. Oyunu güncelleyip tekrar dene.')
        if (!name) return bad('3–24 karakterlik komutan adı gerekli.')
        const uid = hex(8)
        await env.DB.batch([
          sql('INSERT INTO players22(owner,uid,name,ver) VALUES(?,?,?,1)', owner, uid, name),
          sql(
            'INSERT INTO saves(owner,state,version,updated) VALUES(?,?,1,?)',
            owner,
            JSON.stringify(x.state),
            now
          ),
          upsertRankingStmt(env.DB, uid, name, x.state, now),
        ])
        p = { uid, name, guild: null, ver: 1 }
      }

      if (!p) return reply({ code:'COMMANDER_MISSING', error: 'Bu anahtara ait bir komutan bulunamadı.' }, 401)
      const { uid, name } = p

      if(op==='store93')return reply(await verify93(env,x.platform,x.items))
      if (op === 'reward93') {
        const kind=String(x.kind), ticket=String(x.ticket), mode=String(x.mode)
        if(!['gold','food','wood','stone','chest'].includes(kind)||!/^[a-f0-9]{32}$/.test(ticket)||!['hold','finish','cancel'].includes(mode))return bad('Geçersiz ödül isteği.')
        const today=Math.floor((now+10800000)/86400000)
        const day=mode==='hold'?today:Number(x.day)
        if(!Number.isInteger(day)||day>today||day<today-7)return bad('Ödül süresi doldu.')
        const bucket=kind==='chest'?'chest':'resource',limit=bucket==='chest'?3:10
        const key=[uid,day,bucket,ticket,kind]
        if(mode==='hold'){
          // Persist any prior device-side claims as deterministic paid ledger rows so two devices can NEVER exceed the shared cap!
          const prior=Math.max(0,Math.min(limit,Math.trunc(Number(x.used)||0)))
          const seedKind=bucket==='chest'?'chest':'gold'
          for(let si=0;si<prior;si++){
            const seedTicket=`legacy-${day}-${bucket}-${si}`.padEnd(32,'0').slice(0,32)
            await sql('INSERT OR IGNORE INTO reward93(uid,day,bucket,ticket,kind,paid,expires) SELECT ?,?,?,?,?,1,0 WHERE (SELECT COUNT(*) FROM reward93 WHERE uid=? AND day=? AND bucket=? AND paid=1) < ?',
              uid,day,bucket,seedTicket,seedKind,uid,day,bucket,prior).run()
          }
          // A single SQLite statement serializes competing reservations across devices.
          await sql(`INSERT OR IGNORE INTO reward93(uid,day,bucket,ticket,kind,expires)
            SELECT ?,?,?,?,?,? WHERE
            (SELECT count(*) FROM reward93 WHERE uid=? AND day=? AND bucket=? AND (paid=1 OR expires>?)) < ?`,
            ...key,now+300000,uid,day,bucket,now,limit).run()
          if(Math.random()<0.02)await sql('DELETE FROM reward93 WHERE day<?',today-7).run()
        }else if(mode==='cancel'){
          await sql('DELETE FROM reward93 WHERE uid=? AND day=? AND bucket=? AND ticket=? AND kind=? AND paid=0',...key).run()
          return reply({ok:true})
        }else{
          // Late confirmations may use an unclaimed slot, never displace another active reservation.
          await sql(`UPDATE reward93 SET paid=1 WHERE uid=? AND day=? AND bucket=? AND ticket=? AND kind=? AND paid=0
            AND (expires>? OR (SELECT count(*) FROM reward93 WHERE uid=? AND day=? AND bucket=? AND (paid=1 OR expires>?))<?)`,
            ...key,now,uid,day,bucket,now,limit).run()
        }
        const row=await one('SELECT paid,expires FROM reward93 WHERE uid=? AND day=? AND bucket=? AND ticket=? AND kind=?',...key)
        const counts=await one('SELECT count(*) AS used FROM reward93 WHERE uid=? AND day=? AND bucket=? AND paid=1',uid,day,bucket)
        const ok=!!row&&(mode==='hold'?(!row.paid&&row.expires>now):!!row.paid)
        return reply({ok,day,used:counts.used,ticket,final:mode==='finish'&&(!row||counts.used>=limit)})
      }

      if (op === 'save') {
        if (!valid(x.state) || !Number.isSafeInteger(x.version))
          return bad('Geçersiz kayıt.')
        const r = await sql(
          'UPDATE saves SET state=?,version=version+1,updated=? WHERE owner=? AND version=?',
          JSON.stringify(x.state),
          now,
          owner,
          x.version
        ).run()
        if (!r.meta.changes) {
          // Retry after a committed write whose response was lost: never overwrite a different save.
          const current = await one('SELECT version,state,updated FROM saves WHERE owner=?', owner)
          if (current?.version === x.version + 1 && current.state === JSON.stringify(x.state))
            return reply({ version: current.version, updated: current.updated })
          return conflict()
        }
        // A ranking outage must not turn an already committed save into a failed save response.
        // Background/away saves persist progress without bumping last-seen online timestamp.
        try { await upsertRankingStmt(env.DB, uid, name, x.state, now, Boolean(x.away)).run() }
        catch { console.warn('Ranking refresh failed after save') }
        return reply({ version: x.version + 1, updated: now })
      }

      const saved = await one('SELECT version,state,updated FROM saves WHERE owner=?', owner)
      if (op === 'load' || op === 'register') {
        return reply({
          uid,
          name,
          team: p.guild,
          storeVerification:{ios:!!env.APPLE_STORE_CREDENTIALS,android:!!env.PLAY_SERVICE_ACCOUNT},
          state: JSON.parse(saved.state),
          version: saved.version,
          updated: saved.updated,
        })
      }

      const state = JSON.parse(saved.state)
      const run = await one(
        'SELECT score,target,ends,seq,last FROM tourney22 WHERE uid=? AND day=? ORDER BY seq DESC LIMIT 1',
        uid,
        day
      )

      if (op === 'start') {
        if (run?.ends > now || run?.seq >= 3 || (now + 3 * HOURS) % DAILY > DAILY - 15000)
          return bad('Bugünkü tur durumunu yenile.')
        const r = {
          seq: (run?.seq || 0) + 1,
          score: 0,
          target: Math.floor(Math.random() * 9),
          ends: now + 15000,
        }
        await sql(
          'INSERT INTO tourney22(uid,day,week,seq,guild,score,target,ends,last) VALUES(?,?,?,?,?,0,?,?,0)',
          uid,
          day,
          week,
          r.seq,
          p.guild,
          r.target,
          r.ends
        ).run()
        return reply({ run: r, left: 3 - r.seq, now })
      }

      if (op === 'hit') {
        if (!run || now >= run.ends) return bad('Tur tamamlandı.')
        if (run.target === x.target && run.score === x.score && now - run.last >= 250) {
          const next = (run.target + 1 + Math.floor(Math.random() * 8)) % 9
          const r = await sql(
            'UPDATE tourney22 SET score=score+1,target=?,last=? WHERE uid=? AND day=? AND seq=? AND score=?',
            next,
            now,
            uid,
            day,
            run.seq,
            run.score
          ).run()
          if (r.meta.changes) {
            run.score++
            run.target = next
          }
        }
        return reply({ run, left: 3 - run.seq, now })
      }

      let row = p.guild ? await one('SELECT * FROM guilds22 WHERE id=?', p.guild) : null
      let g: any = row ? JSON.parse(row.body) : null

      const rankings = async () => {
        const soloSql =
          'SELECT p.uid,p.name,sum(t.score) points FROM tourney22 t JOIN players22 p ON p.uid=t.uid WHERE t.week=? GROUP BY p.uid HAVING points>0 ORDER BY points DESC,p.uid'
        const [solo, group, last, entries, participation] = await Promise.all([
          rows(soloSql, week),
          rows(
            'SELECT g.id,g.name,sum(t.score) points FROM tourney22 t JOIN guilds22 g ON g.id=t.guild WHERE t.week=? GROUP BY g.id HAVING points>0 ORDER BY points DESC,g.id',
            week
          ),
          rows(soloSql + ' LIMIT 10', week - 1),
          rows('SELECT kind FROM prizes22 WHERE uid=? AND week=?', uid, week),
          one(
            'SELECT sum(score) n FROM tourney22 WHERE week=? AND uid=? AND guild=?',
            week,
            uid,
            p.guild
          ),
        ])
        const rank = last.findIndex((t) => t.uid === uid)
        return {
          run,
          left: 3 - (run?.seq || 0),
          solo: solo.slice(0, 10),
          group: group.slice(0, 10),
          claimed: entries.map((e) => e.kind),
          prizes: {
            solo: (solo.find((t) => t.uid === uid)?.points || 0) >= 10 ? 1 : 0,
            group:
              participation?.n > 0 &&
              (group.find((t) => t.id === p.guild)?.points || 0) >= 25
                ? 2
                : 0,
            rank: rank < 0 ? 0 : rank < 3 ? 4 : 2,
          },
        }
      }

      const pacts = () =>
        rows(
          'SELECT * FROM pacts22 WHERE (sender=? OR receiver=?) AND expires>?',
          p.guild,
          p.guild,
          now
        )

      if (op === 'view') {
        const today = trDayOf(now)
        if (g) {
          const meInG = (g.people || []).find((m: any) => m.uid === uid)
          if (meInG && now - (Number(meInG.seen) || 0) >= 60000) {
            meInG.seen = now
            await sql('UPDATE guilds22 SET body=?,rev=rev+1 WHERE id=? AND rev=?', JSON.stringify(g), row.id, row.rev).run().catch(() => {})
          }
        }
        const [teams, pendingRows] = await Promise.all([
          rows(
            "SELECT id,name,json_extract(body,'$.hall') hall,json_array_length(body,'$.people') count,COALESCE(json_array_length(body,'$.pending'),0) pendingCount FROM guilds22 ORDER BY name LIMIT 150"
          ),
          p.guild
            ? Promise.resolve([])
            : rows(
                "SELECT id FROM guilds22 WHERE json_type(body,'$.pending')='array' AND EXISTS (SELECT 1 FROM json_each(body,'$.pending') WHERE json_extract(value,'$.uid')=?)",
                uid
              ),
        ])
        const result: any = {
          uid,
          name,
          now,
          teams,
          pendingGuilds: pendingRows.map((r: any) => r.id),
          team: p.guild,
          week,
        }
        if (g) {
          const z = g.boss.week === week ? g.boss : fresh(week)
          const standing = Object.keys(z.damage)
            .map((id) => ({ name: z.names[id], damage: z.damage[id] }))
            .sort((a, b) => b.damage - a.damage)
          const { boss, parcels, ...info } = g
          const memberUids = (g.people || []).map((m: any) => m.uid)
          const seenRows = memberUids.length
            ? await rows(
                `SELECT uid, updated FROM rankings22 WHERE uid IN (${memberUids.map(() => '?').join(',')})`,
                ...memberUids
              )
            : []
          const seenByUid = new Map<string, number>()
          for (const sr of seenRows) seenByUid.set(sr.uid, Number(sr.updated) || 0)
          const aidToday = (g.aidLog && typeof g.aidLog === 'object' && g.aidLog[String(today)]) || {}
          const myMember = (g.people || []).find((m: any) => m.uid === uid)
          const donUsed = memberDailyUsed(myMember, 'donDay', 'donToday', today)
          const giftUsed = memberDailyUsed(myMember, 'giftDay', 'giftToday', today)
          const strikeDayMap = (z.dayHits && z.dayHits[String(today)]) || {}
          const strikeUsed = Number(strikeDayMap[uid]) || 0
          const enrichedPeople = (g.people || []).map((m: any) => {
            const lastSeen = Math.max(Number(m.seen) || 0, seenByUid.get(m.uid) || 0)
            const recvSenders = Array.isArray(aidToday[m.uid]) ? aidToday[m.uid] : []
            return {
              ...m,
              lastSeen,
              online: lastSeen > 0 && now - lastSeen < ONLINE_WINDOW_MS,
              aidSendersToday: recvSenders.length,
              aidLimitReached: recvSenders.length >= DAILY_GIFT_RECV_DISTINCT_MAX && !recvSenders.includes(uid),
            }
          })
          result.g = {
            ...info,
            people: enrichedPeople,
            pending: Array.isArray(g.pending) ? g.pending : [],
            parcels: parcels.filter((t: any) => t.to === uid || t.by === uid),
          }
          result.myLimits = {
            donateUsed: donUsed,
            donateLeft: Math.max(0, DAILY_DONATE_MAX - donUsed),
            donateMax: DAILY_DONATE_MAX,
            giftUsed,
            giftLeft: Math.max(0, DAILY_GIFT_SEND_MAX - giftUsed),
            giftMax: DAILY_GIFT_SEND_MAX,
            giftRecvMax: DAILY_GIFT_RECV_DISTINCT_MAX,
            aidReceivedToday: Array.isArray(aidToday[uid]) ? aidToday[uid].length : 0,
            strikeUsed,
            strikeLeft: Math.max(0, DAILY_STRIKE_MAX - strikeUsed),
            strikeMax: DAILY_STRIKE_MAX,
          }
          result.siege = {
            hp: z.hp,
            max: z.max,
            standing,
            weak: z.weak,
            contributors: standing.length,
            next: (z.last[uid] || 0) + 60000,
            personal: z.damage[uid] || 0,
            dayUsed: strikeUsed,
            dayLeft: Math.max(0, DAILY_STRIKE_MAX - strikeUsed),
            dayMax: DAILY_STRIKE_MAX,
            rewardChests: 5,
            ends,
            claimed: Boolean(
              await one(
                "SELECT 1 FROM prizes22 WHERE uid=? AND week=? AND kind='boss'",
                uid,
                week
              )
            ),
          }
          result.pacts = await pacts()
        }
        if (x.ranks) Object.assign(result, await rankings())
        return reply(result)
      }

      if (op === 'memberInfo') {
        if (!g) return bad('Bir ittifakta değilsin.')
        const targetUid = String(x.to || '').trim()
        const targetMember = (g.people || []).find((m: any) => m.uid === targetUid)
        if (!targetMember) return bad('Üye bu ittifakta bulunamadı.')
        const targetPlayer = await one('SELECT uid, name, owner FROM players22 WHERE uid=?', targetUid)
        const targetSave = targetPlayer
          ? await one('SELECT state, updated FROM saves WHERE owner=?', targetPlayer.owner)
          : null
        const targetRank = await one(
          'SELECT districts, provinces, keep_level, wins, istanbul, points, updated FROM rankings22 WHERE uid=?',
          targetUid
        )
        let ownedIds: number[] = []
        let capital = 0
        let troops: number[] = []
        let hanlik = targetMember.name
        let keepLevel = Number(targetRank?.keep_level ?? 0)
        if (targetSave?.state) {
          try {
            const ts = JSON.parse(targetSave.state)
            if (Array.isArray(ts.owned)) ownedIds = ts.owned.filter((n: any) => Number.isInteger(n)).slice(0, 973)
            capital = Number(ts.capital) || ownedIds[0] || 0
            if (Array.isArray(ts.troops)) troops = ts.troops.map((n: any) => Math.max(0, Math.floor(Number(n) || 0)))
            if (typeof ts.hanlik === 'string' && ts.hanlik.trim()) hanlik = ts.hanlik.trim().slice(0, 32)
            if (Number.isFinite(Number(ts.levels?.keep))) keepLevel = Math.max(0, Math.floor(Number(ts.levels.keep)))
          } catch {}
        }
        const lastSeen = Math.max(Number(targetMember.seen) || 0, Number(targetRank?.updated) || 0)
        const armyCount = troops.reduce((a, b) => a + b, 0)
        return reply({
          member: {
            uid: targetUid,
            name: targetMember.name,
            hanlik,
            isLeader: g.leader === targetUid,
            given: Number(targetMember.given) || 0,
            online: lastSeen > 0 && now - lastSeen < ONLINE_WINDOW_MS,
            lastSeen,
            keepLevel,
            ownedCount: ownedIds.length || Number(targetRank?.districts) || 0,
            ownedIds,
            capital,
            provinceCount: Number(targetRank?.provinces) || 0,
            wins: Number(targetRank?.wins) || 0,
            istanbul: Boolean(targetRank?.istanbul),
            points: Number(targetRank?.points) || 0,
            armyCount,
            troops,
          },
          now,
        })
      }

      if (op === 'ping') {
        const isActive = x.active !== false
        if (isActive) {
          await sql('UPDATE rankings22 SET updated=? WHERE uid=? AND updated<?', now, uid, now - 45000).run().catch(() => {})
        }
        if (!g) return reply({ team: null, now })
        const meInG = (g.people || []).find((m: any) => m.uid === uid)
        if (isActive && meInG && now - (Number(meInG.seen) || 0) >= 45000) {
          meInG.seen = now
          await sql('UPDATE guilds22 SET body=?,rev=rev+1 WHERE id=? AND rev=?', JSON.stringify(g), row.id, row.rev).run().catch(() => {})
        }
        return reply({
          team: p.guild,
          latest: g.feed[0]?.at || 0,
          notice: g.feed[0]?.text,
          waiting: g.parcels.some((r: any) => r.to === uid && r.at <= now),
          title: g.name,
          now,
        })
      }

      if (op === 'friends') {
        const pending = await one(
          'SELECT count(*) n FROM referrals41 WHERE inviter=? AND paid=0',
          uid
        )
        return reply({
          pending: pending.n,
          used: Boolean(await one('SELECT 1 FROM referrals41 WHERE invited=?', uid)),
        })
      }

      const ops: D1PreparedStatement[] = []
      let touched = false
      let remove = false
      let create = false
      const empty = (): number[] => Array(state.troops.length).fill(0)
      const delta = { bag: [0, 0, 0, 0], troops: empty(), chests: 0, shield: 0 }

      const change = (bag: number[], troops = empty(), chests = 0) => {
        if (x.version !== saved.version) throw Error('rev')
        touched = true
        for (let i = 0; i < 4; i++) {
          if (state.bag[i] + bag[i] < 0) throw Error('cost')
          const l = state.levels || {}
          // Exact match to client bagCaps formula in Offline.vue
          const limits = [
            1000 + (l.keep || 0) * 110 + (l.mint || 0) * 180 + (l.market || 0) * 100 + (l.barn || 0) * 160,
            200 + (l.keep || 0) * 90 + (l.farm || 0) * 160 + (l.wind || 0) * 160 + (l.barn || 0) * 180,
            200 + (l.keep || 0) * 90 + (l.mill || 0) * 160 + (l.market || 0) * 90 + (l.barn || 0) * 140,
            200 + (l.keep || 0) * 90 + (l.quarry || 0) * 160 + (l.mine || 0) * 160 + (l.barn || 0) * 140,
          ]
          const limit = limits[i]
          const credit =
            bag[i] > 0 ? Math.min(bag[i], Math.max(0, limit - state.bag[i])) : bag[i]
          state.bag[i] += credit
          delta.bag[i] += credit
        }
        for (let i = 0; i < state.troops.length; i++) {
          if (state.troops[i] + troops[i] < 0) throw Error('cost')
          state.troops[i] += troops[i]
          delta.troops[i] += troops[i]
        }
        state.chests += chests
        delta.chests += chests
      }

      const post = (text: string, chat = false) => {
        g.feed.unshift({ at: now, by: name, text, chat })
        g.feed.length = Math.min(50, g.feed.length)
      }

      const prize = (kind: string, n: number) => {
        ops.push(sql('INSERT INTO prizes22(uid,week,kind) VALUES(?,?,?)', uid, week, kind))
        change([0, 0, 0, 0], undefined, n)
      }

      if (op === 'redeem') {
        const code = String(x.code || '').toLowerCase()
        if (!/^han-[a-f0-9]{12}$/.test(code) || state.claimedRef)
          return bad('Davet kodu geçersiz veya kullanılmış.')
        const others = await rows(
          'SELECT uid FROM players22 WHERE substr(uid,1,12)=? LIMIT 2',
          code.slice(4)
        )
        if (others.length !== 1 || others[0].uid === uid)
          return bad('Başka bir komutanın davet kodunu gir.')
        const other = others[0].uid
        if (await one('SELECT 1 FROM referrals41 WHERE invited=? AND inviter=?', other, uid))
          return bad('Karşılıklı davet kullanılamaz.')
        ops.push(
          sql('INSERT INTO referrals41(invited,inviter,paid) VALUES(?,?,0)', uid, other)
        )
        state.claimedRef = true
        change([100, 100, 100, 100], undefined, 2)
      } else if (op === 'collectFriends') {
        const due = await rows(
          'SELECT invited FROM referrals41 WHERE inviter=? AND paid=0 LIMIT 20',
          uid
        )
        if (!due.length) return bad('Henüz onaylanan davet yok.')
        for (const item of due)
          ops.push(
            sql(
              'UPDATE referrals41 SET paid=1 WHERE invited=? AND inviter=?',
              item.invited,
              uid
            )
          )
        state.invitedCount = (state.invitedCount || 0) + due.length
        change([100, 100, 100, 100].map((n) => n * due.length), undefined, 2 * due.length)
      } else if (op === 'prize') {
        const scores = await rankings()
        const k = x.kind as 'solo' | 'group' | 'rank'
        if (!['solo', 'group', 'rank'].includes(k) || !scores.prizes[k])
          return bad('Ödül koşulları eksik.')
        prize(k, scores.prizes[k])
      } else if (op === 'create' || op === 'join' || op === 'cancelJoin') {
        if (p.guild) return bad('Önce mevcut ittifakından ayrıl.')
        if (op === 'create') {
          const label = clean(x.name)
          if (!label) return bad('İttifak adı 3–24 karakter olmalı.')
          change([-120, -60, -80, -60])
          p.guild = hex(4)
          create = true
          g = {
            id: p.guild,
            name: label,
            leader: uid,
            hall: 1,
            fund: 0,
            people: [{ uid, name, given: 0, call: 0 }],
            pending: [],
            feed: [],
            boss: fresh(week),
            parcels: [],
          }
          post(name + ' birliği kurdu.')
        } else if (op === 'join') {
          row = await one('SELECT * FROM guilds22 WHERE id=?', String(x.team || '').trim().toLowerCase())
          if (!row) return bad('İttifak bulunamadı.')
          g = JSON.parse(row.body)
          if (!Array.isArray(g.pending)) g.pending = []
          if (g.people.length >= 30) return bad('İttifak dolu.')
          if (g.people.some((m: any) => m.uid === uid)) return bad('Zaten bu ittifaktasın.')
          if (g.pending.some((m: any) => m.uid === uid)) return bad('Katılma isteğin zaten onay bekliyor.')
          if (g.pending.length >= 30) return bad('Bu ittifakın başvuru listesi dolu.')
          g.pending.push({ uid, name, at: now })
          post(name + ' ittifaka katılma isteği gönderdi.')
        } else {
          row = await one('SELECT * FROM guilds22 WHERE id=?', String(x.team || '').trim().toLowerCase())
          if (!row) return bad('İttifak bulunamadı.')
          g = JSON.parse(row.body)
          g.pending = (Array.isArray(g.pending) ? g.pending : []).filter((m: any) => m.uid !== uid)
        }
      } else {
        const member = g?.people.find((m: any) => m.uid === uid)
        if (!member || p.guild !== x.team) return bad('İttifak değişti, listeyi yenile.')
        member.seen = now
        const today = trDayOf(now)
        if (g.boss.week !== week) g.boss = fresh(week)
        if (!Array.isArray(g.pending)) g.pending = []
        g.aidLog = pruneOldDays(g.aidLog, today)
        const z = g.boss
        z.dayHits = pruneOldDays(z.dayHits, today)
        const leader = g.leader === uid
        if (['raise', 'lead', 'offer', 'accept', 'dismiss', 'approve', 'reject', 'kick'].includes(op) && !leader)
          return bad('Bu yetki ittifak liderinde.')
        const recipient = g.people.find((m: any) => m.uid === x.to && m.uid !== uid)
        switch (op) {
          case 'approve': {
            const targetUid = String(x.to || '')
            const applicant = g.pending.find((m: any) => m.uid === targetUid)
            if (!applicant) return bad('Başvuru bulunamadı veya iptal edildi.')
            if (g.people.length >= 30) return bad('İttifak dolu.')
            const targetPlayer = await one('SELECT uid,name,guild,ver FROM players22 WHERE uid=?', targetUid)
            if (!targetPlayer) {
              g.pending = g.pending.filter((m: any) => m.uid !== targetUid)
              return bad('Bu komutan profili artık bulunmuyor.')
            }
            if (targetPlayer.guild) {
              g.pending = g.pending.filter((m: any) => m.uid !== targetUid)
              return bad('Oyuncu başka bir ittifaka zaten katılmış.')
            }
            g.pending = g.pending.filter((m: any) => m.uid !== targetUid)
            g.people.push({ uid: targetPlayer.uid, name: targetPlayer.name, given: 0, call: 0 })
            ops.push(
              sql(
                'UPDATE players22 SET guild=?,ver=CASE WHEN ver=? THEN ver+1 ELSE NULL END WHERE uid=?',
                g.id,
                targetPlayer.ver,
                targetPlayer.uid
              )
            )
            post(targetPlayer.name + ' birliğe kabul edildi.')
            break
          }
          case 'reject': {
            const targetUid = String(x.to || '')
            const applicant = g.pending.find((m: any) => m.uid === targetUid)
            if (!applicant) return bad('Başvuru bulunamadı.')
            g.pending = g.pending.filter((m: any) => m.uid !== targetUid)
            post(applicant.name + ' başvurusu reddedildi.')
            break
          }
          case 'kick': {
            if (!recipient) return bad('Üye bulunamadı.')
            const targetPlayer = await one('SELECT uid,name,guild,ver FROM players22 WHERE uid=?', recipient.uid)
            g.people = g.people.filter((m: any) => m.uid !== recipient.uid)
            g.parcels = (g.parcels || []).filter((pr: any) => pr.to !== recipient.uid)
            if (targetPlayer) {
              ops.push(
                sql(
                  'UPDATE players22 SET guild=NULL,ver=CASE WHEN ver=? THEN ver+1 ELSE NULL END WHERE uid=?',
                  targetPlayer.ver,
                  targetPlayer.uid
                )
              )
            }
            post(recipient.name + ' ittifaktan çıkarıldı.')
            break
          }
          case 'leave':
            if (g.parcels.some((v: any) => v.to === uid))
              return bad('Önce sana gönderilen yardımları teslim al.')
            g.people = g.people.filter((m: any) => m.uid !== uid)
            if (!g.people.length) remove = true
            else if (leader) g.leader = g.people[0].uid
            post(name + ' ayrıldı.')
            p.guild = null
            break
          case 'lead':
            if (!recipient) return bad('Üye bulunamadı.')
            g.leader = recipient.uid
            post(recipient.name + ' yeni lider.')
            break
          case 'donate': {
            if (g.fund >= 12) return bad('Ortak kale tamamlandı.')
            const donUsed = memberDailyUsed(member, 'donDay', 'donToday', today)
            if (donUsed >= DAILY_DONATE_MAX)
              return bad(`Günlük bağış sınırına ulaştın (${DAILY_DONATE_MAX}/${DAILY_DONATE_MAX}). Yarın tekrar bağış yapabilirsin.`)
            change([-30, -12, -25, -20])
            g.fund++
            member.given++
            member.donDay = today
            member.donToday = donUsed + 1
            post(name + ' kaleye bağış yaptı.')
            break
          }
          case 'raise':
            if (g.hall >= 5 || g.fund < 3 * g.hall)
              return bad('Gerekli bağış sayısına ulaşılmadı.')
            g.hall++
            post('Ortak kale ' + g.hall + '. seviyede.')
            break
          case 'chat': {
            const text = String(x.text || '').trim()
            if (!text || text.length > 240 || now - (member.chat || 0) < 1200)
              return bad('Mesajı kontrol edip tekrar dene.')
            if (hasObjectionableText(text))
              return bad('Uygunsuz ifadeler içeren mesajlar gönderilemez.')
            member.chat = now
            post(text, true)
            break
          }
          case 'report': {
            const reportedName = String(x.by || '').trim().slice(0, 40)
            const messageText = String(x.text || '').trim().slice(0, 240)
            const reason = String(x.reason || 'inappropriate').trim().slice(0, 60)
            if (!reportedName || !messageText) return bad('Rapor bilgisi eksik.')
            ops.push(
              sql(
                'INSERT INTO reports22 (id, reporter_uid, reported_name, team_id, message, reason, created) VALUES (?, ?, ?, ?, ?, ?, ?)',
                hex(8),
                uid,
                reportedName,
                p.guild,
                messageText,
                reason,
                now
              )
            )
            break
          }
          case 'call':
            if (member.call > now) return bad('Destek çağrısı zaten açık.')
            member.call = now + 180000
            post(name + ' savunmaya yardım istiyor!')
            break
          case 'gift': {
            if (
              !recipient ||
              !['supplies', 'soldier', 'guard'].includes(x.kind) ||
              g.parcels.length >= 80
            )
              return bad('Yardım gönderilemedi.')
            const giftUsed = memberDailyUsed(member, 'giftDay', 'giftToday', today)
            if (giftUsed >= DAILY_GIFT_SEND_MAX)
              return bad(`Günlük yardım gönderme sınırına ulaştın (${DAILY_GIFT_SEND_MAX}/${DAILY_GIFT_SEND_MAX}).`)
            const dayAid = (g.aidLog[String(today)] = g.aidLog[String(today)] || {})
            const recvSenders: string[] = Array.isArray(dayAid[recipient.uid]) ? dayAid[recipient.uid] : []
            if (!recvSenders.includes(uid) && recvSenders.length >= DAILY_GIFT_RECV_DISTINCT_MAX)
              return bad(`${recipient.name} bugün en fazla ${DAILY_GIFT_RECV_DISTINCT_MAX} farklı üyeden yardım alabilir.`)
            const unit = Number(x.unit)
            if (
              x.kind === 'soldier' &&
              (!Number.isInteger(unit) || unit < 0 || unit >= state.troops.length)
            )
              return bad('Asker seç.')
            if (x.kind === 'guard' && recipient.call <= now) return bad('Çağrı kapandı.')
            const units = empty()
            if (x.kind === 'soldier') units[unit] = -1
            const bag =
              x.kind === 'supplies'
                ? [-20, -30, -25, -15]
                : x.kind === 'guard'
                  ? [-20, -25, 0, 0]
                  : [0, -10, 0, 0]
            change(bag, units)
            member.giftDay = today
            member.giftToday = giftUsed + 1
            if (!recvSenders.includes(uid)) recvSenders.push(uid)
            dayAid[recipient.uid] = recvSenders
            const at = now + (x.kind === 'guard' ? 30000 : 60000)
            g.parcels.push({
              id: hex(8),
              by: uid,
              from: name,
              to: recipient.uid,
              kind: x.kind,
              unit: x.kind === 'soldier' ? unit : 0,
              at,
            })
            post(name + ' → ' + recipient.name + ' için destek yolda.')
            break
          }
          case 'receive': {
            const a = g.parcels.find((t: any) => t.id === x.id && t.to === uid)
            if (!a || a.at > now) return bad('Teslimat henüz gelmedi.')
            const units = empty()
            if (a.kind === 'soldier') {
              const sum = (v: number[]) => v.reduce((q, w) => q + w, 0)
              if (a.unit >= state.troops.length) return bad('Bu birim için oyunu güncelle.')
              if (
                state.war ||
                sum(state.troops) + sum(state.march?.troops || []) + sum(state.march2?.troops || []) + (state.training?.length || 0) >=
                  (9 + 2 * state.levels.keep + (state.levels.house || 0)) * (state.entitlements?.secondArmy ? 2 : 1)
              )
                return bad('Kışlada yer gerekli.')
              units[a.unit] = 1
            }
            if (a.kind === 'guard') state.allyShield = delta.shield = now + 900000
            change(a.kind === 'supplies' ? [20, 30, 25, 15] : [0, 0, 0, 0], units)
            g.parcels = g.parcels.filter((t: any) => t.id !== x.id)
            break
          }
          case 'strike': {
            if (!ATTACK_TYPES.includes(x.kind) || now - (z.last[uid] || 0) < 60000)
              return bad('Yeni atış henüz hazır değil.')
            const dayMap = (z.dayHits[String(today)] = z.dayHits[String(today)] || {})
            const usedToday = Number(dayMap[uid]) || 0
            if (usedToday >= DAILY_STRIKE_MAX)
              return bad(`Kızılhisar’a günlük atış sınırına ulaştın (${DAILY_STRIKE_MAX}/${DAILY_STRIKE_MAX}). Yarın tekrar atış yapabilirsin.`)
            if (!z.hp && (Object.keys(z.damage).length >= 2 || z.damage[uid]))
              return bad('Başka bir komutanın katılması gerekiyor.')
            const hit = (260 + g.hall * 40) * (z.weak === x.kind ? 2 : 1)
            z.damage[uid] = (z.damage[uid] || 0) + hit
            z.last[uid] = now
            dayMap[uid] = usedToday + 1
            z.names[uid] = name
            z.hp = Math.max(0, z.hp - hit)
            z.weak =
              ATTACK_TYPES[(ATTACK_TYPES.indexOf(z.weak) + 1 + Math.floor(Math.random() * 2)) % 3]
            post(name + ' Kızılhisar’a ' + hit + ' hasar verdi.')
            break
          }
          case 'siegePrize':
            if (z.hp || Object.keys(z.damage).length < 2 || !z.damage[uid])
              return bad('En az iki komutanla fetih gerekli.')
            prize('boss', 5)
            break
          case 'offer': {
            const other = String(x.other)
            const kind = String(x.kind)
            if (
              !['trade', 'peace'].includes(kind) ||
              other === g.id ||
              !(await one('SELECT id FROM guilds22 WHERE id=?', other))
            )
              return bad('Karşı ittifakı seç.')
            const id = [g.id, other].sort().join('-') + kind
            ops.push(
              sql('DELETE FROM pacts22 WHERE id=? AND expires<=?', id, now),
              sql('INSERT INTO pacts22 VALUES(?,?,?,?,0,?)', id, g.id, other, kind, now + DAILY)
            )
            post('Diplomasi teklifi gönderildi.')
            break
          }
          case 'accept':
          case 'dismiss': {
            const pact = (await pacts()).find((t) => t.id === x.id)
            if (!pact || pact.accepted || (op === 'accept' && pact.receiver !== g.id))
              return bad('Teklif geçersiz.')
            ops.push(
              op === 'accept'
                ? sql(
                    'UPDATE pacts22 SET accepted=1,expires=? WHERE id=? AND accepted=0',
                    now + 2 * DAILY,
                    pact.id
                  )
                : sql('DELETE FROM pacts22 WHERE id=? AND accepted=0', pact.id)
            )
            post(op === 'accept' ? 'Antlaşma yürürlükte.' : 'Teklif kapandı.')
            break
          }
          case 'trade': {
            const pact = (await pacts()).find((t) => t.accepted && t.id === x.id)
            if (!pact || member.lastTrade === day) return bad('Bugün başka hak kalmadı.')
            member.lastTrade = day
            if (pact.kind === 'trade') change([60, -20, 30, 15])
            else {
              change([0, 0, 0, 0])
              state.allyShield = delta.shield = now + HOURS
            }
            break
          }
          default:
            return bad('Geçersiz işlem.')
        }
      }

      ops.push(
        sql(
          'UPDATE players22 SET guild=?,ver=CASE WHEN ver=? THEN ver+1 ELSE NULL END WHERE uid=?',
          p.guild,
          p.ver,
          uid
        )
      )
      if (!['prize', 'redeem', 'collectFriends', 'report'].includes(op)) {
        if (create)
          ops.push(
            sql('INSERT INTO guilds22 VALUES(?,?,1,?)', g.id, g.name, JSON.stringify(g))
          )
        else {
          ops.push(
            sql(
              'UPDATE guilds22 SET body=?, rev=CASE WHEN rev=? THEN rev+1 ELSE NULL END WHERE id=?',
              JSON.stringify(g),
              row.rev,
              g.id
            )
          )
          if (remove)
            ops.push(
              sql('DELETE FROM guilds22 WHERE id=?', g.id),
              sql('DELETE FROM pacts22 WHERE sender=? OR receiver=?', g.id, g.id)
            )
        }
      }
      if (touched)
        ops.push(
          sql(
            'UPDATE saves SET state=?,updated=?,version=CASE WHEN version=? THEN version+1 ELSE NULL END WHERE owner=?',
            JSON.stringify(state),
            now,
            saved.version,
            owner
          ),
          upsertRankingStmt(env.DB, uid, name, state, now)
        )

      await env.DB.batch(ops)
      return reply({
        ok: true,
        now,
        team: p.guild,
        version: saved.version + Number(touched),
        delta: touched ? delta : null,
      })
    } catch (err) {
      const m = String(err)
      if (m.includes('guilds22.rev') || m.includes('players22.ver'))
        return bad('Başka bir komutan hamle yaptı. Yenileyip tekrar dene.')
      if (m.includes('rev') || m.includes('saves.version')) return conflict()
      if (m.includes('cost')) return bad('Malzeme veya asker yetersiz.')
      if (m.includes('UNIQUE')) return bad('Ad kullanımda veya işlem zaten yapıldı.')
      return bad('İttifak güncellendi. Yenileyip tekrar dene.')
    }
  },
}
