<script setup lang="ts">
import { computed } from 'vue'
import { X, Medal, ShieldCheck, Castle, Swords, Flame, Gift, Check, Crown, ScrollText, Ship, Trophy, Hammer, Coins } from 'lucide-vue-next'
import { MEDALS_44, type MedalDef } from './game/medals44'
import { ISTANBUL_STAGES } from './game/progression22'
import { L, translateText } from './game/i18n'

const p = defineProps<{ s: any }>()
const emit = defineEmits<{ close: []; claim: [id: number] }>()

const icons: Record<MedalDef['icon'], any> = {
  castle: Castle,
  medal: Medal,
  shield: ShieldCheck,
  swords: Swords,
  flame: Flame,
  crown: Crown,
  book: ScrollText,
  ship: Ship,
  trophy: Trophy,
  hammer: Hammer,
}

const fatihDone = computed(() => ISTANBUL_STAGES.filter((st) => !!p.s.fatih?.[st.id]).length)

const goals = computed(() =>
  MEDALS_44.map((m) => ({
    ...m,
    comp: icons[m.icon] || Medal,
    have: m.progress(p.s, fatihDone.value),
    claimed: (p.s.medals44 || []).includes(m.id),
  })).sort((a, b) => {
    const aReady = !a.claimed && a.have >= a.need ? 1 : 0
    const bReady = !b.claimed && b.have >= b.need ? 1 : 0
    if (aReady !== bReady) return bReady - aReady
    if (a.claimed !== b.claimed) return Number(a.claimed) - Number(b.claimed)
    return a.id - b.id
  })
)

const earnedCount = computed(() => (p.s.medals44 || []).length)
</script>

<template>
<div class="curtain44" @click.self="emit('close')">
  <article class="medals44" role="dialog" :aria-label="L('Sefer madalyaları','Campaign Medals')">
    <header>
      <h2><Medal :size="20"/> {{L('Sefer Madalyaları','Campaign Medals')}} <small class="count-pill">{{earnedCount}} / {{MEDALS_44.length}}</small></h2>
      <button :aria-label="L('Madalyaları kapat','Close medals')" @click="emit('close')"><X :size="18"/></button>
    </header>
    <div class="medalgrid44">
      <section v-for="g in goals" :key="g.id" :class="{done:g.claimed, ready:!g.claimed && g.have>=g.need}">
        <div class="medal44" :class="{lit:g.claimed || g.have>=g.need}">
          <component :is="g.comp" :size="26"/>
          <span>✦</span>
        </div>
        <div class="detail44">
          <h3>{{translateText(g.name)}}</h3>
          <p>{{translateText(g.desc)}}</p>
          <div class="track44"><i :style="{width:Math.min(100,100*g.have/Math.max(1,g.need))+'%'}"/></div>
          <div class="meta-row">
            <small>{{Math.min(g.have,g.need)}} / {{g.need}}</small>
            <span class="prize-mini"><Gift :size="11"/> +{{g.chests}} · <Coins :size="11"/> +{{g.gold}}</span>
          </div>
        </div>
        <button class="claim-btn" :disabled="g.have<g.need||g.claimed" @click="emit('claim',g.id)">
          <Check v-if="g.claimed" :size="14"/>
          <Gift v-else :size="14"/>
          {{g.claimed?L('Alındı','Claimed'):L('Ödülü Al','Claim')}}
        </button>
      </section>
    </div>
    <footer>{{L('Her madalya kalıcı olarak hesabına işlenir; sandık ve altın ödülü kazandırır.','Every medal is saved permanently and rewards war chests and gold.')}}</footer>
  </article>
</div>
</template>

<style scoped>
.curtain44{position:fixed;inset:0;z-index:100;background:#020f18dc;display:grid;place-items:center;padding:max(8px,var(--inset-top)) max(8px,var(--inset-right)) max(8px,var(--inset-bottom)) max(8px,var(--inset-left))}
.medals44{display:flex;flex-direction:column;width:min(calc(860px * var(--ui-scale)),calc(100vw - var(--inset-left) - var(--inset-right) - 16px));max-height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 18px);padding:calc(12px * var(--ui-scale));border:1px solid #d7ab63;border-radius:calc(15px * var(--ui-scale));background:linear-gradient(135deg,#163b48,#0c1b2b);color:#e4ecee;gap:var(--gap-sm);box-shadow:0 18px 70px #0009}
header{display:flex;justify-content:space-between;align-items:center}
h2{display:flex;gap:8px;align-items:center;font:700 var(--fs-lg) var(--font-display);color:#ffe4a2;margin:0}
.count-pill{font:700 var(--fs-xs) var(--font-ui);padding:2px 8px;border-radius:999px;background:rgba(244,200,117,.18);border:1px solid rgba(244,200,117,.45);color:#ffe8ae}
.medalgrid44{min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding-right:2px}
section{display:flex;gap:9px;align-items:center;background:#0a202d;border:1px solid #3c5d6d;border-radius:12px;padding:8px 10px}
section.ready{border-color:#ffd778;background:linear-gradient(135deg,#1d4949,#0c2632);box-shadow:0 0 14px rgba(255,215,120,.2)}
section.done{border-color:#5b9b86;opacity:.88}
.medal44{color:#a8b8c0;background:radial-gradient(#4c4a48,#222730 70%);border:1px solid #6b7b84;border-radius:50%;width:46px;height:56px;flex-shrink:0;display:grid;place-items:center;clip-path:polygon(0 0,100% 0,100% 75%,50% 100%,0 75%)}
.medal44.lit{color:#ffd87c;background:radial-gradient(#9b6127,#382628 70%);border-color:#f0be67}
.medal44 span{font-size:10px;line-height:1}
.detail44{min-width:0;flex:1}
h3{font:700 var(--fs-sm) var(--font-display);margin:0;color:#ffe7b4}
p{font-size:var(--fs-xs);margin:3px 0;line-height:1.25;color:#cfe2e8}
.meta-row{display:flex;align-items:center;justify-content:space-between;gap:6px}
small,footer{font-size:var(--fs-2xs);color:#a6c8d4}
.prize-mini{display:inline-flex;align-items:center;gap:3px;font-size:var(--fs-2xs);color:#ffe097;font-weight:700}
.track44{height:4px;border-radius:4px;background:#ffffff18;margin:4px 0}
.track44 i{display:block;height:100%;background:linear-gradient(90deg,#e2b464,#8cf0c8);border-radius:4px}
header button,.claim-btn{display:flex;align-items:center;justify-content:center;gap:4px;border:1px solid #c49452;background:linear-gradient(135deg,#ffe296,#d8983f);color:#1d2330;border-radius:8px;padding:6px 9px;font-weight:700;font-size:var(--fs-xs);white-space:nowrap}
button:disabled{opacity:.48;background:#243e49;color:#a8c3cc;border-color:#446470}
footer{text-align:center}
@media(max-width:620px){.medalgrid44{grid-template-columns:1fr}}
</style>
