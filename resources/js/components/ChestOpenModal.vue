<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, useId } from 'vue'
import { Coins, Wheat, TreePine, Mountain, Gift, Sparkles, X } from 'lucide-vue-next'
import { playSfx, canAnimate } from '../game/fx'
import { L } from '../game/i18n'

const props = defineProps<{
  rewards: [number, number, number, number]
  remaining: number
  batchCount?: number
}>()

const emit = defineEmits<{
  again: []
  openAll: []
  close: []
}>()

const uid = useId()
const phase = ref<'shake' | 'burst' | 'reveal'>(canAnimate() ? 'shake' : 'reveal')
const timers: number[] = []

const items = [
  { labelTr: 'Altın', labelEn: 'Gold', icon: Coins, color: '#ffd974', bg: 'rgba(255,209,94,.16)' },
  { labelTr: 'Buğday', labelEn: 'Wheat', icon: Wheat, color: '#9cf09b', bg: 'rgba(130,234,132,.14)' },
  { labelTr: 'Odun', labelEn: 'Timber', icon: TreePine, color: '#e5a774', bg: 'rgba(222,155,98,.15)' },
  { labelTr: 'Taş', labelEn: 'Stone', icon: Mountain, color: '#b7d4e6', bg: 'rgba(162,202,226,.15)' },
]

// 14 golden burst particles (precomputed deterministic trajectories for crisp 60fps CSS)
const sparks = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2 ? 0.12 : -0.08)
  const dist = 76 + (i % 3) * 28
  return {
    dx: Math.round(Math.cos(angle) * dist) + 'px',
    dy: Math.round(Math.sin(angle) * dist - 14) + 'px',
    delay: (i % 4) * 35 + 'ms',
    size: i % 3 === 0 ? 10 : 7,
  }
})

function skipToReveal() {
  if (phase.value !== 'reveal') {
    timers.forEach(clearTimeout)
    phase.value = 'reveal'
    playSfx('coin')
  }
}

onMounted(() => {
  if (!canAnimate()) {
    phase.value = 'reveal'
    return
  }
  timers.push(
    window.setTimeout(() => {
      phase.value = 'burst'
      playSfx('chest')
    }, 520),
    window.setTimeout(() => {
      phase.value = 'reveal'
      playSfx('coin')
    }, 980)
  )
})

onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
})
</script>

<template>
<Teleport to="body">
<div class="chest-back" role="dialog" aria-modal="true" :aria-label="L('Sandık açılıyor','Opening war chest')" @click.self="phase === 'reveal' ? emit('close') : skipToReveal()">
  <div class="chest-stage" :class="phase" @click="phase !== 'reveal' && skipToReveal()">
    <button type="button" class="chest-x" :aria-label="L('Kapat','Close')" @click.stop="emit('close')"><X :size="16"/></button>

    <div class="chest-eyebrow">
      <Sparkles :size="14"/>
      <span>{{ phase === 'shake' ? L('SAVAŞ SANDIĞI AÇILIYOR…','OPENING WAR CHEST…') : phase === 'burst' ? L('KİLİT KIRILDI!','LOCK BROKEN!') : (props.batchCount && props.batchCount > 1 ? L(`${props.batchCount} SANDIK AÇILDI · HAZİNENE EKLENDİ!`,`${props.batchCount} CHESTS OPENED · ADDED TO TREASURY!`) : L('GANİMET HAZİNENE EKLENDİ!','LOOT ADDED TO TREASURY!')) }}</span>
    </div>

    <!-- Animated Ornate Ottoman Treasure Chest + Rays + Sparks -->
    <div class="chest-hero">
      <div class="rays" aria-hidden="true"/>
      <div class="glow-halo" aria-hidden="true"/>

      <span
        v-for="(sp, idx) in sparks"
        :key="idx"
        class="spark"
        :style="{ '--dx': sp.dx, '--dy': sp.dy, '--d': sp.delay, width: sp.size + 'px', height: sp.size + 'px' }"
        aria-hidden="true"
      />

      <svg class="chest-svg" viewBox="0 0 240 190" aria-hidden="true">
        <defs>
          <linearGradient :id="uid + 'wood'" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#c96540"/>
            <stop offset=".45" stop-color="#862e2d"/>
            <stop offset="1" stop-color="#481927"/>
          </linearGradient>
          <linearGradient :id="uid + 'gold'" x1="0" y1="0" x2=".3" y2="1">
            <stop offset="0" stop-color="#fff6c4"/>
            <stop offset=".35" stop-color="#ffc95a"/>
            <stop offset=".7" stop-color="#b96d25"/>
            <stop offset="1" stop-color="#ffe18b"/>
          </linearGradient>
          <radialGradient :id="uid + 'inner'">
            <stop offset="0" stop-color="#fffbe0"/>
            <stop offset=".45" stop-color="#ffd154" stop-opacity=".9"/>
            <stop offset="1" stop-color="#ff9922" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <!-- Ground shadow -->
        <ellipse cx="120" cy="166" rx="76" ry="12" fill="#030c12" opacity=".7"/>

        <!-- Chest Back Rim & Glowing Interior -->
        <g class="chest-body">
          <ellipse class="inner-light" cx="120" cy="96" rx="68" ry="26" :fill="'url(#' + uid + 'inner)'"/>

          <!-- Lid (pivots open dramatically!) -->
          <g class="chest-lid">
            <path d="M46 96 Q44 44 74 40 H166 Q196 44 194 96 Z" :fill="'url(#' + uid + 'wood)'" :stroke="'url(#' + uid + 'gold)'" stroke-width="6" stroke-linejoin="round"/>
            <path d="M56 58 H184 M50 75 H190" stroke="#47151f" stroke-width="2.5"/>
            <path d="M78 40 Q70 58 70 94 M162 40 Q170 58 170 94" :stroke="'url(#' + uid + 'gold)'" stroke-width="11"/>
            <circle cx="120" cy="66" r="10" :fill="'url(#' + uid + 'gold)'" stroke="#612c1a" stroke-width="2"/>
            <circle cx="120" cy="66" r="4.5" fill="#0c6e6b" stroke="#fff0a6" stroke-width="1.3"/>
          </g>

          <!-- Chest Base Box -->
          <path d="M48 94 H192 L184 156 H56 Z" :fill="'url(#' + uid + 'wood)'" :stroke="'url(#' + uid + 'gold)'" stroke-width="6" stroke-linejoin="round"/>
          <path d="M53 118 H187 M55 138 H185" stroke="#47151f" stroke-width="2.8"/>
          <path d="M70 96 L74 155 M170 96 L166 155" :stroke="'url(#' + uid + 'gold)'" stroke-width="10"/>
          <path d="M48 97 H192" stroke="#fff3be" stroke-width="2"/>

          <!-- Heavy Ornate Brass Lock Shield -->
          <g class="chest-lock">
            <path d="M102 88 L120 79 L138 88 V116 L120 132 L102 116 Z" :fill="'url(#' + uid + 'gold)'" stroke="#5c2f1b" stroke-width="3"/>
            <path d="M107 92 L120 85 L133 92 V112 L120 124 L107 112 Z" fill="#125857" stroke="#fff1ad" stroke-width="1.8"/>
            <circle cx="120" cy="100" r="4.5" fill="#ffe49c"/>
            <path d="M117 103 L115 113 H125 L123 103 Z" fill="#ffe49c"/>
          </g>
        </g>
      </svg>
    </div>

    <!-- Animated Staggered Reward Cards -->
    <div class="reward-grid" :class="{ show: phase === 'reveal' }">
      <div
        v-for="(item, idx) in items"
        :key="item.labelTr"
        class="reward-tile"
        :style="{ '--i': idx, borderColor: item.color, background: item.bg }"
      >
        <component :is="item.icon" :size="18" :style="{ color: item.color }"/>
        <strong :style="{ color: item.color }">+{{ rewards[idx] || 0 }}</strong>
        <small>{{ L(item.labelTr, item.labelEn) }}</small>
      </div>
    </div>

    <div class="chest-foot" :class="{ show: phase === 'reveal' }">
      <button v-if="remaining > 0" type="button" class="btn-gold" @click.stop="emit('again')">
        <Gift :size="15"/> {{ L('Bir Sandık Daha Aç','Open Another Chest') }} (×{{ remaining }})
      </button>
      <button v-if="remaining > 0" type="button" class="btn-mint" @click.stop="emit('openAll')">
        <Sparkles :size="15"/> {{ L('Hepsini Aç','Open All') }} (×{{ remaining }})
      </button>
      <button v-else type="button" class="btn-mint" @click.stop="emit('close')">
        {{ L('Tamam','OK') }}
      </button>
    </div>
  </div>
</div>
</Teleport>
</template>

<style scoped>
.chest-back{
  position:fixed;
  inset:0;
  z-index:135;
  display:grid;
  place-items:center;
  padding:max(8px,var(--inset-top)) max(12px,var(--inset-right)) max(8px,var(--inset-bottom)) max(12px,var(--inset-left));
  background:rgba(3,11,17,.92);
}

.chest-stage{
  position:relative;
  width:min(440px,100%);
  max-height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 18px);
  padding:14px 16px 14px;
  border-radius:18px;
  background:radial-gradient(circle at 50% 30%,#27414c 0%,#0c222d 62%,#06131a 100%);
  border:1.5px solid #e6be6c;
  box-shadow:0 20px 60px rgba(0,0,0,.78);
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:8px;
  overflow:hidden;
  color:#fff5dc;
  font-family:var(--font-ui);
}

.chest-x{
  position:absolute;
  top:9px;
  right:9px;
  width:28px;
  height:28px;
  border-radius:8px;
  display:grid;
  place-items:center;
  background:rgba(255,255,255,.08);
  border:1px solid rgba(255,232,175,.28);
  color:#ffe5a8;
  cursor:pointer;
}

.chest-eyebrow{
  display:inline-flex;
  align-items:center;
  gap:6px;
  padding:3px 11px;
  border-radius:999px;
  background:rgba(255,214,116,.15);
  border:1px solid rgba(255,214,116,.44);
  color:#ffe296;
  font-size:var(--fs-2xs);
  font-weight:800;
  letter-spacing:.6px;
}

.chest-hero{
  position:relative;
  width:220px;
  height:142px;
  display:grid;
  place-items:center;
  flex-shrink:0;
}

.rays{
  position:absolute;
  width:230px;
  height:230px;
  border-radius:50%;
  background:repeating-conic-gradient(from 0deg,rgba(255,219,120,.26) 0deg 12deg,transparent 12deg 28deg);
  opacity:0;
  transform:scale(.4) rotate(0deg);
  transition:opacity .35s ease,transform .5s ease;
  pointer-events:none;
}

.chest-stage.burst .rays,
.chest-stage.reveal .rays{
  opacity:1;
  transform:scale(1) rotate(35deg);
  animation:chestSpin 12s linear infinite;
}

.glow-halo{
  position:absolute;
  width:155px;
  height:110px;
  border-radius:50%;
  background:radial-gradient(circle,rgba(255,224,128,.75) 0%,rgba(255,168,54,.25) 55%,transparent 75%);
  opacity:.28;
  transition:opacity .35s ease,transform .4s ease;
  pointer-events:none;
}

.chest-stage.burst .glow-halo{
  opacity:1;
  transform:scale(1.32);
}

.chest-stage.reveal .glow-halo{
  opacity:.7;
  transform:scale(1.08);
}

.chest-svg{
  position:relative;
  z-index:2;
  width:190px;
  height:142px;
  overflow:visible;
}

.chest-stage.shake .chest-body{
  transform-origin:120px 140px;
  animation:chestShake .52s cubic-bezier(.36,.07,.19,.97) both;
}

.chest-lid{
  transform-origin:120px 94px;
  transition:transform .46s cubic-bezier(.22,1.28,.36,1);
}

.chest-stage.burst .chest-lid,
.chest-stage.reveal .chest-lid{
  transform:translateY(-26px) rotate(-14deg) scaleY(.92);
}

.inner-light{
  opacity:0;
  transition:opacity .35s ease;
}

.chest-stage.burst .inner-light,
.chest-stage.reveal .inner-light{
  opacity:1;
}

.chest-lock{
  transform-origin:120px 104px;
  transition:transform .38s ease,opacity .32s ease;
}

.chest-stage.burst .chest-lock,
.chest-stage.reveal .chest-lock{
  transform:translateY(8px) scale(.85);
  opacity:.42;
}

.spark{
  position:absolute;
  z-index:3;
  border-radius:50%;
  background:radial-gradient(circle,#fffbe0 0%,#ffcb52 60%,transparent 100%);
  opacity:0;
  pointer-events:none;
}

.chest-stage.burst .spark,
.chest-stage.reveal .spark{
  animation:sparkBurst .85s cubic-bezier(.16,.84,.44,1) var(--d) forwards;
}

.reward-grid{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:7px;
  width:100%;
  opacity:0;
  transform:translateY(10px) scale(.94);
  transition:opacity .35s ease,transform .38s cubic-bezier(.22,1.2,.36,1);
}

.reward-grid.show{
  opacity:1;
  transform:translateY(0) scale(1);
}

.reward-tile{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:2px;
  padding:8px 4px;
  border-radius:11px;
  border:1px solid rgba(255,216,120,.45);
  text-align:center;
}

.reward-tile strong{
  font-size:var(--fs-md);
  font-weight:900;
  line-height:1.1;
}

.reward-tile small{
  font-size:var(--fs-2xs);
  color:#d9ece6;
  font-weight:700;
}

.chest-foot{
  display:flex;
  align-items:center;
  justify-content:center;
  flex-wrap:wrap;
  gap:8px;
  width:100%;
  margin-top:2px;
  opacity:0;
  pointer-events:none;
  transition:opacity .3s ease;
}

.chest-foot.show{
  opacity:1;
  pointer-events:auto;
}

.btn-gold{
  display:inline-flex;
  align-items:center;
  gap:6px;
  min-height:var(--btn-h-sm);
  padding:7px 14px;
  border-radius:10px;
  border:1px solid #fff2bf;
  background:linear-gradient(135deg,#ffe296,#d48f32);
  color:#251404;
  font-size:var(--fs-xs);
  font-weight:800;
  cursor:pointer;
}

.btn-mint{
  min-height:var(--btn-h-sm);
  padding:7px 18px;
  border-radius:10px;
  border:1px solid #59a89a;
  background:#123b45;
  color:#e5fff6;
  font-size:var(--fs-xs);
  font-weight:800;
  cursor:pointer;
}

@keyframes chestShake{
  0%{transform:scale(.86) rotate(0deg)}
  18%{transform:scale(1.02) rotate(-6deg)}
  36%{transform:scale(1.05) rotate(6deg)}
  54%{transform:scale(1.08) rotate(-7deg)}
  72%{transform:scale(1.1) rotate(7deg)}
  88%{transform:scale(1.13) rotate(-3deg)}
  100%{transform:scale(1.06) rotate(0deg)}
}

@keyframes chestSpin{
  from{transform:scale(1) rotate(0deg)}
  to{transform:scale(1) rotate(360deg)}
}

@keyframes sparkBurst{
  0%{opacity:1;transform:translate(0,0) scale(.5)}
  65%{opacity:1}
  100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.25)}
}

@media(max-height:400px){
  .chest-stage{padding:9px 12px;gap:5px}
  .chest-hero{height:106px}
  .chest-svg{width:142px;height:106px}
  .reward-tile{padding:5px 3px}
}
</style>
