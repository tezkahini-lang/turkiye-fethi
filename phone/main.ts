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
const guard=window.setTimeout(mount,2200)
initCloud().catch(()=>{}).finally(()=>{clearTimeout(guard);mount()})
