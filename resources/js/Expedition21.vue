<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Wheat, Gift, Trees, MountainSnow, Castle, Flag, CheckCircle2 } from 'lucide-vue-next'
import { L } from './game/i18n'

const p=defineProps<{now:number,expedition:{route:number,end:number,day:number},food:number}>()
const emit=defineEmits<{start:[route:number],collect:[]}>()
const uid=useId()
const routes=computed(()=>[
 {title:L('Koru','Grove'), icon:Trees, minutes:15, cost:15, chests:1},
 {title:L('Geçit','Mountain Pass'), icon:MountainSnow, minutes:45, cost:35, chests:2},
 {title:L('Hisar','Citadel'), icon:Castle, minutes:90, cost:60, chests:4},
])
const choice=ref(0)
const active=computed(()=>p.expedition.end>0)
const claimed=computed(()=>!active.value&&p.expedition.day>0&&p.expedition.day===Math.floor((p.now+10800000)/86400000))
const index=computed(()=>active.value||claimed.value?Math.max(0,Math.min(p.expedition.route,2)):choice.value)
const route=computed(()=>routes.value[index.value])
const remaining=computed(()=>Math.max(0,Math.ceil((p.expedition.end-p.now)/1000)))
const clock=computed(()=>Math.floor(remaining.value/60)+L(' dk ','m ')+String(remaining.value%60).padStart(2,'0')+L(' sn','s'))
const pct=computed(()=>claimed.value?1:active.value?Math.max(0,1-remaining.value/(60*route.value.minutes)):0)
const stops=[[26,96],[53,89],[81,96],[114,81],[143,85],[165,71],[197,60],[227,68],[260,56],[307,47]]
const dest=computed(()=>3*(1+index.value))
const points=computed(()=>stops.slice(0,dest.value+1).map(x=>x.join(',')).join(' '))
const pos=computed(()=>{
 const v=pct.value*dest.value,i=Math.min(Math.floor(v),dest.value-1)
 const [x,y]=stops[i],[nx,ny]=stops[i+1]
 return 'translate('+(x+(nx-x)*(v-i))+' '+(y+(ny-y)*(v-i))+')'
})
</script>
<template>
<section class="exp21">
 <div class="heading"><h3>{{L('Kayıp Sancak','Lost Banner')}}</h3><small>{{L('Günde 1 sefer','1 expedition/day')}}</small></div>
 <svg class="vista" viewBox="0 0 340 117" aria-hidden="true">
  <defs>
   <linearGradient :id="uid+'sky'" x2="0" y2="1"><stop stop-color="#8f3c53"/><stop offset=".49" stop-color="#ffc878"/><stop offset="1" stop-color="#efc190"/></linearGradient>
   <g :id="uid+'tree'"><path d="M0 0V-17" stroke="#453431" stroke-width="2"/><path d="M-9-4L-4-12H-8L-3-19H-6L0-31 7-19H4L9-12H5L10-4Z" fill="#102e35"/><path d="M0-30L6-19H3L8-12H4L9-5H0" fill="#266057"/></g>
  </defs>
  <rect width="340" height="117" :fill="'url(#'+uid+'sky)'"/>
  <circle cx="87" cy="31" r="21" fill="#ffe5a0"/>
  <path d="M0 20L28 36 49 30 92 60 139 28 160 45 204 9 227 28 246 18 298 50 340 15V117H0Z" fill="#93515c"/>
  <path d="M172 35L204 9 227 28 216 25 211 28 202 19 194 29 191 25Z" fill="#ffe7bc"/>
  <path d="M0 30L73 60 131 46 157 59 218 32 255 54 303 25 340 31V117H0Z" fill="#473e4b"/>
  <path d="M0 49Q53 77 122 61L168 68 208 47 236 54 283 35H340V117H0Z" fill="#245251"/>
  <path d="M0 67Q59 84 114 69L142 76 205 51 229 61 308 40 340 44V117H0Z" fill="#407267"/>
  <path d="M202 65Q214 76 173 88T192 117H218Q159 95 187 89T202 65" fill="#5bb7b9"/>
  <g v-for="x in [3,15,44,66,83,98,128,138,239,247,265,331]" :key="x">
   <use :href="'#'+uid+'tree'" :transform="'translate('+x+' '+(78-x*.09+x%5)+') scale('+(.5+x%4*.2)+')'"/>
  </g>
  <g transform="translate(305 38)" stroke="#3a2929">
   <path d="M-18 0V-11H18V0Z" fill="#cb965c"/>
   <path v-for="x in [-15,0,15]" :key="x" :transform="'translate('+x+' '+(x?0:-5)+')'" d="M-4 0V-16H4V0Z M-6-16L0-24 6-16Z" fill="#f6cd8b"/>
   <path d="M-3 0V-7Q0-12 3-7V0" fill="#402839"/>
  </g>
  <polyline :points="stops.map(x=>x.join(',')).join(' ')" stroke="#53372e" fill="none" stroke-width="7" stroke-linejoin="round"/>
  <polyline :points="points" stroke="#ffce83" stroke-width="2.5" stroke-dasharray="4 3" fill="none"/>
  <circle v-for="n in [3,6,9]" :key="n" :cx="stops[n][0]" :cy="stops[n][1]" r="4.5" :fill="n<=dest?'#ffda8a':'#9e7864'" stroke="#49332d" stroke-width="2"/>
  <g :transform="'translate('+stops[dest][0]+' '+stops[dest][1]+')'">
   <path d="M0 0V-28" stroke="#ffdf9d" stroke-width="2"/>
   <path d="M0-26Q-12-31-24-25L-19-20-23-14Q-11-18 0-13Z" fill="#bb203f" stroke="#ffd989"/>
   <path d="M-10-25A5 5 0 1 0-6-17A4 4 0 0 1-10-25" fill="#fff3c6"/>
  </g>
  <path d="M0 107Q46 102 97 113T210 102Q276 78 340 83V117H0Z" fill="#153b3f"/>
  <use v-for="x in [5,19,236,267,279,321,337]" :key="x" :href="'#'+uid+'tree'" :transform="'translate('+x+' '+(117-x%17)+')'"/>
  <g :transform="pos"><circle r="9" fill="#10242b" stroke="#ffcc71" stroke-width="2"/><path d="M0-6L4 0 0 6-4 0Z" fill="#ffdda0"/></g>
 </svg>
 <template v-if="claimed">
  <div class="done"><CheckCircle2 :size="18"/> {{L('Sancak döndü · Yarın yeni sefer','Banner returned · New expedition tomorrow')}}</div>
 </template>
 <template v-else-if="active">
  <div class="heading"><strong>{{route.title}}</strong><span><Gift :size="16"/> {{route.chests}} {{L('sandık','chests')}}</span></div>
  <template v-if="remaining">
   <progress :value="pct" max="1" :aria-label="L('Sefer ilerlemesi','Expedition progress')"/>
   <small>{{L('Dönüşe '+clock+' kaldı','Returns in '+clock)}}</small>
  </template>
  <button v-else class="start" @click="emit('collect')"><Gift :size="18"/> {{L(route.chests+' sandığı al','Claim '+route.chests+' chests')}}</button>
 </template>
 <template v-else>
  <div class="paths">
   <button v-for="(r,i) in routes" :key="r.title" type="button" :aria-pressed="choice===i" @click="choice=i">
    <component :is="r.icon" :size="23"/>
    <b>{{r.title}}</b><small>{{r.minutes}} {{L('dk','min')}}</small>
    <span><Wheat :size="13"/>{{r.cost}} <Gift :size="13"/>{{r.chests}}</span>
   </button>
  </div>
  <button type="button" class="start" :disabled="food<route.cost" @click="emit('start',choice)">
   <Flag :size="16"/> {{food<route.cost?L((route.cost-food)+' erzak eksik',(route.cost-food)+' rations short'):L('Yola çık · '+route.cost+' erzak','Depart · '+route.cost+' rations')}}
  </button>
 </template>
</section>
</template>
<style scoped>
.exp21{color:#ffefcf;background:linear-gradient(145deg,#23474b,#0c242f);border:1px solid #906744;border-radius:13px;padding:8px}
.heading,.done,.exp21 span{display:flex;gap:5px;align-items:center}
.heading{justify-content:space-between;flex-wrap:wrap}
.heading h3{margin:0;font-size:14px}
.heading small,.heading span,.done{font-size:11.5px;color:#f1c77b}
.vista{width:100%;max-height:76px;object-fit:cover;display:block;border-radius:9px;border:1px solid #987351;margin:5px 0}
.paths{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.paths button{display:flex;flex-direction:column;gap:1px;align-items:center;color:#ffe6b9;background:#0b2730;padding:5px 2px;border:1px solid #436062;border-radius:9px;font-size:11.5px}
.paths button[aria-pressed=true]{background:#18554e;border-color:#ffd17d;box-shadow:inset 0 0 0 1px #ffd17d}
.paths span{font:600 11px system-ui;color:#ffda90}
.paths small{font-size:10.5px;color:#c1ded5}
.exp21 .start{width:100%;margin-top:6px;background:linear-gradient(#ffe1a2,#dc9c49);color:#341d0d;border:1px solid #ffe5af;padding:6px;min-height:34px;font-size:12.5px}
.exp21 progress{display:block;width:100%;height:8px;margin:5px 0;accent-color:#79dbc5}
.exp21 button:focus-visible{outline:2px solid #ffe29b;outline-offset:2px}
</style>
