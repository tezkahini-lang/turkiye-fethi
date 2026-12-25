<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {House,Wind,Fence,Warehouse,Castle,Pickaxe,TreePine,Wheat,Coins,Store,Mountain,Truck,Gift,Crown,Hammer,Check,ArrowUpCircle,Lock,Sparkles,Clock,Users,X} from 'lucide-vue-next'
import Caravans from './Caravans.vue'
import CastleScene from './CastleScene.vue'
import { celebrate, playSfx, pushToast, spawnFloater, triggerBurst } from './game/fx'

const props=defineProps<{initial:number,home:number|null,province:number,title:(id:number)=>string,regions:{id:number,name:string}[],districts:{id:number,province_id:number,name:string}[],request:(path:string,body?:object)=>Promise<any>,signed:boolean,admin:boolean}>()
const emit=defineEmits<{go:[number],update:[]}>()
const buildings=[
 {id:'keep',name:'İç kale',x:50,y:41,icon:Castle},
 {id:'farm',name:'Ekinlik',x:20.5,y:51,icon:Wheat},
 {id:'mint',name:'Darphane',x:71.5,y:36,icon:Coins},
 {id:'mill',name:'Kereste',x:14.5,y:76,icon:TreePine},
 {id:'market',name:'Pazar',x:36,y:68,icon:Store},
 {id:'quarry',name:'Taş ocağı',x:83.5,y:55,icon:Pickaxe},
 {id:'wind',name:'Değirmen',x:22.5,y:26.5,icon:Wind},
 {id:'house',name:'Konut',x:48.5,y:83,icon:House},
 {id:'mine',name:'Maden',x:84.5,y:80,icon:Mountain},
 {id:'barn',name:'Ambar',x:64.5,y:72,icon:Warehouse},
 {id:'fence',name:'Çit',x:33.5,y:90,icon:Fence}]
const goods=[{id:'gold',label:'Altın',icon:Coins},{id:'food',label:'Erzak',icon:Wheat},{id:'wood',label:'Odun',icon:TreePine},{id:'stone',label:'Taş',icon:Mountain}]
const tabs=[{label:'Kale',icon:Castle},{label:'Ticaret',icon:Store},{label:'Görev',icon:Gift},{label:'İller',icon:Crown},{label:'Yardım',icon:Truck}]
type Route={id:string,grid:number[][],goal:number,province:number}
type Offer={food:number,gold:number,wood:number,stone:number,locked:boolean,seconds:number,req_lands?:number}
type Land={id:number,built:boolean,level:number|null,specialty:string|null}
type Goods=Record<'gold'|'food'|'wood'|'stone',number>
type Plot={district:number,empty:true,lands:Land[],wallet:Goods,cost:Goods}
const district=ref(props.home||props.initial||0),plot=ref<Plot>()
const remote=computed(()=>district.value!==props.home)
const formatGoods=(g:Goods)=>g.gold+' altın · '+g.food+' erzak · '+g.wood+' odun · '+g.stone+' taş'
const lands=ref<Land[]>([])
const commodity=(key:string)=>goods.find(g=>g.id===key)?.label
type RelocateInfo={active:null|{target:number,start:number,end:number,km:number},used_today:boolean,estimate:null|{km:number,seconds:number}}
type Offer10={key:string,id:number,give:keyof Goods,take:keyof Goods,price:number,gain:number,km:number,seconds:number,featured:boolean}
type Tribute={count:number,rates:Goods,capacity:number,vassals:{id:number,specialty:string,km:number,seconds:number}[]}
type Data={tribute?:Tribute,proposals:Offer10[],dealsToday:number,destinations:{id:number,ally:string|null,km:number,seconds:number,fast:number}[],allStock?:number,home?:number,relocateInfo?:RelocateInfo,logistics:{days:number,claimed:boolean},district:number,lands:Land[],guards:number[],specialty?:string,routes:{kind:string,incoming:boolean,raided:boolean,id:number,origin:number,destination:number,sent:number,arrival:number,status:string,reward:boolean,cargo:Goods&{soldiers:number[]}}[],fair:{name:string,food:number,wood:number,stone:number,done:boolean},population:number,capacity:number,version:number,now:number,gold:number,food:number,wood:number,stone:number,clock:number,cooldown:number,trips:number,provinceCount:number,
 levels:Record<string,number>,stock:Record<string,number>,rates:Record<string,number>,offers:Record<string,Offer|null>,
 notice:string,job:null|{site:string,start:number,end:number},journey:Route|null,claims:string[],tasks:Record<string,[string,boolean,number]>,
 control:{owned:number[],ids:number[],ready:boolean,held:boolean,mine:boolean}}
const d=ref<Data>(),selected=ref('keep'),popoverOpen=ref(false),vassalsOpen=ref(false),tab=ref(0),busy=ref(false),error=ref(''),msg=ref(''),clock=ref(0)
function openBuilding(id:string){
 if(selected.value===id&&popoverOpen.value){popoverOpen.value=false;return}
 selected.value=id
 popoverOpen.value=true
 playSfx('click')
}
const popoverStyle=computed(()=>{
 const b=current.value
 const left=Math.max(19,Math.min(81,b.x))
 const above=b.y>54
 return {
  left:left+'%',
  top:(above?Math.max(14,b.y-5):Math.min(84,b.y+7))+'%',
  transform:above?'translate(-50%,-100%)':'translate(-50%,0)',
 }
})
const targets=ref<number[]>([]),editing=ref(false)
const region=ref(props.province||28)
let timer:number,offset=0,lastTick=0
const current=computed(()=>buildings.find(b=>b.id===selected.value)!)
const cost=computed(()=>d.value?.offers[selected.value])
const stock=computed(()=>Object.values(d.value?.stock||{}).reduce((a,b)=>a+b,0))
const rewardCount=computed(()=>Object.entries(d.value?.tasks||{}).filter(([key,t])=>t[1]&&!d.value?.claims.includes(key)).length)
const jobName=computed(()=>buildings.find(b=>b.id===d.value?.job?.site)?.name)
const choice=ref('')
const offer=computed(()=>d.value?.proposals.find(o=>o.key===choice.value))
const trading=computed(()=>d.value?.routes.find(r=>r.kind==='trade'&&r.destination===district.value&&r.status==='moving'))
const canPay=computed(()=>!!d.value&&!!cost.value&&d.value.food>=cost.value.food&&d.value.gold>=cost.value.gold&&d.value.stone>=cost.value.stone&&d.value.wood>=cost.value.wood)
const upgradeableMap=computed(()=>{
 const map:Record<string,boolean>={}
 if(!d.value||d.value.job)return map
 for(const b of buildings){
  const o=d.value.offers[b.id]
  map[b.id]=!!o&&!o.locked&&d.value.gold>=o.gold&&d.value.food>=o.food&&d.value.wood>=o.wood&&d.value.stone>=o.stone
 }
 return map
})
const lockedMap=computed(()=>{
 const map:Record<string,boolean>={}
 if(!d.value)return map
 for(const b of buildings) map[b.id]=!!d.value.offers[b.id]?.locked
 return map
})
const fairReady=computed(()=>!remote.value&&!!d.value&&!d.value.fair.done&&d.value.population>=26&&d.value.food>=d.value.fair.food&&d.value.wood>=d.value.fair.wood&&d.value.stone>=d.value.fair.stone)
const shortStat=computed(()=>{
 const n=d.value?.levels[selected.value]||0
 if(selected.value==='keep')return n?`+${(n-1)*5}% güç · ${d.value?.capacity||120*n} depo`:'Merkez kale'
 if(['mill','farm','quarry','mint'].includes(selected.value))return n?`${[3,5,8,12,17][n-1]}/dk`:'Üretim'
 if(selected.value==='market')return n?`Ticaret +${3*n} · ${100+50*n} yük`:'Pazar'
 if(selected.value==='wind')return `+${n*2}/dk 🌾`
 if(selected.value==='mine')return `+${n*2}🪨 +${n}🪙/dk`
 if(selected.value==='house')return `+${n*8} sakin`
 if(selected.value==='barn')return `+${n*80} depo`
 if(selected.value==='fence')return `+${n*45} kale canı`
 return ''
})
const label=(p:number)=>props.regions.find(r=>r.id===p)?.name
const left=(n:number)=>Math.max(0,n-clock.value)
const duration=(n:number)=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const effects=computed(()=>{
 const n=d.value?.levels[selected.value]||1
 const extra:Record<string,string>={
  wind:'Her seviye ekinlikten dakikada 2 ek erzak sağlar.',
  mine:'Her seviye dakikada 2 taş ve 1 altın üretir.',
  house:'Her inşaatta sekiz yeni sakin yerleşir.',
  barn:'Her seviye her ürünün kapasitesini 80 birim artırır.',
  fence:'Her seviye savunulan ilçelerde kale canını 45, kule canını 12 ve savunma gücünü 1 artırır.'
 }
 if(extra[selected.value])return extra[selected.value]
 if(remote.value&&selected.value==='market')return 'Sevkiyat yük sınırı '+(100+50*n)+' birim'
 if(remote.value&&selected.value==='keep')return 'Yerel savunma · '+d.value?.capacity+' birim ürün kapasitesi'
 const bonus=selected.value==='keep'?'Ordu gücü +%'+(n-1)*5+'  · Her ürün için '+(d.value?.capacity||120*n)+' birim birikim sınırı':selected.value==='market'?'Ticaret +'+(3*n)+' birim':'Dakikada '+[3,5,8,12,17][n-1]+' birim üretir.'
 return bonus
})
async function act(action='sync',params:Record<string,unknown>={}){
 if(!props.home||!props.signed||busy.value)return
 busy.value=true;error.value=''
 if(action!=='sync')msg.value=''
 try{
  const prevStock=stock.value
  const prevJobName=jobName.value
  const next:Data|Plot=await props.request('estate',{action,district:district.value,province:region.value,version:d.value?.version,...params})
  lands.value=next.lands
  if('empty' in next){plot.value=next;d.value=undefined;return}
  plot.value=undefined
  if(d.value?.routes.some(r=>r.status==='moving'&&next.routes.some(n=>n.id===r.id&&n.status!=='moving'))){
   msg.value='Sevkiyat yolculuğu tamamlandı. Ayrıntılar sevkiyat defterinde.'
   celebrate('Sevkiyat ulaştı!','Sevkiyat defterinde teslimat ayrıntılarını görebilirsin.',{sfx:'coin',burst:'spark',tone:'emerald'})
   emit('update')
  }
  if(d.value?.job&&!next.job){
   msg.value=prevJobName+' yükseltildi!'
   celebrate((prevJobName||'Yapı')+' tamamlandı!','Yerleşimin daha da güçlendi.',{sfx:'build',burst:'gold',tone:'gold'})
  }
  if(!editing.value||action==='targets'){targets.value=[...next.control.ids];editing.value=false}
  d.value=next;clock.value=next.now;offset=next.now-Math.floor(Date.now()/1000);lastTick=next.now
  if(next.notice)msg.value=next.notice
  if(action==='collect'&&prevStock>0){
   playSfx('coin')
   spawnFloater('+'+prevStock+' kaynak toplandı!','gold')
   triggerBurst('spark')
  }else if(action==='collect_all'){
   celebrate('Tüm kalelerden toplandı!',next.notice||'Bütün kalelerin üretimi ana hazinene aktarıldı.',{sfx:'coin',burst:'gold',tone:'gold'})
  }else if(action==='relocate'){
   celebrate('Ana kale taşınıyor!',next.notice||'Taşıma başladı.',{sfx:'horn',burst:'spark',tone:'sky'})
  }else if(action==='build'){
   popoverOpen.value=false
   playSfx('build')
   pushToast('İnşaat başladı',current.value.name+' için usta göreve başladı.','sky')
  }else if(action==='trade'){
   choice.value=''
   pushToast('Ticaret başladı','Kazancın varışta depoya geçecek.','sky')
  }else if(action==='fair'||action==='claim'){
   celebrate('Ödül kazanıldı!',next.notice||'Hazinene eklendi.',{sfx:'chest',burst:'chest',tone:'emerald'})
  }else if(action==='found'){
   celebrate('Yeni yerleşim kuruldu!',props.title(district.value)+' artık üretim ve savunma merkezi.',{sfx:'victory',burst:'victory',tone:'gold'})
  }else if(action==='send'){
   playSfx('horn')
   pushToast('Sevkiyat yola çıktı!','Sevkiyat defterinden canlı takip edebilirsin.','sky')
  }else if(action==='crown'){
   celebrate('İl hâkimiyeti kazanıldı!',label(region.value)+' artık sancağın altında!',{sfx:'victory',burst:'victory',tone:'gold'})
  }
  if(action!=='sync')emit('update')
 }catch(e){
  error.value=e instanceof Error?e.message:'Bağlantı kurulamadı.'
  if(action!=='sync'){
   const message=error.value
   busy.value=false
   await act()
   error.value=message
  }else if(remote.value){d.value=undefined;plot.value=undefined}
 }finally{busy.value=false}
}
function switchSite(id:number){
 if(busy.value)return
 district.value=id;choice.value='';tab.value=0;msg.value='';selected.value='keep';d.value=undefined;plot.value=undefined;editing.value=false
 act()
}
function refresh(){act()}
function changeTab(i:number){choice.value='';tab.value=i;msg.value='';error.value=''}
onMounted(()=>{
 refresh()
 timer=window.setInterval(()=>{
   clock.value=Math.floor(Date.now()/1000)+offset
   if(!d.value||busy.value||document.hidden||clock.value-lastTick<2)return
   if(((tab.value===1||tab.value===4)&&clock.value-lastTick>=10)||d.value.routes.some(r=>r.status==='moving'&&r.arrival<=clock.value)||(d.value.job&&left(d.value.job.end)===0)||(d.value.relocateInfo?.active&&left(d.value.relocateInfo.active.end)===0)||clock.value>=d.value.clock+60)refresh()
 },1000)
 window.addEventListener('focus',refresh)
})
onBeforeUnmount(()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh)})
watch(()=>[props.signed,props.home],()=>switchSite(props.home||0))
defineExpose({refresh:()=>act()})
</script>
<template>
<div class="estate">
  <div class="castle-topbar" v-if="d">
    <div class="ct-left">
      <span class="ct-name"><Castle :size="16"/> <b>{{home?title(district).split(' · ')[0]:'Kale'}}</b> <em>Sv.{{d.levels.keep||1}}</em></span>
      <button v-if="home" type="button" class="ct-vassal-btn" :aria-expanded="vassalsOpen" @click="vassalsOpen=!vassalsOpen;playSfx('click')">
        <Crown :size="13"/> {{d.tribute?.count||0}} Diyar
      </button>
      <button v-if="(d.allStock||0)>0" class="gold mini" :disabled="busy" @click="act('collect_all')"><Sparkles :size="13"/> +{{d.allStock}}</button>
    </div>
    <div class="wallet-inline">
      <span v-for="g in goods" :key="g.id" :title="g.label"><component :is="g.icon" :size="14"/><b>{{d[g.id as 'gold'|'food'|'wood'|'stone']}}</b></span>
    </div>
    <nav class="ct-nav">
      <button v-show="!remote||i===0||i===1||i===4" v-for="(t,i) in tabs" :key="t.label" :aria-pressed="tab===i" @click="changeTab(i)"><component :is="t.icon" :size="14"/><span>{{t.label}}</span><em v-if="i===2&&rewardCount">{{rewardCount}}</em></button>
    </nav>
  </div>
  <Teleport to="body">
    <div v-if="home&&d&&vassalsOpen" class="estate-modal-bg" @click.self="vassalsOpen=false">
      <div class="estate-modal" role="dialog" aria-label="Bağlı Diyarlar">
        <div class="vassal-head">
          <span><Crown :size="15"/> <b>Tek Hanlık Kalesi · {{d.tribute?.count||0}} diyar</b></span>
          <button type="button" class="pop-x" aria-label="Kapat" @click="vassalsOpen=false"><X :size="15"/></button>
        </div>
        <div v-if="d.tribute&&d.tribute.count>0" class="tribute-sum-bar">
          +{{d.tribute.rates.gold}}🪙 +{{d.tribute.rates.food}}🌾 +{{d.tribute.rates.wood}}🪵 +{{d.tribute.rates.stone}}🪨 /dk · +{{d.tribute.capacity}} depo
        </div>
        <div v-if="d.tribute?.vassals.length" class="vassal-list">
          <div v-for="v in d.tribute.vassals" :key="v.id" class="vassal-row">
            <div class="vr-info">
              <b>{{title(v.id).split(' · ')[0]}}</b>
              <small>+2 {{commodity(v.specialty)}}/dk</small>
            </div>
            <button
              type="button"
              class="move-btn"
              :disabled="busy||!!d.relocateInfo?.active||!!d.relocateInfo?.used_today"
              :title="d.relocateInfo?.used_today?'Günde 1 kez':'Başkenti taşı ('+v.km+' km · '+duration(v.seconds)+')'"
              @click="act('relocate',{destination:v.id});vassalsOpen=false"
            >
              {{d.relocateInfo?.used_today?'Taşındı':'Taşı · '+v.km+' km'}}
            </button>
          </div>
        </div>
        <small v-else class="vassal-empty">Fethedilen ilçeler buraya eklenir.</small>
      </div>
    </div>
  </Teleport>
  <p v-if="error" role="alert">{{error}}</p>
  <p v-if="msg" role="status" class="message">{{msg}}</p>
  <div v-if="d?.relocateInfo?.active" class="job">
    <Crown :size="18"/> Ana kale → {{title(d.relocateInfo.active.target).split(' · ')[0]}} ({{d.relocateInfo.active.km}} km) · {{duration(left(d.relocateInfo.active.end))}}
    <progress :value="clock-d.relocateInfo.active.start" :max="d.relocateInfo.active.end-d.relocateInfo.active.start"/>
  </div>
  <div v-if="d?.job" class="job">
    <Hammer :size="18"/> {{jobName}} · {{duration(left(d.job.end))}}
    <progress :value="clock-d.job.start" :max="d.job.end-d.job.start"/>
  </div>
  <div v-if="plot" class="box">
   <h3>Yeni yerleşim kur</h3>
   <p>Yerleşim kurulduğunda savunmayı yerel kale, çit ve garnizon belirler. Yoldaki takviyeler yeni kuşatmalarda etkili olur.</p>
   <p>Ana kalenin deposu · {{formatGoods(plot.wallet)}}</p>
   <p>Kuruluş bedeli · {{formatGoods(plot.cost)}}</p>
   <p>18 sakin, altı yapı ve ayrı bir depo ile başla. Ardından diğer ilçelerinden malzeme ve asker gönder.</p>
   <button class="gold" :disabled="busy" @click="act('found')">Yerleşimi kur</button>
  </div>
  <template v-else-if="d||!home">
  <div v-if="tab===0" class="scene">
    <div class="canvas-wrap">
      <CastleScene
        :level="d?.levels.keep||1"
        :levels="d?.levels"
        :population="d?.population"
        :job="d?.job?.site"
        :job-left="d?.job?duration(left(d.job.end)):''"
        :ready="stock>0"
        :selected="popoverOpen?selected:''"
        :upgradeable="upgradeableMap"
        :locked="lockedMap"
        :stock="d?.stock"
        :fair-ready="fairReady"
        interactive
        @select="openBuilding"
        @collect="act('collect')"
      />
      <button
        v-if="d&&stock>0"
        class="scene-collect"
        :disabled="busy"
        @click="act('collect')"
      >
        <Sparkles :size="14"/> Topla +{{stock}}
      </button>
      <button
        v-for="b in buildings"
        :key="b.id"
        class="site-pin"
        :style="{left:b.x+'%',top:Math.min(90,b.y+5)+'%'}"
        :class="{chosen:popoverOpen&&selected===b.id,plot:d&&!d.levels[b.id],canup:upgradeableMap[b.id]}"
        @click="openBuilding(b.id)"
      >
        <component :is="b.icon" :size="12"/><span>{{b.name}}</span> <b>{{d?.levels[b.id]||'+'}}</b>
      </button>

      <!-- FLOATING IN-WORLD BUILDING POPOVER (Desktop: anchored over building; Mobile: fixed bottom sheet so pins NEVER shift!) -->
      <Transition name="pop-card">
        <div v-if="d&&popoverOpen" class="site-popover" :style="popoverStyle">
          <div class="pop-top">
            <span class="pop-icon"><component :is="current.icon" :size="16"/></span>
            <div class="pop-title">
              <b>{{current.name}}</b>
              <small>{{d.levels[selected]?'Sv. '+d.levels[selected]:'Boş arsa'}}<template v-if="shortStat"> · {{shortStat}}</template></small>
            </div>
            <button type="button" class="pop-x" aria-label="Kapat" @click="popoverOpen=false"><X :size="14"/></button>
          </div>
          <p class="pop-desc">{{effects}}</p>
          <div v-if="cost" class="pop-costs">
            <span v-for="g in goods" :key="g.id" v-show="cost[g.id as keyof Goods]>0" :class="{short:d[g.id as keyof Goods]<cost[g.id as keyof Goods]}">
              <component :is="g.icon" :size="12"/>{{cost[g.id as keyof Goods]}}
            </span>
            <span class="pop-time"><Clock :size="12"/>{{duration(cost.seconds)}}</span>
          </div>
          <div class="pop-btns">
            <button
              v-if="cost"
              class="dock-btn primary"
              :class="{ready:canPay&&!d.job&&!cost.locked}"
              :disabled="busy||!!d.job||cost.locked||!canPay"
              @click="act('build',{site:selected})"
            >
              <Lock v-if="cost.locked" :size="14"/>
              <Hammer v-else-if="!d.levels[selected]" :size="14"/>
              <ArrowUpCircle v-else :size="15"/>
              {{cost.locked?(selected==='keep'&&cost.req_lands?cost.req_lands+' fetih gerekli':'İç kale gerekli'):d.job?'İnşaatta':!d.levels[selected]?'İnşa et':'Yükselt'}}
            </button>
            <span v-else class="dock-max"><Check :size="14"/> Maksimum</span>
            <button v-if="selected==='market'" class="dock-btn swap" @click="popoverOpen=false;changeTab(1)">Ticaret</button>
            <button
              v-if="selected==='keep'&&!remote&&!d.fair.done&&d.population>=26"
              class="dock-btn fair"
              :class="{ready:fairReady}"
              :disabled="busy||!fairReady"
              @click="act('fair')"
            >
              <Gift :size="14"/> Köy işi
            </button>
          </div>
        </div>
      </Transition>
    </div>

    <!-- CLEAN FOOTER HUD OUTSIDE CANVAS-WRAP SO PINS NEVER SHIFT -->
    <div v-if="d" class="hud-info-bar">
      <span class="hud-stat"><Users :size="13"/> <b>{{d.population}}</b> {{d.population>=60?'Kasaba':d.population>=30?'Köy':'Mezra'}}</span>
      <span class="hud-rates">
        <Wheat :size="12"/>{{d.rates.food}}
        <TreePine :size="12"/>{{d.rates.wood}}
        <Mountain :size="12"/>{{d.rates.stone}}
        <Coins :size="12"/>{{d.rates.gold}}
        <em>/dk</em>
      </span>
      <span class="hud-cap">Depo {{d.capacity}}</span>
      <span v-if="!stock" class="hud-next"><Clock :size="12"/> {{duration(left(d.clock+60))}}</span>
    </div>
  </div>
  <div v-if="!d" class="box">
    <h3>{{current.name}} · Seviye 1</h3>
    <p>{{effects}}</p>
    <p>Başlangıç ilçeni seçtiğinde kalen kurulur. Yapıları geliştir, komşularla ticaret yap ve il merkezine ilerle.</p>
    <button v-if="signed&&!home" class="gold" @click="emit('go',0)">Başlangıç bölgelerini gör</button>
    <a v-else-if="!signed" href="#account">Giriş yap veya kayıt ol</a>
  </div>
  <Caravans v-else-if="tab===4" :key="district" :data="d" :title="title" :now="clock" :busy="busy" @send="act('send',$event)"/>
  <div class="box trade10" v-else-if="tab===1">
    <h3><Store/> Komşu pazarları</h3>
    <p>Bugün {{d.dealsToday}} teslimat · {{d.dealsToday>=3?'Günlük sandık kazanıldı':'Üç teslimata bir sandık'}}</p>
    <template v-if="trading">
      <strong>{{title(trading.origin)}} → {{title(district)}}</strong>
      <progress :value="clock-trading.sent" :max="trading.arrival-trading.sent"/>
      <p>Varışa {{duration(left(trading.arrival))}} · {{goods.filter(g=>trading?.cargo[g.id as keyof Goods]).map(g=>trading?.cargo[g.id as keyof Goods]+' '+g.label).join(' · ')}} {{trading.raided?'· Baskın sonrası kalan yük':''}}</p>
      <button class="gold" @click="emit('go',district)">Haritada izle</button>
    </template>
    <template v-else-if="offer">
      <h3>{{title(offer.id)}} · {{offer.km}} km</h3>
      <p>Şimdi depodan {{offer.price}} {{commodity(offer.give)}} ayrılır. {{duration(offer.seconds)}} sonra {{offer.gain}} {{commodity(offer.take)}} gelir. Rakip baskını geliri en fazla %20 azaltabilir.</p>
      <button class="gold" :disabled="busy||d[offer.give]<offer.price||left(d.cooldown)>0" @click="act('trade',{offer:offer.key})">{{d[offer.give]<offer.price?'Yetersiz malzeme':left(d.cooldown)?duration(left(d.cooldown)):'Onayla ve yola çıkar'}}</button>
      <button class="mini" @click="choice=''">Tekliflere dön</button>
    </template>
    <template v-else>
      <div class="list10">
        <button v-for="o in d.proposals" :key="o.key" @click="choice=o.key">
         <strong>{{o.featured?'★ ':''}}{{title(o.id)}}</strong>
         <b>{{o.price}} {{commodity(o.give)}} → {{o.gain}} {{commodity(o.take)}}</b>
         <span>{{o.km}} km · {{duration(o.seconds)}} · İncele →</span>
        </button>
      </div>
      <p v-if="!d.proposals.length">Bu ilçenin kara komşusu bulunmuyor.</p>
    </template>
  </div>
  <div v-else-if="tab===2" class="tasks-grid">
    <div class="box task-card" v-for="(task,key) in d.tasks" :key="key">
      <div><b>{{task[0]}}</b><small>{{task[2]}} altın</small></div>
      <button class="gold mini" :disabled="busy||!task[1]||d.claims.includes(key)" @click="act('claim',{task:key})">{{d.claims.includes(key)?'Alındı':task[1]?'Al':'Bekliyor'}}</button>
    </div>
  </div>
  <div class="box province-compact" v-else>
    <div class="prov-head">
      <h3><Crown :size="18"/> İl hâkimiyeti · {{d.provinceCount}} il</h3>
      <select v-model="region" :disabled="busy" aria-label="Hedef il" @change="editing=false;act()"><option v-for="p in regions" :key="p.id" :value="p.id">{{p.name}}</option></select>
    </div>
    <p class="prov-hint">İç kaleyi 2. seviyeye yükselt, merkezi ve stratejik ilçeleri al.</p>
    <div class="targets-grid">
      <button class="target-chip" :class="{owned:d.control.owned.includes(id)}" v-for="(id,i) in d.control.ids" :key="id" @click="emit('go',id)">
        <span><b>{{i?'Stratejik':'Merkez'}}</b> · {{title(id).split(' · ')[0]}}</span>
        <Check v-if="d.control.owned.includes(id)" :size="15"/><span v-else>↗</span>
      </button>
    </div>
    <div class="prov-foot">
      <strong v-if="d.control.held">{{d.control.mine?'İl hâkimiyeti sende.':'İl hâkimiyeti başka bir oyuncuda.'}}</strong>
      <button v-else class="gold mini" :disabled="busy||!d.control.ready||d.levels.keep<2" @click="act('crown')">Hâkimiyet ilan et</button>
      <button v-if="admin&&!d.control.held" class="mini" @click="editing=!editing;targets=[...d.control.ids]">{{editing?'Vazgeç':'Hedefleri düzenle'}}</button>
    </div>
    <form v-if="admin&&!d.control.held&&editing" class="edit-targets" @submit.prevent="act('targets',{targets})">
      <label v-for="(_,i) in targets" :key="i">{{i?'Stratejik ilçe '+i:'İl merkezi'}}
        <select v-model="targets[i]"><option v-for="town in districts.filter(t=>t.province_id===region)" :value="town.id" :key="town.id">{{town.name}}</option></select>
      </label>
      <div class="row">
        <button type="button" :disabled="targets.length>=6" @click="targets.push(0)">Ekle</button>
        <button type="button" :disabled="targets.length<=2" @click="targets.pop()">Sonuncuyu çıkar</button>
        <button class="gold mini" :disabled="busy||targets.includes(0)||new Set(targets).size!==targets.length">Kaydet</button>
      </div>
    </form>
  </div>
</template>
</div>
</template>
<style scoped>
.heading,.wallet,.wallet>div,nav,nav button,.row,.harvest,.task,.scene button,.job,.target{display:flex;align-items:center;gap:9px}
.heading,.wallet,.harvest,.task,.target{justify-content:space-between}
.heading{letter-spacing:2px;color:#eeca85;font-size:11px}
.wallet{display:grid;grid-template-columns:repeat(4,1fr);margin:0 0 14px}
.wallet>div,.box,.harvest,.job{background:#13363a;border:1px solid #44635f;border-radius:12px;padding:13px}
.wallet>div{color:#f5c77b;justify-content:center}
.wallet small,.wallet b{display:block;float:none}
.wallet small{color:#b8d2c9;font-weight:500}
.wallet b{font:600 20px 'Segoe UI'}
nav{margin-bottom:14px;flex-wrap:wrap;gap:6px}
nav button,.row button:not(.gold),.target,.trail button{padding:10px 14px;border-radius:8px;border:1px solid #547067;background:#194044;color:#eee8ce}
nav button[aria-pressed=true],.trail button.picked{background:#e9bf77;color:#132f30}
nav em{font-size:11px;font-style:normal;background:#b94d34;color:white;border-radius:10px;padding:1px 5px}
.castle-topbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding:7px 11px;margin-bottom:7px;border-radius:12px;background:rgba(13,44,50,.92);border:1px solid rgba(239,204,133,.32)}
.ct-left,.wallet-inline,.ct-nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ct-name{display:inline-flex;align-items:center;gap:6px;color:#fff2d4;font-size:14px}
.ct-name em{font-style:normal;font-size:11px;font-weight:800;padding:1px 6px;border-radius:999px;background:rgba(244,200,117,.18);color:#ffe094}
.ct-vassal-btn{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:#163f45;border:1px solid rgba(244,200,117,.36);color:#ffe4a0;font-size:11.5px;font-weight:700}
.wallet-inline span{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:#0a252b;border:1px solid #35585a;color:#f7d58b;font-size:12.5px}
.wallet-inline b{color:#fff4dc}
.ct-nav{margin:0 !important;gap:4px}
.ct-nav button{padding:5px 9px !important;font-size:12px !important;border-radius:8px}
.scene{position:relative;max-width:1120px;margin:0 auto;background:#092026;border:1px solid rgba(239,204,133,.45);border-radius:14px;overflow:visible;box-shadow:0 14px 36px rgba(2,14,18,.42)}
.canvas-wrap{position:relative;width:100%;max-width:min(100%,calc((100dvh - 196px) * 1000 / 620));aspect-ratio:1000 / 620;margin:0 auto;overflow:visible}
.canvas-wrap :deep(.diorama){width:100%;height:100%;border-radius:13px 13px 0 0;overflow:hidden}
.hud-info-bar{border-radius:0 0 13px 13px}
.canvas-wrap :deep(.diorama > svg){width:100%;height:100%;display:block}
.scene button.site-pin{position:absolute;transform:translate(-50%,-50%);background:#102d31eb;color:#fff4da;border:1px solid #d7bd80;font-size:11.5px;padding:3px 8px;gap:4px;white-space:nowrap;border-radius:20px;box-shadow:0 3px 8px #122a2b60;z-index:2;display:inline-flex;align-items:center}
.scene button.site-pin b{color:#facf77}
.scene button.site-pin.canup:not(.chosen){border-color:#68e0a4;box-shadow:0 0 0 2px rgba(72,216,144,.32)}
.scene button.site-pin.chosen,.scene button.site-pin:hover,.gold{background:#f2ca80;color:#143231}
.scene button.site-pin.chosen b,.scene button.site-pin:hover b{color:inherit}
.scene-collect{position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:5;display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:linear-gradient(135deg,#ffe08a,#e8a63c);color:#1d160b;font-size:12.5px;font-weight:800;border:1px solid #fff4cc;box-shadow:0 8px 22px rgba(0,0,0,.4)}
.site-popover{position:absolute;z-index:12;width:min(270px,90%);padding:11px 12px;border-radius:14px;background:rgba(9,31,37,.96);backdrop-filter:blur(10px);border:1px solid rgba(244,200,117,.65);box-shadow:0 16px 38px rgba(0,0,0,.68);color:#fff4da}
.pop-desc{margin:0 0 8px;font-size:11.5px;line-height:1.35;color:#cde2dc}
.pop-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.pop-icon{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:linear-gradient(145deg,#215759,#103338);border:1px solid rgba(244,200,117,.4);color:#ffd980;flex-shrink:0}
.pop-title{flex:1;min-width:0}
.pop-title b{display:block;font-size:13.5px;line-height:1.2;color:#fff4da}
.pop-title small{float:none;display:block;font-size:11px;color:#b8d4cc}
.pop-x{display:grid;place-items:center;width:24px;height:24px;border-radius:7px;background:rgba(255,255,255,.08);color:#c9ded8}
.pop-costs{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:9px}
.pop-costs span{display:inline-flex;align-items:center;gap:3px;padding:3px 7px;border-radius:7px;background:#072026;border:1px solid rgba(255,255,255,.12);font-size:11.5px;font-weight:700;color:#e9f4ef}
.pop-costs span.short{color:#ff9e85;border-color:rgba(255,130,100,.45)}
.pop-costs .pop-time{color:#a8cdc4}
.pop-btns{display:flex;gap:6px;flex-wrap:wrap}
.pop-btns .dock-btn{flex:1;justify-content:center;padding:8px 10px;border-radius:9px;font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;gap:5px}
.dock-btn.primary{background:#215054;color:#eaf5f0;border:1px solid #4c7777}
.dock-btn.primary.ready{background:linear-gradient(135deg,#35b87c,#1f8a5b);color:#fff;border-color:#8ef0c0;box-shadow:0 6px 18px rgba(31,138,91,.4)}
.dock-btn.swap{background:#183e44;color:#ffebb8;border:1px solid rgba(244,200,117,.36);font-size:12px;padding:7px 10px}
.dock-btn.fair{background:#4f3528;color:#ffe4a6;border:1px solid rgba(244,200,117,.4)}
.dock-btn.fair.ready{background:linear-gradient(135deg,#e85b42,#b83328);color:#fff4da;border-color:#ffdf8c}
.dock-max{display:inline-flex;align-items:center;justify-content:center;gap:5px;width:100%;padding:6px 10px;border-radius:9px;background:rgba(72,216,144,.14);color:#85ebc0;font-size:12px;font-weight:700}
.hud-info-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 12px;padding:7px 12px;background:#0a242b;border-top:1px solid rgba(244,200,117,.24);font-size:12px;color:#e5f2ee}
.hud-stat,.hud-rates,.hud-next{display:inline-flex;align-items:center;gap:5px}
.hud-stat b{color:#ffe094}
.hud-rates{color:#fff1cc;font-weight:700}
.hud-rates em{font-style:normal;color:#9fc0b8;font-weight:500}
.hud-cap{color:#b5d4cb;font-weight:600}
.hud-next{color:#ffd885;font-weight:700}
@media(prefers-reduced-motion:no-preference){
 .pop-card-enter-active,.pop-card-leave-active{transition:opacity .18s ease,transform .18s cubic-bezier(.22,1,.36,1)}
 .pop-card-enter-from,.pop-card-leave-to{opacity:0;transform:translate(-50%,-8px) scale(.95)}
}
.gold{padding:12px 17px;border-radius:9px;margin:8px 0;white-space:normal}
button:not(:disabled):hover{filter:brightness(1.12)}
button:disabled{opacity:.5;cursor:not-allowed}
.box,.harvest,.job{margin-top:10px;padding:17px}
.box h3{color:#ffe4af;font-size:18px}
.box p,.harvest p{line-height:1.5;margin:7px 0;color:#c8dbd0}
.harvest,.task,.row,.job{flex-wrap:wrap}
.row{margin-top:12px}
.row span{background:#0a2a2f;padding:7px 10px;font-size:14px;border-radius:6px}
.short{color:#ffac93}
.job{margin-bottom:12px;color:#f4cb81}
.job progress{accent-color:#eab555;flex:1;min-width:80px}
.message{padding:10px;border-left:3px solid #e9bd79}
.trail{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0}
.trail button{font-size:17px;padding:11px}
.trail button:disabled{opacity:.35}
.target,select{width:100%;margin:10px 0;text-align:left}
.target span:last-child{font-size:12px;color:#e6c884}
.tasks-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;max-width:860px;margin-top:10px}
.task-card{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 !important;padding:11px 14px !important}
.task-card b{display:block;font-size:13.5px;color:#fff3d6;line-height:1.3}
.task-card small{float:none;display:block;font-size:12px;color:#e7c67d;margin-top:2px}
.gold.mini,button.mini{padding:7px 12px;margin:0;font-size:12.5px;border-radius:8px;white-space:nowrap}
.province-compact{max-width:760px;padding:15px 16px !important}
.prov-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.prov-head h3{margin:0;font-size:16px}
.prov-head select{width:auto;min-width:170px;margin:0;padding:7px 10px;font-size:13.5px;border-radius:8px}
.prov-hint{font-size:12.5px !important;margin:8px 0 10px !important}
.targets-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:8px 0}
.target-chip{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 11px;border-radius:9px;background:#163d42;border:1px solid #4c6f6d;color:#eee8ce;font-size:13px;text-align:left}
.target-chip.owned{border-color:#78e0b2;background:#184d46;color:#d6f7e8}
.target-chip b{color:#ffd985;font-weight:700}
.prov-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}
.edit-targets{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12)}
.vassals-box{padding:11px 14px !important;margin:0 0 12px !important}
.vassal-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:13.5px;color:#fff2d4}
.vassal-head span{display:inline-flex;align-items:center;gap:6px}
.tribute-sum{font-size:12.5px;color:#9ef0c6;font-weight:600}
.vassal-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;max-height:112px;overflow-y:auto}
.vassal-pill{display:inline-flex;align-items:center;gap:8px;padding:5px 9px;border-radius:9px;background:#0a272d;border:1px solid #3c6264;font-size:12px;color:#d6e7e2}
.vassal-pill b{color:#ffe299}
.move-btn{padding:3px 8px;border-radius:6px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.36);color:#ffe4a0;font-size:11px;font-weight:700}
.move-btn:disabled{opacity:.45}
.vassal-empty{display:block;float:none;margin-top:6px;font-size:12px;color:#9fc0b8}
@media(max-width:560px){
 .box,.harvest{padding:12px}
 .ct-nav button span{display:none}
 .scene button.site-pin{font-size:9px;padding:2px 5px;gap:2px}
 .scene button.site-pin span{max-width:50px;overflow:hidden;text-overflow:ellipsis}
}
.town8{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:16px;padding:16px 4px}.town8 b{color:#ffd98c}.town8 small{display:block;color:#b1cfc7;float:none}.town8 progress{display:block;width:100%;margin:8px 0;accent-color:#f3cc7f}
.scene button.site-pin.plot:not(.chosen){border-style:dashed;background:#243128cd}
.trail button.picked{box-shadow:0 0 0 2px #fff2c6,0 6px 16px rgba(233,191,119,.35);transform:scale(1.03)}
@media(prefers-reduced-motion:no-preference){
 .scene-collect,.dock-btn.ready{animation:harvestPulse 2.2s ease-in-out infinite}
 @keyframes harvestPulse{0%,100%{box-shadow:0 0 0 0 rgba(242,202,128,.45)}50%{box-shadow:0 0 0 9px rgba(242,202,128,0)}}
}
@media(max-width:720px){
 .canvas-wrap{max-width:100%}
 .scene button.site-pin{font-size:9.5px;padding:2px 6px;gap:2px}
 .scene button.site-pin svg{display:none}
 .site-popover{position:fixed !important;left:10px !important;right:10px !important;top:auto !important;bottom:calc(64px + env(safe-area-inset-bottom)) !important;transform:none !important;width:auto !important;max-width:none !important;z-index:9860 !important;padding:12px 14px !important;box-shadow:0 -10px 36px rgba(0,0,0,.78) !important}
 .site-popover .dock-btn{font-size:13px !important;padding:9px 12px !important}
 .site-popover svg{display:inline-block !important}
}
.trade10 progress{width:100%;accent-color:#e9bd70;margin-top:12px}.list10{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:10px}.list10 button{display:grid;gap:10px;padding:16px;text-align:left;background:#13393a;border:1px solid #55716c;color:#f7edd6;border-radius:12px}.list10 button:hover{border-color:#f5cb80}.list10 b{color:#f5cb80}.list10 span{color:#acdbce;font-size:13px}
</style>
<style>
.estate-modal-bg{position:fixed;inset:0;z-index:9880;display:grid;place-items:center;padding:14px;background:rgba(3,16,22,.68);backdrop-filter:blur(4px)}
.estate-modal{width:min(420px,100%);max-height:74dvh;display:flex;flex-direction:column;gap:8px;padding:13px 15px;border-radius:15px;background:linear-gradient(165deg,#12383e,#092127);border:1px solid rgba(244,200,117,.58);box-shadow:0 22px 54px rgba(0,0,0,.7);color:#fff4da}
.estate-modal .vassal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13.5px}
.estate-modal .vassal-head span{display:inline-flex;align-items:center;gap:6px}
.estate-modal .pop-x{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:rgba(255,255,255,.1);color:#d7e9e3;border:0;cursor:pointer}
.tribute-sum-bar{padding:6px 10px;border-radius:9px;background:rgba(72,216,144,.12);border:1px solid rgba(122,230,180,.3);font-size:12px;font-weight:700;color:#9ef0c6;text-align:center}
.vassal-list{display:grid;gap:6px;overflow-y:auto;padding-right:2px}
.vassal-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:#082026;border:1px solid #35585a}
.vr-info b{display:block;font-size:13px;color:#ffe4a0;line-height:1.2}
.vr-info small{float:none;display:block;font-size:11.5px;color:#b2d2ca}
.estate-modal .move-btn{padding:5px 10px;border-radius:8px;background:rgba(244,200,117,.18);border:1px solid rgba(244,200,117,.45);color:#ffe4a0;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.estate-modal .move-btn:disabled{opacity:.45;cursor:not-allowed}
</style>

