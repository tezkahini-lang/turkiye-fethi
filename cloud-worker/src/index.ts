// Türkiye Fethi · Akın — Permanent Standalone Cloudflare Worker + D1 API
// Replaces temporary staging host with your permanent custom domain or *.workers.dev URL.

export interface Env {
  DB: D1Database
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
  reply({ error: 'Kayıt başka cihazda değişti. Eşitleme panelini aç.' }, 409)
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
      s.levels.keep > 0 &&
      amounts(s.bag, 4) &&
      (amounts(s.troops, 4) || amounts(s.troops, 10)) &&
      Number.isSafeInteger(s.chests) &&
      s.chests >= 0 &&
      JSON.stringify(s).length <= 90000
  )

const HOURS = 3600000
const DAILY = 24 * HOURS
const ATTACK_TYPES = ['charge', 'cannon', 'flank']

async function buildOnlineRankings(db: D1Database) {
  const rows = await db
    .prepare(
      `SELECT p.uid, p.name, p.guild, s.state, s.updated
       FROM players22 p
       JOIN saves s ON s.owner = p.owner
       ORDER BY s.updated DESC
       LIMIT 200`
    )
    .all<any>()
  const list = (rows.results || []).map((r: any) => {
    let st: any = {}
    try {
      st = JSON.parse(r.state || '{}')
    } catch {}
    const castles = Array.isArray(st.owned) ? st.owned.length : 0
    const provinces = Array.isArray(st.crowned) ? st.crowned.length : 0
    const regions = Array.isArray(st.regionsAwarded) ? st.regionsAwarded.length : 0
    const wins = Number(st.wins) || 0
    const istanbul = Boolean(st?.fatih?.fatih_son)
    const keepLevel = Number(st?.levels?.keep) || 1
    const score =
      castles * 30 +
      provinces * 250 +
      regions * 800 +
      wins * 12 +
      (istanbul ? 1200 : 0)
    return {
      uid: r.uid,
      name: r.name,
      hanlik: st.hanlik || r.name,
      castles,
      provinces,
      regions,
      keepLevel,
      wins,
      istanbul,
      score,
      updated: r.updated,
    }
  })
  list.sort((a: any, b: any) => b.score - a.score || b.castles - a.castles)
  return list.slice(0, 100)
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
    const url = new URL(req.url)

    if (url.pathname === '/health') {
      return reply({ ok: true, service: 'turkiye-fethi-cloud', now: Date.now() })
    }

    if (url.pathname === '/api/akin/rankings' && req.method === 'GET') {
      const list = await buildOnlineRankings(env.DB)
      return reply({ rows: list, now: Date.now() })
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

    // Public rankings op (no key required)
    if (x.op === 'rankings') {
      const list = await buildOnlineRankings(env.DB)
      return reply({ rows: list, now: Date.now() })
    }

    if (typeof x.key !== 'string' || !/^[0-9a-f]{48}$/.test(x.key)) {
      return reply({ error: 'Komutan anahtarını kontrol et.' }, 401)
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
          sql('DELETE FROM players22 WHERE owner=?', owner),
          sql('DELETE FROM tourney22 WHERE uid=?', p.uid),
          sql('DELETE FROM prizes22 WHERE uid=?', p.uid),
          sql('DELETE FROM referrals41 WHERE invited=? OR inviter=?', p.uid, p.uid),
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
        ])
        p = { uid, name, guild: null, ver: 1 }
      }

      if (!p) return reply({ error: 'Bu anahtara ait bir komutan bulunamadı.' }, 401)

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
        return r.meta.changes ? reply({ version: x.version + 1, updated: now }) : conflict()
      }

      const { uid, name } = p
      const saved = await one('SELECT version,state,updated FROM saves WHERE owner=?', owner)
      if (op === 'load' || op === 'register') {
        return reply({
          uid,
          name,
          team: p.guild,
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
        const teams = await rows(
          "SELECT id,name,json_extract(body,'$.hall') hall,json_array_length(body,'$.people') count FROM guilds22 ORDER BY name LIMIT 150"
        )
        const result: any = { uid, name, now, teams, team: p.guild, week }
        if (g) {
          const z = g.boss.week === week ? g.boss : fresh(week)
          const standing = Object.keys(z.damage)
            .map((id) => ({ name: z.names[id], damage: z.damage[id] }))
            .sort((a, b) => b.damage - a.damage)
          const { boss, parcels, ...info } = g
          result.g = {
            ...info,
            parcels: parcels.filter((t: any) => t.to === uid || t.by === uid),
          }
          result.siege = {
            hp: z.hp,
            max: z.max,
            standing,
            weak: z.weak,
            contributors: standing.length,
            next: (z.last[uid] || 0) + 60000,
            personal: z.damage[uid] || 0,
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

      if (op === 'ping') {
        if (!g) return reply({ team: null })
        return reply({
          team: p.guild,
          latest: g.feed[0]?.at || 0,
          notice: g.feed[0]?.text,
          waiting: g.parcels.some((r: any) => r.to === uid && r.at <= now),
          title: g.name,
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
          const l = state.levels
          const limit =
            280 +
            l.keep * 90 +
            160 * (l[['mint', 'farm', 'mill', 'quarry'][i]] || 0) +
            [90, 160, 90, 160][i] * (l[['market', 'wind', 'market', 'mine'][i]] || 0) +
            (i === 1 ? 180 : 140) * (l.barn || 0)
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
      } else if (op === 'create' || op === 'join') {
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
            people: [],
            feed: [],
            boss: fresh(week),
            parcels: [],
          }
        } else {
          row = await one('SELECT * FROM guilds22 WHERE id=?', String(x.team))
          if (!row) return bad('İttifak bulunamadı.')
          g = JSON.parse(row.body)
          p.guild = row.id
          if (g.people.length >= 30) return bad('İttifak dolu.')
        }
        g.people.push({ uid, name, given: 0, call: 0 })
        post(name + ' birliğe katıldı.')
      } else {
        const member = g?.people.find((m: any) => m.uid === uid)
        if (!member || p.guild !== x.team) return bad('İttifak değişti, listeyi yenile.')
        if (g.boss.week !== week) g.boss = fresh(week)
        const z = g.boss
        const leader = g.leader === uid
        if (['raise', 'lead', 'offer', 'accept', 'dismiss'].includes(op) && !leader)
          return bad('Bu yetki ittifak liderinde.')
        const recipient = g.people.find((m: any) => m.uid === x.to && m.uid !== uid)
        switch (op) {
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
          case 'donate':
            if (g.fund >= 12) return bad('Ortak kale tamamlandı.')
            change([-30, -12, -25, -20])
            g.fund++
            member.given++
            post(name + ' kaleye bağış yaptı.')
            break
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
            member.chat = now
            post(text, true)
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
                sum(state.troops) + sum(state.march?.troops || []) + state.training.length >=
                  8 + 2 * (state.levels.keep - 1) + (state.levels.house || 0)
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
            if (!z.hp && (Object.keys(z.damage).length >= 2 || z.damage[uid]))
              return bad('Başka bir komutanın katılması gerekiyor.')
            const hit = (260 + g.hall * 40) * (z.weak === x.kind ? 2 : 1)
            z.damage[uid] = (z.damage[uid] || 0) + hit
            z.last[uid] = now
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
      if (!['prize', 'redeem', 'collectFriends'].includes(op)) {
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
          )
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
