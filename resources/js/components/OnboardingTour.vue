<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Compass, Map as MapIcon, Castle, Swords, GraduationCap, Crown, ChevronRight, ChevronLeft, X, Sparkles } from 'lucide-vue-next'
import { playSfx, triggerBurst } from '../game/fx'

const props = defineProps<{ open: boolean; signed: boolean }>()
const emit = defineEmits<{ close: [] }>()

interface TourStep {
  id: string
  title: string
  body: string
  actionHint: string
  selector?: string
  icon: any
}

const steps = computed<TourStep[]>(() => [
  {
    id: 'welcome',
    title: 'Türkiye Fethi’ne Hoş Geldin!',
    body: '81 il ve 973 ilçeden oluşan kalıcı bir strateji dünyasındasın. Haritada genişle, kaleni büyüt, bilgiyle güçlen ve valiliğe yüksel.',
    actionHint: 'Kısa turu takip ederek tıklanacak alanları 30 saniyede öğren.',
    selector: '.world',
    icon: Compass,
  },
  {
    id: 'modes',
    title: 'Dört Ana Sekme — Her Şey Yerinde',
    body: 'Üstteki 4 sekme tüm oyunu net biçimde ayırır: Harita’da keşfet ve hedef seç, Kale’de üret ve yükselt, Ordu & Sefer’de birlik eğitip savaş, Divan’da sandık, lonca ve sıralamaları yönet.',
    actionHint: 'Artık her ekran tek bir işe odaklanır!',
    selector: '.modes',
    icon: MapIcon,
  },
  {
    id: 'map',
    title: 'Haritada Hedef Seç ve Keşfet',
    body: 'Bir ile veya ilçeye tıklayarak sınırları yakınlaştır. Yeşil bölgeler başlangıç ilçeleri, turuncu bölgeler senin toprakların, turkuaz bölgeler ise komşularındır.',
    actionHint: 'Tıkla: Başlangıç ilçeni seçtikten sonra komşu bir ilçeye dokun.',
    selector: '.world',
    icon: Castle,
  },
  {
    id: 'learn',
    title: 'Bilgiyle Ordunu Güçlendir (+%30)',
    body: 'Seçtiğin komşu ilçenin dersini okuyup 10 soruluk sınavdan en az 8 doğru yaparsan, o ilçeye yapacağın kuşatmada +%10 ile +%30 arası ek ordu gücü kazanırsın.',
    actionHint: 'Tıkla: İlçe detayındaki "Öğren" kartını aç.',
    selector: '.learning',
    icon: GraduationCap,
  },
  {
    id: 'siege',
    title: 'Kışla ve Üç Dalgalı Kuşatma',
    body: 'Kışlada Azap, Yeniçeri, Sipahi ve Topçu eğit. Komutanını ve ordunu seçip komşu kaleye üç dalgalı kuşatma başlat!',
    actionHint: 'Tıkla: Kuşatma sırasında Hücum, Kuleleri Sustur veya Kalkan Düzeni emri ver.',
    selector: '#sefer',
    icon: Swords,
  },
  {
    id: 'finish',
    title: 'Sancağın Hazır, Komutan!',
    body: 'Kalende biriken üretimi toplamayı, Divan’daki günlük sandıklarını açmayı ve Fetih Pusulası’ndan sıradaki hedefini takip etmeyi unutma.',
    actionHint: 'Rehbere istediğin zaman üst çubuktaki "Rehber" butonundan yeniden ulaşabilirsin.',
    selector: '.momentum-bar',
    icon: Crown,
  },
])

const index = ref(0)
const rect = ref<{ top: number; left: number; width: number; height: number } | null>(null)
const current = computed(() => steps.value[index.value])
const isLast = computed(() => index.value === steps.value.length - 1)

const spotlightStyle = computed(() => {
  if (!rect.value) return {}
  const pad = 8
  return {
    top: `${rect.value.top - pad}px`,
    left: `${rect.value.left - pad}px`,
    width: `${rect.value.width + pad * 2}px`,
    height: `${rect.value.height + pad * 2}px`,
  }
})

const cardStyle = computed(() => {
  if (!rect.value || typeof window === 'undefined') {
    return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
  }
  const cardW = Math.min(400, window.innerWidth - 28)
  const cardH = 250
  const spaceBelow = window.innerHeight - (rect.value.top + rect.value.height)
  const spaceAbove = rect.value.top

  let top = Math.max(16, window.innerHeight / 2 - cardH / 2)
  if (spaceBelow >= cardH + 24) {
    top = rect.value.top + rect.value.height + 18
  } else if (spaceAbove >= cardH + 24) {
    top = rect.value.top - cardH - 18
  } else {
    top = Math.max(16, Math.min(window.innerHeight - cardH - 16, window.innerHeight - cardH - 22))
  }

  const idealLeft = rect.value.left + rect.value.width / 2 - cardW / 2
  const left = Math.max(14, Math.min(window.innerWidth - cardW - 14, idealLeft))

  return {
    top: `${top}px`,
    left: `${left}px`,
    width: `${cardW}px`,
  }
})

function measure(scroll = false) {
  if (!props.open) return
  const sel = current.value?.selector
  if (!sel) {
    rect.value = null
    return
  }
  const el = document.querySelector<HTMLElement>(sel)
  if (!el || el.offsetParent === null) {
    rect.value = null
    return
  }
  if (scroll) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => measure(false), 340)
  }
  const b = el.getBoundingClientRect()
  if (b.width < 10 || b.height < 10) {
    rect.value = null
    return
  }
  rect.value = { top: b.top, left: b.left, width: b.width, height: b.height }
}

function next() {
  playSfx('select')
  if (isLast.value) {
    finish()
    return
  }
  index.value++
}

function prev() {
  if (index.value > 0) {
    playSfx('click')
    index.value--
  }
}

function finish() {
  try { localStorage.setItem('tf-tour-done', '1') } catch {}
  playSfx('pass')
  triggerBurst('spark')
  emit('close')
}

function onKey(e: KeyboardEvent) {
  if (!props.open) return
  if (e.key === 'Escape') finish()
  else if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') prev()
}

const onViewportChange = () => measure(false)

watch(
  () => props.open,
  async (val) => {
    if (val) {
      index.value = 0
      await nextTick()
      measure(true)
    } else {
      rect.value = null
    }
  }
)

watch(index, async () => {
  await nextTick()
  measure(true)
})

onMounted(() => {
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="tour-fade">
      <div v-if="open" class="tour-layer" role="dialog" aria-modal="true" :aria-label="current.title">
        <div v-if="!rect" class="tour-dim" @click="finish" />
        <div v-else class="tour-spotlight" :style="spotlightStyle" aria-hidden="true" />

        <div class="tour-card" :style="cardStyle">
          <div class="tour-top">
            <span class="tour-badge">
              <component :is="current.icon" :size="15" />
              Adım {{ index + 1 }} / {{ steps.length }}
            </span>
            <button type="button" class="tour-close" aria-label="Rehberi kapat" @click="finish">
              <X :size="18" />
            </button>
          </div>

          <h3>{{ current.title }}</h3>
          <p class="tour-desc">{{ current.body }}</p>
          <p class="tour-hint"><Sparkles :size="14" /> {{ current.actionHint }}</p>

          <div class="tour-dots" aria-hidden="true">
            <span v-for="(s, i) in steps" :key="s.id" :class="{ active: i === index, done: i < index }" />
          </div>

          <div class="tour-actions">
            <button type="button" class="tour-skip" @click="finish">Geç</button>
            <div class="tour-nav">
              <button v-if="index > 0" type="button" class="tour-btn ghost" @click="prev">
                <ChevronLeft :size="16" /> Geri
              </button>
              <button type="button" class="tour-btn primary" @click="next">
                {{ isLast ? 'Oyuna Başla!' : 'Sonraki' }}
                <ChevronRight v-if="!isLast" :size="16" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.tour-layer {
  position: fixed;
  inset: 0;
  z-index: 9980;
  pointer-events: auto;
}

.tour-dim {
  position: fixed;
  inset: 0;
  background: rgba(4, 18, 24, 0.74);
  backdrop-filter: blur(2px);
}

.tour-spotlight {
  position: fixed;
  border-radius: 16px;
  border: 2px solid #ffe08a;
  box-shadow: 0 0 0 9999px rgba(4, 18, 24, 0.74), 0 0 28px rgba(255, 224, 138, 0.45);
  pointer-events: none;
  transition: top 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    left 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.tour-card {
  position: fixed;
  background: linear-gradient(165deg, #12373e, #0a2228);
  color: #f8eed7;
  border: 1px solid rgba(244, 200, 117, 0.55);
  border-radius: 18px;
  padding: 20px;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.6);
  transition: top 0.32s cubic-bezier(0.22, 1, 0.36, 1), left 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.tour-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.tour-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(244, 200, 117, 0.16);
  border: 1px solid rgba(244, 200, 117, 0.38);
  color: #ffe299;
  font-size: 12px;
  font-weight: 700;
}

.tour-close {
  color: #b7d2cb;
  padding: 4px;
  border-radius: 8px;
  display: flex;
}

.tour-close:hover {
  color: #fff4da;
  background: rgba(255, 255, 255, 0.08);
}

.tour-card h3 {
  margin: 0 0 8px;
  font-family: Georgia, serif;
  font-size: 21px;
  font-weight: 600;
  color: #fff3d4;
}

.tour-desc {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.55;
  color: #cde0da;
}

.tour-hint {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin: 0 0 14px;
  padding: 9px 11px;
  border-radius: 10px;
  background: rgba(244, 200, 117, 0.1);
  border: 1px solid rgba(244, 200, 117, 0.22);
  color: #ffe29c;
  font-size: 12.5px;
  line-height: 1.45;
}

.tour-hint svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.tour-dots {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}

.tour-dots span {
  height: 5px;
  flex: 1;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  transition: background-color 0.25s ease;
}

.tour-dots span.done {
  background: rgba(114, 214, 173, 0.65);
}

.tour-dots span.active {
  background: #f5ce7f;
}

.tour-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.tour-skip {
  font-size: 13px;
  color: #9cbdb6;
  padding: 6px 8px;
}

.tour-skip:hover {
  color: #fff3d4;
}

.tour-nav {
  display: flex;
  gap: 8px;
}

.tour-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 13.5px;
  font-weight: 700;
}

.tour-btn.ghost {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #e6f2ee;
}

.tour-btn.primary {
  background: linear-gradient(135deg, #f5ce80, #dfa346);
  color: #1f170b;
  box-shadow: 0 6px 16px rgba(223, 163, 70, 0.3);
}

@media (prefers-reduced-motion: no-preference) {
  .tour-fade-enter-active,
  .tour-fade-leave-active {
    transition: opacity 0.24s ease;
  }
  .tour-fade-enter-from,
  .tour-fade-leave-to {
    opacity: 0;
  }
}
</style>

