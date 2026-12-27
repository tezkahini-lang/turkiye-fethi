<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ChevronRight, ChevronLeft, X, Sparkles, Compass } from 'lucide-vue-next'
import { L } from '../game/i18n'
import { playSfx } from '../game/fx'

export interface TourStep {
  id: string
  selector: string
  view?: 'castle' | 'map'
  titleTr: string
  titleEn: string
  bodyTr: string
  bodyEn: string
  tipTr: string
  tipEn: string
}

const props = defineProps<{
  active: boolean
}>()

const emit = defineEmits<{
  close: []
  switchView: [view: 'castle' | 'map']
}>()

const steps: TourStep[] = [
  {
    id: 'castle',
    selector: '.canvas-center',
    view: 'castle',
    titleTr: '1. Hanlık Kalen · Sv. 0 → 1 Başlangıç',
    titleEn: '1. Your Castle · Lv. 0 → 1 Start',
    bodyTr: 'Kalen ilk kuruluşta Sv. 0 olarak başlar! İlk ilini fethettiğinde İç Kale’yi 0’dan 1’e yükseltme hakkı açılır; İstanbul ise 81. il olarak fethedilir.',
    bodyEn: 'Your Keep starts at Lv. 0! Conquering your first province unlocks the Lv. 0 → 1 Keep upgrade, making İstanbul the true 81st province.',
    tipTr: 'Önce kalene dokunup yükseltme önerisini gör; pencere yükseltmeden sonra açık kalır, çarpı (×) ile kapatılır.',
    tipEn: 'Tap your Keep to view the upgrade suggestion; the window stays open after upgrading until you press ×.',
  },
  {
    id: 'army',
    selector: '[data-tour="army"]',
    view: 'castle',
    titleTr: '2. Kışla · Birlik Yetiştir & Çeşitlilik',
    titleEn: '2. Barracks · Troops & Combined Arms',
    bodyTr: 'Kışla’ya tıklayarak asker eğit ve komutanını seç! Başlangıçta 9 Azap bölüğün hazırdır. İç Kale yükseldikçe Süvari, Tüfekli, Lağımcı ve Topçu sınıfları açılır.',
    bodyEn: 'Open Barracks to train troops and assign a commander! You start with 9 Azap squads. Upgrading the Keep unlocks Cavalry, Muskets, Sappers, and Artillery.',
    tipTr: '5+ çeşit birlik +%30 güç verir; tek çeşit birlik ise −%10 zayıf kalır.',
    tipEn: '5+ unit types grant +30% power; a single unit type suffers −10% power.',
  },
  {
    id: 'map',
    selector: '[data-tour="map"]',
    view: 'map',
    titleTr: '3. Türkiye Haritası & Sınırlar',
    titleEn: '3. Map of Türkiye & Frontiers',
    bodyTr: 'Sol üstteki Harita/Kale butonuyla geçiş yap! İçi boş üçgenler (△) elçi bekleyen, içi dolu üçgenler (▲) ise kuşatmaya hazır sınır kalelerini gösterir.',
    bodyEn: 'Toggle between Castle and Map with this button! Hollow triangles (△) await an envoy; filled triangles (▲) are ready for siege.',
    tipTr: 'Haritayı yakınlaştırıp istediğin kaleye doğrudan dokunabilirsin.',
    tipEn: 'Zoom in and tap any castle directly to issue orders.',
  },
  {
    id: 'targets',
    selector: '[data-tour="targets"]',
    view: 'map',
    titleTr: '4. Sefer · Elçi Gönder & Savaş Başlat',
    titleEn: '4. Expeditions · Envoy & Battle',
    bodyTr: 'Sefer penceresinde elçisi ulaşmış kaleler ilk sırada çıkar! Önce Elçi Gönder, sonra Kuşat düğmesiyle brifingi açıp savaşı başlat. Süre bitince savaş otomatik gerçekleşir.',
    bodyEn: 'Ready targets with envoys appear first! Send an Envoy, then tap Siege to review odds and launch. Battles auto-resolve when the march timer ends.',
    tipTr: 'Sınır kalesi penceresindeki “Sefer Penceresi” düğmesiyle listeye hemen geri dönebilirsin.',
    tipEn: 'Use the “Expeditions” button in the siege briefing to return to the target list anytime.',
  },
  {
    id: 'quiz',
    selector: '[data-tour="quiz"]',
    view: 'map',
    titleTr: '5. Tarih Meydanı · +%15 Güç & Pusu Koruması',
    titleEn: '5. History Arena · +15% Power & Safe March',
    bodyTr: 'Savaşa çıkmadan önce Tarih butonuna tıkla! 200 soruluk Osmanlı tarihi havuzundan doğru yanıt vererek +%15 güç ve düşman pususundan korunma kazan.',
    bodyEn: 'Tap History before marching! Answer from the 200-question Ottoman bank for +15% power and ambush immunity on your next siege.',
    tipTr: 'Doğru sayın X/200 olarak takip edilir; her sefer öncesi kontrol et.',
    tipEn: 'Your progress is tracked as X/200; check it before every major march.',
  },
  {
    id: 'treasury',
    selector: '[data-tour="treasury"]',
    view: 'castle',
    titleTr: '6. Hazine · Sandık & Görevler',
    titleEn: '6. Treasury · Chests & Quests',
    bodyTr: 'Savaş sandıklarını buradan aç (tek tek veya “Hepsini Aç” ile), izci gönder, günlük ödülleri al ve günde en fazla 3 sandık / ortak 10 kaynak desteğinden yararlan.',
    bodyEn: 'Open war chests here (one by one or with “Open All”), dispatch scouts, claim daily quests, and use daily resource or chest boosts.',
    tipTr: 'Altın, Buğday, Odun veya Taş’a üst bardan tıklayarak da +500 destek alabilirsin.',
    tipEn: 'Tap Gold, Wheat, Timber, or Stone on the top bar for +500 extra supply boosts.',
  },
  {
    id: 'divan',
    selector: '[data-tour="divan"]',
    view: 'castle',
    titleTr: '7. Divan · Fermanlar & Madalyalar',
    titleEn: '7. Divan · Decrees & Medals',
    bodyTr: 'Divan’dan Siper, Talim ve Menzil fermanları ilan edebilir, tek görevlik işçi ekleyebilir ve başardığın madalyaların ödüllerini toplayabilirsin.',
    bodyEn: 'Issue defense, training, or marching decrees, add temporary workers, and claim earned campaign medals in the Divan.',
    tipTr: 'Büyük kuşatmalar öncesi ferman kullanmak zayiatı azaltır.',
    tipEn: 'Issuing a decree before tough sieges lowers casualties.',
  },
  {
    id: 'meydan',
    selector: '[data-tour="meydan"]',
    view: 'castle',
    titleTr: '8. Meydan · Sıralama, Rakip & Mağaza',
    titleEn: '8. Arena · Rankings, Rivals & Store',
    bodyTr: 'Dünya sıralaması, 7 Bölge Fatihi durumu, rakip beylikler, savaş tarihçesi ve kalıcı mağaza paketlerinin hepsi Meydan’dadır.',
    bodyEn: 'Global rankings, 7 Regions progress, rival beyliks, war chronicle, and permanent Store packs are all inside the Arena.',
    tipTr: 'İttifak Merkezi’nden ücretsiz profil açınca gerçek dünya sıran görünür.',
    tipEn: 'Create a free profile in the Alliance Center to appear on the global leaderboard.',
  },
  {
    id: 'istanbul',
    selector: '[data-tour="istanbul"]',
    view: 'castle',
    titleTr: '9. Büyük Hedef: İstanbul (81. İl · 7 Aşama)',
    titleEn: '9. Grand Goal: İstanbul (81st Province · 7 Stages)',
    bodyTr: '80 ili fethettikten sonra 7 aşamalı İstanbul kuşatması açılır! 5/5 dengeli birlik sınıfı ve en az 5 hasarsız gemi hazırla. İstanbul’da oran gösterilmez — zafer son stratejine bağlıdır!',
    bodyEn: 'After 80 provinces, the 7-stage İstanbul siege unlocks! Prepare 5/5 balanced unit classes and 5+ intact ships. No win odds are shown — victory depends on your final strategy!',
    tipTr: 'Artık hazırsın — sağ/sol butonlara tıklayınca her pencerenin üstünde kısa rehber de göreceksin!',
    tipEn: 'You are ready — every side-dock window also shows a short guide strip at the top!',
  },
]

const idx = ref(0)
const spot = ref<{ x: number; y: number; w: number; h: number } | null>(null)
const cur = computed(() => steps[idx.value])

function measure() {
  if (!props.active) return
  const el = document.querySelector(cur.value.selector) as HTMLElement | null
  if (!el) {
    spot.value = null
    return
  }
  const r = el.getBoundingClientRect()
  const pad = cur.value.id === 'castle' ? -24 : 5
  spot.value = {
    x: Math.max(4, r.left - pad),
    y: Math.max(4, r.top - pad),
    w: Math.max(40, Math.min(window.innerWidth - 8, r.width + pad * 2)),
    h: Math.max(36, Math.min(window.innerHeight - 8, r.height + pad * 2)),
  }
}

const balloonStyle = computed(() => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 900
  const vh = typeof window !== 'undefined' ? window.innerHeight : 500
  const bw = Math.min(340, vw - 24)
  if (!spot.value || cur.value.id === 'castle') {
    return {
      width: bw + 'px',
      left: Math.round((vw - bw) / 2) + 'px',
      bottom: '18px',
      top: 'auto',
    }
  }
  const s = spot.value
  // Place smartly away from the spotlighted button so the user clearly sees it!
  if (s.x < vw * 0.35 && s.w < vw * 0.4) {
    // Spotlight is on LEFT dock -> place balloon to the RIGHT
    const left = Math.min(vw - bw - 12, s.x + s.w + 14)
    const top = Math.max(12, Math.min(vh - 195, s.y + s.h / 2 - 78))
    return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
  }
  if (s.x + s.w > vw * 0.65 && s.w < vw * 0.4) {
    // Spotlight is on RIGHT dock -> place balloon to the LEFT
    const left = Math.max(12, s.x - bw - 14)
    const top = Math.max(12, Math.min(vh - 195, s.y + s.h / 2 - 78))
    return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
  }
  // Top HUD pill -> place balloon right below
  const left = Math.max(12, Math.min(vw - bw - 12, s.x))
  const top = Math.min(vh - 195, s.y + s.h + 14)
  return { width: bw + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' }
})

const arrowSide = computed<'left' | 'right' | 'top' | 'none'>(() => {
  if (!spot.value || cur.value.id === 'castle') return 'none'
  const vw = typeof window !== 'undefined' ? window.innerWidth : 900
  const s = spot.value
  if (s.x < vw * 0.35 && s.w < vw * 0.4) return 'left'
  if (s.x + s.w > vw * 0.65 && s.w < vw * 0.4) return 'right'
  return 'top'
})

function syncStep() {
  if (!props.active) return
  if (cur.value.view) emit('switchView', cur.value.view)
  nextTick(() => {
    window.setTimeout(measure, 90)
  })
}

function next() {
  playSfx('select')
  if (idx.value >= steps.length - 1) {
    emit('close')
    return
  }
  idx.value++
  syncStep()
}

function prev() {
  if (idx.value <= 0) return
  playSfx('click')
  idx.value--
  syncStep()
}

function skip() {
  playSfx('click')
  emit('close')
}

watch(() => props.active, (on) => {
  if (on) {
    idx.value = 0
    syncStep()
  }
})

onMounted(() => {
  if (props.active) syncStep()
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
})
</script>

<template>
<Teleport to="body">
<div v-if="active" class="tour-root" role="dialog" aria-modal="true" :aria-label="L('Oyun Rehberi', 'Guided Tour')">
  <!-- Dim scrim (transparent when spotlight provides the true cutout) -->
  <div class="tour-scrim" :class="{dim:!spot}" @click="next"/>
  <div
    v-if="spot"
    class="tour-spot"
    :style="{ left: spot.x + 'px', top: spot.y + 'px', width: spot.w + 'px', height: spot.h + 'px' }"
    @click="next"
  />

  <!-- Speech Balloon Callout -->
  <div class="tour-balloon" :class="'arr-' + arrowSide" :style="balloonStyle" @click.stop>
    <div class="tb-head">
      <span class="tb-pill"><Compass :size="13"/> {{ L('VEZİR REHBERİ', 'VIZIER GUIDE') }} · {{ idx + 1 }}/{{ steps.length }}</span>
      <button type="button" class="tb-x" @click="skip" :aria-label="L('Rehberi Kapat', 'Close Guide')"><X :size="14"/></button>
    </div>
    <h4>{{ L(cur.titleTr, cur.titleEn) }}</h4>
    <p class="tb-body">{{ L(cur.bodyTr, cur.bodyEn) }}</p>
    <div class="tb-tip"><Sparkles :size="12"/> <span>{{ L(cur.tipTr, cur.tipEn) }}</span></div>
    <div class="tb-foot">
      <button type="button" class="tb-skip" @click="skip">{{ L('Atla', 'Skip') }}</button>
      <div class="tb-nav">
        <button v-if="idx > 0" type="button" class="tb-btn" @click="prev"><ChevronLeft :size="14"/> {{ L('Geri', 'Back') }}</button>
        <button type="button" class="tb-btn gold" @click="next">
          {{ idx === steps.length - 1 ? L('Fethe Başla!', 'Begin Conquest!') : L('İleri', 'Next') }}
          <ChevronRight v-if="idx < steps.length - 1" :size="14"/>
        </button>
      </div>
    </div>
  </div>
</div>
</Teleport>
</template>

<style scoped>
.tour-root{position:fixed;inset:0;z-index:130;pointer-events:auto;font-family:var(--font-ui)}
.tour-scrim{position:fixed;inset:0;background:transparent}
.tour-scrim.dim{background:rgba(3,12,18,.62)}
.tour-spot{
  position:fixed;
  border-radius:14px;
  border:2.5px solid #ffe08a;
  box-shadow:0 0 0 9999px rgba(3,12,18,.66), 0 0 22px rgba(255,214,112,.78);
  background:transparent;
  cursor:pointer;
  transition:all .28s ease;
  animation:tourPulse 1.6s ease-in-out infinite alternate;
}
.tour-balloon{
  position:fixed;
  z-index:132;
  max-height:calc(100vh - 24px);
  overflow-y:auto;
  padding:11px 13px;
  border-radius:14px;
  background:linear-gradient(155deg,#133642,#081d26);
  border:1.5px solid #f0c670;
  box-shadow:0 16px 44px rgba(0,0,0,.78);
  color:#fff5dc;
  display:grid;
  gap:6px;
  box-sizing:border-box;
  transition:left .25s ease, top .25s ease;
}
.tour-balloon::before{
  content:'';
  position:absolute;
  width:12px;
  height:12px;
  background:#11323d;
  border-left:1.5px solid #f0c670;
  border-top:1.5px solid #f0c670;
  display:none;
}
.tour-balloon.arr-left::before{display:block;left:-7px;top:36px;transform:rotate(-45deg)}
.tour-balloon.arr-right::before{display:block;right:-7px;top:36px;transform:rotate(135deg)}
.tour-balloon.arr-top::before{display:block;left:28px;top:-7px;transform:rotate(45deg)}
.tb-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
.tb-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe296;font-size:10px;font-weight:800;letter-spacing:.4px}
.tb-x{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#ffebb8;cursor:pointer}
.tour-balloon h4{margin:0;font:700 var(--fs-md) var(--font-display);color:#ffe7a6;line-height:1.18}
.tb-body{margin:0;font-size:var(--fs-xs);color:#dff2ec;line-height:1.38}
.tb-tip{display:flex;align-items:flex-start;gap:5px;padding:5px 8px;border-radius:8px;background:rgba(104,242,194,.12);border:1px solid rgba(104,242,194,.34);color:#9ef7d6;font-size:var(--fs-2xs);font-weight:700;line-height:1.3}
.tb-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px}
.tb-skip{padding:4px 8px;min-height:28px;border-radius:8px;border:0;background:transparent;color:#9fc5bd;font-size:var(--fs-xs);font-weight:700;cursor:pointer}
.tb-nav{display:inline-flex;align-items:center;gap:6px}
.tb-btn{display:inline-flex;align-items:center;gap:4px;min-height:30px;padding:5px 10px;border-radius:9px;border:1px solid #48737d;background:#10323c;color:#e6f6f2;font-size:var(--fs-xs);font-weight:800;cursor:pointer}
.tb-btn.gold{background:linear-gradient(135deg,#ffe296,#d69236);border-color:#fff2c2;color:#261405}
@keyframes tourPulse{from{border-color:#ffe08a}to{border-color:#82f5cb}}
</style>
