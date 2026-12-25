<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Crown, ChevronRight, X, Volume2, VolumeX } from 'lucide-vue-next'
import { playSfx, soundEnabled, toggleSound } from '../game/fx'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const act = ref(0)
let timers: number[] = []

function clearTimers() {
  timers.forEach((t) => clearTimeout(t))
  timers = []
}

function startSequence() {
  clearTimers()
  act.value = 0
  playSfx('horn')
  timers.push(
    window.setTimeout(() => {
      act.value = 1
      playSfx('select')
    }, 4600),
    window.setTimeout(() => {
      act.value = 2
      playSfx('victory')
    }, 9000)
  )
}

function advance() {
  if (act.value < 2) {
    clearTimers()
    act.value++
    playSfx(act.value === 2 ? 'victory' : 'select')
    if (act.value === 1) {
      timers.push(
        window.setTimeout(() => {
          act.value = 2
          playSfx('victory')
        }, 4400)
      )
    }
  } else {
    finish()
  }
}

function finish() {
  clearTimers()
  try {
    localStorage.setItem('tf-intro-seen', '1')
  } catch {}
  playSfx('horn')
  emit('close')
}

function onKey(e: KeyboardEvent) {
  if (!props.open) return
  if (e.key === 'Escape') finish()
  else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
    e.preventDefault()
    advance()
  }
}

watch(
  () => props.open,
  (val) => {
    if (val) startSequence()
    else clearTimers()
  },
  { immediate: true }
)

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  clearTimers()
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="cinema-fade">
      <div v-if="open" class="cinema" role="dialog" aria-modal="true" aria-label="Türkiye Fethi Açılış Jeneriği">
        <!-- Top Controls -->
        <div class="cinema-top">
          <button type="button" class="c-btn" @click="toggleSound" :aria-label="soundEnabled ? 'Sesi kapat' : 'Sesi aç'">
            <component :is="soundEnabled ? Volume2 : VolumeX" :size="16" />
          </button>
          <button type="button" class="c-btn skip" @click="finish">
            Jeneriği Geç <X :size="15" />
          </button>
        </div>

        <!-- Atmospheric Istanbul Skyline & Rising Crescent SVG -->
        <svg class="skyline" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <radialGradient id="crescentGlow" cx="50%" cy="38%" r="48%">
              <stop offset="0%" stop-color="#ffd978" stop-opacity=".35" />
              <stop offset="60%" stop-color="#b85a2a" stop-opacity=".12" />
              <stop offset="100%" stop-color="#041016" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="bosphorus" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#143542" />
              <stop offset="100%" stop-color="#051218" />
            </linearGradient>
          </defs>
          <rect width="1200" height="500" fill="url(#crescentGlow)" />
          <!-- Rising Golden Crescent -->
          <g class="moon-rise" transform="translate(600 135)">
            <path d="M18 -56 A58 58 0 1 0 18 56 A46 46 0 1 1 18 -56 Z" fill="#f7cf77" opacity=".88" />
          </g>
          <!-- Drifting Golden Embers -->
          <circle v-for="i in 18" :key="i" class="c-ember" :cx="50 + i * 64" :cy="360 - (i % 4) * 55" :r="1.8 + (i % 3) * 0.8" fill="#ffe294" :style="{ animationDelay: -i * 0.45 + 's' }" />
          <!-- Historic Istanbul Minarets & Domes Silhouette -->
          <path
            fill="#071820"
            d="M0 405 L95 405 L110 385 L150 385 L165 405 L245 405 L252 292 L258 292 L263 405 L286 405 Q325 322 364 405 L388 405 L394 282 L400 282 L406 405 L475 405 L485 375 L515 375 L525 405 L546 405 L551 245 L558 245 L563 405 L575 405 Q628 286 680 405 L694 405 L699 245 L706 245 L711 405 L765 405 L778 360 L815 360 L828 405 L888 405 L895 270 L908 250 L921 270 L928 405 L1015 405 Q1055 340 1095 405 L1200 405 V500 H0 Z"
          />
          <!-- Bosphorus Waters & Shimmer -->
          <rect y="405" width="1200" height="95" fill="url(#bosphorus)" />
          <path class="water-glint" d="M260 428 H440 M510 442 H710 M790 426 H940 M360 462 H620" stroke="#f5cf7a" stroke-width="2" stroke-linecap="round" opacity=".32" />
        </svg>

        <!-- Center Theatrical Content -->
        <div class="cinema-stage" @click="advance">
          <Transition name="act-swap" mode="out-in">
            <!-- ACT 1: HADITH-I SERIF -->
            <div v-if="act === 0" key="act0" class="act-box hadith">
              <div class="ornament">✦ &nbsp; FETHİN MÜJDESİ &nbsp; ✦</div>
              <blockquote>
                “Kostantiniyye mutlaka fethedilecektir.<br />
                Onu fetheden komutan ne güzel komutan,<br />
                o ordu ne güzel ordudur.”
              </blockquote>
              <cite>— Hadis-i Şerif · Ahmed b. Hanbel, Müsned</cite>
            </div>

            <!-- ACT 2: AGE OF EMPIRES STYLE CHRONICLE -->
            <div v-else-if="act === 1" key="act1" class="act-box chronicle">
              <div class="ornament">⚔ &nbsp; ANADOLU’DAN BOĞAZ’A &nbsp; ⚔</div>
              <p class="lead">
                Anadolu’nun dört bir yanında, İstanbul’a eşit mesafedeki uç beyliklerinden sancaklar yükseliyor...
              </p>
              <p class="sub">
                Kaleni kur, ilimle ordunu güçlendir, 80 ili aş ve tarih boyunca en büyük hedef olan
                <strong>81. Fetih — İstanbul</strong> surlarına yürü!
              </p>
              <p class="aoe-quote">“Kılıç keskin, ilim kılıçtan keskindir; sabır ise en sağlam surdur.”</p>
            </div>

            <!-- ACT 3: GRAND TITLE REVEAL -->
            <div v-else key="act2" class="act-box title-reveal" @click.stop>
              <div class="crest-ring"><Crown :size="44" /></div>
              <h1>TÜRKİYE FETHİ</h1>
              <p class="subtitle">81 İL &nbsp;·&nbsp; 973 İLÇE &nbsp;·&nbsp; SON HEDEF: İSTANBUL</p>
              <button type="button" class="enter-btn" @click="finish">
                Sefere Başla <ChevronRight :size="20" />
              </button>
            </div>
          </Transition>

          <!-- Act Progress Dots -->
          <div class="act-dots" @click.stop>
            <button v-for="i in 3" :key="i" type="button" :class="{ active: act === i - 1, done: act > i - 1 }" :aria-label="'Sahne ' + i" @click="act = i - 1" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cinema {
  position: fixed;
  inset: 0;
  z-index: 9998;
  display: grid;
  place-items: center;
  background: radial-gradient(ellipse at 50% 35%, #163642 0%, #071920 55%, #030b10 100%);
  color: #f8ecd2;
  overflow: hidden;
}

.cinema-top {
  position: absolute;
  top: 18px;
  right: 22px;
  z-index: 4;
  display: flex;
  gap: 8px;
}

.c-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 13px;
  border-radius: 999px;
  background: rgba(9, 28, 36, 0.78);
  border: 1px solid rgba(244, 200, 117, 0.38);
  color: #ffe8b3;
  font-size: 13px;
  font-weight: 600;
}

.c-btn:hover {
  background: rgba(244, 200, 117, 0.22);
  border-color: #f7cf77;
}

.skyline {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.cinema-stage {
  position: relative;
  z-index: 3;
  width: min(760px, 92vw);
  text-align: center;
  padding: 24px 16px 64px;
  cursor: pointer;
}

.act-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.ornament {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 3px;
  color: #e6be72;
}

.hadith blockquote {
  margin: 0;
  font-family: Georgia, serif;
  font-size: clamp(22px, 3.6vw, 38px);
  line-height: 1.48;
  color: #fff3d2;
  text-shadow: 0 4px 28px rgba(0, 0, 0, 0.72), 0 0 24px rgba(245, 206, 128, 0.25);
}

.hadith cite {
  font-style: normal;
  font-size: 14px;
  letter-spacing: 0.8px;
  color: #d7be8c;
}

.chronicle .lead {
  margin: 0;
  font-family: Georgia, serif;
  font-size: clamp(20px, 2.8vw, 30px);
  line-height: 1.45;
  color: #fff2d4;
}

.chronicle .sub {
  margin: 0;
  font-size: clamp(15px, 1.8vw, 18px);
  line-height: 1.6;
  color: #c8ded8;
  max-width: 620px;
}

.chronicle strong {
  color: #ffd97d;
}

.aoe-quote {
  margin: 8px 0 0;
  padding: 10px 18px;
  border-radius: 999px;
  background: rgba(244, 200, 117, 0.12);
  border: 1px solid rgba(244, 200, 117, 0.3);
  font-style: italic;
  font-size: 14px;
  color: #ffe3a0;
}

.title-reveal {
  cursor: default;
}

.crest-ring {
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245, 206, 128, 0.25), rgba(16, 52, 58, 0.9));
  border: 2px solid #f7cf77;
  color: #ffe294;
  box-shadow: 0 0 42px rgba(247, 207, 119, 0.35);
}

.title-reveal h1 {
  margin: 4px 0 0;
  font-family: Georgia, serif;
  font-size: clamp(38px, 6.2vw, 72px);
  letter-spacing: 0.08em;
  color: #fff4d6;
  text-shadow: 0 6px 32px rgba(0, 0, 0, 0.68);
}

.subtitle {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 2.8px;
  color: #e6c178;
}

.enter-btn {
  margin-top: 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 30px;
  border-radius: 999px;
  background: linear-gradient(135deg, #f9d889, #dfa140);
  color: #1c1509;
  font-size: 16px;
  font-weight: 800;
  box-shadow: 0 12px 32px rgba(223, 161, 64, 0.42);
}

.enter-btn:hover {
  transform: translateY(-2px) scale(1.02);
  filter: brightness(1.06);
}

.act-dots {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 32px;
}

.act-dots button {
  width: 34px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  padding: 0;
}

.act-dots button.done {
  background: rgba(122, 230, 180, 0.65);
}

.act-dots button.active {
  background: #f7cf77;
}

@media (prefers-reduced-motion: no-preference) {
  .cinema-fade-enter-active,
  .cinema-fade-leave-active {
    transition: opacity 0.45s ease;
  }
  .cinema-fade-enter-from,
  .cinema-fade-leave-to {
    opacity: 0;
  }
  .act-swap-enter-active,
  .act-swap-leave-active {
    transition: opacity 0.55s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .act-swap-enter-from {
    opacity: 0;
    transform: translateY(18px);
  }
  .act-swap-leave-to {
    opacity: 0;
    transform: translateY(-16px);
  }
  .c-ember {
    animation: emberRise 5.5s ease-in-out infinite;
  }
  .water-glint {
    animation: waterPulse 3.6s ease-in-out infinite alternate;
  }
  .moon-rise {
    animation: moonFloat 6s ease-in-out infinite alternate;
  }
  @keyframes emberRise {
    0% { opacity: 0; transform: translate(0, 18px); }
    40% { opacity: 0.78; }
    100% { opacity: 0; transform: translate(20px, -95px); }
  }
  @keyframes waterPulse {
    from { opacity: 0.18; }
    to { opacity: 0.48; }
  }
  @keyframes moonFloat {
    from { transform: translate(600px, 140px); }
    to { transform: translate(600px, 128px); }
  }
}
</style>
