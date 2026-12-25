<script setup lang="ts">
import { nextTick, computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  Coins,
  Wheat,
  TreePine,
  Mountain,
  Trophy,
  Flag,
  Shield,
  Sun,
  Gift,
  Flame,
  AlertTriangle,
  Sparkles,
  Lock,
  Crown,
  Swords,
  Crosshair,
  Zap,
  Plus,
  Minus,
  ScrollText,
  Medal,
  Clock,
} from 'lucide-vue-next'
import WarRoom from './WarRoom.vue'
import Battlefield from './Battlefield.vue'
import { celebrate, playSfx, spawnFloater, heroTitle, watchedWarId } from './game/fx'

const props = defineProps<{
  frontier: number[]
  bonuses?: Record<number, number>
  target: number
  bonus: number
  taken: boolean
  adjacent: boolean
  title: (n: number) => string
  request: (path: string, body?: object) => Promise<any>
}>()
const emit = defineEmits<{
  alert: [value: string]
  changed: []
  village: [v: Village]
  pick: [number]
  select: [number]
  marching: [payload: { id: number; district_id: number; start: number; now: number }]
}>()

type Unit = { name: string; hp: number; hit: number; gold: number; food: number }
type Standing = { name: string; points: number }
type Match = {
  war_start: number | null
  war_end: number | null
  war_order: number
  hero_bonus: number
  castle_bonus: number
  id: number
  district_id: number
  commander: string
  units: number
  score: number
  goal: number
  bonus: number
  board: any
  status: 'won' | 'lost' | 'active' | 'cancelled'
  turns: { card: number; points: number; before?: any; frames?: any[] }[]
}
type Cost = Record<'gold' | 'food' | 'wood' | 'stone', number>
const enough = (p: Cost) => Object.keys(p).every((k) => data.value!.wallet[k as keyof Cost] >= p[k as keyof Cost])
type Village = { levels: Record<string, number>; population: number; job: null | { site: string; end: number } }
type Assessment = {
  tier: string
  label: string
  locked: boolean
  lock_reason: string | null
  overwhelmed: boolean
  warning: string | null
  max_army: number
  recommended: number
  fence: number
  is_border: boolean
  proximity?: { km: number; bonus: number; label: string }
}
type BorderAlert = { district_id: number; district_name: string; province_name: string; secured: boolean; message: string }
type GrandGoal = { provinces: number; needed: number; rank: number | null; total_players: number }
type War = InstanceType<typeof WarRoom>['$props']['war']
type Summary = {
  powerUntil:number
  powerHere:boolean
  breach:{count:number,week:string,claimed:boolean}
  warReports: { id: number; target: number; victory: boolean; cancelled: boolean; reward: boolean; hp: number }[]
  now: number
  wars: War[]
  village: Village
  wallet: Cost
  foundryPrice: Cost
  rarePrice: Cost
  gold: number
  food: number
  wins: number
  homes: number[]
  campaigns: Match[]
  types: Unit[]
  army: { foundry: number; stock: number[]; rare: string[]; version: number; personalSeason?: number; teamSeason?: number }
  rare: Record<string, string>
  tokens: number
  heroes: Record<string, number>
  mission: { type: number; ready: boolean; claimed: boolean }
  league: { event: number; season: number; end: string; mine: number; team: number; players: Standing[]; teams: Standing[] }
  assessment?: Assessment | null
  border_alert?: BorderAlert | null
  grand_goal?: GrandGoal
}

const data = ref<Summary>()
const army = ref([0, 0, 0, 0])
const commander = ref('Defne')
const busy = ref(false)
const error = ref('')
const useBonus = ref(true)
const playing = ref(false)
const playId = ref(0)
const dismissedId = ref(0)
const subtab = ref<'sefer' | 'kahraman' | 'lig' | 'defter'>('sefer')

const unitIcons = [Swords, Crosshair, Zap, Flame]
const cards = ['Güneş', 'Hilal', 'Yıldız', 'Pusula']
const labels = { won: 'Fethedildi', lost: 'Püskürtüldü', cancelled: 'İade edildi', active: 'Devam ediyor' }
const orders = ['Hücum', 'Kuleleri sustur', 'Kalkan düzeni', 'Topçu barajı', 'Hilal baskını']
const events = ['Eğitim −10🪙 indirim', 'Sancak günü +%10 güç', 'Hazine şenliği ×2 sandık']

const latest = computed(() => data.value?.campaigns[0])
const active = computed(() => (latest.value?.status === 'active' ? latest.value : null))
const suggested = computed(() => {
  const homes = data.value?.homes || []
  const bonuses = props.bonuses || {}
  return props.frontier
    .filter((id) => !homes.includes(id))
    .sort((a, b) => {
      const aCur = a === props.target ? 2 : 0
      const bCur = b === props.target ? 2 : 0
      const aBon = bonuses[a] ? 1 : 0
      const bBon = bonuses[b] ? 1 : 0
      return bCur + bBon - (aCur + aBon)
    })
    .slice(0, 3)
})
const activeWar = computed(() => (scene.value ? data.value?.wars.find((w) => w.id === scene.value!.id) : null))
const visibleWars = computed(() => (data.value?.wars || []).filter((w) => !scene.value || w.id !== scene.value.id))
const round = computed(() => active.value?.turns.length ?? 0)
const total = computed(() => army.value.reduce((a, b) => a + b, 0))
const totalStock = computed(() => data.value?.army.stock.reduce((a, b) => a + b, 0) ?? 0)
const maxArmy = computed(() => data.value?.assessment?.max_army ?? 12)
const targetLocked = computed(() => !!data.value?.assessment?.locked)
const commandersList = computed(() => ['Defne', 'Bora', ...(data.value?.army.rare || [])])

const launchReason = computed(() => {
  if (busy.value) return 'İşlem sürüyor…'
  if (targetLocked.value) return data.value?.assessment?.lock_reason || 'Bu hedef kilitli.'
  if (total.value > maxArmy.value) return `En fazla ${maxArmy.value} birlik seçilebilir (${total.value - maxArmy.value} azalt).`
  if (total.value < 1) {
    if (totalStock.value < 1) return 'Önce kışladan en az 1 birlik eğit.'
    return 'Sefer için en az 1 birlik seç.'
  }
  return ''
})

function stepArmy(i: number, delta: number) {
  if (!data.value) return
  const next = Math.max(0, Math.min(data.value.army.stock[i], maxArmy.value, army.value[i] + delta))
  if (delta > 0 && total.value >= maxArmy.value) return
  army.value[i] = next
  playSfx('click')
}

function autoPickArmy() {
  if (!data.value) return
  let rem = maxArmy.value
  const next = [0, 0, 0, 0]
  for (let i = data.value.army.stock.length - 1; i >= 0; i--) {
    const take = Math.min(data.value.army.stock[i], rem)
    next[i] = take
    rem -= take
  }
  army.value = next
  playSfx('select')
}

const scene = computed(() =>
  latest.value?.board.siege &&
  (active.value || playing.value || (latest.value.district_id === props.target && dismissedId.value !== latest.value.id))
    ? latest.value
    : null
)
const lastTurn = computed(() => scene.value?.turns.at(-1) as any)
const rank = (points: number) => (points >= 180 ? 'Altın' : points >= 60 ? 'Gümüş' : 'Bronz')
const price = (u: Unit) => u.gold - (data.value?.league.event === 0 ? 10 : 0)
const clock = ref(0)
let timer: number,
  serial = 0,
  offset = 0,
  lastFetch = 0

function tick() {
  clock.value = Math.floor(Date.now() / 1000) + offset
  const war = data.value?.wars.length
  if (!document.hidden && Date.now() - lastFetch >= (war ? 2000 : 10000)) reload()
}

watch(
  () => props.target,
  () => {
    useBonus.value = true
    error.value = ''
    reload()
  }
)

async function update(path = 'campaigns', body?: object) {
  if (busy.value || playing.value) return
  lastFetch = Date.now()
  const seq = ++serial
  busy.value = !!body
  error.value = ''
  try {
    const reqPath = !body && path === 'campaigns' && props.target ? `campaigns?target=${props.target}` : path
    const response: Summary = await props.request(reqPath, body)
    if (seq !== serial) return
    if (!data.value || (path === 'campaigns' && body) || path.endsWith('/turn')) {
      let n = response.assessment?.max_army ?? 8
      army.value = response.army.stock.map((v) => {
        const c = Math.min(v, n)
        n -= c
        return c
      })
    } else army.value = army.value.map((v, i) => Math.min(v, response.army.stock[i]))
    const old = latest.value
    const hadWars = data.value?.wars || []
    offset = response.now - Math.floor(Date.now() / 1000)
    clock.value = response.now
    data.value = response
    const danger = response.wars.find((w) => w.role === 'defend')
    emit('alert', danger ? 'Savunma çağrısı · ' + props.title(danger.target) : response.wars.length ? 'İttifak savaşları · ' + response.wars.length : '')
    if (hadWars.some((w) => !response.wars.some((r) => r.id === w.id))) emit('changed')
    emit('village', response.village)
    const match = response.campaigns[0]
    if (path === 'campaigns' && body) {
      dismissedId.value = 0
      subtab.value = 'sefer'
      celebrate('Kuşatma başladı!', props.title(match.district_id) + ' üzerine yürüyüş emri verildi.', { sfx: 'horn', tone: 'sky' })
      if (match?.status === 'active' && match.war_start && match.war_start > response.now) {
        emit('marching', { id: match.id, district_id: match.district_id, start: match.war_start, now: response.now })
      }
    }
    if (path === 'barracks' && body) {
      const act = (body as { action?: string; type?: number; hero?: string }).action
      if (act === 'train') {
        const uName = response.types[(body as { type: number }).type]?.name || 'Birlik'
        playSfx('horn')
        spawnFloater('+1 ' + uName, 'gold')
      } else if (act === 'foundry') {
        celebrate('Topçu ocağı yükseltildi!', 'Topçu birliklerin artık daha güçlü.', { sfx: 'build', burst: 'gold', tone: 'gold' })
      } else if (act === 'unlock') {
        celebrate('Nadir kahraman katıldı!', heroTitle((body as { hero?: string }).hero || 'Komutan') + ' artık emrinde.', {
          sfx: 'victory',
          burst: 'chest',
          tone: 'gold',
        })
      } else if (act === 'breach' || act === 'claim' || act === 'league' || act === 'team') {
        celebrate('Ödül hazineye eklendi!', 'Sandıkların Divan bölümünde seni bekliyor.', { sfx: 'chest', burst: 'chest', tone: 'emerald' })
      }
    }
    if (
      match?.war_end &&
      match.id === old?.id &&
      match.turns.length > old.turns.length &&
      match.turns.at(-1)?.frames?.length
    ) {
      watchedWarId.value = match.id
      playing.value = true
      playId.value++
    } else if (match?.war_end && old?.status === 'active' && match.status !== 'active') onBattleDone()
    else if (match?.status === 'active' && match.war_end) watchedWarId.value = match.id
    if (path.endsWith('/turn') && !match?.war_end && match?.board.siege && match.status !== 'cancelled') {
      playing.value = true
      playId.value++
    }
    if (path.endsWith('/turn') && match && !match.board.siege && match.status === 'won') {
      celebrate('İlçe Fethedildi!', props.title(match.district_id) + ' artık sancağın altında.', {
        sfx: 'victory',
        burst: 'victory',
        tone: 'gold',
      })
    }
    if (body) emit('changed')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'İşlem tamamlanamadı.'
    if (body) {
      data.value = await props.request('campaigns').catch(() => data.value)
      emit('changed')
    }
  } finally {
    if (seq === serial) busy.value = false
  }
}

function onBattleDone() {
  playing.value = false
  const m = scene.value
  if (!m || m.status === 'active') return
  watchedWarId.value = null
  if (m.status === 'won') {
    celebrate('Zafer! ' + props.title(m.district_id) + ' fethedildi!', '+30 lig puanı · Ganimetin hazinede.', {
      sfx: 'victory',
      burst: 'victory',
      tone: 'gold',
    })
  } else if (m.status === 'lost') {
    playSfx('defeat')
    celebrate('Kuşatma püskürtüldü', 'Sağ kalan birlikler kışlaya döndü.', { tone: 'crimson' })
  }
}

function manage(action: string, extra: object = {}) {
  update('barracks', { action, version: data.value?.army.version, ...extra })
}
function standard(name:'dawn'|'spring'){
 const c=active.value
 if(c)update('campaigns/'+c.id+'/turn',{turn:round.value+1,card:c.war_order??0,standard:name})
}
const theater=ref<HTMLDialogElement>(),record=ref<Match>(),replayIndex=ref(0),replayId=ref(0),speed=ref(1),running=ref(false)
const rounds=computed(()=>record.value?.turns.filter(r=>r.before&&r.frames?.length)??[])
const replayTurn=computed(()=>rounds.value[replayIndex.value] as any)
async function screen(c:Match){
 record.value=c
 replayIndex.value=0
 await nextTick()
 theater.value?.showModal()
 playRound(0)
}
function playRound(index:number){
 if(!rounds.value[index])return
 replayIndex.value=index
 running.value=true
 replayId.value++
}
function advanceReplay(){
 if(!theater.value?.open)return
 if(replayIndex.value+1<rounds.value.length)playRound(replayIndex.value+1)
 else running.value=false
}
function play(card: number) {
  if (active.value) update('campaigns/' + active.value.id + '/turn', { card, turn: round.value + 1 })
}
function reload() {
  return update()
}
defineExpose({ reload })
onMounted(() => {
  reload()
  timer = window.setInterval(tick, 1000)
  window.addEventListener('focus', reload)
})
onUnmounted(() => {
  watchedWarId.value = null
  clearInterval(timer)
  window.removeEventListener('focus', reload)
})
</script>

<template>
  <section class="war-shell" id="sefer">
    <p v-if="error" class="err-bar" role="alert">{{ error }}</p>

    <template v-if="data">
      <!-- TOP VISUAL WAR HUD BAR -->
      <div class="war-hud">
        <div class="res-strip">
          <span class="res-pill"><Coins :size="14" /><b>{{ data.gold }}</b></span>
          <span class="res-pill"><Wheat :size="14" /><b>{{ data.food }}</b></span>
          <span class="res-pill"><TreePine :size="14" /><b>{{ data.wallet.wood }}</b></span>
          <span class="res-pill"><Mountain :size="14" /><b>{{ data.wallet.stone }}</b></span>
          <span class="res-pill gold"><Trophy :size="14" /><b>{{ data.wins }}</b></span>
          <span class="res-pill"><Sun :size="14" />{{ events[data.league.event] }}</span>
        </div>
        <div v-if="data.grand_goal" class="ist-pill">
          <Crown :size="14" />
          <span>İstanbul {{ data.grand_goal.provinces }}/{{ data.grand_goal.needed }}</span>
          <div class="ist-bar"><i :style="{ width: Math.min(100, (100 * data.grand_goal.provinces) / data.grand_goal.needed) + '%' }" /></div>
          <b v-if="data.grand_goal.rank">#{{ data.grand_goal.rank }}</b>
        </div>
      </div>

      <!-- INNER GAME SCREEN TABS -->
      <nav class="sub-tabs" v-if="!active && !playing">
        <button :aria-pressed="subtab === 'sefer'" @click="subtab = 'sefer'; playSfx('click')"><Swords :size="15" /> Kışla &amp; Sefer <em>{{ totalStock }}</em></button>
        <button :aria-pressed="subtab === 'kahraman'" @click="subtab = 'kahraman'; playSfx('click')"><Medal :size="15" /> Kahramanlar <em>{{ data.tokens }}</em></button>
        <button :aria-pressed="subtab === 'lig'" @click="subtab = 'lig'; playSfx('click')"><Trophy :size="15" /> Sezon Ligi <em>{{ data.league.mine }}</em></button>
        <button :aria-pressed="subtab === 'defter'" @click="subtab = 'defter'; playSfx('click')"><ScrollText :size="15" /> Seferler <em>{{ data.campaigns.length }}</em></button>
      </nav>

      <!-- BORDER THREAT & ALLIANCE WARS -->
      <div v-if="data.border_alert" class="alert-strip" :class="{ safe: data.border_alert.secured }">
        <AlertTriangle v-if="!data.border_alert.secured" :size="16" />
        <Shield v-else :size="16" />
        <span>{{ data.border_alert.message }}</span>
        <button type="button" @click="emit('select', data.border_alert.district_id)">Haritada gör</button>
      </div>
      <WarRoom
        v-for="war in visibleWars"
        :key="war.id"
        :war="war"
        :types="data.types"
        :now="clock"
        :stock="data.army.stock"
        :busy="busy || playing"
        :title="title"
        @select="emit('select', $event)"
        @join="update('campaigns/' + war.id + '/reinforce', { army: $event })"
      />

      <!-- ACTIVE SIEGE BATTLEFIELD -->
      <div class="battle-wrap" v-if="scene">
        <div v-if="active?.war_start && clock < active.war_start" class="march-pill">
          <Clock :size="15" /> Ordu yürüyüşte ({{ active.war_start - clock }} sn) · Savaş otomatik başlar
        </div>
        <div v-else-if="active && activeWar" class="march-pill live">
          <Clock :size="15" /> Kalan {{ Math.max(0, activeWar.end - clock) }} sn · Dalga {{ Math.min(6, activeWar.round + 1) }} / 6 · Kale {{ activeWar.hp }} / {{ activeWar.max }}
        </div>
        <Battlefield
          v-show="!active?.war_start || clock >= active.war_start"
          :board="scene.board"
          :types="data.types"
          :turn="lastTurn"
          :play="playId"
          :order-name="orders[lastTurn?.card]"
          :active-order="scene.war_order"
          :wave-number="scene.turns.length"
          :target-title="title(scene.district_id)"
          :commander="heroTitle(scene.commander)"
          :status="scene.status"
          :round="round"
          :busy="busy"
          :animating="playing"
          @done="onBattleDone"
          @order="play" @standard="standard"
          @dismiss="dismissedId = scene.id"
        />
      </div>

      <!-- SUBTAB 1: KIŞLA & SEFER -->
      <div v-else-if="subtab === 'sefer'" class="war-body">
        <!-- Frontier Target Selector Buttons (Max 3) + Weekly/Daily Claim Pills -->
        <div class="target-bar">
          <template v-if="suggested.length">
            <span class="bar-label"><Flag :size="13" /> Hedef</span>
            <div class="target-pills">
              <button
                v-for="id in suggested"
                :key="id"
                type="button"
                class="t-pill"
                :class="{ active: target === id, locked: data.homes.includes(id) }"
                :disabled="data.homes.includes(id)"
                @click="emit('pick', id); playSfx('click')"
              >
                {{ title(id).split(' · ')[0] }}
                <em v-if="bonuses?.[id]" class="t-bon">+%{{ bonuses[id] }}</em>
                <Lock v-if="data.homes.includes(id)" :size="12" />
              </button>
              <button
                v-if="frontier.length > 3"
                type="button"
                class="t-pill map-more"
                @click="emit('select', target || suggested[0] || 0); playSfx('click')"
              >
                Harita ({{ frontier.length }}) ↗
              </button>
            </div>
          </template>
          <button
            type="button"
            class="gift-btn"
            :class="{ muted: data.breach.claimed || data.breach.count < 3 }"
            :disabled="busy || data.breach.claimed || data.breach.count < 3"
            @click="manage('breach')"
            title="Haftalık 3 farklı ilçe fethi: +2 sandık, +3 madalya"
          >
            <Trophy :size="13" /> {{ Math.min(3, data.breach.count) }}/3 {{ data.breach.claimed ? '✓' : data.breach.count >= 3 ? 'Al' : '' }}
          </button>
          <button
            v-if="data.mission.ready && !data.mission.claimed"
            type="button"
            class="gift-btn"
            :disabled="busy"
            @click="manage('claim')"
          >
            <Gift :size="13" /> Sandık Al
          </button>
        </div>

        <!-- Compact Target Info Strip (Tier + Distance + March) -->
        <div v-if="data.assessment && adjacent && !data.homes.includes(target)" class="intel-strip" :class="{ danger: data.assessment.overwhelmed || data.assessment.locked }">
          <span class="intel-tag"><Lock v-if="data.assessment.locked" :size="13" /><Flag v-else :size="13" /> {{ data.assessment.label }}</span>
          <span class="intel-tag">Önerilen {{ data.assessment.recommended }}+ / Maks. {{ maxArmy }}</span>
          <span v-if="data.assessment.proximity" class="intel-tag" :class="{ pos: data.assessment.proximity.bonus > 0, neg: data.assessment.proximity.bonus < 0 }">
            {{ data.assessment.proximity.km }} km · {{ data.assessment.proximity.bonus >= 0 ? '+%' + data.assessment.proximity.bonus : '−%' + Math.abs(data.assessment.proximity.bonus) }}
          </span>
          <span v-if="data.assessment.proximity" class="intel-tag"><Clock :size="12" /> Yürüyüş {{ 8 + Math.ceil(data.assessment.proximity.km / 3) }} sn</span>
          <p v-if="data.assessment.warning || data.assessment.lock_reason" class="intel-warn">{{ data.assessment.lock_reason || data.assessment.warning }}</p>
        </div>

        <!-- 4 VISUAL UNIT CARDS WITH STEPPERS -->
        <div class="unit-grid">
          <div v-for="(u, i) in data.types" :key="u.name" class="unit-card" :class="{ picked: army[i] > 0 }">
            <div class="u-head">
              <span class="u-icon"><component :is="unitIcons[i]" :size="18" /></span>
              <div>
                <b>{{ u.name }}</b>
                <small>{{ u.hp }} can · {{ u.hit }} hasar</small>
              </div>
              <span class="u-stock">×{{ data.army.stock[i] }}</span>
            </div>

            <div class="u-actions">
              <button class="train-btn" :disabled="busy || data.gold < price(u) || data.food < u.food" @click="manage('train', { type: i })">
                <Plus :size="13" /> Eğit · {{ price(u) }}🪙 {{ u.food }}🌾
              </button>
              <button
                v-if="i === 3 && data.army.foundry < 3"
                class="foundry-btn"
                :disabled="busy || !enough(data.foundryPrice) || data.tokens < data.army.foundry * 4"
                @click="manage('foundry')"
                :title="'Ocak Sv.' + (data.army.foundry + 1) + ': +12 can, +4 hasar'"
              >
                <Flame :size="13" /> Ocak Sv.{{ data.army.foundry }} → +1 ({{ data.army.foundry * 4 }}🏅)
              </button>
            </div>

            <div class="stepper">
              <span>Sefer</span>
              <div class="step-ctrl">
                <button type="button" :disabled="army[i] <= 0" @click="stepArmy(i, -1)" aria-label="Azalt"><Minus :size="14" /></button>
                <b>{{ army[i] }}</b>
                <button type="button" :disabled="army[i] >= data.army.stock[i] || total >= maxArmy" @click="stepArmy(i, 1)" aria-label="Artır"><Plus :size="14" /></button>
              </div>
            </div>
          </div>
        </div>

        <!-- COMMANDER BUTTONS & LAUNCH BAR -->
        <div v-if="adjacent && !data.homes.includes(target)" class="launch-deck">
          <b v-if="data.powerUntil>clock" class="week17">{{data.powerHere?'Sefer desteği · Bu saldırıda +%5 güç':'Sefer desteği uygun bir tarafsız ilçe için saklanıyor'}}</b>
          <div class="cmd-row">
            <span class="bar-label">Komutan:</span>
            <button
              v-for="h in commandersList"
              :key="h"
              type="button"
              class="cmd-btn"
              :class="{ active: commander === h }"
              @click="commander = h; playSfx('click')"
            >
              <b>{{ heroTitle(h) }}</b>
              <small>{{ h === 'Defne' ? '+%' + (8 + 3 * data.heroes.Defne) + ' güç' : h === 'Bora' ? '−%8 hasar' : h==='Umay'?'+%16 güç':h==='Alaz'?'+%22 güç':'Nadir' }}</small>
            </button>
            <button v-if="bonus" type="button" class="bonus-btn" :class="{ active: useBonus }" @click="useBonus = !useBonus; playSfx('click')">
              <Sparkles :size="14" /> +%{{ bonus }} Sınav Bonusu {{ useBonus ? '✓' : '' }}
            </button>
          </div>

          <div v-if="launchReason" class="warn-row">
            <span><AlertTriangle :size="15" /> {{ launchReason }}</span>
            <button v-if="!targetLocked && totalStock > 0 && (total > maxArmy || total < 1)" type="button" class="autofix-btn" @click="autoPickArmy">
              <Sparkles :size="13" /> En güçlü {{ Math.min(maxArmy, totalStock) }} birliği seç
            </button>
          </div>

          <div class="launch-row">
            <button v-if="totalStock > 0 && total < Math.min(maxArmy, totalStock)" type="button" class="quick-fill" @click="autoPickArmy">
              <Sparkles :size="15" /> Otomatik Doldur
            </button>
            <button
              class="launch-main"
              :disabled="busy || targetLocked || total < 1 || total > maxArmy"
              @click="update('campaigns', { district_id: target, army, commander, use_bonus: !!bonus && useBonus })"
            >
              <Lock v-if="targetLocked" :size="17" />
              <Flame v-else :size="18" />
              {{
                targetLocked
                  ? 'İstanbul Kilitli (80 İl Gerekli)'
                  : total > maxArmy
                    ? 'Limit Aşıldı (' + total + '/' + maxArmy + ')'
                    : 'Kuşatmayı Başlat · ' + total + ' / ' + maxArmy + ' Birlik'
              }}
            </button>
          </div>
        </div>
      </div>

      <!-- SUBTAB 2: NADİR KAHRAMANLAR -->
      <div v-else-if="subtab === 'kahraman'" class="sub-grid">
        <div v-for="(desc, name) in data.rare" :key="name" class="sub-card">
          <div class="sc-head">
            <b><Medal :size="16" /> {{ heroTitle(String(name)) }}</b>
            <span v-if="data.army.rare.includes(name)" class="owned-tag">Kadroda ✓</span>
          </div>
          <p>{{ desc }}</p>
          <div class="cost-row" v-if="!data.army.rare.includes(name)">
            <span>6 🏅</span>
            <span>{{ data.rarePrice.gold }}🪙</span>
            <span>{{ data.rarePrice.food }}🌾</span>
            <span>{{ data.rarePrice.wood }}🪵</span>
            <span>{{ data.rarePrice.stone }}🪨</span>
          </div>
          <button
            class="act-btn"
            :disabled="busy || !enough(data.rarePrice) || data.army.rare.includes(name) || data.tokens < 6"
            @click="manage('unlock', { hero: name })"
          >
            {{ data.army.rare.includes(name) ? 'Açık' : 'Kahramanı Aç' }}
          </button>
        </div>
      </div>

      <!-- SUBTAB 3: SEZON LİGİ -->
      <div v-else-if="subtab === 'lig'" class="sub-grid">
        <div class="sub-card">
          <div class="sc-head">
            <b><Trophy :size="16" /> Oyuncu Ligi</b>
            <small>{{ data.league.end }} bitiş</small>
          </div>
          <div class="rank-list">
            <div v-for="(r, i) in data.league.players.slice(0, 8)" :key="i" class="rank-row">
              <span>{{ i + 1 }}. {{ r.name }}</span>
              <b>{{ rank(r.points) }} · {{ r.points }}</b>
            </div>
          </div>
          <button class="act-btn" :disabled="busy || playing || data.league.mine < 60 || data.army.personalSeason === data.league.season" @click="manage('league')">
            {{ data.army.personalSeason === data.league.season ? 'Ödül Alındı ✓' : '60 Puan Ödülü · 2 Sandık' }}
          </button>
        </div>
        <div class="sub-card">
          <div class="sc-head">
            <b><Shield :size="16" /> İttifak Yarışı</b>
            <small>{{ data.league.team }} puan</small>
          </div>
          <div class="rank-list">
            <div v-for="(r, i) in data.league.teams.slice(0, 8)" :key="i" class="rank-row">
              <span>{{ i + 1 }}. {{ r.name }}</span>
              <b>{{ r.points }}</b>
            </div>
          </div>
          <button class="act-btn" :disabled="busy || playing || data.league.team < 90 || data.army.teamSeason === data.league.season" @click="manage('team')">
            {{ data.army.teamSeason === data.league.season ? 'Ödül Alındı ✓' : '90 Puan Ödülü · 3 Sandık' }}
          </button>
        </div>
      </div>

      <!-- SUBTAB 4: SEFER DEFTERİ -->
      <div v-else-if="subtab === 'defter'" class="sub-grid">
        <div v-for="c in data.campaigns" :key="c.id" class="sub-card log-card">
          <button class="film16" v-if="c.board.siege && c.turns.some(t=>t.before&&t.frames?.length)" @click="screen(c)">▶ Kuşatmayı izle</button>
          <div class="sc-head">
            <button class="link-title" @click="emit('select', c.district_id)">{{ title(c.district_id) }} ↗</button>
            <span class="st-pill" :data-st="c.status">{{ labels[c.status] }}</span>
          </div>
          <small>{{ heroTitle(c.commander) }} · {{ c.units }} birlik · {{ c.score }}/{{ c.goal }} {{ c.board.siege ? 'hasar' : 'puan' }} · Bilgi +%{{ c.bonus }}</small>
        </div>
        <div v-if="!data.campaigns.length" class="sub-card"><small>Henüz sefer kaydı yok.</small></div>
      </div>
    </template>
  </section>
  <Teleport to="body">
   <dialog class="theater16" ref="theater" aria-label="Sefer tekrarı" @close="record=undefined;running=false">
    <template v-if="record&&data&&replayTurn">
     <div class="controls16"><b>Sefer tekrarı · {{replayIndex+1}} / {{rounds.length}}</b>
      <button v-for="n in [.5,1,2]" :key="n" :aria-pressed="speed===n" @click="speed=n">{{n}}×</button>
      <button @click="theater?.close()">Kapat ×</button>
     </div>
     <Battlefield replay :speed="speed" :board="record.board" :types="data.types" :play="replayId" :turn="replayTurn"
      :order-name="orders[replayTurn.card]" :wave-number="replayIndex+1" :target-title="title(record.district_id)"
      :commander="heroTitle(record.commander)" :status="record.status" @done="advanceReplay"/>
     <div class="controls16"><button class="film16" @click="playRound(0)">Baştan oynat</button>
      <button v-for="(r,i) in rounds" :key="i" :aria-pressed="i===replayIndex" @click="playRound(i)">{{i+1}} · {{orders[r.card]}}</button>
      <b v-if="!running">{{labels[record.status]}}</b>
     </div>
    </template>
   </dialog>
  </Teleport>
</template>

<style scoped>
.theater16{width:min(980px,96vw);max-height:94dvh;background:#09242c;color:#f2e6cb;padding:10px;border:1px solid #d29f5f;border-radius:19px;margin:auto}
.theater16::backdrop{background:#06121ce6;backdrop-filter:blur(4px)}
.controls16{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:8px 0}
.controls16 b{margin-right:auto}
.film16,.controls16 button{color:#ffe2a1;background:#184047;border:1px solid #6c8781;border-radius:9px;padding:8px 12px;cursor:pointer}
.controls16 button[aria-pressed=true],.film16:hover{background:#edc479;color:#1d2c2a}
.war-shell {
  display: grid;
  gap: 12px;
  color: #f6ead0;
}

.err-bar {
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(168, 54, 40, 0.25);
  border: 1px solid rgba(255, 148, 120, 0.5);
  color: #ffd0c2;
  font-size: 13.5px;
}

.war-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(10, 33, 39, 0.9);
  border: 1px solid rgba(239, 204, 133, 0.3);
}

.res-strip,
.ist-pill {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.res-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 999px;
  background: #072026;
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 12.5px;
  color: #dfece7;
}

.res-pill svg {
  color: #f3c874;
}

.res-pill.gold {
  border-color: rgba(244, 200, 117, 0.45);
  color: #ffe399;
}

.ist-pill {
  padding: 5px 10px;
  border-radius: 999px;
  background: linear-gradient(125deg, rgba(96, 36, 44, 0.65), rgba(16, 49, 56, 0.85));
  border: 1px solid rgba(244, 200, 117, 0.45);
  font-size: 12px;
  color: #ffe8b0;
}

.ist-bar {
  width: 64px;
  height: 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.38);
  overflow: hidden;
}

.ist-bar i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #e09f3e, #ffe48f);
}

.sub-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.sub-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 9px;
  background: #103238;
  border: 1px solid #3c6265;
  color: #cfe0da;
  font-size: 12px;
}

.sub-tabs button[aria-pressed='true'] {
  background: linear-gradient(135deg, #f3ca7c, #dca042);
  color: #1f170b;
  border-color: #ffe5a8;
  font-weight: 800;
}

.sub-tabs em {
  font-style: normal;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.24);
}

.alert-strip,
.march-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 13px;
  border-radius: 11px;
  background: rgba(168, 54, 40, 0.22);
  border: 1px solid rgba(255, 148, 120, 0.48);
  color: #ffd5c7;
  font-size: 12.5px;
}

.alert-strip.safe {
  background: rgba(36, 112, 92, 0.24);
  border-color: rgba(122, 230, 180, 0.45);
  color: #d0f2e4;
}

.alert-strip button {
  margin-left: auto;
  padding: 5px 10px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff2d4;
  font-size: 12px;
}

.march-pill {
  background: rgba(22, 74, 86, 0.5);
  border-color: rgba(120, 210, 224, 0.45);
  color: #d8f4f8;
  margin-bottom: 8px;
}

.war-body {
  display: grid;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(13, 41, 47, 0.88);
  border: 1px solid rgba(239, 204, 133, 0.28);
}

.target-bar,
.cmd-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}

.bar-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 700;
  color: #e6c684;
}

.week17{padding:10px 14px;border:1px solid #706342;background:linear-gradient(115deg,#3c3427,#172f33);border-radius:12px;color:#ffdc94}
.week17 summary{cursor:pointer;font-weight:700}
.target-pills .t-pill{padding:7px 10px;border:1px solid #618480;background:#13393b;color:#ffdfa4;border-radius:10px;white-space:normal;overflow-wrap:anywhere;min-width:0}
.target-pills .t-pill.active{color:#1b2a2d;background:#edbf72}
.target-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
}

.t-pill,
.cmd-btn,
.bonus-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border-radius: 9px;
  background: #0a262c;
  border: 1px solid #3f6669;
  color: #dfede8;
  font-size: 12.5px;
}

.t-pill.active,
.cmd-btn.active,
.bonus-btn.active {
  background: linear-gradient(135deg, #2a6360, #1a4746);
  border-color: #f5ce80;
  color: #fff2cc;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}

.cmd-btn {
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  padding: 6px 11px;
}

.cmd-btn small {
  float: none;
  font-size: 10.5px;
  color: #9ec4bc;
}

.gift-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 9px;
  background: linear-gradient(135deg, #35b87c, #1f8a5b);
  color: #fff;
  font-size: 12.5px;
  font-weight: 700;
}

.intel-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 9px 11px;
  border-radius: 11px;
  background: rgba(8, 28, 34, 0.72);
  border: 1px solid rgba(244, 200, 117, 0.25);
}

.intel-strip.danger {
  background: rgba(140, 38, 32, 0.26);
  border-color: rgba(255, 140, 118, 0.55);
}

.intel-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 12px;
  font-weight: 600;
  color: #e4f0ec;
}

.intel-tag.pos { color: #9cf2c8; background: rgba(53, 184, 124, 0.16); }
.intel-tag.neg { color: #ffb9a6; background: rgba(240, 114, 96, 0.18); }

.intel-warn {
  width: 100%;
  margin: 4px 0 0;
  font-size: 12px;
  color: #ffd5c2;
}

.unit-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.unit-card {
  display: grid;
  gap: 7px;
  padding: 9px 10px;
  border-radius: 11px;
  background: linear-gradient(160deg, #103239, #092127);
  border: 1px solid #3c6265;
  transition: border-color 0.18s ease, transform 0.15s ease;
}
@media (max-width: 900px) {
  .unit-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.unit-card.picked {
  border-color: #f3ca7c;
  box-shadow: 0 0 0 1px rgba(243, 202, 124, 0.25);
}

.u-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.u-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: rgba(244, 200, 117, 0.14);
  color: #ffd980;
  flex-shrink: 0;
}

.u-head b {
  display: block;
  font-size: 13.5px;
  color: #fff3d6;
}

.u-head small {
  float: none;
  display: block;
  font-size: 11px;
  color: #a3c4bc;
}

.u-stock {
  margin-left: auto;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(244, 200, 117, 0.18);
  color: #ffe49c;
  font-size: 12.5px;
  font-weight: 800;
}

.u-actions {
  display: grid;
  gap: 5px;
}

.train-btn,
.foundry-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 7px 9px;
  border-radius: 8px;
  background: #1b4a50;
  border: 1px solid #4d7c7e;
  color: #fff3d6;
  font-size: 12px;
  font-weight: 700;
}

.foundry-btn {
  background: #3d2c20;
  border-color: #9e7442;
  color: #ffe09e;
}

.stepper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 12px;
  color: #b5d2ca;
}

.step-ctrl {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.step-ctrl button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: #164047;
  border: 1px solid #4d787a;
  color: #fff3d6;
}

.step-ctrl b {
  min-width: 20px;
  text-align: center;
  font-size: 14px;
  color: #ffe49c;
}

.launch-deck {
  display: grid;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.warn-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 9px;
  background: rgba(168, 54, 40, 0.22);
  border: 1px solid rgba(255, 148, 120, 0.45);
  color: #ffd5c7;
  font-size: 12.5px;
}

.warn-row span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.autofix-btn,
.quick-fill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 9px;
  background: #1b4a50;
  border: 1px solid #609494;
  color: #fff2d4;
  font-size: 12.5px;
  font-weight: 700;
}

.launch-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.launch-main {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 16px;
  border-radius: 11px;
  background: linear-gradient(135deg, #f8d68c, #e0a042);
  color: #21170a;
  font-size: 14.5px;
  font-weight: 800;
  border: 1px solid #ffeab8;
  box-shadow: 0 8px 22px rgba(224, 160, 66, 0.3);
}

.sub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
}

.sub-card {
  display: grid;
  gap: 8px;
  padding: 13px 14px;
  border-radius: 13px;
  background: rgba(13, 41, 47, 0.9);
  border: 1px solid #3c6265;
}

.sc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sc-head b {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #ffe299;
  font-size: 14px;
}

.sc-head small {
  float: none;
  color: #9ec0b8;
  font-size: 11.5px;
}

.sub-card p {
  margin: 0;
  font-size: 12.5px;
  color: #cbe0da;
  line-height: 1.45;
}

.cost-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cost-row span {
  padding: 3px 7px;
  border-radius: 7px;
  background: #082026;
  font-size: 11.5px;
  font-weight: 700;
  color: #ffe4a6;
}

.owned-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(53, 184, 124, 0.2);
  color: #94f0c4;
  font-size: 11px;
  font-weight: 700;
}

.act-btn {
  padding: 9px 12px;
  border-radius: 9px;
  background: linear-gradient(135deg, #f3ca7c, #dca042);
  color: #1f170b;
  font-size: 12.5px;
  font-weight: 800;
}

.rank-list {
  display: grid;
  gap: 5px;
  max-height: 180px;
  overflow-y: auto;
}

.rank-row {
  display: flex;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 7px;
  background: #082127;
  font-size: 12.5px;
}

.rank-row b {
  color: #ffe094;
}

.link-title {
  color: #ffe299;
  font-size: 13.5px;
  text-align: left;
  padding: 0;
}

.st-pill {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.1);
}

.st-pill[data-st='won'] {
  background: rgba(53, 184, 124, 0.2);
  color: #96f2c6;
}

.st-pill[data-st='lost'] {
  background: rgba(240, 114, 96, 0.2);
  color: #ffb09e;
}

.war-shell button:disabled {
  opacity: 0.45;
  cursor: default;
}

.t-bon {
  font-style: normal;
  font-size: 11px;
  font-weight: 800;
  color: #8af0c4;
}

.t-pill.map-more {
  border-style: dashed;
  border-color: rgba(244, 200, 117, 0.55);
  color: #ffe299;
}

.march-pill.live {
  background: rgba(22, 66, 70, 0.92);
  border-color: rgba(244, 200, 117, 0.55);
  color: #ffe8ad;
}
</style>


