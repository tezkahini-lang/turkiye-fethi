<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { Play, SkipForward, Volume2, VolumeX } from 'lucide-vue-next'
import trailerTrUrl from '../assets/video/intro_trailer_tr.mp4'
import trailerEnUrl from '../assets/video/intro_trailer_en.mp4'
import posterUrl from '../assets/video/intro_poster.jpg'
import { soundEnabled, toggleSound } from './game/fx'
import { lang, toggleLang, L } from './game/i18n'

const emit = defineEmits<{ done: [] }>()

const activeVideoUrl = computed(() => (lang.value === 'en' ? trailerEnUrl : trailerTrUrl))

const scene = ref<HTMLElement>()
const vid = ref<HTMLVideoElement>()
const paused = ref(false)
const autoplayMuted = ref(false)
const videoFailed = ref(false)
let finishing = false

const isMuted = computed(() => !soundEnabled.value || autoplayMuted.value)

function syncAudio() {
  const el = vid.value
  if (!el) return
  el.muted = isMuted.value
  el.volume = 0.94
}

async function startPlayback(restart = false) {
  const el = vid.value
  if (!el || finishing) return
  videoFailed.value = false
  if (restart) {
    try { el.currentTime = 0 } catch {}
  }
  el.muted = !soundEnabled.value
  el.volume = 0.94
  autoplayMuted.value = false
  try {
    await el.play()
    paused.value = false
  } catch {
    // Desktop browsers may require muted autoplay before first gesture
    try {
      el.muted = true
      autoplayMuted.value = true
      await el.play()
      paused.value = false
    } catch {
      paused.value = true
    }
  }
}

function onCanPlay() {
  const el = vid.value
  if (!el || finishing || paused.value) return
  if (el.paused) {
    void startPlayback(false)
  }
}

function handleSoundButton() {
  if (autoplayMuted.value && soundEnabled.value) {
    autoplayMuted.value = false
    syncAudio()
    if (vid.value && vid.value.paused) {
      vid.value.play().then(() => { paused.value = false }).catch(() => {})
    }
    return
  }
  autoplayMuted.value = false
  toggleSound()
  syncAudio()
}

function togglePlay() {
  const el = vid.value
  if (!el) return
  if (el.paused) {
    autoplayMuted.value = false
    syncAudio()
    el.play().then(() => { paused.value = false }).catch(() => {})
  } else {
    el.pause()
    paused.value = true
  }
}

function onStageTap() {
  if (autoplayMuted.value && soundEnabled.value) {
    autoplayMuted.value = false
    syncAudio()
    return
  }
  togglePlay()
}

function onEnded() {
  finish()
}

function onError() {
  videoFailed.value = true
  paused.value = true
}

function finish() {
  if (finishing) return
  finishing = true
  const el = vid.value
  if (el) {
    try { el.pause() } catch {}
  }
  emit('done')
}

function onVisibility() {
  const el = vid.value
  if (!el) return
  if (document.hidden && !el.paused) {
    el.pause()
    paused.value = true
  }
}

watch(soundEnabled, () => {
  autoplayMuted.value = false
  syncAudio()
})

// Re-mount clean <video :key="activeVideoUrl"> after DOM update so both TR & EN play reliably on Android & Web!
watch(
  activeVideoUrl,
  () => {
    paused.value = false
    videoFailed.value = false
    nextTick(() => {
      const el = vid.value
      if (!el) return
      try { el.load() } catch {}
      void startPlayback(true)
    })
  },
  { flush: 'post' }
)

onMounted(() => {
  scene.value?.focus()
  document.addEventListener('visibilitychange', onVisibility)
  nextTick(() => {
    void startPlayback(true)
  })
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility)
  const el = vid.value
  if (el) {
    try { el.pause(); el.removeAttribute('src'); el.load() } catch {}
  }
})
</script>

<template>
<Teleport to="body">
<div
  ref="scene"
  class="opening-cinema"
  role="dialog"
  aria-modal="true"
  :aria-label="L('Türkiye Fethi tanıtım videosu', 'Conquest of Türkiye intro video')"
  tabindex="-1"
  @keydown.esc.stop="finish"
  @keydown.space.prevent="togglePlay"
  @click="onStageTap"
>
  <video
    v-if="!videoFailed"
    :key="activeVideoUrl"
    ref="vid"
    class="trailer-video"
    :src="activeVideoUrl"
    :poster="posterUrl"
    autoplay
    playsinline
    webkit-playsinline
    preload="auto"
    :muted="isMuted"
    @canplay="onCanPlay"
    @play="paused = false"
    @pause="paused = true"
    @ended="onEnded"
    @error="onError"
  />
  <img v-else class="trailer-video" :src="posterUrl" :alt="L('Türkiye Fethi', 'Conquest of Türkiye')" />

  <!-- Minimal floating corner controls ONLY (0% vertical space lost, 100% fullscreen cinema!) -->
  <div class="float-controls" @click.stop>
    <button type="button" class="c-btn" @click="toggleLang()" :aria-label="L('Dil değiştir', 'Switch language')">
      <span>{{ lang === 'tr' ? 'EN' : 'TR' }}</span>
    </button>
    <button
      type="button"
      class="c-btn"
      :class="{ pulse: autoplayMuted && soundEnabled }"
      @click="handleSoundButton"
      :aria-pressed="!isMuted"
      :aria-label="L('Ses', 'Sound')"
    >
      <component :is="isMuted ? VolumeX : Volume2" :size="15" />
      <span v-if="autoplayMuted && soundEnabled">{{ L('Sesi Aç', 'Unmute') }}</span>
    </button>
    <button type="button" class="c-btn gold" @click="finish">
      <span>{{ L('Atla', 'Skip') }}</span>
      <SkipForward :size="14" />
    </button>
  </div>

  <!-- Subtle play pill ONLY if paused -->
  <div v-if="paused && !videoFailed" class="pause-pill" aria-hidden="true">
    <Play :size="30" />
  </div>
</div>
</Teleport>
</template>

<style scoped>
.opening-cinema{
  position:fixed;
  inset:0;
  z-index:120;
  background:#000;
  display:flex;
  align-items:center;
  justify-content:center;
  overflow:hidden;
  padding:0;
  margin:0;
  cursor:pointer;
  font-family:var(--font-ui);
  user-select:none;
  -webkit-user-select:none;
}

.trailer-video{
  width:100%;
  height:100%;
  object-fit:contain;
  display:block;
  background:#000;
}

.float-controls{
  position:absolute;
  top:max(8px, var(--inset-top));
  right:max(10px, var(--inset-right));
  z-index:5;
  display:inline-flex;
  align-items:center;
  gap:6px;
}

.c-btn{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:5px;
  min-height:var(--btn-h-sm);
  padding:4px 10px;
  border-radius:999px;
  border:1px solid rgba(244,200,117,.45);
  background:rgba(4,12,18,.86);
  color:#ffefc9;
  font-size:var(--fs-xs);
  font-weight:800;
  cursor:pointer;
  white-space:nowrap;
}

.c-btn.gold{
  background:linear-gradient(135deg,#ffe296,#d69236);
  border-color:#fff1be;
  color:#261405;
}

.c-btn.pulse{
  background:rgba(246,195,88,.32);
  border-color:#ffd77d;
  color:#ffe7a6;
}

.pause-pill{
  position:absolute;
  width:62px;
  height:62px;
  border-radius:999px;
  display:grid;
  place-items:center;
  background:rgba(7,20,27,.76);
  border:1.5px solid rgba(255,219,128,.85);
  color:#ffe6a1;
  box-shadow:0 8px 28px rgba(0,0,0,.65);
  pointer-events:none;
}
</style>
