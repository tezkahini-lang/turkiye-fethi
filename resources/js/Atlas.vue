<script setup lang="ts">
import RealmPanel from './RealmPanel.vue'
import {provide,nextTick,computed,ref,onMounted,onBeforeUnmount,watch} from 'vue'
import Guild from './Guild.vue'
import Signals from './Signals.vue'
import Divan from './Divan.vue'
import Estate from './Estate.vue'
import Learning from './Learning.vue'
import Campaign from './Campaign.vue'
import L from 'leaflet'
import {defineAsyncComponent} from 'vue'
const Rewards=defineAsyncComponent(()=>import('./Rewards.vue'))
const Exploration=defineAsyncComponent(()=>import('./Exploration.vue'))
import Traffic from './Traffic.vue'
import 'leaflet/dist/leaflet.css'
import {feature} from 'topojson-client'
import type {Topology,GeometryCollection} from 'topojson-specification'
import type {FeatureCollection} from 'geojson'
import {Search,MapPinned,Flag,RotateCcw,Compass,Castle,Crown,Map as MapIcon,Swords,Sparkles,X} from 'lucide-vue-next'
import { celebrate, playSfx } from './game/fx'

const props=defineProps<{signed:boolean,admin:boolean,request:(path:string,body?:object)=>Promise<any>}>()
type District={id:number,name:string,province_id:number,area:number}
type Region={id:number,name:string}
type Index={date:string,version:string,districts:District[],regions:Region[],edges:number[][],centers:Record<string,number[]>}
type State={bonuses:Record<number,number>,starts:number[],taken:number[],mine:number[],home:number|null}
const state=ref<State>({bonuses:{},starts:[],taken:[],mine:[],home:null})
const info=ref<Index>({date:'',version:'',districts:[],regions:[],edges:[],centers:{}})
const host=ref<HTMLElement>(),province=ref(0),district=ref(0),query=ref(''),message=ref(''),fault=ref('')
const districtPanelOpen=ref(false)
type Tab='map'|'castle'|'army'|'divan'
const tab=ref<Tab>('map')
const warNotice=ref('')
const activeMarch=ref<{id:number,district_id:number,start:number,launched:number,offset:number}|null>(null)
const marchNow=ref(0)
let marchTimer:number|undefined
const marchRemaining=computed(()=>activeMarch.value?Math.max(0,activeMarch.value.start-marchNow.value):0)
const marchPct=computed(()=>{
  if(!activeMarch.value)return 0
  const span=Math.max(1,activeMarch.value.start-activeMarch.value.launched)
  return Math.min(100,Math.max(0,Math.round(((marchNow.value-activeMarch.value.launched)/span)*100)))
})
function stopMarchWatch(){
  if(marchTimer){clearInterval(marchTimer);marchTimer=undefined}
  activeMarch.value=null
}
async function startMarchWatch(payload:{id:number,district_id:number,start:number,now:number}){
  stopMarchWatch()
  const offset=payload.now-Math.floor(Date.now()/1000)
  activeMarch.value={id:payload.id,district_id:payload.district_id,start:payload.start,launched:payload.now,offset}
  marchNow.value=payload.now
  district.value=payload.district_id
  districtPanelOpen.value=false
  tab.value='map'
  history.replaceState(null,'',location.pathname)
  await nextTick()
  if(map){
    map.invalidateSize()
    const homeCenter=state.value.home?info.value.centers[state.value.home]:null
    const targetCenter=info.value.centers[payload.district_id]
    if(homeCenter&&targetCenter){
      map.fitBounds([[homeCenter[1],homeCenter[0]],[targetCenter[1],targetCenter[0]]],{padding:[80,80],maxZoom:10,animate:true})
    }
  }
  marchTimer=window.setInterval(async()=>{
    if(!activeMarch.value)return
    marchNow.value=Math.floor(Date.now()/1000)+activeMarch.value.offset
    if(marchNow.value>=activeMarch.value.start){
      const targetId=activeMarch.value.district_id
      stopMarchWatch()
      celebrate('Savaş Başladı!',title(targetId)+' kuşatma sahnesi açılıyor!',{sfx:'horn',tone:'crimson'})
      district.value=targetId
      openTab('army')
      await nextTick()
      campaign.value?.reload()
    }
  },500)
}
const sky=ref(0),houseLands=ref<Record<number,number>>({})
provide('sky15',sky)
const wear=ref('classic')
provide('wear18',wear)
function visitReward(place:string){
 if(place==='map'){viewMap();return}
 district.value=state.value.home||0
 openTab('castle')
}
function realmMap(lands:Record<number,number>,weather:number){
 sky.value=weather
 if(JSON.stringify(lands)!==JSON.stringify(houseLands.value)){
  houseLands.value=lands
  if(ready.value)draw()
 }
}
function realmUpdate(){
 campaign.value?.reload()
 divanPanel.value?.refresh()
 estatePanel.value?.refresh()
}
const hub=ref<InstanceType<typeof Signals>>()
const divanPanel=ref<InstanceType<typeof Divan>>()
const guild=ref<InstanceType<typeof Guild>>()
const estatePanel=ref<InstanceType<typeof Estate>>()
function openTab(next:Tab){
  playSfx('click')
  tab.value=next
  const hash=next==='castle'?'#kale':next==='army'?'#sefer':next==='divan'?'#divan':location.pathname
  history.replaceState(null,'',hash)
}
async function showDivan(page:string){
 openTab('divan')
 await nextTick()
 divanPanel.value?.show(page)
 document.querySelector('.divan')?.scrollIntoView({block:'start'})
}
function guildUpdate(action:string){
 changedDivan(action)
 divanPanel.value?.refresh()
 estatePanel.value?.refresh()
}
function changedDivan(action:string){
 if(['join','leave','create'].includes(action)||action==='donate')guild.value?.refresh()
 campaign.value?.reload()
 if(['join','leave','create'].includes(action))hub.value?.membershipChanged()
 else if(action==='donate')hub.value?.refresh()
}
const throne=ref<InstanceType<typeof RealmPanel>>()
async function followAlert(url:URL){
 if(!state.value.home||url.origin!==location.origin)return
 const id=Number(url.searchParams.get('sav')),district_id=Number(url.searchParams.get('ilce'))
 if(id&&byId.value.has(district_id))await goToWar({id,district_id})
 else if(url.searchParams.has('nobet')){openTab('castle');await nextTick();throne.value?.defend()}
 else return
 history.replaceState(null,'',location.pathname+location.hash)
}
function pushJump(e:MessageEvent){
 if(e.data?.kind==='battle-open')void followAlert(new URL(e.data.url))
}
async function goToWar(w:{id:number,district_id:number}){
 select(w.district_id)
 openTab('army')
 await nextTick()
 await campaign.value?.reload()
 const node=document.getElementById('war-'+w.id)
 if(node)node.scrollIntoView({block:'center'})
}
function openDivan(){openTab('divan')}
function openCastle(){openTab('castle')}
const campaign=ref<InstanceType<typeof Campaign>>()
async function viewMap(id=0){
  tab.value='map'
  if(['#kale','#divan','#sefer'].includes(location.hash))history.replaceState(null,'',location.pathname)
  await nextTick()
  if(!map)return
  map.invalidateSize()
  await refresh()
  if(id) select(id)
  else if(!state.value.home) document.querySelector('.origins')?.scrollIntoView({block:'center'})
}
const campaignRevision=ref(0)
async function syncCampaign(){await refresh();campaignRevision.value++}
const saving=ref(false),confirmId=ref(0),ready=ref(false)
const regions=computed(()=>info.value.regions)
const byId=computed(()=>new Map(info.value.districts.map(d=>[d.id,d])))
const name=(id:number)=>regions.value.find(r=>r.id===id)?.name||''
const current=computed(()=>byId.value.get(district.value))
const local=computed(()=>info.value.districts.filter(d=>d.province_id===province.value&&isRevealed(d.id,true)))
const graphStats=computed(()=>{
  const connected=new Set(info.value.edges.flat())
  const islands=info.value.districts.filter(d=>!connected.has(d.id))
  const cross=info.value.edges.filter(([a,b])=>byId.value.get(a)?.province_id!==byId.value.get(b)?.province_id).length
  return {cross,islands}
})
const frontier=computed(()=>{
  const mine=new Set(state.value.mine)
  return [...new Set(info.value.edges.flatMap(([a,b])=>mine.has(a)&&!mine.has(b)?[b]:mine.has(b)&&!mine.has(a)?[a]:[]))]
})
const rankInfo=computed(()=>{
  const n=state.value.mine.length
  const tiers=[
    {min:0,next:1,title:'Yolcu',nextTitle:'Sancak Beyi'},
    {min:1,next:3,title:'Sancak Beyi',nextTitle:'Uç Beyi'},
    {min:3,next:6,title:'Uç Beyi',nextTitle:'Beylerbeyi'},
    {min:6,next:12,title:'Beylerbeyi',nextTitle:'Anadolu Fatihi'},
    {min:12,next:25,title:'Anadolu Fatihi',nextTitle:'Cihan Hakanı'},
    {min:25,next:81,title:'Cihan Hakanı',nextTitle:'81 İl Hâkimi'}
  ]
  const tier=tiers.find(t=>n<t.next)||tiers[tiers.length-1]
  const span=Math.max(1,tier.next-tier.min)
  const pct=Math.min(100,Math.round(((n-tier.min)/span)*100))
  return {...tier,count:n,pct}
})
const recommendedTarget=computed(()=>{
  if(!frontier.value.length)return 0
  return frontier.value.find(id=>state.value.bonuses[id])||frontier.value[0]
})
function focusArmy(){openTab('army')}
async function pickTarget(id:number){playSfx('select');select(id);await nextTick();openTab('army')}
const isAdjacent=computed(()=>!!district.value&&!state.value.mine.includes(district.value)&&nearby.value.some(n=>state.value.mine.includes(n)))
const selectedProx=computed(()=>{
  if(!state.value.home||!district.value||state.value.home===district.value)return null
  const a=info.value.centers[state.value.home],b=info.value.centers[district.value]
  if(!a||!b)return null
  const toRad=(d:number)=>d*Math.PI/180
  const dLat=toRad(b[1]-a[1]),dLon=toRad(b[0]-a[0])
  const h=Math.sin(dLat/2)**2+Math.cos(toRad(a[1]))*Math.cos(toRad(b[1]))*Math.sin(dLon/2)**2
  const km=Math.round(6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h))))
  const bonus=km<=60?15:km<=140?10:km<=260?5:km<=420?0:km<=650?-8:-15
  return {km,bonus,march:8+Math.ceil(km/3)}
})
// Map Fog of War: only owned districts + direct border neighbors (or starting regions before founding) are revealed
const fogActive=computed(()=>!props.admin)
const revealedDistricts=computed(()=>{
  if(!fogActive.value)return new Set(info.value.districts.map(d=>d.id))
  if(props.signed&&state.value.home)return new Set([...state.value.mine,...frontier.value])
  return new Set(state.value.starts)
})
const revealedProvinces=computed(()=>{
  const set=new Set<number>()
  for(const id of revealedDistricts.value){
    const d=byId.value.get(id)
    if(d)set.add(d.province_id)
  }
  return set
})
const isRevealed=(id:number,isDistrict:boolean)=>!fogActive.value||(isDistrict?revealedDistricts.value.has(id):revealedProvinces.value.has(id))
const nearby=computed(()=>info.value.edges.filter(e=>e.includes(district.value)).map(e=>e[0]===district.value?e[1]:e[0]))
const revealedNearby=computed(()=>nearby.value.filter(n=>isRevealed(n,true)).slice(0,4))
const title=(id:number)=>{const d=byId.value.get(id);return d?d.name+' · '+name(d.province_id):''}
const enabled=computed(()=>state.value.starts.includes(district.value))
const taken=computed(()=>state.value.taken.includes(district.value))
const fold=(s:string)=>s.toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const matches=computed(()=>{
  const term=fold(query.value.trim())
  if(!term)return []
  const rows=[
    ...regions.value.filter(p=>isRevealed(p.id,false)).map(p=>({id:0,p:p.id,text:p.name+' · İl'})),
    ...info.value.districts.filter(d=>isRevealed(d.id,true)).map(d=>({id:d.id,p:d.province_id,text:title(d.id)}))
  ]
  return rows.filter(r=>fold(r.text).includes(term)).sort((a,b)=>fold(a.text).indexOf(term)-fold(b.text).indexOf(term)).slice(0,8)
})
let map:L.Map,areas:L.GeoJSON,labels:L.LayerGroup,observer:ResizeObserver,overviewZoom=0
let country:FeatureCollection,coarse:FeatureCollection,detail:FeatureCollection|undefined
const code=(i:number)=>String(i).padStart(2,'0')
let serial=0
const cache=new Map<string,FeatureCollection>()
async function geometry(key:string){
  const prior=cache.get(key)
  if(prior)return prior
  const topo:Topology=await (await fetch('/atlas/'+key+'.json')).json()
  const fc=feature(topo,Object.values(topo.objects)[0] as GeometryCollection)
  cache.set(key,fc)
  return fc
}
function style(id:number,isDistrict:boolean){
  if(!isRevealed(id,isDistrict)){
    return {fillColor:'#0a1c22',color:'#132d35',weight:0.8,fillOpacity:0.95,opacity:0.7}
  }
  const s=state.value
  let color=['#417872','#52867a','#54867f','#658f7c','#507f79'][id%5]
  if(isDistrict){
    if(province.value && byId.value.get(id)?.province_id!==province.value)color='#294f53'
    if(nearby.value.includes(id))color='#62b9ab'
    if(houseLands.value[id]!=null)color=['#b24954','#bd822f','#4b78bb'][houseLands.value[id]]
    if(s.starts.includes(id)&&!s.taken.includes(id))color='#a3bd7c'
    if(s.taken.includes(id))color='#795966'
    if(s.mine.includes(id))color='#d48e43'
    if(id===district.value)color='#f4c875'
  } else if(id===province.value)color='#efba62'
  return {fillColor:color,color:'#0d3034',weight:1.1,fillOpacity:1,opacity:1}
}
function annotate(){
  if(!areas)return
  labels.clearLayers()
  const bounds=map.getBounds()
  const occupied:L.Bounds[]=[]
  const points:{id:number,txt:string,xy:L.LatLng,priority:number}[]=[]
  areas.eachLayer(layer=>{
    const p=(layer as L.Polygon).feature!.properties
    const isD=!!p.ilce_adi,id=isD?p.osm_id:+p.il_kodu
    if(!isRevealed(id,isD))return
    const [x,y]=info.value.centers[isD?id:p.il_kodu]
    const xy=L.latLng(y,x)
    if(!bounds.contains(xy))return
    if(isD&&state.value.mine.includes(id)&&props.signed){
      const icon=L.divIcon({className:'home-pin8',iconSize:[40,42],iconAnchor:[20,48],
        html:'<svg viewBox="0 0 40 42" aria-hidden="true"><path fill="#12363c" stroke="#ffdf93" stroke-width="2" d="M4 3H36V27L20 40 4 27Z"/><path fill="#f4cb7e" d="M9 12h4v4h3v-6h8v6h3v-4h4v16h-8v-5a3 3 0 0 0-6 0v5H9Z"/><path d="M20 10V1l10 3-10 3" fill="#f15b45" stroke="#f15b45"/></svg>'})
      L.marker(xy,{icon,title:'Kaleye gir',alt:'Kaleye gir',zIndexOffset:500}).on('click',()=>{
        select(id)
        openTab('castle')
      }).addTo(labels)
    }
    const priority=id===district.value?5:nearby.value.includes(id)?4:state.value.starts.includes(id)?3:+p.il_kodu===province.value?2:1
    points.push({id,txt:p.ilce_adi||p.il_adi,xy,priority})
  })
  for(const row of points.sort((a,b)=>b.priority-a.priority)){
    const p=map.latLngToLayerPoint(row.xy),w=row.txt.length*3.65+6
    const box=L.bounds([p.x-w,p.y-10],[p.x+w,p.y+10])
    if(occupied.some(o=>o.intersects(box)))continue
    occupied.push(box)
    const text=document.createElement('span')
    text.textContent=row.txt
    L.marker(row.xy,{interactive:false,keyboard:false,icon:L.divIcon({html:text,className:'place-name',iconSize:[0,0]})}).addTo(labels)
  }
}
let lastMode=''
function draw(force=true){
  if(!map||!country)return
  const districts=!!province.value||map.getZoom()>=7.9
  const mode=districts?'district':'country'
  if(!force&&mode===lastMode){annotate();return}
  lastMode=mode
  if(areas)map.removeLayer(areas)
  const data:FeatureCollection=!districts?country:detail?
    {type:'FeatureCollection',features:[...coarse.features.filter(f=>+f.properties!.il_kodu!==province.value),...detail.features]}:coarse
  const key=(p:any)=>districts?p.osm_id:+p.il_kodu
  areas=L.geoJSON(data,{
    style:f=>style(key(f!.properties),districts),
    onEachFeature:(f,l)=>{
      const id=key(f.properties)
      const polygon=l as L.Polygon
      polygon.on('click',()=>{
        if(!isRevealed(id,districts)){
          fault.value='Sisli bölge · Önce sınır komşularını fethederek bu diyarı aç.'
          playSfx('click')
          return
        }
        choose(+f.properties.il_kodu,districts?id:0)
      })
      polygon.on('mouseover',()=>{if(isRevealed(id,districts))polygon.setStyle({color:'#fff1ce',weight:2.2})})
      polygon.on('mouseout',()=>polygon.setStyle(style(id,districts)))
    }
  }).addTo(map)
  annotate()
}
function fit(id:number,localId=0){
  if(!id){
    map.fitBounds(areas.getBounds(),{padding:[9,9],animate:false})
    overviewZoom=map.getZoom()
    return
  }
  const box=L.latLngBounds([])
  areas.eachLayer(layer=>{
    const poly=layer as L.Polygon,p=poly.feature!.properties
    if(localId?p.osm_id===localId:+p.il_kodu===id)box.extend(poly.getBounds())
  })
  if(box.isValid())map.fitBounds(box.pad(localId?0.42:0.07),{animate:false,maxZoom:12})
}
async function choose(p:number,id=0){
  if(!ready.value)return
  if(!p)sessionStorage.removeItem('pendingDistrict')
  const ticket=++serial
  query.value='';confirmId.value=0;message.value='';fault.value=''
  province.value=p;district.value=id;detail=undefined
  districtPanelOpen.value=!!id
  draw();fit(p,id)
  if(!p)return
  try{
    const fc=await geometry(code(p))
    if(serial!==ticket)return
    detail=fc;draw()
  }catch{if(serial===ticket)fault.value='Ayrıntılı sınırlar yüklenemedi. Genel sınırlar gösteriliyor.'}
}
function select(id:number){
  const d=byId.value.get(id)
  if(d){
    choose(d.province_id,id)
    if(host.value&&host.value.getBoundingClientRect().bottom<120)host.value.scrollIntoView({block:'center'})
  }
}
async function refresh(){
  state.value=await props.request('atlas')
  draw()
}
async function save(admin=false){
  const id=district.value
  if(saving.value||!id)return
  saving.value=true;fault.value='';message.value=''
  try{
    state.value=await props.request(admin?'admin/starts':'start',admin?{district_id:id,enabled:!enabled.value}:{district_id:id})
    message.value=admin?'Başlangıç listesi güncellendi.':title(id)+' artık senin başlangıç ilçen.'
    if(!admin) celebrate('Sancağın dikildi!',title(id)+' artık başlangıç kalen. Komşularını keşfet!',{sfx:'victory',burst:'victory',tone:'gold'})
    else playSfx('select')
    draw()
  }catch(e){
    fault.value=e instanceof Error?e.message:'İşlem başarısız.'
    await refresh().catch(()=>{})
  }finally{saving.value=false;confirmId.value=0}
}
function remember(){sessionStorage.setItem('pendingDistrict',String(district.value))}
function onFocus(){if(ready.value)refresh().catch(()=>fault.value='Harita durumu yenilenemedi.')}
watch(()=>props.signed,onFocus)
onMounted(async()=>{
  try{
    const [index,il,ilce,status]=await Promise.all([fetch('/atlas/index.json').then(r=>r.json()),geometry('il-sade'),geometry('ilce-sade'),props.request('atlas')])
    if(!host.value)return
    info.value=index;country=il;coarse=ilce;state.value=status
    map=L.map(host.value,{attributionControl:false,zoomSnap:0.1,zoomDelta:0.8,minZoom:3,maxZoom:14,maxBounds:[[29,14],[49,57]],preferCanvas:true,zoomAnimation:false,fadeAnimation:false})
    labels=L.layerGroup().addTo(map)
    map.setView([39,35],5)
    ready.value=true
    draw();fit(0)
    map.setMinZoom(overviewZoom)
    map.on('zoomend',()=>{
      if(province.value&&map.getZoom()<=overviewZoom+.15){choose(0);return}
      draw(false)
    })
    map.on('moveend',annotate)
    let width=host.value.clientWidth
    observer=new ResizeObserver(()=>{
      if(!host.value?.clientWidth)return
      const resize=width!==host.value?.clientWidth
      width=host.value?.clientWidth||width
      const full=!province.value&&map.getZoom()<=overviewZoom+.15
      map.invalidateSize()
      if(resize){
        map.setMinZoom(3)
        overviewZoom=map.getBoundsZoom(L.geoJSON(country).getBounds(),false,L.point(18,18))
        map.setMinZoom(overviewZoom)
        if(full)fit(0)
      }
      annotate()
    })
    observer.observe(host.value)
    window.addEventListener('focus',onFocus)
    const pending=Number(sessionStorage.getItem('pendingDistrict'))
    if(status.home&&location.hash!=='#dunya')select(status.home)
    else if(pending&&byId.value.has(pending))select(pending)
    if(location.hash==='#dunya'){tab.value='map';await nextTick();host.value?.scrollIntoView({block:'center'})}
    else if(location.hash==='#divan')tab.value='divan'
    else if(location.hash==='#sefer')tab.value='army'
    else if(location.hash==='#kale'||(props.signed&&status.home))tab.value='castle'
    navigator.serviceWorker?.addEventListener('message',pushJump)
    await followAlert(new URL(location.href))
    if(status.home||props.signed)sessionStorage.removeItem('pendingDistrict')
  }catch(e){fault.value='Harita yüklenemedi. Sayfayı yenile.';console.error(e)}
})
onBeforeUnmount(()=>{navigator.serviceWorker?.removeEventListener('message',pushJump);stopMarchWatch();serial++;observer?.disconnect();map?.remove();window.removeEventListener('focus',onFocus)})
</script>
<template>
<section class="atlas">
  <div class="nav-row">
    <div class="modes">
      <button :aria-pressed="tab==='castle'" @click="openTab('castle')"><Castle :size="16"/><span>Kale</span></button>
      <button :aria-pressed="tab==='map'" @click="viewMap(district)"><MapIcon :size="16"/><span>Harita</span></button>
      <button :aria-pressed="tab==='army'" @click="openTab('army')"><Swords :size="16"/><span>Ordu</span></button>
      <button :aria-pressed="tab==='divan'" @click="openTab('divan')"><Crown :size="16"/><span>Divan</span></button>
    </div>
    <Signals v-if="signed&&state.home" :key="state.home" ref="hub" :request="request" :title="title" @war="goToWar" @divan="openDivan" @update="campaign?.reload();divanPanel?.refresh()"/>
  </div>
  <button v-if="signed&&warNotice&&!warNotice.startsWith('Savunma')" class="warNotice" @click="openTab('army')">{{warNotice}} · Savaşa git →</button>

  <div v-show="tab==='divan'" class="divan-dock">
    <Rewards v-if="signed&&state.home" :request="request" @wear="wear=$event" @update="realmUpdate" @visit="visitReward"/>
    <RealmPanel ref="throne" v-if="signed&&ready&&state.home" :country="country" :centers="info.centers" :home="state.home" :key="'realm'+state.home" :request="request" :frontier="frontier" :title="title" @map="realmMap" @update="realmUpdate" @attack="pickTarget" @army="openTab('army')" @loot="showDivan('day')"/>
    <Guild v-if="signed&&state.home" :key="'guild'+state.home" ref="guild" :request="request" @divan="showDivan" @market="openTab('castle');estatePanel?.refresh()" @update="guildUpdate"/>
  </div>
  <!-- TAB 2: KALE -->
  <Estate ref="estatePanel" v-if="tab==='castle'" :initial="state.mine.includes(district)?district:state.home||0" :home="state.home" :province="province||byId.get(state.home||0)?.province_id||28" :regions="regions" :districts="info.districts" :title="title" :signed="signed" :admin="admin" :request="request" @go="viewMap" @update="syncCampaign"/>

  <!-- TAB 3: ORDU & SEFER -->
  <template v-else-if="tab==='army'">
    <Campaign @alert="warNotice=$event" @marching="startMarchWatch" ref="campaign" :frontier="frontier" :bonuses="state.bonuses" @pick="id=>select(id)" v-if="signed&&state.home" :target="district||(frontier[0]||0)" :bonus="state.bonuses[district||(frontier[0]||0)]||0" :adjacent="isAdjacent||(!district&&frontier.length>0)" :taken="state.taken.includes(district||(frontier[0]||0))" :title="title" :request="request" @select="viewMap" @changed="syncCampaign"/>
    <div v-else class="origins"><a v-if="!signed" href="#account">Ordu ve kuşatma için giriş yap</a><button v-else class="start" @click="viewMap()">Önce haritadan başlangıç ilçeni seç</button></div>
  </template>

  <!-- TAB 4: DİVAN & LONCA -->
  <template v-else-if="tab==='divan'">
    <Divan ref="divanPanel" v-if="signed&&state.home" :home="state.home" :initial="district||state.home" :regions="regions" :districts="info.districts" :request="request" @go="viewMap" @castle="openTab('castle')" @update="changedDivan"/>
    <div v-else class="origins"><a v-if="!signed" href="#account">Divan için giriş yap</a><button v-else class="start" @click="viewMap()">Önce haritadan başlangıç ilçeni seç</button></div>
  </template>

  <!-- TAB 1: HARİTA -->
  <div v-show="tab==='map'" class="map-screen">
  <div class="map-topbar">
    <div class="search">
      <Search :size="15"/>
      <input type="search" placeholder="Bölge ara…" aria-label="İl veya ilçe ara" v-model="query" @keydown.esc="query=''" @keydown.enter="matches[0]&&choose(matches[0].p,matches[0].id)">
      <div v-if="query.trim()" class="results">
        <button v-for="m in matches" :key="m.id||m.p" @click="choose(m.p,m.id)">{{m.text}}</button>
        <span v-if="!matches.length">Sonuç yok</span>
      </div>
    </div>
    <span v-if="signed&&ready" class="rank-pill"><Sparkles :size="13"/> {{rankInfo.title}} · {{rankInfo.count}}</span>
    <button v-if="signed&&ready&&!state.home&&state.starts.some(i=>!state.taken.includes(i))" class="next-cta" @click="select(state.starts.find(i=>!state.taken.includes(i))||0)">
      <Flag :size="14"/> Başlangıç Seç
    </button>
    <button v-else-if="signed&&ready&&recommendedTarget" class="next-cta" @click="pickTarget(recommendedTarget)">
      <Swords :size="14"/> {{title(recommendedTarget).split(' · ')[0]}}{{state.bonuses[recommendedTarget]?' +%'+state.bonuses[recommendedTarget]:''}}
    </button>
    <Exploration v-if="signed&&ready&&state.home&&tab==='map'" :get-map="()=>map" :centers="info.centers" :revealed-provinces="revealedProvinces" :fog="fogActive" :title="id=>id<=81?name(id):title(id)" :request="request" @update="syncCampaign" @loot="showDivan('day')"/>
  </div>
  <div class="frame">
    <div ref="host" class="world" aria-label="Etkileşimli Türkiye haritası"></div>
    <button class="reset" @click="choose(0)"><RotateCcw :size="15"/> Türkiye</button>
    <span v-if="!ready" class="loading">Harita hazırlanıyor…</span>

    <!-- IN-MAP LIVE MARCH COUNTDOWN HUD -->
    <Transition name="map-pop">
      <div v-if="activeMarch" class="map-march-hud">
        <div class="mm-row">
          <span class="mm-badge"><Swords :size="15"/> Ordu Yürüyüşte</span>
          <strong>{{ title(activeMarch.district_id) }}</strong>
          <span class="mm-eta">{{ marchRemaining }} sn</span>
          <button type="button" class="mm-btn" @click="stopMarchWatch();openTab('army')">Savaş Ekranı →</button>
        </div>
        <div class="mm-bar"><i :style="{ width: marchPct + '%' }"/></div>
      </div>
    </Transition>

    <!-- IN-MAP FLOATING DISTRICT ACTION OVERLAY (No below-map clutter!) -->
    <Transition name="map-pop">
      <div v-if="current&&districtPanelOpen" class="map-hud-card">
        <div class="mh-top">
          <div>
            <b>{{name(province)}} / {{current.name}}</b>
            <small>{{current.area.toLocaleString('tr-TR',{maximumFractionDigits:1})}} km²</small>
          </div>
          <button type="button" class="mh-close" aria-label="Kapat" @click="districtPanelOpen=false"><X :size="15"/></button>
        </div>

        <div class="mh-status">
          <template v-if="state.mine.includes(district)">
            <span class="mh-tag mine">Senin ilçen</span>
            <button v-if="signed" class="start mh-cta" @click="openTab('castle')"><Castle :size="15"/> {{district===state.home?'Ana Kaleye Gir':'Kaleye Git'}}</button>
          </template>
          <template v-else-if="signed&&state.home&&isAdjacent">
            <span class="mh-tag target">{{taken?'Oyuncu kalesi':'Sınır hedefi'}}</span>
            <span v-if="selectedProx" class="mh-tag" :class="selectedProx.bonus>=0?'mine':'neg'">
              {{selectedProx.km}} km · {{selectedProx.bonus>=0?'+%'+selectedProx.bonus:'−%'+Math.abs(selectedProx.bonus)}} · {{selectedProx.march}} sn
            </span>
            <button class="start mh-cta" @click="openTab('army')"><Swords :size="15"/> Kuşatma Hazırla{{state.bonuses[district]?' (+%'+state.bonuses[district]+')':''}}</button>
          </template>
          <span v-else-if="taken" class="mh-tag">Başka bir oyuncuya ait</span>
          <span v-else-if="!enabled" class="mh-tag">Sınır komşusu değil</span>
          <a href="#account" @click="remember" v-else-if="!signed" class="mh-link">Başlamak için giriş yap</a>
          <span v-else-if="state.home" class="mh-tag">Önce aradaki ilçeleri fethet</span>
          <button class="start mh-cta" v-else-if="!confirmId" @click="confirmId=district"><Flag :size="15"/> Burada başla</button>
          <div v-else class="mh-confirm">
            <small>Başlangıç ilçesi sonradan değiştirilemez.</small>
            <div>
              <button class="start mh-cta" :disabled="saving" @click="save()">Onayla</button>
              <button class="mh-cancel" :disabled="saving" @click="confirmId=0">Vazgeç</button>
            </div>
          </div>
          <button v-if="admin" class="setting mh-admin" :disabled="saving" @click="save(true)">{{enabled?'Başlangıca kapat':'Başlangıca aç'}}</button>
        </div>

        <Learning @passed="state.bonuses={...state.bonuses,[district]:$event}" :key="district+'-'+state.home+'-'+campaignRevision" :id="district" :name="current.name" :admin="admin" :signed="signed" :request="request" />

        <div v-if="revealedNearby.length" class="mh-neighbors">
          <small>Açık komşular</small>
          <div class="mh-chips">
            <button v-for="n in revealedNearby" :key="n" @click="select(n)">{{title(n).split(' · ')[0]}}</button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- IN-MAP COMPACT LEGEND -->
    <div class="map-legend">
      <b v-if="houseLands[district]!=null">{{['Mercan','Bozkır','Gökay'][houseLands[district]]}} Beyliği · +%12</b>
      <span>Seçili</span><span>Komşu</span><span>Başlangıç</span><span>Sahipli</span><span>Benim</span>
    </div>

    <!-- FLOATING IN-MAP START PICKER (ONLY BEFORE FOUNDING) -->
    <div v-if="signed&&!state.home&&ready" class="map-start-hud">
      <b><MapPinned :size="14"/> Başlangıç Seç</b>
      <div class="mh-chips">
        <button v-for="id in state.starts" :key="id" @click="select(id)">{{title(id).split(' · ')[0]}}{{state.taken.includes(id)?' · Dolu':''}}</button>
      </div>
    </div>

    <!-- FLOATING IN-MAP LIVE TRAFFIC -->
    <div v-if="signed&&ready&&state.home&&tab==='map'" class="map-traffic-dock">
      <Traffic :get-map="()=>map" :centers="info.centers" :title="title" :request="request" @update="syncCampaign"/>
    </div>
  </div>
  <p role="alert" v-if="fault" class="map-msg">{{fault}}</p>
  <p role="status" v-if="message" class="map-msg ok">{{message}}</p>
  <details v-if="admin&&ready" class="audit">
    <summary>Yönetici · Harita &amp; Başlangıç</summary>
    <div class="chips"><button v-for="id in state.starts" :key="id" @click="select(id)">{{title(id)}}</button></div>
  </details>
  </div>
</section>
</template>











<style scoped>
.map-topbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.map-topbar .search{flex:1 1 170px;min-width:140px}
.map-topbar .search svg{top:10px;left:10px;color:#b8d4cc}
.map-topbar .search input{height:34px;padding:4px 10px 4px 31px;font-size:13px;background:#133339;border:1px solid #446567;border-radius:9px;color:#f7efd9}
.map-start-hud{position:absolute;left:12px;top:12px;z-index:560;max-width:300px;padding:9px 11px;border-radius:12px;background:rgba(9,31,37,.92);backdrop-filter:blur(8px);border:1px solid rgba(244,200,117,.5);color:#ffe4a0}
.map-start-hud b{display:flex;align-items:center;gap:5px;font-size:12.5px;margin-bottom:6px}
.map-traffic-dock{position:absolute;right:12px;top:52px;z-index:540;max-width:min(340px,calc(100% - 24px));max-height:190px;overflow-y:auto}
.map-msg{margin:5px 0 0;font-size:12.5px;color:#ffb39d}
.map-msg.ok{color:#9bf2c6}
.divan-dock{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:6px;margin-bottom:6px;align-items:center}
.map-hud-card{position:absolute;left:12px;bottom:12px;z-index:600;width:min(320px,calc(100% - 24px));max-height:calc(100% - 56px);overflow-y:auto;padding:11px 12px;border-radius:14px;background:rgba(9,31,37,.93);backdrop-filter:blur(10px);border:1px solid rgba(244,200,117,.52);box-shadow:0 16px 40px rgba(0,0,0,.58);color:#fff4da}
.map-march-hud{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:620;width:min(520px,calc(100% - 24px));padding:10px 14px;border-radius:14px;background:rgba(36,16,18,.93);backdrop-filter:blur(10px);border:1px solid rgba(255,134,104,.65);box-shadow:0 12px 32px rgba(0,0,0,.55);color:#fff2dc}
.mm-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px}
.mm-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:rgba(255,112,84,.24);color:#ffba9e;font-weight:800;font-size:11.5px}
.mm-row strong{color:#fff5de;font-size:13.5px}
.mm-eta{padding:3px 9px;border-radius:999px;background:rgba(244,200,117,.18);color:#ffe299;font-weight:900;font-size:13px}
.mm-btn{padding:5px 10px;border-radius:8px;background:linear-gradient(135deg,#f5ce80,#d99a3c);color:#1f1608;font-size:12px;font-weight:800}
.mm-bar{height:5px;margin-top:8px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}
.mm-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#ff7d5c,#ffd77b);transition:width .4s linear}
.mh-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:8px}
.mh-top b{display:block;font-size:15px;color:#fff4da;line-height:1.2}
.mh-top small{float:none;display:block;font-size:11.5px;color:#a8c8c0;margin-top:2px}
.mh-close{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.08);color:#cfe0da;flex-shrink:0}
.mh-status{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}
.mh-tag{font-size:12px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.08);color:#d0e2dc}
.mh-tag.mine{background:rgba(212,142,67,.22);color:#ffd98a}
.mh-tag.neg{background:rgba(240,114,96,.22);color:#ffb6a4}
.mh-tag.target{background:rgba(98,185,171,.2);color:#9bf2e2}
.mh-cta{padding:8px 13px !important;font-size:13px !important;font-weight:800;border-radius:9px}
.mh-confirm{display:grid;gap:6px;width:100%}
.mh-confirm small{float:none;font-size:11.5px;color:#ffd8a6}
.mh-confirm div{display:flex;gap:6px}
.mh-cancel{padding:7px 10px;border-radius:8px;background:rgba(255,255,255,.1);color:#e6f2ee;font-size:12.5px}
.mh-admin{padding:6px 10px !important;font-size:11.5px !important}
.mh-link{color:#ffe299;font-size:13px;font-weight:700}
.mh-neighbors{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12)}
.mh-neighbors small{float:none;display:block;font-size:11px;color:#a4c5bd;margin-bottom:5px}
.mh-chips{display:flex;flex-wrap:wrap;gap:5px;max-height:74px;overflow-y:auto}
.mh-chips button{padding:4px 8px;border-radius:7px;background:#163d43;border:1px solid #486f70;color:#eef7f4;font-size:11.5px}
.mh-chips button:hover{background:#245960;border-color:#f4c875}
.map-legend{position:absolute;right:12px;bottom:12px;z-index:500;display:flex;flex-wrap:wrap;gap:6px 10px;padding:6px 10px;border-radius:999px;background:rgba(9,30,36,.84);backdrop-filter:blur(8px);border:1px solid rgba(244,200,117,.26);font-size:11px;color:#d6e5e0;pointer-events:none}
.map-legend span{display:inline-flex;align-items:center;gap:4px}
.map-legend span:before{content:'';width:8px;height:8px;border-radius:2px;background:#f4c875}
.map-legend span:nth-child(2):before{background:#62b9ab}
.map-legend span:nth-child(3):before{background:#a3bd7c}
.map-legend span:nth-child(4):before{background:#795966}
.map-legend span:nth-child(5):before{background:#d48e43}
@media(max-width:640px){.map-legend{display:none}}
@media(prefers-reduced-motion:no-preference){
  .map-pop-enter-active,.map-pop-leave-active{transition:opacity .2s ease,transform .2s cubic-bezier(.22,1,.36,1)}
  .map-pop-enter-from,.map-pop-leave-to{opacity:0;transform:translateY(10px) scale(.96)}
}
.momentum-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:11px 15px;margin:0 0 14px;border-radius:14px;background:linear-gradient(135deg,rgba(22,63,68,.92),rgba(11,36,42,.92));border:1px solid rgba(239,200,122,.32);box-shadow:0 8px 24px rgba(2,14,18,.28)}
.rank-box{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;color:#d6e6e1}
.rank-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe4a0;font-weight:700;font-size:12px}
.rank-box strong{color:#fff4da;font-size:14px}
.rank-box small{float:none;color:#a9c7c0;font-size:12px}
.rank-meter{width:92px;height:7px;border-radius:999px;background:#082026;overflow:hidden;border:1px solid rgba(255,255,255,.12)}
.rank-meter span{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#e4a948,#ffe08a);transition:width .4s ease}
.next-cta{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:10px;background:linear-gradient(135deg,#f5ce80,#e0a448);color:#1e180d;font-size:13px;font-weight:700;box-shadow:0 6px 16px rgba(224,164,72,.28)}
.next-cta:hover{filter:brightness(1.08);transform:translateY(-1px)}
@media(prefers-reduced-motion:no-preference){.village8{animation:arrive .6s ease-out}@keyframes arrive{from{opacity:.3;transform:translateY(14px)}}}
</style>
<style>
.warNotice{width:100%;padding:14px;border-radius:12px;background:#76372c;color:#ffe4ad;border:1px solid #d39560;margin:8px 0}
.home-pin8 svg{width:40px;height:42px;filter:drop-shadow(0 3px 3px #0c2327aa)}
@media(prefers-reduced-motion:no-preference){.home-pin8 svg{animation:hover8 2.2s ease-in-out infinite alternate}@keyframes hover8{to{transform:translateY(-5px)}}}
</style>










