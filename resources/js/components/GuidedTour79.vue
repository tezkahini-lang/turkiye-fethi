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

export interface TourStep {
  id: TourStepId
  timeTag: string
  selector: string
  fallbackSelector?: string
  view?: 'castle' | 'map'
  modal?: '' | 'army' | 'build' | 'targets' | 'quiz' | 'treasury' | 'istanbul'
  keepFirst?: boolean
  otherBuilding?: boolean
  titleTr: string
  titleEn: string
  bodyTr: string
  bodyEn: string
  tipTr: string
  tipEn: string
  actionTr?: string
  actionEn?: string
  /** If true, clicking the spotlighted real button executes it instead of just advancing. */
  passThrough?: boolean
}

const props = defineProps<{
  active: boolean
  /** When set, opens as a single focused milestone coach (e.g., 'keep', 'workers', 'autotrain'). */
  focusStepId?: TourStepId | null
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
    modal: '',
    titleTr: '1. Bilgi & Kaynak Çubuğu',
    titleEn: '1. Info & Resources Bar',
    bodyTr: 'Üstteki Bilgi butonuna basarak Altın, Buğday, Odun, Taş, Rütbe, Hava Durumu ve Mağaza çubuğunu açıp kapatabilirsin.',
    bodyEn: 'Tap the Info button on the top bar to show or hide Gold, Wheat, Timber, Stone, Rank, Weather, and Store.',
    tipTr: 'Çubuk ekranı ferah tutmak için 30 sn sonra otomatik kapanır; sağa-sola kaydırıp tüm kaynakları görebilirsin.',
    tipEn: 'The bar auto-hides after 30s to keep the screen clean; swipe sideways to view every resource.',
    actionTr: 'Bilgi Çubuğunu Göster',
    actionEn: 'Toggle Info Bar',
    passThrough: true,
  },
  {
    id: 'castle',
    timeTag: '1–2 dk',
    selector: '.canvas-center',
    view: 'castle',
    modal: '',
    titleTr: '2. Hanlığın ve Kale Sv. 0',
    titleEn: '2. Your Homeland & Keep Lv. 0',
    bodyTr: 'Başlangıç kalen Sv. 0 olarak kurulur ve başlangıç ilinin zorluğuna göre ek destek alır. İlk ilini fethedince İç Kale Sv. 0 → 1 açılır.',
    bodyEn: 'Your Keep starts at Lv. 0 with starter bonuses based on province difficulty. Conquering your 1st province unlocks Keep Lv. 0 → 1.',
    tipTr: 'Kaledeki yapılara doğrudan dokunarak seviyesini yükseltebilir, sağ üstten görev ve uyarıları takip edebilirsin.',
    tipEn: 'Tap any building directly inside your castle to inspect or upgrade it.',
  },
  {
    id: 'map',
    timeTag: '2–3 dk',
    selector: '[data-tour="map"]',
    view: 'castle',
    modal: '',
    titleTr: '3. Haritayı Aç',
    titleEn: '3. Open the Map',
    bodyTr: 'Soldaki Harita butonuna dokunup Türkiye haritasına geç. Sınır komşuların içi boş üçgenle (△) işaretlidir.',
    bodyEn: 'Tap the Map button on the left dock to open the map of Türkiye. Border castles awaiting an envoy show a hollow triangle (△).',
    tipTr: 'İki parmakla yakınlaştırıp uzaklaştırabilir, herhangi bir ilçeye dokunarak kartını açabilirsin.',
    tipEn: 'Zoom in and out to inspect districts; tap any castle to open its action card.',
    actionTr: 'Haritayı Aç',
    actionEn: 'Open Map',
    passThrough: true,
  },
  {
    id: 'envoy',
    timeTag: '3–4 dk',
    selector: '[data-tour="targets"]',
    view: 'map',
    modal: '',
    titleTr: '4. Hedef Seç & Elçi Gönder',
    titleEn: '4. Pick a Target & Send Envoy',
    bodyTr: 'Haritada △ işaretli bir kaleye dokun veya Sefer listesini açıp Elçi Gönder’e bas! Hızlı atlı ulak gidip 3 sn görüşür ve döner.',
    bodyEn: 'Tap a △ castle on the map or open Expeditions and press Send Envoy! A swift rider gallops out, talks for 3s, and returns.',
    tipTr: 'Elçi barışçıl teslim, 24 saatlik altın teklifi veya savaş kararı getirir. Aynı anda 5 aktif elçi tutabilirsin.',
    tipEn: 'Envoys bring surrender, a 24h gold offer, or war. Keep up to 5 active envoy mandates at once.',
    actionTr: 'Sefer Listesini Aç',
    actionEn: 'Open Expeditions',
    passThrough: true,
  },
  {
    id: 'quiz',
    timeTag: '4–6 dk',
    selector: '[data-tour="quiz"]',
    view: 'map',
    modal: '',
    titleTr: '5. Tarih Sorusu Cevapla (+%15)',
    titleEn: '5. Answer a History Question (+15%)',
    bodyTr: 'Saldırmadan önce sağdaki Tarih butonuna bas ve 200 soruluk Osmanlı tarihi havuzundan sorunu yanıtla.',
    bodyEn: 'Before attacking, tap History on the right dock and answer from the 200-question Ottoman bank.',
    tipTr: 'Doğru cevap sonraki sefere +%15 güç verir, sınırda pusuyu tamamen engeller ve ikinci kademede riski yarıya düşürür.',
    tipEn: 'A correct answer grants +15% power next march, blocks border ambushes, and halves second-tier risk.',
    actionTr: 'Tarih Meydanını Aç',
    actionEn: 'Open History Quiz',
    passThrough: true,
  },
  {
    id: 'siege',
    timeTag: '6–8 dk',
    selector: '[data-tour="targets"]',
    view: 'map',
    modal: '',
    titleTr: '6. Kuşatma Başlat',
    titleEn: '6. Launch a Siege',
    bodyTr: 'Elçi döndüğünde kale ▲ işaretine döner. Haritadan veya Sefer listesinden Kuşat’a bas, kazanma şansını kontrol edip ordunu yolla.',
    bodyEn: 'Once your envoy returns, the castle shows ▲. Press Besiege from the map or Expeditions, review odds, and march.',
    tipTr: 'Yürüyüş süresi bitince savaş otomatik başlar. Farklı birlik çeşitleri kazanma şansını +%30’a kadar artırır.',
    tipEn: 'Battles auto-start when the march timer ends. Diverse unit classes boost power up to +30%.',
    actionTr: 'Sefer Ekranını Aç',
    actionEn: 'Open Sieges',
    passThrough: true,
  },
  {
    id: 'battle',
    timeTag: '8–9 dk',
    selector: '.canvas-center',
    view: 'map',
    modal: '',
    titleTr: '7. Savaş Sistemi & Taktikler',
    titleEn: '7. Battle System & Tactics',
    bodyTr: 'Kuşatmada önce Dış Sur ve Kuleler, ardından İç Kale dövülür. Saldırıda Topçu/Gemi Salvosu ve taktik emirleri doğru anda kullan!',
    bodyEn: 'Break outer walls and towers before breaching the inner keep. Fire Artillery/Naval Salvos and time tactical orders wisely!',
    tipTr: 'Kırmızı yanıp sönen özel emirler yüksek etki sağlar. Savaşta canlı kalan birlik çeşitleri bonusu korumaya devam eder.',
    tipEn: 'Flashing red special orders deal massive impact. Surviving unit variety preserves your diversity bonus.',
  },
  {
    id: 'treasury',
    timeTag: '9–11 dk',
    selector: '[data-tour="treasury"]',
    view: 'castle',
    modal: '',
    titleTr: '8. Hazine, Sandık & Ödüller',
    titleEn: '8. Treasury, Chests & Loot',
    bodyTr: 'Zaferlerden kazandığın sandıkları Hazine’de tek tek veya “Hepsini Aç” ile aç; günlük görevleri ve kaynak desteklerini topla.',
    bodyEn: 'Open victory chests one by one or via “Open All” in Treasury; claim daily quests and resource boosts.',
    tipTr: 'Günde 3 sandık ve 10 ortak kaynak desteğini Hazine veya üst Bilgi çubuğundan alabilirsin.',
    tipEn: 'Use up to 3 chest boosts and 10 shared resource boosts daily from Treasury or the Info bar.',
    actionTr: 'Hazine’yi Aç',
    actionEn: 'Open Treasury',
    passThrough: true,
  },
  {
    id: 'army',
    timeTag: '11–12 dk',
    selector: '[data-tour="army"]',
    view: 'castle',
    modal: '',
    titleTr: '9. Kışla & Asker Çıkarma',
    titleEn: '9. Barracks & Troop Training',
    bodyTr: 'Soldaki Kışla’yı açıp ganimetlerinle birlik eğit. Sağa-sola kaydırarak 10 sınıfı (Temel 1–5 / Elit 6–10) görebilirsin.',
    bodyEn: 'Open Barracks on the left to train troops. Swipe left/right to browse all 10 classes (Basic 1–5 / Elite 6–10).',
    tipTr: 'Kışladaki Bilgi penceresinden hasar/sur bonuslarını, Garnizon penceresinden yedeklerini yönetebilirsin.',
    tipEn: 'Use Guide for unit stats/wall bonuses and Garrison to manage active & reserve squads.',
    actionTr: 'Kışla’yı Aç',
    actionEn: 'Open Barracks',
    passThrough: true,
  },
  {
    id: 'autotrain',
    timeTag: '12–13 dk',
    selector: '[data-tour="autotrain"]',
    fallbackSelector: '[data-tour="army"]',
    modal: 'army',
    titleTr: '10. Otomatik Asker Çıkarma',
    titleEn: '10. Auto-Train Troops',
    bodyTr: 'Kışlanın sol altındaki “Oto” düğmesiyle otomatik üretimi aç/kapat, yanındaki listeden sürekli eğitilecek birlik sınıfını seç!',
    bodyEn: 'Toggle the “Auto” switch at the bottom-left of Barracks and pick which unlocked unit class trains automatically!',
    tipTr: 'Kaynak ve garnizon yeri uygun olduğunda sıradaki asker sen uğraşmadan kendi kendine eğitime girer.',
    tipEn: 'Whenever resources and capacity allow, the next squad queues automatically while you play.',
    actionTr: 'Kışla Oto Barını Göster',
    actionEn: 'Highlight Auto-Train',
  },
  {
    id: 'keep',
    timeTag: '13–14 dk',
    selector: '[data-tour="build-upgrade"]',
    fallbackSelector: '.canvas-center',
    modal: 'build',
    keepFirst: true,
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
    fallbackSelector: '[data-tour="istanbul"]',
    modal: 'build',
    otherBuilding: true,
    titleTr: '12. Diğer İşçilerle Yapı Yükselt & İstanbul (8 Görev)',
    titleEn: '12. Other Workers & İstanbul (8 Stages)',
    bodyTr: 'İlk İç Kale seviyesi tamamlanınca boşta kalan işçilerinle Tarla, Konak, Taş Ocağı ve yeni açılan yapıları yükselt! İstanbul için sol üstteki 8 aşamalı hedefi takip et.',
    bodyEn: 'Once Keep Lv. 1 completes, put your other workers on Farm, Manor, Quarry, and newly unlocked buildings! Track the 8-stage İstanbul goal in the top-left corner.',
    tipTr: 'İç Kale’ye devam edebilmek için açık yapıların en fazla 2 seviye geride kalmalı. İstanbul: 80 il + 8 görev + 26 Sv. 3 liman + 41 gemi!',
    tipEn: 'Unlocked buildings must stay within 2 levels of your Keep. İstanbul requires 80 provinces, 8 stages, 26 Lv. 3 harbors & 41 ships!',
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
const progressLabel = computed(() =>
  isSingle.value
    ? L('REHBER İPUCU', 'COACH TIP')
    : `${L('15 DK REHBER', '15-MIN GUIDE')} · ${activeStep.value.timeTag} · ${idx.value + 1}/${steps.length}`,
)

function measure() {
  if (!props.active) return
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
  spot.value = {
    x: Math.max(4, r.left - pad),
    y: Math.max(4, r.top - pad),
    w: Math.max(36, Math.min(window.innerWidth - 8, r.width + pad * 2)),
    h: Math.max(32, Math.min(window.innerHeight - 8, r.height + pad * 2)),
  }
}

const balloonStyle = computed(() => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 900
  const vh = typeof window !== 'undefined' ? window.innerHeight : 500
  const bw = Math.min(352, vw - 22)
  const cur = activeStep.value
  if (!spot.value || cur.id === 'castle' || cur.id === 'battle') {
    return {
      width: bw + 'px',
      left: Math.round((vw - bw) / 2) + 'px',
      bottom: '16px',
      top: 'auto',
    }
  }
  const s = spot.value
  // Spotlight is near the bottom (e.g., auto-train bar or build-upgrade button) -> place above!
  if (s.y > vh * 0.56) {
    const left = Math.max(11, Math.min(vw - bw - 11, s.x + s.w / 2 - bw / 2))
    const bottom = Math.max(12, Math.min(vh - 140, vh - s.y + 12))
    return { width: bw + 'px', left: Math.round(left) + 'px', bottom: Math.round(bottom) + 'px', top: 'auto' }
  }
  // Left dock -> place to the right
  if (s.x < vw * 0.34 && s.w < vw * 0.42) {
    const left = Math.min(vw - bw - 11, s.x + s.w + 14)
    const top = Math.max(12, Math.min(vh - 205, s.y + s.h / 2 - 78))
    return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
  }
  // Right dock -> place to the left
  if (s.x + s.w > vw * 0.66 && s.w < vw * 0.42) {
    const left = Math.max(11, s.x - bw - 14)
    const top = Math.max(12, Math.min(vh - 205, s.y + s.h / 2 - 78))
    return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
  }
  // Top bar -> place right below
  const left = Math.max(11, Math.min(vw - bw - 11, s.x + (s.w > bw ? 0 : s.w / 2 - bw / 2)))
  const top = Math.max(12, Math.min(vh - 195, s.y + s.h + 12))
  return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
})

const arrowSide = computed<'left' | 'right' | 'top' | 'bottom' | 'none'>(() => {
  const cur = activeStep.value
  if (!spot.value || cur.id === 'castle' || cur.id === 'battle') return 'none'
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
  if (cur.view) emit('switchView', cur.view)
  nextTick(() => {
    window.setTimeout(measure, 90)
    window.setTimeout(measure, 280)
  })
}

function triggerAction() {
  playSfx('select')
  const cur = activeStep.value
  emit('doAction', cur.id)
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
  () => [props.active, props.focusStepId] as const,
  ([on]) => {
    if (on) {
      if (!props.focusStepId) idx.value = 0
      syncStep()
      stopPoll()
      pollTimer = window.setInterval(measure, 450)
    } else {
      stopPoll()
    }
  },
)

onMounted(() => {
  if (props.active) {
    syncStep()
    pollTimer = window.setInterval(measure, 450)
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
<div v-if="active" class="tour-root" role="dialog" aria-modal="false" :aria-label="L('İnteraktif 15 Dk Oyun Rehberi', 'Interactive 15-Min Game Guide')">
  <!-- Subtle dimming scrim (lets spotlighted area stand out cleanly) -->
  <div class="tour-scrim" :class="{ dim: !spot }" @click="next"/>
  <div
    v-if="spot"
    class="tour-spot"
    :style="{ left: spot.x + 'px', top: spot.y + 'px', width: spot.w + 'px', height: spot.h + 'px' }"
    @click="activeStep.passThrough ? triggerAction() : next()"
  />

  <!-- Interactive Coach Balloon -->
  <div class="tour-balloon" :class="'arr-' + arrowSide" :style="balloonStyle" @click.stop>
    <div class="tb-head">
      <span class="tb-pill"><Compass :size="12"/> {{ progressLabel }}</span>
      <button type="button" class="tb-x" @click="skip" :aria-label="L('Rehberi Kapat', 'Close Guide')"><X :size="14"/></button>
    </div>
    <h4>{{ L(activeStep.titleTr, activeStep.titleEn) }}</h4>
    <p class="tb-body">{{ L(activeStep.bodyTr, activeStep.bodyEn) }}</p>
    <div class="tb-tip"><Sparkles :size="12"/> <span>{{ L(activeStep.tipTr, activeStep.tipEn) }}</span></div>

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
        <button v-if="activeStep.actionTr" type="button" class="tb-btn mint" @click="triggerAction">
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
.tour-root{position:fixed;inset:0;z-index:165;pointer-events:auto;font-family:var(--font-ui)}
.tour-scrim{position:fixed;inset:0;background:transparent}
.tour-scrim.dim{background:rgba(3,12,18,.58)}
.tour-spot{
  position:fixed;
  border-radius:14px;
  border:2.5px solid #ffe08a;
  box-shadow:0 0 0 9999px rgba(3,12,18,.62), 0 0 24px rgba(255,214,112,.85);
  background:transparent;
  cursor:pointer;
  transition:left .24s ease, top .24s ease, width .24s ease, height .24s ease;
  animation:tourPulse 1.35s ease-in-out infinite alternate;
}
.tour-balloon{
  position:fixed;
  z-index:168;
  max-height:calc(100vh - 20px);
  overflow-y:auto;
  padding:10px 12px;
  border-radius:14px;
  background:linear-gradient(155deg,#133642,#081d26);
  border:1.5px solid #f0c670;
  box-shadow:0 16px 44px rgba(0,0,0,.82);
  color:#fff5dc;
  display:grid;
  gap:5px;
  box-sizing:border-box;
  transition:left .22s ease, top .22s ease, bottom .22s ease;
}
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
@keyframes tourPulse{from{border-color:#ffe08a;box-shadow:0 0 0 9999px rgba(3,12,18,.62),0 0 18px rgba(255,214,112,.72)}to{border-color:#82f5cb;box-shadow:0 0 0 9999px rgba(3,12,18,.62),0 0 28px rgba(130,245,203,.92)}}
@media(max-height:400px){.tour-balloon{padding:8px 10px;gap:4px}.tb-body{font-size:11px}.tb-tip{font-size:10px;padding:4px 6px}}
</style>
