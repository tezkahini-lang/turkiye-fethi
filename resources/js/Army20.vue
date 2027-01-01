<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Award, ChevronLeft, ChevronRight, Clock3, Coins, Heart, HelpCircle, Lock, Plus, Shield, Swords, Wheat, X } from 'lucide-vue-next'
import FieldUnit from './FieldUnit.vue'
import { COMMANDER_CLASSES, type TroopClass } from './game/roster26'
import { getArmyScale, formatMen } from './game/armyScale70'
import { troopTierForKeep, troopExtraMaterials } from './game/tierScaling'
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
const reserveCount = computed(() => (props.reserve || []).reduce((a, b) => a + b, 0))
const trackRef = ref<HTMLElement | null>(null)
const activeGroup = ref<0 | 1>(0)
const scrollPct = ref(0)

const armyScale = computed(() => getArmyScale(props.keepLevel || 1))
const troopTier = computed(() => troopTierForKeep(props.keepLevel || 0))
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
const extraMat = (u: TroopClass) => troopExtraMaterials(u, props.keepLevel || 0)
const canAfford = (u: TroopClass) => {
  const ex = extraMat(u)
  return props.bag[0] >= u.cost && props.bag[1] >= u.food + ex.extraFood && props.bag[2] >= ex.wood && props.bag[3] >= ex.stone
}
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
      <span class="k-tier-pill" :title="L('İç Kale her 10 seviyede otomatik Kademe artırır','Auto-upgrades tier every 10 Inner Keep levels')">{{troopTier.label}} · ×{{troopTier.power.toFixed(2)}}</span>
      <button type="button" class="info-guide-btn" :class="{on:guideOpen}" @click="manage=false;guideOpen=true" :title="L('Birliklerin görev, güç ve sur bonusu rehberi','Unit roles, power, and wall-bonus guide')"><HelpCircle :size="12"/> {{L('Bilgi','Guide')}}</button>
      <button type="button" class="garrison-btn" :class="{on:manage}" @click="guideOpen=false;manage=true" :title="L('Garnizon ve yedek birlik yönetimi','Manage garrison and reserve units')"><Shield :size="12"/> {{L('Garnizon','Garrison')}} · {{ready}}<template v-if="reserveCount">+{{reserveCount}}</template></button>
      <span class="swipe-pill" :class="{on:activeGroup===0}" @click="jumpGroup(0)">{{L('Temel 1–5','Basic 1–5')}}</span>
      <span class="swipe-pill" :class="{on:activeGroup===1}" @click="jumpGroup(1)">{{L('Elit 6–10','Elite 6–10')}}</span>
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
  <div class="carousel-wrap">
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
          <Wheat :size="10"/><b :class="{short:bag[1]<u.food+extraMat(u).extraFood}">{{u.food+extraMat(u).extraFood}}</b>
          <span v-if="extraMat(u).wood" class="ex-mat" :class="{short:bag[2]<extraMat(u).wood}">🪵{{extraMat(u).wood}}</span>
          <span v-if="extraMat(u).stone" class="ex-mat" :class="{short:bag[3]<extraMat(u).stone}">🪨{{extraMat(u).stone}}</span>
          <Clock3 :size="10"/>{{instantTrain ? '0s ⚡' : seconds[u.id]+'s'}}
        </div>
        <div v-if="unlocked && !unlocked[u.id]" class="train locked-bar">
          <Lock :size="10"/>{{translateText(u.unlockLabel)}}
        </div>
        <div v-else class="train" :class="{dim:full||unitAtCap(u.id)||!canAfford(u)}">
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

  <!-- DEDICATED UNIT GUIDE MODAL WINDOW -->
  <Teleport to="body">
    <div v-if="guideOpen" class="army-modal-backdrop" @click.self="guideOpen=false">
      <div class="army-modal-win" role="dialog" :aria-label="L('Birlik Rehberi','Unit Guide')">
        <div class="am-head">
          <b><HelpCircle :size="16"/> {{L('Birlik Rehberi — Görev, Hasar & Sur Bonusu','Unit Guide — Role, Damage & Wall Bonus')}}</b>
          <button type="button" class="am-x" @click="guideOpen=false"><X :size="16"/></button>
        </div>
        <p class="ug-tip">{{L('5 farklı sınıf (Piyade · Süvari · Tüfekçi · Lağımcı · Topçu) +%30 güç verir. 4 sınıf +%20, 3 sınıf +%10, 2 sınıf %0; tek sınıf (2+ açıkken) −%10 etki eder.','Mixing 5 classes (Infantry · Cavalry · Musket · Sapper · Cannon) grants +30% power. 4 classes +20%, 3 classes +10%, 2 classes 0%; single class suffers −10%.')}}</p>
        <div class="am-scroll">
          <div class="ug-grid">
            <div v-for="u in allUnits" :key="'ug_'+u.id" class="ug-card" :class="{locked: unlocked && !unlocked[u.id]}">
              <div class="ug-top">
                <b>{{translateText(u.name)}}</b>
                <span class="ug-tier" :class="{elite:u.id>=5}">{{u.id>=5?L('ELİT','ELITE'):L('TEMEL','BASIC')}} · {{translateText(u.role)}}</span>
              </div>
              <div class="ug-stats">
                <span><Swords :size="11"/> {{hit(u)}}</span>
                <span><Heart :size="11"/> {{u.hp}}</span>
                <span>🧱 ×{{u.wallMult.toFixed(2)}}</span>
                <span><Coins :size="11"/> {{u.cost}}</span>
                <span><Wheat :size="11"/> {{u.food}}</span>
                <span><Clock3 :size="11"/> {{seconds[u.id]}}s</span>
              </div>
              <small>{{u.archetype==='sapper'?L('Çit ve taş surlara karşı en yüksek yıkım hasarı.','Highest demolition damage vs palisades & walls.'):u.archetype==='cannon'?L('Uzaktan kule/sur döver, ön hat ayaktayken korunur.','Long-range siege fire; shielded while vanguard stands.'):u.archetype==='musket'?L('Menzilli yaylım ateşi, düşman garnizonuna etkilidir.','Ranged volley fire effective against defenders.'):u.archetype==='cavalry'?L('Hızlı ilerler; hilal baskını ve kuşatma kanadında güçlü.','Fast strike unit; excels in crescent flank orders.'):L('Ön hattı tutar ve pahalı topçulara kalkan olur.','Holds the vanguard and shields valuable artillery.')}} · <em>{{translateText(u.unlockLabel)}}</em></small>
            </div>
          </div>
        </div>
        <div class="am-foot">
          <button type="button" class="am-close-btn" @click="guideOpen=false">{{L('Kapat','Close')}}</button>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- DEDICATED GARRISON & RESERVE MODAL WINDOW -->
  <Teleport to="body">
    <div v-if="manage" class="army-modal-backdrop" @click.self="manage=false">
      <div class="army-modal-win" role="dialog" :aria-label="L('Garnizon & Yedek Yönetimi','Garrison & Reserve Management')">
        <div class="am-head">
          <b><Shield :size="16"/> {{L('Garnizon & Yedek Yönetimi','Garrison & Reserve Management')}}</b>
          <span class="am-pill">{{ready}}/{{capacity}} {{translateText(armyScale.pluralLabel)}} · {{formatMen(ready * armyScale.menPerUnit)}} {{L('nefer','troops')}}</span>
          <button type="button" class="am-x" @click="manage=false"><X :size="16"/></button>
        </div>
        <div class="gar-bar">
          <div class="gar-meter"><i :style="{width:Math.min(100,100*ready/Math.max(1,capacity))+'%'}"/></div>
          <small>{{L('Yedek:','Reserve:')}} <b>{{reserveCount}}</b> · {{L('Eğitimde:','Training:')}} <b>{{training.length}}</b></small>
        </div>
        <p class="ug-tip">{{L('Seviye kilitli birlikler yedekte bekler; yer açıldığında uygun yedekler otomatik katılır. İsterseniz aktif birlikleri yedekle değiştirebilir veya %50 iadeyle terhis edebilirsiniz.','Level-locked units wait in reserve and auto-join when capacity opens. Swap active squads with reserves or disband for a 50% refund.')}}</p>
        <div class="am-scroll">
          <div v-if="!types.some(v=>troops[v.id]||reserve?.[v.id])" class="gar-empty">
            <Shield :size="24"/>
            <span>{{L('Garnizonda ve yedekte henüz birlik yok. Kışladan birlik eğiterek ordunu kurabilirsin.','No active or reserve units yet. Train squads in the Barracks to build your army.')}}</span>
          </div>
          <div v-else class="gar-grid">
            <div v-for="u in types.filter(v=>troops[v.id]||reserve?.[v.id])" :key="'gar_'+u.id" class="gar-card">
              <div class="gar-card-top">
                <b>{{translateText(u.name)}}</b>
                <span class="ug-tier" :class="{elite:u.id>=5}">{{translateText(u.role)}}</span>
              </div>
              <div class="gar-counts">
                <span><b>{{troops[u.id] || 0}}</b> {{L('aktif','active')}}</span>
                <span><b>{{reserve?.[u.id] || 0}}</b> {{L('yedek','reserve')}}</span>
                <span v-if="unitCaps && unitCaps[u.id] !== undefined">{{unitUsed(u.id)}}/{{unitCaps[u.id]}} {{L('sınır','cap')}}</span>
              </div>
              <div class="gar-card-foot">
                <button v-if="troops[u.id]" type="button" class="gar-action" @click="emit('rotate',u.id)">
                  {{(reserve||[]).some((n,j)=>n&&j!==u.id&&unlocked?.[j])?L('Yedekle Değiştir','Swap w/ Reserve'):L('1 Terhis · %50 İade','Disband 1 · 50% Refund')}}
                </button>
                <small v-else>{{translateText(u.unlockLabel)}}</small>
              </div>
            </div>
          </div>
        </div>
        <div class="am-foot">
          <button type="button" class="am-close-btn" @click="manage=false">{{L('Kapat','Close')}}</button>
        </div>
      </div>
    </div>
  </Teleport>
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
.k-tier-pill{padding:2px 7px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.52);color:#ffe49c;font-size:10px;font-weight:900;white-space:nowrap}
.info-guide-btn,.garrison-btn{display:inline-flex;align-items:center;gap:3px;background:#103946;border:1px solid rgba(124,245,208,.48);color:#caffef;font-weight:800;cursor:pointer}
.garrison-btn{border-color:rgba(244,200,117,.5);color:#ffe4a8;background:#1a363c}
.info-guide-btn.on,.garrison-btn.on{background:linear-gradient(135deg,#ffe29a,#d99a3e);color:#261504;border-color:#fff2c0}
.army-modal-backdrop{position:fixed;inset:0;z-index:120;background:rgba(3,14,19,.82);display:grid;place-items:center;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.army-modal-win{width:min(760px,100%);max-height:min(88vh,540px);display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:14px;background:linear-gradient(165deg,#0d2e38,#06181f 85%);border:1.5px solid rgba(244,200,117,.62);box-shadow:0 18px 46px rgba(0,0,0,.68);color:#edf8f4;overflow:hidden}
.am-head{display:flex;align-items:center;gap:8px;flex-shrink:0}
.am-head b{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:#ffe6a8;margin-right:auto}
.am-pill{padding:3px 8px;border-radius:999px;background:rgba(18,68,74,.75);border:1px solid rgba(124,245,208,.4);font-size:11px;font-weight:700;color:#c9fff0;white-space:nowrap}
.am-x{width:28px;height:28px;padding:0;display:grid;place-items:center;border-radius:8px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#fff2da;cursor:pointer;flex-shrink:0}
.am-scroll{flex:1;min-height:0;overflow-y:auto;padding-right:2px}
.am-foot{display:flex;justify-content:flex-end;flex-shrink:0}
.am-close-btn{min-width:110px;padding:7px 16px;border-radius:9px;background:linear-gradient(135deg,#f8da96,#d7a04f);color:#2a1707;border:1px solid #fff2c4;font-weight:800;font-size:12px;cursor:pointer}
.ug-tip{margin:0;font-size:11px;line-height:1.35;color:#a8f7dc;background:rgba(18,90,78,.3);border:1px solid rgba(114,234,196,.38);padding:6px 9px;border-radius:8px;flex-shrink:0}
.ug-grid,.gar-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.ug-card,.gar-card{padding:8px 10px;border-radius:10px;background:#0b2833;border:1px solid #355e68;display:grid;gap:4px}
.ug-card.locked{opacity:.68}
.ug-top,.gar-card-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.ug-top b,.gar-card-top b{font-size:12px;color:#ffe4a2}
.ug-tier{font-size:9.5px;color:#8cf0c8;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(15,62,62,.85);border:1px solid rgba(124,245,208,.28);white-space:nowrap}
.ug-tier.elite{color:#ffe494;background:rgba(98,58,12,.75);border-color:rgba(255,212,115,.45)}
.ug-stats{display:flex;flex-wrap:wrap;gap:7px;font-size:10.5px;color:#e8f6f2;font-weight:700}
.ug-stats span{display:inline-flex;align-items:center;gap:3px}
.ug-card small{font-size:10px;color:#b4d6d0;line-height:1.3}
.gar-bar{display:flex;align-items:center;gap:10px;flex-shrink:0;font-size:11px;color:#cdeae2}
.gar-meter{flex:1;height:7px;border-radius:999px;background:#04151b;overflow:hidden;border:1px solid rgba(120,210,185,.25)}
.gar-meter i{display:block;height:100%;background:linear-gradient(90deg,#44d4a8,#f5c96b)}
.gar-counts{display:flex;flex-wrap:wrap;gap:10px;font-size:11px;color:#c9e8e0}
.gar-counts b{color:#ffe4a0}
.gar-card-foot{display:flex;align-items:center;justify-content:flex-end}
.gar-card-foot small{font-size:10px;color:#ffb499}
.gar-action{padding:5px 10px;border-radius:8px;background:#204f55;color:#ffe4a4;border:1px solid #967544;font-size:11px;font-weight:700;cursor:pointer}
.gar-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:28px 16px;text-align:center;color:#9cc7c3;font-size:12px}
@media(max-width:560px){.ug-grid,.gar-grid{grid-template-columns:1fr}.am-pill{display:none}}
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
