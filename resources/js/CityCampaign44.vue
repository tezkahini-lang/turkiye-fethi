<script setup lang="ts">
import {ref,computed} from 'vue'
import {X,Ship,Castle,Check,Coins,Wheat,Trees,Mountain,Hourglass,Gift} from 'lucide-vue-next'
import {cities44,cityTask44,projectCost44} from './game/cities44'
import {province} from './game/realm20'
import {L,translateText} from './game/i18n'
const p=defineProps<{s:any,now:number,available:number[],level:number,focus:number}>()
const emit=defineEmits<{close:[],harbor:[],service:[upgrade:boolean],prepare:[id:number]}>()
const chosen=ref(cities44.includes(p.focus)?p.focus:0)
const list=computed(()=>[0,...[...cities44].sort((a,b)=>Number(p.available.includes(b))-Number(p.available.includes(a)))])
const id=computed(()=>chosen.value),done=computed(()=>id.value?p.s.prepared44.includes(id.value):p.s.fleet44)
const task=computed(()=>cityTask44(id.value)),cost=computed(()=>projectCost44(id.value,p.level))
const remaining=computed(()=>Math.max(0,Math.ceil(((p.s.projects44[id.value]||0)-p.now)/1000)))
const active=computed(()=>!id.value||p.available.includes(id.value)||done.value)
const icons=[Coins,Wheat,Trees,Mountain]
</script>
<template>
<div class="cityback44" @click.self="emit('close')"><article class="citywin44" role="dialog" :aria-label="L('Şehir seferleri','City Campaigns')">
<header><h2><Castle :size="20"/> {{L('Şehir seferleri','City Campaigns')}}</h2><button :aria-label="L('Şehir seferlerini kapat','Close city campaigns')" @click="emit('close')"><X :size="18"/></button></header>
<div class="citybody44"><nav><button v-for="i in list" :key="i" :class="{on:id===i,off:i&&!available.includes(i)&&!s.prepared44.includes(i)}" @click="chosen=i"><Ship v-if="!i" :size="15"/><Check v-else-if="s.prepared44.includes(i)" :size="14"/><span :data-no-i18n="i?true:undefined">{{i?province(i):L('Deniz seferleri','Sea Campaigns')}}</span></button></nav>
<section><div class="art44"><svg viewBox="0 0 300 140">
 <path d="M0 108Q74 92 148 110T300 108V140H0Z" fill="#1c6570"/>
 <template v-if="!id"><path d="M54 92H245L215 121H88Z" fill="#99643d" stroke="#e9bb6a" stroke-width="3"/><path d="M145 19V96M99 29V96M194 37V96" stroke="#c99c65" stroke-width="4"/><path d="M151 24L214 81H151ZM105 34L142 83H105Z" fill="#e5ce9d"/><path d="M53 125Q88 118 125 125T195 125T266 125" fill="none" stroke="#8fd5d5" stroke-width="3"/></template>
 <template v-else><path d="M51 110V59H98V110M203 110V59H250V110M99 110V30H202V110" fill="#aa8862" stroke="#f0cf8c" stroke-width="3"/><path d="M49 56H99M99 28H202M202 56H252" stroke="#eed398" stroke-width="15" stroke-dasharray="10 7"/><path d="M133 110V80Q150 56 168 80V110" fill="#293443"/><path d="M150 19V0L190 7 150 15" fill="#aa3c49" stroke="#dfae6d"/><path d="M113 45H122M181 45H190M65 74H78M224 74H237" stroke="#392c35" stroke-width="8"/></template>
 </svg></div><small>{{id?province(id)+L(' · Merkez kalesi hazırlığı',' · Provincial capital preparation'):L('Adalar · Bozcaada · Gökçeada · Marmara','Islands · Bozcaada · Gökçeada · Marmara')}}</small>
 <h3>{{translateText(task[0])}}</h3><p>{{translateText(task[1])}}</p>
 <p class="bonus44">{{id?L('Merkez saldırısı açılır · Bu ilde +8 ordu gücü','Unlocks capital assault · +8 army power in this province'):L('Adalara gidiş ve dönüş seferleri açılır · Denizde +60 sn yol süresi','Unlocks island crossings · +60s sea voyage time')}}</p>
 <button v-if="!id" @click="emit('harbor')"><Ship :size="15"/> {{L('Limanlar ve gemi sınıfları','Harbors & Ship Classes')}}</button>
 <div v-if="!id&&s.fleet44" class="dock45">
 <b>{{L('Filo Sv.','Fleet Lv.')}}{{s.navy45}} · {{s.navy45+1}} {{L('gemi','ships')}} · {{L('Dayanım','Hull')}} %{{s.hull45}}</b>
 <small>{{L('Onarım','Repair')}} · {{10+Math.ceil((100-s.hull45)*.13)}} {{L('altın','gold')}} · {{15+Math.ceil((100-s.hull45)*.24)}} {{L('odun','timber')}} · {{8+Math.ceil((100-s.hull45)*.1)}} {{L('taş','stone')}}</small>
 <button :disabled="!!s.march||!!s.war||s.hull45===100" @click="emit('service',false)">{{L('Gemileri onar','Repair Ships')}}</button>
 <small>{{L('Takviye','Reinforce')}} · {{35*s.navy45}} {{L('altın','gold')}} · {{20*s.navy45}} {{L('erzak','rations')}} · {{50*s.navy45}} {{L('odun','timber')}} · {{20*s.navy45}} {{L('taş','stone')}}</small>
 <button :disabled="!!s.march||!!s.war||s.navy45>=Math.min(5,1+Math.floor(level/20))" @click="emit('service',true)">{{L('Filoyu güçlendir · İç Kale Sv.','Upgrade Fleet · Inner Keep Lv.')}}{{s.navy45*20}}</button>
 </div>
 <div v-if="!done" class="citycost44"><span v-for="(v,i) in cost" :key="i" :class="{poor:s.bag[i]<v}"><component :is="icons[i]" :size="16"/>{{v}}</span></div>
 <button v-if="done" disabled><Check :size="16"/> {{L('Hazırlık tamamlandı','Preparation Complete')}}</button>
 <button v-else-if="remaining" disabled><Hourglass :size="16"/> {{Math.floor(remaining/60)}} {{L('dk','m')}} {{remaining%60}} {{L('sn','s')}}</button>
 <button v-else :disabled="!active||cost.some((v,i)=>s.bag[i]<v)" @click="emit('prepare',id)">{{active?L('Malzeme ayır ve hazırla','Allocate Supplies & Prepare'):L('Önce bu ilin sınırına ulaş','Reach this province’s border first')}}</button>
 <small><Gift :size="13"/> {{id?L('Hazır olunca 1 sandık ve 25 XP','Grants 1 chest and 25 XP when ready'):L('Bir kez hazırlanır. Haliç filosu ayrıca gerekir.','Prepared once. Golden Horn fleet is prepared separately.')}}</small>
</section></div></article></div>
</template>
<style scoped>
.dock45{display:grid;gap:6px;padding:8px;border:1px solid #57727c;border-radius:9px}.dock45 b{color:#ffe0a4;font-size:13px}.dock45 button{background:#b7d5d1;color:#13343b}
.cityback44{position:fixed;inset:0;z-index:110;display:grid;place-items:center;background:#020f18dd;padding:max(8px,var(--inset-top)) max(10px,var(--inset-right)) max(8px,var(--inset-bottom)) max(10px,var(--inset-left));color:#e5e8e9}.citywin44{width:min(calc(800px * var(--ui-scale)),100%);max-height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 18px);display:flex;flex-direction:column;gap:var(--gap-sm);padding:calc(12px * var(--ui-scale));background:linear-gradient(135deg,#153d48,#0d1d2a);border:1px solid #d6aa61;border-radius:calc(14px * var(--ui-scale))}
header{display:flex;justify-content:space-between;align-items:center}h2{display:flex;align-items:center;gap:7px;font:700 19px Georgia;color:#ffe3a2;margin:0}
.citybody44{display:grid;grid-template-columns:170px 1fr;gap:12px;min-height:0;overflow:hidden}nav{display:flex;flex-direction:column;gap:5px;overflow:auto;min-height:0}button{border:1px solid #527382;background:#173f4b;border-radius:8px;padding:7px;color:#e4e9e9;display:flex;justify-content:center;align-items:center;gap:5px;font-weight:700}.on,section>button{background:#e7bd75;color:#172634;border-color:#fce0a0}.off{opacity:.5}section{min-width:0;overflow:auto;display:grid;gap:7px;align-content:start}section>button:disabled{opacity:.6}h3{margin:0;color:#ffe3a2;font:700 18px Georgia}p{margin:0;font-size:13px;line-height:1.4}small{font-size:12px;color:#a8d5d7;display:flex;align-items:center;gap:5px}.bonus44{color:#f6d392}.art44{border-radius:11px;background:radial-gradient(#43727b,#112c3d);height:90px}.art44 svg{height:100%;width:100%}.citycost44{display:flex;gap:15px}.citycost44 span{display:flex;align-items:center;gap:4px;color:#f4d28d}.citycost44 .poor{color:#ff9e84}
@media(max-width:500px){.citybody44{grid-template-columns:105px 1fr;gap:8px}.citywin44{padding:8px}.citycost44{gap:7px;flex-wrap:wrap}nav button{font-size:11px;padding:6px}}
</style>