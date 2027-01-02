<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Anchor, X, Ship, Coins, Wheat, Trees, Mountain, Check, Hourglass, Wrench, AlertTriangle, Plus } from 'lucide-vue-next'
import { district, province } from './game/realm20'
import { coast46, ships46, portCost46, portKeep46, provincePortDistrict, harborShipsForLevel } from './game/ports46'
import { fleetStatus, shipsAtPort } from './game/naval45'
import { shipTierForKeep } from './game/tierScaling'
import { L, translateText } from './game/i18n'
import Ship45 from './Ship45.vue'

const p = defineProps<{ s: any; now: number; keep: number; starterPortExempt?: boolean; pendingTargetId?: number; pendingTargetName?: string }>()
const emit = defineEmits<{ close: []; port: [id: number]; design: [id: number]; select: [id: number]; repair: []; buildShip: [portId?: number]; upgradeFleet: []; continueSiege: [id: number] }>()
const tab = ref(0)

// Group owned true-seafront districts strictly by Coastal Province (1 Port Per Province!)
const coastalProvinces = computed(() => {
  const byProv = new Map<number, number[]>()
  for (const id of p.s.owned as number[]) {
    if (!coast46.has(id)) continue
    const pid = district(id).province_id
    const list = byProv.get(pid) || []
    list.push(id)
    byProv.set(pid, list)
  }
  return [...byProv.entries()].map(([pid, ids]) => {
    const builtId = provincePortDistrict(p.s.ports46, pid)
    const activeId = builtId && ids.includes(builtId) ? builtId : ids[0]
    const harbor = p.s.ports46[activeId] || { level: 0, end: 0 }
    return {
      provinceId: pid,
      provinceName: province(pid) || '',
      districts: ids,
      builtId: builtId && ids.includes(builtId) ? builtId : 0,
      defaultId: activeId,
      level: harbor.level || 0,
      end: harbor.end || 0,
    }
  })
})

const selectedProv = ref(coastalProvinces.value[0]?.provinceId || 0)
const selectedDistrict = ref(coastalProvinces.value[0]?.defaultId || 0)

watch(selectedProv, (pid) => {
  const entry = coastalProvinces.value.find((x) => x.provinceId === pid)
  if (entry) selectedDistrict.value = entry.builtId || entry.districts[0]
})

const activeEntry = computed(() => coastalProvinces.value.find((x) => x.provinceId === selectedProv.value) || coastalProvinces.value[0] || null)
const selected = computed(() => {
  if (!activeEntry.value) return 0
  if (activeEntry.value.builtId) return activeEntry.value.builtId
  return activeEntry.value.districts.includes(selectedDistrict.value) ? selectedDistrict.value : activeEntry.value.districts[0]
})
const harbor = computed(() => (selected.value ? p.s.ports46[selected.value] || { level: 0, end: 0 } : { level: 0, end: 0 }))
const maxPort = computed(() => Math.max(0, ...coastalProvinces.value.map((x) => x.level)))
const cost = computed(() => portCost46(harbor.value.level + 1))
const shipTier = computed(() => shipTierForKeep(p.keep || 0))
const fleet = computed(() => fleetStatus(p.s, maxPort.value, p.keep || 0))
const scaledShipCost = (base: number[]) => base.map((v) => Math.round(v * shipTier.value.cost))
const nonTier3Count = computed(() => fleet.value.ships.filter((sh) => sh.kind < 2).length)
const wait = (end: number) => {
  const n = Math.max(0, Math.ceil((end - p.now) / 1000))
  return Math.floor(n / 60) + L(' dk ', 'm ') + (n % 60) + L(' sn', 's')
}
const icons = [Coins, Wheat, Trees, Mountain]
</script>
<template>
<div class="portback46" @click.self="emit('close')"><article class="portwin46" role="dialog" :aria-label="L('Liman ve tersane','Harbor & Shipyard')">
<header>
  <h2><Anchor :size="20"/> {{L('Liman, Filo & Tersane','Harbor, Fleet & Shipyard')}} <small class="ship-k-pill">{{shipTier.label}} · ×{{shipTier.power.toFixed(2)}}</small></h2>
  <button :aria-label="L('Tersaneyi kapat','Close shipyard')" @click="emit('close')"><X :size="18"/></button>
</header>
<nav>
  <button :class="{on:tab===0}" @click="tab=0"><Ship :size="14"/> {{L('Filom','My Fleet')}} ({{fleet.count}}/{{fleet.maxSlots}})</button>
  <button :class="{on:tab===1}" @click="tab=1"><Anchor :size="14"/> {{L('İl Limanları','Provincial Harbors')}} ({{coastalProvinces.length}})</button>
  <button :class="{on:tab===2}" @click="tab=2"><Wrench :size="14"/> {{L('Gemi Sınıfları','Ship Classes')}}</button>
</nav>

<!-- TAB 0: FLEET DAMAGE, REPAIR & SHIPBUILDING -->
<div v-if="tab===0" class="fleet-tab70">
  <div v-if="maxPort<1" class="fleet-warn">
    <AlertTriangle :size="16"/>
    <span>{{L('Deniz seferi ve gemi inşası için önce “İl Limanları” sekmesinden deniz kıyısındaki bir ilde Liman Sv. 1 kurmalısın.','Build a Lv.1 Harbor in a coastal province under “Provincial Harbors” to unlock naval campaigns and shipbuilding.')}}</span>
  </div>
  <div v-else-if="fleet.isEmpty" class="fleet-warn">
    <AlertTriangle :size="16"/>
    <span>{{L('Filonda aktif savaş gemisi yok! Denizden kuşatma yapabilmek için yeni gemi inşa et.','No active warships in your fleet! Build a new ship below to launch naval sieges.')}}</span>
  </div>
  <div v-else-if="fleet.isDamaged" class="fleet-warn">
    <AlertTriangle :size="16"/>
    <span>{{L(`Filon hasarlı (Genel Dayanım %${fleet.hullPct} · ${fleet.damagedCount} hasarlı gemi)! Hasarlı gemilerle denize açılamazsın — önce tamir et!`,`Your fleet is damaged (Hull ${fleet.hullPct}% · ${fleet.damagedCount} damaged ship(s))! Repair your ships before sailing!`)}}</span>
  </div>
  <div v-else class="fleet-ok">
    <Check :size="16"/>
    <span>{{L(`Filo sağlam ve deniz kuşatmasına hazır! (${fleet.count} × ${ships46[s.ship46]?.name})`,`Fleet intact and ready for naval siege! (${fleet.count} × ${translateText(ships46[s.ship46]?.name || '')})`)}}</span>
    <button v-if="p.pendingTargetId" type="button" class="gold cont-siege-btn" @click="emit('continueSiege', p.pendingTargetId)">
      ⚔️ {{L('Kuşatmaya Devam Et','Continue Siege')}} → {{p.pendingTargetName || ''}}
    </button>
  </div>

  <div class="ship-cards70">
    <div v-for="sh in fleet.ships" :key="sh.id" class="ship-unit70" :class="{dmg:sh.hp<sh.maxHp}">
      <svg viewBox="-100 -137 200 175"><Ship45 :kind="sh.kind"/></svg>
      <b>{{translateText(ships46[sh.kind]?.name || '')}} #{{sh.id}}</b>
      <div class="hp-track"><i :style="{width:Math.round((sh.hp/Math.max(1,sh.maxHp))*100)+'%'}"/></div>
      <small data-no-i18n v-if="sh.portId">⚓ {{district(sh.portId)?.name||''}}</small>
      <small>{{sh.hp}} / {{sh.maxHp}} {{L('can','HP')}} · {{sh.hp<sh.maxHp?L('Hasarlı ⚠','Damaged ⚠'):L('Sağlam ✓','Intact ✓')}}</small>
    </div>
    <div v-if="maxPort>=1 && fleet.count<fleet.maxSlots" class="ship-unit70 empty-slot">
      <Plus :size="24"/>
      <b>{{L('Boş Kızak','Empty Slipway')}}</b>
      <small>{{L('Yeni '+ships46[s.ship46]?.name+' inşa edilebilir','Ready to build a new '+translateText(ships46[s.ship46]?.name || ''))}}</small>
    </div>
  </div>

  <div class="fleet-actions70" v-if="maxPort>=1">
    <div v-if="fleet.isDamaged && !fleet.isEmpty" class="act-box">
      <div class="cost46">
        <span v-for="(v,i) in fleet.repairCost" :key="i" :class="{poor:s.bag[i]<v}"><component :is="icons[i]" :size="14"/>{{v}}</span>
      </div>
      <button class="gold" :disabled="!!s.march?.sea45||!!s.march2?.sea45||!!s.war||fleet.repairCost.some((v,i)=>s.bag[i]<v)" @click="emit('repair')">
        <Wrench :size="15"/> {{L(`Filoyu Tamir Et (%${fleet.hullPct} → %100)`,`Repair Fleet (${fleet.hullPct}% → 100%)`)}}
      </button>
    </div>
    <div v-if="nonTier3Count>0 && p.s.designs46?.includes(2)" class="act-box">
      <small>{{L(`${nonTier3Count} adet düşük seviye gemi var. İstanbul seferi için tüm gemiler Sv. 3 Bombardıman Gemisi olmalı.`,`${nonTier3Count} lower-tier ship(s). İstanbul requires all ships to be Lv. 3 Bombardment Ships.`)}}</small>
      <button class="gold" :disabled="!!s.march?.sea45||!!s.march2?.sea45||!!s.war" @click="emit('upgradeFleet')">
        <Wrench :size="15"/> {{L(`Tüm Gemileri Sv. 3’e Yükselt (${nonTier3Count})`,`Upgrade All to Lv. 3 (${nonTier3Count})`)}}
      </button>
    </div>
    <div v-if="fleet.count<fleet.maxSlots" class="act-box">
      <div class="cost46">
        <span v-for="(v,i) in fleet.buildCost" :key="i" :class="{poor:s.bag[i]<v}"><component :is="icons[i]" :size="14"/>{{v}}</span>
      </div>
      <button class="on" :disabled="!!s.march?.sea45||!!s.march2?.sea45||!!s.war||fleet.buildCost.some((v,i)=>s.bag[i]<v)" @click="emit('buildShip', activeEntry?.builtId || undefined)">
        <Plus :size="15"/> {{L(`Yeni ${ships46[s.ship46]?.name} İnşa Et (${fleet.count}/${fleet.maxSlots})`,`Build New ${translateText(ships46[s.ship46]?.name || '')} (${fleet.count}/${fleet.maxSlots})`)}}
      </button>
    </div>
  </div>
</div>

<!-- TAB 1: PROVINCIAL HARBORS (STRICTLY 1 PORT PER COASTAL PROVINCE!) -->
<div v-else-if="tab===1" class="harborbody46">
 <aside>
   <button v-for="cp in coastalProvinces" :key="cp.provinceId" :class="{on:activeEntry?.provinceId===cp.provinceId}" @click="selectedProv=cp.provinceId">
     <span data-no-i18n><Anchor :size="13"/> {{cp.provinceName}}</span>
     <small>{{cp.level?L('Sv.','Lv.')+cp.level+' · '+shipsAtPort(p.s,cp.builtId||cp.defaultId).length+'/'+harborShipsForLevel(cp.level):cp.end?L('İnşaat','Building'):L('Kur','Build')}}</small>
   </button>
   <p v-if="!coastalProvinces.length">{{L('Önce denize kıyısı olan bir ilçeyi fethet. Her kıyı ilinde yalnızca 1 liman kurulabilir.','Conquer a coastal district first. Only 1 harbor can be built per coastal province.')}}</p>
 </aside>
 <section v-if="activeEntry && selected">
   <svg viewBox="0 0 420 170" class="dockart46">
     <path d="M0 0H420V170H0Z" fill="#17495e"/><path d="M0 102Q130 78 230 105T420 99V170H0Z" fill="#277e88"/>
     <path d="M0 84L71 76 150 96 239 72 420 96V0H0Z" fill="#c4a875"/>
     <path d="M64 81L122 103 110 152 59 126ZM223 81L250 94 237 148 204 132Z" fill="#9e714e" stroke="#e7c28c" stroke-width="3"/>
     <path d="M152 82V32H192V83Z" fill="#c5a57d" stroke="#e9c995" stroke-width="3"/><path d="M145 31L171 8 201 32Z" fill="#96514b"/><path d="M165 55H181V82H165Z" fill="#35424a"/>
     <Ship45 :kind="s.ship46" transform="translate(319 133) scale(.58)"/>
   </svg>
   <h3><span data-no-i18n>{{activeEntry.provinceName}}</span> {{L('İl Limanı','Provincial Harbor')}} · <span data-no-i18n>{{district(selected).name}}</span></h3>
   <div v-if="!activeEntry.builtId && activeEntry.districts.length > 1" class="shore-pick">
     <small>{{L('Kıyı iskelesi konumu (il başına 1 liman):','Coastal pier location (1 harbor per province):')}}</small>
     <div>
       <button v-for="did in activeEntry.districts" :key="did" type="button" data-no-i18n :class="{on:selected===did}" @click="selectedDistrict=did">{{district(did).name}}</button>
     </div>
   </div>
   <p>{{L('Liman Sv.','Harbor Lv.')}}{{harbor.level}} · {{harbor.level<=1?L('İskele ve kadırga rıhtımı','Pier & galley dock'):harbor.level===2?L('Kalyon tersanesi','Galleon shipyard'):L('Ağır kuşatma tersanesi','Heavy siege shipyard')}} <template v-if="harbor.level>=1">· <b>{{shipsAtPort(p.s,selected).length}}/{{harborShipsForLevel(harbor.level)}} {{L('bağlı gemi','bound ships')}}</b></template></p>
   <p class="effect46">{{harbor.level?L('Bu limanın seviyesine göre en az '+harborShipsForLevel(harbor.level)+' gemi bağlıdır (Sv.1: 2 · Sv.2: 3 · Sv.3: 4). En yakın saldırıya bu limanın gemileri kalkar.','Bound ships scale by harbor level (Lv.1: 2 · Lv.2: 3 · Lv.3: 4). Ships launch from the nearest harbor to the target.'):L('İlk liman kurulduğunda en az 2 Kadırga suya indirilir ve deniz seferleri açılır.','Building a harbor launches at least 2 Galleys and unlocks naval campaigns.')}}</p>
   <div class="cost46" v-if="harbor.level<3"><span v-for="(v,i) in cost" :key="i" :class="{poor:s.bag[i]<v}"><component :is="icons[i]" :size="15"/>{{v}}</span></div>
   <button v-if="harbor.end" disabled><Hourglass :size="15"/>{{wait(harbor.end)}}</button>
   <button v-else :disabled="harbor.level>=3||keep<portKeep46(harbor.level+1,!!p.starterPortExempt)||cost.some((v,i)=>s.bag[i]<v)" @click="emit('port',selected)">{{harbor.level>=3?L('İl limanı tamamlandı','Harbor Maxed'):keep<portKeep46(harbor.level+1,!!p.starterPortExempt)?L('İç Kale Sv.'+portKeep46(harbor.level+1,!!p.starterPortExempt)+' gerekli','Inner Keep Lv.'+portKeep46(harbor.level+1,!!p.starterPortExempt)+' required'):harbor.level?L('Limanı yükselt','Upgrade Harbor'):L('İl limanını kur','Build Harbor')}}<span v-if="harbor.level<3"> · {{Math.pow(harbor.level+1,2)*2}} {{L('dk','min')}}</span></button>
 </section>
</div>

<!-- TAB 2: SHIP CLASSES -->
<div v-else class="ships46">
 <article v-for="(ship,i) in ships46" :key="i" :class="{equipped:s.ship46===i}">
  <div class="ship-art46"><svg viewBox="-100 -137 200 175" preserveAspectRatio="xMidYMid meet"><Ship45 :kind="i"/></svg></div>
  <h3>{{translateText(ship.name)}}</h3>
  <small class="ship-role46">{{translateText(ship.role)}}</small>
  <p class="ship-note46">{{translateText(ship.note)}}</p>
  <div class="cost46 ship-meta46" v-if="!s.designs46.includes(i)"><span v-for="(v,j) in scaledShipCost(ship.cost)" :key="j" :class="{poor:s.bag[j]<v}"><component :is="icons[j]" :size="12"/>{{v}}</span></div>
  <div class="cost46 ship-meta46 ready46" v-else><span><Check :size="12"/> {{L('Plan hazır','Unlocked')}}</span></div>
  <button v-if="s.yards46[i]" disabled>{{wait(s.yards46[i])}}</button>
  <button v-else-if="!s.designs46.includes(i)" :disabled="maxPort<ship.port||ship.cost.some((v,j)=>s.bag[j]<v)" @click="emit('design',i)">{{maxPort<ship.port?L('Liman Sv.'+ship.port+' gerekli','Harbor Lv.'+ship.port+' req.'):L('Planı hazırla · '+ship.seconds/60+' dk','Blueprint · '+ship.seconds/60+'m')}}</button>
  <button v-else :disabled="s.ship46===i||!!s.march||!!s.war" @click="emit('select',i)"><Check v-if="s.ship46===i" :size="13"/>{{s.ship46===i?L('Filoda etkin','Active'):L('Filoya uygula','Equip')}}</button>
 </article>
</div>
<footer>{{L('Her kıyı ilinde yalnızca 1 liman kurulabilir; hasarlı gemiler tamir edilmeden denize açılamaz.','Only 1 harbor per coastal province; damaged warships must be repaired before sailing.')}}</footer>
</article></div>
</template>
<style scoped>
.portback46{position:fixed;inset:0;z-index:120;display:grid;place-items:center;padding:max(8px,var(--inset-top)) max(10px,var(--inset-right)) max(8px,var(--inset-bottom)) max(10px,var(--inset-left));background:#03111de3;color:#e6efed}
.portwin46{width:min(calc(860px * var(--ui-scale)),100%);height:min(calc(460px * var(--ui-scale)),calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 18px));display:flex;flex-direction:column;gap:var(--gap-sm);padding:calc(12px * var(--ui-scale));background:linear-gradient(135deg,#153b47,#0b2233);border:1px solid #caa160;border-radius:calc(14px * var(--ui-scale))}
header,nav{display:flex;align-items:center;gap:8px;flex-shrink:0}header{justify-content:space-between}h2{margin:0;display:flex;gap:8px;align-items:center;font:700 18px Georgia;color:#ffe3a4}h3{margin:0;font:700 15px Georgia;color:#ffdfa0}
.ship-k-pill{padding:2px 8px;border-radius:999px;background:rgba(244,200,117,.18);border:1px solid rgba(244,200,117,.55);color:#ffe49c;font-size:11px;font-weight:900;white-space:nowrap}
button{display:flex;align-items:center;justify-content:center;gap:5px;background:#224b59;border:1px solid #647f85;color:#edf2e8;border-radius:8px;padding:7px 10px;font-weight:700;font-size:12.5px}
.on,.gold,section>button,.ships46 button{background:#dfb66f;color:#17303b;border-color:#f4d89d}button:disabled{opacity:.55}
.fleet-tab70{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px}
.fleet-warn{display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:10px;background:rgba(168,46,46,.32);border:1px solid #ff9c87;color:#ffe4dc;font-size:12.5px;font-weight:600}
.fleet-ok{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 11px;border-radius:10px;background:rgba(34,126,96,.3);border:1px solid #6ae6b8;color:#e6fff5;font-size:12.5px;font-weight:600}
.cont-siege-btn{margin-left:auto;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:800;white-space:nowrap}
.ship-cards70{display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:8px}
.ship-unit70{background:#0d2c3a;border:1px solid #487382;border-radius:11px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}
.ship-unit70.dmg{border-color:#ff8f74;background:#281e24}
.ship-unit70.empty-slot{border-style:dashed;opacity:.72;justify-content:center}
.ship-unit70 svg{height:58px;max-width:100%}
.ship-unit70 b{font-size:12px;color:#ffe5a3}
.hp-track{width:100%;height:6px;background:#071923;border-radius:999px;overflow:hidden}
.hp-track i{display:block;height:100%;background:linear-gradient(90deg,#4ee6b4,#ffe08a)}
.fleet-actions70{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:auto}
.act-box{background:#09212c;border:1px solid #3c6573;border-radius:11px;padding:9px;display:grid;gap:7px}
.harborbody46{flex:1;min-height:0;overflow:hidden;display:grid;grid-template-columns:190px 1fr;gap:12px}.harborbody46 aside{min-height:0;overflow:auto;display:flex;flex-direction:column;gap:5px}.harborbody46 aside button{justify-content:space-between}.harborbody46 aside button>span{display:inline-flex;align-items:center;gap:5px}.harborbody46 section{min-width:0;overflow:auto;display:grid;gap:7px;align-content:start}.dockart46{height:90px;width:100%;border-radius:10px;background:#193c50}
.shore-pick{display:grid;gap:4px}.shore-pick>div{display:flex;flex-wrap:wrap;gap:5px}.shore-pick button{padding:4px 8px;font-size:11px}
p{margin:0;font-size:12.5px;line-height:1.35}small,footer{font-size:11px;color:#b8d3d5}.effect46{color:#f5d69a}.cost46{display:flex;flex-wrap:wrap;gap:10px}.cost46 span{display:flex;align-items:center;gap:4px;color:#efca8b;font-size:12px}.cost46 .poor{color:#ff9f87}
.ships46{flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(6px,1vw,10px);min-height:0;overflow-y:auto;overflow-x:hidden;align-items:stretch}
.ships46 article{min-width:0;min-height:0;background:#0d2c3a;border:1px solid #537583;border-radius:11px;padding:clamp(6px,1.4vh,10px) clamp(7px,1vw,10px);display:flex;flex-direction:column;gap:clamp(3px,0.8vh,6px);text-align:center;overflow:hidden;box-sizing:border-box}
.ships46 .equipped{border-color:#f5cc79;background:#234849}
.ship-art46{flex:0 0 auto;height:clamp(46px,15vh,78px);display:flex;align-items:center;justify-content:center;width:100%}
.ship-art46 svg{width:100%;height:100%;display:block}
.ships46 h3{font-size:clamp(12px,2vh,15px);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ship-role46{font-size:clamp(10px,1.6vh,11.5px);line-height:1.2;color:#b8d3d5;min-height:2.4em;display:flex;align-items:center;justify-content:center}
.ship-note46{margin:0;font-size:clamp(10px,1.6vh,11.5px);line-height:1.25;color:#dcece9;flex:1;display:flex;align-items:center;justify-content:center}
.ship-meta46{justify-content:center;gap:4px 8px;min-height:18px;flex-shrink:0}
.ship-meta46 span{font-size:clamp(10px,1.5vh,11.5px)}
.ship-meta46.ready46 span{color:#7ef2c2;font-weight:700}
.ships46 button{margin-top:auto;flex-shrink:0;width:100%;min-height:clamp(28px,5.2vh,34px);padding:clamp(4px,0.9vh,6px) 8px;font-size:clamp(10.5px,1.6vh,12px);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(max-height:440px){
 .portwin46{padding:8px 10px;gap:6px}
 .portwin46 h2{font-size:15.5px}
 .portwin46 nav button{padding:5px 8px;font-size:11.5px}
 .portwin46 footer{font-size:10px}
 .ship-art46{height:clamp(40px,13vh,58px)}
 .ship-role46{min-height:0}
}
@media(max-width:440px){.harborbody46{grid-template-columns:120px 1fr}.ships46{grid-template-columns:1fr}}
</style>
