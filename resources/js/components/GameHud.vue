<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { Sparkles, CheckCircle2, AlertTriangle, Compass } from 'lucide-vue-next'
import { toasts, floaters, onBurst, syncMotionAttribute, type BurstKind } from '../game/fx'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  life: number
  maxLife: number
  rot: number
  vrot: number
  shape: 'rect' | 'circle' | 'diamond'
}

const canvasRef = ref<HTMLCanvasElement>()
let particles: Particle[] = []
let rafId = 0
let unsub: (() => void) | null = null

const PALETTES: Record<BurstKind, string[]> = {
  victory: ['#ffd670', '#ff9f43', '#e84142', '#7bed9f', '#fff3c4'],
  gold: ['#ffd670', '#f5b841', '#fff2b2', '#e69d35'],
  chest: ['#ffd966', '#ff8c42', '#64dfdf', '#fff5cc', '#f9c74f'],
  spark: ['#ffe49e', '#62b9ab', '#ffffff'],
}

function resize() {
  const c = canvasRef.value
  if (!c) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  c.width = Math.floor(window.innerWidth * dpr)
  c.height = Math.floor(window.innerHeight * dpr)
  const ctx = c.getContext('2d')
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function emitBurst(kind: BurstKind) {
  const w = window.innerWidth
  const h = window.innerHeight
  const colors = PALETTES[kind]
  const count = kind === 'victory' ? 88 : kind === 'chest' ? 62 : kind === 'gold' ? 38 : 24
  const origins =
    kind === 'victory'
      ? [
          { x: w * 0.28, y: h * 0.36 },
          { x: w * 0.72, y: h * 0.36 },
          { x: w * 0.5, y: h * 0.28 },
        ]
      : [{ x: w * 0.5, y: h * 0.34 }]

  for (let i = 0; i < count; i++) {
    const origin = origins[i % origins.length]
    const angle = Math.random() * Math.PI * 2
    const speed = (kind === 'victory' ? 3.5 : 2.6) + Math.random() * 5.8
    const shapes: Particle['shape'][] = ['rect', 'diamond', 'circle']
    particles.push({
      x: origin.x + (Math.random() - 0.5) * 40,
      y: origin.y + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'victory' ? 3.2 : 2.1),
      size: 4 + Math.random() * 6,
      color: colors[i % colors.length],
      alpha: 1,
      life: 0,
      maxLife: 48 + Math.random() * 38,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      shape: shapes[i % shapes.length],
    })
  }
  if (!rafId) rafId = requestAnimationFrame(loop)
}

function loop() {
  const c = canvasRef.value
  const ctx = c?.getContext('2d')
  if (!c || !ctx) {
    rafId = 0
    return
  }
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  const next: Particle[] = []
  for (const p of particles) {
    p.life++
    if (p.life >= p.maxLife) continue
    p.vy += 0.14
    p.vx *= 0.985
    p.x += p.vx
    p.y += p.vy
    p.rot += p.vrot
    p.alpha = Math.max(0, 1 - p.life / p.maxLife)
    ctx.save()
    ctx.globalAlpha = p.alpha
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.fillStyle = p.color
    if (p.shape === 'circle') {
      ctx.beginPath()
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2)
      ctx.fill()
    } else if (p.shape === 'diamond') {
      ctx.beginPath()
      ctx.moveTo(0, -p.size * 0.7)
      ctx.lineTo(p.size * 0.55, 0)
      ctx.lineTo(0, p.size * 0.7)
      ctx.lineTo(-p.size * 0.55, 0)
      ctx.closePath()
      ctx.fill()
    } else {
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6)
    }
    ctx.restore()
    next.push(p)
  }
  particles = next
  if (particles.length > 0) {
    rafId = requestAnimationFrame(loop)
  } else {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    rafId = 0
  }
}

onMounted(() => {
  syncMotionAttribute()
  resize()
  window.addEventListener('resize', resize)
  unsub = onBurst(emitBurst)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  if (unsub) unsub()
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<template>
  <canvas ref="canvasRef" class="fx-canvas" aria-hidden="true" />
  <div class="fx-floaters" aria-hidden="true">
    <TransitionGroup name="float-up">
      <span v-for="f in floaters" :key="f.id" class="floater" :data-tone="f.tone">{{ f.text }}</span>
    </TransitionGroup>
  </div>
  <div class="fx-toasts" aria-live="polite" aria-atomic="false">
    <TransitionGroup name="toast-pop">
      <div v-for="t in toasts" :key="t.id" class="toast" :data-tone="t.tone">
        <span class="toast-icon">
          <Sparkles v-if="t.tone === 'gold'" :size="18" />
          <CheckCircle2 v-else-if="t.tone === 'emerald'" :size="18" />
          <AlertTriangle v-else-if="t.tone === 'crimson'" :size="18" />
          <Compass v-else :size="18" />
        </span>
        <div class="toast-body">
          <strong>{{ t.title }}</strong>
          <small v-if="t.detail">{{ t.detail }}</small>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.fx-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9990;
}

.fx-floaters {
  position: fixed;
  top: 16vh;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  pointer-events: none;
  z-index: 9992;
}

.floater {
  padding: 6px 14px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.3px;
  color: #162a2c;
  background: linear-gradient(135deg, #ffe299, #f0ba59);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38);
}

.floater[data-tone='emerald'] {
  background: linear-gradient(135deg, #8ef0c0, #43b581);
}

.fx-toasts {
  position: fixed;
  right: 18px;
  bottom: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(360px, calc(100vw - 36px));
  pointer-events: none;
  z-index: 9995;
}

.toast {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 13px 16px;
  border-radius: 14px;
  background: rgba(11, 35, 42, 0.94);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(239, 200, 122, 0.45);
  box-shadow: 0 14px 36px rgba(2, 14, 18, 0.55);
  color: #f9efda;
}

.toast[data-tone='emerald'] {
  border-color: rgba(111, 224, 174, 0.55);
}

.toast[data-tone='crimson'] {
  border-color: rgba(240, 114, 96, 0.55);
}

.toast[data-tone='sky'] {
  border-color: rgba(110, 198, 220, 0.55);
}

.toast-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(244, 200, 117, 0.16);
  color: #f7cf7f;
  flex-shrink: 0;
}

.toast[data-tone='emerald'] .toast-icon {
  background: rgba(111, 224, 174, 0.16);
  color: #7ee8b9;
}

.toast[data-tone='crimson'] .toast-icon {
  background: rgba(240, 114, 96, 0.16);
  color: #ff9c8a;
}

.toast-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.toast-body strong {
  font-size: 14px;
  line-height: 1.3;
  color: #fff3d6;
}

.toast-body small {
  float: none;
  font-size: 12px;
  color: #b7d2cb;
  line-height: 1.35;
}

@media (prefers-reduced-motion: no-preference) {
  .toast-pop-enter-active,
  .toast-pop-leave-active {
    transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .toast-pop-enter-from {
    opacity: 0;
    transform: translateY(18px) scale(0.95);
  }
  .toast-pop-leave-to {
    opacity: 0;
    transform: translateX(24px) scale(0.95);
  }
  .float-up-enter-active {
    transition: opacity 0.25s ease, transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .float-up-leave-active {
    transition: opacity 0.45s ease, transform 0.45s ease;
  }
  .float-up-enter-from {
    opacity: 0;
    transform: translateY(22px) scale(0.88);
  }
  .float-up-leave-to {
    opacity: 0;
    transform: translateY(-28px) scale(1.04);
  }
}
</style>
