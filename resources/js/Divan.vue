<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {Crown,Shield,Users,Trophy,Gift,RefreshCw,Medal,Check} from 'lucide-vue-next'
import { celebrate, playSfx, heroTitle } from './game/fx'
type Place={id:number,name:string}
type Row=Place&{lands:number,knowledge:number,conquest:number,economy:number,military:number,score:number}
type Cost=Record<'gold'|'food'|'wood'|'stone',number>
const materials=(p:Cost,n=1)=>[p.gold*n+' altın',p.food*n+' erzak',p.wood*n+' odun',p.stone*n+' taş'].join(' · ')
const enough=(p:Cost,n=1)=>Object.keys(p).every(k=>data.value!.wallet[k as keyof Cost]>=p[k as keyof Cost]*n)
type Data={
 wallet:Cost,found:Cost,donate:Cost,heroPrice:Cost,
 me:{id:number,team:number|null,version:number,tokens:number,chests:number,heroes:Record<string,number>},
 daily:{days:number,claimed:boolean,quests:boolean[]},
 reward:null|{gold:number,food:number,tokens:number},
 governor:null|{name:string,user_id:number,expires_at:string,policy:string},
 teams:(Place&{contributions:number,leader_id:number,wins:number,members:{user_id:number,name:string}[]})[],
 local:Row[],national:Row[],district:Row[]
}
const props=defineProps<{initial:number,home:number,regions:Place[],districts:(Place&{province_id:number})[],request:(path:string,body?:object)=>Promise<any>}>()
const emit=defineEmits<{go:[id:number],castle:[],update:[action:string]}>()
const district=ref(props.initial),province=ref(props.districts.find(d=>d.id===props.initial)?.province_id||28)
const places=computed(()=>props.districts.filter(d=>d.province_id===province.value))
const region=computed(()=>props.regions.find(r=>r.id===province.value)?.name)
const data=ref<Data>(),busy=ref(false),error=ref(''),name=ref('')
const candidate=computed(()=>data.value?.local.find(r=>r.lands))
const scope=ref<'national'|'local'|'district'>('local')
const step=computed(()=>data.value? (data.value.daily.days-(data.value.daily.claimed?1:0))%7+1:1)
const missions=['Sınavdan en az 8 al','Komşu ticaretini tamamla','İlçe fethet']
const date=(s:string)=>new Date(s.replace(' ','T')+'Z').toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'short'})
async function act(action='view',extra:object={}){
 if(busy.value)return
 busy.value=true
 error.value=''
 try{
   data.value=await props.request('divan',{action,province:province.value,district:district.value,version:data.value?.me.version,...extra})
   if(action!=='view')emit('update',action)
   if(action==='open'&&data.value?.reward){
    const r=data.value.reward
    celebrate('Ganimet sandığı açıldı!','+'+r.gold+' altın · +'+r.food+' erzak · +'+r.tokens+' madalya',{sfx:'chest',burst:'chest',tone:'gold'})
   }else if(action==='daily'){
    celebrate('Günlük yolculuk ödülü alındı!','Yeni sandıkların ganimet hazinesinde.',{sfx:'chest',burst:'gold',tone:'emerald'})
   }else if(action==='upgrade'){
    celebrate('Komutan seviyesi yükseldi!','Ordunun savaş gücü kalıcı olarak arttı.',{sfx:'victory',burst:'gold',tone:'gold'})
   }else if(action==='create'||action==='join'||action==='donate'){
    celebrate(action==='donate'?'İttifak hazinesine bağış yapıldı!':'İttifak güncellendi!','Birlikten kuvvet doğar.',{sfx:'coin',burst:'spark',tone:'emerald'})
   }else if(action==='elect'||action==='policy'){
    celebrate('Valilik kararı yürürlükte!','Bölge politikası kaydedildi.',{sfx:'horn',burst:'spark',tone:'sky'})
   }else if(action==='view'){
    playSfx('click')
   }
   if(action==='create')name.value=''
 }catch(e){error.value=(e as Error).message;if(action==='view')data.value=undefined}
 finally{busy.value=false}
}
function changeProvince(){district.value=places.value[0]!.id;act()}
const page=ref('day')
defineExpose({refresh:()=>act(),show:(id:string)=>page.value=id})
onMounted(()=>act())
</script>

<template>
<div class="divan" :aria-busy="busy">
 <div class="divan-head" v-if="data">
  <div class="tabs compact">
   <button :aria-pressed="page==='day'" @click="page='day'"><Gift :size="15"/> Sandık</button>
   <button :aria-pressed="page==='heroes'" @click="page='heroes'"><Shield :size="15"/> Komutan</button>
   <button :aria-pressed="page==='team'" @click="page='team'"><Users :size="15"/> İttifak</button>
   <button :aria-pressed="page==='rank'" @click="page='rank'"><Trophy :size="15"/> Sıralama</button>
  </div>
  <div class="divan-meta">
   <span class="depo-tag">{{data.wallet.gold}}🪙 {{data.wallet.food}}🌾 {{data.wallet.wood}}🪵 {{data.wallet.stone}}🪨</span>
   <button class="ref-btn" :disabled="busy" aria-label="Yenile" @click="act()"><RefreshCw :size="14"/></button>
  </div>
 </div>
 <p v-if="error" role="alert">{{error}}</p>
 <p v-if="busy&&!data">Yükleniyor…</p>
 <template v-if="data">
 <div v-if="page==='day'||page==='heroes'" class="split">
  <article v-if="page==='day'" class="day">
   <div class="line"><h3><Crown :size="17"/> 7 Günlük Ödül</h3><small>7. gün ×3</small></div>
   <div class="track"><span v-for="i in 7" :key="i" :class="{done:i<step||i===step&&data.daily.claimed,now:i===step}">
    <Check v-if="i<step||i===step&&data.daily.claimed" :size="15"/><template v-else>{{i===7?'×3':i}}</template>
   </span></div>
   <div class="line mission-row"><button v-for="(m,i) in missions" :key="m" @click="i===1?emit('castle'):emit('go',district)">{{data.daily.quests[i]?'✓ ':''}}{{m}}</button></div>
   <button class="gold" :class="{glow:data.daily.quests.some(Boolean)&&!data.daily.claimed}" :disabled="busy||data.daily.claimed||!data.daily.quests.some(Boolean)" @click="act('daily')">{{data.daily.claimed?'Alındı (00:00)':step+'. Gün Ödülü Al'}}</button>
  </article>
  <article v-if="page==='day'" class="loot">
   <div class="line"><h3><Gift :size="17"/> Hazine</h3><b><Medal :size="16"/> {{data.me.tokens}} madalya</b></div>
   <div class="line"><strong>{{data.me.chests}} sandık</strong><button class="gold" :class="{glow:data.me.chests>0}" :disabled="busy||!data.me.chests" @click="act('open')">Sandık Aç</button></div>
   <p class="prize" role="status" v-if="data.reward" :key="data.me.version">+{{data.reward.gold}}🪙 · +{{data.reward.food}}🌾 · +{{data.reward.tokens}}🏅</p>
  </article>
  <article v-show="page==='heroes'" v-for="(level,hero) in data.me.heroes" :key="hero">
   <div class="line"><h3><Shield :size="17"/> {{heroTitle(String(hero))}}</h3><b>Sv. {{level}} / 5</b></div>
   <p>{{hero==='Defne'?'Güç +%8':'Hasar −%8'}} · Seviye +%{{3*(level-1)}}</p>
   <p v-if="level<5" class="cost-line">{{materials(data.heroPrice,level)}}</p>
   <button :disabled="busy||!enough(data.heroPrice,level)||level>=5||data.me.tokens<2*level" @click="act('upgrade',{hero})">{{level===5?'Maksimum':'Yükselt · '+2*level+'🏅'}}</button>
  </article>
 </div>
 <article v-if="page==='team'" class="compact-card">
  <div class="line"><h3><Users :size="17"/> İttifak</h3>
   <form v-if="!data.me.team" @submit.prevent="act('create',{name})"><input v-model.trim="name" minlength="3" maxlength="24" required placeholder="İttifak adı" aria-label="İttifak adı"><button :disabled="busy||!enough(data.found)">Kur ({{data.found.gold}}🪙)</button></form>
   <small v-else>Bağış: {{materials(data.donate)}} · Her 3 bağış +5🪙</small>
  </div>
  <div class="scroll-inner">
   <div v-for="t in data.teams" :key="t.id" class="line team"><div><b>{{t.name}} · {{t.wins}} fetih</b><small>Hazine {{t.contributions}}/12 · {{t.members.length}} üye</small></div>
    <div class="team-btns">
     <button v-if="!data.me.team" :disabled="busy" @click="act('join',{team:t.id})">Katıl</button>
     <button v-if="data.me.team===t.id&&t.contributions<12" :disabled="busy||!enough(data.donate)" @click="act('donate')">Bağış</button>
     <button v-if="data.me.team===t.id" :disabled="busy" @click="act('leave')">Ayrıl</button>
    </div>
   </div>
  </div>
 </article>
 <article v-if="page==='rank'" class="compact-card">
  <div class="line">
   <div class="tabs compact"><button :aria-pressed="scope==='national'" @click="scope='national'">Türkiye</button><button :aria-pressed="scope==='local'" @click="scope='local'">İl</button><button :aria-pressed="scope==='district'" @click="scope='district'">İlçe</button></div>
   <div class="sel-pair">
    <select aria-label="İl" v-model="province" :disabled="busy" @change="changeProvince"><option v-for="r in regions" :key="r.id" :value="r.id">{{r.name}}</option></select>
    <select aria-label="İlçe" v-model="district" :disabled="busy" @change="scope='district';act()"><option v-for="d in places" :key="d.id" :value="d.id">{{d.name}}</option></select>
   </div>
  </div>
  <div class="scroll"><table><thead><tr><th>Oyuncu</th><th>Puan</th><th>İlçe</th><th>Bilgi</th><th>Fetih</th><th>Eko.</th><th>Asker</th></tr></thead>
  <tbody><tr v-for="(row,i) in data[scope]" :key="row.id" :class="{mine:row.id===data.me.id}"><td>{{i+1}}. {{row.name}}</td><td>{{row.score}}</td><td>{{row.lands}}</td><td>{{row.knowledge}}</td><td>{{row.conquest}}</td><td>{{row.economy}}</td><td>{{row.military}}</td></tr></tbody></table></div>
  <div class="line gov-bar">
   <b><Crown :size="15"/> {{region}} Valisi:</b>
   <template v-if="data.governor">
    <span>{{data.governor.name}} · {{data.governor.policy==='trade'?'+20🪙':'+20🌾'}}</span>
    <div class="tabs compact" v-if="data.governor.user_id===data.me.id"><button :disabled="busy||data.governor.policy==='trade'" @click="act('policy',{policy:'trade'})">+20🪙</button><button :disabled="busy||data.governor.policy==='harvest'" @click="act('policy',{policy:'harvest'})">+20🌾</button></div>
   </template>
   <button v-else-if="candidate" :disabled="busy" @click="act('elect')">Ata · {{candidate.name}}</button>
   <small v-else>Aday yok</small>
  </div>
 </article>
 </template>
</div>
</template>

<style scoped>
.divan{display:grid;gap:8px;min-width:0;grid-template-columns:minmax(0,1fr);color:#eff8f1}
.divan-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px}
.divan-meta,.team-btns,.sel-pair{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.depo-tag{padding:5px 10px;border-radius:9px;background:#0a262c;border:1px solid #35585a;font-size:12px;color:#ffe299;font-weight:700}
.tabs.compact{margin:0 !important;gap:5px}
.tabs.compact button{padding:6px 10px;font-size:12.5px}
.split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.divan article{padding:14px 16px;background:#103339;border:1px solid #35585a;border-radius:14px;min-width:0}
.divan .day{background:linear-gradient(135deg,#19534d,#102f36)}
.divan .loot{background:radial-gradient(ellipse at top right,#664525,#302c29 60%);border-color:#81603a}
.line,.tabs,form,h3,b{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
.line{justify-content:space-between}.team{border-top:1px solid #466364;padding-top:9px;margin-top:9px}
.divan h3,.divan h2{margin:0;color:#ffdc96}.divan h3{font-size:16px}.divan strong{font-size:22px}.loot .line{margin-top:10px}
.mission-row{margin-top:10px}.mission-row button{padding:6px 9px;font-size:12px}
.divan p{font-size:13px;line-height:1.4;color:#c8deda;margin:8px 0;overflow-wrap:anywhere}
.divan :is(button,input,select){border-radius:8px;background:#07252c;border:1px solid #567578;color:#edf8ed;padding:7px 10px;font:inherit;font-size:13px;max-width:100%;width:auto}
.divan button:hover:enabled{border-color:#ffd580}.divan button:disabled{opacity:.55;cursor:default}
.divan .gold,.divan button[aria-pressed=true]{background:#f5ce87;color:#30230f;font-weight:700}.gold{margin-top:10px}
.track{display:flex;gap:5px;margin-top:10px}.track span{flex:1;height:32px;display:grid;place-items:center;background:#0b282e;border-radius:8px;font-size:13px}.track .done,.mine{background:#216158}.track .now{outline:2px solid #ffd580;color:#ffd580}
.scroll,.scroll-inner{overflow:auto;max-height:calc(100dvh - 320px);min-height:120px;margin:8px 0}
.gov-bar{padding-top:8px;border-top:1px solid rgba(255,255,255,.12);font-size:13px}
.divan table{width:100%;white-space:nowrap;font-size:12.5px;border-collapse:collapse}.divan :is(td,th){text-align:left;padding:7px 8px;border-bottom:1px solid #36585a}.divan th,.divan .prize{color:#ffda96}.divan [role=alert]{color:#ffb399}
@media(prefers-reduced-motion:no-preference){
 .prize{animation:reveal .45s cubic-bezier(.22,1,.36,1)}
 .gold.glow{animation:chestGlow 2.1s ease-in-out infinite}
 @keyframes reveal{from{opacity:0;transform:translateY(10px) scale(.96)}}
 @keyframes chestGlow{0%,100%{box-shadow:0 0 0 0 rgba(245,206,135,.5)}50%{box-shadow:0 0 0 10px rgba(245,206,135,0)}}
}
@media(max-width:760px){.split{grid-template-columns:minmax(0,1fr)}}
</style>





