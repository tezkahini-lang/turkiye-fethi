<script setup lang="ts">
import {useId,computed,inject,ref} from 'vue'
import Crest43 from './Crest43.vue'
import {banner} from './game/banners43'
const props=defineProps<{flag43?:number,theme?:string,health:number,left:boolean,right:boolean,flankLeft?:boolean,flankRight?:boolean,fortTier?:number,istanbul?:boolean,level?:number,breach?:number}>()
const equipped=inject('wear18',ref('classic'))
const outfit=computed(()=>props.istanbul?'palace':props.theme||equipped.value)
const isIst=computed(()=>!!props.istanbul||(props.fortTier||0)>=4)
const fTier=computed(()=>props.fortTier??(isIst.value?4:(props.level||1)>=35?3:(props.level||1)>=15?2:(props.level||1)>=5?1:0))
const silk=computed(()=>props.flag43?banner(props.flag43).color:isIst.value?'#9b1d34':outfit.value==='palace'?'#773481':outfit.value==='voyager'?'#007378':'#aa253c')
const tiles=computed(()=>isIst.value?['#fff6c7','#f5bc49','#b8611e','#5a2126']:outfit.value==='palace'?['#fff2b8','#f2b34e','#aa5a1c','#612e1c']:outfit.value==='voyager'?['#bde9ff','#5ca1da','#304681','#192747']:['#94cfc4','#358f87','#20565d','#132b3f'])
// Every 10 Keep levels advances architectural tier K1..K9, visibly enriching the citadel at every step!
const rank=computed(()=>Math.max(0,Math.trunc(props.level||0)))
const tier=computed(()=>Math.min(8,Math.floor(rank.value/10)))
const studs=computed(()=>(rank.value)%10+1)
const trim=computed(()=>['#cd8d59','#e5cc92','#fcad5a','#d4e8ed','#9ff8da','#79ccef','#f8c888','#e7b6f3','#fff1b1'][tier.value])
const uid=useId()
const paint=(name:string)=>'url(#'+uid+name+')'
</script>
<template>
<g class="fortress" :data-rank="rank">
 <title>Hisar · Seviye {{ rank }}</title>
 <defs>
  <linearGradient :id="uid+'shade'" x2="0" y2="1">
   <stop stop-color="#261429" stop-opacity=".68"/><stop offset=".24" stop-color="#281329" stop-opacity="0"/>
   <stop offset=".66" stop-color="#311731" stop-opacity="0"/><stop offset="1" stop-color="#17182c" stop-opacity=".42"/>
  </linearGradient>
  <linearGradient :id="uid+'copper'" x2=".2" y2="1">
   <stop stop-color="#ffeba7"/><stop offset=".27" stop-color="#a76d39"/><stop offset=".52" stop-color="#ebbb70"/>
   <stop offset=".76" stop-color="#7d4433"/><stop offset="1" stop-color="#eab865"/>
  </linearGradient>
  <g :id="uid+'rosette'" stroke="#ffe9b4" stroke-linejoin="round">
   <path d="M0-13L4-9 9-9 9-4 13 0 9 4 9 9 4 9 0 13-4 9-9 9-9 4-13 0-9-4-9-9-4-9Z" :fill="paint('copper')" stroke-width="1.6"/>
   <path d="M0-8L2-3 6-6 4-1 8 0 4 2 6 6 2 4 0 8-2 4-6 6-4 2-8 0-4-2-6-6-2-3Z" :fill="tiles[3]" stroke="none"/>
   <circle r="2.6" :fill="silk"/>
  </g>
  <linearGradient :id="uid+'lit'"><stop stop-color="#ffe0a0"/><stop offset=".23" stop-color="#dbb87f"/><stop offset=".5" stop-color="#bd956d"/><stop offset=".54" stop-color="#886353"/><stop offset="1" stop-color="#473844"/></linearGradient>
  <linearGradient :id="uid+'roof'"><stop :stop-color="tiles[0]"/><stop offset=".25" :stop-color="tiles[1]"/><stop offset=".55" :stop-color="tiles[2]"/><stop offset="1" :stop-color="tiles[3]"/></linearGradient>
  <pattern :id="uid+'stone'" width="24" height="14" patternUnits="userSpaceOnUse"><path d="M0 0H24M0 7H24M7 0v7m12 0v7" stroke="#301e2a" opacity=".33" fill="none"/><path d="M0 1H24M0 8H24" stroke="#ffe5b6" opacity=".24"/></pattern>
  <radialGradient :id="uid+'light'"><stop stop-color="#ffed9e"/><stop offset=".32" stop-color="#ff9f29" stop-opacity=".8"/><stop offset="1" stop-color="#ff8322" stop-opacity="0"/></radialGradient>
  <g :id="uid+'lamp'"><circle r="23" :fill="paint('light')" class="lit15"/><path d="M-4 4Q-7-1 0-10Q6-2 4 4Z" fill="#fff4b1"/><path d="M-6 4H6L3 9H-3Z" fill="#34242a"/></g>
  <g :id="uid+'tower'">
   <path d="M-34 0V-137H34V0L20 8H-20Z" :fill="paint('lit')" stroke="#49343a" stroke-width="2"/>
   <path d="M-34 0V-137H34V0L20 8H-20Z" :fill="paint('stone')"/>
   <path d="M-34-119H34V0L20 8H-20L-34 0Z" :fill="paint('shade')"/>
   <path d="M-38-119H38L30-104H-30Z" fill="#412939" opacity=".55"/>
   <path d="M-40-118V-139H-30V-129H-20V-139H-7V-129H7V-139H20V-129H30V-139H40V-118Z" :fill="paint('lit')" stroke="#614437" stroke-width="2"/>
   <path v-if="rank>2" d="M-36-107H36M-33-16H33" :stroke="trim" :stroke-width="3+tier*.55"/>
   <path v-if="rank>3" d="M-29-98V-20M29-98V-20" stroke="#392531" stroke-width="4" stroke-dasharray="7 6"/>
   <path d="M-40-139L0-205 40-139Z" :fill="paint('roof')" stroke="#243742" stroke-width="2"/>
   <path d="M-22-139L0-205 16-139M0-207V-139" fill="none" stroke="#a5cbac" opacity=".44"/>
   <path d="M-40-139H40M0-201V-217" stroke="#f7c375" stroke-width="3"/>
   <path v-if="rank>=5" d="M-26-159H26M-15-180H15" :stroke="trim" stroke-width="4"/>
   <path v-if="rank>=7" d="M0-212V-236M0-233Q18-237 33-221L17-224 0-218Z" :fill="silk" stroke="#ffe3a1" stroke-width="2"/>
   <circle cy="-213" r="4" fill="#ffe49a"/>
   <path v-for="x in [-21,0,21]" :key="x" :transform="'translate('+x+' -99)'" d="M-3 14V0Q0-9 3 0V14Z" fill="#422f32" stroke="#efbd75"/>
   <path d="M-13-76H13V-24L0-13-13-24Z" :fill="silk" stroke="#eaba70" stroke-width="2"/>
   <path d="M-13-76L-13-24 0-13 0-72Z" fill="#fff383" opacity=".17"/>
   <use :href="'#'+uid+'rosette'" transform="translate(0 -50) scale(.91)"/>
   <path d="M-33-9L-18-4H18L33-9" fill="none" :stroke="paint('copper')" stroke-width="4"/>
  </g>
 </defs>
 <g v-if="health>0">
  <ellipse cy="0" rx="180" ry="29" fill="#141e2a" opacity=".5"/>
  <path d="M-154 3Q0 38 154 3L174 13Q0 54-174 13Z" fill="#3e3440" stroke="#bd9162" stroke-width="2"/>
  <path d="M-146 11Q0 42 146 11" fill="none" stroke="#e3be83" stroke-width="3" opacity=".6"/>
  <path v-for="x in [-142,-111,-80,80,111,142]" :key="'plinth44'+x" :d="'M'+x+' 4l-5 17 15 3 3-16'" fill="#725245" stroke="#9c7961" stroke-width="2"/>
  <!-- ISTANBUL IMPERIAL TWIN DOME TOWERS & THEODOSIAN PALACE SKYLINE -->
  <g v-if="isIst&&!breach" pointer-events="none">
   <g v-for="side in [-1,1]" :key="'istdom'+side" :transform="'translate('+side*124+' -138)'">
    <path d="M-24 28V-88H24V28Z" :fill="paint('lit')" stroke="#5a342c" stroke-width="2.5"/>
    <path d="M-24-62H24M-24-38H24M-24-14H24" stroke="#9d3c34" stroke-width="5" opacity=".72"/>
    <path d="M-28-88Q-24-126 0-142Q24-126 28-88Z" :fill="paint('roof')" stroke="#47211a" stroke-width="2.5"/>
    <path d="M0-142V-176" :stroke="paint('copper')" stroke-width="4"/>
    <circle cy="-164" r="4.5" fill="#fff0a6"/>
    <path d="M2-173Q18-179 34-166L20-161 32-152Q16-160 2-154Z" fill="#a81d34" stroke="#ffe190" stroke-width="1.6"/>
   </g>
   <!-- Grand Imperial Outer Curtain Wall Banding (Theodosian terracotta-and-limestone courses) -->
   <path d="M-175-18V-108H175V-18Z" :fill="paint('lit')" stroke="#523338" stroke-width="3" opacity=".88"/>
   <path d="M-175-86H175M-175-62H175M-175-38H175" stroke="#a64336" stroke-width="6" opacity=".68"/>
   <path d="M-175-108H175" stroke="#ffe39a" stroke-width="11" stroke-dasharray="14 8"/>
  </g>
  <g v-if="(rank>=4||fTier>=2)&&!breach">
   <g v-for="side in [-1,1]" :key="'outer'+side" :transform="'scale('+side+' 1)'">
    <path d="M90-95V-148H162V-105" :fill="paint('lit')" stroke="#50343c" stroke-width="4"/>
    <path d="M91-148H160" :stroke="trim" stroke-width="15" stroke-dasharray="10 5"/>
    <path v-if="rank>=8" d="M134-148V-223L169-213 160-198 134-201" :fill="silk" :stroke="trim" stroke-width="3"/>
    <g v-if="rank>=14">
     <path d="M107-133H155V-115H107Z" fill="#392531"/>
     <path d="M112-128L170-132 171-120 112-119Z" fill="#7a543e" stroke="#ffcb74" stroke-width="3"/>
    </g>
   </g>
  </g>
  <g v-if="!breach&&rank>=2" pointer-events="none">
   <g v-for="side in [-1,1]" :key="'wing'+side" :transform="'scale('+side+' 1)'">
    <path d="M99-90L176-116V-43L99-10Z" :fill="paint('lit')" stroke="#412f38" stroke-width="4"/>
    <path d="M99-90L176-116V-43L99-10Z" :fill="paint('stone')"/>
    <path d="M104-91L175-115" stroke="#f6d699" stroke-width="14" stroke-dasharray="8 6"/>
    <path d="M120-69L174-88" stroke="#573636" stroke-width="12" stroke-dasharray="5 9"/>
    <use :href="'#'+uid+'tower'" :transform="'translate(177 -45) scale(.46 '+(.51+tier*.04+studs*.012)+')'"/>
    <g v-if="rank>=6" transform="translate(135 -95)">
     <use :href="'#'+uid+'tower'" :transform="'scale(.39 '+(.48+tier*.055)+')'"/>
     <path v-if="rank>=9" d="M-13-55L-8-43H8L13-55" :stroke="trim" stroke-width="3" fill="none"/>
    </g>
    <use v-if="(level||0)>1" :href="'#'+uid+'lamp'" transform="translate(155 -62)"/>
   </g>
  </g>
  <!-- EXTRA TIER 2+ / ISTANBUL OUTER FLANK BASTION TURRETS (Visual match for hp[3] & hp[4]) -->
  <g v-if="fTier>=2&&!breach" pointer-events="none">
   <g v-for="side in [-1,1]" :key="'flank'+side" :transform="'translate('+side*162+' 12)'">
    <template v-if="side===-1?(flankLeft??true):(flankRight??true)">
     <path d="M-26 4V-94H26V4L16 10H-16Z" :fill="paint('lit')" stroke="#473138" stroke-width="2.5"/>
     <path d="M-26 4V-94H26V4Z" :fill="paint('stone')"/>
     <path v-if="isIst" d="M-26-72H26M-26-44H26M-26-18H26" stroke="#a23d32" stroke-width="5" opacity=".72"/>
     <path d="M-31-90V-108H-20V-99H-8V-108H8V-99H20V-108H31V-90Z" :fill="paint('lit')" stroke="#5e3f33" stroke-width="2"/>
     <path d="M-30-108L0-146 30-108Z" :fill="paint('roof')" stroke="#24313c" stroke-width="2"/>
     <path d="M0-146V-166" :stroke="paint('copper')" stroke-width="3"/>
     <circle cy="-157" r="3.5" fill="#ffe69c"/>
     <path d="M-9-64H9V-34L0-26-9-34Z" :fill="silk" stroke="#f2c472" stroke-width="1.6"/>
     <use :href="'#'+uid+'lamp'" transform="translate(0 -92) scale(.8)"/>
    </template>
    <g v-else>
     <path d="M-28 6L-20-26-4-12 10-34 28-14 32 8Z" :fill="paint('lit')" stroke="#54383a" stroke-width="2.2"/>
     <path d="M-16-8L6-28M8-16L22-10" stroke="#f0cf95" stroke-width="2.4"/>
    </g>
   </g>
  </g>
  <g v-for="x in [-1,1]" :key="x" :transform="'translate('+x*(rank>=8?84:68)+' -85) scale(.67 '+(.54+tier*.039+studs*.014)+')'"><use :href="'#'+uid+'tower'"/></g>
  <path d="M-62-76V-209H62V-76Z" :fill="paint('lit')" stroke="#412f38" stroke-width="3"/>
  <path d="M-62-76V-209H62V-76Z" :fill="paint('stone')"/>
  <path d="M-62-209H62V-144H-62Z" :fill="paint('shade')"/>
  <path v-if="rank>=8" d="M-74-196H74L63-185H-63Z" :fill="trim" stroke="#735342" stroke-width="3"/>
  <!-- ISTANBUL IMPERIAL GOLDEN CROWN HALO ON DOME (also unlocked at K8/K9 citadel!) -->
  <g v-if="(isIst||tier>=7)&&!breach" pointer-events="none">
   <path d="M-74-210Q-68-276 0-306Q68-276 74-210Z" :fill="paint('roof')" stroke="#5d2c19" stroke-width="3"/>
   <path d="M-64-212Q-52-265 0-304Q52-265 64-212" fill="none" stroke="#fff3b5" stroke-width="3" opacity=".7"/>
   <path d="M0-306V-354" :stroke="paint('copper')" stroke-width="6"/>
   <circle cy="-326" r="7" fill="#ffe99c" stroke="#9e5b1e" stroke-width="2"/>
   <path d="M-6-346a10 10 0 1 0 12 0a7 7 0 0 1-12 0" fill="#fff6be"/>
  </g>
  <!-- PROGRESSIVE K1..K9 TIER EMBELLISHMENTS (visible new addition at EVERY 10-level tier!) -->
  <g v-if="!breach&&tier>=1" pointer-events="none">
   <!-- K2 (Sv.10+): Gilded cornice & battlement trim -->
   <path d="M-118-119H118" :stroke="trim" stroke-width="4" opacity=".9"/>
   <!-- K3 (Sv.20+): Side crest shields -->
   <g v-if="tier>=2" v-for="sx in [-92,92]" :key="'shk'+sx" :transform="'translate('+sx+' -64)'">
    <path d="M-9-11H9V2Q0 12-9 2Z" :fill="silk" :stroke="trim" stroke-width="2"/>
    <circle r="3" cy="-2" fill="#ffe89d"/>
   </g>
   <!-- K4 (Sv.30+): Twin slender minarets / spire lanterns -->
   <g v-if="tier>=3" v-for="sx in [-136,136]" :key="'mink'+sx" :transform="'translate('+sx+' -138)'">
    <path d="M-7 0V-78H7V0Z" :fill="paint('lit')" stroke="#473138" stroke-width="1.6"/>
    <path d="M-10-78L0-104 10-78Z" :fill="paint('roof')" stroke="#233742" stroke-width="1.5"/>
    <path d="M0-104V-118" :stroke="paint('copper')" stroke-width="2.5"/>
    <circle cy="-118" r="2.6" fill="#fff0a6"/>
   </g>
   <!-- K5 (Sv.40+): Golden arched gallery band across keep -->
   <path v-if="tier>=4" d="M-64-156H64M-54-166Q-40-178-26-166T2-166T30-166T58-166" fill="none" :stroke="trim" stroke-width="2.5" opacity=".92"/>
   <!-- K6 (Sv.50+): Twin upper courtyard turrets -->
   <g v-if="tier>=5" v-for="sx in [-46,46]" :key="'turk'+sx" :transform="'translate('+sx+' -222)'">
    <path d="M-12 18V-14H12V18Z" :fill="paint('lit')" stroke="#4a3137" stroke-width="1.6"/>
    <path d="M-15-14Q0-36 15-14Z" :fill="paint('roof')" stroke="#263844" stroke-width="1.5"/>
    <circle cy="-30" r="3" fill="#ffe89d"/>
   </g>
   <!-- K7 (Sv.60+): Glowing courtyard braziers -->
   <g v-if="tier>=6" v-for="sx in [-68,68]" :key="'brzk'+sx" :transform="'translate('+sx+' -16)'">
    <path d="M-7 0L-5-14H5L7 0Z" fill="#4f332c" stroke="#eab968" stroke-width="1.6"/>
    <circle cy="-19" r="6" fill="#ffcf61" opacity=".82"/>
   </g>
   <!-- K9 (Sv.80+): Radiant imperial crown arch above main dome -->
   <g v-if="tier>=8" transform="translate(0 -308)">
    <ellipse rx="66" ry="18" fill="none" stroke="#ffe89a" stroke-width="2.4" stroke-dasharray="6 5" opacity=".85"/>
    <circle v-for="ang in [-48,-24,0,24,48]" :key="'gem'+ang" :cx="ang" :cy="-Math.round(Math.cos(ang/60)*10)" r="3.4" fill="#fff4bd"/>
   </g>
  </g>
  <path d="M-68-210Q-62-256 0-277Q62-256 68-210Z" :fill="paint('roof')" stroke="#142f42" stroke-width="3"/>
  <path v-for="x in [-2,-1,0,1,2]" :key="x" :d="'M0-277Q'+x*19+'-249 '+x*24+'-210'" stroke="#fcdf93" opacity=".46" fill="none"/>
  <path d="M-67-210Q-61-255 0-277Q-37-244-38-210Z" fill="#fff9bb" opacity=".21"/>
  <path d="M-73-209Q0-217 73-209L64-198H-64Z" :fill="tiles[3]" stroke="#342330" stroke-width="2"/>
  <path d="M-73-210H73M-64-200H64M0-276V-322" :stroke="paint('copper')" stroke-width="5"/>
  <circle cy="-278" r="5" fill="#ffe6a2"/>
  <path d="M-48-212L-25-223 0-214 25-223 48-212" :stroke="trim" stroke-width="2" fill="none"/>
  <use :href="'#'+uid+'rosette'" transform="translate(0 -221) scale(.86)"/>
  <path v-if="rank>=4" d="M-62-229H62M-32-260H32" :stroke="trim" stroke-width="4" opacity=".85"/>
  <path v-if="tier>=1" d="M-55-239Q0-200 55-239M-35-255Q0-231 35-255" :stroke="trim" stroke-width="3" fill="none"/>
  <g v-if="!breach||breach<.18" class="pennant15"><path d="M2-320Q24-330 63-310L48-300 63-284Q29-300 2-290Z" :fill="silk" stroke="#f7bc67" stroke-width="2"/>
  <path d="M25-315a10 10 0 1 0 6 15 9 9 0 0 1-6-15" fill="#ffedba"/></g>
  <g v-for="i in 5" :key="i" :transform="'translate('+((i-3)*21)+' -179)'">
   <path d="M-6 18V0Q0-15 6 0V18Z" fill="#422931" stroke="#ffdf98" stroke-width="2"/>
   <ellipse cy="5" rx="15" ry="21" :fill="paint('light')" class="window21"/>
   <path d="M-2 14V0L0-4 2 0V14Z" fill="#fff2a9"/>
   <path d="M-7 7H7" stroke="#704228" stroke-width="2"/>
  </g>
  <path d="M-59-148Q0-125 59-148" stroke="#f0ba58" fill="none" stroke-width="2"/>
  <g v-for="n in 7" :key="'lantern'+n" :transform="'translate('+((n-4)*15)+' '+(-134-(n-4)**2*.78)+') scale(.47)'">
   <use :href="'#'+uid+'lamp'"/>
  </g>
  <clipPath :id="uid+'break'">
   <path v-if="breach" d="M-120 5V-74L-95-62-90-84-61-66-58-102-39-117-19-109 3-120 26-105 52-111 58-79 76-88 80-55 99-78 120-59V5Z"/>
   <rect v-else x="-130" y="-150" width="260" height="155"/>
  </clipPath>
  <g :clip-path="paint('break')">
  <path d="M-115 0V-122H115V0Z" :fill="paint('lit')" stroke="#483339" stroke-width="3"/>
  <path d="M-115 0V-122H115V0Z" :fill="paint('stone')"/>
  <g v-if="!breach" opacity=".9">
   <g v-for="x in [-84,-58,58,84]" :key="'corbel47'+x" :transform="'translate('+x+' -112)'">
    <path d="M-8 0H8L5 15H-5Z" fill="#8f6c58" stroke="#e1bf8a" stroke-width="1.6"/>
    <path d="M-4 3H4V9H-4Z" fill="#372b35"/>
   </g>
  </g>
  <path d="M-115-112H115" stroke="#483339" stroke-width="10" opacity=".62"/>
  <path d="M-115-124H115" stroke="#e7c08d" stroke-dasharray="14 8" stroke-width="21"/>
  </g>
  <g v-if="!breach" opacity=".55">
   <path v-for="n in 6" :key="'ashlar44'+n" :d="'M-72 '+(-n*15)+'H72'" fill="none" stroke="#3b3140" stroke-width="2"/>
   <path d="M-62-105V-90M-52-90V-75M-63-75V-60M-53-60V-45M-62-45V-30M-53-30V-15M-61-15V0M62-105V-90M52-90V-75M63-75V-60M53-60V-45M62-45V-30M53-30V-15M61-15V0" stroke="#f7d197" stroke-width="1.5"/>
  </g>
  <path d="M-75-107H75V0H-75Z" :fill="paint('shade')"/>
  <g v-if="!breach">
   <path d="M-72-85L-59-97V-8L-72 0ZM72-85L59-97V-8L72 0Z" fill="#493744" stroke="#d9b179" stroke-width="2"/>
   <path d="M-68-78L-63-83V-61L-68-58ZM68-78L63-83V-61L68-58Z" fill="#211d2d"/>
   <path d="M-79-11L-55-17V-5L-79 3ZM79-11L55-17V-5L79 3Z" fill="#bf9d72" stroke="#e8cf9f" stroke-width="2"/>
  </g>
  <path d="M-52 0V-74Q-32-104 0-112Q32-104 52-74V0" :fill="tiles[3]" :stroke="paint('copper')" stroke-width="8"/>
  <path d="M-51 0V-73Q-31-102 0-109Q31-102 51-73V0" stroke="#f4d49c" stroke-width="3" stroke-dasharray="5 5" fill="none"/>
  <path d="M-44 0V-71Q-27-95 0-102Q27-95 44-71V0" :fill="paint('shade')" stroke="#ffd594" stroke-width="4"/>
  <path d="M-36 0V-69Q0-118 36-69V0" fill="#301f26" stroke="#b88054" stroke-width="4"/>
  <g :opacity="1-Math.min(1,(breach||0)*6)">
  <path d="M-29-5V-64M-18-5V-74M-7-5V-80M7-5V-80M18-5V-74M29-5V-64" stroke="#734033" stroke-width="8"/>
  <path d="M-35-60H35M-35-18H35M0-90V0" stroke="#211d29" stroke-width="6"/>
  <path d="M-34-61H34M-34-19H34" stroke="#cd9259" stroke-width="2" stroke-dasharray="4 6"/>
  <g v-if="rank>=4">
   <path d="M-32-25L-9-54M32-25L9-54" stroke="#34262c" stroke-width="5"/>
   <path d="M-32-25L-9-54M32-25L9-54" :stroke="paint('copper')" stroke-width="2.8"/>
   <use v-if="rank>=7" :href="'#'+uid+'rosette'" transform="translate(0 -66) scale(.68)"/>
  </g>
  <circle v-for="x in [-9,9]" :key="x" :cx="x" cy="-40" r="5" stroke="#e0a354" stroke-width="2" fill="none"/>
  </g>
  <g v-if="breach">
   <path d="M-37 0V-70Q0-118 37-70V0" fill="#141422"/>
   <path d="M-36 0L-10-31H10L36 0Z" fill="#87553f"/>
   <g v-for="side in [-1,1]" :key="side" :transform="'translate('+side*36+' 0) scale('+(-side)+' 1)'">
    <g :transform="'rotate('+(-Math.min(1,breach*4)*83)+')'">
     <path d="M0 0V-65L34-85V0Z" fill="#6b4234" stroke="#412632" stroke-width="3"/>
     <path d="M2-55H33M2-16H33" stroke="#231b26" stroke-width="5"/>
    </g>
   </g>
  </g>
  <g v-for="x in [-1,1]" :key="x">
   <use :href="'#'+uid+'lamp'" :x="x*57" y="-59"/>
   <use v-if="x===-1?left:right" :href="'#'+uid+'tower'" :transform="'translate('+x*108+' '+x*8+') rotate('+(x*220*(breach||0))+') scale(1 '+Math.max(.12,1-(breach||0)*4)+')'"/>
   <g v-else :transform="'translate('+x*108+' 0) scale('+x+' 1)'">
    <path d="M-27-120L-16-128-14-100 0-110 9-88 5-42 28-17 11-4H-27Z" :fill="paint('shade')"/>
    <path d="M-20-116L-8-96-12-80 1-58-17-78-13-94Z" fill="#452d33"/>
    <path d="M-36 4L-34-25-13-9 5-41 33-24 44 4Z" :fill="paint('lit')" stroke="#54383a" stroke-width="2.5"/>
    <path d="M-20-7L6-36 10-28-7-5M12-24L29-19 27-7 9-12Z" fill="#805640"/>
    <path d="M-20-7L6-36M12-24L29-19" stroke="#f3d69b" stroke-width="3"/>
    <path d="M-24-17L-4-1M12-21L3-2" stroke="#473039" stroke-width="3"/>
   </g>
  </g>
  <path v-if="!breach" d="M-58-5H58L69 9H-69Z" :fill="paint('lit')" stroke="#583936" stroke-width="2"/>
  <path v-if="!breach" d="M-63 0H63M-66 5H66" stroke="#674536" stroke-width="2"/>
  <g v-if="health<.85" pointer-events="none">
   <path d="M-92-60l23 7-10 8 16 26-24-24 10-9Z M12-206l-9 19 8 5-8 23 16-26-10-4Z" fill="#3a2630"/>
   <g v-for="n in (health<.4?3:1)" :key="n" :transform="'translate('+([-76,74,-15][n-1])+' '+([-128,-99,-204][n-1])+')'">
    <circle v-for="i in 4" :key="i" class="haze16" :style="{animationDelay:-i*.73+'s'}" fill="#392e35" :r="7+i"/>
    <path class="lit15" d="M-9 0Q-17-12-8-22L-4-11 1-33Q24-5 9 0Z" fill="#f87529"/>
    <path d="M-5 0L0-17 6 0Z" fill="#ffea7a"/>
   </g>
  </g>
  <g v-if="outfit!=='classic'&&!breach">
    <path d="M-57-198Q0-168 57-198M-55-116Q0-88 55-116" stroke="#ffe099" fill="none" stroke-width="2"/>
    <path v-for="n in 7" :key="n" :transform="'translate('+((n-4)*15)+' '+(-183-(n-4)**2*1.1)+')'" d="M-5 0H5V13L0 20-5 13Z" :fill="silk" stroke="#ffe6a2"/>
    <circle cy="-109" r="15" :fill="silk" stroke="#eec875" stroke-width="3"/>
    <path v-if="outfit==='palace'" d="M-10-114L-6-102H6L10-114 4-109 0-118-4-109Z" fill="#ffd868"/>
    <path v-else d="M0-122L3-111 12-109 3-106 0-96-3-106-12-109-3-111Z" fill="#c9fbff"/>
  </g>
  <g v-if="!breach">
   <path d="M-22-133H22V-98L0-85-22-98Z" fill="#21172d" opacity=".52"/>
   <path d="M-22-137H22V-103L0-91-22-103Z" :fill="silk" :stroke="trim" stroke-width="3"/>
   <text text-anchor="middle" y="-107" font-family="sans-serif" font-size="26" font-weight="900" fill="#fff1b9">{{ rank }}</text>
   <g v-for="side in [-1,1]" :key="'crest'+side" :transform="'scale('+side+' 1)'">
    <path v-if="tier>1" d="M22-120H68L54-105H29Z" :fill="trim" stroke="#714325" stroke-width="2"/>
    <path v-if="tier>2" d="M32-111L59-86 57-106Z" :fill="trim"/>
    <path v-if="tier>3" d="M38-85L48-67V-12H57V-76L49-93Z" :fill="trim"/>
    <path v-if="tier>4" d="M82-205L106-267 129-205 110-217 106-208 101-217Z" :fill="paint('roof')" :stroke="trim" stroke-width="3"/>
    <path v-if="tier>5" d="M139-140L159-150V-116L149-101 139-109Z" :fill="silk" :stroke="trim" stroke-width="2"/>
    <path v-if="tier>6" d="M64-180L89-208 109-191 132-204" fill="none" :stroke="trim" stroke-width="4"/>
    <path v-if="tier===8" d="M21-264L44-290 45-261 67-275 63-243Z" :fill="trim" stroke="#854513" stroke-width="2"/>
   </g>
   <g transform="translate(0 -199)">
    <path v-for="n in studs" :key="'gem'+n" :transform="'translate('+((n-(studs+1)/2)*13)+' 0)'" d="M0-6L5 0 0 6-5 0Z" fill="#fff8af" stroke="#9d581f" stroke-width="1.7"/>
   </g>
  </g>
  <g v-if="health>.7&&!breach" opacity=".5">
   <path d="M-39-86Q0-132 39-86" fill="none" stroke="#fff7c0" stroke-width="2"/>
   <path d="M-40-84V-7M40-84V-7" stroke="#fae1b0" stroke-width="1.6"/>
  </g>
  <g v-if="health>0&&!breach">
   <g v-for="side in [-1,1]" :key="'damask'+side" :transform="'translate('+side*57+' -106)'">
    <path d="M-16 0H16V31L0 45-16 31Z" fill="#281929" opacity=".44" transform="translate(3 3)"/>
    <path d="M-15 0H15V30L0 43-15 30Z" :fill="silk" stroke="#f4c56f" stroke-width="2"/>
    <path d="M-11 0V28L0 38 11 28V0M0 6L7 17 0 28-7 17Z" stroke="#ffd987" fill="none" stroke-width="1.7"/>
    <path d="M-9 1L-6 30 2 37 1 1Z" fill="#fff" opacity=".15"/>
    <path d="M-19 0H19" stroke="#754529" stroke-width="7" stroke-linecap="round"/>
    <path d="M-19-1H19" stroke="#ffe09c" stroke-width="3" stroke-linecap="round"/>
   </g>
   <Crest43 v-if="flag43" :id="flag43" transform="translate(0 -130) scale(.57)"/>
   <g v-for="x in [-33,33]" :key="'sconce'+x" :transform="'translate('+x+' -44)'">
    <path d="M-8-5H8L4 6H-4ZM0 4V18" fill="#ab6032" stroke="#442838" stroke-width="3"/>
    <use :href="'#'+uid+'lamp'" y="-6"/>
   </g>
  </g>
  <path v-if="health<.7" d="M-43-202L-26-175-39-159-12-131-30-159-20-177Z M54-120L42-91 65-67 51-92Z" fill="#392735"/>
  <g v-if="health<.42"><use v-for="x in [-60,-28,42,65]" :key="x" :href="'#'+uid+'lamp'" :transform="'translate('+x+' -136) scale(2)'"/></g>
  <path v-if="rank>=3" d="M-69-211H69M-91-114H-27M27-114H91" stroke="#ffe588" stroke-width="6" stroke-dasharray="5 4"/>
 </g>
</g>
</template>
<style scoped>
.window21{opacity:.56}
.diorama[data-time="night"] .window21{opacity:1}
.diorama[data-time="day"] .window21{opacity:.28}
@media(prefers-reduced-motion:no-preference){.haze16{animation:haze16 3s linear infinite}}
@keyframes haze16{0%{opacity:0;transform:translate(0,-10px) scale(.45)}20%{opacity:.66}100%{opacity:0;transform:translate(33px,-86px) scale(1.7)}}
.pennant15,.lit15{transform-box:fill-box;transform-origin:left center;animation:wave15 2s ease-in-out infinite alternate}
.lit15{transform-origin:center;animation:pulse15 .55s ease-in-out infinite alternate}
@keyframes wave15{to{transform:skewY(9deg) scaleX(.84)}}
@keyframes pulse15{to{transform:scale(1.28);opacity:.72}}
@media(pointer:coarse){.lit15{animation:none}.pennant15{animation-duration:3.5s}}
@media(prefers-reduced-motion:reduce){.pennant15,.lit15{animation:none}}
</style>