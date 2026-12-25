<script setup lang="ts">
defineProps<{kind?:number,enemy?:boolean,hp?:number,small?:boolean}>()
</script>
<template>
<g>
 <ellipse cy="21" rx="72" ry="10" fill="#061d30" opacity=".28"/>
 <path d="M-81 20Q-29 10 77 18M-88 27Q-11 19 88 26" stroke="#a7e6ed" fill="none" stroke-width="3" opacity=".55"/>
 <path d="M-67-6L-54 18Q8 31 59 15L78-12 50-5H-54Z" :fill="enemy?'#65423c':'#98623b'" stroke="#e5b76e" stroke-width="2.5"/>
 <path d="M-55 0Q9 14 63-2M-48 10Q9 20 54 9" fill="none" stroke="#342e35" stroke-width="3"/>
 <path d="M-45-6L-49-49H-31V-3M48-5V-32H66V-7" :fill="enemy?'#853d43':'#395e69'" stroke="#cfa873" stroke-width="2"/>
 <path v-for="x in [-27,-11,5,21,37]" :key="x" :d="'M'+x+' 4v5'" stroke="#152632" stroke-width="5"/>
 <path d="M-27-7V-87M18-4V-105M50-8V-65" stroke="#e4b97d" stroke-width="3"/>
 <path v-if="kind!==2" d="M-23-81Q5-53-23-18ZM23-98Q58-58 23-12ZM54-61L77-20H54Z" :fill="enemy?'#b86669':'#eed8a4'" stroke="#f2e0b7" stroke-width="1.7"/>
 <path d="M-28-81H-3M17-98H44" stroke="#ae7a51" stroke-width="2"/>
 <g v-if="kind===1">
  <path d="M-50-17H57V-1Q0 8-50-3Z" :fill="enemy?'#703e45':'#446378'" stroke="#e5bc7c" stroke-width="2"/>
  <path v-for="x in [-35,-18,-1,16,33,50]" :key="'gun'+x" :d="'M'+x+'-10v6'" stroke="#132633" stroke-width="6"/>
  <path d="M-50-19H58M-43-26H-26V-17M47-29H67V-17" fill="none" stroke="#efd69d" stroke-width="3"/>
 </g>
 <g v-if="kind===2">
  <path d="M21-85L52-43H21Z" fill="#d1b486" stroke="#ebd0a2"/>
  <path d="M-37-10L-61-57-45-65-16-12Z" fill="#4a5456" stroke="#d2aa70" stroke-width="3"/>
  <ellipse cx="-53" cy="-61" rx="11" ry="6" transform="rotate(-27 -53 -61)" fill="#152936" stroke="#c3a16c" stroke-width="3"/>
  <path d="M-51-5H2L-6-19H-41Z" fill="#7c4c37" stroke="#e6bd7e" stroke-width="2"/>
 </g>
 <path d="M18-110V-126L48-119 18-112" :fill="enemy?'#96384f':'#277f75'" stroke="#e9c17b" stroke-width="1.4"/>
 <path d="M-35-19L-77 5M-25-13L-66 17M36-14L66 8" stroke="#cfa46d" stroke-width="2"/>
 <g v-if="hp!==undefined&&hp<.45">
  <path d="M-30-4Q-43-15-30-28L-27-18-21-36Q-6-12-18-5" fill="#f48939"/><path d="M-28-6Q-33-15-24-23L-23-8" fill="#ffe89a"/>
  <circle cx="-23" cy="-35" r="14" fill="#393340" opacity=".38"/><circle cx="-15" cy="-54" r="19" fill="#393340" opacity=".28"/>
 </g>
</g>
</template>