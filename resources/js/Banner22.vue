<script setup lang="ts">
import {computed,ref,useId,watch,onBeforeUnmount} from 'vue'
import {Check,Crown,Flag,Gift,Lock,Play,Shield,Timer,Trophy,User,Users} from 'lucide-vue-next'
import {playSfx} from './game/fx'

type Run={ends:number,score:number,target:number,seq:number}
type Entry={id?:string|number,uid?:string|number,name:string,points:number}
type Board='solo'|'group'
const props=defineProps<{d:any,now:number,busy:boolean}>()
const emit=defineEmits<{act:[op:string,x?:object]}>()
const uid=useId()
const run=computed<Run|null>(()=>props.d?.run??null)
const remaining=computed(()=>Math.max(0,Math.min(15000,(run.value?.ends||0)-props.now)))
const live=computed(()=>remaining.value>0)
const board=ref<Board>('solo')
const entries=computed<Entry[]>(()=>props.d?.[board.value]||[])
const prizes=[
 {kind:'solo',icon:User,name:'Sancaktar',need:'10 puan',amount:'1'},
 {kind:'group',icon:Users,name:'Birlik',need:'25 puan + katkın',amount:'2'},
 {kind:'rank',icon:Crown,name:'İlk 10',need:'Geçen hafta',amount:'2–4'}
] as const
const awards=computed(()=>prizes.map(p=>({...p,won:!!props.d?.claimed?.includes(p.kind),count:props.d?.prizes?.[p.kind]||0})))
const isMine=(row:Entry)=>board.value==='solo'?row.uid!=null&&row.uid===props.d.uid:row.id!=null&&row.id===props.d.team
const queued=ref(false)
let timer:number|undefined
let nextHit=0
function clearHit(){
 window.clearTimeout(timer)
 queued.value=false
}
onBeforeUnmount(clearHit)
watch(()=>run.value?.ends,()=>{
 clearHit()
 nextHit=0
 if(live.value)playSfx('horn')
})
watch(()=>run.value?.score,(score,last)=>{
 if(score!=null&&last!=null&&score>last)playSfx('coin')
})
watch(live,active=>{
 if(!active){clearHit();playSfx('pass')}
})
function hit(i:number){
 const current=run.value
 if(!current||!live.value||queued.value||props.busy)return
 if(current.target!==i){playSfx('click');return}
 const {ends,score}=current
 // Keep quick taps on the next flag while respecting the server's 250 ms minimum.
 function send(){
  queued.value=false
  if(!live.value||props.busy||run.value?.ends!==ends||run.value?.score!==score||run.value?.target!==i)return
  nextHit=performance.now()+265
  emit('act','hit',{target:i,score})
 }
 const wait=nextHit-performance.now()
 if(wait<=0){send();return}
 queued.value=true
 timer=window.setTimeout(send,Math.ceil(wait))
}
</script>

<template>
<div v-if="d" class="banner22">
 <svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <defs>
   <linearGradient :id="uid+'gold'" x2=".6" y2="1">
    <stop stop-color="#fff7c8"/><stop offset=".53" stop-color="#ffca60"/><stop offset="1" stop-color="#ab5e24"/>
   </linearGradient>
   <linearGradient :id="uid+'silk'">
    <stop stop-color="#a11f2d"/><stop offset=".28" stop-color="#f45439"/><stop offset=".62" stop-color="#a41627"/><stop offset="1" stop-color="#e23929"/>
   </linearGradient>
   <g :id="uid+'flag'" stroke-linejoin="round">
    <path d="M-23-32V35" stroke="#6b341b" stroke-width="7" stroke-linecap="round"/>
    <path d="M-24-37V35" stroke="#ffdc8e" stroke-width="3"/>
    <path d="M-23-42L-17-33-23-26-29-33Z" :fill="'url(#'+uid+'gold)'"/>
    <path d="M-21-25C-5-35 10-16 35-25L24-7 36 11C15 20-1 0-21 12Z" :fill="'url(#'+uid+'silk)'" stroke="#ffdd86" stroke-width="2.6"/>
    <path d="M5-17A11 11 0 1 0 5 1A10 10 0 0 1 5-17M9-14L11-10 16-9 12-6 13-1 9-4 5-2 6-7 3-10 8-10Z" fill="#fff7c9"/>
    <path d="M-28-25Q-38-21-34-4L-30-10-27-6Z" fill="#eeaa47"/>
   </g>
   <g :id="uid+'leaf'" fill="#edaf57">
    <path d="M0 0Q23-11 23-34Q29-10 0 0"/>
    <path v-for="n in 4" :key="n" :transform="'translate('+(6+n*4)+' '+(-n*6)+') rotate('+(32-12*n)+')'" d="M0 0Q-9-1-8-11Q0-8 0 0M2 0Q5-7 13-5Q10 1 2 0"/>
   </g>
  </defs>
 </svg>
 <div class="race-head">
  <div><span>HAFTALIK TURNUVA</span><h2>Sancak yarışı</h2></div>
  <b><Flag :size="16"/>{{live&&run?'Tur '+run.seq+' / 3':(d.left??'–')+' hak'}}</b>
 </div>

 <div v-if="live&&run" class="playfield" :class="{urgent:remaining<4000}">
  <div class="round-info">
   <b role="status" :key="run.score"><Flag :size="21" fill="currentColor"/>{{run.score}} puan</b>
   <b><Timer :size="21"/>{{(Math.ceil(remaining/100)/10).toFixed(1).replace('.',',')}} sn</b>
  </div>
  <div class="line"><div :style="{width:remaining/150+'%'}"></div></div>
  <div class="tiles" role="group" aria-label="Kırmızı sancağı yakala">
   <button v-for="i in 9" :key="i" type="button" :class="{target:run.target===i-1}" :disabled="busy||queued"
    :aria-label="(run.target===i-1?'Kırmızı sancak ':'Kalkan ')+i" @click="hit(i-1)">
    <svg v-if="run.target===i-1" :key="run.score" viewBox="-50 -45 100 90" aria-hidden="true">
     <path fill="#fff8b4" d="M-36 4L-34 11-28 13-34 15-36 22-38 15-44 13-38 11ZM23 15L24 20 30 22 24 24 23 30 21 24 16 22 21 20Z"/>
     <use :href="'#'+uid+'flag'"/>
    </svg>
    <Shield v-else :size="29" fill="#143238" :stroke-width="1.5"/>
   </button>
  </div>
 </div>

 <template v-else>
  <div class="banner-scene">
   <svg viewBox="0 0 360 127" aria-hidden="true">
    <defs>
     <radialGradient :id="uid+'sun'"><stop stop-color="#ffdc91"/><stop offset=".6" stop-color="#f8a34b" stop-opacity=".55"/><stop offset="1" stop-color="#9e4642" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="180" cy="73" r="122" :fill="'url(#'+uid+'sun)'"/>
    <path d="M0 75L44 45 61 59 102 36 166 87 206 69 243 48 261 58 295 28 360 74V127H0Z" fill="#6a4147"/>
    <path d="M81 48L102 36 128 57 103 45 96 51 98 44ZM262 58L295 28 324 49 302 40 301 46 291 38Z" fill="#ffc783" opacity=".6"/>
    <g v-for="s in [-1,1]" :key="s" :transform="'translate(180 0) scale('+s+' 1)'">
     <path d="M35 113L120 78 146 77 180 60V127H35Z" fill="#352a38"/>
     <path d="M93 96V63H89V55H95V58H99V55H104V58H108V55H114V63H110V90L134 81V45H130V38H136V41H140V38H146V41H150V38H156V45H152V78L180 72V127H93Z" fill="#291f31"/>
     <path d="M143 38V16" stroke="#e4b167" stroke-width="1.8"/>
     <path d="M143 16L122 14 129 20 121 24 143 26Z" fill="#ec7152"/>
     <path d="M142 60V51M101 76V68" stroke="#ffd982" stroke-width="3"/>
     <path d="M5 126L99 106 180 86V127H5Z" fill="#191d2b"/>
     <use :href="'#'+uid+'leaf'" transform="translate(8 112) scale(1.84)"/>
    </g>
    <circle cx="180" cy="60" r="50" stroke="#ffdc82" stroke-width="2" fill="#502d35"/>
    <circle cx="180" cy="60" r="45" stroke="#e49352" stroke-width="3" stroke-dasharray="1 7" fill="none"/>
    <use :href="'#'+uid+'flag'" transform="translate(182 62) rotate(-12) scale(1.02)"/>
   </svg>
   <strong v-if="run" role="status">Son tur · {{run.score}} puan</strong>
   <p>15 saniyede kırmızı sancağı yakala.<br/>Her isabet sana ve varsa ittifakına 1 puan.</p>
   <button type="button" class="start" :disabled="busy||!d.left" @click="emit('act','start')">
    <Play v-if="d.left" fill="currentColor" :size="19"/><Timer v-else :size="18"/>
    {{d.left?(run?'Yeniden oyna':'Yarışa başla'):'Haklar gece yarısı yenilenir'}}
   </button>
  </div>
  <h3><Gift :size="18"/> Haftalık ganimet</h3>
  <div class="loot">
   <button v-for="a in awards" type="button" :key="a.kind" :disabled="busy||a.won||!a.count" :class="{ready:a.count&&!a.won,won:a.won}" @click="emit('act','prize',{kind:a.kind})">
    <component :is="a.icon" :size="21"/>
    <b>{{a.name}}</b>
    <span>{{a.need}}</span>
    <strong>{{a.count||a.amount}} sandık</strong>
    <em v-if="a.won"><Check :size="14"/>Alındı</em>
    <em v-else-if="a.count"><Gift :size="14"/>Ödülü al</em>
    <em v-else><Lock :size="13"/>Kilitli</em>
   </button>
  </div>
  <h3><Trophy :size="18"/> Haftanın ilk 10'u</h3>
  <div class="leaders">
   <div class="switchers">
    <button type="button" :aria-pressed="board==='solo'" @click="board='solo'"><User :size="16"/>Bireysel</button>
    <button type="button" :aria-pressed="board==='group'" @click="board='group'"><Users :size="17"/>İttifaklar</button>
   </div>
   <div v-for="(row,i) in entries" :key="i" class="place" :class="{mine:isMine(row)}">
    <b>{{i+1}}</b><span>{{row.name}}</span><Crown v-if="i===0" :size="17"/><strong>{{row.points.toLocaleString('tr-TR')}}</strong>
   </div>
   <p v-if="!entries.length">{{board==='solo'?'İlk sancağı sen yakala!':'İttifakınla ilk sırayı kap!'}}</p>
  </div>
 </template>
</div>
</template>

<style scoped>
.banner22{min-width:0;color:#ffefce;font-variant-numeric:tabular-nums;line-height:1.28}
.banner22 button{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0}
.banner22 button:focus-visible{outline:3px solid #ffdc7b;outline-offset:2px}
.race-head,.round-info,.place,.race-head b,.round-info b,.banner22 h3,.loot em{display:flex;align-items:center;gap:6px}
.race-head,.round-info{justify-content:space-between}
.race-head{margin:8px 0 10px}
.race-head h2{margin:0;font:bold 25px Georgia,serif}
.race-head span{font-size:12px;color:#f5bb65;font-weight:800;letter-spacing:.15em}
.race-head b{border:1px solid #486461;background:#142e36;border-radius:9px;padding:7px 9px;font-size:14px}
.banner22 p{color:#d7e3df;font-size:14px;line-height:1.42;text-align:center;margin:8px 0 12px}
.banner-scene,.playfield{border:1px solid #b68854;border-radius:16px;text-align:center;padding:0 12px 12px;overflow:hidden;background:linear-gradient(#312338,#a75142 32%,#211c2a 44%,#191d2b 51%)}
.banner-scene>svg{display:block;width:calc(100% + 24px);margin:0 -12px;max-height:158px}
.banner-scene strong{display:inline-block;color:#ffd781;font-size:17px;margin-top:6px}
.banner-scene .start{background:linear-gradient(#ffdf9e,#dc9b42);border:1px solid #ffcc73;box-shadow:inset 0 -3px #b4712b;color:#3c210e;font-weight:bold;width:100%;min-height:47px;border-radius:11px;font-size:16px}
.banner22 h3{font-size:16px;margin:17px 0 9px}
.banner22 h3 svg,.race-head svg,.place svg,.place strong{color:#ffd078}
.loot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.loot button{border-radius:12px;padding:9px 3px 4px;background:linear-gradient(#21454c,#132e37);border:1px solid #396069;flex-direction:column;gap:3px;color:#d5ebe8;font-size:14px}
.loot button:disabled{opacity:1;cursor:default}
.loot span{color:#c7d9d7;font-size:12px;flex:1}
.loot strong{color:#ffd787;font-size:13px}
.loot em{width:100%;justify-content:center;font-size:12px;font-style:normal;gap:3px;border-radius:8px;padding:7px 1px;color:#b5cfcd;background:#0e2631;margin-top:3px}
.loot .ready{border-color:#f1bf68;background:linear-gradient(#873c30,#45212b);color:#ffe8b1}
.ready em{background:#ffd37d;color:#482612}
.won em{background:#17554e;color:#adffe2}
.leaders{background:#102d35;border:1px solid #33555b;padding:5px;border-radius:12px}
.switchers{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.switchers button{border-radius:8px;min-height:42px;font-size:14px;color:#b6cfcd}
.switchers button[aria-pressed=true]{color:#ffeaac;background:#215251}
.place{padding:7px 9px;gap:8px;font-size:14px;border-radius:6px}
.place:nth-child(odd){background:#183842}
.place b{flex:0 0 24px;text-align:center;color:#a5c3c2}
.place:nth-child(2) b,.place:nth-child(3) b,.place:nth-child(4) b{border-radius:6px;padding:3px 0;background:#ffce69;color:#432319}
.place:nth-child(3) b{background:#cedbe3}
.place:nth-child(4) b{background:#dda072}
.place.mine{background:#1c564e}
.place span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.playfield{background:linear-gradient(#193d42,#10232d);padding:11px}
.round-info{font-size:19px;color:#ffd078}
.line{margin:9px 0 12px;background:#091e29;border-radius:6px;overflow:hidden;height:10px}
.line div{height:100%;background:linear-gradient(90deg,#2ab198,#ffe094)}
.urgent .line div{background:#ff785e}
.urgent .round-info b:last-child{color:#ff9c87}
.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;max-width:430px;margin:auto;user-select:none;touch-action:manipulation}
.tiles button{border-radius:14px;aspect-ratio:1.08;width:100%;min-height:56px;color:#568187;background:linear-gradient(145deg,#1d484e,#12313b);box-shadow:inset 0 -4px #0c222b;border:1px solid #38616a;padding:0}
.tiles button:disabled{opacity:1}
.tiles .target{background:radial-gradient(circle,#fff0b5,#ef9c39 67%,#c05c2b);border:2px solid #ffe392;box-shadow:0 0 15px #ffc0616b,inset 0 -5px #b4642e}
.target svg{width:92%;pointer-events:none}
.target:disabled svg{transform:scale(.85)}
@media(max-height:520px){.tiles{max-width:245px}}
@media(prefers-reduced-motion:no-preference){
 :root:not([data-motion=paused]) .target svg{animation:rise22 .16s ease-out}
 :root:not([data-motion=paused]) .round-info b:first-child{animation:score22 .22s ease-out}
 @keyframes rise22{from{transform:translateY(8%) scale(.8)}}
 @keyframes score22{from{transform:translateX(5px);color:white}}
}
</style>
