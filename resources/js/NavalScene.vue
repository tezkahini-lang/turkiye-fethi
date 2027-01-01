<script setup lang="ts">
import {computed,ref,watch,onBeforeUnmount} from 'vue'
import Ship45 from './Ship45.vue'
import {lightGraphics} from './game/renderBudget'
import type { NavalHit } from './game/naval45'
const p=defineProps<{player:number[],enemy:number[],hulls?:number[],kinds?:number[],playerMax:number,enemyMax:number,style46?:number,hits:NavalHit[],round:number,paused?:boolean,ambush?:boolean,order?:number}>()
const moving=ref(false)
let timer=0
function animate(){
 clearTimeout(timer)
 moving.value=!!p.hits.length&&!p.paused
 timer=window.setTimeout(()=>moving.value=false,1250)
}
watch(()=>p.round,animate)
if(p.ambush)animate()
onBeforeUnmount(()=>clearTimeout(timer))
// The leading ships fight in the foreground. Reserve ships join as a line sinks.
const fleets=computed(()=>[p.player,p.enemy].map((side,t)=>{
 const firing=p.hits.filter(h=>Number(h.enemy)!==t)
 const slots=side.map((hp,i)=>({hp,i,sunk:!hp&&moving.value&&firing.some(h=>h.to===i)}))
  .filter(s=>s.hp||s.sunk).slice(0,lightGraphics?6:8)
 return slots.map(({hp,i,sunk},n)=>{
  const row=slots.length<=2?n:Math.floor(n/3)
  const col=slots.length<=2?0:n%3
  const x=slots.length===1?280:slots.length===2?330-row*146:396-col*131-row*24
  const y=slots.length===1?265:slots.length===2?205+row*88:170+row*71+col*5
  const k=slots.length===1?1.35:slots.length===2?1.04:.64+row*.09
  const max=t?p.enemyMax:p.hulls?.[i]||p.playerMax
  return {i,x:t?1000-x:x,y,k,sunk,hp:Math.max(0,Math.min(1,hp/Math.max(1,max))),kind:t?0:p.kinds?.[i]??p.style46??0}
 })
}))
const fire=computed(()=>p.hits.flatMap((hit,i)=>{
 const t=Number(hit.enemy),a=fleets.value[t].find(v=>v.i===hit.from),b=fleets.value[1-t].find(v=>v.i===hit.to)
 if(!a||!b)return []
 const sx=a.x+(t?-47:47)*a.k,sy=a.y-7,dx=b.x,dy=b.y-9
 const path='M'+sx+' '+sy+' Q'+(sx+dx)/2+' '+Math.max(8,Math.min(sy,dy)-110-(i%4)*22)+' '+dx+' '+dy
 return [{sx,sy,dx,dy,path,delay:(i%5)*.055+(t&&!p.ambush?.21:0),amount:hit.amount}]
}).slice(0,16))
</script>
<template>
<div class="theater" :class="{still:paused,raid:ambush,light:lightGraphics}">
 <svg viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true" class="horizon" v-once>
  <defs>
   <linearGradient id="twilight" x2="0" y2="1"><stop stop-color="#253c60"/><stop offset=".6" stop-color="#c06b61"/><stop offset="1" stop-color="#ffbd73"/></linearGradient>
   <linearGradient id="depth" x2="0" y2="1"><stop stop-color="#578f99"/><stop offset=".42" stop-color="#196279"/><stop offset="1" stop-color="#052a43"/></linearGradient>
   <radialGradient id="glow"><stop stop-color="#ffe89f" stop-opacity=".8"/><stop offset="1" stop-color="#ffbd67" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M0 0H1000V120H0Z" fill="url(#twilight)"/>
  <ellipse cx="556" cy="76" rx="202" ry="98" fill="url(#glow)"/><circle cx="556" cy="77" r="29" fill="#fff3bf"/>
  <path d="M0 50L90 28 199 76 265 63 400 98 609 101 759 63 805 74 963 26 1000 48V125H0" fill="#45566e" opacity=".7"/>
  <path d="M0 38L86 70 142 77 221 85 355 109 680 109 848 82 905 74 1000 52V120H0" fill="#203e52"/>
  <g v-for="x in [85,126,841,889,926]" :key="x" :transform="'translate('+x+' '+(x%3*6+56)+')'" fill="#182f40">
   <path d="M-10 31V0H10V31H34V46H-28V31Z M-13 0L0-19 13 0Z"/><path d="M-2 9v6m6 0V9" stroke="#ffce75" stroke-width="2"/>
  </g>
  <path d="M0 109H1000V360H0Z" fill="url(#depth)"/>
  <path v-for="j in 26" :key="j" :d="'M'+(555-j*2+Math.sin(j)*22)+' '+(110+j*7)+'h'+(24+j*3)" stroke="#ffd393" :opacity=".64-j*.024" stroke-width="3"/>
  <g class="swell">
   <path v-for="j in (lightGraphics?38:84)" :key="j" :d="'M'+((j*137)%1110-68)+' '+(112+j*41%244)+'q15 -5 31 0t34 0'" stroke="#b5efeb" :opacity=".1+j%4*.045" fill="none" :stroke-width="1+j%3"/>
  </g>
 </svg>
 <svg class="action" viewBox="0 0 1000 360" aria-hidden="true">
  <g v-for="(fleet,t) in fleets" :key="t">
   <g v-if="!fleet.length" :transform="'translate('+(t?730:270)+' 253)'">
    <ellipse rx="112" ry="14" stroke="#90e5e9" opacity=".45" fill="none"/>
    <path d="M-68-13L-25-5 58-18 45 2-52 5Z" fill="#4b2920" stroke="#b68656" stroke-width="3"/>
    <path d="M-12-4L16-63M31 10l41 6M-86 13l28-3" stroke="#8f603d" stroke-width="6"/>
    <path d="M12-54L48-20 27-25 23-15 0-24Z" fill="#cab291"/>
   </g>
   <g v-for="v in fleet" :key="v.i" :transform="'translate('+v.x+' '+v.y+') scale('+v.k+')'">
    <g :transform="t?'scale(-1 1)':''" opacity=".64">
     <path d="M70 1Q25 26-128 13M53 7Q-22 31-99 25" fill="none" stroke="#a0edeb" stroke-width="2.4"/>
     <path v-if="moving&&order===2&&!t" d="M45 11Q-54 52-189 26Q-37 41 45 11" fill="#c7ffff"/>
    </g>
    <g :class="{sink:v.sunk}">
     <path v-if="!t&&moving&&order===1" d="M-85 10Q0 70 85 10" fill="none" stroke="#8affec" stroke-width="7" opacity=".85"/>
     <g class="bob" :style="{animationDelay:-(v.i*.64+t)+'s'}">
      <g :transform="t?'scale(-1 1)':''"><Ship45 :kind="v.kind" :hp="v.hp" :enemy="!!t"/></g>
      <g v-if="v.hp<.5"><circle v-for="n in (lightGraphics?1:3)" :key="n" class="smoke" :cx="t?22:-22" cy="-32" r="8" fill="#293039" :style="{animationDelay:-n*.52+'s'}"/></g>
     </g>
     <rect x="-48" y="27" width="96" height="7" rx="3" fill="#071f30"/>
     <rect x="-47" y="28" :width="94*v.hp" height="5" rx="2.5" :fill="t?'#ff8172':'#6bffca'"/>
    </g>
   </g>
  </g>
  <g v-if="moving&&!paused" :key="round">
   <g v-for="(f,i) in fire" :key="i" :style="{'--delay':f.delay+'s'}">
    <circle :cx="f.sx" :cy="f.sy" r="15" fill="#ffde81" class="flash"/>
    <path :d="f.path" stroke="#ffda88" stroke-width="2.6" stroke-dasharray="55 2000" pathLength="1000" fill="none" class="ball"/>
    <g :transform="'translate('+f.dx+' '+f.dy+')'">
     <g class="hit"><circle r="24" fill="#ff7b35"/><path d="M-34-10L-10-8 -15-40 4-17 29-36 18-9 39 2 9 5 3 25 -6 8 -24 13Z" fill="#fff0a9"/>
      <path d="M-5 28Q-32-14-60 5M8 28Q38-7 52 9" stroke="#b8ffff" stroke-width="5" fill="none"/></g>
     <text v-if="i===fire.findIndex(h=>h.dx===f.dx&&h.dy===f.dy)" class="damage" text-anchor="middle" stroke="#3b1c17" stroke-width="4" paint-order="stroke" fill="#ffebae" font-size="26" font-weight="900">−{{fire.filter(h=>h.dx===f.dx&&h.dy===f.dy).reduce((sum,h)=>sum+h.amount,0)}}</text>
    </g>
   </g>
  </g>
 </svg>
</div>
</template>
<style scoped>
.theater{position:relative;flex:1;min-height:0;overflow:hidden;background:#063347;isolation:isolate}
.theater svg{position:absolute;inset:0;width:100%;height:100%}
.theater:after{content:'';position:absolute;inset:0;box-shadow:inset 0 -16px 35px #031c3077;pointer-events:none}
.raid .horizon{filter:hue-rotate(-24deg) brightness(.85)}
.swell{animation:current 5s ease-in-out infinite alternate}
.bob{animation:bob 3.4s ease-in-out infinite alternate}
.smoke{animation:smoke 1.7s infinite}
.flash{animation:flash .19s var(--delay) both}
.ball{animation:ball .43s linear var(--delay) both}
.hit{animation:hit .34s calc(var(--delay) + .41s) both}
.damage{animation:damage .44s calc(var(--delay) + .42s) both}
.sink{animation:sink .59s .55s both}
@keyframes current{to{transform:translate(36px,4px)}}
@keyframes bob{from{transform:translateY(-3px) rotate(-2deg)}to{transform:translateY(3px) rotate(2deg)}}
@keyframes smoke{from{opacity:.6}to{opacity:0;transform:translate(12px,-50px)}}
@keyframes flash{0%,100%{opacity:0}24%{opacity:1}}
@keyframes ball{0%{stroke-dashoffset:55}100%{stroke-dashoffset:-1000}}
@keyframes hit{0%{opacity:0;transform:scale(.2)}25%{opacity:1}100%{opacity:0;transform:scale(1.55)}}
@keyframes sink{to{transform:translateY(55px) rotate(-32deg);opacity:0}}
@keyframes damage{from{transform:translateY(-26px)}to{transform:translateY(-86px);opacity:0}}
.light .bob,.light .swell{animation:none}.light .horizon{filter:none}
.still *{animation:none!important}
@media(prefers-reduced-motion:reduce){*{animation:none!important}.flash,.hit,.damage,.ball,.sink{opacity:0}}
</style>
