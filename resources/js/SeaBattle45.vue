<script setup lang="ts">
import {computed} from 'vue'
import {Crosshair,Shield,Wind,Flag,Ship,Anchor} from 'lucide-vue-next'
import type {Sea45,NavalHit} from './game/naval45'
import {hull45} from './game/naval45'
import {ships46} from './game/ports46'
import {L,translateText} from './game/i18n'
import NavalScene from './NavalScene.vue'
const p=defineProps<{battle:Sea45,target:string,now:number,hits:NavalHit[],paused:boolean}>()
const emit=defineEmits<{order:[id:number],continue:[],withdraw:[]}>()
const names=computed(()=>[L('Gülle salvosu','Cannon salvo'),L('Koruma düzeni','Brace hull'),L('Borda manevrası','Flank')])
const icons=[Crosshair,Shield,Wind]
const remaining=computed(()=>Math.max(0,Math.ceil((p.battle.next-p.now)/1000)))
const fleets=computed(()=>[p.battle.player,p.battle.enemy].map((arr,i)=>({
 live:arr.filter(n=>n>0).length,count:arr.length,
 pct:i?Math.round(100*arr.reduce((sum,v)=>sum+v,0)/Math.max(1,arr.length*p.battle.enemyMax)):hull45(p.battle)
})))
const active=computed(()=>p.battle.status==='active')
</script>
<template>
<section class="sea45" :aria-label="L('Deniz savaşı','Naval Battle')">
 <header>
  <div v-for="(fleet,i) in fleets" :key="i" :class="['fleet',{hostile:i}]">
   <div><Ship :size="15"/><b>{{i?L('Düşman','Enemy'):L('Donanma','Fleet')}}</b> {{fleet.live}}/{{fleet.count}} <strong>{{fleet.pct}}%</strong></div>
   <div class="meter"><i :style="{width:fleet.pct+'%'}"/></div>
  </div>
  <div class="where"><b data-no-i18n>{{target}}</b><small>{{L('Tur','Round')}} {{battle.round}} / 10</small></div>
 </header>
 <NavalScene :player="battle.player" :enemy="battle.enemy" :hulls="battle.hulls" :kinds="battle.kinds" :style46="battle.style46" :player-max="battle.playerMax" :enemy-max="battle.enemyMax" :round="battle.round" :hits="hits" :paused="paused" :order="battle.order"/>
 <div class="status" aria-live="polite">
  <strong v-if="active">{{L('Düşman','Enemy')}} · {{names[battle.intent]}}</strong>
  <strong v-else>{{battle.status==='won'?L('Deniz yolu açıldı','Sea lane cleared'):L('Deniz seferi sona erdi','Naval assault ended')}}</strong>
  <small v-if="active">{{translateText(ships46[battle.style46||0]?.name||'')}} · {{remaining}} {{L('sn sonra otomatik koruma','s to auto-brace')}}</small>
  <small v-else>{{L('Batan gemi','Sunk')}} {{fleets[0].count-fleets[0].live}} · {{L('Birlik kaybı','Units lost')}} {{battle.losses||0}}</small>
 </div>
 <div v-if="active" class="meter"><i :style="{width:Math.min(100,remaining/12*100)+'%'}"/></div>
 <div class="orders45" v-if="active">
  <button v-for="(name,i) in names" :key="i" :data-naval-order="i" :disabled="now<battle.next-11000" @click="emit('order',i)">
   <component :is="icons[i]" :size="19"/><span>{{name}}<small>{{L('Karşı hamle','Counters')}} · {{names[(i+2)%3]}}</small></span>
  </button>
  <button class="withdraw" @click="emit('withdraw')"><Anchor :size="15"/>{{L('Geri çekil','Withdraw')}}</button>
 </div>
 <div v-else class="orders45"><button @click="emit('continue')"><Flag :size="18"/>{{battle.status==='won'?L('Çıkarmaya devam et','Continue landing'):L('Sağ kalanlarla dön','Return with survivors')}}</button></div>
 <p>{{translateText(battle.log[0]||'')}}</p>
</section>
</template>
<style scoped>
.sea45{position:fixed;z-index:90;inset:0;display:flex;flex-direction:column;background:#061926;color:#edf9f7;padding:max(4px,var(--inset-top,0px)) max(8px,var(--inset-right,0px)) max(4px,var(--inset-bottom,0px)) max(8px,var(--inset-left,0px));font-size:clamp(11px,1.6vw,16px)}
header{display:grid;grid-template-columns:1fr minmax(120px,25%) 1fr;align-items:center;padding:5px 10px 9px;gap:10px}
.fleet{color:#83eccf}.fleet>div:first-child{display:flex;align-items:center;gap:5px;margin-bottom:5px}.fleet strong{margin-left:auto}
.hostile{color:#ffa194;grid-column:3}.where{grid-row:1;grid-column:2;text-align:center;color:#ffe2a3;font-size:1.18em}
small{display:block;font-size:.84em;color:#bedaeb}
.meter{background:#254156;height:5px;border-radius:12px;overflow:hidden}
.meter i{display:block;background:currentColor;height:100%;transition:width .4s}
.sea45>.meter{height:2px;color:#eabc6d}
.status{background:#0e2b3b;display:flex;justify-content:space-between;align-items:center;gap:5px;color:#ffd592;padding:5px 10px}
.orders45,.orders45 button{display:flex;justify-content:center;gap:7px;align-items:center}
.orders45{padding-top:6px;align-items:stretch}
.orders45 button{flex:1;background:linear-gradient(#225065,#103344);border:1px solid #498093;border-radius:9px;min-height:43px;color:#fff2c8;font-size:inherit;line-height:1.2;padding:5px;font-weight:700}
.orders45 .withdraw{flex:.6;color:#ffc0b5;background:#3b252d;border-color:#814349}
.orders45 button:disabled{opacity:.6}.orders45 button:active{background:#406b72}
.orders45 small{font-weight:400;margin-top:2px}
p{margin:4px 0 0;text-align:center;color:#bad4df;font-size:.86em;line-height:1.2}
@media(max-width:560px){.orders45{display:grid;grid-template-columns:1fr 1fr}header{grid-template-columns:1fr 1fr;padding:5px}.where{grid-column:1/3}.hostile{grid-column:2}.where small{display:inline;margin-left:8px}.status{flex-wrap:wrap}}
@media(max-height:340px){.orders45 small,p{display:none}.orders45 button{min-height:35px}}
.sea45{box-sizing:border-box;min-width:0;overflow-y:auto;overscroll-behavior:contain}
.sea45>*{flex-shrink:0}.sea45 .theater{min-height:96px}
.orders45 button,.where,.status>*{min-width:0;overflow-wrap:anywhere}
@media(max-height:360px) and (min-width:445px){.orders45{display:flex}.orders45 small{display:none}.orders45 button{min-height:36px;padding:3px}}
@media(max-width:444px){.orders45 button{min-height:44px}.sea45{font-size:12px}}
</style>