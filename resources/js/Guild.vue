<script setup lang="ts">
import {computed,ref,onBeforeUnmount,onMounted} from 'vue'
import {Castle,Flag,Handshake,Gift,X,RefreshCw,Crown,Shield,Store,Users,Trophy} from 'lucide-vue-next'
import {playSfx} from './game/fx'
type Team={id:number,name:string,leader_id:number,hall:number,contributions:number}
type Row={id:number,name:string,points:number,rank:number}
type Run={id:number,score:number,ends:number,target:number}
type Pact={id:number,kind:string,receiver:number,sender:number,expires:number,accepted:boolean}
type Data={id:number,ms:number,week:string,team:Team|null,teams:Team[],pacts:Pact[],version:number,
 run:Run|null,active:boolean,left:number,solo:Row[],group:Row[],mine:Row|null,ours:Row|null,last:number|null,
 rewards:Record<string,number>,claimed:string[]}
const props=defineProps<{request:(path:string,body?:object)=>Promise<any>}>()
const emit=defineEmits<{divan:[page:string],update:[action:string],market:[]}>()
const tabs=[
 {id:'hall',name:'Ortak kale',icon:Castle},{id:'race',name:'Turnuva',icon:Flag},
 {id:'peace',name:'Diplomasi',icon:Handshake},{id:'trade',name:'Ticaret',icon:Store},
 {id:'prizes',name:'Ödüller',icon:Gift}]
const modal=ref<HTMLDialogElement>(),panel=ref('hall'),data=ref<Data>(),busy=ref(false),notice=ref(''),error=ref('')
const clock=ref(0),offset=ref(0),board=ref<'solo'|'group'>('solo')
const team=computed(()=>data.value?.team)
const leader=computed(()=>team.value?.leader_id===data.value?.id)
const run=computed(()=>data.value?.run)
const remaining=computed(()=>Math.max(0,(run.value?.ends||0)-clock.value))
const racing=computed(()=>data.value?.active && remaining.value>0)
const partners=computed(()=>data.value?.teams.filter(t=>t.id!==team.value?.id)??[])
const pactWith=(id:number)=>data.value?.pacts.find(p=>p.kind===panel.value&&(p.receiver===id||p.sender===id))
const deals=computed(()=>partners.value.map(t=>({t,p:pactWith(t.id)})).sort((a,b)=>Number(!!b.p)-Number(!!a.p)))
const prizes=[{id:'solo',title:'10 kişisel puan',count:'1'},{id:'group',title:'25 ittifak puanı ve kişisel katkı',count:'2'},{id:'rank',title:'Geçen hafta dünyada ilk 10',count:'2 · İlk üçe 4'}]
function badge(tab:string){
 const d=data.value
 if(!d)return 0
 if(tab==='prizes')return prizes.filter(p=>d.rewards[p.id]&&!d.claimed.includes(p.id)).length
 if(tab==='hall')return d.team&&d.team.hall<5&&d.team.contributions>=3*d.team.hall?1:0
 if(tab==='race')return d.left
 return d.pacts.filter(p=>p.kind===tab&&!p.accepted&&p.receiver===d.team?.id).length
}
function tick(){clock.value=Date.now()+offset.value}
let timer:number,refreshTimer:number
onMounted(()=>{
 act()
 refreshTimer=window.setInterval(()=>{if(!document.hidden&&!modal.value?.open)act()},60000)
 timer=window.setInterval(()=>{
  if(!modal.value?.open)return
  tick()
  if(data.value?.active&&!remaining.value&&!busy.value){
   data.value.active=false
   playSfx('horn')
   act()
  }
 },80)
})
onBeforeUnmount(()=>{clearInterval(timer);clearInterval(refreshTimer)})
function show(id:string){
 panel.value=id
 notice.value=error.value=''
 if(!modal.value?.open)modal.value?.showModal()
 modal.value?.scrollTo(0,0)
 playSfx('click')
 if(!racing.value||run.value!.ends<=Date.now()+offset.value)act()
}
function divan(page:string){modal.value?.close();emit('divan',page)}
function market(){modal.value?.close();emit('market')}
async function act(action='view',params:object={}){
 if(busy.value)return
 busy.value=true
 error.value=''
 try{
  const old=data.value
  if(action==='donate')await props.request('divan',{action,version:old?.version,province:28})
  const response=await props.request('guild',{action:action==='donate'?'view':action,team:team.value?.id, ...params})
  offset.value=response.ms-Date.now()
  tick()
  if(action==='hit'&&old){
   if(response.run.score>old.run!.score)playSfx('coin')
   old.run=response.run
   return
  }
  data.value=response
  const messages:Record<string,string>={raise:'Ortak kale yükseldi!',donate:'Bağış hazineye eklendi.',offer:'Teklif gönderildi.',accept:'Anlaşma yürürlüğe girdi.',dismiss:'Teklif kapatıldı.',claim:'Sandıklar hazineye eklendi!'}
  notice.value=messages[action]||''
  if(notice.value){playSfx(action==='raise'||action==='claim'?'victory':'coin');emit('update',action)}
  if(action==='start')playSfx('horn')
 }catch(e){
  error.value=(e as Error).message
  if(action==='hit'&&data.value){data.value.active=false;window.setTimeout(()=>act(),300)}
 }finally{busy.value=false}
}
function hit(i:number){
 const r=run.value
 if(!r||busy.value||!racing.value)return
 if(i!==r.target){playSfx('click');return}
 act('hit',{target:i,run:r.id,score:r.score})
}
defineExpose({refresh:()=>act()})
</script>
<template>
<nav class="guild-strip" aria-label="İttifak merkezi">
 <button v-for="t in tabs" :key="t.id" @click="show(t.id)"><component :is="t.icon" :size="19"/>{{t.name}}<sup v-if="badge(t.id)">{{badge(t.id)}}</sup></button>
</nav>
<Teleport to="body">
<dialog class="guild" ref="modal" aria-label="İttifak merkezi" @click.self="modal?.close()">
 <div class="guild-body">
 <header><Crown/><strong>{{team?.name||'İttifak merkezi'}}</strong>
 <button :disabled="busy" aria-label="Yenile" @click="act()"><RefreshCw :size="17"/></button>
 <button aria-label="Kapat" @click="modal?.close()"><X :size="19"/></button></header>
 <nav class="guild-strip">
  <button v-for="t in tabs" :key="t.id" :aria-pressed="panel===t.id" @click="show(t.id)"><component :is="t.icon" :size="19"/>{{t.name}}</button>
 </nav>
 <p role="alert" v-if="error">{{error}}</p><p role="status" v-if="notice">{{notice}}</p>
 <template v-if="data">
 <section v-if="panel==='race'">
  <div class="row"><h2>Sancak yarışı</h2><b>{{data.left}} / 3 hak</b></div>
  <template v-if="racing&&run">
   <div class="row" :class="{urgent:remaining<5000}"><strong :key="run.score" class="score">{{run.score}} puan {{run.score>=25?'· Sancaktar':run.score>=10?'· Hedef aşıldı':''}}</strong><b>{{(remaining/1000).toFixed(1)}} sn</b></div>
   <progress max="15000" :value="remaining"/>
   <div class="arena"><button v-for="i in 9" :key="i" :class="{target:run.target===i-1}" :aria-label="run.target===i-1?'Altın sancak':'Kalkan'" @click="hit(i-1)">
    <Flag v-if="run.target===i-1" fill="currentColor" :size="34"/><Shield v-else :size="26"/>
   </button></div>
  </template>
  <template v-else>
   <div class="hero"><Flag :size="38"/><strong v-if="run">Son tur · {{run.score}} puan</strong>
    <p>15 saniyede altın sancağı yakala. Her isabet sana {{team?'ve ittifakına ':''}}1 puan kazandırır.</p>
    <button class="gold" :disabled="busy||!data.left" @click="act('start')">{{data.left?'Yarışı başlat':'Haklar gece yarısı yenilenir'}}</button>
   </div>
   <div class="row"><button v-for="k in (['solo','group'] as const)" :key="k" :aria-pressed="board===k" @click="board=k">{{k==='solo'?'Dünya':'İttifaklar'}} · {{(k==='solo'?data.mine:data.ours)?.points||0}} puan</button></div>
   <strong v-if="board==='solo'?data.mine:data.ours">Sıran · #{{(board==='solo'?data.mine:data.ours)?.rank}}</strong>
   <small>{{data.week}} haftası · İlk 10 · Pazartesi 00.00 TSİ</small>
   <div v-for="r in data[board]" :key="r.id" class="row item" :class="{mine:r.id===(board==='solo'?data.id:team?.id)}"><Trophy v-if="r.rank===1" :size="17"/><strong>{{r.rank}}. {{r.name}}</strong><b>{{r.points}}</b></div>
   <p v-if="!data[board].length">İlk puanı sen kazan!</p>
   <button @click="show('prizes')"><Gift/> Turnuva ödülleri</button>
  </template>
 </section>
 <section v-else-if="panel==='prizes'">
  <h2>Haftalık ganimet</h2>
  <div class="row"><b>Sen · {{data.mine?.points||0}}</b><b>İttifak · {{data.ours?.points||0}}</b><b>Geçen hafta · {{data.last?'#'+data.last:'—'}}</b></div>
  <div class="row item" v-for="p in prizes" :key="p.id">
   <strong>{{p.title}}<small>{{data.rewards[p.id]||p.count}} sandık</small></strong>
   <button class="gold" :disabled="busy||!data.rewards[p.id]||data.claimed.includes(p.id)" @click="act('claim',{prize:p.id})">{{data.claimed.includes(p.id)?'Alındı':data.rewards[p.id]?'Ödülü al':'Kilitli'}}</button>
  </div>
  <small>Pazartesi 00.00 TSİ öncesinde ödüllerini al. Eşit puanda küçük oyuncu numarası öne geçer.</small>
  <div class="row"><button @click="show('race')"><Flag/> Yarışa git</button><button @click="divan('day')"><Gift/> Sandık aç</button></div>
 </section>
 <section v-else-if="!team" class="hero">
  <Users :size="45"/><h2>Birlik kur</h2>
  <p>Ortak kaleni yükselt, başka ittifaklarla barış ve ticaret anlaşmaları yap.</p>
  <button class="gold" @click="divan('team')">İttifak kur veya katıl</button>
  <button @click="show('race')">Tek başına yarış</button>
 </section>
 <section v-else-if="panel==='hall'">
  <div class="row"><h2>Ortak kale</h2><b>Seviye {{team.hall}} / 5</b></div>
  <div class="fort">
   <svg viewBox="0 0 360 124" aria-hidden="true">
    <circle cx="225" cy="51" r="42" fill="#ffc962"/>
    <path d="M0 94L66 50 150 110 270 60 315 75 360 40V124H0" fill="#326469"/>
    <path d="M0 110L60 80 220 110 320 82 360 98V124H0" fill="#183b42"/>
    <g v-for="i in [1,2,3,4,5]" :key="i" :transform="'translate('+(180+(i-3)*43)+' '+(Math.abs(i-3)*12+(5-team.hall)*4)+')'" v-show="Math.abs(i-3)<=Math.ceil(team.hall/2)">
     <path d="M-21 120V46H21V120" fill="#ceb48b" stroke="#534235" stroke-width="3"/>
     <path d="M-25 48L0 22 25 48Z" fill="#b94735" stroke="#632a27" stroke-width="3"/>
     <path d="M0 22V2" stroke="#f7d08a" stroke-width="2"/><path class="banner" d="M1 2H25L19 8 25 14H1" fill="#e74833"/>
     <path d="M-5 74V63Q0 52 5 63V74Z" fill="#483e36"/>
    </g>
    <path d="M50 124V93H310V124" fill="#ae8e66" stroke="#584334" stroke-width="4"/>
    <path d="M164 124V104Q180 81 196 104V124" fill="#342b26"/>
   </svg>
   <b>Yeni seferlere +%{{3*(team.hall-1)}} güç</b>
  </div>
  <div class="row"><strong>Hazine · {{team.contributions}} / 12</strong><b>Sandık +{{5*Math.floor(team.contributions/3)}} altın</b></div>
  <progress :value="team.contributions" max="12"/>
  <small v-if="team.hall<5">Sonraki seviye için toplam {{team.hall*3}} bağış · +%3 güç</small>
  <button v-if="leader&&team.hall<5" class="gold" :disabled="busy||team.contributions<team.hall*3" @click="act('raise',{level:team.hall})"><Castle/> Kaleyi yükselt</button>
  <small v-else>{{team.hall===5?'Kale en yüksek seviyede.':'Kaleyi ittifak lideri yükseltir.'}}</small>
  <template v-if="team.contributions<12"><button :disabled="busy" @click="act('donate')">Hazineye bağışla</button><small>50 altın · 20 erzak · 20 odun · 15 taş</small></template>
  <div class="row"><button @click="divan('team')"><Users/> Üyeler</button><button @click="show('race')"><Flag/> Yarışa katıl</button></div>
 </section>
 <section v-else>
  <h2>{{panel==='trade'?'Ticaret anlaşmaları':'Barış masası'}}</h2>
  <p>{{panel==='trade'?'Aktif anlaşmayla komşu ticaretinde teslimat başına +5 ürün. Birden çok anlaşma bonusu artırmaz.':'Barış süresince iki taraf birbirine sefer veya baskın başlatamaz.'}}</p>
  <small>Teklif 24 saat, kabul edilen anlaşma 48 saat geçerli. {{leader?'':'Teklifleri lider yönetir.'}}</small>
  <div v-for="{t,p} in deals" :key="t.id" class="row item">
   <strong>{{t.name}}<small v-if="p">{{p.accepted?'Aktif':p.receiver===team.id?'Gelen teklif':'Gönderildi'}} · {{new Date(p.expires*1000).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'})}} TSİ</small></strong>
   <template v-if="leader">
    <button v-if="!p" :disabled="busy" @click="act('offer',{kind:panel,other:t.id})">Teklif et</button>
    <template v-else-if="!p.accepted">
     <button v-if="p.receiver===team.id" class="gold" :disabled="busy" @click="act('accept',{pact:p.id})">Kabul et</button>
     <button :disabled="busy" @click="act('dismiss',{pact:p.id})">{{p.receiver===team.id?'Reddet':'Geri çek'}}</button>
    </template>
   </template>
  </div>
  <p v-if="!deals.length">Henüz başka ittifak yok.</p>
  <button v-if="panel==='trade'" @click="market"><Store/> Kale ve ticarete git</button>
 </section>
 </template>
 <p v-else-if="busy">Merkez açılıyor…</p>
 </div>
</dialog>
</Teleport>
</template>
<style scoped>
.guild-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:0 0 6px}
.guild,.guild-strip{color:#edf9eb}
.guild{padding:0;width:min(540px,95vw);max-height:92dvh;margin:auto;background:#0c2a30;border:1px solid #bd995b;border-radius:20px;box-shadow:0 30px 100px #0009;overscroll-behavior:contain}
.guild::backdrop{background:#031319bf;backdrop-filter:blur(4px)}
.guild header{padding:0 0 8px}.guild .guild-body{padding:clamp(10px,3vw,22px);background:linear-gradient(155deg,#1c4847,transparent 340px)}
.guild header,.guild .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}
.guild strong{flex:1;overflow-wrap:anywhere}
.guild header,.guild b,.guild h2,.guild [role=status]{color:#ffd284}
.guild h2,.guild p{margin:0;line-height:1.4}
.guild h2{font: bold 23px Georgia,serif}
.guild section{display:grid;gap:12px;margin-top:16px}
.guild small{display:block;color:#b9d6d2;line-height:1.5;font-weight:400}
.guild button,.guild-strip button{display:inline-flex;align-items:center;justify-content:center;gap:5px;border-radius:9px;border:1px solid #476c6c;font-size:12.5px;font-family:inherit;font-weight:600;cursor:pointer;background:#123a40;color:#f6f4df;padding:6px 8px;min-height:33px;width:auto;touch-action:manipulation}
.guild-strip button{position:relative;font-size:12px;background:linear-gradient(#19474b,#0d3036);padding:5px 4px}
.guild-strip svg,.guild .hero svg,.guild .item svg{color:#f5c26a}
.guild-strip sup{background:#b1432f;color:white;padding:2px 5px;border-radius:12px;font-size:11px;line-height:1.1}
.guild .gold,.guild .target{background:linear-gradient(#ffe29e,#e6a343);color:#37260c;border-color:#efc070}
.guild button:disabled{opacity:.48;cursor:default}
.guild-strip button:hover,.guild button:hover:enabled,.guild [aria-pressed=true]{border-color:#ffd078;box-shadow:inset 0 0 14px #ffd07828}
.guild .item{padding:12px;background:#071f26;border-radius:12px}
.guild .mine{box-shadow:0 0 0 1px #ebbc65}
.guild progress{width:100%;accent-color:#ffc363;height:12px}
.guild .hero,.guild .fort{display:grid;text-align:center;justify-items:center;gap:10px;padding:16px;background:radial-gradient(ellipse at top,#305b57,#082026);border-radius:14px}
.guild .fort{padding:0 0 12px;overflow:hidden;background:linear-gradient(#484b6c,#d77b46 70%,#183b42 71%)}
.guild .fort svg{width:100%;max-height:155px}
.guild .banner{animation:wave 1s infinite alternate;transform-origin:center;transform-box:fill-box}
.guild .urgent b{color:#ff997d;font-size:19px}.guild .score{animation:pop .18s ease-out;transform-origin:left}.guild .urgent+progress{accent-color:#ff7457}.guild .arena{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.guild .arena button{height:min(12dvh,96px);color:#688f8d}
.guild .arena .target{color:#733315;box-shadow:0 0 20px #ffc24e66;animation:pop .15s ease-out}
.guild [role=alert]{color:#ffae94}
@keyframes wave{to{transform:skewY(-9deg) scaleX(.85)}}
@keyframes pop{from{transform:scale(.86)}}
@media(max-width:760px){.guild-strip button{flex-direction:column;font-size:clamp(9px,2.6vw,12px);gap:3px}.guild-strip sup{position:absolute;right:1px;top:1px}}
.guild .guild-strip button{flex-direction:column;font-size:clamp(9px,2.6vw,12px)}
@media(prefers-reduced-motion:reduce){.guild .score,.guild .banner,.guild .arena .target{animation:none}}
</style>