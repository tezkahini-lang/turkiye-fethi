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
    titleTr: '1. Hanlık Kalen & Yapılar',
    titleEn: '1. Your Castle & Workshops',
    bodyTr: 'Burası Hanlığının merkezidir! Başlangıçta açık olan Tarla, Oduncu, Taş Ocağı ve Ev’e tıklayarak yükselt; kaynaklar otomatik olarak hazinene eklenir.',
    bodyEn: 'This is the heart of your Khanate! Tap your unlocked Farm, Lumber Mill, Quarry, and House to upgrade them — supplies accumulate automatically.',
    tipTr: 'Önce Tarla, Oduncu ve Taş Ocağı’nı yükselt. İç Kale yükseltmesi il fethiyle, Darphane ise Kale Sv. 3’te açılır.',
    tipEn: 'Upgrade Farm, Lumber Mill, and Quarry first. Inner Keep upgrades unlock with province conquests, and the Mint opens at Keep Lv. 3.',
  },
  {
    id: 'army',
    selector: '[data-tour="army"]',
    view: 'castle',
    titleTr: '2. Kışla · Ordunu Yetiştir',
    titleEn: '2. Barracks · Train Your Army',
    bodyTr: 'Buraya tıklayıp Kışla’dan asker yetiştir! İç Kale seviyen ve fethettiğin kaleler arttıkça Akıncı Sipahi, Tüfekli Yeniçeri, Lağımcı ve Topçu ocakları açılır.',
    bodyEn: 'Tap here to train troops in your Barracks! As your Keep grows and you conquer castles, Akinci Cavalry, Janissary Musketeers, Sappers, and Artillery unlock.',
    tipTr: 'Sefere çıkmadan önce kadronu doldurmayı unutma.',
    tipEn: 'Fill your army slots before launching a siege.',
  },
  {
    id: 'map',
    selector: '[data-tour="map"]',
    view: 'map',
    titleTr: '3. Türkiye Haritası & Sınırlar',
    titleEn: '3. Map of Türkiye & Frontiers',
    bodyTr: 'Haritada tüm 81 ili, doğal gölleri ve büyük nehirleri görürsün! İçi boş üçgenler (△) elçi bekleyen kaleleri, içi dolu üçgenler (▲) ise kuşatmaya hazır kaleleri gösterir.',
    bodyEn: 'Explore all 81 provinces, natural lakes, and major rivers! Hollow triangles (△) mark castles awaiting an envoy; filled triangles (▲) are ready for siege.',
    tipTr: 'Yakınlaştırıp istediğin kaleye doğrudan tıklayarak emir verebilirsin.',
    tipEn: 'Zoom in and tap any castle directly to send envoys or launch sieges.',
  },
  {
    id: 'targets',
    selector: '[data-tour="targets"]',
    view: 'map',
    titleTr: '4. Sefer & Elçi Gönderimi',
    titleEn: '4. Campaigns & Envoys',
    bodyTr: 'Saldıracağın sınır kalesine önce buradan Elçi gönder! Ardından ordunu sefere çıkar. Kıyı illerine ulaştığında Liman kurup donanmayla denizden de kuşatma yapabilirsin.',
    bodyEn: 'Send an Envoy to border castles first, then launch your march! Once you reach coastal provinces, build a Harbor to siege by sea.',
    tipTr: 'Elçi gönderdiğin bazı küçük kaleler savaşmadan da teslim olabilir!',
    tipEn: 'Some smaller fortresses may surrender peacefully to your envoy!',
  },
  {
    id: 'quiz',
    selector: '[data-tour="quiz"]',
    view: 'map',
    titleTr: '5. Tarih Meydanı · Savaş Bonusu',
    titleEn: '5. History Arena · Battle Bonus',
    bodyTr: 'Kuşatmaya çıkmadan önce buraya tıkla! Osmanlı ve Anadolu tarihinden soruyu doğru yanıtlayarak sıradaki seferde orduna ek güç ve güvenli yürüyüş kazandır.',
    bodyEn: 'Tap here before marching! Answer an Ottoman history question correctly to grant your next campaign extra battle power and safe passage.',
    tipTr: 'Her seferden önce tarih bonusunu kontrol et.',
    tipEn: 'Check your History bonus before every major siege.',
  },
  {
    id: 'treasury',
    selector: '[data-tour="treasury"]',
    view: 'castle',
    titleTr: '6. Hazine, Sandık & Görevler',
    titleEn: '6. Treasury, Chests & Quests',
    bodyTr: 'Kazandığın savaş sandıklarını buradan aç, komşu ilçelere izci gönder ve günlük görev ödüllerini topla!',
    bodyEn: 'Open your war chests here, dispatch scouts to neighboring districts, and claim daily decree rewards!',
    tipTr: 'Sağ üstteki Meydan bölümünden canlı sıralamaları ve 7 Bölge durumunu takip et.',
    tipEn: 'Check the Arena tab above to track online rankings and all 7 Regions.',
  },
  {
    id: 'istanbul',
    selector: '[data-tour="istanbul"]',
    view: 'castle',
    titleTr: '7. Büyük Hedef: İstanbul (7 Aşama)',
    titleEn: '7. Grand Goal: İstanbul (7 Stages)',
    bodyTr: 'Asıl hedefin sol üstteki bu mühürdür Hünkârım! Rakip beylikler de İstanbul için çarpışıyor. Rumeli Hisarı’nı kur, gemileri Haliç’e indir, Şahi toplarıyla İstanbul’u fethet ve FATİH ol!',
    bodyEn: 'Here lies your ultimate destiny, my Sultan! Rival beyliks also race for İstanbul. Build Rumeli Hisarı, haul ships into the Golden Horn, breach the walls with Shahi cannons, and claim the title of FATİH!',
    tipTr: 'Artık hazırsın — sancağını kaldır ve fethe başla!',
    tipEn: 'You are ready — raise your banner and begin the conquest!',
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
