<script setup lang="ts">
import {computed} from 'vue'
const p=defineProps<{kind:number,id:number,archetype?:'infantry'|'cavalry'|'musket'|'sapper'|'cannon',tier?:number,enemy?:boolean,travel:number,moving:boolean,hit:boolean,strike:boolean,progress:number,fallen:boolean,shielded?:boolean}>()
const arch=computed(()=>p.archetype||(['infantry','musket','cavalry','cannon'][p.kind] as 'infantry'|'cavalry'|'musket'|'sapper'|'cannon')||'infantry')
const tier=computed(()=>p.tier||1)
const mounted=computed(()=>arch.value==='cavalry')
const isCannon=computed(()=>arch.value==='cannon')
const isMusket=computed(()=>arch.value==='musket')
const isSapper=computed(()=>arch.value==='sapper')
const dark=computed(()=>p.enemy?'#2a204a':isSapper.value?'#522714':mounted.value?(tier.value>=3?'#6b4512':'#751b2d'):isMusket.value?'#123a53':'#711a27')
const cloth=computed(()=>p.enemy?'#66529d':isSapper.value?(tier.value>=2?'#d65f24':'#b56129'):mounted.value?(tier.value>=3?'#d49b35':tier.value===2?'#9b2938':'#ab2547'):isMusket.value?(tier.value>=2?'#148c96':'#138289'):'#cc3445')
const hide=computed(()=>p.enemy?'#414251':tier.value>=3?'#ebe2d2':p.id%3===0?'#875138':'#a45d36')
const saddle=computed(()=>p.enemy?'#413a75':tier.value>=3?'#c28a24':'#16485b')
const stride=computed(()=>p.travel/(mounted.value?88:48)*Math.PI*2+p.id*1.93)
const swing=computed(()=>p.moving?Math.sin(stride.value):0)
const step=computed(()=>p.moving?Math.cos(stride.value):0)
const bob=computed(()=>!p.moving?0:mounted.value?-2.5-2.5*swing.value:-2.5*Math.abs(swing.value))
function smooth(a:number,b:number){
 const t=Math.max(0,Math.min(1,(p.progress-a)/(b-a)))
 return t*t*(3-2*t)
}
// The windup leads the cut. The blade reaches its target as damage appears.
const melee=computed(()=>arch.value==='infantry'||mounted.value||isSapper.value)
const brace=computed(()=>p.shielded&&p.hit&&!p.fallen?smooth(.36,.74)-smooth(.88,1):0)
const cut=computed(()=>p.strike&&melee.value?smooth(.48,.76)-smooth(.82,1):0)
const lunge=computed(()=>p.strike&&melee.value?(mounted.value?28:isSapper.value?22:20)*cut.value:0)
const wind=computed(()=>p.strike&&melee.value?smooth(.16,.44)-smooth(.44,.64):0)
const fire=computed(()=>p.strike&&!melee.value?smooth(.14,.22)-smooth(.22,.52):0)
const smoke=computed(()=>p.strike&&(isMusket.value||isCannon.value||isSapper.value)?smooth(.18,.34)*(1-smooth(.5,.98)):0)
const reload=computed(()=>p.strike?smooth(.42,.68)-smooth(.7,1):0)
const blow=computed(()=>p.hit?(smooth(.8,.87)-smooth(.87,1))*(1-brace.value*.6):0)
const down=computed(()=>p.fallen?smooth(.79,1):0)
const collapse=computed(()=>{
 const d=down.value
 const tilt=isCannon.value?14:mounted.value?25:74
 return 'translate('+(lunge.value-8*blow.value-14*d)+' '+(4*d)+') rotate('+(-blow.value*10-tilt*d)+') scale(1 '+(1-(mounted.value?.58:.22)*d)+')'
})
// Hocks fold rearward, forelegs forward. The lateral offset staggers the hooves.
const legs=computed(()=>{
 const horse=mounted.value
 return Array.from({length:horse?4:2},(_,i)=>{
  const rear=i%2===0,far=horse?i<2:i===0
  const theta=stride.value+(horse?[.93,3.13,0,4.18][i]:Math.PI*i)
  const sin=p.moving?Math.sin(theta):0
  const lift=p.moving?Math.max(0,-Math.cos(theta))*(horse?11:7):0
  const hip=horse?(rear?-17:16)+(far?-2:2):rear?-3:3
  const reach=p.moving?(horse?15:9)*sin:0
  const toe=hip-reach+(rear?-4:4)+(horse?0:cut.value*3)
  const ankle=-3-lift
  const knee=hip+(toe-hip)*.47+(horse&&rear?-1:1)*(3+lift*.56)
  const joint=-12-lift*.53+bob.value*.4
  const thigh=horse?hip+(rear?5:-2):hip
  return {
   path:'M'+hip+' '+((horse?-26:-20)+bob.value)+' L'+thigh+' '+(joint-6)+' L'+knee+' '+joint+' L'+toe+' '+ankle,
   foot:'M'+toe+' '+ankle+' l'+(horse?3:4)+' 1',
   color:horse?(far?'#402633':hide.value):(far?'#171e2f':'#364557')
  }
 })
})
</script>
<template>
<g stroke-linejoin="round" stroke-linecap="round">
 <ellipse :rx="mounted?39:isCannon?38:18" ry="5" fill="#12141b" opacity=".49"/>
 <g :transform="collapse">
  <g v-if="isCannon" :transform="'translate('+(-4*fire)+' '+(.75*step-14)+') scale('+(tier>=3?1.2:1)+')'">
   <!-- Ottoman Topçu gunner behind the Şahi cannon -->
   <g :transform="'translate('+(-48-4*fire)+' '+(12-2*reload)+')'">
    <path d="M-4-16V-1M4-16V-1" stroke="#222c3c" stroke-width="6"/>
    <path d="M-8-34Q0-38 8-34L10-15H-10Z" fill="#8b2931" stroke="#291a22" stroke-width="1.8"/>
    <path d="M-8-22H8" stroke="#e8b861" stroke-width="3.2"/>
    <circle cx="0" cy="-42" r="6.5" fill="#e6ac75" stroke="#512b22" stroke-width="1.6"/>
    <path d="M-8-44Q0-56 9-44Z" fill="#6b1d26" stroke="#e9bc6c" stroke-width="1.6"/>
    <!-- Matchstick arm lighting the touchhole -->
    <path :d="'M5-30L'+(18-fire*5)+' '+(-34+reload*8)" stroke="#e6ac75" stroke-width="4.2" fill="none"/>
    <path :d="'M'+(18-fire*5)+' '+(-34+reload*8)+'L'+(26-fire*5)+' '+(-38+reload*10)" stroke="#5b3b24" stroke-width="2"/>
    <circle :cx="26-fire*5" :cy="-38+reload*10" r="2.6" fill="#ff9f38"/>
   </g>
   <!-- A bronze Şahi with a second wheel behind the carriage -->
   <circle cx="12" cy="-5" r="12" fill="#351d1d" stroke="#af7749" stroke-width="2"/>
   <path d="M-41 8L-13-11H23L29-1-37 13Z" fill="#803f29" stroke="#3e2424" stroke-width="3"/>
   <path d="M-34 7L7-7H18M-17 2L-13 6" fill="none" stroke="#f3b46e" stroke-width="2"/>
   <g :transform="'translate('+(-10*fire)+' '+(2*fire)+') rotate('+(reload*9-4*fire)+' 0 -11)'">
    <path d="M-24-17L28-26 39-30 44-12 30-12-15-1Q-27-3-24-17Z" fill="#795137" stroke="#281e28" stroke-width="3"/>
    <path d="M-22-12L39-25" stroke="#e8be79" stroke-width="4"/>
    <path d="M-18-4L33-15" stroke="#462d25" stroke-width="4"/>
    <path d="M-19-17L-15-1M-9-20L-5-3M23-25L26-11M33-28L37-11" stroke="#ebb465" stroke-width="3"/>
    <ellipse cx="40" cy="-21" rx="4" ry="9" transform="rotate(-13 40 -21)" fill="#14141c" stroke="#cf9449" stroke-width="2.5"/>
    <circle cx="-25" cy="-6" r="4" fill="#815738" stroke="#f3bf76" stroke-width="1.4"/>
    <path v-if="fire>.05" d="M41-21L58-38 53-27 84-30 58-19 64-10Z" fill="#fff3b5" :opacity="fire"/>
    <!-- Cannon gunpowder smoke cloud -->
    <g v-if="smoke>.04" :opacity="smoke*.78">
     <circle :cx="52+smoke*26" :cy="-24-smoke*16" :r="8+smoke*14" fill="#e9e4d8"/>
     <circle :cx="66+smoke*34" :cy="-16-smoke*22" :r="6+smoke*11" fill="#d7d2c6"/>
    </g>
   </g>
   <g :transform="'rotate('+travel/14*57.3+')'">
    <circle r="14" fill="#412525" stroke="#1b181f" stroke-width="4"/>
    <path d="M0-13V13M-13 0H13M-9-9L9 9M9-9L-9 9" stroke="#e5aa61" stroke-width="2.6"/>
    <circle r="13.3" fill="none" stroke="#a25c32" stroke-width="3"/>
    <circle r="5" fill="#352e36" stroke="#f0cc82" stroke-width="2.4"/>
   </g>
  </g>
  <template v-else>
   <g v-for="(leg,i) in legs" :key="i" fill="none">
    <path :d="leg.path" :stroke="leg.color" :stroke-width="mounted?5.4:7.7"/>
    <path :d="leg.foot" :stroke-width="mounted?4.5:5.1" stroke="#231b23"/>
   </g>
   <g :transform="'translate(0 '+bob+')'">
    <g v-if="mounted" :transform="'rotate('+(step*2.7-cut*5)+' 0 -26)'">
     <path :d="'M-24-34Q-45-44 -50 '+(-19+7*swing)+'L-42-24 -40-17 -30-30Z'" fill="#251822"/>
     <path d="M-30-27Q-29-43-12-38Q3-34 15-39Q30-45 28-27L20-15 13-17Q-4-12-17-20L-24-18Z" :fill="hide" stroke="#33212b" stroke-width="2.5"/>
     <path d="M-29-28Q-25-41-14-36M-10-21Q2-18 13-22" stroke="#e7ac75" stroke-width="2" fill="none" opacity=".66"/>
     <g :transform="'rotate('+(swing*6+cut*7)+' 18 -36)'">
      <path d="M10-34L19-53 24-60 27-53 33-61 33-51 47-36 42-31 31-37 25-23" :fill="hide" stroke="#33212b" stroke-width="2.4"/>
      <path d="M24-53Q13-53 5-36L13-40 10-32 19-38Z" fill="#251822"/>
      <path d="M21-46L34-50M36-41L45-42M40-35Q22-26 11-44" fill="none" stroke="#edb663" stroke-width="1.8"/>
      <circle cx="32" cy="-45" r="2.2" fill="#17111d"/>
     </g>
     <path d="M-22-37H14L10-21-8-16-19-22Z" :fill="saddle" stroke="#efbc6d" stroke-width="2"/>
     <path d="M-17-32L-16-25-8-21 6-25" fill="none" stroke="#ffd980" stroke-width="1.6"/>
     <path d="M-3-42L9-31 4-22H12" stroke="#262337" stroke-width="5.8" fill="none"/>
    </g>
    <g :transform="'translate('+(cut*5-wind*3-fire*3)+' '+(mounted?-23-bob*.23:0)+') rotate('+(cut*13-wind*9+swing*3-6*fire)+' 0 -18)'">
     <!-- Kaftan and belt -->
     <path :d="'M-7-35Q-14-26 -29 '+(-22+swing*6)+'L-17-12-7-16Z'" :fill="dark"/>
     <path d="M-9-34Q-4-39 6-36L12-14 1-12-3-17-14-12Z" :fill="cloth" stroke="#2a1e28" stroke-width="2"/>
     <path d="M-7-34L-11-15-2-18-1-35Z" :fill="dark"/>
     <path d="M-7-30H6M-8-26H7M0-34V-16" stroke="#edb867" stroke-width="1.6"/>
     <path d="M-10-21H8" stroke="#36222c" stroke-width="4.4"/>
     <rect x="-1" y="-23" width="5" height="4" rx="1" fill="#ffd681"/>
     <g :transform="'rotate('+(-swing*3+wind*4)+' 0 -37)'">
      <path d="M-7-48Q-3-55 7-49L9-43 11-40 7-40 6-36H-5Z" fill="#e6ac75" stroke="#512b22" stroke-width="1.7"/>
      <path d="M-7-46L-2-40 7-39Q6-31 0-33L-7-37Z" fill="#39232c"/>
      <circle cx="4.4" cy="-44" r="1.3" fill="#201421"/>
      <path v-if="isMusket" d="M-10-46L-14-65Q-6-68 3-65L9-47Z" fill="#fff0c4" stroke="#905231" stroke-width="2"/>
      <path v-if="isMusket&&tier>=2" d="M-6-66Q-18-82-2-80Q6-74 0-66Z" fill="#ffd97a" stroke="#9b4228" stroke-width="1.3"/>
      <path v-else-if="mounted" d="M-11-46L-10-53 0-64 8-54 10-46Z" :fill="tier>=3?'#e3b554':'#718397'" stroke="#26293c" stroke-width="2"/>
      <path v-if="mounted&&tier===2" d="M-4-62L-18-82L-10-66L-22-72L-8-58Z" fill="#fff4d6" stroke="#85402c" stroke-width="1.2"/>
      <path v-else-if="!isMusket&&!mounted" d="M-10-45Q-15-57-4-57Q9-61 10-46Z" :fill="isSapper?'#6b482e':'#ffefca'" stroke="#855036" stroke-width="2"/>
      <path v-if="mounted" :d="'M-1-58Q-8-71-23 '+(-61+step*5+cut*6)+'Q-16-56-1-58Z'" :fill="cloth" stroke="#f9c471" stroke-width="1.5"/>
      <path v-if="isMusket" d="M-8-64L-6-52M-3-64L-1-52" stroke="#d1ad78" stroke-width="2"/>
      <path v-else-if="!mounted" d="M-8-54L6-50M-6-50L6-54" stroke="#c6a372" stroke-width="1.5"/>
      <path d="M-9-48H9" :stroke="enemy?'#343268':isSapper?'#e68a2e':'#ab242b'" stroke-width="4.8"/>
      <circle cx="4" cy="-48" r="2.2" fill="#ffdd80"/>
     </g>
     <g v-if="isMusket" :transform="'rotate('+(reload*30-fire*7+swing*4)+' -4 -29)'">
      <path d="M-10-28L7-29 38-35M-5-27L1-27" stroke="#241923" stroke-width="5"/>
      <path d="M-10-28L10-31" stroke="#a36135" stroke-width="3.6"/>
      <path d="M13-31L38-36" stroke="#aeaaa0" stroke-width="1.4"/>
      <path d="M9-34L10-29M32-37L33-33" stroke="#e8b35d" stroke-width="2.3"/>
      <path d="M-7-31L-1-24 7-29M5-25L18-30" stroke="#e6a871" stroke-width="4.6" fill="none"/>
      <path v-if="fire>.12" d="M38-35L48-44 46-39 58-38 46-34 51-29Z" fill="#ffdd85" :opacity="fire"/>
      <circle v-if="smoke>.06" :cx="44+smoke*18" :cy="-36-smoke*10" :r="4+smoke*7" fill="#efeae0" :opacity="smoke*.7"/>
     </g>
     <template v-else>
      <g v-if="mounted" :transform="'rotate('+(-25+5*swing-14*wind+18*cut)+' 3 -31)'">
       <path :d="'M3-31L'+(10+5*cut)+' -25L'+(15+9*cut)+' -31'" fill="none" stroke="#eeac70" stroke-width="5.4"/>
       <g :transform="'translate('+(9*cut-5*wind)+' -31)'">
        <path d="M-20 0H60" stroke="#31212a" stroke-width="4.6"/>
        <path d="M-20-.6H60" stroke="#d8974d" stroke-width="2.5"/>
        <path d="M58-1L65-5 81 0 65 4 58 1Z" fill="#d8f1fb" stroke="#374457" stroke-width="1.6"/>
        <path d="M60 0L76 0" stroke="#779ca6" stroke-width="1.4"/>
        <path d="M53-2V2M-16-2V2" stroke="#ffd275" stroke-width="3"/>
        <path :d="'M51 1L47 11Q37 '+(11+step*4)+' 26 '+(8+swing*6)+'L37 5 31 2Z'" :fill="enemy?'#7864bb':'#c22535'" stroke="#ffe3a2" stroke-width="1.3"/>
        <path v-if="cut>.15" d="M34-6L76-3M43 7L77 3" fill="none" stroke="#fff5bf" :opacity=".85*cut" stroke-width="2"/>
       </g>
      </g>
      <g v-else-if="isSapper" :transform="'rotate('+(swing*10-wind*38+cut*42)+' 3 -29)'">
       <!-- Lağımcı / Humbaracı gunpowder keg + lit fuse + blast flash -->
       <path d="M1-31L12-25 18-30" fill="none" stroke="#e4a26c" stroke-width="5.2"/>
       <rect x="12" y="-39" width="16" height="19" rx="5" :fill="tier>=2?'#363442':'#7a4626'" stroke="#f0b65c" stroke-width="2"/>
       <path d="M12-33H28M12-25H28" stroke="#2c1d18" stroke-width="2.2"/>
       <path d="M20-39Q24-47 29-44" fill="none" stroke="#f7e2b2" stroke-width="1.8"/>
       <circle cx="29" cy="-44" r="3.4" fill="#ff9e36"/>
       <circle v-if="cut>.15" cx="32" cy="-34" :r="10+cut*18" fill="#ffae42" :opacity="cut*.72"/>
       <circle v-if="cut>.25" cx="32" cy="-34" :r="5+cut*10" fill="#fff7c2" :opacity="cut*.9"/>
      </g>
      <g v-else :transform="'rotate('+(swing*14-wind*72+cut*74-9)+' 3 -31)'">
       <path d="M1-32L10-26 18-31" fill="none" stroke="#e4a26c" stroke-width="5.3"/>
       <path d="M13-36L23-31M17-26L20-36" stroke="#f4c76c" stroke-width="3"/>
       <path d="M18-35Q31-47 30-64Q39-47 22-33Z" fill="#e7f9ff" stroke="#475068" stroke-width="1.4"/>
       <path d="M20-36Q29-45 31-54" stroke="#fff" stroke-width="2" fill="none"/>
      </g>
      <path v-if="!mounted&&cut>.12" d="M15-75Q56-69 50-21Q49-61 15-75Z" fill="#fff6bc" :opacity="cut*.82"/>
      <g :transform="'translate('+(-8-swing*3+wind*4+brace*19)+' '+(-26-brace*5)+') scale('+(mounted?.72:1)+') rotate('+(-brace*32+swing*6)+')'">
       <circle r="12" fill="#703331" stroke="#34242e" stroke-width="2"/>
       <circle r="10.5" :fill="saddle" stroke="#f3c36a" stroke-width="1.7"/>
       <path d="M0-9L3-3 9 0 3 3 0 9-3 3-9 0-3-3Z" fill="#ffdb8a"/>
       <circle r="3.3" fill="#9c552d" stroke="#fff4ca"/>
      </g>
     </template>
    </g>
   </g>
  </template>
  <!-- Shield-wall tactical aura when Kalkan düzeni is active -->
  <path v-if="shielded&&!fallen&&!enemy" d="M18-48Q28-28 18-6" fill="none" stroke="#7ef2d4" stroke-width="3.5" opacity=".7"/>
  <g v-if="shielded&&blow>0&&!fallen" :opacity="blow">
   <path d="M6-49Q34-38 24-13L10-4Q2-22 6-49Z" fill="#87e4dc" fill-opacity=".18" stroke="#d3ffea" stroke-width="2"/>
   <path d="M25-42L37-51M29-32H44M24-22L34-13" stroke="#fff1ac" stroke-width="2.8" stroke-linecap="round"/>
  </g>
  <!-- Hit impact sparks & red flash -->
  <g v-if="blow>0" :opacity="blow">
   <circle cx="0" cy="-26" r="18" fill="#ff5a44" opacity=".32"/>
   <path d="M-15-30L-26-42M-16-21L-31-20M-8-36L-10-50M10-27L24-35" stroke="#ffc465" fill="none" stroke-width="3.3"/>
  </g>
 </g>
</g>
</template>