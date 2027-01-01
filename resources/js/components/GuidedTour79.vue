<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ChevronRight, ChevronLeft, X, Sparkles, Compass, Play, CheckCircle2 } from 'lucide-vue-next'
import { L } from '../game/i18n'
import { playSfx } from '../game/fx'

export type TourStepId =
  | 'info'
  | 'castle'
  | 'map'
  | 'envoy'
  | 'quiz'
  | 'siege'
  | 'battle'
  | 'treasury'
  | 'army'
  | 'autotrain'
  | 'keep'
  | 'workers'
  | 'istanbul'

export interface TourStep {
  id: TourStepId
  timeTag: string
  selector: string
  fallbackSelector?: string
  view?: 'castle' | 'map'
  /** If true, the spotlight hole allows direct clicks straight onto the real game button underneath! */
  realClickThrough?: boolean
  titleTr: string
  titleEn: string
  bodyTr: string
  bodyEn: string
  tipTr: string
  tipEn: string
  actionTr?: string
  actionEn?: string
  /** If true, clicking action opens a modal & advances / closes gracefully so the scrim never hides the modal. */
  opensModal?: boolean
}

const props = defineProps<{
  active: boolean
  /** When set, opens as a single focused milestone coach (e.g., 'keep', 'workers', 'autotrain'). */
  focusStepId?: TourStepId | null
  /** True whenever a game modal is open behind the tour (switches tour into non-blocking edge dock mode). */
  modalOpen?: boolean
}>()

const emit = defineEmits<{
  close: [stepId?: TourStepId]
  switchView: [view: 'castle' | 'map']
  doAction: [stepId: TourStepId]
}>()

const steps: TourStep[] = [
  {
    id: 'info',
    timeTag: '0–1 dk',
    selector: '[data-tour="hud-info"]',
    view: 'castle',
    realClickThrough: true,
    titleTr: '1. Bilgi & Kaynak Çubuğu',
    titleEn: '1. Info & Resources Bar',
    bodyTr: 'Üstteki Bilgi butonuna basarak Altın, Buğday, Odun, Taş, Rütbe, Hava Durumu ve Mağaza çubuğunu açıp kapatabilirsin.',
    bodyEn: 'Tap the Info button on the top bar to show or hide Gold, Wheat, Timber, Stone, Rank, Weather, and Store.',
    tipTr: 'Çubuk ekranı ferah tutmak için 30 sn sonra otomatik kapanır; sağa-sola kaydırıp tüm kaynakları görebilirsin.',
    tipEn: 'The bar auto-hides after 30s to keep the screen clean; swipe sideways to view every resource.',
    actionTr: 'Bilgi Çubuğunu Göster',
    actionEn: 'Toggle Info Bar',
  },
  {
    id: 'castle',
    timeTag: '1–2 dk',
    selector: '.canvas-center',
    view: 'castle',
    titleTr: '2. Hanlığın ve Kale Sv. 0',
    titleEn: '2. Your Homeland & Keep Lv. 0',
    bodyTr: 'Başlangıç kalen Sv. 0 olarak kurulur ve il zorluğuna göre ek destek alır. İlk ilini fethedince İç Kale Sv. 0 → 1 açılır.',
    bodyEn: 'Your Keep starts at Lv. 0 with starter bonuses based on province difficulty. Conquering your 1st province unlocks Keep Lv. 0 → 1.',
    tipTr: 'Her 10 İç Kale seviyesinde (10/20/30…) askerler ve gemiler otomatik olarak bir üst kademeye (K1 → K9) yükselir!',
    tipEn: 'Every 10 Inner Keep levels (10/20/30…), troops and ships automatically upgrade to the next tier (K1 → K9)!',
  },
  {
    id: 'map',
    timeTag: '2–3 dk',
    selector: '[data-tour="map"]',
    view: 'castle',
    realClickThrough: true,
    titleTr: '3. Haritayı Aç',
    titleEn: '3. Open the Map',
    bodyTr: 'Soldaki Harita butonuna dokunup Türkiye haritasına geç. Sınır komşuların içi boş üçgenle (△) işaretlidir.',
    bodyEn: 'Tap the Map button on the left dock to open the map of Türkiye. Border castles awaiting an envoy show a hollow triangle (△).',
    tipTr: 'Haritada yakınlaştırıp uzaklaştırabilir, herhangi bir ilçeye dokunarak işlem kartını açabilirsin.',
    tipEn: 'Zoom in and out to inspect districts; tap any castle to open its action card.',
    actionTr: 'Haritayı Aç',
    actionEn: 'Open Map',
  },
  {
    id: 'envoy',
    timeTag: '3–4 dk',
    selector: '[data-tour="targets"]',
    view: 'map',
    realClickThrough: true,
    opensModal: true,
    titleTr: '4. Hedef Seç & Elçi Gönder',
    titleEn: '4. Pick a Target & Send Envoy',
    bodyTr: 'Haritada △ işaretli bir kaleye dokun veya Sefer listesini açıp Elçi Gönder’e bas! Hızlı atlı ulak gidip 3 sn görüşür ve döner.',
    bodyEn: 'Tap a △ castle on the map or open Expeditions and press Send Envoy! A swift rider gallops out, talks for 3s, and returns.',
    tipTr: 'Elçi barışçıl teslim, 24 saatlik altın teklifi veya savaş kararı getirir. Aynı anda 5 aktif elçi tutabilirsin.',
    tipEn: 'Envoys bring surrender, a 24h gold offer, or war. Keep up to 5 active envoy mandates at once.',
    actionTr: 'Sefer Listesini Aç',
    actionEn: 'Open Expeditions',
  },
  {
    id: 'quiz',
    timeTag: '4–6 dk',
    selector: '[data-tour="quiz"]',
    view: 'map',
    realClickThrough: true,
    opensModal: true,
    titleTr: '5. Tarih Sorusu Cevapla (+%15)',
    titleEn: '5. Answer a History Question (+15%)',
    bodyTr: 'Saldırmadan önce sağdaki Tarih butonuna bas ve 200 soruluk Osmanlı tarihi havuzundan sorunu yanıtla.',
    bodyEn: 'Before attacking, tap History on the right dock and answer from the 200-question Ottoman bank.',
    tipTr: 'Doğru cevap +%15 güç ve pusu koruması verir. 3 yanlışta reklam izleyip haklarını hemen sıfırlayabilirsin!',
    tipEn: 'Correct answers grant +15% power and ambush protection. After 3 misses, watch an ad to reset lives anytime!',
    actionTr: 'Tarih Meydanını Aç',
    actionEn: 'Open History Quiz',
  },
  {
    id: 'siege',
    timeTag: '6–8 dk',
    selector: '[data-tour="targets"]',
    view: 'map',
    realClickThrough: true,
    opensModal: true,
    titleTr: '6. Kuşatma Başlat',
    titleEn: '6. Launch a Siege',
    bodyTr: 'Elçi döndüğünde kale ▲ işaretine döner. Haritadan veya Sefer listesinden Kuşat’a bas, kazanma şansını görüp ordunu yolla.',
    bodyEn: 'Once your envoy returns, the castle shows ▲. Press Besiege from the map or Expeditions, review odds, and march.',
    tipTr: 'Yürüyüş süresi bitince savaş otomatik başlar. 5 farklı birlik çeşidi +%30 güç bonusu sağlar.',
    tipEn: 'Battles auto-start when the march timer ends. Mixing 5 unit classes grants +30% power.',
    actionTr: 'Sefer Ekranını Aç',
    actionEn: 'Open Sieges',
  },
  {
    id: 'battle',
    timeTag: '8–9 dk',
    selector: '.canvas-center',
    view: 'map',
    titleTr: '7. Savaş Sistemi & Taktikler',
    titleEn: '7. Battle System & Tactics',
    bodyTr: 'Kuşatmada önce Dış Sur ve Kuleler, ardından İç Kale dövülür. Saldırıda Topçu/Gemi Salvosu ve taktik emirleri doğru anda kullan!',
    bodyEn: 'Break outer walls and towers before breaching the inner keep. Fire Artillery/Naval Salvos and time tactical orders wisely!',
    tipTr: 'Kırmızı yanıp sönen özel emirler yüksek etki verir. Deniz savaşı bitince kara çıkarması ayrı gerçekleşir.',
    tipEn: 'Flashing red special orders deal massive impact. Winning a naval battle leads to a separate land siege.',
  },
  {
    id: 'treasury',
    timeTag: '9–11 dk',
    selector: '[data-tour="treasury"]',
    view: 'castle',
    realClickThrough: true,
    opensModal: true,
    titleTr: '8. Hazine, Sandık & Ödüller',
    titleEn: '8. Treasury, Chests & Loot',
    bodyTr: 'Zaferlerden kazandığın sandıkları Hazine’de tek tek veya “Hepsini Aç” ile aç; günlük görevleri ve kaynak desteklerini topla.',
    bodyEn: 'Open victory chests one by one or via “Open All” in Treasury; claim daily quests and resource boosts.',
    tipTr: 'Günde 3 sandık ve 10 ortak kaynak desteğini Hazine veya üst Bilgi çubuğundan alabilirsin.',
    tipEn: 'Use up to 3 chest boosts and 10 shared resource boosts daily from Treasury or the Info bar.',
    actionTr: 'Hazine’yi Aç',
    actionEn: 'Open Treasury',
  },
  {
    id: 'army',
    timeTag: '11–12 dk',
    selector: '[data-tour="army"]',
    view: 'castle',
    realClickThrough: true,
    opensModal: true,
    titleTr: '9. Kışla & Asker Çıkarma',
    titleEn: '9. Barracks & Troop Training',
    bodyTr: 'Soldaki Kışla’yı açıp ganimetlerinle birlik eğit. Sağa-sola kaydırarak 10 sınıfı (Temel 1–5 / Elit 6–10) görebilirsin.',
    bodyEn: 'Open Barracks on the left to train troops. Swipe left/right to browse all 10 classes (Basic 1–5 / Elite 6–10).',
    tipTr: 'Kışladaki Bilgi penceresinden hasar/sur bonuslarını, Garnizon penceresinden yedeklerini yönetebilirsin.',
    tipEn: 'Use Guide for unit stats/wall bonuses and Garrison to manage active & reserve squads.',
    actionTr: 'Kışla’yı Aç',
    actionEn: 'Open Barracks',
  },
  {
    id: 'autotrain',
    timeTag: '12–13 dk',
    selector: '[data-tour="autotrain"]',
    fallbackSelector: '[data-tour="army"]',
    realClickThrough: true,
    titleTr: '10. Otomatik Asker Çıkarma',
    titleEn: '10. Auto-Train Troops',
    bodyTr: 'Kışlanın sol altındaki “Oto” düğmesiyle otomatik üretimi aç/kapat, yanındaki listeden sürekli eğitilecek birlik sınıfını seç!',
    bodyEn: 'Toggle the “Auto” switch at the bottom-left of Barracks and pick which unlocked unit class trains automatically!',
    tipTr: 'Kaynak ve garnizon yeri uygun olduğunda sıradaki asker sen uğraşmadan otomatik eğitime girer.',
    tipEn: 'Whenever resources and capacity allow, the next squad queues automatically while you play.',
    actionTr: 'Kışlayı Aç & Göster',
    actionEn: 'Open & Highlight',
  },
  {
    id: 'keep',
    timeTag: '13–14 dk',
    selector: '[data-tour="build-upgrade"]',
    fallbackSelector: '.canvas-center',
    realClickThrough: true,
    titleTr: '11. İlk İl Fethedildi → İç Kale Sv. 0 → 1',
    titleEn: '11. First Province → Keep Lv. 0 → 1',
    bodyTr: 'Bir ilin tüm ilçelerini fethettiğinde İç Kale yükseltme hakkı açılır! İç Kale’yi seçip Sv. 0 → 1’e yükselterek temel yapıları ve yeni birlikleri aç.',
    bodyEn: 'Conquering all districts of a province grants a Keep permit! Select Inner Keep and upgrade Lv. 0 → 1 to unlock core buildings and troops.',
    tipTr: 'Pencere yükselttikten sonra kapanmaz; başka yapıyı seçip yükseltmeye devam edebilir veya × ile kapatabilirsin.',
    tipEn: 'The upgrade window stays open after upgrading so you can chain other buildings or close with ×.',
    actionTr: 'İç Kale Ekranını Aç',
    actionEn: 'Open Inner Keep',
  },
  {
    id: 'workers',
    timeTag: '14–15 dk',
    selector: '[data-tour="build-list"]',
    fallbackSelector: '.canvas-center',
    realClickThrough: true,
    titleTr: '12. Diğer İşçilerle Yapı Yükselt',
    titleEn: '12. Upgrade Buildings with Other Workers',
    bodyTr: 'İlk İç Kale seviyesi tamamlanınca boşta kalan işçilerinle Tarla, Konak, Taş Ocağı ve yeni açılan yapıları yükselt!',
    bodyEn: 'Once Keep Lv. 1 completes, put your other workers on Farm, Manor, Quarry, and newly unlocked buildings!',
    tipTr: 'İç Kale’ye devam edebilmek için açık yapıların en fazla 2 seviye geride kalmalı.',
    tipEn: 'Unlocked buildings must stay within 2 levels of your Keep to continue upgrading the Keep.',
    actionTr: 'Yapıları Aç',
    actionEn: 'Open Buildings',
  },
  {
    id: 'istanbul',
    timeTag: 'Hedef',
    selector: '[data-tour="istanbul"]',
    realClickThrough: true,
    opensModal: true,
    titleTr: '13. Büyük Hedef: İstanbul (8 Görev)',
    titleEn: '13. Grand Goal: İstanbul (8 Stages)',
    bodyTr: 'Sol üstteki İstanbul düğmesinden 8 aşamalı fetih zincirini takip et. 80 il sonrası son görevde oran gösterilmez — zafer stratejine bağlıdır!',
    bodyEn: 'Track the 8-stage conquest chain from the top-left İstanbul button. After 80 provinces, no odds are shown — victory depends on strategy!',
    tipTr: '26 kıyı ilinde Sv. 3 liman, Sv. 3 Bombardıman Gemileri ve Haliç’e karadan indirilecek 41 gemi hazırlamalısın.',
    tipEn: 'Prepare Lv. 3 harbors in all 26 coastal provinces, Lv. 3 Bombardment Ships, and 41 ships for Golden Horn overland hauling.',
    actionTr: 'İstanbul 8 Görevi Gör',
    actionEn: 'View 8 İstanbul Stages',
  },
]

const idx = ref(0)
const spot = ref<{ x: number; y: number; w: number; h: number } | null>(null)
const isSingle = computed(() => !!props.focusStepId)
const activeStep = computed(() => {
  if (props.focusStepId) {
    return steps.find((s) => s.id === props.focusStepId) || steps[0]
  }
  return steps[idx.value]
})
const hasHole = computed(() => !!spot.value && activeStep.value.id !== 'castle' && activeStep.value.id !== 'battle')
// When a step opens an interactive modal AND we are NOT in a modal-specific spotlight step (autotrain/keep/workers),
// switch to a slim non-blocking corner card so the player can freely interact with the open modal!
const modalMode = computed(
  () =>
    !!props.modalOpen &&
    !['autotrain', 'keep', 'workers'].includes(activeStep.value.id),
)
const progressLabel = computed(() =>
  isSingle.value
    ? L('CANLI İPUCU', 'COACH TIP')
    : `${L('15 DK REHBER', '15-MIN GUIDE')} · ${activeStep.value.timeTag} · ${idx.value + 1}/${steps.length}`,
)

const guideViewport=ref({w:window.innerWidth,h:window.innerHeight})
function measure() {
  const wNow=window.innerWidth,hNow=window.innerHeight
  if(guideViewport.value.w!==wNow||guideViewport.value.h!==hNow)guideViewport.value={w:wNow,h:hNow}
  if (!props.active || modalMode.value) {
    spot.value = null
    return
  }
  const cur = activeStep.value
  let el = document.querySelector(cur.selector) as HTMLElement | null
  if ((!el || el.getBoundingClientRect().width < 4) && cur.fallbackSelector) {
    el = document.querySelector(cur.fallbackSelector) as HTMLElement | null
  }
  if (!el) {
    spot.value = null
    return
  }
  const r = el.getBoundingClientRect()
  if (r.width < 4 || r.height < 4) {
    spot.value = null
    return
  }
  const pad = cur.id === 'castle' || cur.id === 'battle' ? -24 : 5
  const x = Math.max(2, r.left - pad)
  const y = Math.max(2, r.top - pad)
  const w = Math.max(32, Math.min(window.innerWidth - x - 2, r.width + pad * 2))
  const h = Math.max(28, Math.min(window.innerHeight - y - 2, r.height + pad * 2))
  spot.value = { x, y, w, h }
}

// 4-strip scrim around the spotlight hole so real clicks go straight THROUGH the glowing box!
const scrimTop = computed(() => (hasHole.value && spot.value ? { left: '0', top: '0', width: '100vw', height: Math.max(0, spot.value.y) + 'px' } : null))
const scrimBottom = computed(() => (hasHole.value && spot.value ? { left: '0', top: spot.value.y + spot.value.h + 'px', width: '100vw', bottom: '0' } : null))
const scrimLeft = computed(() => (hasHole.value && spot.value ? { left: '0', top: spot.value.y + 'px', width: Math.max(0, spot.value.x) + 'px', height: spot.value.h + 'px' } : null))
const scrimRight = computed(() => (hasHole.value && spot.value ? { left: spot.value.x + spot.value.w + 'px', top: spot.value.y + 'px', right: '0', height: spot.value.h + 'px' } : null))

const balloonStyle = computed(() => {
  const {w:vw,h:vh}=guideViewport.value
  const bw = Math.min(modalMode.value ? 320 : 348, vw - 20, vh<360&&vw>460?Math.round(vw*.55):348)
  if (modalMode.value) {
    return { width: bw + 'px', right: '10px', bottom: '10px', left: 'auto', top: 'auto' }
  }
  const cur = activeStep.value
  if (!hasHole.value || !spot.value) {
    return {
      width: bw + 'px',
      left: Math.round((vw - bw) / 2) + 'px',
      bottom: '14px',
      top: 'auto',
    }
  }
  const s = spot.value
  if (s.y > vh * 0.56) {
    const left = Math.max(10, Math.min(vw - bw - 10, s.x + s.w / 2 - bw / 2))
    const bottom = Math.max(12, Math.min(vh - 140, vh - s.y + 12))
    return { width: bw + 'px', left: Math.round(left) + 'px', bottom: Math.round(bottom) + 'px', top: 'auto' }
  }
  if (s.x < vw * 0.34 && s.w < vw * 0.42) {
    const left = Math.min(vw - bw - 10, s.x + s.w + 14)
    const top = Math.max(10, Math.min(vh - 210, s.y + s.h / 2 - 76))
    return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
  }
  if (s.x + s.w > vw * 0.66 && s.w < vw * 0.42) {
    const left = Math.max(10, s.x - bw - 14)
    const top = Math.max(10, Math.min(vh - 210, s.y + s.h / 2 - 76))
    return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
  }
  const left = Math.max(10, Math.min(vw - bw - 10, s.x + (s.w > bw ? 0 : s.w / 2 - bw / 2)))
  const top = Math.max(10, Math.min(vh - 205, s.y + s.h + 12))
  return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
})

const arrowSide = computed<'left' | 'right' | 'top' | 'bottom' | 'none'>(() => {
  if (modalMode.value || !hasHole.value || !spot.value) return 'none'
  const vw = typeof window !== 'undefined' ? window.innerWidth : 900
  const vh = typeof window !== 'undefined' ? window.innerHeight : 500
  const s = spot.value
  if (s.y > vh * 0.56) return 'bottom'
  if (s.x < vw * 0.34 && s.w < vw * 0.42) return 'left'
  if (s.x + s.w > vw * 0.66 && s.w < vw * 0.42) return 'right'
  return 'top'
})

let pollTimer: number | null = null
function stopPoll() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
}

function syncStep() {
  if (!props.active) return
  const cur = activeStep.value
  if (cur.view && !props.modalOpen) emit('switchView', cur.view)
  nextTick(() => {
    window.setTimeout(measure, 90)
    window.setTimeout(measure, 280)
  })
}

function triggerAction() {
  playSfx('select')
  emit('doAction', activeStep.value.id)
  nextTick(() => {
    window.setTimeout(measure, 120)
    window.setTimeout(measure, 360)
  })
}

function next() {
  playSfx('select')
  if (isSingle.value) {
    emit('close', activeStep.value.id)
    return
  }
  if (idx.value >= steps.length - 1) {
    emit('close')
    return
  }
  idx.value++
  syncStep()
}

function prev() {
  if (isSingle.value || idx.value <= 0) return
  playSfx('click')
  idx.value--
  syncStep()
}

function jumpTo(i: number) {
  playSfx('click')
  idx.value = i
  syncStep()
}

function skip() {
  playSfx('click')
  emit('close', isSingle.value ? activeStep.value.id : undefined)
}

watch(
  () => [props.active, props.focusStepId, props.modalOpen] as const,
  ([on]) => {
    if (on) {
      if (!props.focusStepId && idx.value >= steps.length) idx.value = 0
      syncStep()
      stopPoll()
      pollTimer = window.setInterval(measure, 420)
    } else {
      stopPoll()
    }
  },
)

onMounted(() => {
  if (props.active) {
    syncStep()
    pollTimer = window.setInterval(measure, 420)
  }
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  stopPoll()
  window.removeEventListener('resize', measure)
})
</script>

<template>
<Teleport to="body">
<div v-if="active" class="tour-root" :class="{ passive: modalMode }" role="dialog" aria-modal="false" :aria-label="L('İnteraktif 15 Dk Oyun Rehberi', 'Interactive 15-Min Game Guide')">
  <!-- 4-strip hole cutout scrim: spotlight area stays 100% clickable straight to the REAL button! -->
  <template v-if="hasHole && spot && !modalMode">
    <div class="tour-scrim-piece" :style="scrimTop!" @click="next"/>
    <div class="tour-scrim-piece" :style="scrimBottom!" @click="next"/>
    <div class="tour-scrim-piece" :style="scrimLeft!" @click="next"/>
    <div class="tour-scrim-piece" :style="scrimRight!" @click="next"/>
    <div
      class="tour-spot"
      :class="{ pass: !!activeStep.realClickThrough }"
      :style="{ left: spot.x + 'px', top: spot.y + 'px', width: spot.w + 'px', height: spot.h + 'px' }"
      @click="activeStep.realClickThrough ? undefined : next()"
    />
  </template>
  <div v-else-if="!modalMode" class="tour-scrim dim" @click="next"/>

  <!-- Interactive Coach Balloon -->
  <div class="tour-balloon" :class="['arr-' + arrowSide, { mini: modalMode }]" :style="balloonStyle" @click.stop>
    <div class="tb-head">
      <span class="tb-pill"><Compass :size="12"/> {{ progressLabel }}</span>
      <button type="button" class="tb-x" @click="skip" :aria-label="L('Rehberi Kapat', 'Close Guide')"><X :size="14"/></button>
    </div>
    <h4>{{ L(activeStep.titleTr, activeStep.titleEn) }}</h4>
    <p class="tb-body">{{ L(activeStep.bodyTr, activeStep.bodyEn) }}</p>
    <div v-if="!modalMode" class="tb-tip"><Sparkles :size="12"/> <span>{{ L(activeStep.tipTr, activeStep.tipEn) }}</span></div>

    <div v-if="!isSingle" class="tb-dots" :aria-label="L('Rehber adımları', 'Guide steps')">
      <button
        v-for="(st, i) in steps"
        :key="st.id"
        type="button"
        class="tb-dot"
        :class="{ on: i === idx, done: i < idx }"
        :title="L(st.titleTr, st.titleEn)"
        @click="jumpTo(i)"
      />
    </div>

    <div class="tb-foot">
      <button type="button" class="tb-skip" @click="skip">{{ isSingle ? L('Anladım', 'Got it') : L('Atla', 'Skip') }}</button>
      <div class="tb-nav">
        <button v-if="activeStep.actionTr && !modalMode" type="button" class="tb-btn mint" @click="triggerAction">
          <Play :size="12"/> {{ L(activeStep.actionTr, activeStep.actionEn || activeStep.actionTr) }}
        </button>
        <button v-if="!isSingle && idx > 0" type="button" class="tb-btn" @click="prev">
          <ChevronLeft :size="14"/>
        </button>
        <button type="button" class="tb-btn gold" @click="next">
          <template v-if="isSingle">
            <CheckCircle2 :size="13"/> {{ L('Tamam', 'Done') }}
          </template>
          <template v-else>
            {{ idx === steps.length - 1 ? L('Fethe Başla!', 'Begin!') : L('İleri', 'Next') }}
            <ChevronRight v-if="idx < steps.length - 1" :size="14"/>
          </template>
        </button>
      </div>
    </div>
  </div>
</div>
</Teleport>
</template>

<style scoped>
.tour-root{position:fixed;inset:0;z-index:165;pointer-events:none;font-family:var(--font-ui)}
.tour-scrim,.tour-scrim-piece{position:fixed;background:rgba(3,12,18,.60);pointer-events:auto}
.tour-scrim{inset:0}
.tour-spot{
  position:fixed;
  border-radius:14px;
  border:2.5px solid #ffe08a;
  box-shadow:0 0 22px rgba(255,214,112,.88), inset 0 0 10px rgba(130,245,203,.32);
  background:transparent;
  cursor:pointer;
  pointer-events:auto;
  transition:left .22s ease, top .22s ease, width .22s ease, height .22s ease;
  animation:tourPulse 1.35s ease-in-out infinite alternate;
}
.tour-spot.pass{pointer-events:none}
.tour-balloon{
  box-sizing:border-box;max-width:calc(100vw - 20px);
  position:fixed;
  z-index:168;
  pointer-events:auto;
  max-height:calc(100vh - 18px);
  overflow-y:auto;
  padding:10px 12px;
  border-radius:14px;
  background:linear-gradient(155deg,#133642,#081d26);
  border:1.5px solid #f0c670;
  box-shadow:0 16px 44px rgba(0,0,0,.84);
  color:#fff5dc;
  display:grid;
  gap:5px;
  box-sizing:border-box;
  transition:left .2s ease, top .2s ease, bottom .2s ease;
}
.tour-balloon.mini{padding:8px 10px;opacity:.96}
.tour-balloon::before{
  content:'';
  position:absolute;
  width:11px;
  height:11px;
  background:#11323d;
  border-left:1.5px solid #f0c670;
  border-top:1.5px solid #f0c670;
  display:none;
}
.tour-balloon.arr-left::before{display:block;left:-7px;top:34px;transform:rotate(-45deg)}
.tour-balloon.arr-right::before{display:block;right:-7px;top:34px;transform:rotate(135deg)}
.tour-balloon.arr-top::before{display:block;left:28px;top:-7px;transform:rotate(45deg)}
.tour-balloon.arr-bottom::before{display:block;left:50%;margin-left:-6px;bottom:-7px;transform:rotate(225deg)}
.tb-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
.tb-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe296;font-size:10px;font-weight:800;letter-spacing:.3px}
.tb-x{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#ffebb8;cursor:pointer;flex-shrink:0}
.tour-balloon h4{margin:0;font:700 var(--fs-md) var(--font-display);color:#ffe7a6;line-height:1.18}
.tb-body{margin:0;font-size:var(--fs-xs);color:#dff2ec;line-height:1.35}
.tb-tip{display:flex;align-items:flex-start;gap:5px;padding:5px 7px;border-radius:8px;background:rgba(104,242,194,.12);border:1px solid rgba(104,242,194,.34);color:#9ef7d6;font-size:10.5px;font-weight:700;line-height:1.28}
.tb-dots{display:flex;align-items:center;gap:4px;padding:2px 0}
.tb-dot{flex:1;height:5px;border-radius:999px;border:0;padding:0;background:rgba(255,255,255,.16);cursor:pointer;transition:background .18s}
.tb-dot.done{background:rgba(124,245,208,.55)}
.tb-dot.on{background:linear-gradient(90deg,#ffe08a,#7ef5cb)}
.tb-foot{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-top:1px;flex-wrap:wrap}
.tb-skip{padding:4px 6px;min-height:26px;border-radius:8px;border:0;background:transparent;color:#9fc5bd;font-size:var(--fs-xs);font-weight:700;cursor:pointer}
.tb-nav{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:flex-end}
.tb-btn{display:inline-flex;align-items:center;gap:3px;min-height:28px;padding:4px 9px;border-radius:9px;border:1px solid #48737d;background:#10323c;color:#e6f6f2;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap}
.tb-btn.mint{background:linear-gradient(135deg,#1d6e5a,#134c43);border-color:#7cf5d0;color:#d6fff0}
.tb-btn.gold{background:linear-gradient(135deg,#ffe296,#d69236);border-color:#fff2c2;color:#261405}
@keyframes tourPulse{from{border-color:#ffe08a;box-shadow:0 0 14px rgba(255,214,112,.72)}to{border-color:#82f5cb;box-shadow:0 0 26px rgba(130,245,203,.92)}}
@media(max-height:400px){.tour-balloon{padding:7px 9px;gap:3px}.tb-body{font-size:10.5px}.tb-tip{font-size:9.5px;padding:4px 6px}.tb-dots{display:none}}
</style>
