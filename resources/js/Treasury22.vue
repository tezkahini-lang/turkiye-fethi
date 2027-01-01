<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Anchor, BadgeCheck, Castle, Check, ChevronDown, Coins, Crown, Flame, Flag,
  Gift, LockKeyhole, Map, Mountain, ScrollText, Swords, TreePine, Trophy, Wheat } from 'lucide-vue-next'
import {victoryGoals47} from './game/victory47'
import Expedition21 from './Expedition21.vue'
import Stronghold from './Stronghold.vue'
import FieldUnit from './FieldUnit.vue'
import { playSfx } from './game/fx'
import { L, translateText } from './game/i18n'

const p=defineProps<{state:any,now:number,ready:boolean,scoutTarget?:string,scoutAvailable?:boolean,scoutLeft?:number,scoutReason?:string,scoutQuota?:number}>()
const emit=defineEmits<{victory:[type:number],open:[],scout:[],claim:[],start:[route:number],collect:[],equipTheme:[theme:string]}>()
const uid=useId()
const paint=(key:string)=>'url(#'+uid+key+')'
const tab=ref(0),series=ref(false),expanded=ref(-1),preview=ref(-1)
const rewards=ref<number[]>([]),opened=ref(0)
const remaining=computed(()=>Math.max(0,Math.ceil((p.state.scout-p.now)/1000)))
const scoutReady=computed(()=>!!p.state.scout&&!remaining.value)
const canScout=computed(()=>p.state.scout?scoutReady.value:(p.scoutAvailable!==false&&p.state.bag[1]>=25))
const returning=computed(()=>!!p.state.expedition.end&&p.now>=p.state.expedition.end)
const delay=(sec:number)=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
const chainDay=computed(()=>(Math.max(1,p.state.chain)-1)%7+1)
const tasks=computed(()=>[
 {icon:Wheat,title:L('Üretim','Production'),help:L('Kalende otomatik üretim işlensin veya bir bina yükselt.','Let your castle produce resources or upgrade a building.')},
 {icon:Map,title:L('Keşif','Scout'),help:L('Komşu ilçeye izci gönderip sandığı al.','Send a scout to a neighboring district and collect the chest.')},
 {icon:Swords,title:L('Fetih','Conquest'),help:L('Haritada bir komşu ilçeyi kuşatıp kazan.','Besiege and conquer a neighboring district on the map.')}
])
const resources=[Coins,Wheat,TreePine,Mountain]
const sections=computed(()=>[
 {icon:ScrollText,title:L('Günlük','Daily'),alert:p.ready||scoutReady.value},
 {icon:Flag,title:L('Sefer','Expedition'),alert:returning.value},
 {icon:Trophy,title:L('Zaferler','Victories'),alert:victoryGoals47(p.state).some(g=>g.score>=g.max)}
])
const goals=computed(()=>victoryGoals47(p.state).map((g,i)=>({...g,icon:[Swords,Castle,Flag][i]})))
const styles=computed(()=>[
 {theme:'classic',name:L('Hisar','Fortress'),icon:Castle,count:1},
 {theme:'voyager',name:L('Denizci','Voyager'),icon:Anchor,count:3},
 {theme:'palace',name:L('Saray','Palace'),icon:Crown,count:6}
])
const maxUnlocked=computed(()=>p.state.owned.length>=6?2:p.state.owned.length>=3?1:0)
const equipped=computed(()=>{
 const saved=p.state.castleTheme
 const idx=styles.value.findIndex(st=>st.theme===saved)
 if(idx>=0&&idx<=maxUnlocked.value)return idx
 return maxUnlocked.value
})
const skin=computed(()=>styles.value[preview.value<0?equipped.value:preview.value])
function pickTheme(i:number){
 preview.value=i
 if(i<=maxUnlocked.value){
  emit('equipTheme',styles.value[i].theme)
  playSfx('select')
 }else{
  playSfx('click')
 }
}
function chest(){
 if(!p.state.chests)return
 const before:number[]=p.state.bag.slice()
 emit('open')
 const diff=before.map((v,i)=>p.state.bag[i]-v)
 if(diff.some(v=>v>0)){rewards.value=diff;opened.value++}
}
function select(i:number){tab.value=i;expanded.value=-1;playSfx('select')}
function toggle(i:number){expanded.value=expanded.value===i?-1:i;playSfx('click')}
</script>
<template>
<div class="treasury22">
  <div class="t-left">
    <div class="headline">
      <h2>{{L('Sandık','Chest')}}</h2>
      <button class="streak" :aria-expanded="series" @click="series=!series"><Flame :size="15" fill="#eb703f"/>{{state.chain}} {{L('gün','days')}} <ChevronDown :size="14"/></button>
    </div>
    <div v-if="series" class="calendar">
      <div class="days"><i v-for="n in 7" :key="n" :class="{passed:n<=chainDay}">
        <Gift v-if="n===7" :size="14"/><Check v-else-if="n<chainDay" :size="13"/><template v-else>{{n}}</template>
      </i></div>
      <small>{{L('7. gün +1 ekstra sandık','Day 7 grants +1 bonus chest')}}</small>
    </div>
    <button class="vault" :aria-label="state.chests?L('Sandık aç × ','Open chest × ')+state.chests:L('Sandık kalmadı','No chests left')" :disabled="!state.chests" @click="chest">
    <svg viewBox="0 0 360 188" aria-hidden="true">
      <defs>
        <radialGradient :id="uid+'sky'" cy=".7" r=".75">
          <stop stop-color="#ba7144"/><stop offset=".42" stop-color="#67354a"/><stop offset=".83" stop-color="#2e213b"/><stop offset="1" stop-color="#161e35"/>
        </radialGradient>
        <linearGradient :id="uid+'brass'" x2=".1" y2="1">
          <stop stop-color="#fff6c8"/><stop offset=".27" stop-color="#ffce68"/><stop offset=".6" stop-color="#b96c2e"/><stop offset=".85" stop-color="#ffcd6a"/><stop offset="1" stop-color="#d08136"/>
        </linearGradient>
        <linearGradient :id="uid+'wood'" x2="0" y2="1">
          <stop stop-color="#cc684a"/><stop offset=".38" stop-color="#892d30"/><stop offset="1" stop-color="#492033"/>
        </linearGradient>
        <radialGradient :id="uid+'fire'"><stop stop-color="#fffbd3"/><stop offset=".32" stop-color="#ffd255" stop-opacity=".81"/><stop offset="1" stop-color="#ff9c28" stop-opacity="0"/></radialGradient>
        <pattern :id="uid+'star'" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M12 0l4 8 8 4-8 4-4 8-4-8-8-4 8-4z M4 4h16v16H4z" fill="none" stroke="#db9354" stroke-width=".85"/>
        </pattern>
        <g :id="uid+'lamp'">
          <circle r="29" :fill="paint('fire')" opacity=".45"/>
          <path d="M0-10V-70" stroke="#e7b357" stroke-dasharray="3 2"/>
          <path d="M0-19L9-8H-9ZM-9 7H9L0 19Z" :fill="paint('brass')" stroke="#392330"/>
          <path d="M-6-8H6L8 7H-8Z" fill="#ffeb97" stroke="#ffad40" stroke-width="2"/>
          <path d="M0-6L4 0 0 6-4 0Z" fill="#fffcd9"/>
        </g>
        <g :id="uid+'coin'">
          <ellipse rx="10" ry="4" cy="2" fill="#c87f29" stroke="#54281a"/>
          <ellipse rx="10" ry="3.5" fill="#f7bc4a" stroke="#ffe99d"/>
          <path d="M-6 0Q0-3 6 0Q0 3-6 0Z" fill="#c5882c"/>
        </g>
        <g :id="uid+'rosette'">
          <path d="M0-12L4-6 11-8 8-2 13 3 6 5 6 12 0 8-6 12-6 5-13 3-8-2-11-8-4-6Z" :fill="paint('brass')" stroke="#6e3526"/>
          <circle r="5" fill="#086064" stroke="#fff2a5"/><circle cx="-1" cy="-2" r="1.7" fill="#b0ffe2"/>
        </g>
      </defs>
      <rect width="360" height="188" :fill="paint('sky')"/>
      <path d="M0 0H360V188H0Z" :fill="paint('star')" opacity=".15"/>
      <path d="M54 148V91Q60 49 131 27Q164 18 180 5Q196 18 229 27Q300 49 306 91V148Z" :fill="paint('sky')" stroke="#b57948" stroke-width="5"/>
      <path d="M62 142V91Q68 55 132 34Q167 22 180 14Q193 22 228 34Q292 55 298 91V142" stroke="#ffdf93" stroke-width="1.5" fill="none"/>
      <path d="M0 0H49L9 117 37 158H0ZM360 0H311L351 117 323 158H360Z" fill="#541e38"/>
      <path d="M0 47L37 0M0 96L46 0M360 47L323 0M360 96L314 0" stroke="#e67753" opacity=".52" stroke-width="4"/>
      <use :href="'#'+uid+'lamp'" x="40" y="57"/><use :href="'#'+uid+'lamp'" x="320" y="57"/>
      <g transform="translate(180 92)" fill="#ffca6a" opacity=".18">
        <path v-for="n in 16" :key="n" d="M0 0L-9-68 9-68Z" :transform="'rotate('+22.5*n+')'"/>
      </g>
      <circle cx="180" cy="90" r="78" :fill="paint('fire')"/>
      <ellipse cx="180" cy="159" rx="216" ry="43" fill="#1b182c"/>
      <ellipse cx="180" cy="146" rx="146" ry="21" fill="#6c2840" stroke="#da9955" stroke-width="3"/>
      <ellipse cx="180" cy="144" rx="132" ry="16" :fill="paint('star')" opacity=".7"/>
      <g v-for="(pot,i) in [[85,131],[273,140],[64,146],[304,144],[108,147],[247,148]]" :key="i">
        <use v-for="n in (i%3+2)" :key="n" :href="'#'+uid+'coin'" :x="pot[0]+n%2*1.8" :y="pot[1]-n*4"/>
      </g>
      <ellipse cx="180" cy="139" rx="81" ry="11" fill="#2a101d"/>
      <g :key="opened" :class="{reveal:opened>0}">
        <g class="lid" stroke-linejoin="round">
          <path d="M110 90Q108 46 130 44H230Q252 46 250 90Z" :fill="paint('wood')" :stroke="paint('brass')" stroke-width="6"/>
          <path d="M119 55H241M113 70H247M111 81H249" stroke="#491824" stroke-width="2.6"/>
          <path d="M140 44Q132 57 132 88M220 44Q228 57 228 88" :stroke="paint('brass')" stroke-width="12"/>
          <path d="M140 46Q132 57 132 85M220 46Q228 57 228 85" stroke="#774229" stroke-width="4" stroke-dasharray="3 7"/>
          <path d="M152 53H208M151 77H209" stroke="#da8448" stroke-width="2"/>
          <use :href="'#'+uid+'rosette'" x="180" y="64"/>
        </g>
        <g class="burst" opacity="0">
          <ellipse cx="180" cy="79" rx="90" ry="42" :fill="paint('fire')"/>
          <use v-for="n in 7" :key="n" :href="'#'+uid+'coin'" :transform="'translate('+(100+20*n)+' '+(78-n%3*13)+') rotate('+35*n+')'"/>
        </g>
        <path d="M112 88H248L241 136H119Z" :fill="paint('wood')" :stroke="paint('brass')" stroke-width="6" stroke-linejoin="round"/>
        <path d="M117 109H243M118 124H242" stroke="#491824" stroke-width="3"/>
        <path d="M132 90L136 137M228 90L224 137" :stroke="paint('brass')" stroke-width="11"/>
        <path d="M112 91H248M119 133H241" stroke="#fff2b3" stroke-width="2"/>
        <use :href="'#'+uid+'rosette'" transform="translate(151 113) scale(.57)"/>
        <use :href="'#'+uid+'rosette'" transform="translate(209 113) scale(.57)"/>
        <path d="M162 85L180 76 198 85V111L180 127 162 111Z" :fill="paint('brass')" stroke="#683c2b" stroke-width="3"/>
        <path d="M167 89L180 82 193 89V108L180 120 167 108Z" fill="#175555" stroke="#fff1ad" stroke-width="2"/>
        <path d="M185 96A5 5 0 1 0 177 100L175 110H185L183 100Z" fill="#ffe19a"/>
      </g>
      <g fill="#ffed9b" class="stars">
        <path v-for="(star,i) in [[97,78],[259,69],[123,34],[216,26],[282,101],[86,98],[119,58],[228,86]]" :key="i" d="M0-9L2-2 8 0 2 2 0 9-2 2-8 0-2-2Z" :transform="'translate('+star.join(' ')+') scale('+(i%3===0?1:.6)+')'"/>
      </g>
    </svg>
    <span class="vault-label"><Gift :size="19"/> {{state.chests?L('Sandık aç','Open Chest'):L('Sandık yok','No Chests')}} <b v-if="state.chests">×{{state.chests}}</b></span>
  </button>
  <div class="loot" v-if="rewards.length" :key="opened" role="status">
    <span v-for="(n,i) in rewards" :key="i"><component :is="resources[i]" :size="15"/>+{{n}}</span>
  </div>
  </div>
  <div class="t-right">
  <div class="selectors">
    <button v-for="(item,i) in sections" :key="i" :aria-pressed="tab===i" @click="select(i)">
      <component :is="item.icon" :size="19"/>{{item.title}}<i v-if="item.alert"/>
    </button>
  </div>
  <template v-if="tab===0">
    <button class="scout" :disabled="!canScout" @click="emit('scout')">
      <svg viewBox="0 0 334 99" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
        <defs>
          <linearGradient :id="uid+'sierra'" x2="1" y2="0"><stop stop-color="#447585"/><stop offset=".5" stop-color="#1b423f"/><stop offset="1" stop-color="#132b3c"/></linearGradient>
        </defs>
        <rect width="334" height="99" :fill="paint('sierra')"/>
        <circle cx="45" cy="31" r="21" fill="#fdd88e"/>
        <path d="M0 61L21 31 41 48 79 14 121 62 150 28 250 90H0Z" fill="#27535a"/>
        <path d="M54 36L79 14 100 38 82 29 78 32 72 28Z" fill="#e7dcc2"/>
        <path d="M0 64Q78 36 116 59T334 56V99H0Z" fill="#14323a"/>
        <g v-for="x in [5,16,26,84,99,109,315,330]" :key="x"><path d="M0 0L-11-4-6-17H-9L0-43 9-17H6L11-4Z" :transform="'translate('+x+' '+(83-x%8)+')'" fill="#082631"/></g>
        <path d="M0 92L57 77 139 95H334V99H0Z" fill="#15222b"/>
        <g transform="translate(56 82) scale(.87)">
          <FieldUnit :kind="2" :id="2" :travel="0" :moving="false" :strike="false" :hit="false" :fallen="false" :progress="0"/>
        </g>
      </svg>
      <span class="scoutLabel">
        <strong>{{scoutAvailable===false && !state.scout ? L('İzci beklemede','Scout on Standby') : (scoutTarget ? scoutTarget + L(' Keşfi',' Scout') : L('Komşu İlçe Keşfi','Neighboring District Scout'))}}</strong>
        <span v-if="remaining"><Flag :size="15"/> {{L('Dönüş','Return')}} {{delay(remaining)}}</span>
        <span v-else-if="scoutReady" class="collectible"><Gift :size="15"/> {{L('Keşif ödülünü al','Claim Scout Reward')}}</span>
        <template v-else-if="scoutAvailable===false">
          <span>{{translateText(scoutReason || '')}}</span>
        </template>
        <template v-else>
          <span><Wheat :size="14"/>25 · {{L('90 sn · Bugün ','90s · Today ')}}{{scoutLeft ?? 1}}/{{scoutQuota ?? 1}} {{L('hak','left')}}</span>
          <b>{{canScout?L('İzci gönder','Send Scout'):(25-state.bag[1])+L(' erzak eksik',' rations short')}}</b>
        </template>
      </span>
      <i v-if="remaining" :style="{width:(1-remaining/90)*100+'%'}"/>
    </button>
    <div class="sheet">
      <div class="head"><h3>{{L('Günün fermanı','Daily Decree')}}</h3><b>{{state.daily.filter(Boolean).length}} / 3</b></div>
      <div class="tasks">
        <button v-for="(item,i) in tasks" :key="i" :class="{done:state.daily[i]}" :aria-expanded="expanded===i" @click="toggle(i)">
          <component :is="item.icon" :size="25"/>{{item.title}}<BadgeCheck v-if="state.daily[i]" class="tick" :size="18"/>
        </button>
      </div>
      <p v-if="expanded>=0&&expanded<3">{{tasks[expanded].help}}</p>
      <button class="take" @click="emit('claim')" :disabled="!ready">
        <Gift :size="19"/>{{state.claimed?L('Bugün alındı','Claimed Today'):L('Ödülü al · ','Claim Reward · ')+(chainDay===7?3:2)+L(' sandık',' chests')}}
      </button>
    </div>
  </template>
  <Expedition21 v-else-if="tab===1" :expedition="state.expedition" :now="now" :food="state.bag[1]" @start="emit('start',$event)" @collect="emit('collect')"/>
  <template v-else>
    <div class="zafer-grid">
      <div class="zafer-goals">
        <button v-for="(goal,i) in goals" :key="i" class="progress" :class="{collectibleGoal:goal.score>=goal.max}" :aria-expanded="expanded===i" @click="goal.score>=goal.max?emit('victory',i):toggle(i)">
          <span class="badge"><component :is="goal.icon" :size="20"/></span>
          <span class="meter">
            <strong>{{translateText(goal.name)}}</strong>
            <span class="victory-meter"><i :style="{width:Math.min(100,goal.score/goal.max*100)+'%'}"/></span>
            <small v-if="expanded===i">{{translateText(goal.hint)}}</small>
          </span>
          <span class="prize"><Gift :size="15"/>+{{goal.amount}}<small>{{goal.score>=goal.max?L('Ödülü al','Claim'):Math.min(goal.score,goal.max)+'/'+goal.max}}</small></span>
        </button>
      </div>
      <div class="sheet zafer-banner">
        <div class="head"><h3>{{L('Kale Görünümü','Castle Appearance')}}</h3><b>{{state.owned.length}} {{L('kale','castles')}}</b></div>
        <svg class="model" viewBox="0 0 334 127" aria-hidden="true">
          <rect width="334" height="127" :fill="['#356460','#294e63','#5b355b'][styles.indexOf(skin)]"/>
          <circle cx="121" cy="56" r="34" fill="#ffe6a3"/>
          <path d="M0 85L63 41 149 85 226 29 303 68 334 41V127H0Z" fill="#243546"/>
          <path d="M0 96L70 72 196 89 274 76 334 98V127H0Z" fill="#0a2832"/>
          <Stronghold transform="translate(167 113) scale(.33)" :theme="skin.theme" :health="1" :left="true" :right="true" :level="state.levels.keep"/>
        </svg>
        <div class="tasks">
          <button v-for="(style,i) in styles" :key="i" :aria-pressed="skin.theme===style.theme" :class="{done:i===equipped}" @click="pickTheme(i)">
            <component :is="style.icon" :size="17"/>{{style.name}}
            <LockKeyhole class="tick" v-if="i>maxUnlocked" :size="13"/><BadgeCheck class="tick" v-if="i===equipped" :size="14"/>
          </button>
        </div>
        <small>{{skin.count>state.owned.length?L((skin.count-state.owned.length)+' ilçe daha fethet.','Conquer '+(skin.count-state.owned.length)+' more districts.'):skin===styles[equipped]?L('Kuşanıldı ✓','Equipped ✓'):L('Açıldı ✓','Unlocked ✓')}}</small>
      </div>
    </div>
  </template>
  </div>
</div>
</template>
<style scoped>
.treasury22{display:grid;grid-template-columns:minmax(175px,33%) 1fr;gap:9px;align-items:start;padding:0;--gold:#ffdb91;--mint:#a1f2cd;--frame:#83613e}
.t-left,.t-right{display:flex;flex-direction:column;gap:5px;min-width:0}
.zafer-grid{display:grid;grid-template-columns:1fr 1.05fr;gap:7px;align-items:stretch}
.zafer-goals .collectibleGoal{border-color:#ffc775;background:#35534c}.victory-meter{display:block!important;height:5px;background:#ffffff1f;border-radius:4px;overflow:hidden}.victory-meter i{display:block!important;flex:none!important;height:5px;background:#efc372}.zafer-goals{display:flex;flex-direction:column;gap:6px;justify-content:space-between}
.zafer-goals .progress{margin-top:0;padding:8px;gap:8px;flex:1}
.zafer-goals .badge{width:34px;height:40px}
.zafer-goals .meter strong{font-size:13.5px}
.zafer-goals .prize{font-size:12.5px}
.zafer-banner{margin-top:0 !important;padding:8px !important;display:flex;flex-direction:column;justify-content:space-between;gap:4px}
.zafer-banner h3{margin:0;font-size:13.5px}
.zafer-banner .model{margin-top:2px;max-height:68px;object-fit:cover}
.zafer-banner .tasks{margin:2px 0;gap:4px}
.zafer-banner .tasks button{padding:4px 2px;font-size:11px;min-height:36px}
.zafer-banner small{font-size:11px}
@media(max-width:580px){.treasury22,.zafer-grid{grid-template-columns:1fr}}
.headline,.head,.days,.loot{display:flex;align-items:center;justify-content:space-between;gap:6px}
.streak{background:transparent;border:0;color:var(--gold);font-size:14px;padding:4px}
.calendar{padding:12px 4px;text-align:center}
.days{padding:0 3% 8px}
.days i{border:1px solid #677673;display:grid;place-items:center;font:700 14px system-ui;color:#c2d8cf;width:30px;height:30px;border-radius:50%;background:#0a2d37}
.days .passed{background:linear-gradient(#ffe9aa,#cf843b);color:#56260e;border-color:#ffdb88}
.vault,.scout{display:block;position:relative;padding:0;overflow:hidden;width:100%;border:1px solid #ae8346;border-radius:19px}
.vault{background:#161d2e;box-shadow:0 5px 12px #01091763}
.vault svg,.scout>svg,.model{display:block;width:100%}
.vault-label,.take,.scoutLabel b,.collectible{color:#401d0a;background:linear-gradient(#ffedaf,#ffc05c 70%,#ed9c43);border:1px solid #fff3ba;box-shadow:0 3px #8b4f1b,0 6px 12px #110c1a60,inset 0 0 0 3px #ffefd044}
.vault-label{position:relative;max-width:268px;width:72%;margin:-11% auto 13px;min-height:44px;border-radius:13px;display:flex;justify-content:center;gap:8px;font:bold 18px Georgia,serif}
.vault-label svg{width:19px}
.vault-label b{padding:2px 9px;background:#6c3124;color:#ffdc8e;border-radius:12px;font:700 15px system-ui}
.vault:disabled{opacity:1}.scout:disabled{opacity:.8;cursor:default}.scout:disabled strong{color:#d5c697}
.vault:disabled .vault-label{background:#31223b;color:#f9d899;border-color:#a56d49;box-shadow:0 2px 4px #0003}
.vault:disabled>svg{filter:saturate(.68)}
.loot{padding:10px 3px;color:var(--gold);font-weight:700}
.loot span{display:flex;gap:4px}
.selectors,.tasks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--gap-xs);margin:calc(10px * var(--ui-scale)) 0}
.selectors button,.tasks button{padding:var(--btn-py) 2px;position:relative;font-size:var(--fs-sm);gap:5px}
.selectors button{color:#a7c7c1;background:#0c2530;border:1px solid #34514f;min-height:var(--btn-h-lg)}
.selectors button[aria-pressed=true]{background:linear-gradient(#296359,#16463f);color:#ffe3a2;border-color:#c19757;box-shadow:inset 0 -2px #cfa356}
.selectors i{position:absolute;top:3px;right:4px;background:#ff8246;width:9px;height:9px;border-radius:50%;box-shadow:0 0 5px #f49438}
.scout{min-height:99px;background:#152c38;border-color:#557778;text-align:left}
.scout>svg{height:100%;position:absolute;top:0;left:0}
.scoutLabel{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:9px 5px 10px;margin-left:max(35%,110px);color:#fff4d4;text-shadow:0 1px 3px #0b1520}
.scoutLabel strong,.meter strong{font:bold 18px Georgia,serif}
.scoutLabel>span{font-size:14px}
.scoutLabel b,.collectible{display:flex;justify-content:center;text-shadow:none;padding:5px 16px;border-radius:10px}
.scout>i{position:absolute;left:0;bottom:0;height:5px;background:var(--mint)}
.sheet,.progress{padding:12px;margin-top:11px;background:linear-gradient(135deg,#22454c,#0a2230);border-radius:16px;border:1px solid #465d61}
.head b{color:var(--gold);font-size:14px}
.tasks button{flex-direction:column;gap:3px;background:#102832;color:#d0e2dc}
.tasks .done{background:#135047;color:var(--mint);border-color:#459579}
.tasks button[aria-pressed=true],.tasks button[aria-expanded=true]{border-color:#efc072;color:var(--gold)}
.tick{position:absolute;top:4px;right:5px}
.take{width:100%;margin-bottom:3px}
.take:disabled{opacity:1;color:#adc2bb;background:#1f3940;box-shadow:none;border-color:#345861}
.progress{width:100%;gap:14px;text-align:left}
.progress+.progress{background:linear-gradient(135deg,#3d3444,#1a2639)}
.badge{width:47px;height:55px;flex:none;justify-content:center;clip-path:polygon(50% 0,100% 13%,92% 77%,50% 100%,8% 77%,0 13%);background:linear-gradient(125deg,#912f42,#6d1a35);color:var(--gold)}
.progress+.progress .badge{background:linear-gradient(135deg,#68539d,#353454)}
.meter{flex:1;display:grid;gap:8px}
.meter strong{font-size:17px}
.meter>span{gap:4px;width:100%}
.meter i{flex:1;height:7px;border-radius:3px;background:#081a24}
.meter .earned{background:linear-gradient(#ffe8a4,#db9648)}
.prize{color:var(--gold);font-size:15px;display:grid;grid-template-columns:auto auto;gap:4px}
.prize small{grid-column:1/-1;text-align:center}
.model{margin-top:10px;border-radius:9px}
.treasury22 p,.treasury22 small{font-size:14px;line-height:1.35;color:#c2d8d6}
@media(min-width:480px){
 .vault>svg{max-height:130px}
 .vault-label{margin-top:-38px;min-height:34px;font-size:15px}
 .scout>svg{width:350px;mask-image:linear-gradient(to right,#000 70%,transparent)}
}
@media(max-height:500px){
 .treasury22{padding:0}
 .headline h2{font-size:15px;margin:0}
 .vault>svg{max-height:92px}
 .vault-label{margin:-28px auto 6px;min-height:30px;font-size:13.5px}
 .selectors,.tasks{margin:6px 0;gap:4px}
 .selectors button{min-height:32px;padding:5px 2px;font-size:12px}
 .tasks button{padding:5px 2px;font-size:12px}
 .scout{min-height:72px}
 .scoutLabel{padding:6px 4px;gap:2px}
 .scoutLabel strong,.meter strong{font-size:14px}
 .sheet,.progress{padding:8px;margin-top:6px}
 .model{max-height:76px;margin-top:6px}
}
@media(max-width:352px){.selectors button{flex-direction:column}.progress{gap:7px}.meter strong{font-size:15px}.scoutLabel{margin-left:102px}}
@media(prefers-reduced-motion:no-preference){
 .reveal .lid{animation:lift22 1.3s ease-out}
 .reveal .burst{animation:burst22 1.3s ease-out}
 .loot{animation:loot22 .48s ease-out}
 .stars{animation:shine22 2.1s ease-in-out infinite alternate}
}
@keyframes lift22{0%,100%{transform:translateY(0)}18%,75%{transform:translateY(-22px)}}
@keyframes burst22{0%,10%{opacity:0}20%,50%{opacity:1}95%,100%{opacity:0;transform:translateY(-42px)}}
@keyframes loot22{from{opacity:0;transform:translateY(7px)}}
@keyframes shine22{to{opacity:.35}}
</style>
