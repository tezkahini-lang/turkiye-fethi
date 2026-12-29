<script setup lang="ts">
import {computed,ref,useId,watch,onUnmounted} from 'vue'
import {Check,Clock3,Crosshair,Crown,Gift,Shield,Users,Swords} from 'lucide-vue-next'
import Stronghold from './Stronghold.vue'
import FieldUnit from './FieldUnit.vue'
import {canAnimate,playSfx} from './game/fx'
import {L,lang} from './game/i18n'

type Tactic='cannon'|'flank'|'charge'
type Raid={hp:number,max:number,next:number,contributors:number,claimed:boolean,personal:number,participated?:boolean,standing:{name:string,damage:number}[],ends:number,weak:Tactic,dayUsed?:number,dayLeft?:number,dayMax?:number,rewardChests?:number}
const props=defineProps<{d:any,now:number,busy:boolean}>()
const emit=defineEmits<{act:[op:string,x?:object]}>()
const raid=computed<Raid|undefined>(()=>props.d?.siege)
const uid=useId()
const paint=(id:string)=>'url(#'+uid+id+')'
const tactics=computed(()=>[
 {id:'cannon' as const,name:L('Şahi topu','Shahi Cannon'),kind:3,scale:1.05},
 {id:'charge' as const,name:L('Hücum','Charge'),kind:0,scale:1.28},
 {id:'flank' as const,name:L('Hilal','Crescent Flank'),kind:2,scale:.94},
])
const hp=computed(()=>Math.max(0,Math.min(1,(raid.value?.hp||0)/Math.max(1,raid.value?.max||1))))
const mine=computed(()=>!!raid.value&&(raid.value.personal>0||raid.value.participated===true))
const won=computed(()=>!!raid.value&&raid.value.hp<=0&&raid.value.contributors>=2)
const needsAlly=computed(()=>!!raid.value&&raid.value.hp<=0&&raid.value.contributors<2)
const cooldown=computed(()=>Math.max(0,Math.ceil(((raid.value?.next||0)-props.now)/1000)))
const remaining=computed(()=>{
 const mins=Math.max(0,Math.ceil(((raid.value?.ends||0)-props.now)/60000))
 if(!mins)return L('Sona erdi','Ended')
 const h=Math.floor(mins/60)
 if(lang.value==='en')return h>=24?Math.floor(h/24)+'d '+h%24+'h':h?h+'h '+mins%60+'m':mins+'m'
 return h>=24?Math.floor(h/24)+' g '+h%24+' sa':h?h+' sa '+mins%60+' dk':mins+' dk'
})
const board=computed(()=>(raid.value?.standing||[]).slice().sort((a,b)=>b.damage-a.damage))
const dayMax=computed(()=>raid.value?.dayMax||3)
const dayLeft=computed(()=>raid.value?.dayLeft ?? Math.max(0,dayMax.value-(raid.value?.dayUsed||0)))
const available=computed(()=>!!raid.value&&!props.busy&&!won.value&&!(needsAlly.value&&mine.value)&&raid.value.ends>props.now&&!cooldown.value&&dayLeft.value>0)
const choice=ref<Tactic>('cannon')
const p=ref(1)
const active=computed(()=>p.value<1)
const aim=computed(()=>active.value?choice.value:raid.value?.weak)
const spot=computed(()=>aim.value==='charge'?[495,229]:aim.value==='flank'?[390,215]:hp.value>.65?[416,146]:[494,134])
const arc=computed(()=>Math.min(1,Math.max(0,(p.value-.19)/.50)))
const debris=computed(()=>Math.max(0,(p.value-.69)/.31))
const sprint=computed(()=>Math.min(1,p.value/.66))
const running=computed(()=>active.value&&choice.value!=='cannon')
function flight(u:number){
 const x=139+(spot.value[0]-139)*u
 const y=278+(spot.value[1]-278)*u-4*u*(1-u)*91
 return 'translate('+x+' '+y+')'
}
function advancing(kind:number){
 return running.value&&kind===(choice.value==='flank'?2:0)
}
function armyPosition(kind:number,i:number){
 const t=advancing(kind)?sprint.value:0
 const x=[80,216,152,93][i]+(kind===2?132:294)*t
 const y=[277,279,300,319][i]-t*(kind===2?57:51)
 return 'translate('+x+' '+y+') scale('+[.89,.95,1.06,1.17][i]+')'
}
const pending=ref(false)
const damage=ref(0)
let frame=0
function strike(kind:Tactic){
 if(!available.value||active.value)return
 choice.value=kind
 pending.value=true
 emit('act','strike',{kind})
}
watch(()=>[raid.value?.personal,raid.value?.next,raid.value?.participated] as const,([score,next,joined],[prior,before,had])=>{
 if(!pending.value||score==null||prior==null||score<prior)return
 if(score===prior&&next===before&&had===joined)return
 pending.value=false
 damage.value=score-prior
 playSfx(choice.value==='cannon'?'cannon':'horn')
 if(!canAnimate())return
 const start=performance.now()
 let last=0,hit=false
 const step=(now:number)=>{
   if(now-last>33){
    last=now
    p.value=Math.min(1,(now-start)/1650)
    if(p.value>=.69&&!hit){hit=true;playSfx(won.value?'victory':'hit')}
   }
   if(p.value<1&&!document.hidden)frame=requestAnimationFrame(step)
   else p.value=1
 }
 cancelAnimationFrame(frame)
 p.value=0; frame=requestAnimationFrame(step)
})
watch(()=>props.busy,(v)=>{if(!v)pending.value=false},{flush:'post'})
onUnmounted(()=>cancelAnimationFrame(frame))
</script>

<template>
<div class="raid22" v-if="raid">
 <div class="headline">
  <div><small>{{L('HAFTALIK ORTAK KUŞATMA','WEEKLY CO-OP SIEGE')}}</small><h2>Kızılhisar</h2></div>
  <div class="timer"><Clock3 :size="15"/>{{ remaining }}</div>
 </div>
 <div class="stage">
  <svg viewBox="0 0 680 338" role="img" aria-label="Kızılhisar surlarına ilerleyen ittifak ordusu">
   <defs>
    <linearGradient :id="uid+'sky'" x2="0" y2="1"><stop stop-color="#251d42"/><stop offset=".48" stop-color="#753952"/><stop offset="1" stop-color="#ffa059"/></linearGradient>
    <radialGradient :id="uid+'halo'"><stop stop-color="#fffaca"/><stop offset=".48" stop-color="#ffbf64" stop-opacity=".67"/><stop offset="1" stop-color="#db483c" stop-opacity="0"/></radialGradient>
    <linearGradient :id="uid+'land'" x2="0" y2="1"><stop stop-color="#6a4640"/><stop offset="1" stop-color="#16172a"/></linearGradient>
    <g :id="uid+'pine'"><path d="M0 0V-11M0-60L-10-32H-5L-15-12H-8L-17-1H16L9-14H15L5-32H10Z" fill="#242036"/></g>
   </defs>
   <path d="M0 0H680V255H0Z" :fill="paint('sky')"/>
   <circle cx="159" cy="135" r="153" :fill="paint('halo')"/><circle cx="159" cy="135" r="56" fill="#ffdf97"/>
   <path d="M0 63H163L111 68H0M94 94H304L214 98H126Z" fill="#ffb796" opacity=".38"/>
   <path d="M0 172L89 142 119 170 205 126 253 147 302 82 346 126 376 114 490 175 604 134 680 70V238H0Z" fill="#77384c"/>
   <path d="M257 142L302 82 345 125 308 103 300 116 294 109ZM615 124L680 70V92L659 102 661 93Z" fill="#ee9868"/>
   <path d="M0 140L110 196 191 184 271 153 317 174 390 138 572 173 680 133V263H0Z" fill="#40253e"/>
   <path v-for="n in 5" :key="'bird'+n" :transform="'translate('+(160+n*21)+' '+(54+Math.sin(n)*14)+') scale('+(n%2?.9:.64)+')'" d="M-10-3Q-4-5 0 1Q5-5 11-4Q3-2 0 5Q-3-1-10-3" fill="#271929"/>
   <use v-for="n in 22" :key="n" :href="'#'+uid+'pine'" :transform="'translate('+(n*73%690)+' '+(223+n%3*14)+') scale('+(n%5*.16+.56)+')'"/>
   <path d="M0 213Q138 253 317 229L481 207 680 236V338H0Z" :fill="paint('land')"/>
   <path d="M121 338Q196 293 357 289Q558 280 476 238H514Q623 277 437 306L291 338Z" fill="#ce8755" opacity=".36"/>
   <g v-for="n in 3" :key="'tent'+n" :transform="'translate('+(n*69-28)+' '+(239-n*6)+') scale(.72)'">
    <path d="M0-62V-101" stroke="#d89d5a" stroke-width="4"/>
    <path d="M0-101Q16-108 45-99L34-91 45-78Q11-87 0-78" fill="#b42736" stroke="#ffce6b" stroke-width="2"/>
    <path d="M-51 0L-44-30 0-72 44-30 49 0Z" fill="#be7251" stroke="#402038" stroke-width="3"/>
    <path d="M-45-29L0-72 49-29H30L0-68-23-29Z" fill="#7e2437"/><path d="M-15 0L0-31 18 0Z" fill="#34172c"/>
   </g>
   <path d="M296 257L347 214 623 207 680 234V285L577 276 508 255 350 279Z" fill="#372439"/>
   <g :transform="'translate('+(494+Math.sin(debris*37)*(1-debris)*5)+' 252) scale(.72)'">
    <Stronghold theme="classic" :level="36" :health="won&&!active?1:Math.max(.04,hp)" :left="won||hp>.65" :right="won||hp>.32"/>
   </g>
   <g v-if="!won&&!active" :transform="'translate('+spot.join(' ')+')'" stroke="#ffee86" stroke-width="3" fill="none">
    <circle r="15" fill="#c82f19" fill-opacity=".48"/><path d="M0-25V-9M0 9V25M-25 0H-9M9 0H25"/><circle r="3" fill="#fffdd1"/>
   </g>
   <g v-for="(kind,i) in [1,2,0,3]" :key="'unit'+i" :transform="armyPosition(kind,i)">
    <FieldUnit :kind="kind" :id="i" :travel="sprint*310" :moving="advancing(kind)&&p<.66" :hit="false" :strike="active&&(kind===1||kind===(choice==='flank'?2:choice==='charge'?0:3))" :progress="p" :fallen="false"/>
   </g>
   <g v-if="active">
    <template v-if="choice==='cannon'&&arc>0&&arc<1">
     <g v-for="n in 5" :key="n" :transform="flight(Math.max(0,arc-.017*n))"><circle :r="9-n" fill="#ffbe61" :opacity="1-.16*n"/></g>
     <g :transform="flight(arc)"><circle r="8" fill="#281f2f" stroke="#ffdd90" stroke-width="3"/></g>
    </template>
    <g v-if="debris>0" :transform="'translate('+spot.join(' ')+')'">
     <g :opacity="1-debris">
      <circle :r="28+debris*101" :fill="paint('halo')"/>
      <circle :r="11+debris*62" stroke="#ffeda6" stroke-width="4" fill="none"/>
      <path v-for="n in 13" :key="n" :transform="'rotate('+(n*28)+') translate(0 '+(debris*(37+n*3))+')'" d="M0 0L4 15H-3Z" fill="#ffdb86"/>
     </g>
     <text v-if="damage>0" :y="-16-debris*63" font-size="37" font-weight="900" fill="#fff0aa" stroke="#501d28" paint-order="stroke" stroke-width="6" text-anchor="middle">−{{damage}}</text>
    </g>
   </g>
   <g v-if="won&&!active" transform="translate(337 110)">
    <path d="M-149-34H149L127 0 149 34H-149L-127 0Z" fill="#086253" stroke="#ebbb5b" stroke-width="4"/>
    <text y="11" fill="#fff4bb" text-anchor="middle" font-size="32" font-weight="900">{{L('FETHEDİLDİ','CONQUERED')}}</text>
   </g>
  </svg>
  <div class="life">
    <div class="label"><b><Shield :size="15"/> {{raid.hp.toLocaleString('tr-TR')}} / {{raid.max.toLocaleString('tr-TR')}}</b><b><Users :size="15"/> {{raid.contributors}} / 2+</b></div>
    <div class="track"><div :style="{width:hp*100+'%'}"></div></div>
  </div>
 </div>
 <div class="actionarea">
  <template v-if="won">
    <button v-if="mine" class="reward" :disabled="raid.claimed||busy" @click="emit('act','siegePrize')">
     <Check v-if="raid.claimed"/><Gift v-else/>{{raid.claimed?L('5 sandık alındı','5 Chests Claimed'):L('5 sandığı al','Claim 5 Chests')}}
    </button>
    <p v-else>{{L('Bu haftaki hisar düştü. Yeni kuşatmada ilk darbeyi sen vur!','This week’s fortress has fallen. Strike first in the next raid!')}}</p>
  </template>
  <p v-else-if="needsAlly&&mine">{{L('Sur düştü. Sancağı dikmek için bir ittifak üyesi daha saldırmalı.','Walls breached! One more alliance member must strike to claim victory.')}}</p>
  <template v-else>
    <div class="hint" aria-live="polite">
      <b v-if="needsAlly">{{L('Son darbeyi vur!','Deal the final blow!')}}</b>
      <b v-else-if="active"><Swords :size="16"/>{{L('Hücum!','Charge!')}}</b>
      <b v-else-if="dayLeft<=0"><Clock3 :size="15"/> {{L(`Günlük limit (${dayMax}/${dayMax})`,`Daily limit (${dayMax}/${dayMax})`)}}</b>
      <b v-else-if="cooldown"><Clock3 :size="17"/> {{Math.floor(cooldown/60)}}:{{String(cooldown%60).padStart(2,'0')}}</b>
      <b v-else>{{L('Emrini ver','Give your order')}}</b>
      <b><Gift :size="14"/>{{L(`Ödül: ${raid.rewardChests||5} Sandık`,`Reward: ${raid.rewardChests||5} Chests`)}} · {{L(`Atış ${dayLeft}/${dayMax}`,`Shots ${dayLeft}/${dayMax}`)}}</b>
      <b><Crosshair :size="15"/>{{L('Zayıf ×2','Weak ×2')}}</b>
    </div>
    <div class="tactics">
     <button v-for="t in tactics" :key="t.id" :aria-label="t.name+(t.id===raid.weak?L(' çift hasar',' double damage'):'')" :class="{weak:t.id===raid.weak}" :disabled="!available||active" @click="strike(t.id)">
       <svg viewBox="0 0 135 90" aria-hidden="true">
        <circle cx="67" cy="51" r="35" :fill="t.id===raid.weak?'#ffdb88':'#6d9096'" opacity=".65"/>
        <path d="M0 64L29 45 66 66 105 45 135 61V90H0Z" fill="#151d32" opacity=".54"/>
        <g :transform="'translate(68 80) scale('+t.scale+')'"><FieldUnit :kind="t.kind" :id="t.kind+4" :moving="false" :travel="0" :hit="false" :strike="false" :progress="0" :fallen="false"/></g>
       </svg>
       <strong v-if="t.id===raid.weak">×2</strong>
       <b>{{ t.name }}</b>
     </button>
    </div>
    <p>{{L('Her dakika bir saldırı. En az iki komutanla fethet, katılan herkes 5 sandık kazansın.','One strike per minute. Conquer with at least two allies so everyone earns 5 war chests.')}}</p>
  </template>
 </div>
 <div class="scoreboard">
  <div class="label"><b><Swords :size="16"/> {{L('Hasar sırası','Damage Ranking')}}</b><b>{{L('Sen','You')}} · {{raid.personal.toLocaleString(lang==='en'?'en-US':'tr-TR')}}</b></div>
  <div v-for="(x,i) in board" :key="i" class="ranking">
   <Crown v-if="!i" color="#ffd779" :size="18"/><small v-else>{{i+1}}</small>
   <div class="entry"><div class="fill" :style="{width:100*x.damage/Math.max(1,board[0].damage)+'%'}"></div>
    <b>{{x.name}}</b><em>{{x.damage.toLocaleString(lang==='en'?'en-US':'tr-TR')}}</em></div>
  </div>
  <p v-if="!board.length">{{L('İlk saldırı sancağı senin olabilir.','Be the first to strike the fortress.')}}</p>
 </div>
</div>
</template>

<style scoped>
.raid22{color:#ffefce;line-height:1.25;min-width:0}
.headline,.label,.hint,.entry,.label b,.hint b,.timer,.ranking{display:flex;align-items:center;gap:5px}
.headline,.label,.hint,.entry{justify-content:space-between}
.headline{margin:2px 0 5px}
.headline small{font-weight:800;color:#f5bb65;letter-spacing:.12em;font-size:10px}
.headline h2{margin:0;font:700 17px Georgia,serif}
.timer{padding:3px 7px;background:#142e36;border:1px solid #486461;border-radius:8px;font-size:11px}
.stage{border:1px solid #96704b;border-radius:11px;overflow:hidden;background:#201f30}
.stage>svg{display:block;width:100%;max-height:142px;object-fit:cover}
.life,.scoreboard{padding:5px 8px}
.label,.hint{font-size:11px}
.label b:last-child,.hint b:last-child{color:#ffd077}
.track{height:6px;margin-top:4px;background:#0d1620;border-radius:4px;overflow:hidden}
.track div{height:100%;background:linear-gradient(90deg,#ca413b,#ffad66)}
.actionarea{padding:5px 0}
.tactics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:5px 0}
.tactics button{position:relative;display:block;padding:0;border-radius:9px;overflow:hidden;background:linear-gradient(#225764,#142835);border:1px solid #557879;min-height:0}
.tactics button:disabled{opacity:.8}
.tactics svg{display:block;width:100%;max-height:46px}
.tactics b{display:block;padding:4px 0;background:#122c34;font-size:11px}
.tactics .weak,.reward{border:1px solid #f6c66a;background:linear-gradient(#bb5035,#4f2129)}
.weak b,.reward{background:linear-gradient(#ffdf9e,#d39641);color:#391e0b}
.weak strong{position:absolute;top:2px;right:2px;padding:1px 4px;border-radius:5px;color:#45210d;background:#ffe19d;font-size:10px}
.raid22 p{font-size:10.5px;line-height:1.25;color:#c1d9d7;margin:3px 0}
.reward{justify-content:center;width:100%;min-height:34px;font-weight:bold;font-size:12px}
.scoreboard{background:#102d35;border-radius:9px;border:1px solid #33555b}
.ranking{margin-top:4px}.ranking small{width:16px;text-align:center;font-size:11px}
.entry{position:relative;isolation:isolate;min-width:0;flex:1;border-radius:5px;padding:3px 6px;overflow:hidden;font-size:11px}
.entry b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.entry em{font-style:normal;font-weight:bold}
.fill{position:absolute;inset:0 auto 0 0;z-index:-1;background:linear-gradient(90deg,#205357,#206958)}
@media(max-height:460px){.stage>svg{max-height:108px}.tactics svg{max-height:36px}.raid22 p{display:none}}
@media(prefers-reduced-motion:no-preference){.track div,.fill{transition:width .35s}}
</style>