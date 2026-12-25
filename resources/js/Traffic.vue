<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref} from 'vue'
import L from 'leaflet'
type Goods=Record<'gold'|'food'|'wood'|'stone',number>
type Trip={id:number,kind:'trade'|'internal'|'aid'|'defend'|'attack',origin:number,destination:number,relation:'own'|'incoming'|'ally'|'rival',arrival:number,sent:number,loot:Goods|null,raided:boolean}
const props=defineProps<{getMap:()=>L.Map,centers:Record<string,number[]>,title:(id:number)=>string,request:(path:string,body?:object)=>Promise<any>}>()
const emit=defineEmits<{update:[]}>()
const colors={own:'#ffce69',incoming:'#80e6c5',ally:'#81c9ff',rival:'#ff857c'}
const labels={own:'Senin',incoming:'Gelen destek',ally:'Müttefik',rival:'Rakip'}
const kinds={trade:'Ticaret',internal:'Nakliye',aid:'Destek',attack:'Saldırı birliği',defend:'Savunma birliği'}
const names={gold:'altın',food:'erzak',wood:'odun',stone:'taş'}
const show=(g:Goods)=>(Object.keys(g) as (keyof Goods)[]).filter(k=>g[k]).map(k=>g[k]+' '+names[k]).join(' · ')
const trips=ref<Trip[]>([]),now=ref(0),food=ref(0),until=ref(0),selected=ref(0),message=ref(''),busy=ref(false)
const remaining=computed(()=>Math.max(0,until.value-now.value))
let renderer:L.SVG,layer:L.LayerGroup,timer:number,offset=0,fetching=false,closed=false,next=0
const markers=new Map<number,L.Marker>()
function coords(id:number):L.LatLngTuple{
 const [lng,lat]=props.centers[id]
 return [lat,lng]
}
function pos(r:Trip):L.LatLngTuple{
 const [a,b]=coords(r.origin),[c,d]=coords(r.destination)
 const t=Math.min(1,Math.max(0,(Date.now()/1000+offset-r.sent)/(r.arrival-r.sent)))
 return [a+(c-a)*t,b+(d-b)*t]
}
function focus(r:Trip){
 selected.value=r.id
 const map=props.getMap()
 map.fitBounds([coords(r.origin),coords(r.destination)],{padding:[40,40],maxZoom:10})
 map.getContainer().scrollIntoView({block:'center'})
}
function draw(){
 layer.clearLayers();markers.clear()
 for(const r of trips.value){
  const army=r.kind==='attack'||r.kind==='defend'
  const color=army?(r.kind==='attack'?'#ff8064':'#6cdeff'):colors[r.relation]
  L.polyline([coords(r.origin),coords(r.destination)],{pane:'markerPane',interactive:false,color,weight:3,dashArray:'5 7',opacity:.9,renderer}).addTo(layer)
  const icon=L.divIcon({className:army?'shipment10 march-army':'shipment10',iconSize:army?[38,38]:[32,32],html:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#132e36" stroke="'+color+'" stroke-width="3"/><path fill="'+color+'" d="M7 10h18l-3 10H10z"/><circle fill="white" cx="12" cy="23" r="2"/><circle fill="white" cx="21" cy="23" r="2"/></svg>'})
  if(army)icon.options.html='<svg viewBox="0 0 38 38"><circle class="march-pulse" cx="19" cy="19" r="17" fill="none" stroke="'+color+'" stroke-width="2" opacity=".55"/><path fill="#1a2630" stroke="'+color+'" stroke-width="2.2" d="M5 9L19 4L33 9V19Q32 27 19 34Q6 27 5 19Z"/><path fill="'+color+'" d="M13 9H15V27H13ZM15 10H27L23 14L27 18H15Z"/></svg>'
  const marker=L.marker(pos(r),{icon,zIndexOffset:1200,title:labels[r.relation]+' · '+kinds[r.kind]}).addTo(layer)
  marker.on('click',()=>{selected.value=r.id;document.getElementById('trip'+r.id)?.scrollIntoView({block:'center'})})
  markers.set(r.id,marker)
 }
}
async function sync(){
 if(fetching||closed)return
 fetching=true
 try{
  const data=await props.request('traffic')
  if(closed)return
  if(trips.value.some(r=>(r.relation==='own'||r.relation==='incoming')&&!data.routes.some((n:Trip)=>n.id===r.id)))emit('update')
  offset=data.now-Date.now()/1000
  now.value=data.now;food.value=data.food;until.value=data.cooldown
  const updated=data.routes.filter((r:Trip)=>props.centers[r.origin]&&props.centers[r.destination])
  const dirty=JSON.stringify(updated)!==JSON.stringify(trips.value)
  trips.value=updated
  if(dirty)draw()
 }catch{message.value='Sevkiyat bilgileri yenilenemedi.'}
 finally{fetching=false;next=Date.now()+3000}
}
async function raid(r:Trip){
 if(busy.value)return
 busy.value=true
 try{
  const result=await props.request('traffic/'+r.id+'/raid',{})
  message.value='Baskın ganimeti · '+show(result.loot)+' · 5 erzak harcandı.'
  emit('update')
 }catch(e){message.value=(e as Error).message}
 finally{busy.value=false;await sync()}
}
onMounted(()=>{
 const map=props.getMap()
 renderer=L.svg({pane:'markerPane'}).addTo(map)
 layer=L.layerGroup().addTo(map)
 sync()
 const coarse=window.matchMedia('(pointer:coarse)').matches
 const activeMs=coarse?500:220
 let lastMove=0
 timer=window.setInterval(()=>{
  if(document.hidden)return
  const ts=Date.now()
  if(trips.value.length&&ts-lastMove>=activeMs){
   lastMove=ts
   now.value=Math.floor(ts/1000+offset)
   for(const r of trips.value)markers.get(r.id)?.setLatLng(pos(r))
  }else if(!trips.value.length&&ts<next){
   return
  }
  if(ts>=next||(trips.value.some(r=>r.arrival<=now.value)&&ts>next-2100))sync()
 },activeMs)
})
onBeforeUnmount(()=>{closed=true;clearInterval(timer);layer?.clearLayers();layer?.remove();renderer?.remove()})
</script>
<template>
<div v-if="trips.length||message" class="traffic">
 <b>Canlı hareket · {{trips.length}}</b>
 <p v-if="message" role="status">{{message}}</p>
 <article v-for="r in trips" :key="r.id" :id="'trip'+r.id" :class="{selected:selected===r.id}" :style="{borderLeftColor:colors[r.relation]}">
  <button @click="focus(r)">{{labels[r.relation]}} · {{kinds[r.kind]}} · {{title(r.origin)}} → {{title(r.destination)}} ↗</button>
  <span>{{Math.max(0,r.arrival-now)}} sn {{r.raided?'· Baskın yapıldı':''}}</span>
  <button v-if="r.loot&&show(r.loot)&&now<r.arrival" class="raid" :disabled="busy||!!remaining||food<5" @click="raid(r)">Baskın · 5 erzak → {{show(r.loot)}} {{remaining?'· '+remaining+' sn':food<5?'· Erzak eksik':''}}</button>
 </article>
</div>
</template>
<style scoped>
.traffic{padding:8px 10px;margin:0;background:rgba(10,36,42,.92);backdrop-filter:blur(8px);color:#ffdb96;border:1px solid rgba(244,200,117,.4);border-radius:11px;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.45)}
.traffic p{margin:4px 0;font-size:12px;color:#c3dad6}
.traffic article{display:flex;align-items:center;flex-wrap:wrap;gap:6px;border-left:3px solid;padding:6px 7px;margin-top:5px;background:#082026;border-radius:6px}
.traffic button{color:#f8f2df;text-align:left;font-size:12px}.traffic .raid{padding:5px 8px;border-radius:7px;background:#743c33}.traffic .selected{outline:1px solid #ffe8af}.traffic button:disabled{opacity:.55}
</style>
<style>
.march-army svg{width:38px;height:38px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.65))}
@media(prefers-reduced-motion:no-preference){
 .march-army .march-pulse{transform-origin:19px 19px;animation:marchPulse 1.2s ease-out infinite}
 @keyframes marchPulse{0%{transform:scale(.82);opacity:.85}100%{transform:scale(1.28);opacity:0}}
}
</style>
