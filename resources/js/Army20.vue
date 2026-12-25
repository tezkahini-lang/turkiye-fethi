<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Award, Clock3, Coins, Heart, Lock, Plus, Shield, Swords, Wheat } from 'lucide-vue-next'
import FieldUnit from './FieldUnit.vue'
import { COMMANDER_CLASSES, type TroopClass } from './game/roster26'
import { getArmyScale, formatMen } from './game/armyScale70'
import { L, translateText } from './game/i18n'

const props = defineProps<{
  types: TroopClass[]
  troops: number[]
  reserve?: number[]
  unlocked?: boolean[]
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
const manage=ref(false)
const tab = ref<0 | 1>(0)

const armyScale = computed(() => getArmyScale(props.keepLevel || 1))
const visibleUnits = computed(() => (tab.value === 0 ? props.types.slice(0, 5) : props.types.slice(5, 10)))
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
      <button v-if="reserve" type="button" :class="{on:manage}" @click="manage=!manage">{{manage?L('Eğitim','Training'):L('Garnizon','Garrison')}} · {{reserve.reduce((a,b)=>a+b,0)}} {{L('yedek','reserve')}}</button>
      <button type="button" :class="{on:tab===0}" @click="tab=0">{{L('Temel (Sv.1–8)','Basic (Lv.1–8)')}}</button>
      <button type="button" :class="{on:tab===1}" @click="tab=1">{{L('Elit (Sv.10–50)','Elite (Lv.10–50)')}}</button>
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

  <!-- ACTIVE TRAINING QUEUE -->
  <div v-if="training.length" class="training">
    <div v-for="(unit,i) in waiting" :key="i" class="learner">
      <div :style="{width:unit.progress+'%'}"></div>
      <strong>{{translateText(types[unit.type]?.shortName || '')}}</strong><time>{{unit.timer}}</time>
    </div>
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
  <div v-else class="card-grid">
    <button
      v-for="u in visibleUnits"
      :key="u.id"
      type="button"
      class="unit"
      :class="{ locked: unlocked && !unlocked[u.id] }"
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
      <strong class="count">×{{troops[u.id] || 0}}</strong>
      <span v-if="autoUnit === u.id" class="auto-badge" :title="L('Otomatik üretim aktif','Auto-training active')">⚡ {{L('Oto','Auto')}}</span>
      <span class="role-tag">{{translateText(u.shortName)}}</span>
      <span v-if="cmdBoostText(u)" class="cmd-tag" :title="translateText(activeCommander.title) + L(' bonusu etkin',' bonus active')">★ {{cmdBoostText(u)}}</span>
      <strong class="name">{{translateText(u.name)}}</strong>
      <div class="stats">
        <Swords color="#ffc181" :size="12"/>{{hit(u)}}
        <Heart color="#fc8a78" fill="#ae3548" :size="12"/>{{u.hp}}
      </div>
      <div class="prices">
        <Coins :size="11"/><b :class="{short:bag[0]<u.cost}">{{u.cost}}</b>
        <Wheat :size="11"/><b :class="{short:bag[1]<u.food}">{{u.food}}</b>
        <Clock3 :size="10"/>{{instantTrain ? '0s ⚡' : seconds[u.id]+'s'}}
      </div>
      <div v-if="unlocked && !unlocked[u.id]" class="train locked-bar">
        <Lock :size="11"/>{{translateText(u.unlockLabel)}}
      </div>
      <div v-else class="train" :class="{dim:full||bag[0]<u.cost||bag[1]<u.food}">
        <Plus :size="13"/>{{full?L('Dolu','Full'):'+1 '+translateText(armyScale.unitLabel)}}
      </div>
    </button>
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
.tier-tabs{display:flex;gap:4px;flex-shrink:0}
.tier-tabs button{padding:3px 9px;font-size:11px;border-radius:8px}

.cmd-wrap{display:flex;flex-direction:column;gap:3px;flex-shrink:0}
.cmd-strip{display:flex;align-items:center;gap:5px;overflow-x:auto;scrollbar-width:none}
.cmd-lbl{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:700;color:#ffe299;white-space:nowrap}
.cmd-list{display:flex;gap:4px;flex:1}
.cmd-btn{flex:1;min-width:96px;padding:3px 7px;border-radius:8px;flex-direction:row;align-items:center;justify-content:center;gap:4px;text-align:center;background:#0d2c35;border:1px solid #406b70;color:#fff2d6}
.cmd-btn b{font-size:11px;line-height:1.15;color:#ffebb5;white-space:nowrap}
.cmd-btn small{font-size:9px;color:#ffb499;white-space:nowrap}
.cmd-btn.on{background:linear-gradient(135deg,#ffe29a,#d99a3e);border-color:#fff3c4;color:#241406}
.cmd-btn.on b{color:#241406}
.cmd-btn.on small{color:#3c2208;font-weight:700}
.cmd-btn.locked{opacity:.55}
.cmd-bonus-bar{display:flex;align-items:center;gap:5px;padding:3px 8px;border-radius:7px;background:rgba(244,200,117,.14);border:1px solid rgba(244,200,117,.42);color:#ffefc9;font-size:11px;line-height:1.2}
.cmd-bonus-bar b{color:#ffe08c;white-space:nowrap}
.cmd-tag{position:absolute;left:3px;top:18px;background:linear-gradient(135deg,#ffe296,#d89639);color:#241406;padding:1px 5px;border-radius:5px;font-size:8.5px;font-weight:900}

.training{display:flex;gap:4px;overflow-x:auto;margin:0;flex-shrink:0}
.learner{position:relative;flex-shrink:0;gap:5px;background:#193f43;border:1px solid #547377;padding:2px 6px;border-radius:6px;overflow:hidden;font-size:10px}
.learner div{position:absolute;bottom:0;left:0;height:2px;background:#f5bd68}
.learner time{color:#ffdda3}

.card-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;align-items:stretch}
.unit{display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;height:100%;padding:0 0 4px;background:linear-gradient(160deg,var(--dark),#071c24 78%);border:1px solid #997e58;color:#fff2da;border-radius:var(--btn-r);font-size:var(--fs-xs);box-shadow:0 4px 8px #05121960;min-width:0;min-height:0}
.portrait{display:block;width:100%;flex:1;min-height:30px;max-height:74px}
.count{position:absolute;right:4px;top:3px;background:#102330ee;padding:1px 5px;border-radius:6px;border:1px solid #ffdb9a;font-size:var(--fs-xs)}
.auto-badge{position:absolute;right:4px;top:22px;background:linear-gradient(135deg,#1d6e5a,#124a42);color:#b7ffdc;padding:1px 5px;border-radius:5px;border:1px solid #79ebb9;font-size:8.5px;font-weight:800;line-height:1.15;pointer-events:none}
.role-tag{position:absolute;left:3px;top:3px;background:rgba(7,26,33,.82);padding:1px 4px;border-radius:5px;font-size:var(--fs-2xs);color:#8cf0c8;font-weight:700}
.name{display:block;font:700 var(--fs-xs) var(--font-display);color:#ffe3ac;margin-top:2px;padding:0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}
.prices,.stats,.train{justify-content:center;gap:3px;flex-shrink:0}
.stats{margin:1px 0;font-size:var(--fs-2xs)}.stats small{font-size:var(--fs-2xs);color:#ffd2a0}.stats svg+svg{margin-left:3px}
.prices{font-size:var(--fs-2xs);gap:2px;font-weight:600}.prices svg{color:#ffce77}
.short{color:#ff937d}
.train{margin:3px 4px 0;min-height:var(--btn-h-sm);background:linear-gradient(#f8da96,#d7a04f);color:#301d0c;border-radius:calc(6px * var(--ui-scale));font-weight:800;font-size:var(--fs-xs)}
.train.dim{background:#355057;color:#e4e9e7}
.unit.locked{opacity:.74;border-color:#4e636a}
.unit.locked .portrait{filter:grayscale(.65) brightness(.72)}
.train.locked-bar{background:#213038;color:#ffd28c;border:1px solid rgba(244,200,117,.35);font-size:8.5px;padding:2px 3px;line-height:1.1;text-align:center}
.card-grid{overflow:auto;grid-auto-rows:minmax(142px,1fr)}
.unit .portrait{min-height:62px;max-height:126px}
.unit .role-tag{display:none}
.unit .stats,.unit .prices{flex-wrap:nowrap}
.unit .name{font-size:11px}
.cmd-list .cmd-btn{min-width:86px;padding:4px}
@media(max-width:680px){.card-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.top-strip{flex-wrap:wrap}}
@media(max-height:400px){.cmd-lbl{display:none}.cmd-bonus-bar{font-size:10px;padding:1px 5px}.academy{gap:2px}.card-grid{grid-auto-rows:minmax(116px,1fr)}.unit .portrait{min-height:34px;max-height:52px}}
</style>
