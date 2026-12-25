<script setup lang="ts">
import {onMounted,onUnmounted,ref,computed} from 'vue'
import {Cloud,Shield,Share2,Swords,LogIn,Castle,Smartphone} from 'lucide-vue-next'
import {cloud,here,saveKey,server,share,send,resolveSave,loginPath,HOST} from './game/cloud21'
import {playSfx} from './game/fx'
import Stronghold from './Stronghold.vue'
const props=defineProps<{now:number,blocked:boolean,claimed:number}>()
const emit=defineEmits<{close:[],lan:[],transfer:[],loot:[week:number]}>()
const stats=ref<{week:number,shots:number,players:number,next:number}|null>(null)
const busy=ref(false),msg=ref(''),copied=ref(false)
const next=computed(()=>Math.max(0,Math.ceil(((stats.value?.next||0)-props.now)/1000)))
let timer=0
async function refresh(fire=false){
 if(!cloud.user||!cloud.room||busy.value||document.hidden)return
 busy.value=true
 try{
  const d=await server('/api/sefer?oba='+cloud.room,fire?{action:'fire',room:cloud.room}:undefined)
  if(!Number.isInteger(d.shots))throw Error()
  stats.value=d
  if(fire){msg.value=d.sent?'İsabet! Birlik bir adım daha yaklaştı.':'Bu nöbette ateş ettin.';if(d.sent)playSfx('cannon')}
 }catch{msg.value='Birliğe ulaşılamadı. Bağlantını kontrol et.'}
 finally{busy.value=false}
}
function create(){
 cloud.room=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
 localStorage.setItem(saveKey+'-oba',cloud.room)
 refresh()
}
function bring(){
 const raw=cloud.imported
 if(!raw||!confirm('Seçilen Akın kaydı bu cihazdaki seferin yerini alacak. Devam edilsin mi?'))return
 sessionStorage.removeItem('akin-import');cloud.imported=''
 ;(window as any).restoreAkin(raw)
}
function dismiss(){sessionStorage.removeItem('akin-import');cloud.imported='';emit('close')}
function open(){(window as any).Akin?.cloudGame('')}
onMounted(()=>{refresh();timer=window.setInterval(refresh,18000)})
onUnmounted(()=>clearInterval(timer))
</script>
<template>
<div class="veil20">
<section class="online21" role="dialog" aria-label="Çevrim içi dünya">
<div class="line"><small>AKIN　◆　21</small><button @click="dismiss">Kapat</button></div>
<template v-if="!here">
<h2><Cloud/> Çevrim içi oyna</h2>
<p>Bilgisayar kapalıyken de oynayabilirsin. Oyun telefonun tarayıcısında açılır.</p>
<button class="line gold" @click="open"><Cloud/> İnternette oyna</button>
<button class="line mint" @click="share()"><Share2/> Arkadaşıma gönder</button>
<button class="line" :disabled="blocked" @click="emit('transfer')"><Smartphone/> Akın kaydımı internete taşı</button>
<p>{{blocked?'Aktarmak için seferi bitir.':'Yalnızca bu telefondaki oyun ilerlemen aktarılır. İnternetteki ve telefondaki oyunlar ayrı devam eder.'}}</p>
<details><summary>Eski yerel sunucu</summary>
<p>0.20 bilgisayarındaki ittifaklar ve hesaplar için aynı Wi-Fi ağında Akin-Online.cmd dosyasını aç.</p>
<button class="line" @click="emit('lan')">Yerel ittifaklara gir</button></details>
</template>
<template v-else>
<h2>{{cloud.user?'Hükümdar otağı':'Misafir seferi'}}</h2>
<p :class="{poor:cloud.error}">{{cloud.message||(cloud.user?'İlerleme hesabına kaydedilir.':'İlerlemen bu tarayıcıda saklanır. Eşitleme ve ortak kuşatma için giriş yap.')}}</p>
<div v-if="cloud.conflict"><button class="line" @click="resolveSave(false)">Buluttan yükle</button><button class="line" @click="resolveSave(true)">Bu cihazı kullan</button></div>
<button v-else-if="cloud.error&&cloud.user" class="line" @click="send">Tekrar eşitle</button>
<div v-if="cloud.imported&&!cloud.conflict">
<button class="line gold" @click="bring">Sefer kaydını içe aktar</button><small>Mevcut seferin değişir. Yalnızca kendi kaydını yükle.</small>
</div>
<a v-if="!cloud.user" class="line gold login" :href="loginPath()" target="_top"><LogIn/> ChatGPT ile giriş yap</a>
<article class="keep">
<svg viewBox="0 0 340 122"><circle cx="211" cy="48" r="35" fill="#ffda92"/><path d="M0 80L64 42 134 82 228 61 298 25 340 63V125H0Z" fill="#30515f"/><path d="M0 98L98 76 204 99 340 59V125H0Z" fill="#123141"/>
<Stronghold transform="translate(170 115) scale(.33)" :level="12" :health="Math.max(.1,1-(stats?.shots||0)/12)" :left="(stats?.shots||0)<4" :right="(stats?.shots||0)<8"/></svg>
<h3>İstanbul nöbeti</h3>
<p>Arkadaşlarınla haftada 12 isabet topla. Her beş dakikalık nöbette bir atış hakkın var.</p>
<template v-if="cloud.user">
<button class="line mint" v-if="!cloud.room" @click="create"><Shield/> Birlik kur</button>
<template v-else>
<p>{{stats?.players||0}} katılımcı · {{stats?.shots||0}} / 12 isabet</p>
<progress :value="stats?.shots||0" max="12"/>
<button v-if="stats&&stats.shots>=12" class="line gold" :disabled="claimed===stats.week" @click="emit('loot',stats.week)">{{claimed===stats.week?'Haftalık ödül alındı':'3 sandığı al'}}</button>
<button v-else class="line gold" :disabled="busy||!!next" @click="refresh(true)"><Swords/>{{next?'Yeni atış · '+Math.floor(next/60)+':'+String(next%60).padStart(2,'0'):'Topu ateşle'}}</button>
<button class="line mint" @click="share(HOST+'/?oba='+cloud.room)"><Share2/> Birliğe davet et</button>
</template>
<p v-if="msg">{{msg}}</p>
</template>
</article>
<button class="line" @click="share()"><Share2/> Oyun bağlantısını paylaş</button>
<a v-if="cloud.user" href="/signout-with-chatgpt?return_to=/" target="_top">Oturumu kapat</a>
</template>
<button class="line" @click="dismiss"><Castle/> Kaleme dön</button>
</section></div>
</template>
<style scoped>
.online21{width:100%;margin:auto;max-height:95dvh;overflow-y:auto}
.online21 h2{justify-content:flex-start;gap:12px}
.online21 p,.online21 small,.online21 summary{font-size:14px}
.online21 .line{justify-content:center;gap:12px}.online21>.line:first-child{justify-content:space-between;margin-top:0}
.login{padding:12px;border-radius:12px;text-decoration:none;color:#241909}
.keep{border:1px solid #967652;border-radius:16px;overflow:hidden;background:#09232a;padding:0 10px 8px}
.keep>svg{display:block;width:calc(100% + 20px);margin:0 -10px 10px;background:linear-gradient(#3c3050,#e38b54)}
a{color:#ffdb94}
</style>