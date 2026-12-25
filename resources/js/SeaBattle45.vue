<script setup lang="ts">
import {computed} from 'vue'
import {Crosshair,Shield,Wind,Flag,Ship} from 'lucide-vue-next'
import type {Sea45} from './game/naval45'
import {ships46} from './game/ports46'
import {L,translateText} from './game/i18n'
import Ship45 from './Ship45.vue'
const p=defineProps<{battle:Sea45,target:string,now:number}>()
const emit=defineEmits<{order:[id:number],continue:[],withdraw:[]}>()
const names=computed(()=>[L('Gülle salvosu','Cannon Broadside'),L('Koruma düzeni','Brace Hull'),L('Borda manevrası','Flank Maneuver')])
const icons=[Crosshair,Shield,Wind]
const remaining=computed(()=>Math.max(0,Math.ceil((p.battle.next-p.now)/1000)))
</script>
<template>
<section class="sea45" :aria-label="L('Deniz savaşı','Naval Battle')">
 <header><b><Ship :size="18"/> <span data-no-i18n>{{target}}</span> · {{translateText(ships46[battle.style46||0].name)}}</b><span>{{battle.round}} / 6 {{L('hamle','rounds')}}</span></header>
 <svg  :viewBox="'0 0 1000 '+(230+Math.ceil(Math.max(battle.player.length,battle.enemy.length)/2)*70)" class="water45" aria-label="Denizde karşılaşan filolar">
  <defs><linearGradient id="navy45-water" x2="0" y2="1"><stop stop-color="#173c55"/><stop offset="1" stop-color="#22808a"/></linearGradient><linearGradient id="navy45-sky" x2="0" y2="1"><stop stop-color="#536375"/><stop offset="1" stop-color="#efbb8a"/></linearGradient></defs>
  <path d="M0 0H1000V140H0Z" fill="url(#navy45-sky)"/><circle cx="755" cy="76" r="34" fill="#ffdfab" opacity=".7"/>
  <path d="M0 140L82 95 137 115 196 85 290 138 643 144 797 99 864 120 934 82 1000 103V181H0Z" fill="#2c4d58" opacity=".6"/>
  <path d="M0 148H1000V440H0Z" fill="url(#navy45-water)"/>
  <g class="waves45"><path v-for="j in 8" :key="j" :d="'M-100 '+(169+j*34)+'q60-11 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0'" fill="none" stroke="#ace6e4" :stroke-width="j%2?2:1" opacity=".18"/></g>
  <template v-for="(side,team) in [battle.player,battle.enemy]" :key="team">
   <g v-for="(hp,i) in side" :key="i" :transform="'translate('+(team?760-(i%2)*130:225+(i%2)*120)+' '+(220+Math.floor(i/2)*76)+') scale('+(team?-.88:.88)+' .88)'">
    <g v-if="hp>0" class="vessel45" :style="{animationDelay:-(i*.8+team)+'s'}"><Ship45 :kind="team?0:(battle.style46||0)" :enemy="!!team" :hp="hp/(team?battle.enemyMax:battle.playerMax)"/></g>
    <g v-else><ellipse cy="17" rx="55" ry="11" fill="#e5eee3" opacity=".28"/><path d="M-41 15L-12 7 7 22 22 8 47 16M3 9L11-15" fill="none" stroke="#b99a74" stroke-width="6"/></g>
    <g transform="translate(-53 -128)"><rect width="106" height="5" rx="3" fill="#102b3e"/><rect :width="106*hp/(team?battle.enemyMax:battle.playerMax)" height="5" rx="3" :fill="team?'#f99b78':'#a3edc8'"/></g>
   </g>
  </template>
  <g v-if="battle.round" :key="battle.round" class="salvo45">
   <path d="M285 210Q494 10 698 215M320 292Q520 75 750 285" stroke="#ffe5a0" stroke-width="4" stroke-dasharray="15 38" fill="none"/>
   <circle v-for="(x,i) in [290,690,330,750]" :key="x" :cx="x" :cy="i>1?288:212" :r="i%2?26:18" fill="#ffbd65" opacity=".7"/>
   <path d="M694 214l-20-40 21 18 15-37 1 42 37-12-30 28M752 287l-20-40 21 18 15-37 1 42 37-12-30 28" fill="#ffeac3"/>
  </g>
 </svg>
 <div class="seastatus45">
  <strong>{{battle.status==='active'?L('Düşman niyeti · ','Enemy Intent · ')+names[battle.intent]:battle.status==='won'?L('DENİZ YOLU AÇILDI','SEA LANE CLEARED'):L('FİLO GERİ ÇEKİLİYOR','FLEET WITHDRAWING')}}</strong>
  <small v-if="battle.status==='active'">{{L('Salvo bordayı, koruma salvoyu, borda korumayı karşılar.','Broadside beats Flank, Brace beats Broadside, Flank beats Brace.')}}</small>
  <small v-else>{{battle.losses||0}} {{L('asker kaybı · Gemi dayanımı bir sonraki sefere taşınır','troop loss(es) · Ship hull carries over to your next voyage')}}</small>
 </div>
 <div class="orders45" v-if="battle.status==='active'">
  <button v-for="(name,i) in names" :key="i" :data-naval-order="i" :disabled="now<battle.next-11000" @click="emit('order',i)"><component :is="icons[i]" :size="19"/>{{name}}</button>
  <span>{{remaining}} {{L('sn sonra otomatik hamle','s until auto-move')}}</span><button class="withdraw45" @click="emit('withdraw')">{{L('Geri çekil','Withdraw')}}</button>
 </div>
 <div v-else class="orders45"><button @click="emit('continue')"><Flag :size="18"/>{{battle.status==='won'?L('Çıkarmaya devam et','Continue Landing'):L('Sağ kalanlarla dön','Return with Survivors')}}</button></div>
 <p class="sealogs45">{{translateText(battle.log[0] || '')}}</p>
</section>
</template>
<style scoped>
.sea45{position:fixed;z-index:90;inset:0;display:flex;flex-direction:column;background:#0a2537;color:#e7efee;padding:8px;gap:5px}
header{display:flex;justify-content:space-between;align-items:center;padding:4px 9px;background:#113b4d;border:1px solid #bf9c61;border-radius:9px}header b{display:flex;align-items:center;gap:7px;color:#ffe0a4}header span{font-size:12px}
.water45{flex:1;width:100%;min-height:0;border-radius:10px;overflow:hidden}.seastatus45{text-align:center;display:grid;gap:3px}.seastatus45 strong{color:#ffe2a8;font-size:15px}.seastatus45 small{font-size:12px;color:#afdbdc}
.orders45{display:flex;gap:7px;justify-content:center;align-items:center}.orders45 button{display:flex;align-items:center;justify-content:center;gap:6px;padding:9px 14px;border:1px solid #e9c285;border-radius:10px;background:linear-gradient(#efcf8f,#ca974e);color:#172e3a;font-size:13px;font-weight:700}.orders45 button:disabled{opacity:.55}.orders45 span{font-size:11px;color:#bedcdd}.orders45 .withdraw45{background:#273c4c;color:#d2d5d8;border-color:#577181;font-size:11px;padding:7px}
.sealogs45{margin:0;text-align:center;font-size:11px;color:#afcdce}.waves45{animation:water45 8s linear infinite}.vessel45{animation:vessel45 3s ease-in-out infinite alternate}.salvo45{animation:salvo45 .9s ease-out both}
@keyframes water45{to{transform:translateX(120px)}}@keyframes vessel45{to{transform:translateY(4px) rotate(1deg)}}@keyframes salvo45{0%{opacity:0;transform:translateY(8px)}30%{opacity:1}100%{opacity:0;transform:translateY(-9px)}}
@media(max-width:640px){.orders45{flex-wrap:wrap;gap:4px}.orders45 button{padding:7px;font-size:11px}header b{font-size:12px}.seastatus45 strong{font-size:13px}}
@media(prefers-reduced-motion:reduce){.waves45,.vessel45{animation:none}.salvo45{animation:none;opacity:0}}
</style>