<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref} from 'vue'
import {Gift,X,Hammer,Flag,Wheat,Play,Medal,Check} from 'lucide-vue-next'
import {playSfx} from './game/fx'
import Stronghold from './Stronghold.vue'
type Data={day:string,now:number,ads:boolean,quests:Record<string,boolean>,claimed:Record<string,string>,tokens:number,version:number,ticket:string|null,job:null|{site:string,end:number},perks:{power:number,speed:number,wear:string,sets:string[],days:number}}
const props=defineProps<{request:(path:string,body?:object)=>Promise<any>}>()
const emit=defineEmits<{wear:[name:string],update:[],visit:[place:string]}>()
const d=ref<Data>(),busy=ref(false),panel=ref<HTMLDialogElement>(),skins=ref(false),msg=ref(''),error=ref(''),preview=ref('classic')
const packs=[
 {key:'power',icon:Flag,title:'Sefer hazırlığı',desc:'+%5 güç · 24 saat içinde ilk tarafsız sıradan ilçede.',goal:'Komşu ticaretini tamamla',place:'castle'},
 {key:'speed',icon:Hammer,title:'Usta yardımı',desc:'Ana kalede bir inşaatı 60 sn hızlandıran kupon.',goal:'Üretimi topla',place:'castle'},
 {key:'supply',icon:Wheat,title:'Yol azığı',desc:'Depoya 20 erzak ve 10 odun.',goal:'Bir keşfi tamamla',place:'map'}
]
const sets=[{key:'classic',name:'Klasik',cost:0},{key:'palace',name:'Saray süsleri',cost:5},{key:'voyager',name:'Gezgin defteri',cost:8}]
const selected=computed(()=>sets.find(s=>s.key===preview.value)!)
const owned=computed(()=>!selected.value.cost||!!d.value?.perks.sets.includes(preview.value))
const count=computed(()=>Object.keys(d.value?.claimed||{}).length)
const test=navigator.userAgent.includes('FetihAdTest/18')
const android=test||navigator.userAgent.includes('FetihAd/18')
const pending=ref('')
let poll=0,timeout=0
function finish(){clearInterval(poll);clearTimeout(timeout);pending.value=''}
function show(){
 msg.value=error.value=''
 preview.value=d.value?.perks.wear||'classic'
 panel.value?.showModal()
 run()
}
function visit(place:string){panel.value?.close();emit('visit',place)}
function native(url:string){window.location.href='fetih://'+url}
async function run(action='view',extra:object={}){
 if(busy.value)return
 busy.value=true
 error.value=''
 try{
  const old=count.value
  const result:Data=await props.request('rewards',{action,...extra})
  d.value=result
  emit('wear',result.perks.wear)
  if(action==='ad'&&result.ticket){native('reward/'+result.ticket);return}
  if(pending.value&&result.claimed[pending.value]){finish();msg.value='Paket hesabına eklendi.'}
  if(action==='quest')msg.value='Görev ödülü alındı.'
  if(action==='view'&&pending.value&&result.claimed[pending.value])finish()
  if(action==='build')msg.value=result.job?'İnşaat hızlandı.':'İnşaat tamamlandı!'
  if(action==='equip')msg.value='Kale ve sancak görünümü değişti.'
  if(action!=='view'||(old<count.value&&panel.value?.open)){
   if(count.value===3&&old===2)msg.value+=' Günlük set tamamlandı, +1 sandık!'
   playSfx('chest')
   emit('update')
  }
 }catch(e){error.value=(e as Error).message;if(action==='ad')finish()}
 finally{busy.value=false}
}
function watchAd(key:string){
 pending.value=key
 msg.value='AdMob açılıyor…'
 timeout=window.setTimeout(()=>{finish();msg.value='Paketleri yenileyerek durumu kontrol edebilirsin.'},120000)
 if(test)native('reward/'+'0'.repeat(64))
 else run('ad',{card:key})
}
function result(e:Event){
 const value=(e as CustomEvent).detail
 if(value==='pending'){
  msg.value='Google doğrulaması bekleniyor. Onay gelince ödül otomatik eklenir.'
  run()
  clearInterval(poll)
  poll=window.setInterval(()=>run(),4000)
 }else{
  finish()
  msg.value=value==='test'?'Test reklamı tamamlandı. Gerçek ödül için görevleri kullan.':value==='closed'?'Reklam kapandı.':'Reklam hazır değil. Görev yolunu kullanabilirsin.'
 }
}
onMounted(()=>{run();window.addEventListener('fetih-ad',result)})
onUnmounted(()=>{finish();window.removeEventListener('fetih-ad',result)})
defineExpose({show})
</script>
<template>
<button class="open18" @click="show"><Gift :size="18"/> Destekler ve paketler <b>{{count}} / 3</b></button>
<Teleport to="body">
<dialog class="shop18" ref="panel" aria-label="Destekler" @click.self="panel?.close()">
 <div class="body18">
  <div class="line18"><h2><Gift/> Destekler</h2><button @click="panel?.close()" aria-label="Kapat"><X :size="18"/></button></div>
  <nav><button :aria-pressed="!skins" @click="skins=false;msg=''">Günlük paketler</button><button :aria-pressed="skins" @click="skins=true;msg=''">Kale görünümleri</button></nav>
  <b v-if="error" role="alert">{{error}}</b><b v-if="msg" role="status">{{msg}}</b>
  <template v-if="d">
   <template v-if="!skins">
    <div class="line18"><b>{{count}} / 3 paket · +1 sandık</b><span>{{d.perks.days}} tam set</span></div>
    <progress :value="count" max="3"/>
    <small>Her üçüncü tam set +3 madalya. Gece yarısı TSİ yenilenir. Görev ve reklam aynı günlük hakkı kullanır.</small>
    <article v-for="p in packs" :key="p.key" :class="p.key">
     <div class="line18"><b><component :is="p.icon" :size="20"/>{{p.title}}</b><b v-if="d.claimed[p.key]"><Check :size="16"/> Alındı</b></div>
     <span>{{p.desc}}</span>
     <small v-if="p.key==='power'&&d.perks.power>d.now">Hazır · {{new Date(d.perks.power*1000).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}} TSİ saatine kadar</small>
     <div v-if="!d.claimed[p.key]&&!(p.key==='power'&&d.perks.power>d.now)" class="line18">
      <button v-if="d.quests[p.key]" class="gold" :disabled="busy||!!pending" @click="run('quest',{card:p.key})">Görev ödülünü al</button>
      <button v-else @click="visit(p.place)">{{p.goal}} →</button>
      <button v-if="android&&(d.ads||test)" class="gold" :disabled="!!pending||busy" @click="watchAd(p.key)"><Play :size="14"/>{{test?'Test reklamı':'İzle ve kazan'}}</button>
     </div>
     <button v-if="p.key==='speed'&&d.perks.speed" :disabled="busy" @click="d.job?run('build',{version:d.version}):visit('castle')">{{d.job?'Kuponu kullan':'İnşaata git'}} · {{d.perks.speed}} kupon</button>
    </article>
    <small v-if="test">AdMob test gösterimleri ödül vermez.</small>
    <small v-else-if="!android||!d.ads">Bu cihazda paketler ücretsiz görevlerle açılır.</small>
    <div class="line18"><button v-if="android" @click="native('privacy')">Reklam gizliliği</button><button @click="run()" :disabled="busy">Yenile</button></div>
   </template>
   <template v-else>
    <svg class="sample18" viewBox="0 0 540 300" role="img" aria-label="Kale önizlemesi">
     <circle cx="365" cy="108" r="80" fill="#ffcb79"/>
     <path d="M0 171L110 75 189 166 307 99 420 189 540 115V300H0" fill="#3c484c"/>
     <path d="M0 234Q261 201 540 243V300H0" fill="#15353b"/>
     <Stronghold transform="translate(270 271) scale(.77)" :theme="preview" :health="1" :level="4" left right/>
    </svg>
    <nav><button v-for="set in sets" :key="set.key" @click="preview=set.key;msg=''" :aria-pressed="preview===set.key">{{set.name}}</button></nav>
    <div class="line18"><b><Medal/> {{d.tokens}} madalya</b>
    <button class="gold" :disabled="busy||preview===d.perks.wear||(!owned&&d.tokens<selected.cost)" @click="run('equip',{style:preview,buy:!owned})">{{preview===d.perks.wear?'Kullanılıyor':owned?'Kuşan':selected.cost+' madalyayla aç'}}</button></div>
    <small>Görünümler kalıcıdır. Kale ve zafer sancağını değiştirir. Savaş gücü aynı kalır.</small>
   </template>
  </template>
 </div>
</dialog>
</Teleport>
</template>
<style scoped>
.open18{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;color:#ffe4a6;border:1px solid #a8844a;background:linear-gradient(115deg,#66402a,#1a4444);font-size:14px;border-radius:11px;padding:11px;margin:6px 0;cursor:pointer}
.open18 b{border-radius:10px;background:#132e35;padding:3px 9px}
.shop18{margin:auto;width:min(540px,95vw);max-height:92dvh;background:#0a242a;border:1px solid #b89254;color:#f7efd7;border-radius:20px;padding:0;overscroll-behavior:contain}
.shop18::backdrop{background:#02161cce;backdrop-filter:blur(4px)}
.body18,.shop18 article{display:grid;gap:12px;padding:clamp(11px,3vw,20px);grid-template-columns:minmax(0,1fr)}
.body18{background:radial-gradient(ellipse at top,#215550,transparent 60%)}
.shop18 article{background:linear-gradient(130deg,#573835,#302635);border:1px solid #967153;border-radius:13px}
.shop18 .speed{background:linear-gradient(125deg,#374569,#1a2d3b);border-color:#426281}
.shop18 .supply{background:linear-gradient(125deg,#295848,#0c3033);border-color:#417568}
.line18,.shop18 b,.shop18 button,.shop18 nav,.shop18 h2{display:flex;align-items:center;justify-content:center;gap:7px}
.line18{justify-content:space-between;flex-wrap:wrap}
.shop18 button{padding:9px 12px;font:600 13px system-ui;background:#102f33;color:#fff0c5;border-radius:10px;border:1px solid #638282}
.shop18 h2{margin:0;font: bold 22px Georgia,serif}
.shop18 b,.shop18 h2{color:#ffdb93}
.shop18 nav button{flex:1;padding:9px 4px}
.shop18 .gold,.shop18 [aria-pressed=true]{background:linear-gradient(#ffdf99,#daa44d);color:#332511}
.shop18 button:disabled{opacity:.6}
.shop18 small{color:#c4dcd6;line-height:1.45}
.shop18 progress,.sample18{width:100%;accent-color:#edbb64}
.sample18{background:linear-gradient(#233951,#ec985f);border-radius:13px}
.shop18 [role=alert]{color:#ffae98}
</style>

