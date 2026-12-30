<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import FieldUnit from './FieldUnit.vue'
import { canAnimate, motionPaused } from './game/fx'
import { L } from './game/i18n'

const p = defineProps<{
  dx?: number
  dy?: number
  phase: 'out' | 'talk' | 'back'
  paused?: boolean
}>()

const gallop = ref(0)
const running = ref(false)
let frame = 0
let last = 0

const isRiding = computed(() => p.phase !== 'talk')
const dust = (i: number) => (gallop.value / 52 + i * 0.31) % 1

const vecDx = computed(() => p.dx ?? 1)
const vecDy = computed(() => p.dy ?? 0)
const goingLeft = computed(() => vecDx.value < 0)
const riderTilt = computed(() => {
  if (!isRiding.value) return 0
  const ax = Math.abs(vecDx.value)
  const ay = vecDy.value
  if (ax < 0.001 && Math.abs(ay) < 0.001) return 0
  const raw = (Math.atan2(ay, Math.max(0.01, ax)) * 180) / Math.PI
  return Math.max(-36, Math.min(36, raw * 0.55))
})

const labelText = computed(() => {
  if (p.phase === 'talk') return L('Görüşmede…', 'In Talks…')
  if (p.phase === 'back') return L('← Elçi Dönüyor', '← Returning')
  return L('Elçi Gidiyor →', 'Envoy Out →')
})

function stop() {
  cancelAnimationFrame(frame)
  frame = 0
  running.value = false
}
function loop(now: number) {
  if (document.hidden || p.paused || !isRiding.value || !canAnimate()) {
    stop()
    return
  }
  if (now - last >= 42) {
    // Fast messenger courier gallop (~2.2x quicker than heavy war column)
    gallop.value += Math.min(90, now - last) * 0.24
    last = now
  }
  frame = requestAnimationFrame(loop)
}
function sync() {
  stop()
  if (!document.hidden && !p.paused && isRiding.value && canAnimate()) {
    running.value = true
    last = performance.now()
    frame = requestAnimationFrame(loop)
  }
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
watch([motionPaused, () => p.paused, () => p.phase], sync)
onMounted(() => {
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener('change', sync)
  sync()
})
onUnmounted(() => {
  stop()
  document.removeEventListener('visibilitychange', sync)
  reduced.removeEventListener('change', sync)
})
</script>

<template>
  <g class="envoy-rider" role="img" :aria-label="labelText">
    <!-- Ground shadow -->
    <ellipse cx="0" cy="11" rx="18" ry="5" fill="#061922" opacity=".45" />

    <!-- Fast galloping Ottoman courier horseman -->
    <g :transform="'scale(' + (goingLeft ? -1 : 1) + ' 1) rotate(' + riderTilt.toFixed(1) + ')'">
      <!-- Speed lines & kicked-up dust trail while riding -->
      <g v-if="isRiding && running" opacity=".52">
        <ellipse
          v-for="j in 3"
          :key="'d' + j"
          :cx="-14 - dust(j) * 26"
          :cy="4 - dust(j) * 6"
          :rx="2.2 + dust(j) * 5.2"
          :ry="1.2 + dust(j) * 2.4"
          fill="#e6d6a8"
          :opacity="1 - dust(j)"
        />
        <line x1="-18" y1="-5" x2="-32" y2="-5" :stroke="phase === 'back' ? '#ffd978' : '#7ef7cf'" stroke-width="1.3" stroke-linecap="round" opacity=".65" />
        <line x1="-15" y1="-1" x2="-27" y2="-1" :stroke="phase === 'back' ? '#ffd978' : '#7ef7cf'" stroke-width="1.1" stroke-linecap="round" opacity=".5" />
      </g>

      <g transform="translate(2 2) scale(0.42)">
        <FieldUnit
          :kind="1"
          archetype="cavalry"
          :tier="1"
          :id="99"
          :travel="gallop"
          :moving="running && isRiding"
          :hit="false"
          :strike="false"
          :progress="0"
          :fallen="false"
        />
        <!-- Diplomatic pennant distinguishing the envoy from a war march -->
        <g :transform="'translate(0 ' + (running && isRiding ? Math.sin(gallop / 11) * 2.2 : 0) + ')'">
          <path d="M-4-22L-8-82" stroke="#2c221d" stroke-width="3.2" stroke-linecap="round" />
          <path
            :d="'M-8-79Q8 ' + (-82 + (running && isRiding ? Math.sin(gallop / 10) * 4 : 0)) + ' 24-73L16-66 25-60Q8-66-8-62Z'"
            :fill="phase === 'back' ? '#e6a83a' : '#1fc898'"
            stroke="#fff1c2"
            stroke-width="1.8"
          />
          <circle cx="3" cy="-71" r="3" fill="#fff7da" opacity=".92" />
        </g>
      </g>
    </g>

    <!-- Compact talk bubble shown only during the 3-second negotiation pause -->
    <g v-if="phase === 'talk'" transform="translate(15 -14)">
      <rect x="-11" y="-9" width="22" height="14" rx="4" fill="#0e333e" stroke="#ffe18a" stroke-width="1.2" />
      <path d="M-5 5L-9 9L-1 5Z" fill="#0e333e" stroke="#ffe18a" stroke-width="1" />
      <circle cx="-4.5" cy="-2" r="1.4" fill="#ffe49c" />
      <circle cx="0" cy="-2" r="1.4" fill="#ffe49c" />
      <circle cx="4.5" cy="-2" r="1.4" fill="#ffe49c" />
    </g>

    <!-- Upright readable status label -->
    <g transform="translate(0 -24)">
      <rect x="-34" y="-8" width="68" height="13" rx="6.5" fill="rgba(7,26,35,.88)" :stroke="phase === 'back' ? '#ffd978' : phase === 'talk' ? '#ffe59c' : '#7ef7cf'" stroke-width="1" />
      <text y="1.2" text-anchor="middle" :fill="phase === 'back' ? '#ffe6a3' : phase === 'talk' ? '#fff0bd' : '#a8ffe2'" font-size="8" font-weight="800">{{ labelText }}</text>
    </g>
  </g>
</template>
