<script setup lang="ts">
import {onMounted,ref} from 'vue'
const props=defineProps<{request:(path:string,body?:object)=>Promise<any>}>()
const enabled=ref(false),busy=ref(true),info=ref(''),available=ref(false)
let registration:ServiceWorkerRegistration,key=''
onMounted(async()=>{
 try{
  if(!isSecureContext||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
   info.value='HTTPS ile aç. iPhone’da önce Ana Ekrana Ekle, ardından simgeden başlat.'
   return
  }
  await navigator.serviceWorker.register('/alerts-sw.js')
  registration=await navigator.serviceWorker.ready
  const endpoint=(await registration.pushManager.getSubscription())?.endpoint
  const result=await props.request('push',{action:'status',endpoint})
  key=result.key
  enabled.value=result.enabled
  available.value=!!key
  if(!key)info.value='Bildirim hizmeti henüz yapılandırılmadı.'
 }catch{info.value='Bildirim hizmetine ulaşılamadı. Sayfayı yenile.'}
 finally{busy.value=false}
})
async function change(){
 busy.value=true
 try{
  if(!enabled.value&&await Notification.requestPermission()!=='granted'){
   info.value='Telefonun site ayarlarından bildirim iznini açabilirsin.'
   return
  }
  let sub=await registration.pushManager.getSubscription()
  if(!enabled.value){
   if(!sub){
    const raw=atob(key.replace(/-/g,'+').replace(/_/g,'/'))
    sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))})
   }
   const result=await props.request('push',{action:'enable',...sub.toJSON()})
   enabled.value=result.enabled
   info.value='Kuşatma, destek ve savaş sonucu bildirimleri açık.'
  }else{
   if(sub){
    await props.request('push',{action:'disable',endpoint:sub.endpoint})
    await sub.unsubscribe()
   }
   enabled.value=false
   info.value='Bu cihaz için bildirimler kapandı.'
  }
 }catch(e){info.value='İşlem tamamlanamadı. '+(e as Error).message}
 finally{busy.value=false}
}
</script>
<template>
<div class="phone17">
 <button v-if="available" :disabled="busy" :aria-pressed="enabled" @click="change">{{enabled?'Telefon bildirimlerini kapat':'Telefon bildirimlerini aç'}}</button>
 <small v-if="info" role="status">{{info}}</small>
</div>
</template>
<style scoped>
.phone17{display:grid;gap:7px;color:#c4ded6}
.phone17 button{font:inherit;font-size:14px;color:#ffe2a2;background:#194748;border:1px solid #b28956;border-radius:10px;padding:10px;cursor:pointer}
</style>
