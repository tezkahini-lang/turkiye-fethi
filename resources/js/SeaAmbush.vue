<script setup lang="ts">
import {computed} from 'vue'
import {X,Anchor} from 'lucide-vue-next'
import NavalScene from './NavalScene.vue'
import type {NavalHit} from './game/naval45'
import {L} from './game/i18n'
const p=defineProps<{target:string,player:number[],hulls:number[],kinds:number[],hits:NavalHit[],sunk:number,losses:number,paused:boolean}>()
defineEmits<{close:[]}>()
const remaining=computed(()=>p.player.filter(v=>v>0).length)
</script>
<template>
<section class="intercept" role="dialog" :aria-label="L('Deniz pususu','Sea ambush')">
 <header><Anchor :size="20"/>{{L('Deniz pususu','Sea ambush')}} · {{target}}<button :aria-label="L('Kapat','Close')" @click="$emit('close')"><X/></button></header>
 <NavalScene :player="player" :enemy="[1,1,1].slice(0,Math.min(3,player.length))" :kinds="kinds" :hulls="hulls" :player-max="1" :enemy-max="1" :round="0" :hits="hits" :paused="paused" ambush/>
 <footer><b>{{remaining}} / {{player.length}} {{L('gemi','ships')}} · −{{hits.reduce((n,h)=>n+h.amount,0)}} {{L('dayanım','hull')}}</b>
 <span>{{remaining?L('Filo yola devam ediyor','Fleet continues sailing'):L('Filo battı · Birlik kaybı ','Fleet sunk · Units lost ')+losses}}</span></footer>
 <div class="clock" />
</section>
</template>
<style scoped>
.intercept{position:fixed;inset:6% 5%;top:max(6%,var(--inset-top,0px));bottom:max(6%,var(--inset-bottom,0px));left:max(5%,var(--inset-left,0px));right:max(5%,var(--inset-right,0px));z-index:98;background:#081f30;border:1px solid #dcad70;border-radius:16px;box-shadow:0 0 0 100vmax #00121bbd;overflow:hidden;display:flex;flex-direction:column;color:#ffe2a1}
header,footer{display:flex;align-items:center;padding:8px 15px;gap:10px;font-weight:bold}
header button{display:grid;place-items:center;margin-left:auto;border:0;background:none;color:inherit}
footer{font-size:clamp(11px,1.6vw,16px);justify-content:space-between;flex-wrap:wrap}footer span{color:#afe6e4}
.clock{height:3px;background:#ffad62;transform-origin:left;animation:drain 3.8s linear forwards}
@keyframes drain{to{transform:scaleX(0)}}
@media(prefers-reduced-motion:reduce){.clock{animation:none}}
</style>