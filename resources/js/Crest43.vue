<script setup lang="ts">
import {computed,useId} from 'vue'
import {Swords,Castle,Hourglass,Hammer,Crosshair,Wind,Pickaxe,Wheat,Shield} from 'lucide-vue-next'
import {banner} from './game/banners43'
const props=defineProps<{id:number}>()
const b=computed(()=>banner(props.id))
const uid=useId()
const icons=[Swords,Castle,Hourglass,Hammer,Crosshair,Wind,Pickaxe,Wheat,Shield]
</script>
<template>
<g>
 <defs><linearGradient :id="uid" x2="1" y2=".25">
  <stop stop-color="#110d20" stop-opacity=".6"/><stop offset=".41" stop-color="white" stop-opacity=".12"/><stop offset=".62" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".53"/>
 </linearGradient></defs>
 <path d="M-34-41H34V15L0 46-34 15Z" :fill="b.color" stroke="#e3ad59" stroke-width="3"/>
 <path d="M-30-38H30V13L0 40-30 13Z" :fill="'url(#'+uid+')'" stroke="#ffe7a6" stroke-width="1.5"/>
 <path d="M-38-43H38" stroke="#ffc474" stroke-width="5" stroke-linecap="round"/>
 <path v-for="n in 5" :key="n" :transform="'translate('+((n-3)*10)+' -31)'" d="M0-3L3 0 0 3-3 0Z" fill="#ffdf96"/>
 <circle cy="-5" r="19" fill="#0b1527" opacity=".36" stroke="#ffeab4"/>
 <component :is="icons[b.art]" x="-14" y="-19" width="28" height="28" color="#fff2b9" :stroke-width="1.8"/>
 <text y="28" text-anchor="middle" style="font:900 15px Georgia;fill:#ffedbe">{{String(id).padStart(2,'0')}}</text>
</g>
</template>