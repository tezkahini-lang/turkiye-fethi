<script setup lang="ts">
import type {FeatureCollection,Position} from 'geojson'
import {computed,onMounted,onBeforeUnmount,ref} from 'vue'
import {Shield,Crown,Sun,CloudRain,Snowflake,CloudFog,Star,Flag,X,Moon,Flame,Feather} from 'lucide-vue-next'
import Stronghold from './Stronghold.vue'
import WeatherVeil from './WeatherVeil.vue'
import {playSfx,heroTitle} from './game/fx'
type Raid={start:number,end:number,house:number,score:number,signs:number[],orders:Record<number,boolean>}
type State={sky:number,now:number,land:number,lands:Record<number,number>,keep:number,heroes:string[],wallet:Record<string,number>,today:string,notice:string,next:number,raid:Raid|null,report:null|{won:boolean,text:string,score:number},wins:number,seals:number,empire:string,tribute:string,streak:number}
const props=defineProps<{country:FeatureCollection,home:number,centers:Record<string,number[]>,request:(path:string,body?:object)=>Promise<any>,frontier:number[],title:(id:number)=>string}>()
const emit=defineEmits<{map:[lands:Record<number,number>,sky:number],update:[],army:[],attack:[id:number],loot:[]}>()
const tabs=[['Savunma',Shield],['Beylikler',Flag],['Efsaneler',Star],['Taht',Crown]] as const
const houses=['Mercan','Bozkır','Gökay']
const colors=['#ff908d','#ffbd59','#87baff']
const signs=[['Hilal',Moon],['Güneş',Sun],['Yıldız',Star]] as const
const skies=[['Güneş',Sun,'Keşif süresi −%10'],['Yağmur',CloudRain,'Keşif süresi +%10'],['Kar',Snowflake,'Keşif süresi +%20'],['Sis',CloudFog,'Keşif başına +6 altın']] as const
const heroes=[['Umay',Feather,'+%16 sefer gücü. Kadrodayken beylik savunmasına +1 puan.'],['Alaz',Flame,'Komuta ettiği seferlere +%22 güç.']] as const
const d=ref<State>(),tab=ref(0),name=ref(''),dialog=ref<HTMLDialogElement>(),now=ref(0),busy=ref(false),message=ref(''),error=ref('')
const a=computed(()=>d.value?.raid)
const wave=computed(()=>a.value?Math.min(5,Math.floor((now.value-a.value.start)/15)):0)
const clock=(n:number)=>Math.floor(Math.max(0,n)/60)+' dk '+Math.max(0,n)%60+' sn'
const health=computed(()=>!a.value?1:Math.max(.1,1-Math.max(0,wave.value-a.value.score)*.18))
const borders=computed(()=>props.frontier.filter(id=>d.value?.lands[id]!=null))
const focus=ref(-1)
const xy=([lon,lat]:Position)=>[Math.round((lon-25.1)*34),Math.round((42.6-lat)*44)]
const outline=computed(()=>props.country.features.map(f=>{
 const g=f.geometry
 const rings=g.type==='Polygon'?g.coordinates:g.type==='MultiPolygon'?g.coordinates.flat():[]
 return rings.map(r=>'M'+r.map(p=>xy(p).join(',')).join('L')+'Z').join('')
}))
const settlements=computed(()=>Object.entries(d.value?.lands||{}).map(([id,house])=>({id:+id,house,point:xy(props.centers[id])})))
const capital=computed(()=>xy(props.centers[props.home]))
let timer=0,offset=0,next=0,closed=false
function show(i:number){
 tab.value=i;message.value=error.value=''
 if(!dialog.value?.open){dialog.value?.showModal();sync()}
 playSfx('click')
}
defineExpose({defend:()=>show(0)})
let lastTick=0
function tick(){
 if(document.hidden)return
 const ts=Date.now()
 const activeRaid=!!a.value||!!dialog.value?.open
 if(!activeRaid&&ts-lastTick<5000)return
 lastTick=ts
 const before=wave.value
 now.value=Math.floor(ts/1000)+offset
 if(a.value&&before!==wave.value&&dialog.value?.open&&tab.value===0)playSfx('click')
 if(now.value>=next)sync()
}
async function sync(action='view',body:object={}){
 if(busy.value||closed)return
 busy.value=true
 try{
  const old=d.value
  const s:State=await props.request('realm',{action,...body})
  if(closed)return
  error.value=''
  offset=s.now-Math.floor(Date.now()/1000)
  now.value=s.now
  d.value=s
  if(s.notice)message.value=s.notice
  else if(action!=='view')message.value=''
  if(s.raid&&!old?.raid){playSfx('horn');message.value=''}
  if(old?.raid&&!s.raid)playSfx(s.report?.won?'victory':'horn')
  if(action==='guard')playSfx(s.raid?.orders[wave.value]?'coin':'click')
  if(action==='found'||action==='recruit')playSfx('victory')
  emit('map',s.lands,s.sky)
  if(action!=='view'||(old?.raid&&!s.raid))emit('update')
  next=Math.min(s.now+25,s.raid?.end??s.next,s.now+900-s.now%900)
 }catch(e){error.value=(e as Error).message;next=now.value+4}
 finally{busy.value=false}
}
function guard(sign:number){
 if(a.value)sync('guard',{start:a.value.start,wave:wave.value,sign})
}
onMounted(()=>{tick();timer=window.setInterval(tick,1000)})
onBeforeUnmount(()=>{closed=true;clearInterval(timer)})
</script>
<template>
<div class="realm15">
 <button v-for="([label,icon],i) in tabs" :key="label" :class="{alarm:!i&&a}" @click="show(i)">
  <component :is="icon" :size="17"/>{{!i&&a?'Kuşatma · '+Math.max(0,a.end-now)+' sn':label}}
 </button>
 <button v-if="d" @click="show(1)"><component :is="skies[d.sky][1]" :size="17"/>{{skies[d.sky][0]}}</button>
</div>
<Teleport to="body">
<dialog class="throne" ref="dialog" aria-label="Hükümdarlık" @click.self="dialog?.close()">
 <div class="content15">
  <div class="row"><h2>{{d?.empire?d.empire+' İmparatorluğu':'Hükümdarlık'}}</h2><button aria-label="Kapat" @click="dialog?.close()"><X :size="19"/></button></div>
  <div class="realm15"><button v-for="([label,icon],i) in tabs" :key="label" :aria-pressed="tab===i" @click="show(i)"><component :is="icon" :size="16"/>{{label}}</button></div>
  <b v-if="error" role="alert">{{error}}</b>
  <b v-if="message" role="status">{{message}}</b>
  <template v-if="d">
   <template v-if="tab===0">
    <div class="row"><b>{{a?houses[a.house]+' Beyliği kuşatıyor':'Başkent nöbeti'}}</b><b>{{a?clock(a.end-now):'Sonraki kuşatma · '+clock(d.next-now)}}</b></div>
    <svg class="ramparts" viewBox="0 0 800 330" role="img" aria-label="Başkent ve yaklaşan beylik sancakları">
     <defs><linearGradient id="twilight15" x2="0" y2="1"><stop stop-color="#192842"/><stop offset=".45" stop-color="#ac594d"/><stop offset=".65" stop-color="#ffbd6c"/><stop offset="1" stop-color="#5c3c43"/></linearGradient></defs>
     <rect width="800" height="330" fill="url(#twilight15)"/>
     <circle cx="173" cy="127" r="57" fill="#ffdc92"/>
     <path d="M0 120L70 89 144 159 312 94 410 150 590 90 710 138 800 70V330H0" fill="#644455"/>
     <path d="M0 182L141 140 283 200 450 142 670 184 800 136V330H0" fill="#363646"/>
     <path d="M0 215Q400 185 800 218V330H0" fill="#273436"/>
     <path d="M385 244H421L561 330H205Z" fill="#80604a"/>
     <g fill="#152632"><path v-for="i in 30" :key="i" :transform="'translate('+i*28+' '+(221+i%4*5)+') scale('+(0.55+i%5*.14)+')'" d="M0-70l-15 40 7-4-14 26h44L8-34l8 4Z"/></g>
     <Stronghold transform="translate(400 253) scale(.74)" :health="health" :left="health>.54" :right="health>.3" :level="d.keep"/>
     <g v-if="a">
      <g v-for="i in 14" :key="i" :transform="'translate('+((i%2?0:800)+(i%2?1:-1)*(i*12+(1-(a.end-now)/90)*160))+' '+(295+i%3*18)+')'">
       <g class="march15"><path d="M-14 17L-8-15 8-15 14 17Z" fill="#171b2a"/><circle cy="-20" r="9" fill="#374358"/>
        <path d="M-10-20H10M-8-4H8" stroke="#daa46d" stroke-width="3"/>
        <path d="M13 7V-63" stroke="#342125" stroke-width="4"/><path d="M14-62L52-58 40-46 49-36 14-39Z" :fill="colors[a.house]"/>
       </g>
      </g>
     </g>
     <WeatherVeil/>
    </svg>
    <template v-if="a">
     <div class="row"><b>Dalga {{wave+1}} / 6</b><strong>Savunma {{a.score}} / 4</strong><b>{{15-(now-a.start)%15}} sn</b></div>
     <progress :value="a.score" max="4"/>
     <div class="order" :key="wave"><component :is="signs[a.signs[wave]][1]" :size="28"/> {{a.orders[wave]===undefined?'Eşleştir · '+signs[a.signs[wave]][0]:a.orders[wave]?'Dalga durduruldu':'Dalga geçildi'}}</div>
     <div class="row"><button v-for="([label,icon],i) in signs" :key="label" :disabled="busy||a.orders[wave]!==undefined||now>=a.end" @click="guard(i)"><component :is="icon" :size="20"/>{{label}}</button></div>
    </template>
    <template v-else>
     <strong v-if="d.report">Son savunma · {{d.report.text}}</strong>
     <button class="gold" :disabled="busy||d.next-now>1500" @click="sync('challenge')">{{d.next-now>1500?'Dinlenme · '+clock(d.next-now-1500):'Meydan oku · 90 sn'}}</button>
    </template>
    <small>6 dalgada 4 puan topla. Kale her 3 seviyede +1 puan verir. Tüm başlangıç bonusları en fazla 2 puan. Yenilgide rakip boş bir ilçeye daha yayılabilir.</small>
    <div class="row"><b>{{d.streak}} zafer serisi · Her 3. zaferde 3 sandık</b><button @click="dialog?.close();emit('loot')">Sandıklar</button></div>
   </template>
   <template v-else-if="tab===1">
    <article><b>{{skies[d.sky][0]}} · {{skies[d.sky][2]}}</b><small>Hava ve sınır değişimine {{clock(900-now%900)}}</small></article>
    <svg class="strategic" viewBox="0 0 680 325" role="img" aria-label="Beylik toprakları ve başkentin">
     <path v-for="(p,n) in outline" :key="n" :d="p" fill="#27505a" stroke="#0e333c" stroke-width="1.3" fill-rule="evenodd"/>
     <g v-for="t in settlements" :key="t.id" :transform="'translate('+t.point.join(' ')+')'" :opacity="focus===-1||focus===t.house?1:.14">
      <title>{{title(t.id)}} · {{houses[t.house]}}</title>
      <circle r="11" :fill="colors[t.house]" opacity=".35"/>
      <circle r="5" :fill="colors[t.house]" stroke="#172431" stroke-width="1.2"/>
     </g>
     <g :transform="'translate('+capital.join(' ')+')'">
      <path d="M-11 -5L-7 9H7L11-5 4-1 0-11-4-1Z" fill="#ffe9a2" stroke="#35241e" stroke-width="2"/>
     </g>
    </svg>
    <small>Taç başkentin. Bir beyliği seçerek ilçelerini gör.</small>
    <article v-for="(house,i) in houses" :key="house">
     <div class="row"><button :aria-pressed="focus===i" :style="{color:colors[i]}" @click="focus=focus===i?-1:i">{{house}} Beyliği</button>{{Object.values(d.lands).filter(n=>n===i).length}} / 36 ilçe</div>
     <small v-if="focus===i">{{settlements.filter(t=>t.house===i).map(t=>title(t.id)).join(' • ')||'Toprağı kalmadı'}}</small>
     <button v-for="id in borders.filter(x=>d?.lands[x]===i).slice(0,3)" :key="id" @click="dialog?.close();emit('attack',id)">{{title(id).split(' · ')[0]}} · Sefer</button>
     <small v-if="!borders.some(x=>d?.lands[x]===i)">Henüz ortak sınır yok.</small>
    </article>
    <small>Beylik kalelerinin canı %12 fazla. Ele geçirince ek bir sandık kazanırsın.</small>
   </template>
   <template v-else>
    <small>{{d.wallet.gold}} altın · {{d.wallet.food}} erzak · {{d.wallet.wood}} odun · {{d.wallet.stone}} taş</small>
    <template v-if="tab===2">
     <b>{{d.seals}} mühür · Her başarılı savunmada +1</b>
     <article v-for="([hero,icon,skill],i) in heroes" :key="hero" :class="{fire:i}">
      <div class="row"><component :is="icon" :size="33"/><h2>{{heroTitle(hero)}}</h2><b>Efsanevi</b></div>
      <span>{{skill}}</span>
      <button v-if="d.heroes.includes(hero)" @click="dialog?.close();emit('army')">Orduda seç</button>
      <button v-else class="gold" :disabled="busy||!d.seals" @click="sync('recruit',{hero})">Çağır · 1 mühür + malzeme</button>
     </article>
     <small>Her kahraman için 80 altın, 30 erzak, 25 odun ve 15 taş.</small>
    </template>
    <template v-else>
     <article class="royal"><Crown :size="42"/><h2>{{d.empire||'İmparatorluk fermanı'}}</h2>
      <b>Yeni seferlere +%5 güç · Savunmaya +1 puan</b>
      <small>Günlük 40 altın + her ilçe için 5 altın. En fazla 200 altın.</small>
     </article>
     <button v-if="d.empire" class="gold" :disabled="busy||d.tribute===d.today" @click="sync('tribute')">{{d.tribute===d.today?'Bugünkü vergi toplandı':'Vergiyi topla'}}</button>
     <template v-else>
      <div class="row"><b>İlçe {{d.land}} / 5</b><b>Kale {{d.keep}} / 2</b><b>Savunma {{d.wins}} / 2</b></div>
      <input v-model.trim="name" aria-label="İmparatorluğun adı" placeholder="İmparatorluğun adı" maxlength="22"/>
      <small>250 altın · 100 erzak · 80 odun · 60 taş</small>
      <button class="gold" :disabled="busy||d.land<5||d.keep<2||d.wins<2||name.length<3" @click="sync('found',{name})">İmparatorluğu kur</button>
     </template>
    </template>
   </template>
  </template>
 </div>
</dialog>
</Teleport>
</template>
<style scoped>
.realm15,.row,.realm15 button,.throne button,.order{display:flex;align-items:center;justify-content:center;gap:7px}
.realm15{margin:0 0 6px}
.realm15 button,.throne button,.throne input{color:#f9eac7;font-family:inherit;border:1px solid #537071;border-radius:9px;padding:6px 9px;font-size:12.5px;background:linear-gradient(#204f54,#0d303a);cursor:pointer}
.realm15 button{flex:1;min-width:0}
.realm15 svg,.throne b,.throne h2,.royal svg{color:#ffcf76}
.throne{padding:0;color:#e5f4ed;background:#0a222d;width:min(570px,96vw);border:1px solid #cc9b54;border-radius:18px;margin:auto;max-height:93dvh;overscroll-behavior:contain}
.throne::backdrop{background:#020f17cb;backdrop-filter:blur(4px)}
.throne .row{justify-content:space-between;flex-wrap:wrap}
.throne .row button{flex:auto}
.throne .row button[aria-label]{flex:0}
.throne .content15,.throne article{display:grid;grid-template-columns:minmax(0,1fr);padding:clamp(10px,3vw,20px);gap:13px;background:radial-gradient(ellipse at top,#1b424b,transparent 70%)}
.throne .realm15{margin:0}
.throne article{background:linear-gradient(140deg,#1b4b4e,#0a2731);border:1px solid #497576;border-radius:14px}
.throne .fire,.throne .royal{background:radial-gradient(ellipse at top,#78462f,#30252b);border-color:#a87449}
.throne .royal{text-align:center;justify-items:center}
.throne h2{font: bold 23px Georgia,serif;margin:0;overflow-wrap:anywhere}
.throne .gold,.realm15 [aria-pressed=true]{background:linear-gradient(#ffdf99,#d69b40);color:#281f13}
.realm15 [aria-pressed=true] svg{color:inherit}
.throne button:disabled{opacity:.55;cursor:default}
.realm15 button:hover,.throne button:enabled:hover{border-color:#ffd381}
.throne small{line-height:1.55;color:#bfd8d5}
.strategic{width:100%;background:radial-gradient(#18434b,#081f2b);border-radius:14px}.throne article button[aria-pressed=true]{border-color:currentColor}.throne .ramparts{width:100%;border-radius:12px;border:1px solid #c48358}
.throne progress{width:100%;accent-color:#60ddae}
.order{color:#ffe2a6;font-weight:700}
.realm15 .alarm{background:#903728;border-color:#ff9278}
.throne [role=alert]{color:#ff9982}
.march15{animation:stride .45s infinite alternate}
@keyframes stride{to{transform:translateY(-4px)}}
@media(max-width:720px){.realm15 button{font-size:11px;flex-direction:column;padding:7px 2px}.realm15{gap:3px}.throne .row button{padding:8px;font-size:12px}}
@media(prefers-reduced-motion:reduce){.march15{animation:none}}
</style>

