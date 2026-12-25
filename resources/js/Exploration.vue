<script setup lang="ts">
import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import L from 'leaflet'
import {Moon,Sun,Sunset,Flag,Gem,Globe,MapPin,X,Eye,EyeOff,Compass,Gift} from 'lucide-vue-next'
import {daylight} from './game/daylight'
import {playSfx} from './game/fx'
type Journey={origin:number,destination:number,sent:number}
type Option=Partial<Journey>&{destination:number,code:string,name:string,deadline:number,seconds:number,km:number,cost:number,gold:number,chests:number,points:number,used:boolean}
type Festival={name:string,effect:string,festival:number,ends:number,points:number,mine:number,scores:{name:string,points:number}[],prize:number,claimed:boolean,won:boolean}
type State={now:number,home:number,food:number,options:Option[],trip:null|Journey&{id:number,arrival:number,points:number,gold:number,chests:number},event:Festival,previous:Festival,notice:string}
const props=defineProps<{getMap:()=>L.Map,centers:Record<string,number[]>,revealedProvinces?:Set<number>,fog?:boolean,title:(id:number)=>string,request:(path:string,body?:object)=>Promise<any>}>()
const emit=defineEmits<{update:[],loot:[]}>()
const d=ref<State>(),now=ref(0),busy=ref(false),error=ref(''),notice=ref(''),hidden=ref(false),panel=ref('treasure'),selected=ref(''),dialog=ref<HTMLDialogElement>()
const phase=computed(()=>daylight(now.value))
const phases={day:'Gündüz',sunset:'Gün batımı',night:'Gece'}
const tabs=[{key:'treasure',label:'Hazineler',icon:Gem},{key:'houses',label:'Beylikler',icon:Flag},{key:'event',label:'Dünya',icon:Globe}]
const choices=computed(()=>d.value?.options.filter(o=>!!o.origin===(panel.value==='houses')).sort((a,b)=>Number(b.code===selected.value)-Number(a.code===selected.value)))
const trip=computed(()=>d.value?.trip)
const ready=computed(()=>trip.value&&now.value>=trip.value.arrival)
const prize=computed(()=>d.value?.previous.prize&&!d.value.previous.claimed)
const colors=['#ff8877','#fbc75e','#86cdff']
const time=(s:number)=>{s=Math.max(0,s);return (s>=3600?Math.floor(s/3600)+' sa ':'')+Math.floor(s%3600/60)+' dk '+s%60+' sn'}
function late(o:Option){return now.value+o.seconds>=Math.min(d.value!.event.ends,o.origin?o.deadline:Infinity)}
let map:L.Map,renderer:L.SVG,layer:L.LayerGroup,offset=0,timer=0,next=0,closed=false
const moving:{marker:L.Marker,from:number,to:number,start:number,end:number}[]=[]
function point(id:number):L.LatLngTuple{const [x,y]=props.centers[String(id).padStart(2,'0')];return [y,x]}
function open(tab:string,code=''){
 panel.value=tab;selected.value=code
 if(!dialog.value?.open){dialog.value?.showModal();notice.value=''}
 dialog.value?.scrollTo(0,0)
 playSfx('click')
}
function locate(id:number,origin?:number){
 dialog.value?.close()
 if(hidden.value){hidden.value=false;draw()}
 if(origin)map.fitBounds([point(origin),point(id)],{maxZoom:9,padding:[45,45]})
 else map.setView(point(id),8)
 map.getContainer().scrollIntoView({block:'center'})
}
function move(){
 for(const m of moving){
  const t=Math.min(1,Math.max(0,(Date.now()/1000+offset-m.start)/(m.end-m.start)))
  const [a,b]=point(m.from),[c,e]=point(m.to)
  m.marker.setLatLng([a+(c-a)*t,b+(e-b)*t])
 }
}
function draw(){
 layer.clearLayers();moving.length=0
 if(!d.value||hidden.value)return
 function pin(id:number,label:string,color:string,shape:string,tab:string,code:string){
  const fogged=!!props.fog&&!!props.revealedProvinces&&id<=81&&!props.revealedProvinces.has(id)
  const icon=L.divIcon({className:fogged?'relic-pin fogged':'relic-pin',iconSize:[34,34],html:'<svg viewBox="0 0 36 36" fill="'+color+'"><circle cx="18" cy="18" r="15" fill="#092833" stroke="'+color+'" stroke-width="2"/>'+shape+'</svg>'})
  return L.marker(point(id),{icon,alt:label,title:label,zIndexOffset:350}).on('click',()=>open(tab,code)).addTo(layer)
 }
 function route(a:number,b:number,color:string){
  L.polyline([point(a),point(b)],{renderer,className:'world-course',pane:'markerPane',color,opacity:.93,dashArray:'4 7',weight:3,interactive:false}).addTo(layer)
 }
 for(const [i,o] of d.value.options.entries()){
  if(o.origin){
   const color=colors[i-3]
   route(o.origin,o.destination,color)
   const marker=pin(o.origin,o.name,color,'<path d="M10 8h2v20h-2zm3 1h14l-4 6 4 6H13z"/>','houses',o.code)
   moving.push({marker,from:o.origin,to:o.destination,start:o.sent!,end:o.deadline})
  }else if(!o.used){
   pin(o.destination,o.name,['#a2ffd2','#ffcc67','#e0adff'][i],'<path d="M7 15l5-6h12l5 6-11 12z"/><path fill="none" stroke="#13373c" d="M7 15h22M14 15l4 11 4-11-4-6z"/>','treasure',o.code)
  }
 }
 const t=d.value.trip
 if(t){
  route(t.origin,t.destination,'#92ffe3')
  const marker=pin(t.origin,'Keşif ekibin','#98ffe1','<path d="M25 8l-4 13-12 6 5-13z"/>','treasure','')
  moving.push({marker,from:t.origin,to:t.destination,start:t.sent,end:t.arrival})
 }
 move()
}
async function sync(action='view',extra:object={}){
 if(busy.value||closed)return
 busy.value=true;error.value=''
 try{
  const old=d.value
  const result:State=await props.request('explore',{action,...extra})
  if(closed)return
  offset=result.now-Date.now()/1000
  now.value=result.now
  d.value=result
  if(result.notice){notice.value=result.notice;playSfx(action==='start'?'horn':'chest');emit('update')}
  if(action==='start'&&result.trip)locate(result.trip.destination,result.trip.origin)
  if(!old||old.home!==result.home||old.trip?.id!==result.trip?.id||old.options.some((o,i)=>o.code!==result.options[i].code))draw()
  next=Math.min(result.now+30,result.event.ends,...result.options.map(o=>o.deadline),result.trip&&result.trip.arrival>result.now?result.trip.arrival:Infinity)
 }catch(e){error.value=(e as Error).message;next=now.value+6}
 finally{busy.value=false}
}
function tick(){
 if(document.hidden)return
 const before=phase.value,done=ready.value
 now.value=Math.floor(Date.now()/1000+offset)
 const el=map.getContainer()
 el.dataset.sun=phase.value
 if(!done&&ready.value)playSfx('coin')
 move()
 if(now.value>=next||before!==phase.value)sync()
}
onMounted(()=>{
 map=props.getMap();renderer=L.svg({pane:'markerPane'}).addTo(map);layer=L.layerGroup().addTo(map)
 const coarse=window.matchMedia('(pointer:coarse)').matches
 tick();timer=window.setInterval(tick,coarse?900:450)
})
onBeforeUnmount(()=>{closed=true;clearInterval(timer);layer?.remove();renderer?.remove();if(map)delete map.getContainer().dataset.sun})
</script>
<template>
<div class="frontier">
 <div v-if="d" class="strip">
  <span :title="phase==='night'?'Gece keşiflerine +8 altın':'20 dakikalık dünya döngüsü'"><component :is="{day:Sun,sunset:Sunset,night:Moon}[phase]" :size="18"/>{{phases[phase]}}{{phase==='night'?' +8':''}}</span>
  <button v-for="t in tabs" :key="t.key" @click="open(t.key)"><component :is="t.icon" :size="17"/>{{t.key==='event'?d.event.name:t.label}}<Gift v-if="t.key==='event'&&prize" :size="16"/></button>
  <button @click="hidden=!hidden;draw()" :aria-label="hidden?'Keşifleri göster':'Keşifleri gizle'"><component :is="hidden?EyeOff:Eye" :size="17"/></button>
 </div>
 <button v-if="trip" class="trip" :class="{glow:ready}" @click="open('treasure')"><Compass :size="18"/>{{props.title(trip.destination)}} · {{ready?'Ödülü al':time(trip.arrival-now)}}</button>
 <p v-if="error&&!dialog?.open" role="alert">{{error}}</p>
</div>
<Teleport to="body">
<dialog ref="dialog" class="explore" aria-label="Dünya keşifleri" @click.self="dialog?.close()">
 <div class="body14" v-if="d">
  <div class="row"><b>{{phases[phase]}} · {{d.food}} erzak</b><button aria-label="Kapat" @click="dialog?.close()"><X :size="18"/></button></div>
  <div class="strip"><button v-for="t in tabs" :key="t.key" :aria-pressed="panel===t.key" @click="open(t.key)"><component :is="t.icon" :size="17"/>{{t.label}}</button></div>
  <div role="alert" v-if="error">{{error}}</div><b v-if="notice" role="status">{{notice}}</b>
  <article v-if="trip" class="active">
   <div class="row"><b>Keşif · {{props.title(trip.destination)}}</b><button @click="locate(trip.destination,trip.origin)"><MapPin :size="16"/> İzle</button></div>
   <progress :value="Math.max(0,now-trip.sent)" :max="trip.arrival-trip.sent"/>
   <div class="row">+{{trip.gold}} altın · +{{trip.points}} şan {{trip.chests?'· +1 sandık':''}}
    <button class="gold" :disabled="busy||!ready" @click="sync('collect',{trip:trip.id})">{{ready?'Ödülü al':time(trip.arrival-now)}}</button>
   </div>
  </article>
  <template v-if="panel==='event'">
   <article class="festival">
    <Globe :size="34"/><h2>{{d.event.name}}</h2><b>{{time(d.event.ends-now)}}</b>
    <div>{{d.event.effect}}</div>
    <div class="row"><button @click="open('treasure')"><Gem :size="16"/> Keşfet</button><button @click="open('houses')"><Flag :size="16"/> Yarış</button></div>
   </article>
   <div class="row"><b>Tüm oyuncular · {{d.event.points}} / 100 şan</b> Sen · {{d.event.mine}} / 20</div>
   <progress :value="d.event.points" max="100"/>
   <div class="row" v-for="(s,i) in d.event.scores" :key="s.name"><span :style="{color:colors[i]}">{{s.name}}</span><b>{{s.points}} şan</b></div>
   <b>{{d.event.prize?'Şu anki ödülün · '+d.event.prize+' sandık':'Hedefe kalan · '+Math.max(0,100-d.event.points)+' ortak, '+Math.max(0,20-d.event.mine)+' kişisel şan'}}</b>
   <small>6 saatte birlikte 100 şan toplayın. En az 20 şan katkısıyla 2 sandık kazan. Bütün beylikleri geçerseniz ödül 4 sandık. Etkinlik bitince sonraki 6 saat içinde al.</small>
   <article>
    <b>Önceki etkinlik · {{d.previous.name}}</b>
    <small>Dünya {{d.previous.points}} · Sen {{d.previous.mine}} şan</small>
    <button class="gold" :disabled="busy||!prize" @click="sync('claim',{festival:d.previous.festival})">{{d.previous.claimed?'Alındı':prize?d.previous.prize+' sandığı al':'Ödül kazanılmadı'}}</button>
   </article>
   <button @click="dialog?.close();emit('loot')"><Gift :size="17"/> Sandıklarımı aç</button>
  </template>
  <template v-else>
   <small>{{panel==='houses'?'Beylikten önce varırsan o etapta puan kazanmasını engellersin. Her rota otomatik ilerler.':'Hazineler 10 dakikada bir yenilenir. Yola çıktıktan sonra hazinen korunur. Gece ödüllerine +8 altın dahildir.'}}</small>
   <article v-for="o in choices" :key="o.code" :class="{active:o.code===selected}">
    <div class="row"><b>{{o.name}}</b><button @click="locate(o.destination,o.origin)"><MapPin :size="15"/>{{props.title(o.destination)}}</button></div>
    <small>{{o.origin?'Beyliğin varışı':'Yeni hazine'}} · {{time(o.deadline-now)}}<br>{{o.km}} km · Yolculuk {{time(o.seconds)}}</small>
    <div class="row"><span>+{{o.gold}} altın · +{{o.points}} şan {{o.chests?'· +1 sandık':''}}</span>
     <button class="gold" :disabled="busy||!!trip||o.used||late(o)||d.food<o.cost" @click="sync('start',{code:o.code})">{{o.used?'Keşfedildi':late(o)?'Süre yetmiyor':(o.origin?'Yarış':'Keşfet')+' · '+o.cost+' erzak'}}</button>
    </div>
   </article>
  </template>
 </div>
</dialog>
</Teleport>
</template>
<style scoped>
.frontier,.explore{color:#e6f4ea;font-size:14px}
.frontier{margin:0;display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.strip,.row,.strip span,.frontier button,.explore button{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
.strip,.row{justify-content:space-between}
.strip span,.explore b,.strip svg,.festival svg{color:#ffdb8c}
.strip span{padding:4px 7px;font-size:12px}
.frontier button,.explore button{justify-content:center;color:#f2f7e7;background:linear-gradient(145deg,#1b494b,#103037);border:1px solid #426768;border-radius:9px;padding:5px 9px;font-size:12px;min-height:32px}
.strip button{flex:0 1 auto}
.explore button:enabled:hover,.frontier button:hover,.strip [aria-pressed=true],.explore article.active{border-color:#ffc474;box-shadow:inset 0 0 24px #e8ae5322}
.frontier .trip{margin:0;width:auto;color:#93eed3}
.explore{padding:0;width:min(520px,96vw);max-height:92dvh;background:#0a272e;border:1px solid #d8a45a;border-radius:19px;margin:auto;overscroll-behavior:contain;box-shadow:0 18px 60px #0008}
.explore::backdrop{background:#031318c9;backdrop-filter:blur(4px)}
.body14,.explore article{display:grid;gap:11px;padding:clamp(10px,3vw,18px)}
.body14{background:radial-gradient(ellipse at top,#205253,transparent 56%)}
.explore article{border-radius:13px;background:#071f26;border:1px solid #35575b}
.explore .gold,.frontier .glow{color:#382609;background:linear-gradient(#ffe39a,#dea043)}
.explore button:disabled{opacity:.53;cursor:default}
.explore small{font-size:13px;line-height:1.55;color:#c0dcda}
.explore progress{width:100%;accent-color:#ffca69}
.explore [role=alert]{color:#ffa698}
.explore .festival{text-align:center;justify-items:center;background:radial-gradient(ellipse at top,#774d29,#312c29);border-color:#986c3d}
.explore h2{font: bold 25px Georgia,serif;margin:0}
:global(.world .leaflet-overlay-pane){transition:filter 3s}
:global(.world[data-sun=night] .leaflet-overlay-pane){filter:brightness(.69) hue-rotate(34deg) saturate(1.35)}
:global(.world[data-sun=sunset] .leaflet-overlay-pane){filter:sepia(.55) saturate(1.6)}
:global(.world .world-course){animation:course14 1.7s linear infinite}
@keyframes course14{to{stroke-dashoffset:-22}}
:global(.world .relic-pin svg){filter:drop-shadow(0 2px 3px #031a20);animation:beacon14 2.6s ease-in-out infinite}
:global(.world .relic-pin.fogged svg){opacity:.42;filter:saturate(.45)}
@keyframes beacon14{50%{transform:translateY(-3px);filter:drop-shadow(0 1px 5px #ffdf83)}}
@media(prefers-reduced-motion:reduce){:global(.world .world-course){animation:none}:global(.world .relic-pin svg){animation:none}}
@media(max-width:520px){.strip button{font-size:12px;padding:7px 5px}.strip span{font-size:12px}}
</style>

