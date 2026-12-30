<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Award, ChevronLeft, ChevronRight, Clock3, Coins, Heart, HelpCircle, Lock, Plus, Shield, Swords, Wheat, X } from 'lucide-vue-next'
import FieldUnit from './FieldUnit.vue'
import { COMMANDER_CLASSES, type TroopClass } from './game/roster26'
import { getArmyScale, formatMen } from './game/armyScale70'
import { L, translateText } from './game/i18n'

const props = defineProps<{
  types: TroopClass[]
  troops: number[]
  reserve?: number[]
  unlocked?: boolean[]
  unitCaps?: number[]
  deployedCounts?: number[]
  capacity: number
  bag: number[]
  power: number
  keepLevel: number
  commanderId: number
  training: { type: number; end: number; duration?: number }[]
  faster?: boolean
  instantTrain?: boolean
  drill?: number
  now: number
  autoUnit?: number
}>()
const emit = defineEmits<{ train: [i: number]; rotate:[i:number]; commander: [id: number] }>()
const uid = useId()
const manage = ref(false)
const guideOpen = ref(false)
const trackRef = ref<HTMLElement | null>(null)
const activeGroup = ref<0 | 1>(0)
const scrollPct = ref(0)

const armyScale = computed(() => getArmyScale(props.keepLevel || 1))
const allUnits = computed(() => props.types.slice(0, 10))
function onTrackScroll() {
  const el = trackRef.value
  if (!el) return
  const max = Math.max(1, el.scrollWidth - el.clientWidth)
  const ratio = Math.max(0, Math.min(1, el.scrollLeft / max))
  scrollPct.value = ratio
  activeGroup.value = ratio >= 0.45 ? 1 : 0
}
function onTrackWheel(e: WheelEvent) {
  const el = trackRef.value
  if (!el || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
  if (el.scrollWidth > el.clientWidth + 2) {
    el.scrollLeft += e.deltaY
    e.preventDefault()
  }
}
function slideTrack(dir: -1 | 1) {
  const el = trackRef.value
  if (!el) return
  el.scrollBy({ left: dir * Math.max(180, Math.round(el.clientWidth * 0.78)), behavior: 'smooth' })
}
function jumpGroup(g: 0 | 1) {
  const el = trackRef.value
  if (!el) return
  el.scrollTo({ left: g === 0 ? 0 : el.scrollWidth, behavior: 'smooth' })
}
const activeCommander = computed(() => COMMANDER_CLASSES[props.commanderId] || COMMANDER_CLASSES[0])
const seconds = computed(() => props.types.map((u) => props.instantTrain ? 0 : Math.ceil(u.sec * (props.faster ? 0.65 : 1)*(1-(props.drill||0)))))
const ready = computed(() => props.troops.reduce((n, c) => n + c, 0))
const full = computed(() => ready.value + props.training.length >= props.capacity)
const scaleOf = (u: TroopClass) => (u.archetype === 'cavalry' ? .73 : u.archetype === 'cannon' ? 1.07 : .94)
const isBuffedByCmd = (u: TroopClass) =>
  !activeCommander.value.archetypeBonus || activeCommander.value.archetypeBonus.includes(u.archetype)
const cmdBoostText = (u: TroopClass) => {
  if (!activeCommander.value.archetypeBonus) return '+%' + activeCommander.value.allPowerBonus
  if (activeCommander.value.archetypeBonus.includes(u.archetype)) return '+%' + Math.round((activeCommander.value.dmgMult - 1) * 100)
  return ''
}
const hit = (u: TroopClass) => {
  const cmdMult = activeCommander.value.archetypeBonus?.includes(u.archetype) ? activeCommander.value.dmgMult : 1
  const hit=u.damage*cmdMult*(1+props.power/100)
  return Math.round(hit*.86)+'–'+Math.round(hit*1.14)
}
const unitUsed = (id: number) =>
  (props.troops[id] || 0) +
  (props.deployedCounts?.[id] || 0) +
  props.training.filter((t) => t.type === id).length
const unitAtCap = (id: number) =>
  !!props.unitCaps && props.unitCaps[id] !== undefined && unitUsed(id) >= props.unitCaps[id]
const waiting = computed(() =>
  props.training.map((item) => {
    const left = Math.max(0, Math.ceil((item.end - props.now) / 1000))
    return {
      type: item.type,
      timer: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'),
      progress: Math.min(100, Math.max(0, 100 - (left * 100) / (item.duration || seconds.value[item.type] || 30))),
    }
  })
)
</script>

<template>
<div class="academy">
  <!-- TOP ROW: GARRISON METER + UNIT TIER TABS -->
  <div class="top-strip">
    <div class="meter">
      <Shield :size="14"/><b>{{ready}}/{{capacity}} {{translateText(armyScale.pluralLabel)}}</b>
      <small class="squad-note">(1 {{translateText(armyScale.unitLabel)}} = {{formatMen(armyScale.menPerUnit)}} {{L('nefer','troops')}} · {{L('Toplam','Total')}} {{formatMen(ready * armyScale.menPerUnit)}})</small>
      <div class="capacity">
        <div :style="{width:100*ready/Math.max(1,capacity)+'%'}"></div>
        <div :style="{width:100*training.length/Math.max(1,capacity)+'%'}"></div>
      </div>
      <Clock3 :size="13"/><b>{{training.length}}</b>
    </div>
    <div class="tier-tabs">
      <button type="button" class="info-guide-btn" :class="{on:guideOpen}" @click="guideOpen=!guideOpen" :title="L('Birliklerin görev, güç ve sur bonusu rehberi','Unit roles, power, and wall-bonus guide')"><HelpCircle :size="12"/> {{L('Bilgi','Guide')}}</button>
      <button v-if="reserve" type="button" :class="{on:manage}" @click="manage=!manage">{{manage?L('Eğitim','Training'):L('Garnizon','Garrison')}} · {{reserve.reduce((a,b)=>a+b,0)}}</button>
      <template v-if="!manage">
        <span class="swipe-pill" :class="{on:activeGroup===0}" @click="jumpGroup(0)">{{L('Temel 1–5','Basic 1–5')}}</span>
        <span class="swipe-pill" :class="{on:activeGroup===1}" @click="jumpGroup(1)">{{L('Elit 6–10','Elite 6–10')}}</span>
      </template>
    </div>
  </div>

  <!-- COMMANDER CLASS SELECTOR STRIP + CLEAR ACTIVE BONUS LINE -->
  <div class="cmd-wrap">
    <div class="cmd-strip">
      <span class="cmd-lbl"><Award :size="13"/> {{L('Uzmanlık','Specialty')}}</span>
      <div class="cmd-list">
        <button
          v-for="c in COMMANDER_CLASSES"
          :key="c.id"
          type="button"
          class="cmd-btn"
          :class="{ on: commanderId === c.id, locked: keepLevel < c.minKeep }"
          :title="translateText(c.title) + ' · ' + translateText(c.specialty)"
          @click="emit('commander', c.id)"
        >
          <Lock v-if="keepLevel < c.minKeep" :size="11"/>
          <b>{{ translateText(c.title) }}</b>
          <small v-if="keepLevel < c.minKeep">{{L('Sv.','Lv.')}}{{ c.minKeep }}</small>
        </button>
      </div>
    </div>
    <div class="cmd-bonus-bar">
      <Award :size="12"/> {{ translateText(activeCommander.specialty) }}
    </div>
  </div>

  <!-- UNIT ENCYCLOPEDIA OVERLAY -->
  <div v-if="guideOpen" class="unit-guide-overlay">
    <div class="ug-head">
      <b><HelpCircle :size="14"/> {{L('Birlik Rehberi — Görev, Hasar & Sur Bonusu','Unit Guide — Role, Damage & Wall Bonus')}}</b>
      <button type="button" class="ug-x" @click="guideOpen=false"><X :size="14"/></button>
    </div>
    <p class="ug-tip">{{L('5 farklı sınıf (Piyade · Süvari · Tüfekçi · Lağımcı · Topçu) +%30 güç verir. Tek sınıf (2+ sınıf açıkken) −%10 zayıf kalır.','Mixing 5 classes (Infantry · Cavalry · Musket · Sapper · Cannon) grants +30% power. Single class suffers −10%.')}}</p>
    <div class="ug-grid">
      <div v-for="u in allUnits" :key="'ug_'+u.id" class="ug-card" :class="{locked: unlocked && !unlocked[u.id]}">
        <div class="ug-top">
          <b>{{translateText(u.name)}}</b>
          <span>{{translateText(u.role)}}</span>
        </div>
        <div class="ug-stats">
          <span>⚔ {{hit(u)}}</span>
          <span>❤ {{u.hp}}</span>
          <span>🧱 ×{{u.wallMult.toFixed(2)}}</span>
          <span>🪙 {{u.cost}} · 🌾 {{u.food}} · ⏱ {{u.sec}}s</span>
        </div>
        <small>{{u.archetype==='sapper'?L('Çit ve taş surlara karşı en yüksek yıkım hasarı.','Highest demolition damage vs palisades & walls.'):u.archetype==='cannon'?L('Uzaktan kule/sur döver, ön hat ayaktayken korunur.','Long-range siege fire; shielded while vanguard stands.'):u.archetype==='musket'?L('Menzilli yaylım ateşi, düşman garnizonuna etkilidir.','Ranged volley fire effective against defenders.'):u.archetype==='cavalry'?L('Hızlı ilerler; hilal baskını ve kuşatma kanadında güçlü.','Fast strike unit; excels in crescent flank orders.'):L('Ön hattı tutar ve pahalı topçulara kalkan olur.','Holds the vanguard and shields valuable artillery.')}} · {{translateText(u.unlockLabel)}}</small>
      </div>
    </div>
  </div>

  <!-- ACTIVE TRAINING QUEUE (fixed single-line strip: zero vertical jump!) -->
  <div class="training" :class="{ empty: !training.length }">
    <template v-if="training.length">
      <div v-for="(unit,i) in waiting" :key="i" class="learner">
        <div :style="{width:unit.progress+'%'}"></div>
        <strong>{{translateText(types[unit.type]?.shortName || '')}}</strong><time>{{unit.timer}}</time>
      </div>
    </template>
    <span v-else class="queue-idle">{{L('Eğitim sırası boş · Birlik seçip +1 ile eğit','Training queue empty · Tap any unit to train')}}</span>
  </div>

  <!-- 5-CARD HORIZONTAL UNIT GRID (ZERO OVERFLOW) -->
  <section v-if="manage&&reserve" class="reserve42">
    <p>{{L('Seviye kilitli birlikler yedekte bekler. Yer açılınca uygun yedekler kendiliğinden katılır.','Level-locked units wait in reserve. Eligible reserves join automatically when capacity opens.')}}</p>
    <div v-for="u in types.filter(v=>troops[v.id]||reserve?.[v.id])" :key="u.id">
     <b>{{translateText(u.shortName)}}</b><span>{{troops[u.id]}} {{translateText(armyScale.pluralLabel)}} · {{reserve[u.id]}} {{L('yedek','reserve')}}</span>
     <button v-if="troops[u.id]" @click="emit('rotate',u.id)">{{reserve.some((n,j)=>n&&j!==u.id&&unlocked?.[j])?L('Yedekle değiştir','Swap with reserve'):L('1 terhis · %50 iade','Disband 1 · 50% refund')}}</button>
     <small v-else>{{translateText(u.unlockLabel)}}</small>
    </div>
  </section>
  <div v-else class="carousel-wrap">
    <button type="button" class="nav-arrow left" :aria-label="L('Sola kaydır','Scroll left')" :disabled="scrollPct <= 0.02" @click="slideTrack(-1)"><ChevronLeft :size="16"/></button>
    <div ref="trackRef" class="card-track" @scroll.passive="onTrackScroll" @wheel="onTrackWheel">
      <button
        v-for="u in allUnits"
        :key="u.id"
        type="button"
        class="unit"
        :class="{ locked: unlocked && !unlocked[u.id], elite: u.id >= 5 }"
        :style="{ '--unit': u.colors[0], '--dark': u.colors[2] }"
        @click="emit('train', u.id)"
      >
        <svg class="portrait" viewBox="0 0 176 104" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient :id="uid+'sky'+u.id" x2="0" y2="1">
              <stop :stop-color="u.colors[0]"/><stop offset=".66" :stop-color="u.colors[1]"/><stop offset="1" stop-color="#ffe1a5"/>
            </linearGradient>
          </defs>
          <path d="M0 0H176V104H0Z" :fill="'url(#'+uid+'sky'+u.id+')'"/>
          <circle cx="83" cy="52" r="35" fill="#ffedbb" opacity=".68"/>
          <path d="M0 72L41 48 58 61 107 70 129 54 176 64V104H0Z" :fill="u.colors[2]" opacity=".55"/>
          <path d="M0 92Q73 81 176 94V104H0Z" :fill="u.colors[2]"/>
          <g :transform="'translate(84 93) scale('+scaleOf(u)+')'">
            <FieldUnit :kind="u.id" :archetype="u.archetype" :tier="u.tier" :id="u.id" :travel="0" :moving="false" :strike="false" :hit="false" :progress="0" :fallen="false"/>
          </g>
        </svg>
        <strong class="count">×{{troops[u.id] || 0}}<small v-if="unitCaps && unitCaps[u.id] !== undefined && (!unlocked || unlocked[u.id])" class="cap-sub">/{{unitCaps[u.id]}}</small></strong>
        <span v-if="autoUnit === u.id" class="auto-badge" :title="L('Otomatik üretim aktif','Auto-training active')">⚡ {{L('Oto','Auto')}}</span>
        <span class="tier-chip" :class="{elite:u.id>=5}">{{u.id>=5?L('ELİT','ELITE'):L('TEMEL','BASIC')}}</span>
        <span v-if="cmdBoostText(u)" class="cmd-tag" :title="translateText(activeCommander.title) + L(' bonusu etkin',' bonus active')">★ {{cmdBoostText(u)}}</span>
        <strong class="name">{{translateText(u.name)}}</strong>
        <div class="stats">
          <Swords color="#ffc181" :size="11"/>{{hit(u)}}
          <Heart color="#fc8a78" fill="#ae3548" :size="11"/>{{u.hp}}
        </div>
        <div class="prices">
          <Coins :size="10"/><b :class="{short:bag[0]<u.cost}">{{u.cost}}</b>
          <Wheat :size="10"/><b :class="{short:bag[1]<u.food}">{{u.food}}</b>
          <Clock3 :size="10"/>{{instantTrain ? '0s ⚡' : seconds[u.id]+'s'}}
        </div>
        <div v-if="unlocked && !unlocked[u.id]" class="train locked-bar">
          <Lock :size="10"/>{{translateText(u.unlockLabel)}}
        </div>
        <div v-else class="train" :class="{dim:full||unitAtCap(u.id)||bag[0]<u.cost||bag[1]<u.food}">
          <Plus :size="12"/>{{full?L('Dolu','Full'):unitAtCap(u.id)?L('Sınır Dolu','Max Reached'):'+1 '+translateText(armyScale.unitLabel)}}
        </div>
      </button>
    </div>
    <button type="button" class="nav-arrow right" :aria-label="L('Sağa kaydır','Scroll right')" :disabled="scrollPct >= 0.98" @click="slideTrack(1)"><ChevronRight :size="16"/></button>
    <div class="swipe-hint-bar">
      <div class="swipe-progress"><i :style="{ left: (scrollPct * 50) + '%' }"/></div>
      <small>{{L('← Sağa sola kaydırarak 10 birliği gez →','← Swipe to browse all 10 unit classes →')}}</small>
    </div>
  </div>
</div>
</template>

<style scoped>
.reserve42{overflow:auto;flex:1;padding:6px 12px;background:#0c2532;border:1px solid #43747b;border-radius:12px}
.reserve42 div{display:flex;align-items:center;justify-content:space-between;gap:7px;padding:6px 0;border-top:1px solid #477070;font-size:12px}
.reserve42 button{background:#225459;color:#ffe09a;border:1px solid #967544;border-radius:9px;padding:8px}
.reserve42 p{font-size:12px;color:#b4e6d4}

.academy{margin:0;flex:1;min-height:0;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;gap:4px;overflow:hidden}
.top-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}
.meter,.prices,.stats,.train,.learner,.capacity{display:flex;align-items:center}
.meter{flex:1;color:#a1ebd6;font-size:11px;gap:4px;margin:0}
.squad-note{font-size:10px;color:#cde4dd;opacity:.85;white-space:nowrap}
@media(max-width:680px){.squad-note{display:none}}
.meter b:last-child,.meter svg:nth-last-child(2){color:#ffce7c}
.capacity{flex:1;background:#04171c;height:6px;border-radius:8px;overflow:hidden;margin:0 2px}
.capacity div{height:100%;background:#78d2b9}.capacity div+div{background:#edb861}
.tier-tabs{display:flex;align-items:center;gap:4px;flex-shrink:0}
.tier-tabs button{padding:3px 8px;font-size:10.5px;border-radius:8px}
.info-guide-btn{display:inline-flex;align-items:center;gap:3px;background:#103946;border:1px solid rgba(124,245,208,.48);color:#caffef;font-weight:800}
.info-guide-btn.on{background:linear-gradient(135deg,#ffe29a,#d99a3e);color:#261504;border-color:#fff2c0}
.unit-guide-overlay{flex:1;min-height:0;overflow-y:auto;padding:7px 9px;border-radius:10px;background:#071d26;border:1px solid rgba(244,200,117,.55);display:grid;gap:6px;align-content:start}
.ug-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
.ug-head b{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#ffe4a0}
.ug-x{padding:2px 5px;min-height:22px;border-radius:6px;background:rgba(255,255,255,.1)}
.ug-tip{margin:0;font-size:10.5px;color:#9cf2d4;background:rgba(18,90,78,.28);border:1px solid rgba(114,234,196,.35);padding:4px 7px;border-radius:7px}
.ug-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.ug-card{padding:5px 7px;border-radius:8px;background:#0c2934;border:1px solid #355e68;display:grid;gap:2px}
.ug-card.locked{opacity:.65}
.ug-top{display:flex;align-items:center;justify-content:space-between;gap:4px}
.ug-top b{font-size:11px;color:#ffe3a2}
.ug-top span{font-size:9.5px;color:#8cf0c8;font-weight:700}
.ug-stats{display:flex;flex-wrap:wrap;gap:6px;font-size:10px;color:#e8f6f2;font-weight:700}
.ug-card small{font-size:9.5px;color:#a9ccc6;line-height:1.25}
@media(max-width:560px){.ug-grid{grid-template-columns:1fr}}
.swipe-pill{cursor:pointer;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;background:#0b242c;border:1px solid #355e63;color:#9fc9c7;white-space:nowrap}
.swipe-pill.on{background:linear-gradient(135deg,#ffe29a,#d99a3e);border-color:#fff2c0;color:#261504}

.cmd-wrap{display:flex;flex-direction:column;gap:2px;flex-shrink:0}
.cmd-strip{display:flex;align-items:center;gap:5px;overflow-x:auto;scrollbar-width:none}
.cmd-strip::-webkit-scrollbar{display:none}
.cmd-lbl{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:700;color:#ffe299;white-space:nowrap;flex-shrink:0}
.cmd-list{display:flex;gap:4px;flex:1;min-width:0}
.cmd-btn{flex:1;min-width:86px;padding:3px 6px;border-radius:8px;display:inline-flex;flex-direction:row;align-items:center;justify-content:center;gap:3px;text-align:center;background:#0d2c35;border:1px solid #406b70;color:#fff2d6;white-space:nowrap;flex-shrink:0}
.cmd-btn b{font-size:10.5px;line-height:1.15;color:#ffebb5;white-space:nowrap}
.cmd-btn small{font-size:9px;color:#ffb499;white-space:nowrap}
.cmd-btn.on{background:linear-gradient(135deg,#ffe29a,#d99a3e);border-color:#fff3c4;color:#241406}
.cmd-btn.on b{color:#241406}
.cmd-btn.on small{color:#3c2208;font-weight:700}
.cmd-btn.locked{opacity:.55}
.cmd-bonus-bar{display:flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;background:rgba(244,200,117,.14);border:1px solid rgba(244,200,117,.42);color:#ffefc9;font-size:10.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}
.cmd-tag{position:absolute;left:3px;top:18px;background:linear-gradient(135deg,#ffe296,#d89639);color:#241406;padding:1px 4px;border-radius:5px;font-size:8.5px;font-weight:900;pointer-events:none}

.training{display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;gap:4px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;height:24px;min-height:24px;max-height:24px;margin:0;flex-shrink:0;-webkit-overflow-scrolling:touch}
.training.empty{background:rgba(4,23,28,.45);border:1px dashed rgba(120,210,185,.22);border-radius:6px;padding:0 8px}
.queue-idle{font-size:10px;color:#8bb4b0;white-space:nowrap}
.training::-webkit-scrollbar{display:none}
.learner{position:relative;display:inline-flex;align-items:center;flex-shrink:0;white-space:nowrap;gap:5px;background:#193f43;border:1px solid #547377;padding:2px 7px;border-radius:6px;overflow:hidden;font-size:10px;line-height:1.2}
.learner div{position:absolute;bottom:0;left:0;height:2px;background:#f5bd68}
.learner strong{color:#eaf7f1;font-weight:700}
.learner time{color:#ffdda3;font-weight:700;font-variant-numeric:tabular-nums}

.carousel-wrap{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;gap:3px;overflow:hidden}
.card-track{flex:1;min-height:0;display:flex;flex-direction:row;align-items:stretch;gap:6px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:2px 24px}
.card-track::-webkit-scrollbar{display:none}
.nav-arrow{position:absolute;top:calc(50% - 10px);transform:translateY(-50%);z-index:4;width:22px;height:40px;padding:0;display:grid;place-items:center;border-radius:8px;background:rgba(7,26,33,.88);border:1px solid rgba(244,200,117,.58);color:#ffe4a0;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.nav-arrow.left{left:0}.nav-arrow.right{right:0}
.nav-arrow:disabled{opacity:.28}
.swipe-hint-bar{display:flex;align-items:center;justify-content:center;gap:8px;flex-shrink:0;padding:0 4px}
.swipe-progress{position:relative;width:88px;height:4px;border-radius:999px;background:#061b21;overflow:hidden}
.swipe-progress i{position:absolute;top:0;width:50%;height:100%;border-radius:999px;background:linear-gradient(90deg,#ffd878,#78efc6);transition:left .1s linear}
.swipe-hint-bar small{font-size:9.5px;color:#9cc7c3;white-space:nowrap}

.unit{flex:0 0 calc((100% - 24px) / 5);scroll-snap-align:start;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;height:100%;padding:0 0 4px;background:linear-gradient(160deg,var(--dark),#071c24 78%);border:1px solid #997e58;color:#fff2da;border-radius:var(--btn-r);font-size:var(--fs-xs);box-shadow:0 4px 8px #05121960;min-width:118px;min-height:0}
.unit.elite{border-color:#e5b964}
.portrait{display:block;width:100%;flex:1;min-height:32px;max-height:92px}
.count{position:absolute;right:4px;top:3px;background:#102330ee;padding:1px 5px;border-radius:6px;border:1px solid #ffdb9a;font-size:10px}
.cap-sub{font-size:8.5px;color:#ffd88a;font-weight:700;margin-left:1px}
.auto-badge{position:absolute;right:4px;top:21px;background:linear-gradient(135deg,#1d6e5a,#124a42);color:#b7ffdc;padding:1px 4px;border-radius:5px;border:1px solid #79ebb9;font-size:8.5px;font-weight:800;line-height:1.15;pointer-events:none}
.tier-chip{position:absolute;left:3px;top:3px;background:rgba(7,26,33,.84);padding:1px 4px;border-radius:5px;font-size:8px;color:#8cf0c8;font-weight:800;letter-spacing:.3px}
.tier-chip.elite{background:rgba(98,58,12,.92);color:#ffe494;border:1px solid rgba(255,212,115,.55)}
.name{display:block;font:700 11px var(--font-display);color:#ffe3ac;margin-top:1px;padding:0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}
.prices,.stats,.train{justify-content:center;gap:3px;flex-shrink:0}
.stats{margin:1px 0;font-size:10px;flex-wrap:nowrap}.stats svg+svg{margin-left:3px}
.prices{font-size:10px;gap:2px;font-weight:600;flex-wrap:nowrap}.prices svg{color:#ffce77}
.short{color:#ff937d}
.train{margin:2px 4px 0;min-height:24px;background:linear-gradient(#f8da96,#d7a04f);color:#301d0c;border-radius:6px;font-weight:800;font-size:10.5px}
.train.dim{background:#355057;color:#e4e9e7}
.unit.locked{opacity:.74;border-color:#4e636a}
.unit.locked .portrait{filter:grayscale(.65) brightness(.72)}
.train.locked-bar{background:#213038;color:#ffd28c;border:1px solid rgba(244,200,117,.35);font-size:8.5px;padding:2px 3px;line-height:1.1;text-align:center}
.cmd-list .cmd-btn{min-width:86px;padding:3px 6px}
@media(max-width:740px){.unit{flex:0 0 calc((100% - 12px) / 3);min-width:112px}}
@media(max-width:480px){.unit{flex:0 0 calc((100% - 6px) / 2);min-width:120px}.top-strip{flex-wrap:wrap}}
@media(max-height:420px){.cmd-lbl{display:none}.cmd-bonus-bar{font-size:9.5px;padding:1px 5px}.academy{gap:2px}.unit .portrait{min-height:26px;max-height:54px}.swipe-hint-bar small{display:none}.train{min-height:22px;font-size:10px}}
</style>
