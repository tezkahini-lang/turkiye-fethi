<script setup lang="ts">
import {computed,ref} from 'vue'
import Battlefield from './Battlefield.vue'
import {Shield,Flag} from 'lucide-vue-next'
type March={name:string,arrival:number,origin:number,count:number,side:'attack'|'defend'}
type War={board?:any,last?:any,id:number,target:number,hp:number,max:number,role:'attack'|'defend'|'leader',joined:boolean,start:number,end:number,round:number,eta:{sent:number,arrival:number,km:number},marches:March[]}
const props=defineProps<{war:War,types:{name:string,hp:number}[],stock:number[],now:number,busy:boolean,title:(id:number)=>string}>()
const emit=defineEmits<{join:[units:number[]],select:[id:number]}>()
const watching=ref(false)
const choices=ref([0,0,0,0])
const total=computed(()=>choices.value.reduce((n,v)=>n+v,0))
const defend=computed(()=>props.war.role==='defend')
const travel=computed(()=>props.war.eta.arrival-props.war.eta.sent)
const late=computed(()=>props.now+travel.value>=props.war.end)
const names=['Azap','Yeniçeri','Sipahi','Topçu']
</script>
<template>
<div class="war" :id="'war-'+war.id" :class="{defend}">
 <div class="row">
  <b><Shield v-if="defend"/><Flag v-else/>{{defend?'Kale saldırı altında':war.role==='leader'?'Seferin':'İttifakın kuşatması'}}</b>
  <button @click="emit('select',war.target)">{{title(war.target)}} ↗</button>
 </div>
 <div class="row">
  <strong v-if="now<war.start">Savaşa {{war.start-now}} sn</strong>
  <strong v-else>{{Math.max(0,war.end-now)}} sn kaldı · Dalga {{Math.min(6,war.round+1)}} / 6</strong>
  <span>Kale {{war.hp}} / {{war.max}}</span>
 </div>
 <progress :max="war.max" :value="war.hp"/>
 <p>Kale düşerse zafer, tüm saldırgan birlikler tükenirse yenilgi anında ilan edilir; süre bitiminde kale ayaktaysa savunma kazanır.</p>
 <div v-for="(m,i) in war.marches" :key="i" class="row march">
  <span>{{m.side==='attack'?'Hücum':'Savunma'}} · {{m.name}} · {{m.count}} birlik</span>
  <span>{{m.arrival>now?(m.arrival-now)+' sn':now<war.start?'Toplanıyor':'Vardı'}}</span>
 </div>
 <template v-if="war.board&&now>=war.start">
  <button class="join" @click="watching=!watching">{{watching?'Sahneyi kapat':'Savaşı canlı izle'}}</button>
  <Battlefield v-if="watching" :board="war.board" :turn="war.last||undefined" :wave-number="war.round" :types="types" :play="war.round" :target-title="title(war.target)"/>
 </template>
 <template v-if="war.role!=='leader'&&!war.joined">
  <p>{{war.eta.km}} km · {{travel}} sn yolculuk · Kazanan taraftaki destekçilere 1 sandık</p>
  <strong v-if="late">Takviye süre dolmadan yetişemez.</strong>
  <template v-else>
   <div class="units">
    <label v-for="(n,i) in stock" :key="i">{{names[i]}} · {{n}}
     <select v-model.number="choices[i]" :disabled="busy">
      <option v-for="j in Math.min(6,n)+1" :key="j" :value="j-1">{{j-1}}</option>
     </select>
    </label>
   </div>
   <button class="join" :disabled="busy||!total||total>6||choices.some((n,i)=>n>stock[i])" @click="emit('join',choices)">{{defend?'Savunmaya gönder':'Kuşatmaya katıl'}} · {{total}} / 6</button>
   <p>Bir kez destek gönderebilirsin. Varıştan sonraki ilk dalgada etkili olur.</p>
  </template>
 </template>
 <p v-else-if="war.joined">Desteğin kaydedildi. Savaş sonunda sağ kalanlar kışlana döner.</p>
</div>
</template>
<style scoped>
.war{margin:16px 0;padding:18px;color:#fff2cd;border-radius:16px;background:linear-gradient(135deg,#134748,#0d242e);border:1px solid #568781}
.defend{background:linear-gradient(135deg,#612c29,#261e26);border-color:#ba6759}
.row,b{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}.row{margin-bottom:10px}
b,strong{color:#ffd489;font-size:17px}progress{width:100%;accent-color:#f1bd67;height:12px}p,.march{font-size:14px;color:#e4e4d2;line-height:1.45}.march{border-top:1px solid #ffffff24;padding-top:9px}.units{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(110px,100%),1fr));gap:10px}select{width:100%;background:#0e2a31;color:white;border:1px solid #74918a;border-radius:8px;margin-top:5px;padding:8px}
button{color:#fff4d9}.join{color:#142c31;background:#ffda94;border-radius:10px;padding:12px 18px;font-weight:700;margin-top:12px}.join:disabled{opacity:.5}
</style>


