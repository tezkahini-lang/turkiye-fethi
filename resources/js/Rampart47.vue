<script setup lang="ts">
import {useId} from 'vue'
const p=defineProps<{health:number,progress:number,shooting:boolean,playing:boolean,friendly:boolean,muskets:boolean}>()
const uid=useId()
const flash=(i:number)=>p.playing&&p.shooting?Math.max(0,Math.sin(Math.max(0,Math.min(1,(p.progress-.12-i%3*.035)*3.1))*Math.PI)):0
</script>
<template>
<g pointer-events="none">
 <defs><radialGradient :id="uid"><stop stop-color="#fffbd5"/><stop offset=".35" stop-color="#ffc46a" stop-opacity=".75"/><stop offset="1" stop-color="#ff973b" stop-opacity="0"/></radialGradient></defs>
 <g v-for="(x,i) in [-77,-48,-20,20,48,77]" :key="x" :transform="'translate('+x+' '+(-103+(i%2)*3)+') scale(.68)'">
  <ellipse cy="4" rx="13" ry="4" fill="#352d3b" opacity=".65"/>
  <g :transform="'translate('+(flash(i)*3)+' 0)'">
   <path d="M-8 1L-7-21Q0-27 8-20L9 1Z" :fill="friendly?'#2a777a':'#78445d'" stroke="#d6b57d" stroke-width="1.5"/>
   <path d="M-8-4H8M-4-20L3-12-3-5" fill="none" stroke="#e7c780" stroke-width="1.5"/>
   <circle cy="-30" r="7" fill="#e0b78f" stroke="#49333a" stroke-width="1.4"/>
   <path d="M-8-34Q-10-46 1-44Q9-46 9-34Z" fill="#efe0bc" stroke="#8b6249" stroke-width="1.6"/>
   <path d="M-8-33H8" :stroke="friendly?'#215d68':'#a14550'" stroke-width="4"/>
   <path d="M-4-29H-8M-6-26H-2" stroke="#734a39" stroke-width="1.2" fill="none"/>
   <g :transform="'rotate('+(-flash(i)*7)+' -5 -13)'">
    <template v-if="muskets"><path d="M6-12L-34-20" stroke="#292c35" stroke-width="4"/><path d="M-4-12L-18-16" stroke="#9a653a" stroke-width="3"/><path d="M-31-22V-16" stroke="#ddb87d" stroke-width="2"/></template>
    <template v-else><path d="M-23-35Q-43-18-23-1L-30-18Z" fill="none" stroke="#d2a86d" stroke-width="2.8"/><path d="M-38-18H0" stroke="#d3bd92" stroke-width="1.7"/></template>
    <path d="M6-18L-4-11-18-17M-7-19L-22-18" stroke="#deb087" stroke-width="4" fill="none"/>
   </g>
  </g>
  <g v-if="flash(i)>.1" :opacity="flash(i)">
   <circle v-if="muskets" cx="-36" cy="-20" r="26" :fill="'url(#'+uid+')'"/>
   <path v-if="muskets" d="M-34-22L-51-30-45-21-66-19-44-16-51-10-34-17Z" fill="#ffe6a5"/>
   <path v-else :d="'M-35-18L'+(-45-flash(i)*66)+' '+(-22-flash(i)*9)" fill="none" stroke="#ffe7aa" stroke-width="2"/>
   <circle v-if="muskets" :cx="-38-flash(i)*20" :cy="-26-flash(i)*15" :r="5+flash(i)*10" fill="#c9c7b6" opacity=".45"/>
  </g>
  <path d="M-14 3H14V10H-14Z" fill="#a18c72" stroke="#efd3a0" stroke-width="1.5"/>
 </g>
 <g v-if="health<.7">
  <path v-for="n in 10" :key="'chip'+n" :transform="'translate('+((n%2?1:-1)*(56+n*8))+' '+(7+n%3*4)+') rotate('+(n*31)+')'" d="M-8-4L3-7 10-2 6 5H-6Z" fill="#c6a37e" stroke="#5d4644" stroke-width="1.4"/>
 </g>
</g>
</template>