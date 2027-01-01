<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Trophy, Map as MapIcon, ScrollText, Swords, ShoppingBag, X, Crown, Shield, Check, RefreshCw, Flame, Users, Globe, ArrowRight } from 'lucide-vue-next'
import { REGIONS_7, computeRegionProgress, regionOfProvince, regionDefenseBonusPct } from '../game/regions7'
import { STORE_PACKAGES, platformStoreLabel, triggerNativeLoadPrices, type StoreSku, type Entitlements } from '../game/platformStore'
import { factions, groups, istanbulId } from '../game/realm20'
import { computeGeneralScore } from '../game/scoring76'
import { cloud, sync, fetchOnlineRankingsBoard, fetchAllianceRankings, type AllianceRankingRow } from '../game/cloud22'
import { computeRealmTitles, rivalRegionOwners } from '../game/titles78'
import { L, lang, translateText } from '../game/i18n'

export interface WarLogEntry {
  at: number
  castle: string
  province: string
  kind: 'conquest' | 'siege_loss' | 'defense_win' | 'castle_lost' | 'ambush' | 'naval' | 'diplomacy'
  menSent: number
  menLost: number
  note: string
}

const props = defineProps<{
  s: any
  entitlements: Entitlements
  initialTab?: 'ranks' | 'alliances' | 'regions' | 'history' | 'rivals' | 'shop'
}>()

const emit = defineEmits<{
  close: []
  buy: [sku: StoreSku]
  restore: []
  openAlliance: []
}>()

const tab = ref<'ranks' | 'alliances' | 'regions' | 'history' | 'rivals' | 'shop'>(props.initialTab || 'ranks')
const rankBoard = ref<string>('points') // 'points' | 'provinces' | 'districts' | region.id
const historyFilter = ref<'all' | 'conquest' | 'defense' | 'loss'>('all')
const onlineRows = ref<any[]>([])
const onlineMe = ref<any | null>(null)
const onlineTotal = ref(0)
const serverNowRef = ref(Date.now())
const loadingOnline = ref(false)
const onlineLoaded = ref(false)
const allianceRows = ref<AllianceRankingRow[]>([])
const allianceTotal = ref(0)
const loadingAlliances = ref(false)
const syncingNow = ref(false)
const syncMsg = ref('')
const isListedOnline = computed(() => Boolean(cloud.uid && onlineMe.value && onlineMe.value.uid === cloud.uid))

async function syncAndRefreshRankings() {
  if (syncingNow.value) return
  syncingNow.value = true
  syncMsg.value = ''
  try {
    await sync()
    await refreshRankings()
    if (onlineMe.value?.uid === cloud.uid) {
      syncMsg.value = L('Sıran dünya listesine eklendi!', 'Your rank is now live on the global leaderboard!')
    } else {
      syncMsg.value = L('Kayıt eşitlendi. Birazdan yenileyip sıranı görebilirsin.', 'Save synced. Refresh shortly to view your rank.')
    }
  } catch (e) {
    syncMsg.value = (e as Error).message || L('Bağlantını kontrol edip tekrar dene.', 'Check your connection and try again.')
  } finally {
    syncingNow.value = false
  }
}
const localizedPrices = ref<Record<string, string>>({})

function handleNativePrices(event: Event) {
  let detail = (event as CustomEvent).detail
  try{if(typeof detail==='string')detail=JSON.parse(detail)}catch{return}
  if (detail && detail.prices && typeof detail.prices === 'object') {
    localizedPrices.value = { ...localizedPrices.value, ...detail.prices }
  }
}

const regionProgress = computed(() => computeRegionProgress(props.s.crowned || []))
const totalRegionDef = computed(() => regionDefenseBonusPct(props.s.crowned || []))

const districtToProv = new Map<number, number>()
for (const g of groups) {
  for (const id of g.ids) districtToProv.set(id, g.id)
}

function countByRegion(ownedIds: number[], regionId: string): number {
  let count = 0
  for (const id of ownedIds) {
    const pid = districtToProv.get(id)
    if (pid && regionOfProvince(pid).id === regionId) count++
  }
  return count
}

function countCrownedProvs(ownedIds: number[]): number {
  const set = new Set(ownedIds)
  let c = 0
  for (const g of groups) {
    if (g.ids.length && g.ids.every((id) => set.has(id))) c++
  }
  return c
}

const myGeneralScore = computed(() => computeGeneralScore(props.s))
const myTitles = computed(() => computeRealmTitles(props.s.owned || [], props.s.crowned || []))
const botRegions = computed(() => rivalRegionOwners(props.s.world?.lands || [], factions))
const botSort = ref<'score' | 'provinces' | 'districts' | 'regions'>('score')

function fmtLastSeen(lastSeen: number, online: boolean): string {
  if (online) return L('Çevrimiçi', 'Online')
  if (!lastSeen) return L('Çevrimdışı', 'Offline')
  const mins = Math.max(1, Math.floor((serverNowRef.value - lastSeen) / 60000))
  if (mins < 60) return L(`${mins} dk önce`, `${mins}m ago`)
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return L(`${hrs} sa önce`, `${hrs}h ago`)
  return L(`${Math.floor(hrs / 24)} g önce`, `${Math.floor(hrs / 24)}d ago`)
}

function mapCloudRow(r: any, fallbackRank: number, isMe = false) {
  const dist = Number(r.districts ?? r.castles) || 0
  const prov = Number(r.provinces) || 0
  const lastSeen = Number(r.lastSeen ?? r.updated) || 0
  const isOnline = typeof r.online === 'boolean' ? r.online : (lastSeen > 0 && serverNowRef.value - lastSeen < 120000)
  const rawRank = dist >= 973 ? '👑 Fatih' : dist >= 600 ? 'Serdar-ı Ekrem' : dist >= 80 ? 'Vezir' : dist >= 35 ? 'Beylerbeyi' : dist >= 15 ? 'Uç Beyi' : dist >= 7 ? 'Sancak Beyi' : dist >= 3 ? 'Bölükbaşı' : 'Nefer'
  const cloudRank = translateText(rawRank)
  const daysSinceJoin = Math.max(1, Number(r.daysSinceJoin) || (Number(r.startedAt) > 0 ? Math.floor((Math.max(serverNowRef.value, Number(r.startedAt)) - Number(r.startedAt)) / 86400000) + 1 : 1))
  const loginDays = Math.max(1, Number(r.loginDays) || 1)
  const daysToIstanbul = Math.max(0, Number(r.daysToIstanbul) || 0)
  return {
    uid: r.uid || '',
    rank: Number(r.rank) || fallbackRank,
    name: r.hanlik || r.name,
    isMe,
    online: isMe || isOnline,
    lastSeen,
    daysSinceJoin,
    loginDays,
    daysToIstanbul,
    tag: isMe ? L('Sen · Çevrimiçi', 'You · Online') : fmtLastSeen(lastSeen, isOnline),
    titleBadge: (r.istanbul || prov >= 81) ? '👑 ' + L('İstanbul Fatihi', 'Conqueror of İstanbul') : cloudRank,
    badges: [cloudRank],
    points: Number(r.points ?? r.score) || 0,
    provinces: prov,
    districts: dist,
    regionCounts: r.regions && typeof r.regions === 'object' ? r.regions : {},
  }
}

function compareRankRows(a: any, b: any) {
  if (rankBoard.value === 'points') return b.points - a.points || b.provinces - a.provinces || b.districts - a.districts
  if (rankBoard.value === 'provinces') return b.provinces - a.provinces || b.districts - a.districts
  if (rankBoard.value === 'districts') return b.districts - a.districts || b.points - a.points
  const ra = Number(a.regionCounts?.[rankBoard.value] || 0)
  const rb = Number(b.regionCounts?.[rankBoard.value] || 0)
  return rb - ra || b.districts - a.districts
}

const myRankEntry = computed(() => {
  const myOwned: number[] = props.s.owned || []
  const myUid = cloud.uid || ''
  const myName = props.s.hanlik || cloud.user || L('Hanlığım', 'My Khanate')
  const myStart = Number(props.s.startedAt) || serverNowRef.value
  const myDaysSinceJoin = Math.max(1, Math.floor((Math.max(serverNowRef.value, myStart) - myStart) / 86400000) + 1)
  const myLoginDays = Math.max(1, Number(props.s.loginDays) || Number(props.s.chain) || 1)
  const myIstAt = Number(props.s.istanbulConqueredAt) || 0
  const myDaysToIst = myIstAt > 0 && myStart > 0 ? Math.max(1, Math.floor((Math.max(myIstAt, myStart) - myStart) / 86400000) + 1) : 0
  return {
    uid: myUid,
    rank: Number(onlineMe.value?.rank) || 0,
    name: myName,
    isMe: true,
    online: true,
    lastSeen: serverNowRef.value,
    daysSinceJoin: myDaysSinceJoin,
    loginDays: myLoginDays,
    daysToIstanbul: myDaysToIst,
    tag: L('Sen · Çevrimiçi', 'You · Online'),
    titleBadge: myTitles.value.shortTag,
    badges: myTitles.value.badges,
    points: myGeneralScore.value,
    provinces: (props.s.crowned || []).length,
    districts: myOwned.length,
    regionCounts: Object.fromEntries(REGIONS_7.map((r) => [r.id, countByRegion(myOwned, r.id)])),
  }
})

// ONLINE REAL PLAYERS LEADERBOARD ONLY — Top 100 + Player's Own Exact Global Rank!
const listedHere=computed(()=>isListedOnline.value||!!cloud.uid&&onlineRows.value.some(r=>r.uid===cloud.uid))
const onlineBoardView = computed(() => {
  const myUid = cloud.uid || ''
  const mine = myRankEntry.value
  const cloudEntries = onlineRows.value
    .filter((r) => r && r.name)
    .map((r, idx) => {
      const isMe = Boolean((myUid && r.uid === myUid) || (!myUid && r.name === mine.name))
      return isMe ? { ...mine, rank: Number(r.rank) || idx + 1 } : mapCloudRow(r, idx + 1, false)
    })

  const meInsideTop = cloudEntries.some((r) => r.isMe)
  const combined = meInsideTop ? cloudEntries : [...cloudEntries, mine]
  const sorted = combined.sort(compareRankRows).map((row, idx) => ({
    ...row,
    displayRank: rankBoard.value === 'points' && row.rank > 0 ? row.rank : idx + 1,
  }))

  const top = sorted.slice(0, 100)
  const myInTop = top.some((r) => r.isMe)
  let pinnedMe: any = null
  if (!myInTop) {
    const exactRank = Number(onlineMe.value?.rank) || 0
    const myComputed = sorted.find((r) => r.isMe) || mine
    pinnedMe = {
      ...myComputed,
      displayRank: rankBoard.value === 'points' && exactRank > 0 ? exactRank : sorted.findIndex((r) => r.isMe) + 1 || onlineTotal.value + 1,
      outsideTop: true,
    }
  }
  const myDisplayRank = (top.find((r) => r.isMe)?.displayRank) || pinnedMe?.displayRank || 1
  return { top, pinnedMe, myDisplayRank }
})

// SEPARATE BOT KINGDOMS STATUS LIST (with full real game titles: Rank, Region Conqueror & Istanbul Fatih!)
const BOT_SHAPES = ['◆', '⬡', '●', '★']
const botKingdomRows = computed(() =>
  factions
    .map((f, idx) => {
      const land: number[] = props.s.world?.lands?.[idx] || []
      const profile = computeRealmTitles(land)
      const hasIst = profile.isIstanbulFatih
      const score = land.length * 30 + profile.provinces * 250 + profile.regionCount * 900 + (hasIst ? 1200 : 0)
      return {
        idx,
        name: f.name + ' ' + L('Beyliği', 'Beylik'),
        color: f.color,
        shape: BOT_SHAPES[idx] || '◆',
        districts: land.length,
        provinces: profile.provinces,
        regions: profile.regionCount,
        hasIst,
        profile,
        score,
        eliminated: land.length === 0,
      }
    })
    .sort((a, b) => {
      if (botSort.value === 'provinces') return b.provinces - a.provinces || b.districts - a.districts
      if (botSort.value === 'districts') return b.districts - a.districts || b.score - a.score
      if (botSort.value === 'regions') return b.regions - a.regions || b.provinces - a.provinces || b.districts - a.districts
      return b.score - a.score || b.districts - a.districts
    })
)

const filteredHistory = computed<WarLogEntry[]>(() => {
  const list: WarLogEntry[] = Array.isArray(props.s.warHistory) ? props.s.warHistory : []
  if (historyFilter.value === 'all') return list
  if (historyFilter.value === 'conquest') return list.filter((x) => x.kind === 'conquest' || x.kind === 'naval' || x.kind === 'diplomacy')
  if (historyFilter.value === 'defense') return list.filter((x) => x.kind === 'defense_win')
  return list.filter((x) => x.kind === 'siege_loss' || x.kind === 'castle_lost' || x.kind === 'ambush')
})

const kindBadge = computed<Record<WarLogEntry['kind'], { label: string; cls: string }>>(() => ({
  conquest: { label: L('Fetih', 'Conquest'), cls: 'ok' },
  diplomacy: { label: L('Elçi Teslimi', 'Envoy Surrender'), cls: 'mint' },
  naval: { label: L('Deniz Zaferi', 'Naval Victory'), cls: 'sky' },
  defense_win: { label: L('Savunma', 'Defense'), cls: 'mint' },
  siege_loss: { label: L('Yenilgi', 'Defeat'), cls: 'bad' },
  castle_lost: { label: L('Kale Kaybı', 'Castle Lost'), cls: 'bad' },
  ambush: { label: L('Pusu!', 'Ambush!'), cls: 'warn' },
}))

function fmtDate(ms: number) {
  try {
    return new Date(ms).toLocaleString(lang.value === 'en' ? 'en-US' : 'tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

async function refreshRankings() {
  loadingOnline.value = true
  try {
    const board = await fetchOnlineRankingsBoard(cloud.uid, rankBoard.value)
    onlineRows.value = board.rows
    onlineMe.value = board.me
    onlineTotal.value = board.total
    if (board.now) serverNowRef.value = board.now
    onlineLoaded.value = true
  } finally {
    loadingOnline.value = false
  }
}
watch(rankBoard, () => {
  void refreshRankings()
})

async function refreshAllianceRankings() {
  loadingAlliances.value = true
  try {
    const res = await fetchAllianceRankings()
    allianceRows.value = res.rows
    allianceTotal.value = res.total
  } finally {
    loadingAlliances.value = false
  }
}

onMounted(() => {
  window.addEventListener('akin-purchase-prices', handleNativePrices)
  triggerNativeLoadPrices()
  void refreshRankings()
  void refreshAllianceRankings()
})

onUnmounted(() => {
  window.removeEventListener('akin-purchase-prices', handleNativePrices)
})
</script>

<template>
<div class="hub-back" @click.self="emit('close')">
  <div class="hub-win" role="dialog" aria-label="Meydan ve Sıralamalar">
    <div class="hub-head">
      <h3><Trophy :size="18"/> {{ L('Meydan', 'Arena') }}</h3>
      <button type="button" class="hub-x" @click="emit('close')"><X :size="17"/></button>
    </div>

    <div class="hub-tabs">
      <button :class="{ on: tab === 'ranks' }" @click="tab = 'ranks'"><Users :size="14"/> {{ L('Komutanlar', 'Commanders') }}</button>
      <button :class="{ on: tab === 'alliances' }" @click="tab = 'alliances'; if (!allianceRows.length) refreshAllianceRankings()"><Shield :size="14"/> {{ L('İttifaklar', 'Alliances') }}</button>
      <button :class="{ on: tab === 'rivals' }" @click="tab = 'rivals'"><Flame :size="14"/> {{ L('Rakip Beylikler', 'Rival Beyliks') }}</button>
      <button :class="{ on: tab === 'regions' }" @click="tab = 'regions'"><MapIcon :size="14"/> {{ L('7 Bölge', '7 Regions') }}</button>
      <button :class="{ on: tab === 'history' }" @click="tab = 'history'"><ScrollText :size="14"/> {{ L('Savaş Kayıtları', 'War History') }}</button>
      <button :class="{ on: tab === 'shop' }" @click="tab = 'shop'"><ShoppingBag :size="14"/> {{ L('Mağaza', 'Store') }}</button>
    </div>

    <!-- TAB 1: REAL ONLINE PLAYERS LEADERBOARD (NO BOTS MIXED IN!) -->
    <div v-if="tab === 'ranks'" class="hub-body">
      <div class="rank-top-bar">
        <div class="rank-chips">
          <button :class="{ on: rankBoard === 'points' }" @click="rankBoard = 'points'">{{ L('Genel Puan', 'Score') }}</button>
          <button :class="{ on: rankBoard === 'provinces' }" @click="rankBoard = 'provinces'">{{ L('İl Fethi', 'Provinces') }}</button>
          <button :class="{ on: rankBoard === 'districts' }" @click="rankBoard = 'districts'">{{ L('Kale Sayısı', 'Castles') }}</button>
          <select class="region-board" :class="{chosen:REGIONS_7.some(r=>r.id===rankBoard)}" :value="REGIONS_7.some(r=>r.id===rankBoard)?rankBoard:''" @change="rankBoard=($event.target as HTMLSelectElement).value" :aria-label="L('Bölge sıralaması','Regional ranking')">
            <option value="" disabled>{{L('Bölge seç','By region')}}</option>
            <option v-for="reg in REGIONS_7" :key="reg.id" :value="reg.id">{{translateText(reg.name)}}</option>
          </select>
        </div>
        <button type="button" class="restore-btn" :disabled="loadingOnline" @click="refreshRankings">
          <RefreshCw :size="13"/> {{ loadingOnline ? L('Yükleniyor…', 'Loading…') : L('Yenile', 'Refresh') }}
        </button>
      </div>
      <div class="score-bar-info">
        <div class="arena-summary">
          <b><Trophy :size="15"/> {{rankBoard==='points'?L('Genel puan','Total points'):rankBoard==='provinces'?L('Fethedilen iller','Provinces conquered'):rankBoard==='districts'?L('Fethedilen kaleler','Captured castles'):translateText(REGIONS_7.find(r=>r.id===rankBoard)?.name||'')}}</b>
          <span>{{listedHere?L('Listede','In list')+' #'+onlineBoardView.myDisplayRank:L('Yerel profil','Local profile')}}</span>
          <strong>{{rankBoard==='points'?myGeneralScore.toLocaleString(lang==='en'?'en-US':'tr-TR'):rankBoard==='provinces'?myRankEntry.provinces+'/81':rankBoard==='districts'?myRankEntry.districts+'/973':(myRankEntry.regionCounts[rankBoard]||0)+L(' kale',' castles')}}</strong>
        </div>
      </div>
      <!-- Clear, actionable guidance banner when player is not yet listed in the global leaderboard -->
      <div v-if="!cloud.user" class="rank-cta-banner">
        <div class="rank-cta-text">
          <Globe :size="18" class="rank-cta-icon"/>
          <div>
            <b>{{ L('Dünya sıralamasında görünmek için ücretsiz Komutan Profili aç!', 'Create a free Commander Profile to join the Global Leaderboard!') }}</b>
            <small>{{ L('İttifak kurman veya bir ittifaka katılman şart değil. İttifak Merkezi’nden 10 saniyede profilini açıp buraya döndüğünde gerçek dünya sıranı görürsün.', 'Joining an alliance is optional. Create your profile in the Alliance Center in 10 seconds, then return here to see your live global rank.') }}</small>
          </div>
        </div>
        <button type="button" class="rank-cta-btn" @click="emit('openAlliance')">
          {{ L('İttifak Merkezi · Profil Aç', 'Alliance Center · Join') }} <ArrowRight :size="14"/>
        </button>
      </div>
      <div v-else-if="onlineLoaded && !isListedOnline" class="rank-cta-banner sync-mode">
        <div class="rank-cta-text">
          <RefreshCw :size="17" class="rank-cta-icon"/>
          <div>
            <b>{{ L(`Profilin hazır (${cloud.user}) — kaydını dünya sırasına gönder!`, `Profile ready (${cloud.user}) — sync to appear on the leaderboard!`) }}</b>
            <small>{{ syncMsg || L('Bulut kaydını eşitlediğinde diğer tüm oyuncularla birlikte listede görünürsün.', 'Once synced, your score appears live alongside all players worldwide.') }}</small>
          </div>
        </div>
        <button type="button" class="rank-cta-btn" :disabled="syncingNow" @click="syncAndRefreshRankings">
          <RefreshCw :size="13"/> {{ syncingNow ? L('Eşitleniyor…', 'Syncing…') : L('Eşitle ve Sıramı Gör', 'Sync & Show Rank') }}
        </button>
      </div>
      <div v-else-if="syncMsg" class="rank-cta-done">{{ syncMsg }}</div>
      <div class="rank-table">
        <div v-for="(r, idx) in onlineBoardView.top" :key="(r.uid || r.name) + '_' + idx" class="rank-row" :class="{ me: r.isMe }">
          <span class="pos">{{r.isMe&&!listedHere?'—':'#'+r.displayRank}}</span>
          <div class="r-name">
            <b>{{ r.name }} <span class="title-pill">{{ r.titleBadge }}</span></b>
            <small class="status-tag">
              <i class="s-dot" :class="r.online&&(!r.isMe||listedHere) ? 'on' : 'off'"/> {{r.isMe&&!listedHere?L('Yerel profil','Local profile'):r.tag}}
              <span class="tenure-pill">· {{ L(`${r.daysSinceJoin}. gün`, `Day ${r.daysSinceJoin}`) }} · {{ L(`${r.loginDays} giriş`, `${r.loginDays}d in`) }}</span>
              <span v-if="r.daysToIstanbul > 0" class="ist-day-pill">👑 {{ L(`${r.daysToIstanbul}g fethetti`, `${r.daysToIstanbul}d win`) }}</span>
            </small>
          </div>
          <span class="r-stat">{{ r.provinces }} {{ L('İl', 'Prov.') }}</span>
          <span class="r-stat">{{ r.districts }} {{ L('Kale', 'Castles') }}</span>
          <strong class="r-pts">
            {{ rankBoard === 'points' ? r.points.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR') + ' ' + L('Puan', 'Pts') : rankBoard === 'provinces' ? r.provinces + '/81 ' + L('İl', 'Prov.') : rankBoard === 'districts' ? r.districts + '/973' : (r.regionCounts?.[rankBoard] || 0) + ' ' + L('Kale', 'Castles') }}
          </strong>
        </div>
        <template v-if="onlineBoardView.pinnedMe">
          <div class="rank-sep">⋯ {{ L('İlk 100 dışındaki sıran', 'Your rank outside Top 100') }} ⋯</div>
          <div class="rank-row me pinned">
            <span class="pos">{{listedHere?'#'+onlineBoardView.pinnedMe.displayRank:'—'}}</span>
            <div class="r-name">
              <b>{{ onlineBoardView.pinnedMe.name }} <span class="title-pill">{{ onlineBoardView.pinnedMe.titleBadge }}</span></b>
              <small class="status-tag">
                <i class="s-dot" :class="onlineBoardView.pinnedMe.online ? 'on' : 'off'"/> {{ onlineBoardView.pinnedMe.tag }}
                <span class="tenure-pill">· {{ L(`${onlineBoardView.pinnedMe.daysSinceJoin}. gün`, `Day ${onlineBoardView.pinnedMe.daysSinceJoin}`) }} · {{ L(`${onlineBoardView.pinnedMe.loginDays} giriş`, `${onlineBoardView.pinnedMe.loginDays}d in`) }}</span>
                <span v-if="onlineBoardView.pinnedMe.daysToIstanbul > 0" class="ist-day-pill">👑 {{ L(`${onlineBoardView.pinnedMe.daysToIstanbul}g fethetti`, `${onlineBoardView.pinnedMe.daysToIstanbul}d win`) }}</span>
              </small>
            </div>
            <span class="r-stat">{{ onlineBoardView.pinnedMe.provinces }} {{ L('İl', 'Prov.') }}</span>
            <span class="r-stat">{{ onlineBoardView.pinnedMe.districts }} {{ L('Kale', 'Castles') }}</span>
            <strong class="r-pts">
              {{ rankBoard === 'points' ? onlineBoardView.pinnedMe.points.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR') + ' ' + L('Puan', 'Pts') : rankBoard === 'provinces' ? onlineBoardView.pinnedMe.provinces + '/81 ' + L('İl', 'Prov.') : rankBoard === 'districts' ? onlineBoardView.pinnedMe.districts + '/973' : (onlineBoardView.pinnedMe.regionCounts?.[rankBoard] || 0) + ' ' + L('Kale', 'Castles') }}
            </strong>
          </div>
        </template>
      </div>
    </div>

    <!-- TAB 1B: ALLIANCE LEADERBOARD -->
    <div v-else-if="tab === 'alliances'" class="hub-body">
      <div class="rank-top-bar">
        <span class="score-bar-info"><Shield :size="13"/> <b>{{ L(`Toplam ${allianceTotal} ittifak`, `${allianceTotal} alliances total`) }}</b> · {{ L('Üyelerin toplam puanı ve hisar seviyesine göre sıralanır', 'Ranked by combined member score and fortress level') }}</span>
        <button type="button" class="restore-btn" :disabled="loadingAlliances" @click="refreshAllianceRankings">
          <RefreshCw :size="13"/> {{ loadingAlliances ? L('Yükleniyor…', 'Loading…') : L('Yenile', 'Refresh') }}
        </button>
      </div>
      <div class="rank-table">
        <div v-for="ar in allianceRows" :key="ar.id" class="rank-row" :class="{ me: cloud.team && ar.id === cloud.team }">
          <span class="pos">#{{ ar.rank }}</span>
          <div class="r-name">
            <b>{{ ar.name }} <span class="title-pill">{{ L('Hisar Sv.', 'Hall Lv.') }}{{ ar.hall }}</span></b>
            <small>{{ ar.memberCount }}/30 {{ L('üye', 'members') }} · {{ L('Bağış', 'Fund') }}: {{ ar.fund }}/12</small>
          </div>
          <span class="r-stat">{{ ar.totalProvinces }} {{ L('İl', 'Prov.') }}</span>
          <span class="r-stat">{{ ar.totalCastles }} {{ L('Kale', 'Castles') }}</span>
          <strong class="r-pts">{{ ar.totalPoints.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR') }} {{ L('Puan', 'Pts') }}</strong>
        </div>
        <div v-if="!allianceRows.length && !loadingAlliances" class="rank-cta-banner">
          <div class="rank-cta-text">
            <Shield :size="18" class="rank-cta-icon"/>
            <div>
              <b>{{ L('Henüz sıralamaya giren ittifak yok', 'No alliances ranked yet') }}</b>
              <small>{{ L('İttifak Merkezi’nden ilk ittifakı kurup arkadaşlarınla zirveye çıkabilirsin.', 'Create an alliance in the Alliance Center to climb the rankings together.') }}</small>
            </div>
          </div>
          <button type="button" class="rank-cta-btn" @click="emit('openAlliance')">
            {{ L('İttifak Merkezi', 'Alliance Center') }} <ArrowRight :size="14"/>
          </button>
        </div>
      </div>
    </div>

    <!-- TAB 2: SEPARATE BOT KINGDOMS LIST WITH FULL EARNED GAME TITLES -->
    <div v-else-if="tab === 'rivals'" class="hub-body">
      <div class="rank-top-bar">
        <div class="rank-chips">
          <button :class="{ on: botSort === 'score' }" @click="botSort = 'score'">{{ L('Genel Puan', 'Score') }}</button>
          <button :class="{ on: botSort === 'provinces' }" @click="botSort = 'provinces'">{{ L('İl Fethi', 'Provinces') }}</button>
          <button :class="{ on: botSort === 'districts' }" @click="botSort = 'districts'">{{ L('Kale Sayısı', 'Castles') }}</button>
          <button :class="{ on: botSort === 'regions' }" @click="botSort = 'regions'">{{ L('Bölge Sayısı', 'Regions') }}</button>
        </div>
      </div>
      <div class="rival-bars-list">
        <article v-for="(b, rankIdx) in botKingdomRows" :key="b.name" class="rival-bar-row" :class="{ dead: b.eliminated, fatih: b.hasIst }">
          <div class="rbr-top">
            <span class="bot-pos">#{{ rankIdx + 1 }}</span>
            <span class="bot-shape" :style="{ color: b.color }">{{ b.shape }}</span>
            <b :style="{ color: b.color }">{{ b.name }}</b>
            <div class="bot-badges" v-if="b.profile.badges.length">
              <span
                v-for="badge in b.profile.badges.slice(0, 2)"
                :key="badge"
                class="title-pill"
                :class="{ crown: badge.includes('İstanbul') || badge.includes('Conqueror of İstanbul'), reg: (badge.endsWith('Fatihi') || badge.endsWith('Conqueror')) && !badge.includes('İstanbul') }"
              >{{ (badge.includes('İstanbul Fatihi') || badge.includes('Conqueror of İstanbul')) ? '👑 ' : '' }}{{ badge }}</span>
            </div>
            <strong class="bot-pts">{{ b.score.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR') }} {{ L('Puan', 'Pts') }}</strong>
          </div>
          <div class="rbr-track">
            <i :style="{ width: Math.max(b.eliminated ? 0 : 2, Math.round(100 * (botSort === 'provinces' ? b.provinces / 81 : botSort === 'districts' ? b.districts / 973 : botSort === 'regions' ? b.regions / 7 : b.score / Math.max(1, botKingdomRows[0]?.score || 1)))) + '%', background: b.color }"/>
          </div>
          <div class="rbr-meta">
            <span>{{ b.districts }} {{ L('kale', 'castles') }} · {{ b.provinces }} {{ L('tam il', 'prov.') }} · {{ b.regions }}/7 {{ L('bölge', 'reg.') }}</span>
            <small>{{ b.eliminated ? L('✓ Fethedildi', '✓ Conquered') : b.hasIst ? L('👑 İstanbul’da', '👑 Holds İstanbul') : L('Aktif', 'Active') }}</small>
          </div>
        </article>
      </div>
      <div class="log-box" v-if="(s.world?.log || []).length">
        <h4>{{ L('Son Cephe Raporları', 'Latest Front Reports') }}</h4>
        <small v-for="(line, i) in s.world.log" :key="i">• {{ translateText(line) }}</small>
      </div>
    </div>

    <!-- TAB 3: 7 GEOGRAPHICAL REGIONS -->
    <div v-else-if="tab === 'regions'" class="hub-body">
      <div class="reg-summary">
        <Shield :size="16"/>
        <span>{{ L('Bölgelerdeki tüm illeri fethederek Bölge Fatihi unvanı ve kalıcı savunma desteği kazan!', 'Conquer every province in a region to claim its Regional Conqueror title and permanent defense bonus!') }} <b v-if="totalRegionDef > 0">({{ regionProgress.filter(x => x.completed).length }}/7 {{ L('Bölge Tamamlandı', 'Regions Completed') }})</b></span>
      </div>
      <div class="reg-grid">
        <article v-for="rp in regionProgress" :key="rp.region.id" class="reg-card" :class="{ done: rp.completed }">
          <div class="reg-top">
            <b :style="{ color: rp.region.color }">{{ translateText(rp.region.name) }}</b>
            <span class="reg-cnt">{{ rp.crowned }}/{{ rp.total }} {{ L('il', 'prov.') }}</span>
          </div>
          <div class="reg-bar"><i :style="{ width: rp.pct + '%', background: rp.region.color }"/></div>
          <div class="reg-foot">
            <small v-if="rp.completed">★ {{ translateText(rp.region.title) }} {{ L('Kazanıldı!', 'Earned!') }}</small>
            <small v-else-if="botRegions[rp.region.id]" :style="{ color: botRegions[rp.region.id].color }">
              ⚠ {{ botRegions[rp.region.id].name }} · {{ botRegions[rp.region.id].title }}
            </small>
            <small v-else>{{ L('Unvan:', 'Title:') }} {{ translateText(rp.region.title) }}</small>
            <span class="reg-bonus">{{ rp.completed ? L('Savunma Aktif ✓', 'Defense Active ✓') : L('Ödül + Savunma', 'Reward + Def.') }}</span>
          </div>
        </article>
      </div>
    </div>

    <!-- TAB 4: BATTLE & CONQUEST HISTORY LOG -->
    <div v-else-if="tab === 'history'" class="hub-body">
      <div class="rank-chips">
        <button :class="{ on: historyFilter === 'all' }" @click="historyFilter = 'all'">{{ L('Tümü', 'All') }} ({{ (s.warHistory || []).length }})</button>
        <button :class="{ on: historyFilter === 'conquest' }" @click="historyFilter = 'conquest'">{{ L('Fetihler', 'Conquests') }}</button>
        <button :class="{ on: historyFilter === 'defense' }" @click="historyFilter = 'defense'">{{ L('Savunmalar', 'Defenses') }}</button>
        <button :class="{ on: historyFilter === 'loss' }" @click="historyFilter = 'loss'">{{ L('Kayıplar & Pusular', 'Losses & Ambushes') }}</button>
      </div>
      <div v-if="!filteredHistory.length" class="empty-note">{{ L('Henüz kaydedilmiş bir sefer veya savunma yok. İlk kuşatmana çık!', 'No recorded campaigns or defenses yet. Launch your first siege!') }}</div>
      <div v-else class="hist-list">
        <div v-for="(h, i) in filteredHistory" :key="h.at + '_' + i" class="hist-row">
          <span class="h-badge" :class="kindBadge[h.kind]?.cls || 'ok'">{{ kindBadge[h.kind]?.label || L('Savaş', 'Battle') }}</span>
          <div class="h-main">
            <b data-no-i18n>{{ h.castle }} <small v-if="h.province">({{ h.province }})</small></b>
            <p>{{ translateText(h.note) }}</p>
          </div>
          <div class="h-meta">
            <span>{{ fmtDate(h.at) }}</span>
            <small v-if="h.menLost > 0">−{{ h.menLost.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR') }} {{ L('nefer', 'troops') }}</small>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 5: CROSS-PLATFORM PERMANENT STORE PACKAGES -->
    <div v-else class="hub-body">
      <div class="shop-top">
        <span><Crown :size="15"/> <b>{{ translateText(platformStoreLabel()) }}</b> · {{ L('Tek seferlik kalıcı paketler', 'One-time permanent unlocks') }}</span>
        <button type="button" class="restore-btn" @click="emit('restore')"><RefreshCw :size="13"/> {{ L('Satın Alımları Geri Yükle', 'Restore Purchases') }}</button>
      </div>
      <div class="shop-grid">
        <article v-for="pkg in STORE_PACKAGES" :key="pkg.sku" class="pkg-card" :class="{ owned: entitlements[pkg.key] }">
          <span class="pkg-badge">{{ translateText(pkg.badge) }}</span>
          <h4>{{ translateText(pkg.title) }}</h4>
          <small class="pkg-sub">{{ translateText(pkg.subtitle) }}</small>
          <p>{{ translateText(pkg.desc) }}</p>
          <button v-if="entitlements[pkg.key]" type="button" class="pkg-btn done" disabled><Check :size="15"/> {{ L('Etkinleştirildi', 'Activated') }}</button>
          <button v-else type="button" class="pkg-btn buy" @click="emit('buy', pkg.sku)">{{ L('Satın Al', 'Buy') }} · {{ localizedPrices[pkg.sku] || pkg.priceUsd }}</button>
        </article>
      </div>
    </div>
  </div>
</div>
</template>

<style scoped>
.hub-back{position:fixed;inset:0;z-index:85;display:grid;place-items:center;padding:max(8px,var(--inset-top)) max(10px,var(--inset-right)) max(8px,var(--inset-bottom)) max(10px,var(--inset-left));background:rgba(4,14,19,.86)}
.hub-win{width:min(calc(860px * var(--ui-scale)),100%);height:min(calc(500px * var(--ui-scale)),calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 18px));display:flex;flex-direction:column;gap:8px;padding:12px 14px;background:linear-gradient(155deg,#10303a,#071a22);border:1px solid #d2aa68;border-radius:14px;color:#edf5f2}
.hub-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}
.hub-head h3{margin:0;display:flex;align-items:center;gap:7px;font:700 var(--fs-md) var(--font-display);color:#ffe4a6}
.hub-x{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#ffe7b2}
.hub-tabs{display:flex;gap:5px;flex-wrap:wrap;flex-shrink:0}
.hub-tabs button{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:9px;background:#102b36;border:1px solid #355d69;color:#cbe0db;font-size:var(--fs-xs);font-weight:700}
.hub-tabs button.on{background:linear-gradient(145deg,#ebc071,#c08537);color:#201106;border-color:#ffe3a6}
.hub-body{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding-right:2px}
.rank-top-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rank-chips{display:flex;gap:5px;flex-wrap:wrap;flex:1}
.rank-chips button{padding:4px 8px;border-radius:999px;background:#0b232d;border:1px solid #2e5662;color:#b9d4cf;font-size:var(--fs-2xs);font-weight:700}
.rank-chips button.on{background:#1f5e56;border-color:#74ebc2;color:#e6fff6}
.score-bar-info{padding:6px 10px;border-radius:9px;background:rgba(244,200,117,.12);border:1px solid rgba(244,200,117,.35);font-size:var(--fs-2xs);color:#f7e4bc}
.score-bar-info span{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rank-cta-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 11px;border-radius:11px;background:linear-gradient(135deg,rgba(28,82,92,.72),rgba(14,48,56,.88));border:1px solid rgba(242,196,104,.58)}
.rank-cta-banner.sync-mode{background:linear-gradient(135deg,rgba(20,76,72,.78),rgba(12,44,46,.9));border-color:rgba(116,240,196,.55)}
.rank-cta-text{display:flex;align-items:flex-start;gap:8px;flex:1;min-width:220px}
.rank-cta-icon{color:#ffe08a;flex-shrink:0;margin-top:2px}
.rank-cta-text b{display:block;font-size:var(--fs-xs);color:#ffeab0;line-height:1.25}
.rank-cta-text small{display:block;font-size:var(--fs-2xs);color:#c7e2de;line-height:1.32;margin-top:2px}
.rank-cta-btn{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:9px;background:linear-gradient(145deg,#ecc274,#c48838);border:1px solid #ffe4a6;color:#201106;font-size:var(--fs-xs);font-weight:900;white-space:nowrap;cursor:pointer}
.rank-cta-btn:disabled{opacity:.6;cursor:default}
.rank-cta-done{padding:6px 10px;border-radius:9px;background:rgba(32,96,86,.4);border:1px solid #74f0c4;color:#d6fff0;font-size:var(--fs-2xs);font-weight:700}
.rank-table{display:grid;gap:5px}
.rank-row{display:grid;grid-template-columns:36px 1fr auto auto auto;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(8,28,36,.86);border:1px solid rgba(114,174,174,.24);font-size:var(--fs-xs)}
.rank-row.me{background:rgba(32,96,86,.45);border-color:#75f0c6}
.rank-row.pinned{position:sticky;bottom:0;z-index:2;box-shadow:0 -4px 16px rgba(4,14,19,.75)}
.rank-sep{text-align:center;font-size:var(--fs-2xs);color:#9cc2be;letter-spacing:.4px;padding:3px 0}
.pos{font-weight:900;color:#ffe094}
.r-name b{display:block;color:#fff3d6}
.r-name small{font-size:var(--fs-2xs);color:#9cc2be}
.status-tag{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}
.tenure-pill{color:#b7d9d4;font-weight:600}
.ist-day-pill{color:#ffe08a;font-weight:800}
.s-dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex-shrink:0}
.s-dot.on{background:#47f0a6;box-shadow:0 0 6px rgba(71,240,166,.75)}
.s-dot.off{background:#6d8588}
.r-stat{color:#cde0dc;font-weight:600}
.r-pts{color:#ffe292;font-weight:800}
.reg-summary{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(27,82,78,.36);border:1px solid rgba(124,234,196,.4);font-size:var(--fs-xs);color:#dcf7ef}
.reg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}
.reg-card{padding:9px 11px;border-radius:11px;background:rgba(7,24,31,.88);border:1px solid rgba(116,170,174,.28);display:grid;gap:6px}
.reg-card.done{border-color:#f2c972;background:rgba(48,74,56,.42)}
.reg-top,.reg-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:var(--fs-xs)}
.reg-cnt{font-weight:800;color:#fff1cc}
.reg-bar{height:7px;border-radius:999px;background:#0a1d24;overflow:hidden}
.reg-bar i{display:block;height:100%}
.reg-bonus{color:#8df0c8;font-weight:700;font-size:var(--fs-2xs)}
.empty-note{padding:24px;text-align:center;color:#9cc0ba;font-size:var(--fs-sm)}
.hist-list{display:grid;gap:6px}
.hist-row{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(7,25,33,.88);border:1px solid rgba(114,174,174,.22)}
.h-badge{padding:3px 8px;border-radius:999px;font-size:var(--fs-2xs);font-weight:800}
.h-badge.ok{background:#1b5a46;color:#9ef5d2}
.h-badge.sky{background:#164b68;color:#a8e9ff}
.h-badge.mint{background:#1f5850;color:#9ef5df}
.h-badge.warn{background:#6e4616;color:#ffe09a}
.h-badge.bad{background:#6a1f23;color:#ffc4ba}
.h-main b{font-size:var(--fs-xs);color:#fff2d2}
.h-main small{color:#a8c9c4;font-weight:500}
.h-main p{margin:2px 0 0;font-size:var(--fs-2xs);color:#c3dbd6}
.h-meta{text-align:right;font-size:var(--fs-2xs);color:#9cc0bc}
.h-meta small{display:block;color:#ffab94;font-weight:700}
.rival-bars-list{display:grid;gap:6px}
.rival-bar-row{padding:7px 10px;border-radius:10px;background:rgba(7,24,32,.9);border:1px solid rgba(130,174,178,.28);display:grid;gap:4px;font-size:var(--fs-xs)}
.rival-bar-row.dead{opacity:.58;border-style:dashed}
.rival-bar-row.fatih{border-color:#ffd77d;box-shadow:0 0 12px rgba(255,215,125,.2)}
.rbr-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rbr-track{height:7px;border-radius:999px;background:#04151a;overflow:hidden}
.rbr-track i{display:block;height:100%;border-radius:999px;transition:width .25s ease}
.rbr-meta{display:flex;align-items:center;justify-content:space-between;font-size:var(--fs-2xs);color:#acc9c5}
.rbr-meta small{font-weight:700;color:#8ef0c8}
.rival-bar-row.dead .rbr-meta small{color:#ffbc99}
.bot-pos{font-weight:900;color:#ffe094;font-size:var(--fs-2xs)}
.bot-shape{font-size:15px;font-weight:900}
.bot-pts{margin-left:auto;color:#ffe292;font-size:var(--fs-2xs)}
.bot-badges{display:flex;flex-wrap:wrap;gap:4px}
.title-pill{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe299;font-size:10px;font-weight:800;vertical-align:middle}
.title-pill.reg{background:rgba(98,236,184,.16);border-color:rgba(98,236,184,.48);color:#9bf7d3}
.title-pill.crown{background:linear-gradient(135deg,#ffe294,#d48e31);border-color:#fff2c2;color:#271404}
.rival-card small{color:#acc9c5;font-size:var(--fs-2xs)}
.log-box{padding:9px 11px;border-radius:10px;background:rgba(6,20,27,.85);border:1px solid rgba(120,164,170,.24);display:grid;gap:3px}
.log-box h4{margin:0 0 3px;font-size:var(--fs-xs);color:#ffe29d}
.log-box small{font-size:var(--fs-2xs);color:#bfd7d2}
.shop-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:var(--fs-xs);color:#d7ebe5}
.shop-top span{display:inline-flex;align-items:center;gap:6px}
.restore-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:8px;background:#133845;border:1px solid #4c7c89;color:#d6f1ec;font-size:var(--fs-2xs);font-weight:700}
.shop-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:8px}
.pkg-card{padding:10px 11px;border-radius:12px;background:linear-gradient(160deg,#123743,#09202a);border:1px solid #59858d;display:flex;flex-direction:column;gap:5px}
.pkg-card.owned{border-color:#74f0c4;background:linear-gradient(160deg,#164940,#0a2626)}
.pkg-badge{align-self:flex-start;padding:2px 7px;border-radius:999px;background:rgba(244,200,117,.18);color:#ffe299;font-size:10px;font-weight:800;letter-spacing:.4px}
.pkg-card h4{margin:0;font-size:var(--fs-sm);color:#fff2ce}
.pkg-sub{color:#8ce8c4;font-weight:700;font-size:var(--fs-2xs)}
.pkg-card p{margin:0;font-size:var(--fs-2xs);color:#c5ddd8;line-height:1.35;flex:1}
.pkg-btn{margin-top:4px;padding:7px 10px;border-radius:9px;font-size:var(--fs-xs);font-weight:800;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.pkg-btn.buy{background:linear-gradient(145deg,#ecc274,#c48838);color:#201106;border:1px solid #ffe4a6}
.pkg-btn.done{background:#184a3d;color:#9cf4d2;border:1px solid #52b895}
@media(max-width:560px){
  .rank-row{grid-template-columns:30px 1fr auto auto;gap:6px}
  .rank-row .r-stat:nth-of-type(3){display:none}
}
.hub-win .hub-tabs{flex-wrap:nowrap;overflow-x:auto;min-width:0;max-width:100%;padding-bottom:3px}
.hub-tabs button{white-space:nowrap;flex-shrink:0}
.hub-win .rank-top-bar{align-items:center;gap:5px}
.rank-chips{min-width:0}
.rank-chips button,.region-board{min-height:32px;flex:1 1 auto;padding:4px 8px;border-radius:8px;font-size:12px}
.region-board{background:#0e2d39;color:#ffdc91;border:1px solid #84744e;max-width:100%}
.region-board.chosen{border-color:#74ebc2;color:#99ffdc}
.arena-summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;color:#c2e4e7}
.arena-summary b{display:flex;align-items:center;gap:6px;color:#ffdc92;font-size:13px;margin-right:auto}
.arena-summary strong{background:#123e3b;color:#93f2cc;border-radius:7px;padding:4px 8px}
.rank-table>.rank-row:nth-child(-n+3) .pos{border-radius:7px;background:#573e1d;color:#ffde8a;text-align:center;padding:5px 0}
.rank-table>.rank-row:nth-child(2) .pos{background:#334754;color:#d6efff}
.rank-table>.rank-row:nth-child(3) .pos{background:#523428;color:#ffba89}
@media(max-width:560px){.rank-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.rank-chips button,.region-board{min-width:0;font-size:11px;padding:3px}}
</style>
