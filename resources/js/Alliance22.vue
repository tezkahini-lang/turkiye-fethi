<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import {
  Shield, Castle, Users, MessageCircle, Coins, Gift, Package, Flag, Crown,
  KeyRound, UserRound, RefreshCw, Share2, X, Swords, HeartHandshake, LogOut,
  Eye, EyeOff, Hammer, Copy, CheckCircle2, Search, Sparkles, Ban, Trash2, Trophy
} from 'lucide-vue-next'
import { cloud, share, secret, enter, logout, action, resolveSave, sync, deleteCloudAccount, fetchMemberInfo, type MemberSummary } from './game/cloud22'
import { playSfx } from './game/fx'
import { ARMY_ROSTER } from './game/roster26'
import { position, district, province } from './game/realm20'
import boundaries from '../../public/atlas/il-sade.json'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import { L, lang, translateText } from './game/i18n'
import Stronghold from './Stronghold.vue'
import Siege22 from './Siege22.vue'
import PlayGamesAccount from './PlayGamesAccount.vue'

const props = defineProps<{ s: any; now: number; limits?: number[] }>()
const emit = defineEmits<{ close: []; openRanks: [] }>()

const d = ref<any>(null)
const active = ref<'hall' | 'war' | 'profile'>(
  cloud.conflict ? 'profile' : 'hall'
)
const busy = ref(false)
const feedback = ref('')
const name = ref((props.s?.hanlik || '').replace(/\s+(Hanlığı|Khanate)$/i, '').trim())
const recovery = ref('')
const teamName = ref('')
const teamSearch = ref('')
const invite = ref(cloud.invite)
const msg = ref('')
const show = ref(false)
const signing = ref(false)
const selected = ref('')
const troop = ref(0)
const offset = ref(0)
const current = ref(Date.now())
const kickConfirmUid = ref('')
const pendingGuildSet = computed(() => new Set<string>(Array.isArray(d.value?.pendingGuilds) ? d.value.pendingGuilds : []))
const delCloudConfirm = ref(false)
const myLimits = computed(() => d.value?.myLimits || { donateLeft: 3, donateMax: 3, giftLeft: 3, giftMax: 3, giftRecvMax: 3, aidReceivedToday: 0, strikeLeft: 3, strikeMax: 3 })
const memberCard = ref<MemberSummary | null>(null)
const memberLoading = ref(false)
const miniMapPaths = (() => {
  try {
    const topo = boundaries as unknown as Topology
    const feats = feature(topo, Object.values(topo.objects)[0] as GeometryCollection).features
    return feats.map((f) => {
      const g = f.geometry
      const rings = g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []
      return rings
        .map((r) => r.map(([lon, lat], idx) => (idx === 0 ? 'M' : 'L') + (34 * (lon - 25.1)).toFixed(1) + ' ' + (44 * (42.6 - lat)).toFixed(1)).join('') + 'Z')
        .join('')
    })
  } catch {
    return []
  }
})()

async function openMemberSummary(uid: string) {
  if (!uid || memberLoading.value) return
  memberLoading.value = true
  try {
    memberCard.value = await fetchMemberInfo(uid)
    playSfx('select')
  } catch (e) {
    flash((e as Error).message)
  } finally {
    memberLoading.value = false
  }
}

function memberCapitalLabel(m: MemberSummary | null) {
  if (!m?.capital) return '—'
  const dObj = district(m.capital)
  return dObj ? `${dObj.name}${province(dObj.province_id) ? ' (' + province(dObj.province_id) + ')' : ''}` : '—'
}

function fmtSeen(m: { online?: boolean; lastSeen?: number }) {
  if (m.online) return L('Çevrimiçi', 'Online')
  if (!m.lastSeen) return L('Çevrimdışı', 'Offline')
  const mins = Math.max(1, Math.floor((clock.value - m.lastSeen) / 60000))
  if (mins < 60) return L(`${mins} dk önce`, `${mins}m ago`)
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return L(`${hrs} sa önce`, `${hrs}h ago`)
  return L(`${Math.floor(hrs / 24)} g önce`, `${Math.floor(hrs / 24)}d ago`)
}
const blockedUsers = ref<string[]>((() => {
  try {
    const raw = JSON.parse(localStorage.getItem('tf22-blocked-users') || '[]')
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
})())
const reportedKeys = ref<Record<string, boolean>>({})

function saveBlocked() {
  try { localStorage.setItem('tf22-blocked-users', JSON.stringify(blockedUsers.value)) } catch {}
}

function blockUser(userName: string) {
  const cleanName = String(userName || '').trim()
  if (!cleanName || cleanName === cloud.user) return
  if (!blockedUsers.value.includes(cleanName)) {
    blockedUsers.value = [...blockedUsers.value, cleanName]
    saveBlocked()
  }
  playSfx('select')
  flash(L(`${cleanName} engellendi. Mesajları artık gizlenecek.`, `${cleanName} has been blocked. Their messages are now hidden.`))
}

function unblockUser(userName: string) {
  blockedUsers.value = blockedUsers.value.filter((x) => x !== userName)
  saveBlocked()
  flash(L(`${userName} engeli kaldırıldı.`, `${userName} has been unblocked.`))
}

function reportMessage(f: any) {
  const rKey = `${f.by}:${f.at}`
  if (reportedKeys.value[rKey]) return
  return task(async () => {
    await action('report', { by: f.by, text: String(f.text || '').slice(0, 240), reason: 'inappropriate' }, props.s)
    reportedKeys.value = { ...reportedKeys.value, [rKey]: true }
    flash(L('Mesaj moderasyona bildirildi. Teşekkürler.', 'Message reported for moderation review. Thank you.'))
  })
}

async function confirmDeleteCloud() {
  await task(async () => {
    const res = await deleteCloudAccount()
    if(!res.ok){flash(res.error||L('Silme tamamlanmadı. Hesabın ve anahtarın korundu; tekrar dene.','Deletion failed. Your account and key are retained; please retry.'));return}
    delCloudConfirm.value = false
    d.value = null
    flash(res.ok
      ? L('Bulut hesabın ve profil verilerin kalıcı olarak silindi.', 'Your cloud account and profile data have been permanently deleted.')
      : L('Yerel profil temizlendi; çevrimiçi olduğunda tekrar deneyebilirsin.', 'Local profile cleared; retry online if needed.'))
  })
}

const visibleFeed = computed<any[]>(() => {
  const list: any[] = g.value?.feed || []
  const blocked = new Set(blockedUsers.value)
  return list.filter((f) => !f.chat || !blocked.has(String(f.by || '').trim()))
})

const g = computed<any>(() => d.value?.g)
const leader = computed(() => g.value?.leader === cloud.uid)
const partner = computed(() => g.value?.people.find((p: any) => p.uid === selected.value))
const clock = computed(() => current.value + offset.value)

const filteredTeams = computed(() => {
  const list: any[] = d.value?.teams || []
  const q = teamSearch.value.trim().toLowerCase()
  if (!q) return list
  return list.filter((t) => String(t.name || '').toLowerCase().includes(q) || String(t.id || '').toLowerCase().includes(q))
})

// Crystal-clear 3-tab Alliance Center ALWAYS visible so players understand the whole multiplayer system immediately!
const tabs = computed(() => [
  {
    id: 'hall' as const,
    title: g.value ? L('İttifakım & Sohbet', 'My Alliance & Chat') : L('İttifak Kur / Katıl', 'Create / Join Alliance'),
    icon: Castle,
  },
  {
    id: 'war' as const,
    title: L('Ortak Savaş & Yardım', 'Co-op Siege & Aid'),
    icon: Swords,
  },
  {
    id: 'profile' as const,
    title: L('Bulut Kayıt & Hesap', 'Cloud Save & Account'),
    icon: KeyRound,
  },
])

const kinds = computed(() => ARMY_ROSTER.map((u) => translateText(u.shortName)))

function remaining(time: number) {
  const n = Math.max(0, Math.ceil((time - clock.value) / 1000))
  return Math.floor(n / 60) + '∶' + String(n % 60).padStart(2, '0')
}

let refreshTimer = 0
let clockTimer = 0
let flashTimer = 0
let activeFetch = false
let seq = 0

function flash(v: string) {
  feedback.value = translateText(v)
  clearTimeout(flashTimer)
  flashTimer = window.setTimeout(() => { feedback.value = '' }, 4500)
}

async function view() {
  if (!cloud.user || cloud.invalid) return
  const id = ++seq
  activeFetch = true
  try {
    const next = await action('view', { ranks: false })
    if (id !== seq) return
    d.value = next
    offset.value = next.now - Date.now()
  } catch (e) {
    flash((e as Error).message)
  } finally {
    if (seq === id) activeFetch = false
  }
}

async function task(cb: () => any) {
  if (busy.value) return
  busy.value = true
  seq++
  activeFetch = false
  try {
    await cb()
  } catch (e) {
    flash((e as Error).message)
  } finally {
    busy.value = false
  }
}

function openTab(id: 'hall' | 'war' | 'profile') {
  if (busy.value) return
  active.value = id
  playSfx('select')
  if (cloud.user && id !== 'profile') view()
  nextTick(() => document.getElementById('guild22')?.scrollTo(0, 0))
}

function act(op: string, x: any = {}) {
  return task(async () => {
    const goods = op === 'receive' && g.value?.parcels.some((t: any) => t.id === x.id && t.kind === 'supplies') ? [20, 30, 25, 15] : null
    if (goods && props.limits && goods.some((n, i) => n > 0 && props.s.bag[i] + n > props.limits![i])) {
      return flash(L('Malzemeyi teslim almak için önce depoda yer aç.', 'Free up storage space before claiming supplies.'))
    }
    const reply = await action(op, x, props.s)
    if (op === 'chat') msg.value = ''
    if (op === 'create' || op === 'leave') {
      active.value = 'hall'
      invite.value = ''
      cloud.invite = ''
    } else if (op === 'join') {
      invite.value = ''
      cloud.invite = ''
      flash(L('Katılma isteği gönderildi! İttifak kurucusu onayladığında katılacaksın.', 'Join request sent! You will join once the alliance leader approves.'))
    } else if (op === 'cancelJoin') {
      flash(L('Katılma isteği iptal edildi.', 'Join request cancelled.'))
    } else if (op === 'approve') {
      flash(L('Oyuncu ittifaka kabul edildi!', 'Player approved into the alliance!'))
    } else if (op === 'reject') {
      flash(L('Başvuru reddedildi.', 'Join request rejected.'))
    } else if (op === 'kick') {
      kickConfirmUid.value = ''
      flash(L('Oyuncu ittifaktan çıkarıldı.', 'Member removed from alliance.'))
    }
    if (op === 'strike') {
      // Varied attack audio is handled cleanly inside Siege22.vue (no repeated Shahi voice spam!)
    } else if (op === 'gift') flash(L('Müttefik desteği yola çıktı!', 'Reinforcements dispatched to your ally!'))
    else if (op === 'donate') {
      playSfx('build')
      flash(L('İttifak hisarına bağış yapıldı!', 'Donated to the Alliance Fortress!'))
    } else if (['receive', 'siegePrize'].includes(op)) {
      playSfx('chest')
      flash(L('Ödül hazinene eklendi!', 'Reward added to your treasury!'))
    } else {
      playSfx('select')
    }
    if (reply) await view()
  })
}

function registerFromLocal(){
  if(!confirm(L('Bu cihazdaki seferle ayrı bir bulut profili açılsın mı? Eski ittifak üyeliğin aktarılmaz. Eski hesabın silinmez.', 'Create a separate cloud profile using this campaign? Your former alliance membership will not transfer. Your old account will remain.')))return
  return task(()=>enter(name.value.trim()||props.s.hanlik, '', props.s,cloud.missing))
}
function retryConnection(){ location.reload() }
function connect() {
  return task(async () => {
    await enter(name.value.trim(), signing.value ? recovery.value.trim() : '', props.s)
    active.value = 'hall'
    await view()
  })
}

function sendLink(team = '') {
  task(async () => {
    const result = await share(team)
    if (result) flash(result)
  })
}

async function copyAllianceCode(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    playSfx('click')
    flash(L(`İttifak davet kodu kopyalandı: ${code}`, `Alliance invite code copied: ${code}`))
  } catch {
    flash(L(`Davet kodu: ${code}`, `Invite code: ${code}`))
  }
}

async function copyKey() {
  try {
    const native = (window as any).Akin
    if (native?.copyKey) native.copyKey(secret())
    else await navigator.clipboard.writeText(secret())
    flash(L('Yedek giriş kodun kopyalandı. Güvenli bir yerde sakla.', 'Recovery code copied. Keep it somewhere safe.'))
  } catch {
    flash(L('Koda basılı tutup kopyala.', 'Press and hold the code to copy it.'))
  }
}

function fmtClock(ms: number) {
  try {
    return new Date(ms).toLocaleTimeString(lang.value === 'en' ? 'en-US' : 'tr-TR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function close() {
  if (!busy.value) emit('close')
}

onMounted(() => {
  show.value = !!sessionStorage.getItem('new22')
  sessionStorage.removeItem('new22')
  if (cloud.user) view()
  clockTimer = window.setInterval(() => {
    if (!document.hidden) current.value = Date.now()
  }, 500)
  refreshTimer = window.setInterval(() => {
    if (!cloud.user || cloud.invalid || document.hidden || busy.value || activeFetch || active.value === 'profile') return
    view()
  }, 9000)
})

onUnmounted(() => {
  seq++
  clearInterval(clockTimer)
  clearInterval(refreshTimer)
  clearTimeout(flashTimer)
})
</script>

<template>
<div class="overlay22" @click.self="close">
<article role="dialog" :aria-label="L('İttifak Merkezi', 'Alliance Center')" class="palace22">
  <div class="cap">
    <div>
      <small>
        {{ L('ÇOK OYUNCULU İTTİFAK MERKEZİ', 'MULTIPLAYER ALLIANCE CENTER') }} ·
        <span :class="{ online: !!cloud.user }">{{ cloud.user ? '● ' + cloud.user : L('Çevrimdışı Misafir', 'Offline Guest') }}</span>
      </small>
      <h2>{{ g?.name || L('İttifak Merkezi', 'Alliance Center') }}</h2>
    </div>
    <button v-if="cloud.user" class="rank-jump-btn" @click="emit('openRanks')" :title="L('Dünya Sıralamasına Git', 'View Global Leaderboard')">
      <Trophy :size="15"/> {{ L('Sıralama', 'Ranks') }}
    </button>
    <button v-if="cloud.user" @click="view" :disabled="busy" :aria-label="L('Yenile', 'Refresh')"><RefreshCw :size="16"/></button>
    <button @click="close" :aria-label="L('Kapat', 'Close')" :disabled="busy"><X :size="18"/></button>
  </div>

  <!-- ALWAYS-VISIBLE 3 CLEAR TABS SO PLAYERS IMMEDIATELY SEE ALL ALLIANCE FEATURES -->
  <div class="choices">
    <button v-for="t in tabs" :key="t.id" :class="{ sel: active === t.id }" @click="openTab(t.id)">
      <component :is="t.icon" :size="16"/> {{ t.title }}
    </button>
  </div>

  <div id="guild22" class="content">
    <div class="error22" v-if="feedback" role="status">{{ feedback }}</div>

    <!-- ============================================================ -->
    <!-- TAB 1: CREATE / JOIN ALLIANCE (OR MY ALLIANCE & LIVE CHAT)    -->
    <!-- ============================================================ -->
    <section v-if="cloud.invalid" class="box">
      <PlayGamesAccount v-if="active === 'profile'" :state="s"/>
      <h3>{{ L('Komutan bağlantısını yenile', 'Reconnect your commander') }}</h3>
      <p>{{ L('Play Oyunlar ve ittifak profili ayrıdır. Yerel seferinle devam edebilir veya eski hesabını kodla açabilirsin.', 'Play Games and alliance accounts are separate. Continue with this campaign or restore a previous account by code.') }}</p>
      <input v-model.trim="name" maxlength="24" :placeholder="L('Komutan adı','Commander name')"/>
      <button class="mint wide" :disabled="busy" @click="registerFromLocal">{{ L('Bu seferle çevrim içi devam et','Continue online with this campaign') }}</button>
      <button class="wide" @click="retryConnection">{{ L('Tekrar bağlan', 'Reconnect') }}</button>
      <input type="password" autocomplete="off" v-model.trim="recovery" :placeholder="L('Yedek giriş kodu','Recovery key')"/>
      <button class="mint wide" :disabled="busy || !recovery" @click="task(() => enter('', recovery, s))">{{ L('Kayıtlı hesabımı aç', 'Restore account') }}</button>

    </section>
    <template v-else-if="active === 'hall'">
      <!-- CASE A: NOT CONNECTED TO ONLINE SERVER YET -> CRYSTAL CLEAR EXPLANATION + 1-STEP JOIN -->
      <template v-if="!cloud.user">
        <div class="howto-strip">
          <div class="ht-step">
            <b>1</b>
            <div>
              <strong>{{ L('Ücretsiz Profil Aç', 'Create Free Profile') }}</strong>
              <small>{{ L('Aşağıdan komutan adını gir; kaydın buluta yedeklenir ve çevrimiçi ittifaklar açılır.', 'Enter a commander name below to back up your save and unlock online alliances.') }}</small>
            </div>
          </div>
          <div class="ht-step">
            <b>2</b>
            <div>
              <strong>{{ L('İttifak Kur veya Katıl', 'Create or Join Alliance') }}</strong>
              <small>{{ L('Kendi birliğini kurup 8 haneli Davet Kodu al ya da diğer oyuncuların açık ittifaklarına katıl.', 'Found your own guild with a shareable Invite Code, or join any open player alliance.') }}</small>
            </div>
          </div>
          <div class="ht-step">
            <b>3</b>
            <div>
              <strong>{{ L('Birlikte Savaş & Yardımlaş', 'Fight & Aid Together') }}</strong>
              <small>{{ L('Canlı sohbet et, müttefiklerine asker/malzeme gönder, haftalık Kızılhisar’ı fethedip 5 sandık kazan!', 'Chat live, send troops & supplies to allies, and raid weekly Kızılhisar together for 5 chests!') }}</small>
            </div>
          </div>
        </div>

        <div class="two-col">
          <!-- Left: 1-Click Activation Form -->
          <div class="box">
            <h3><UserRound :size="16"/> {{ L('1. Adım: Online İttifak Profilini Aç', 'Step 1: Activate Online Profile') }}</h3>
            <div class="duo">
              <button type="button" :class="{ sel: !signing }" @click="signing = false"><Crown :size="14"/> {{ L('Yeni Profil Aç', 'New Profile') }}</button>
              <button type="button" :class="{ sel: signing }" @click="signing = true"><KeyRound :size="14"/> {{ L('Eski Kodla Gir', 'Use Recovery Code') }}</button>
            </div>
            <form @submit.prevent="connect" class="conn-form">
              <label v-if="signing">
                {{ L('48 Haneli Yedek Giriş Kodun', 'Your 48-Character Recovery Code') }}
                <input v-model="recovery" type="password" required autocomplete="off" maxlength="60" :placeholder="L('Önceki cihazdaki kodunu yapıştır', 'Paste code from previous device')">
              </label>
              <label v-else>
                {{ L('Diğer Oyuncuların Göreceği Komutan Adın', 'Commander Name Visible to Other Players') }}
                <input v-model="name" minlength="3" maxlength="24" required :placeholder="L('Örn. Alparslan', 'e.g. Alparslan')">
              </label>
              <p class="muted-p">
                {{ signing
                  ? L('Eski cihazındaki bulut yedeğini ve ittifak üyeliğini bu cihaza aktarır.', 'Transfers your saved progress and alliance membership from another device.')
                  : L('Şifre veya e-posta gerekmez. Bağlanır bağlanmaz “İttifak Kur” ve “Açık Oyuncu İttifakları” ekranı açılır.', 'No password or email needed. Immediately unlocks Create Alliance & the live Open Alliances list.')
                }}
              </p>
              <button class="gold wide" :disabled="busy">
                <Sparkles :size="15"/> {{ signing ? L('Kayıtlı Profilime Gir', 'Restore My Profile') : L('Bağlan ve İttifakları Aç', 'Connect & Open Alliances') }}
              </button>
            </form>
          </div>

          <!-- Right: Preview of Multiplayer Alliance Capabilities -->
          <div class="box preview-box">
            <h3><Users :size="16"/> {{ L('İttifak Kurunca Neler Yapabilirsin?', 'What You Can Do in an Alliance') }}</h3>
            <div class="feat-list">
              <div class="feat-item">
                <Flag :size="16"/>
                <div>
                  <b>{{ L('Kendi İttifakını Kur (30 Oyuncu)', 'Create Your Own Alliance (Up to 30 Players)') }}</b>
                  <small>{{ L('İstediğin adla birlik kur, sana özel Davet Kodunu arkadaşlarına gönder.', 'Pick any alliance name and share your unique Invite Code with friends.') }}</small>
                </div>
              </div>
              <div class="feat-item">
                <Search :size="16"/>
                <div>
                  <b>{{ L('Açık Oyuncu İttifaklarına Katıl', 'Browse & Join Open Player Alliances') }}</b>
                  <small>{{ L('Diğer oyuncuların kurduğu birlikleri gör, tek tıkla katıl veya arkadaş kodu gir.', 'Browse active alliances created by real players and join in one tap.') }}</small>
                </div>
              </div>
              <div class="feat-item">
                <HeartHandshake :size="16"/>
                <div>
                  <b>{{ L('Asker, Malzeme & Savunma Kalkanı', 'Send Troops, Supplies & Defense Shields') }}</b>
                  <small>{{ L('Baskın altındaki müttefikine koruma gönder, erzak ve birlik paylaş.', 'Protect allies under raid and send supplies or soldiers to teammates.') }}</small>
                </div>
              </div>
              <div class="feat-item">
                <Swords :size="16"/>
                <div>
                  <b>{{ L('Haftalık Ortak Kuşatma: Kızılhisar', 'Weekly Co-op Boss Siege: Kızılhisar') }}</b>
                  <small>{{ L('En az 2 müttefik birlikte Kızılhisar’ı yıkınca katılan herkes 5 Sandık kazanır!', 'Team up with 2+ allies to breach Kızılhisar and win 5 War Chests each!') }}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- CASE B: CONNECTED, LOADING ALLIANCE DIRECTORY -->
      <template v-else-if="!d">
        <div class="box center-box">
          <p>{{ L('Çevrimiçi ittifak listesi sunucudan alınıyor…', 'Fetching live alliances from server…') }}</p>
          <button class="gold" :disabled="busy" @click="view"><RefreshCw :size="15"/> {{ L('İttifakları Yükle', 'Load Alliances') }}</button>
        </div>
      </template>

      <!-- CASE C: CONNECTED & NOT IN AN ALLIANCE -> CREATE OR JOIN REAL PLAYER ALLIANCES -->
      <template v-else-if="!g">
        <div class="ready-banner">
          <CheckCircle2 :size="16"/>
          <span class="rb-text">{{ L(`Profilin hazır (${cloud.user})! Dünya sıralamasına katıldın. İstersen soldan ittifak kurabilir veya sağdan mevcut bir ittifaka katılabilirsin.`, `Profile ready (${cloud.user})! You are on the global leaderboard. Create an alliance on the left, or join an existing one on the right.`) }}</span>
          <button type="button" class="mint rb-btn" @click="emit('openRanks')"><Trophy :size="13"/> {{ L('Sıralamayı Gör', 'View Ranks') }}</button>
        </div>
        <div class="two-col">
          <!-- Create New Alliance -->
          <div class="box">
            <h3><Flag :size="16"/> {{ L('Yeni İttifak Kur', 'Create New Alliance') }}</h3>
            <p class="muted-p">{{ L('Kendi ittifakının lideri ol. Kurduktan sonra arkadaşlarının katılması için 8 haneli Davet Kodu otomatik oluşur.', 'Become the leader of your own guild. An 8-character Invite Code is generated automatically for your friends.') }}</p>
            <input v-model="teamName" :placeholder="L('İttifak adı (en az 3 harf)', 'Alliance name (min 3 letters)')" maxlength="24">
            <button class="gold wide" :disabled="busy || teamName.trim().length < 3" @click="act('create', { name: teamName.trim() })">
              <Castle :size="15"/> {{ L('İttifakı Kur ve Lider Ol', 'Create Alliance & Lead') }}
            </button>
          </div>

          <!-- Join via Code OR Live Player Alliance Directory -->
          <div class="box">
            <h3><Users :size="16"/> {{ L('Başka Oyuncuların İttifakına Katıl', 'Join a Player Alliance') }}</h3>
            <small>{{ L('Arkadaşından aldığın Davet Kodunu gir:', 'Enter an Invite Code from a friend:') }}</small>
            <div class="pair">
              <input v-model.trim="invite" maxlength="10" :placeholder="L('Davet kodu (8 hane)', 'Invite code (8 chars)')">
              <button class="mint" :disabled="busy || invite.length < 6" @click="act('join', { team: invite.toLowerCase() })">{{ L('Katıl', 'Join') }}</button>
            </div>
            <div class="dir-head">
              <small>{{ L(`Açık Oyuncu İttifakları (${filteredTeams.length})`, `Open Player Alliances (${filteredTeams.length})`) }}</small>
              <input v-if="(d.teams || []).length > 3" v-model="teamSearch" class="mini-search" :placeholder="L('Ara…', 'Search…')">
            </div>
            <div class="team-list">
              <div v-for="t in filteredTeams" :key="t.id" class="member">
                <Shield :size="16"/>
                <div>
                  <b>{{ t.name }}</b>
                  <small>{{ t.count }}/30 {{ L('üye', 'members') }} · {{ L('Hisar Sv.', 'Fortress Lv.') }}{{ t.hall }}</small>
                </div>
                <button v-if="pendingGuildSet.has(t.id)" class="danger-btn" :disabled="busy" @click="act('cancelJoin', { team: t.id })">{{ L('İsteği İptal Et', 'Cancel') }}</button>
                <button v-else class="gold" :disabled="busy || t.count >= 30" @click="act('join', { team: t.id })">{{ t.count >= 30 ? L('Dolu', 'Full') : L('Katıl', 'Join') }}</button>
              </div>
              <p v-if="!filteredTeams.length" class="muted-p">
                {{ L('Henüz açık ittifak yok — soldan ilk ittifakı sen kur ve arkadaşlarını davet et!', 'No open alliances found yet — create the first one on the left and invite your friends!') }}
              </p>
            </div>
          </div>
        </div>
      </template>

      <!-- CASE D: IN AN ALLIANCE -> FULL ALLIANCE HALL + INVITE CODE + MEMBERS + LIVE CHAT -->
      <template v-else>
        <div class="hall-split">
          <div class="box">
            <div class="hall-top">
              <svg viewBox="-212 -336 424 380"><Stronghold :health="1" :left="true" :right="true" :level="g.hall * 4"/></svg>
              <div>
                <small>{{ L('İTTİFAK HİSARI · SV.', 'ALLIANCE FORTRESS · LV.') }}{{ g.hall }}/5</small>
                <h3>{{ g.name }}</h3>
                <p>{{ g.people.length }}/30 {{ L('üye', 'members') }} · {{ L('Davet Kodu:', 'Invite Code:') }} <code class="inline-code">{{ g.id }}</code></p>
                <div class="duo duo-tight">
                  <button class="mint" @click="copyAllianceCode(g.id)"><Copy :size="11"/> {{ L('Kodu Kopyala', 'Copy Code') }}</button>
                  <button class="gold" @click="sendLink(g.id)"><Share2 :size="11"/> {{ L('Davet Et', 'Invite') }}</button>
                </div>
              </div>
            </div>
            <div v-if="g.hall < 5" class="donate-row">
              <button :disabled="busy || g.fund >= 12 || myLimits.donateLeft <= 0" @click="act('donate')"><Coins :size="14"/> {{ L('Hisara Bağışla', 'Donate') }} ({{ g.fund }}/{{ g.hall * 3 }}) · {{ myLimits.donateLeft }}/{{ myLimits.donateMax }}</button>
              <button v-if="leader" class="gold" :disabled="busy || g.fund < g.hall * 3" @click="act('raise')"><Hammer :size="14"/> {{ L('Hisarı Yükselt', 'Upgrade Fortress') }}</button>
            </div>
            <!-- Leader Approval Queue -->
            <div v-if="leader && (g.pending || []).length" class="pending-box">
              <small class="pending-title">{{ L(`Bekleyen Katılma İstekleri (${g.pending.length})`, `Pending Join Requests (${g.pending.length})`) }}</small>
              <div class="member" v-for="ap in g.pending" :key="ap.uid">
                <UserRound :size="15"/>
                <div>
                  <b>{{ ap.name }}</b>
                  <small>{{ L('Onay bekliyor', 'Awaiting approval') }}</small>
                </div>
                <div class="duo-mini">
                  <button class="mint" :disabled="busy || g.people.length >= 30" @click="act('approve', { to: ap.uid })">{{ L('Onayla', 'Approve') }}</button>
                  <button class="danger-btn" :disabled="busy" @click="act('reject', { to: ap.uid })">{{ L('Reddet', 'Reject') }}</button>
                </div>
              </div>
            </div>
            <div class="members-compact">
              <div class="member" v-for="m in g.people" :key="m.uid">
                <span class="status-dot" :class="m.online ? 'on' : 'off'" :title="fmtSeen(m)"/>
                <component :is="m.uid === g.leader ? Crown : UserRound" :size="14"/>
                <div>
                  <button type="button" class="member-name-btn" @click="openMemberSummary(m.uid)">
                    <b>{{ m.name }}</b>
                    <small v-if="m.uid === g.leader" class="role-chip">{{ L('Lider', 'Leader') }}</small>
                  </button>
                  <small>{{ fmtSeen(m) }} · {{ m.given }} {{ L('bağış', 'don.') }}{{ m.call > clock ? ' · ' + L('Yardım!', 'Aid!') : '' }}</small>
                </div>
                <div class="duo-mini" v-if="m.uid !== cloud.uid">
                  <button @click="selected = m.uid; openTab('war')" :title="L('Destek Gönder', 'Send Support')"><Gift :size="13"/></button>
                  <template v-if="leader">
                    <button v-if="kickConfirmUid === m.uid" class="danger-solid" :disabled="busy" @click="act('kick', { to: m.uid })">{{ L('Emin?', 'OK') }}</button>
                    <button v-else class="danger-btn" :disabled="busy" @click="kickConfirmUid = m.uid" :title="L('İttifaktan At', 'Kick Member')">{{ L('At', 'Kick') }}</button>
                  </template>
                </div>
              </div>
            </div>
            <details>
              <summary>{{ L('İttifak ayarları', 'Alliance settings') }}</summary>
              <button class="wide" @click="act('leave')">{{ L('İttifaktan Ayrıl', 'Leave Alliance') }}</button>
            </details>
          </div>

          <!-- LIVE ALLIANCE CHAT (with Guideline 1.2 Report, Block & Moderation Notice) -->
          <div class="box chat-box">
            <h3><MessageCircle :size="16"/> {{ L('İttifak Sohbeti', 'Alliance Chat') }}</h3>
            <form @submit.prevent="act('chat', { text: msg.trim() })" class="pair">
              <input v-model="msg" maxlength="200" :placeholder="L('İttifak arkadaşlarına yaz…', 'Message your alliance mates…')">
              <button :disabled="busy || !msg.trim()" class="gold">{{ L('Gönder', 'Send') }}</button>
            </form>
            <small class="ugc-note">{{ L('Saygısız içerik yasaktır. Mesajları bildirebilir veya kullanıcıları engelleyebilirsiniz.', 'Abusive content is prohibited. You can report messages or block any user.') }}</small>
            <div class="chat-feed">
              <div class="feed" v-for="(f, i) in visibleFeed" :key="(f.at || 0) + '_' + i" :class="{ event: !f.chat }">
                <div class="feed-head">
                  <small>{{ f.chat ? f.by : L('İttifak Divanı', 'Alliance Hall') }} · {{ fmtClock(f.at) }}</small>
                  <div v-if="f.chat && f.by && f.by !== cloud.user" class="ugc-actions">
                    <button type="button" class="ugc-btn" :disabled="busy || reportedKeys[f.by + ':' + f.at]" @click="reportMessage(f)">
                      <Flag :size="11"/> {{ reportedKeys[f.by + ':' + f.at] ? L('Bildirildi', 'Reported') : L('Bildir', 'Report') }}
                    </button>
                    <button type="button" class="ugc-btn warn" :disabled="busy" @click="blockUser(f.by)">
                      <Ban :size="11"/> {{ L('Engelle', 'Block') }}
                    </button>
                  </div>
                </div>
                {{ f.chat ? f.text : translateText(f.text) }}
              </div>
              <p v-if="!visibleFeed.length" class="muted-p">{{ L('Henüz mesaj yok — ilk selamı sen ver!', 'No messages yet — say hello to your allies!') }}</p>
            </div>
            <details v-if="blockedUsers.length" class="blocked-box">
              <summary>{{ L(`Engellenenler (${blockedUsers.length})`, `Blocked Users (${blockedUsers.length})`) }}</summary>
              <div class="blocked-row" v-for="bu in blockedUsers" :key="bu">
                <span>{{ bu }}</span>
                <button type="button" class="ugc-btn" @click="unblockUser(bu)">{{ L('Engeli Kaldır', 'Unblock') }}</button>
              </div>
            </details>
          </div>
        </div>
      </template>
    </template>

    <!-- ============================================================ -->
    <!-- TAB 2: WEEKLY CO-OP SIEGE (KIZILHİSAR) & ALLY REINFORCEMENTS  -->
    <!-- ============================================================ -->
    <template v-else-if="active === 'war'">
      <div v-if="!cloud.user || !g" class="box center-box">
        <h3><Swords :size="18"/> {{ L('Ortak Savaş & Müttefik Yardımı', 'Co-op Siege & Ally Support') }}</h3>
        <p>
          {{ !cloud.user
            ? L('Bu bölümde ittifak arkadaşlarınla haftalık Kızılhisar kalesine ortak saldırı düzenleyip 5 Sandık kazanabilir, birbirinize asker ve savunma kalkanı gönderebilirsiniz. Önce 1. sekmeden profilini aç.', 'Team up with alliance members to raid the weekly Kızılhisar fortress for 5 Chests and send troops or shields to allies. Activate your profile in Tab 1 first.')
            : L('Ortak Kızılhisar kuşatmasına katılmak ve müttefiklere asker/malzeme göndermek için önce 1. sekmeden bir İttifak kur veya mevcut bir ittifaka katıl.', 'Create an alliance or join an existing one in Tab 1 to unlock the weekly Kızılhisar co-op raid and ally aid.')
          }}
        </p>
        <button class="gold" @click="openTab('hall')"><Castle :size="15"/> {{ L('1. Sekmeye Git (İttifak Kur / Katıl)', 'Go to Tab 1 (Create / Join)') }}</button>
      </div>
      <template v-else>
        <Siege22 :d="d" :now="clock" :busy="busy" @act="act"/>
        <div class="box">
          <h3><HeartHandshake :size="16"/> {{ L('Müttefik Desteği & Takviye', 'Ally Support & Reinforcements') }}</h3>
          <p class="limit-pill">{{ L(`Günlük yardım gönderme: ${myLimits.giftLeft}/${myLimits.giftMax} · Alıcı başına en fazla ${myLimits.giftRecvMax} farklı üye/gün · Aldığın: ${myLimits.aidReceivedToday}/${myLimits.giftRecvMax}`, `Daily aid sends: ${myLimits.giftLeft}/${myLimits.giftMax} · Max ${myLimits.giftRecvMax} distinct senders/recipient/day · Received: ${myLimits.aidReceivedToday}/${myLimits.giftRecvMax}`) }}</p>
          <button class="wide mint" :disabled="busy" @click="act('call')"><Shield :size="15"/> {{ L('Müttefiklerden Savunma Desteği İste', 'Request Defense Shield from Allies') }}</button>
          <p v-if="s.allyShield > now">{{ L('Müttefik koruma birliği aktif', 'Allied guard unit active') }} · {{ remaining(s.allyShield) }}</p>
          <div v-for="t in g.parcels" :key="t.id" class="member">
            <Package :size="16"/>
            <div>
              {{ t.by === cloud.uid ? L('Giden Destek', 'Outgoing Aid') : t.from }}
              <small>{{ t.kind === 'guard' ? L('Savunma Takviyesi', 'Defense Guard') : t.kind === 'soldier' ? kinds[t.unit] : L('Malzeme Paketi', 'Supply Crate') }} · {{ remaining(t.at) }}</small>
            </div>
            <button v-if="t.to === cloud.uid" class="gold" :disabled="busy || t.at > clock" @click="act('receive', { id: t.id })">{{ L('Teslim Al', 'Claim') }}</button>
          </div>
          <div v-for="m in g.people.filter((t: any) => t.uid !== cloud.uid)" :key="m.uid" class="member">
            <span class="status-dot" :class="m.online ? 'on' : 'off'" :title="fmtSeen(m)"/>
            <Users :size="14"/>
            <div>
              <button type="button" class="member-name-btn" @click="openMemberSummary(m.uid)"><b>{{ m.name }}</b></button>
              <small>{{ m.call > clock ? L('Acil yardım bekliyor!', 'Needs urgent aid!') : fmtSeen(m) }} · {{ L(`Bugün ${m.aidSendersToday || 0}/${myLimits.giftRecvMax} gönderen`, `Today ${m.aidSendersToday || 0}/${myLimits.giftRecvMax} senders`) }}</small>
            </div>
            <button :class="{ sel: selected === m.uid }" :disabled="m.aidLimitReached" @click="selected = m.uid">{{ m.aidLimitReached ? L('Dolu', 'Full') : L('Seç', 'Select') }}</button>
          </div>
          <template v-if="partner">
            <div class="duo">
              <button v-if="partner.call > clock" class="gold" :disabled="busy || myLimits.giftLeft <= 0 || partner.aidLimitReached" @click="act('gift', { kind: 'guard', to: selected })"><Shield :size="14"/> {{ L('Koruma Gönder', 'Send Guard') }}</button>
              <button :disabled="busy || myLimits.giftLeft <= 0 || partner.aidLimitReached" @click="act('gift', { kind: 'supplies', to: selected })"><Package :size="14"/> {{ L('Malzeme Gönder', 'Send Supplies') }}</button>
            </div>
            <div class="duo">
              <button v-for="(k, i) in kinds.slice(0, 4)" :key="i" :class="{ sel: i === troop }" @click="troop = i">{{ k }} × {{ s.troops[i] }}</button>
            </div>
            <button class="wide mint" :disabled="busy || !s.troops[troop] || !!s.war || myLimits.giftLeft <= 0 || partner.aidLimitReached" @click="act('gift', { kind: 'soldier', to: selected, unit: troop })">
              <Swords :size="14"/> {{ L('Destek Askeri Gönder', 'Send Reinforcing Troops') }} ({{ myLimits.giftLeft }}/{{ myLimits.giftMax }})
            </button>
          </template>
        </div>
      </template>
    </template>

    <!-- ============================================================ -->
    <!-- TAB 3: CLOUD BACKUP, PLAY GAMES / APPLE & RECOVERY CODE      -->
    <!-- ============================================================ -->
    <template v-else>
      <PlayGamesAccount :state="s"/>
      <template v-if="!cloud.user">
        <div class="box">
          <h3><KeyRound :size="16"/> {{ L('Bulut Kayıt & Cihaz Aktarımı', 'Cloud Save & Device Transfer') }}</h3>
          <p class="muted-p">{{ L('Oyunu internetsiz de oynayabilirsin; kaydın telefonunda otomatik saklanır. Bulut hesabı açarsan hem ilerlemen sunucuda yedeklenir hem de diğer oyuncularla ittifak kurabilirsin.', 'You can play fully offline with automatic local saves. Opening a free cloud profile backs up your progress online and unlocks multiplayer alliances.') }}</p>
          <button class="gold wide" @click="openTab('hall')"><UserRound :size="15"/> {{ L('Profil Aç / Eski Kodla Giriş Yap', 'Open Profile / Restore with Code') }}</button>
        </div>
      </template>
      <template v-else>
        <div class="box">
          <h3><CheckCircle2 :size="16"/> {{ cloud.user }} · {{ s.owned.length }} {{ L('kale', 'castles') }}</h3>
          <p>{{ translateText(cloud.message) || L('Bulut kaydı bağlı · İlerlemen güvende', 'Cloud save connected · Your progress is safe') }}</p>
          <template v-if="cloud.conflict">
            <p>{{ L('Bu cihaz ve bulut sunucusunda iki farklı kayıt var. Hangisi kalsın?', 'There are two different saves on this device and the cloud. Which one should be kept?') }}</p>
            <div class="duo">
              <button @click="task(() => resolveSave(false))">{{ L('Buluttaki Kayıt', 'Keep Cloud Save') }}<br/><small>{{cloud.remoteSummary}}</small></button>
              <button @click="task(() => resolveSave(true))">{{ L('Bu Cihazdaki', 'Keep This Device') }}<br/><small>{{cloud.localSummary}}</small></button>
            </div>
          </template>
          <p v-else-if="cloud.busy">{{ L('Buluta kaydediliyor…','Backing up…') }}</p>
          <button v-else-if="cloud.error && cloud.pending" class="mint wide" @click="task(sync)" :disabled="busy"><RefreshCw :size="15"/> {{ L('Yedeklemeyi tekrar dene','Retry backup') }}</button>
          <p v-else-if="cloud.pending">{{ L('Değişiklikler otomatik yedeklenecek.', 'Changes will be backed up automatically.') }}</p>
          <small v-if="cloud.lastSync">{{ L('Son bulut kaydı','Last cloud save') }} · {{ new Date(cloud.lastSync).toLocaleString() }}</small>
          <button class="wide" @click="show = !show"><component :is="show ? EyeOff : Eye" :size="15"/> {{ show ? L('Yedek Giriş Kodunu Gizle', 'Hide Recovery Code') : L('Yedek Giriş Kodunu Göster', 'Show Recovery Code') }}</button>
          <aside v-if="show">
            <strong>{{ L('Yeni telefona geçerken hesabını aktarmak için bu kodu sakla:', 'Save this code to transfer your progress to a new device:') }}</strong>
            <code>{{ secret() }}</code>
            <button class="wide" @click="copyKey"><KeyRound :size="15"/> {{ L('Yedek Kodunu Kopyala', 'Copy Recovery Code') }}</button>
          </aside>
          <details>
            <summary>{{ L('Oturumu Kapat / Hesabı Sil', 'Sign Out / Delete Account') }}</summary>
            <div class="duo">
              <button @click="task(logout)"><LogOut :size="15"/> {{ L('Bulut Hesabından Çık', 'Sign Out') }}</button>
              <button class="danger-btn" @click="delCloudConfirm = true"><Trash2 :size="15"/> {{ L('Hesabı Kalıcı Sil', 'Delete Account') }}</button>
            </div>
            <div v-if="delCloudConfirm" class="del-box" role="alertdialog">
              <p>{{ L('Sunucudaki bulut kaydın, ittifak üyeliğin ve sıralama verilerin kalıcı olarak silinecek. Emin misin?', 'Your cloud save, alliance membership, and ranking data will be permanently deleted from our servers. Are you sure?') }}</p>
              <div class="duo">
                <button @click="delCloudConfirm = false">{{ L('Vazgeç', 'Cancel') }}</button>
                <button class="danger-solid" :disabled="busy" @click="confirmDeleteCloud"><Trash2 :size="14"/> {{ L('Evet, Kalıcı Sil', 'Yes, Delete') }}</button>
              </div>
            </div>
          </details>
        </div>
      </template>
    </template>
  </div>
</article>

<!-- COMPACT MEMBER PROFILE & MINI MAP MODAL -->
<div v-if="memberCard" class="member-modal-back" @click.self="memberCard = null">
  <div class="member-modal" role="dialog" :aria-label="memberCard.name">
    <div class="mm-head">
      <div>
        <div class="mm-title">
          <span class="status-dot" :class="memberCard.online ? 'on' : 'off'"/>
          <h3>{{ memberCard.name }}</h3>
          <small v-if="memberCard.isLeader" class="role-chip">{{ L('Lider', 'Leader') }}</small>
        </div>
        <small>{{ memberCard.hanlik }} · {{ fmtSeen(memberCard) }}</small>
      </div>
      <button type="button" @click="memberCard = null"><X :size="15"/></button>
    </div>
    <div class="mm-grid">
      <div class="mm-stats">
        <div><small>{{ L('Puan', 'Score') }}</small><b>{{ memberCard.points.toLocaleString('tr-TR') }}</b></div>
        <div><small>{{ L('İç Kale', 'Keep') }}</small><b>Sv.{{ memberCard.keepLevel }}</b></div>
        <div><small>{{ L('Kale / İl', 'Castles / Provs') }}</small><b>{{ memberCard.ownedCount }} / {{ memberCard.provinceCount }}</b></div>
        <div><small>{{ L('Ordu', 'Army') }}</small><b>{{ memberCard.armyCount }} {{ L('bölük', 'sq.') }}</b></div>
        <div><small>{{ L('Başkent', 'Capital') }}</small><b>{{ memberCapitalLabel(memberCard) }}</b></div>
        <div><small>{{ L('Bağış', 'Donations') }}</small><b>{{ memberCard.given }}</b></div>
      </div>
      <div class="mm-map">
        <svg viewBox="0 0 680 325" role="img" :aria-label="memberCard.name + ' haritası'">
          <rect width="680" height="325" rx="10" fill="#0b2430"/>
          <path v-for="(mp, idx) in miniMapPaths" :key="'mp' + idx" :d="mp" fill="#1d3c47" stroke="#0d222c" stroke-width="0.7"/>
          <circle
            v-for="did in memberCard.ownedIds"
            :key="'md' + did"
            :cx="position(did).x"
            :cy="position(did).y"
            r="3.2"
            fill="#4ef0b0"
            opacity="0.92"
          />
          <circle
            v-if="memberCard.capital"
            :cx="position(memberCard.capital).x"
            :cy="position(memberCard.capital).y"
            r="6.2"
            fill="#ffd86b"
            stroke="#2a1604"
            stroke-width="1.6"
          />
        </svg>
        <small class="mm-legend"><i class="lg-dot owned"/>{{ L('Fethedilenler', 'Conquered') }} <i class="lg-dot cap"/>{{ L('Başkent', 'Capital') }}</small>
      </div>
    </div>
    <div v-if="memberCard.troops.some(x => x > 0)" class="mm-troops">
      <span v-for="(cnt, i) in memberCard.troops" :key="'mt' + i" v-show="cnt > 0">
        {{ kinds[i] || ('#' + (i + 1)) }} <b>×{{ cnt }}</b>
      </span>
    </div>
  </div>
</div>
</div>
</template>

<style scoped>
.overlay22{position:fixed;inset:0;z-index:90;background:#020b16de;display:grid;place-items:center;padding:8px;overscroll-behavior:none;color:#fcf1cd;box-sizing:border-box}
.palace22{display:flex;flex-direction:column;height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 16px);max-height:620px;width:min(calc(860px * var(--ui-scale)),calc(100vw - var(--inset-left) - var(--inset-right) - 16px));overflow:hidden;border-radius:calc(16px * var(--ui-scale));background:radial-gradient(ellipse at 0 2%,#29535a,transparent 51%),linear-gradient(#112936,#081724);border:1px solid #bd9860;box-shadow:0 8px 28px #000c;font:var(--fs-sm)/1.35 var(--font-ui)}
.palace22 *{box-sizing:border-box;min-width:0}
.content{overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:0;padding:10px 12px 16px;text-align:left}
.cap,.choices,.pair,.member,.donate-row,h3,.palace22 button{display:flex;align-items:center;gap:7px}
.cap{padding:9px 12px 7px}.cap>div,.member>div,.pair>input{flex:1}
.cap small .online{color:#7ff7cc;font-weight:800}
.palace22 h2,.palace22 h3{font-family:var(--font-display);margin:0;color:#ffe5ac;line-height:1.15}
.palace22 h2{font-size:18px}.palace22 h3{margin:0 0 6px;font-size:14.5px}
.palace22 p{font-size:12px;color:#d1e3e4;margin:5px 0;line-height:1.4}
.muted-p{color:#b9d6d4 !important;font-size:11.5px !important}
.palace22 small{display:block;color:#9ec8ca;font-size:11px}
.palace22 button{margin:0;border-radius:10px;font:700 12px/1.15 var(--font-ui);min-height:34px;justify-content:center;cursor:pointer;padding:6px 10px;color:#eaf7ed;background:linear-gradient(#285365,#153347);border:1px solid #3b6875}
.palace22 button:disabled{opacity:.52}
.palace22 button.gold,.palace22 button.sel{background:linear-gradient(#ffe2a0,#d6994b);border-color:#ffecb4;color:#321f0e}
.palace22 button.mint{background:linear-gradient(#258273,#14564f);border-color:#72b596;color:#ecffe1}
.choices{background:#0513229e;padding:6px 10px;gap:6px;flex-shrink:0;border-block:1px solid #ac905555}
.choices button{flex:1}
.palace22 button.wide{width:100%;margin:6px 0}
.duo,.two-col,.hall-split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.duo-tight{gap:4px !important;margin-top:4px}
.palace22 .duo-tight button{min-height:24px !important;padding:2px 6px !important;font-size:10.5px !important;border-radius:7px;gap:4px;white-space:nowrap}
.howto-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-bottom:8px}
.ht-step{display:flex;align-items:flex-start;gap:7px;padding:7px 9px;border-radius:11px;background:rgba(20,68,74,.45);border:1px solid rgba(114,226,192,.35)}
.ht-step b{width:22px;height:22px;border-radius:999px;flex-shrink:0;display:grid;place-items:center;background:linear-gradient(135deg,#ffe294,#d69236);color:#261404;font-size:12px}
.ht-step strong{display:block;font-size:12px;color:#ffe6a4;margin-bottom:2px}
.ht-step small{font-size:10.5px;color:#cde4e0;line-height:1.3}
.ready-banner{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 10px;margin-bottom:8px;border-radius:10px;background:rgba(28,108,88,.34);border:1px solid #6ef0c4;color:#dffff4;font-size:12px;font-weight:600}
.rb-text{flex:1;min-width:190px}
.palace22 button.rb-btn,.palace22 button.rank-jump-btn{min-height:28px;padding:4px 9px;font-size:11.5px;white-space:nowrap}
.conn-form{display:grid;gap:6px;margin-top:6px}
.feat-list{display:grid;gap:7px;margin-top:4px}
.feat-item{display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:9px;background:rgba(6,22,30,.55);border:1px solid rgba(132,188,192,.24)}
.feat-item svg{color:#ffd87c;flex-shrink:0;margin-top:2px}
.feat-item b{display:block;font-size:12px;color:#ffebc0}
.feat-item small{font-size:10.5px;color:#b8d7d5;line-height:1.3}
.dir-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}
.mini-search{width:130px !important;padding:4px 8px !important;font-size:12px !important}
.inline-code{display:inline !important;padding:1px 6px !important;margin:0 !important;border-radius:6px;font-size:12px;font-weight:800;letter-spacing:.6px}
.role-chip{display:inline !important;padding:1px 5px;border-radius:999px;background:rgba(255,214,112,.2);color:#ffe296 !important;font-size:9.5px !important}
.center-box{text-align:center;display:grid;justify-items:center;gap:8px;padding:18px 14px !important}
.palace22 label{display:block;color:#e1c282;font-weight:700;font-size:11.5px}
.palace22 input{width:100%;font-size:13.5px;border-radius:9px;background:#061826;color:#fcf7e5;padding:8px 10px;border:1px solid #486475;user-select:text;-webkit-user-select:text}
.palace22 label input{margin-top:4px}
.member,.feed,.box,.palace22 aside,details{background:linear-gradient(112deg,#173b47df,#102936);border-radius:12px;border:1px solid #375661;margin:5px 0;padding:9px}
.hall-top{display:grid;grid-template-columns:96px 1fr;gap:8px;align-items:center}
.hall-top svg{width:100%;max-height:86px}
.team-list,.members-compact,.chat-feed{max-height:165px;overflow-y:auto;margin-top:6px}
.chat-box{display:flex;flex-direction:column}
.feed{font-size:12px;padding:7px 9px}.feed.event{background:#14212d;color:#d9bb89}
.feed-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:2px}
.ugc-note{display:block;font-size:10px !important;color:#99b8b8 !important;margin:4px 0 2px}
.ugc-actions{display:flex;align-items:center;gap:4px}
.palace22 button.ugc-btn{min-height:22px;padding:2px 6px;font-size:10px;border-radius:6px;gap:3px}
.palace22 button.ugc-btn.warn{background:#472420;border-color:#9e5348;color:#ffd0c6}
.blocked-box{margin-top:6px;padding:6px 8px}
.blocked-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0;font-size:11.5px}
.palace22 button.danger-btn{background:#3a191e;border-color:#9e424c;color:#ffc4ca}
.palace22 button.danger-solid{background:#b52b39;border-color:#ff8f99;color:#fff}
.del-box{margin-top:6px;padding:8px;border-radius:9px;background:#231318;border:1px solid #a8404b}
.del-box p{color:#ffe2e6;font-size:11.5px;margin:0 0 6px}
.pending-box{margin:6px 0;padding:7px;border-radius:10px;background:rgba(242,196,104,.1);border:1px solid rgba(242,196,104,.45)}
.pending-title{color:#ffe29b !important;font-weight:800;margin-bottom:4px}
.duo-mini{display:flex;align-items:center;gap:4px;flex-shrink:0}
.palace22 .duo-mini button{min-height:27px;padding:3px 7px;font-size:11px}
.status-dot{width:9px;height:9px;border-radius:999px;flex-shrink:0;display:inline-block}
.status-dot.on{background:#5ef2a5;box-shadow:0 0 8px rgba(94,242,165,.78)}
.status-dot.off{background:#7e9096}
.palace22 button.member-name-btn{background:transparent;border:none;padding:0;min-height:0;justify-content:flex-start;gap:4px;color:#fff2cc;text-align:left;text-decoration:underline;text-decoration-color:rgba(255,226,154,.4);text-underline-offset:2px}
.limit-pill{background:rgba(255,214,112,.12);border:1px solid rgba(255,214,112,.38);border-radius:8px;padding:4px 8px;color:#ffe6aa !important;font-size:11px !important}
.member-modal-back{position:fixed;inset:0;z-index:110;background:rgba(2,10,16,.78);display:grid;place-items:center;padding:10px}
.member-modal{width:min(620px,95vw);max-height:92vh;overflow:auto;background:linear-gradient(155deg,#13323e,#081924);border:1px solid #d2a964;border-radius:14px;padding:10px 12px;color:#fff3d1;display:grid;gap:8px;box-shadow:0 16px 38px rgba(0,0,0,.65)}
.mm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.mm-head button{min-height:28px;padding:4px 7px;border-radius:8px;background:#193e4b;border:1px solid #497580;color:#ffe8b8;cursor:pointer}
.mm-title{display:flex;align-items:center;gap:6px}
.mm-title h3{margin:0;font-size:15px;color:#ffe4a0}
.mm-grid{display:grid;grid-template-columns:1fr 1.25fr;gap:8px;align-items:stretch}
.mm-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.mm-stats>div{background:rgba(6,24,32,.72);border:1px solid rgba(114,186,184,.28);border-radius:8px;padding:5px 7px}
.mm-stats small{display:block;font-size:10px;color:#9fc9c7}
.mm-stats b{font-size:12px;color:#fff2cc}
.mm-map{background:#081c26;border:1px solid rgba(114,186,184,.3);border-radius:9px;padding:4px;display:grid;gap:3px}
.mm-map svg{width:100%;height:auto;display:block;border-radius:6px}
.mm-legend{display:flex;align-items:center;justify-content:center;gap:10px;font-size:10px;color:#b2d4d2}
.lg-dot{display:inline-block;width:8px;height:8px;border-radius:999px;margin-right:4px;vertical-align:middle}
.lg-dot.owned{background:#4ef0b0}.lg-dot.cap{background:#ffd86b}
.mm-troops{display:flex;flex-wrap:wrap;gap:5px;font-size:11px}
.mm-troops span{background:rgba(16,58,64,.65);border:1px solid rgba(120,239,198,.28);border-radius:999px;padding:2px 8px;color:#d6f5ec}
.mm-troops b{color:#ffe4a0}
.palace22 code{display:block;background:#061622;color:#ffda8e;margin:6px auto;padding:8px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}
.error22{position:sticky;top:0;z-index:4;color:white;padding:8px 10px;border-radius:9px;background:#783c2e;margin-bottom:6px;font-size:12px;font-weight:700}
@media(max-height:460px){.palace22 .cap{padding:5px 10px 4px}.palace22 .choices{padding:4px 8px}.palace22 .content{padding:6px 10px 10px}.team-list,.members-compact,.chat-feed{max-height:130px}}
@media(max-width:640px){.howto-strip,.two-col,.hall-split,.mm-grid{grid-template-columns:1fr}}
</style>
