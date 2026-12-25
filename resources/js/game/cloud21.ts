import {reactive} from 'vue'
export const HOST='https://turkiye-fethi-akin-21.delightfulpeacock64.chatgpt.site'
export const here=location.hostname.endsWith('.chatgpt.site')||Boolean(document.querySelector('#sefer-js'))
const bridge=(window as any).Akin
export const cloud=reactive({user:'',version:0,message:'',error:false,busy:false,conflict:false,updated:0,room:'',imported:'',open:false})
export let saveKey='akin19'
const path='/api/sefer'
const authHeaders={'Content-Type':'application/json','X-Akin':'21'}
export async function server(url=path,body?:object){
 const ctrl=new AbortController()
 const alarm=setTimeout(()=>ctrl.abort(),9500)
 try{
  const r=await fetch(url,{method:body?'POST':'GET',headers:authHeaders,cache:'no-store',body:body?JSON.stringify(body):undefined,signal:ctrl.signal,keepalive:!!body&&JSON.stringify(body).length<49000})
  if(!r.ok)throw Error(String(r.status))
  return await r.json()
 }finally{clearTimeout(alarm)}
}
const note=(s:string,err=false)=>{cloud.message=s;cloud.error=err}
let pending='',delay=0
export function remember(raw:string){
 localStorage.setItem(saveKey,raw)
 if(!cloud.user||cloud.conflict)return
 pending=raw;localStorage.setItem(saveKey+'-dirty',String(cloud.version))
 clearTimeout(delay)
 if(!cloud.busy)delay=window.setTimeout(send,600)
}
export async function send(){
 if(!pending||cloud.busy||cloud.conflict||!cloud.user)return
 const copy=pending;cloud.busy=true
 try{
  const result=await server(path,{version:cloud.version,state:copy})
  cloud.version=result.version;cloud.updated=result.updated
  if(copy===pending){pending='';localStorage.removeItem(saveKey+'-dirty')}
  else localStorage.setItem(saveKey+'-dirty',String(cloud.version))
  note('Buluta kaydedildi')
 }catch(e){
  cloud.conflict=(e as Error).message==='409'
  note(cloud.conflict?'Başka cihazda daha yeni kayıt var. Hangisini kullanacağını seç.':'Kayıt bu cihazda. Yeniden eşitle.',true)
 }finally{
  cloud.busy=false
  if(pending&&!cloud.error)delay=window.setTimeout(send,700)
 }
}
export async function resolveSave(local:boolean){
 if(cloud.busy||!confirm(local?'Bulut kaydının yerine bu cihazdaki kayıt yazılsın mı?':'Buluttaki kayıt bu cihazın yerel kopyasının yerine yüklensin mi?'))return
 try{
  const d=await server()
  if(!d.player||d.player!==cloud.user)throw Error()
  if(!local){
   localStorage.setItem(saveKey+'-previous',localStorage.getItem(saveKey)||'')
   localStorage.removeItem(saveKey+'-dirty')
   location.reload();return
  }
  cloud.version=d.version;cloud.conflict=false
  remember(localStorage.getItem(saveKey)!)
  await send()
 }catch{note('Oturumunu kontrol edip yeniden dene.',true)}
}
export function loginPath(){
 return '/signin-with-chatgpt?return_to='+encodeURIComponent('/?panel=1'+(cloud.room?'&oba='+cloud.room:''))
}
export async function initCloud(){
 if(!here)return
 const q=new URLSearchParams(location.search)
 const room=q.get('oba')||''
 let received=''
 if(location.hash.startsWith('#aktar=')){
  try{
   const data=location.hash.slice(7)
   if(data.length<72000)received=new TextDecoder().decode(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
  }catch{}
  history.replaceState(null,'',location.pathname+location.search)
 }
 if(received){sessionStorage.setItem('akin-import',received)}
 cloud.imported=sessionStorage.getItem('akin-import')||''
 cloud.open=!!(room||cloud.imported||q.has('panel'))
 saveKey='akin21-guest'
 try{
  const d=await server()
  if(d.player){
   cloud.user=d.player;cloud.version=d.version;cloud.updated=d.updated||0
   saveKey='akin-'+d.player
   const dirty=localStorage.getItem(saveKey+'-dirty')
   if(dirty!==null&&localStorage.getItem(saveKey)){
    if(+dirty!==d.version){
     cloud.conflict=true;cloud.open=true;note('Cihaz ve bulut kayıtları farklı. Birini seç.',true)
    }else remember(localStorage.getItem(saveKey)!)
   }else if(d.state){
    localStorage.setItem(saveKey,d.state);localStorage.setItem('akin20-film','1')
    note('Bulut kaydı yüklendi')
   }else if(!localStorage.getItem(saveKey)&&!cloud.imported&&localStorage.getItem('akin21-guest')){
    cloud.imported=localStorage.getItem('akin21-guest')||''
    cloud.open=true
   }
  }
 }catch{note('Sunucuya ulaşılamadı. Misafir kaydın açık.',true)}
 cloud.room=/^[a-f0-9]{24}$/.test(room)?room:localStorage.getItem(saveKey+'-oba')||''
 if(cloud.room)localStorage.setItem(saveKey+'-oba',cloud.room)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)send()})
 window.addEventListener('online',send)
}
export async function share(url=HOST){
 if(bridge?.shareGame){bridge.shareGame();return}
 try{
  if(navigator.share)await navigator.share({title:'Türkiye Fethi · Akın',url})
  else {await navigator.clipboard.writeText(url);note('Bağlantı kopyalandı')}
 }catch(e){if((e as Error).name!=='AbortError')prompt('Oyun bağlantısı',url)}
}