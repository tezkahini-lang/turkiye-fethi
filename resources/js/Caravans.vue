<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {PackageOpen,Truck} from 'lucide-vue-next'
type Goods={gold:number,food:number,wood:number,stone:number}
type Route={incoming:boolean,kind:string,raided:boolean,id:number,origin:number,destination:number,sent:number,arrival:number,status:string,reward:boolean,cargo:Goods&{soldiers:number[]}}
const props=defineProps<{data:Goods&{destinations:{id:number,ally:string|null,km:number,seconds:number,fast:number}[],logistics:{days:number,claimed:boolean},district:number,lands:{id:number,built:boolean}[],levels:Record<string,number>,guards:number[],routes:Route[]},title:(id:number)=>string,busy:boolean,now:number}>()
const emit=defineEmits<{send:[payload:Record<string,unknown>]}>()
const labels={gold:'Altın',food:'Erzak',wood:'Odun',stone:'Taş'}
const troops=['Azap','Yeniçeri','Sipahi','Topçu']
const destinations=computed(()=>props.data.destinations)
const selected=computed(()=>destinations.value.find(d=>d.id===to.value))
const duration=(n:number)=>Math.floor(n/60)+' dk '+n%60+' sn'
function preset(i:number){
 goods.value={gold:0,food:i===1?20:0,wood:i===1?15:0,stone:i===1?15:0}
 soldiers.value=[i===2?1:0,0,0,0]
}
const to=ref(0),express=ref(false)
const goods=ref<Goods>({gold:0,food:0,wood:0,stone:0}),soldiers=ref([0,0,0,0])
const fee=computed(()=>express.value?15:5)
const limit=computed(()=>100+50*props.data.levels.market)
const load=computed(()=>Object.values(goods.value).reduce((a,b)=>a+Number(b),0)+20*soldiers.value.reduce((a,b)=>a+Number(b),0))
const moving=computed(()=>props.data.routes.filter(r=>!r.incoming&&r.status==='moving').length)
const valid=computed(()=>load.value>0&&load.value<=limit.value&&moving.value<3&&to.value&&
 (Object.keys(labels) as (keyof Goods)[]).every(k=>Number.isInteger(goods.value[k])&&goods.value[k]>=0&&goods.value[k]+(k==='food'?fee.value:0)<=props.data[k])&&
 soldiers.value.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=props.data.guards[i]))
watch(destinations,v=>{if(!v.some(l=>l.id===to.value))to.value=v[0]?.id||0},{immediate:true})
function summary(r:Route){
 return [...(Object.keys(labels) as (keyof Goods)[]).map(k=>r.cargo[k]?r.cargo[k]+' '+labels[k]:''),
 ...troops.map((name,i)=>r.cargo.soldiers[i]?r.cargo.soldiers[i]+' '+name:'')].filter(Boolean).join(' · ')
}
const progress=(r:Route)=>Math.max(0,Math.min(100,100*(props.now-r.sent)/(r.arrival-r.sent)))
</script>
<template>
<div class="convoys">
 <section>
  <h3><PackageOpen/> İttifak ve ilçe sevkiyatları</h3>
  <p>Kendi ilçelerine 50 malzeme teslim et, bir sandık kazan. Bir müttefike günün ilk 40 malzemelik veya asker içeren desteği 1 madalya kazandırır.</p>
  <strong>{{data.logistics.claimed?'Bugünün sandığı alındı':'Bugünün sandığı bekliyor'}} · {{data.logistics.days}} teslimat günü</strong>
  <progress :value="data.logistics.days%3" max="3"/>
  <p>Her üç ödül gününde 3 madalya. Ara verirsen ilerlemen korunur. Kalan gün {{3-data.logistics.days%3}}.</p>
  <form v-if="destinations.length" @submit.prevent="emit('send',{destination:to,express,goods,soldiers})">
   <label>{{title(data.district)}} → Varış
    <select v-model="to"><option v-for="l in destinations" :key="l.id" :value="l.id">{{l.ally?l.ally+' · ':'Kendi ilçen · '}}{{title(l.id)}}</option></select>
   </label>
   <p>Normal süre 20 saniye + kilometre başına 2 saniye. Hızlı sevkiyat bunun yarısı kadar sürer.</p>
   <p v-if="selected">{{selected.km}} km · {{selected.ally?'Destek '+selected.ally+' adlı üyenin ana kalesine gider.':'Kendi yerleşimine gönderiyorsun.'}} Asker eşlik ederse baskın kaybı %20 yerine en fazla %10 olur.</p>
   <div class="presets"><button type="button" @click="preset(1)">Malzeme paketi</button><button type="button" @click="preset(2)">Bir azap</button><button type="button" @click="preset(0)">Temizle</button></div>
   <div class="loads">
    <label v-for="(name,k) in labels" :key="k">{{name}} · {{data[k]}}
     <input type="number" min="0" :max="data[k]" v-model.number="goods[k]" required>
    </label>
    <label v-for="(name,i) in troops" :key="name">{{name}} · {{data.guards[i]}}
     <input type="number" min="0" :max="data.guards[i]" v-model.number="soldiers[i]" required>
    </label>
   </div>
   <p>Bir asker 20 birim yer kaplar. Pazar seviyesi başına +50 kapasite.</p>
   <strong>Yük {{load}} / {{limit}} · Yolda {{moving}} / 3</strong>
   <progress :value="load" :max="limit"/>
   <label>Yolculuk
    <select v-model="express"><option :value="false">Normal · {{duration(selected?.seconds||0)}} · 5 erzak</option><option :value="true">Hızlı · {{duration(selected?.fast||0)}} · 15 erzak</option></select>
   </label>
   <button :disabled="busy||!valid">Sevkiyatı başlat</button>
   <p v-if="data.food<fee+Number(goods.food)">Yol için ayrıca {{fee}} erzak ayır.</p>
  </form>
  <p v-else>Bir yerleşim daha kur veya başka üyeleri olan bir ittifaka katıl.</p>
 </section>
 <section v-if="data.routes.length">
  <h3><Truck/> Sevkiyat defteri</h3>
  <article v-for="r in data.routes" :key="r.id">
   <b>{{r.kind==='aid'?(r.incoming?'Gelen destek':'Giden destek'):r.kind==='trade'?'Ticaret':'Nakliye'}} · {{title(r.origin)}} → {{title(r.destination)}}</b>
   <p>{{summary(r)}} {{r.raided?" · Baskın sonrası kalan yük":""}}</p>
   <template v-if="r.status==='moving'">
    <div class="track"><Truck :style="{left:progress(r)+'%'}"/></div>
    <strong>Varışa {{Math.max(0,r.arrival-now)}} sn</strong>
   </template>
   <strong v-else>{{r.status==='returned'?'Ana kaleye iade edildi':'Teslim edildi'}} {{r.reward&&!r.incoming?(r.kind==='aid'?'· +1 madalya':'· +1 sandık'):''}}</strong>
  </article>
 </section>
 <p>Hedef el değiştirirse yük ana kalene döner. Binalar ilçede kalır. Depo ve garnizon ana kaleye taşınır.</p>
</div>
</template>
<style scoped>
.convoys section{background:#123339;border:1px solid #476562;border-radius:16px;margin:12px 0;padding:18px}
.convoys h3{display:flex;align-items:center;gap:10px;color:#ffdb93;margin:0}
.convoys p{line-height:1.55;font-size:14px;color:#c3dbd4}
.loads{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:12px;margin-top:16px}
.convoys label{display:grid;gap:6px;font-size:14px;color:#ffdfaa;min-width:0}
.convoys :is(input,select){box-sizing:border-box;min-width:0;width:100%;color:#f5f3e7;background:#091f26;padding:10px;border:1px solid #537775;border-radius:8px}
.convoys button{background:#f3ca83;color:#163134;border-radius:9px;padding:12px;font-weight:bold;margin-top:14px}
.convoys button:disabled{opacity:.5}
.convoys progress{display:block;width:100%;margin:10px 0 16px;accent-color:#efc679}
.convoys article{margin:14px 0;padding:14px 0;border-top:1px solid #466662}
.track{position:relative;margin:32px 14px 14px;border-bottom:2px dashed #ffc770;height:6px}
.track svg{position:absolute;bottom:2px;transform:translateX(-50%);color:#ffda85;filter:drop-shadow(0 0 8px rgba(255,210,112,.6));transition:left 1s linear}
@media(prefers-reduced-motion:no-preference){
 .track svg{animation:convoyBob 1.1s ease-in-out infinite alternate}
 @keyframes convoyBob{to{transform:translate(-50%,-3px)}}
}
.convoys strong{color:#a5e2bd}
.presets{display:flex;flex-wrap:wrap;gap:8px}.presets button{font-size:13px;background:#24575a;color:#fcf3df}
</style>

