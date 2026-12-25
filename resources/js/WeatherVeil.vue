<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { motionPaused } from './game/fx'

const props=defineProps<{sky?:number}>()
const weather=inject('sky15',ref(0))
const sky=computed(()=>props.sky??weather.value)
const storm=computed(()=>sky.value===4)
const uid=useId()
const paint=(id:string)=>'url(#'+uid+id+')'
const veil=ref<SVGGElement>()
const visible=ref(true)
const foreground=ref(!document.hidden)
const running=computed(()=>foreground.value&&visible.value&&!motionPaused.value)
let observer:IntersectionObserver|undefined
function visibility(){foreground.value=!document.hidden}
onMounted(()=>{
  document.addEventListener('visibilitychange',visibility)
  const viewport=veil.value?.ownerSVGElement
  if(viewport&&'IntersectionObserver' in window){
    observer=new IntersectionObserver(([entry])=>{visible.value=entry.isIntersecting})
    observer.observe(viewport)
  }
})
onBeforeUnmount(()=>{
  document.removeEventListener('visibilitychange',visibility)
  observer?.disconnect()
})
</script>

<template>
<g ref="veil" pointer-events="none" aria-hidden="true" class="weather22" :class="{running,storm}">
  <defs>
    <linearGradient :id="uid+'front'" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#081c38" :stop-opacity="storm?.67:.42"/>
      <stop offset=".65" stop-color="#1a4869" :stop-opacity="storm?.32:.12"/>
      <stop offset="1" stop-color="#87ccdf" stop-opacity=".11"/>
    </linearGradient>
    <radialGradient :id="uid+'mist'">
      <stop stop-color="#eafffc" stop-opacity=".73"/>
      <stop offset=".55" stop-color="#d4e9f2" stop-opacity=".4"/>
      <stop offset="1" stop-color="#ddfafa" stop-opacity="0"/>
    </radialGradient>
    <radialGradient :id="uid+'light'">
      <stop stop-color="#d3edff" stop-opacity=".78"/>
      <stop offset="1" stop-color="#8c9bff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g v-if="sky===1||storm">
    <!-- Two seamless rain sheets. Only their transforms change, never the individual drops. -->
    <defs>
      <pattern :id="uid+'fine'" width="287" height="156" patternUnits="userSpaceOnUse">
        <path d="M9 36v16 M46 94v14 M82 60v12 M106 120v21 M133 9v10 M149 79v21 M199 22v15 M218 111v20 M251 61v14 M276 13v12"
          fill="none" stroke="#b5e7ff" stroke-width="2.2" stroke-linecap="round"/>
      </pattern>
      <pattern :id="uid+'near'" width="326" height="204" patternUnits="userSpaceOnUse">
        <path d="M21 13v27 M39 150v22 M79 73v25 M120 118v37 M146 36v22 M175 166v24 M210 78v25 M245 4v33 M279 132v23 M308 58v26"
          fill="none" stroke="#e1f7ff" stroke-width="2.9" stroke-linecap="round"/>
      </pattern>
    </defs>
    <rect width="1000" height="620" :fill="paint('front')"/>
    <g v-if="storm">
      <path d="M0 0H1000V78Q910 26 821 67T631 48Q560 106 427 65Q247 147 144 87Q61 109 0 61Z" fill="#283151" opacity=".38"/>
      <g class="drifting distant22" opacity="0">
        <ellipse cx="306" cy="40" rx="245" ry="161" :fill="paint('light')"/>
        <path d="M358 0L302 61 325 54 262 115 277 110 225 172 M298 80L253 89 242 106" stroke="#e2faff" stroke-width="3.2" fill="none" stroke-linejoin="round"/>
      </g>
    </g>
    <g :transform="storm?'skewX(-33)':'skewX(-19)'">
      <rect class="drifting fine22" y="-156" width="1450" height="780" :fill="paint('fine')" opacity=".42"/>
      <rect class="drifting near22" y="-204" width="1450" height="828" :fill="paint('near')" opacity=".74"/>
    </g>
    <path class="drifting splash22" d="M87 506q9 5 18 0m295-23q7 4 14 0m453-36q10 4 20 0M224 354q10 6 20 0m418 56q10 4 20 0M354 583q8 3 16 0"
       stroke="#c8fcff" stroke-width="2" fill="none" opacity=".5"/>
  </g>
  <g v-else-if="sky===2">
    <defs>
      <pattern :id="uid+'snow'" width="237" height="189" patternUnits="userSpaceOnUse">
        <g fill="#ffffff">
          <circle cx="14" cy="25" r="3.8"/><circle cx="31" cy="122" r="2.6"/>
          <circle cx="67" cy="57" r="2.1"/><circle cx="104" cy="153" r="4.2"/>
          <circle cx="183" cy="26" r="3.2"/><circle cx="157" cy="104" r="2.6"/>
          <circle cx="220" cy="80" r="3.5"/><circle cx="195" cy="167" r="2.3"/>
        </g>
      </pattern>
    </defs>
    <rect width="1000" height="620" fill="#bdeaff" opacity=".18"/>
    <ellipse cx="440" cy="600" rx="750" ry="160" :fill="paint('mist')" opacity=".5"/>
    <rect class="drifting snow22" x="-30" y="-189" width="1060" height="820" :fill="paint('snow')" opacity=".88"/>
    <g transform="translate(57 0) scale(.75)">
      <rect class="drifting snow22 far22" x="-125" y="-189" width="1470" height="1030" :fill="paint('snow')" opacity=".55"/>
    </g>
  </g>
  <g v-else-if="sky===3">
    <rect width="1000" height="620" fill="#bbccd3" opacity=".19"/>
    <g class="drifting fog22" :fill="paint('mist')">
      <ellipse cx="100" cy="108" rx="520" ry="107"/>
      <ellipse cx="723" cy="274" rx="453" ry="84"/>
      <ellipse cx="145" cy="476" rx="540" ry="94"/>
    </g>
    <g class="drifting fog22 low22" :fill="paint('mist')">
      <ellipse cx="932" cy="85" rx="449" ry="88"/>
      <ellipse cx="225" cy="337" rx="450" ry="80"/>
      <ellipse cx="828" cy="538" rx="630" ry="123"/>
    </g>
  </g>
  <path v-else d="M90 0H225L620 620H350ZM244 0H280L745 620H659Z" fill="#ffdf85" opacity=".07"/>
</g>
</template>

<style scoped>
/* Between attack orders the battle stage pauses its combat sprites. Weather has its own visibility and power controls. */
@media(prefers-reduced-motion:no-preference){
  .weather22.running .drifting{animation-play-state:running!important}
  .weather22:not(.running) .drifting{animation-play-state:paused!important}
  .fine22{animation:rainFar22 .61s steps(14) infinite}
  .near22{animation:rainNear22 .45s steps(12) infinite}
  .storm .near22{animation-duration:.34s}
  .storm .fine22{animation-duration:.43s}
  .splash22{animation:drops22 .7s steps(9) infinite}
  .distant22{animation:storm22 9s linear infinite}
  .snow22{animation:snow22 4.2s linear infinite}
  .snow22.far22{animation-duration:7.5s;animation-delay:-4s}
  .fog22{animation:fog22 16s ease-in-out alternate infinite}
  .fog22.low22{animation-direction:alternate-reverse;animation-duration:20s}
}
@keyframes rainFar22{to{transform:translateY(156px)}}
@keyframes rainNear22{to{transform:translateY(204px)}}
@keyframes drops22{0%,100%{opacity:.05}40%{opacity:.7}}
@keyframes storm22{0%,21%,34%,100%{opacity:0}25%{opacity:.78}}
@keyframes snow22{0%{transform:translate(0,0)}25%{transform:translate(-19px,47.25px)}75%{transform:translate(16px,141.75px)}100%{transform:translate(0,189px)}}
@keyframes fog22{from{transform:translateX(-103px)}to{transform:translateX(104px)}}
</style>
