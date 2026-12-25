<script setup lang="ts">
import {defineAsyncComponent} from 'vue'
const PhoneAlerts=defineAsyncComponent(()=>import('./PhoneAlerts.vue'))
import {computed,nextTick,onMounted,onUnmounted,ref} from 'vue'
import {Bell,MessageCircle,Send,Shield,Users,X,Gift} from 'lucide-vue-next'
import {playSfx,pushToast,watchedWarId} from './game/fx'
type Channel='chat'|'alerts'
type War={id:number,district_id:number,war_start:number,war_end:number,status:string}
type Notice={id:number,body:string,kind:string,sent:number,war:War|null}
type Message={id:number,body:string,author:number,name:string,sent:number}
type Inbox={serverMs:number,team:number|null,me:number,name:string|null,now:number,chat:Message[],alerts:Notice[],cursor:number,unreadChat:number,unreadAlerts:number,rally:{count:number,mine:boolean,claimed:boolean}}
const props=defineProps<{request:(path:string,body?:object)=>Promise<any>,title:(id:number)=>string}>()
const emit=defineEmits<{war:[war:War],divan:[],update:[]}>()
const data=ref<Inbox>(),panel=ref<HTMLDialogElement>(),log=ref<HTMLElement>(),channel=ref<Channel>('alerts')
const draft=ref(''),error=ref(''),busy=ref(false),clock=ref(0),opened=ref(false)
const labels:Record<string,string>={realm:'Beylik kuşatması',defend:'Acil savunma çağrısı',attack:'Ortak kuşatma',support:'Takviye yolda',victory:'Zafer',defeat:'Yenilgi',cancelled:'Sefer iptal edildi'}
const time=(stamp:number)=>new Date(stamp*1000).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const live=(n:Notice)=>n.war?.status==='active'&&n.war.war_end>clock.value
const phase=(w:War)=>w.war_start>clock.value?'Savaşa '+(w.war_start-clock.value)+' sn':'Bitişe en fazla '+Math.max(0,w.war_end-clock.value)+' sn'
const urgent=computed(()=>data.value?.alerts.find(n=>n.kind==='defend'&&live(n)))
const badge=computed(()=>(data.value?.unreadChat||0)+(data.value?.unreadAlerts||0))
let timer=0,offset=0,due=0,closed=false,pending=false
function resume(){if(!document.hidden)refresh()}
function close(){panel.value?.close();opened.value=false}
function jump(war:War){close();emit('war',war)}
function open(tab:Channel){
 channel.value=tab
 if(!panel.value?.open)panel.value?.showModal()
 opened.value=true
 error.value=''
 if(tab==='chat')scroll()
 refresh()
}
function scroll(){nextTick(()=>{if(log.value)log.value.scrollTop=log.value.scrollHeight})}
function refresh(){if(busy.value){pending=true;return}void request('sync')}
function membershipChanged(){data.value=undefined;draft.value='';refresh()}
defineExpose({membershipChanged,refresh})
async function request(action:string){
 if(busy.value||closed)return
 busy.value=true
 const old=data.value
 const room=channel.value
 const input=draft.value.trim()
 const cursor=room==='chat'?old?.chat.at(-1)?.id:old?.alerts[0]?.id
 const body={action,team:old?.team,...(action==='post'?{text:input}:action==='read'?{channel:room,cursor}:{})}
 try{
  const started=performance.now()
  const result:Inbox=await props.request('signals',body)
  if(closed)return
  if(pending&&action==='sync')return
  const nearBottom=!log.value||log.value.scrollHeight-log.value.scrollTop-log.value.clientHeight<70
  const newest=result.alerts[0]
  const changedTeam=result.team!==old?.team
  if(changedTeam)draft.value=''
  if(action==='post'&&draft.value.trim()===input)draft.value=''
  if(action==='claim'){
   playSfx('chest')
   pushToast('Birlik görevi tamamlandı','1 sandık ve 2 madalya kazandın.','emerald')
   emit('update')
  }
  offset=result.serverMs+Math.min(250,(performance.now()-started)/2)-performance.now()
  clock.value=Math.floor((performance.now()+offset)/1000)
  data.value=result
  if(action!=='sync'||!old)error.value=''
  if(newest&&newest.id>result.cursor&&((old&&newest.id>(old.alerts[0]?.id||0))||(!old&&urgent.value))){
   const alert=urgent.value&&urgent.value.id>(old?.alerts[0]?.id||0)?urgent.value:newest
   const isOutcome=['victory','defeat','cancelled'].includes(alert.kind)
   const watchingThisWar=!!alert.war&&watchedWarId.value===alert.war.id
   if(isOutcome&&watchingThisWar){
    // Player is actively watching this siege on Battlefield: trigger sync to play the collapse animation, and let Battlefield fire the outcome toast once the castle actually falls!
    emit('update')
   }else{
    playSfx(alert.kind==='victory'?'victory':'horn')
    pushToast(labels[alert.kind],(alert.war?props.title(alert.war.district_id)+' · ':'')+alert.body,alert.kind==='defend'||alert.kind==='defeat'?'crimson':'gold')
   }
  }
  if(opened.value&&channel.value==='chat'&&(nearBottom||action==='post'||changedTeam))scroll()
  if(opened.value&&!document.hidden&&action!=='read'&&
     (channel.value==='alerts'?result.unreadAlerts>0:result.unreadChat>0&&nearBottom)){
   busy.value=false;await request('read')
  }
 }catch(e){
  error.value=(e as Error).message
  if(action==='sync')data.value=undefined
 }finally{
  busy.value=false
  due=Date.now()+(data.value?.alerts.some(live)?1800:opened.value?2500:4000)
  if(pending){pending=false;refresh()}
 }
}
onMounted(()=>{
 refresh()
 timer=window.setInterval(()=>{
   if(document.hidden)return
   if(offset)clock.value=Math.floor((performance.now()+offset)/1000)
   if(!busy.value&&Date.now()>=due)refresh()
 },1000)
 document.addEventListener('visibilitychange',resume)
 window.addEventListener('focus',refresh)
})
onUnmounted(()=>{closed=true;clearInterval(timer);document.removeEventListener('visibilitychange',resume);window.removeEventListener('focus',refresh);close()})
</script>
<template>
<div class="signals">
 <div class="bar">
  <button @click="open('chat')" title="İttifak sohbeti" aria-label="İttifak sohbeti"><MessageCircle :size="16"/><b v-if="data?.unreadChat">{{data.unreadChat}}</b></button>
  <button @click="open('alerts')" title="Bildirimler" aria-label="Bildirimler"><Bell :size="16"/><b v-if="data?.unreadAlerts">{{data.unreadAlerts}}</b></button>
 </div>
 <button v-if="urgent?.war" class="call" @click="jump(urgent.war)"><Shield :size="15"/> {{title(urgent.war.district_id)}} · {{phase(urgent.war)}} →</button>
 <Teleport to="body">
  <button v-if="!opened&&(badge||urgent)" class="beacon" aria-label="Bildirimleri aç" @click="open(urgent||data?.unreadAlerts?'alerts':'chat')"><Bell :size="18"/> {{urgent?'Destek çağrısı':badge}}</button>
  <dialog class="hub" ref="panel" aria-label="İttifak sohbeti ve bildirimler" @close="opened=false" @click.self="close">
   <div class="inner">
    <div class="top">
     <button :aria-pressed="channel==='chat'" @click="open('chat')">Sohbet {{data?.unreadChat||''}}</button>
     <button :aria-pressed="channel==='alerts'" @click="open('alerts')">Bildirimler {{data?.unreadAlerts||''}}</button>
     <button aria-label="Kapat" @click="close"><X :size="19"/></button>
    </div>
    <p v-if="error" role="alert">{{error}}</p>
    <template v-if="data">
     <template v-if="channel==='chat'&&data.team">
      <div class="team"><Users :size="18"/> {{data.name}} · Üyelere özel</div>
      <details>
       <summary>Günün birlik görevi · {{Math.min(2,data.rally.count)}} / 2 üye {{data.rally.claimed?'✓':''}}</summary>
       <p>İki farklı üye hazineye bağış yapsın, savaşa takviye ulaştırsın veya müttefike en az 40 malzeme ya da bir asker teslim etsin. Katılan herkes 1 sandık ve 2 madalya alır. Her gece 00.00 TSİ’de yenilenir.</p>
       <button :disabled="busy||!data.rally.mine||data.rally.count<2||data.rally.claimed" @click="request('claim')"><Gift :size="16"/> {{data.rally.claimed?'Alındı':!data.rally.mine?'Katkı bekleniyor':'Ödülü al'}}</button>
      </details>
      <div v-if="urgent?.war" class="call"><button @click="jump(urgent.war)">Savunmaya git · {{title(urgent.war.district_id)}} →</button></div>
      <button v-if="data.unreadChat" :disabled="busy" @click="scroll();request('read')">Yeni mesajlara git ↓</button>
      <div class="log" role="log" ref="log">
       <p v-if="!data.chat.length">İlk mesajı göndererek ittifakınla plan yapabilirsin.</p>
       <article v-for="m in data.chat" :key="m.id" :class="{mine:m.author===data.me}">
        <b>{{m.author===data.me?'Sen':m.name}}</b> <time>{{time(m.sent)}}</time>
        <p>{{m.body}}</p>
       </article>
      </div>
      <form @submit.prevent="request('post')">
       <input v-model="draft" aria-label="Mesaj" maxlength="240" placeholder="İttifakına yaz…" required>
       <button aria-label="Gönder" :disabled="busy||!draft.trim()"><Send :size="18"/></button>
      </form>
     </template>
     <div v-else-if="channel==='chat'" class="empty">
      <p>Sohbet için bir ittifaka katıl veya kendi ittifakını kur.</p>
      <button @click="close();emit('divan')">Divan'a git →</button>
     </div>
     <div v-else class="log">
      <PhoneAlerts :request="request"/>
      <p v-if="!data.alerts.length">Saldırı, takviye ve savaş sonuçları burada görünür.</p>
      <article v-for="n in data.alerts" :key="n.id" :class="{danger:n.kind==='defend'&&live(n)}">
       <b>{{labels[n.kind]}}</b> <time>{{time(n.sent)}}</time>
       <p v-if="n.war">{{title(n.war.district_id)}}</p>
       <p>{{n.body}}</p>
       <small v-if="n.war&&!live(n)">{{n.war.status==='cancelled'?'İptal edildi':'Savaş sona erdi'}}</small>
       <button v-if="n.war&&live(n)" @click="jump(n.war)">Savaşa git · {{phase(n.war)}} →</button>
      </article>
     </div>
    </template>
    <p v-else-if="!error">Yükleniyor…</p>
   </div>
  </dialog>
 </Teleport>
</div>
</template>
<style scoped>
.bar,.top,.team,.hub form,.hub button,.signals button,.beacon{display:flex;align-items:center;gap:6px}
.bar{justify-content:flex-end;flex-wrap:nowrap;margin:0}
.hub button,.signals button,.beacon{background:#163e43;border:1px solid #426663;border-radius:10px;padding:8px 10px;color:#fff2d6;font-size:13px;cursor:pointer;min-height:36px}
.bar b,.beacon{background:#9d3e31;color:white}.bar b{padding:1px 6px;border-radius:20px;font-size:11px}
.beacon{position:fixed;right:18px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:1500;border-color:#ffbc79;box-shadow:0 4px 22px #0005}
.signals .call,.hub .call button{width:100%;background:#71362e;border-color:#c08152;justify-content:center;margin-bottom:10px}
.hub{margin:auto;padding:0;width:min(510px,94vw);max-height:92dvh;border-radius:19px;border:1px solid #68827c;background:#0b252b;color:#f1edda;box-shadow:0 24px 90px #0009}
.hub::backdrop{background:#021217ad;backdrop-filter:blur(3px)}
.inner{padding:16px;height:min(680px,86dvh);box-sizing:border-box;display:flex;flex-direction:column;gap:12px}
.top button:last-child{margin-left:auto}.top button[aria-pressed=true],form button{color:#192d2f;background:#f4cb80}
.team{color:#ffda91;font-size:16px;overflow-wrap:anywhere}
.log{overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:60px;padding-right:5px}
.hub article,.hub details{background:#13383e;margin:0 0 9px;border:1px solid #315553;border-radius:12px;padding:12px 14px;overflow-wrap:anywhere}
.hub article.mine{background:#1d5149;margin-left:28px}.hub .danger{background:#59302c;border-color:#db875f}
.hub details{margin:0;background:#263b37}.hub summary{cursor:pointer;color:#f5cf8d;font-size:14px}
.hub p{font-size:14px;line-height:1.45;margin:6px 0;color:#e3eee8}.hub p[role=alert]{color:#ffad8c}
.hub time{color:#b4cfc8;font-size:12px;margin-left:6px}.hub b{color:#f6d594}
.hub form input{flex:1;min-width:0;background:#071e22;border:1px solid #53736d;color:white;border-radius:10px;padding:12px;font-size:16px}
.hub button:disabled{opacity:.55;cursor:default}
@media(max-width:460px){.bar{justify-content:flex-start}.signals .bar button,.top button{font-size:12px;padding:8px}.inner{padding:12px}}
</style>





