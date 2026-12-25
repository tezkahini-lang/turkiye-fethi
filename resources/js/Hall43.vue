<script setup lang="ts">
import {ref,computed} from 'vue'
import {X,Coins,Gift,Lock,Check,Flag,Star,Swords} from 'lucide-vue-next'
import {banner,list43,star} from './game/banners43'
import {province} from './game/realm20'
import Crest43 from './Crest43.vue'

const p=defineProps<{s:any,progress:{id:number,have:number,ids:number[]}[],mission:string}>()
const emit=defineEmits<{close:[],equip:[id:number]}>()
const tab=ref(p.s.crowned.length?1:0)
const have=(id:number)=>p.s.crowned.includes(id)
const counts=computed(()=>new Map(p.progress.map(g=>[g.id,[g.have,g.ids.length]])))
const items=computed(()=>list43.filter(b=>!tab.value||have(b.id)).sort((a,b)=>Number(have(b.id))-Number(have(a.id))||(counts.value.get(b.id)?.[0]||0)-(counts.value.get(a.id)?.[0]||0)||a.id-b.id))
const selected=ref<number>(p.s.flag43||items.value[0].id)
const wins=computed(()=>p.s.master43[selected.value]||0)
const selectedOwned=computed(()=>have(selected.value))
const starCount=(id:number)=>star(p.s.master43[id]||0,have(id))
const b=computed(()=>banner(selected.value,wins.value,selectedOwned.value))
</script>
<template>
<div class="curtain43" @click.self="emit('close')">
 <article class="hall43" role="dialog" aria-label="Sancak odası">
  <div class="head"><h2><Flag :size="19"/> Sancak Odası <small>{{s.crowned.length}} / 81</small></h2>
   <button v-if="s.crowned.length" @click="tab=tab?0:1;selected=items[0].id">{{tab?'Tüm iller':'Sancaklarım'}}</button>
   <button aria-label="Sancak odasını kapat" @click="emit('close')"><X :size="17"/></button>
  </div>
  <div class="mission"><Swords :size="15"/>{{mission}}</div>
  <div class="body43">
   <div class="grid43">
    <button v-for="item in items" :key="item.id" :aria-label="province(item.id)" :class="{active:selected===item.id,off:!have(item.id)}" @click="selected=item.id">
     <svg viewBox="-46 -51 92 102"><Crest43 :id="item.id"/></svg>
     <b>{{province(item.id)}}</b>
     <span class="card-stars" :class="{lit:have(item.id)}">
       <Star v-for="n in 3" :key="n" :size="10" :fill="starCount(item.id)>=n?'currentColor':'none'"/>
     </span>
     <Check v-if="s.flag43===item.id" class="mark-ic" :size="14"/><Lock v-else-if="!have(item.id)" class="mark-ic" :size="12"/>
    </button>
   </div>
   <div class="detail">
    <div class="hero" :style="{background:'radial-gradient(ellipse at 14% 50%,'+b.color+',transparent 70%)'}">
     <svg viewBox="-46 -51 92 102"><Crest43 :id="b.id"/></svg>
     <div>
       <small>{{province(b.id)}}</small>
       <h3>{{b.title}}</h3>
       <div class="stars">
         <Star v-for="n in 3" :key="n" :size="15" :fill="starCount(b.id)>=n?'currentColor':'none'"/>
         <span>{{selectedOwned ? (starCount(b.id)>=3 ? 'Usta · 3/3 ★' : starCount(b.id) + '/3 ★ · ' + wins + '/6 zafer') : 'Fethedilmedi'}}</span>
       </div>
     </div>
    </div>
    <p>{{b.effect}}<br>{{b.extra}}</p>
    <div class="reward"><small>{{have(b.id)?'Alındı':'İlk fetih'}}</small><Coins :size="14"/> {{b.gold}} <Gift :size="14"/> {{b.chests}}</div>
    <small v-if="!have(b.id)">İli tamamla · {{counts.get(b.id)?.join(' / ')}} ilçe</small>
    <template v-else>
     <small>{{wins>=6?'Ustalık tamamlandı · Tüm yıldızlar dolu!':'Fetih yıldızı dolu! Sancağı kuşanıp 3 ve 6 zaferle 2. ve 3. yıldızı doldur (+2 puan & +1 sandık).'}}</small>
     <button class="equip" :disabled="s.flag43===b.id||!!s.march||!!s.war" @click="emit('equip',b.id)">{{s.flag43===b.id?'Kuşanıldı':s.march?'Ordu dönünce kuşan':'Sancağı kuşan'}}</button>
    </template>
   </div>
  </div>
 </article>
</div>
</template>
<style scoped>
.curtain43{position:fixed;inset:0;display:grid;place-items:center;z-index:92;padding:max(6px,var(--inset-top)) max(8px,var(--inset-right)) max(6px,var(--inset-bottom)) max(8px,var(--inset-left));background:#021016e8}
.hall43{display:flex;flex-direction:column;width:min(calc(960px * var(--ui-scale)),100%);height:min(calc(610px * var(--ui-scale)),calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 16px));border:1px solid #bf955c;border-radius:calc(16px * var(--ui-scale));background:linear-gradient(135deg,#173940,#081a29);overflow:hidden;color:#fff0d3;font:var(--fs-md)/1.35 var(--font-ui)}
.head,.head h2,.mission,.hero,.stars,.reward{display:flex;align-items:center;gap:var(--gap-sm)}
.head{padding:8px 12px}.head h2{flex:1;font:bold var(--fs-lg) var(--font-display);margin:0;color:#ffdf9a}
.hall43 small{color:#a9d2cf;font:var(--fs-xs)/1.3 var(--font-ui)}
.hall43 button{background:#1b3b47;color:#fff1cd;border:1px solid #39606c;border-radius:var(--btn-r);padding:var(--btn-py);min-height:var(--btn-h-sm);cursor:pointer;display:flex;align-items:center;justify-content:center;font:bold var(--fs-xs) var(--font-ui)}
.mission{padding:6px 13px;background:#061a25;color:#ffcf81;font-size:12px}
.body43{display:grid;grid-template-columns:1.35fr 1fr;gap:10px;min-height:0;flex:1;padding:10px}
.grid43,.detail{overflow-y:auto;overscroll-behavior:contain;min-height:0}
.grid43{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));align-content:start;gap:6px}
.grid43 button{position:relative;flex-direction:column;padding:6px 2px;min-width:0;gap:2px;background:linear-gradient(#245458,#102630)}
.grid43 button>svg:first-child{height:clamp(42px,14vh,78px)}
.grid43 .mark-ic{position:absolute;right:4px;top:5px;color:#99e6bd}
.grid43 b{font-size:11px;max-width:100%;overflow-wrap:anywhere}
.card-stars{display:inline-flex;align-items:center;gap:2px;color:#667f86}
.card-stars.lit{color:#ffd86b}
.grid43 .off{background:#102838;color:#a3bbbe}.off svg:first-child{opacity:.62}
.grid43 .active{border-color:#ffd277;box-shadow:inset 0 0 15px #e7b95845}
.detail{padding:9px;background:#091c27;border:1px solid #426069;border-radius:12px}
.hero{border-radius:8px;padding:3px}.hero>svg{height:clamp(46px,17vh,122px);flex:none}
.hero h3{font:bold clamp(15px,2.4vw,25px) Georgia;margin:1px 0;color:#fff1c6}
.stars{color:#ffd86b;font-size:12px;font-weight:700}
.stars span{color:#ffeab0;font-size:11px}
.reward{color:#f5c46a;font-size:12px}
.detail p{font:bold 14px/1.5 system-ui;margin:7px 0;color:#c2f0d7}
.reward{border-block:1px solid #30505a;padding-block:5px;margin-bottom:5px}
.detail button.equip{width:100%;background:linear-gradient(#ffdf94,#d59549);color:#412717;margin-top:6px;border-color:#ffedbc;min-height:34px}
.detail button:disabled{background:#234b4a;border-color:#35726a;color:#a7dbb9}
@media(max-height:400px){.head{padding-block:4px}.body43{padding:6px}.detail{padding:6px}.detail p{font-size:12px;margin:4px}.hall43 small{font-size:11px}.hero>svg{height:49px}}
@media(orientation:portrait){.body43{grid-template-columns:1fr;grid-template-rows:1fr 1fr}.head h2{font-size:14px}.hero>svg{height:76px}}
</style>
