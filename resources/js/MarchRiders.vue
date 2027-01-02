<script setup lang="ts">
import {ref,computed,onMounted,onUnmounted,watch} from 'vue'
import FieldUnit from './FieldUnit.vue'
import {canAnimate,motionPaused} from './game/fx'
import {L} from './game/i18n'

const p=defineProps<{dx?:number,dy?:number,left?:boolean,count?:number,unitLabel?:string,paused?:boolean,ambushed?:boolean}>()
const phase=ref(0),running=ref(false)
let frame=0,last=0
const allRiders=[{x:-36,y:-16,scale:.42,id:3},{x:-38,y:17,scale:.45,id:5},{x:14,y:0,scale:.50,id:1}]
const riders=computed(()=>p.ambushed?allRiders.slice(1):allRiders)
const dust=(i:number)=>(phase.value/85+i*.26)%1

// Full 360-degree heading calculation: flip left when dx < 0, and pitch riders along vertical slope without flipping upside down
const vecDx=computed(()=>p.dx!==undefined?p.dx:(p.left?-1:1))
const vecDy=computed(()=>p.dy||0)
const goingLeft=computed(()=>vecDx.value<0)
const headingDeg=computed(()=>Math.atan2(vecDy.value,vecDx.value)*180/Math.PI)
const riderTilt=computed(()=>{
 const ax=Math.abs(vecDx.value)
 const ay=vecDy.value
 if(ax<0.001&&Math.abs(ay)<0.001)return 0
 // Smooth pitch in local right-facing frame: negative = uphill/north, positive = downhill/south
 const raw=Math.atan2(ay,Math.max(0.01,ax))*180/Math.PI
 return Math.max(-44,Math.min(44,raw*0.62))
})

function stop(){cancelAnimationFrame(frame);frame=0;running.value=false}
function loop(now:number){
 if(document.hidden||p.paused||!canAnimate()){stop();return}
 if(now-last>=56){phase.value+=Math.min(100,now-last)*.11;last=now}
 frame=requestAnimationFrame(loop)
}
function sync(){
 stop()
 if(!document.hidden&&!p.paused&&canAnimate()){running.value=true;last=performance.now();frame=requestAnimationFrame(loop)}
}
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
watch([motionPaused,()=>p.paused],sync)
onMounted(()=>{document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync()})
onUnmounted(()=>{stop();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync)})
</script>
<template>
<g class="march-company" role="img" :aria-label="L('Hedefe ilerleyen sancaklı süvari bölüğü','Bannered cavalry column advancing on target')" :data-moving="running">
 <!-- Exact 360° directional pointer leading the cavalry along the march vector -->
 <g :transform="'rotate('+headingDeg.toFixed(1)+') translate(44 0)'">
  <path d="M-7-6L8 0-7 6-3 0Z" fill="#ffe188" stroke="#241409" stroke-width="1.6" stroke-linejoin="round"/>
 </g>
 <!-- Riders flipped horizontally for westbound marches and pitched for north/south marches -->
 <g :transform="'scale('+(goingLeft?-1:1)+' 1) rotate('+riderTilt.toFixed(1)+')'">
  <ellipse cx="-9" cy="15" rx="56" ry="12" fill="#09232d" opacity=".3"/>
  <g v-for="(r,i) in riders" :key="r.id" :transform="'translate('+r.x+' '+r.y+')'">
   <g v-if="running" opacity=".36">
    <ellipse v-for="j in 3" :key="j" :cx="-14-dust(j+i)*39" :cy="2-dust(j+i)*9" :rx="2+dust(j+i)*8" :ry="1+dust(j+i)*4" fill="#d4c293" :opacity="1-dust(j+i)"/>
   </g>
   <g :transform="'scale('+r.scale+')'">
    <FieldUnit :kind="1" archetype="cavalry" :tier="1" :id="r.id" :travel="phase+r.id*27" :moving="running" :hit="false" :strike="false" :progress="0" :fallen="false"/>
    <g v-if="r.id===1" :transform="'translate(0 '+(running?Math.sin(phase/14)*2:0)+')'">
     <path d="M-10-25L-14-121" stroke="#392e31" stroke-width="4" stroke-linecap="round"/>
     <path d="M-11-25L-15-121" stroke="#e3b96f" stroke-width="1.6"/>
     <path d="M-14-133L-9-122-15-116-20-122Z" fill="#f6d891" stroke="#8c6338" stroke-width="1.5"/>
     <path :d="'M-14-116Q6 '+(-120+(running?Math.sin(phase/15)*3:0))+' 27-109L20-98 29-92Q6-99-14-94Z'" fill="#9e3045" stroke="#edc277" stroke-width="1.7"/>
     <path d="M2-110A7 7 0 1 0 3-98A5 5 0 1 1 2-110Z" fill="#ffe3a0"/>
    </g>
   </g>
  </g>
 </g>
 <!-- Upright readable dynamic unit scale pill (manga / bölük / alay / tümen) -->
 <g transform="translate(-58 28)">
  <rect width="116" height="20" rx="10" fill="#102e3de8" stroke="#bdab77" stroke-width="1"/>
  <circle cx="11" cy="10" r="3" fill="#f1ce7b"/>
  <text x="62" y="13.5" text-anchor="middle" font-size="11" font-weight="bold" fill="#ffebbc">{{count?count+' '+(unitLabel||L('bölük','squads')):L('Sefer kolu','March column')}}</text>
 </g>
</g>
</template>
