import {createApp} from 'vue'
import '../resources/css/ui-scale.css'
import {initUiScale} from '../resources/js/game/uiScale'
import {installLanguageEngine} from '../resources/js/game/i18n'
import Game from '../resources/js/Offline.vue'
import {initCloud} from '../resources/js/game/cloud22'

initUiScale()

let mounted=false
function showBootError(msg:string){
 const el=document.getElementById('app')
 if(!el||mounted)return
 el.innerHTML='<div style="display:grid;place-items:center;height:100%;padding:20px;color:#ffe4a0;font-family:system-ui;text-align:center"><div><h2 style="margin:0 0 8px">Türkiye Fethi</h2><p style="color:#cde4dd;font-size:13px;max-width:360px">Oyun başlatılırken bir sorun oluştu: '+msg+'</p><button onclick="location.reload()" style="margin-top:10px;padding:10px 18px;border-radius:10px;border:1px solid #ffe4a0;background:#d8983f;color:#241406;font-weight:700">Yeniden Dene</button></div></div>'
}
window.addEventListener('error',(e)=>{if(!mounted)showBootError(e.message||'Bilinmeyen hata')})
function mount(){
 if(mounted)return
 try{
  createApp(Game).mount('#app')
  installLanguageEngine()
  mounted=true
 }catch(e){
  showBootError(e instanceof Error?e.message:String(e))
 }
}
// Never mount a stale campaign while the authenticated save is still loading.
const guard=localStorage.getItem('tf22-key') ? 0 : window.setTimeout(mount,2200)
let offlineTimer=0
const offline=new Promise<null>(resolve=>{
 try{
  const uid=JSON.parse(localStorage.getItem('tf22-me')||'null')?.uid
  if(!uid||!localStorage.getItem('tf22-key')||!localStorage.getItem('tf22-'+uid))return
  offlineTimer=window.setTimeout(()=>{
   const app=document.getElementById('app')
   if(!app||mounted)return
   const button=document.createElement('button')
   button.textContent='Bulut bekleniyor · Yerel kayıtla devam et'
   button.style.cssText='position:fixed;top:45%;left:50%;transform:translateX(-50%);background:#edca82;color:#152538;padding:16px;border-radius:12px'
   button.onclick=()=>resolve(null)
   app.appendChild(button)
  },3500)
 }catch{}
})
initCloud(offline).catch(()=>{}).finally(()=>{clearTimeout(offlineTimer);clearTimeout(guard);mount()})
