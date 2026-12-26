import {reactive} from 'vue'
import {L} from './i18n'
export const HOST='https://turkiye-fethi-cloud.turkiye-fethi-api.workers.dev'
const native=(window as any).Akin
const iosCloud=(window as any).webkit?.messageHandlers?.akinCloud
export const here=!native&&!iosCloud
const prefix='tf22-'
let token=localStorage.getItem(prefix+'key')||''
export let saveKey=here?'akin21-guest':'akin19'
export const cloud=reactive({user:'',uid:'',team:'',invite:new URLSearchParams(location.search).get('ittifak')||'',open:false,message:'',error:false,conflict:false,busy:false,version:0,notice:'',waiting:false})
let counter=0
const waiters=new Map<number,(answer:string)=>void>()
;(window as any).akinAnswer=(id:number,value:string)=>waiters.get(id)?.(value)
async function post(op:string,data:any={},key=token){
 const body=JSON.stringify({...data,op,key})
 let d:any
 if(native?.gameRequest||iosCloud){
  d=await new Promise<any>((resolve,reject)=>{
   const id=++counter
   const timeout=setTimeout(()=>{waiters.delete(id);reject(Error(L('Bağlantı gecikti.','Connection timed out.')))},21000)
   waiters.set(id,answer=>{
    clearTimeout(timeout);waiters.delete(id)
    try{resolve(JSON.parse(answer))}catch{reject(Error(L('Sunucu yanıtı okunamadı.','Could not read server response.')))}
   })
   if(native?.gameRequest)native.gameRequest(id,body)
   else iosCloud.postMessage({id,body,url:HOST+'/api/akin'})
  })
 }else{
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),11000)
  try{
   const r=await fetch(HOST+'/api/akin',{method:'POST',headers:{'Content-Type':'application/json','X-Akin':'22'},cache:'no-store',body,signal:ctrl.signal,keepalive:body.length<45000})
   d=await r.json();d._status=r.status
  }catch{throw Error(L('İnternet bağlantını kontrol et.','Check your internet connection.'))}
  finally{clearTimeout(timer)}
 }
 if(d._status===409&&key===token){cloud.conflict=true;cloud.error=true}
 if(d.error||d._status>=400)throw Error(d.error||L('İşlem gerçekleşmedi.','Action could not be completed.'))
 return d
}
export const secret=()=>token.match(/.{1,6}/g)?.join('-')||''
function deviceCopy(uid:string,version:number,raw:string){
 localStorage.setItem(prefix+uid,raw);localStorage.setItem(prefix+uid+'-version',String(version))
}
export async function enter(name:string,key:string,game:any){
 const fresh=!key
 const access=fresh?Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join(''):key.replace(/[\s-]/g,'').toLowerCase()
 if(!/^[a-f0-9]{48}$/.test(access))throw Error(L('Kurtarma anahtarı 48 karakter olmalı.','Recovery key must be 48 characters.'))
 const d=await post(fresh?'register':'load',fresh?{name,state:{...game,bell:false}}:{},access)
 if(!localStorage.getItem(prefix+d.uid+'-dirty'))deviceCopy(d.uid,d.version,JSON.stringify(d.state))
 localStorage.setItem(prefix+'me',JSON.stringify({uid:d.uid,name:d.name,team:d.team}))
 localStorage.setItem(prefix+'key',access)
 if(fresh)sessionStorage.setItem('new22','1')
 sessionStorage.setItem('hall22','1');location.reload()
}
function cleanCommanderName(raw:string):string{
 const s=(raw||'').trim().replace(/[^\p{L}0-9 _-]/gu,'').replace(/\s+/g,' ').trim()
 if(s.length>=3)return s.slice(0,24)
 return 'Hunkar-'+Math.random().toString(36).slice(2,6).toUpperCase()
}
export async function linkAppleCloudAccount(displayName:string,recoveryKey:string,game:any):Promise<{ok:boolean,created:boolean,user?:string,error?:string}>{
 const access=(recoveryKey||'').replace(/[\s-]/g,'').toLowerCase()
 if(!/^[a-f0-9]{48}$/.test(access))return {ok:false,created:false,error:L('Apple kurtarma anahtarı geçersiz.','Invalid Apple recovery key.')}
 try{
  let d:any
  let created=false
  try{
   d=await post('load',{},access)
  }catch(err:any){
   const msg=String(err?.message||'')
   // First-time Sign in with Apple user -> auto-register their cloud account!
   if(game&&Array.isArray(game.owned)&&game.owned.length>0&&/bulunamadı|401|komutan|not found/i.test(msg)){
    const safeName=cleanCommanderName(displayName||game.hanlik||'')
    d=await post('register',{name:safeName,state:{...game,bell:false}},access)
    created=true
   }else{
    throw err
   }
  }
  token=access
  localStorage.setItem(prefix+'key',access)
  localStorage.setItem(prefix+'me',JSON.stringify({uid:d.uid,name:d.name,team:d.team}))
  if(!localStorage.getItem(prefix+d.uid+'-dirty'))deviceCopy(d.uid,d.version,JSON.stringify(d.state))
  profile(d)
  cloud.error=false
  cloud.message=created?L('Apple ile hesap oluşturuldu ve eşitlendi','Account created with Apple & synced'):L('Apple hesabın eşitlendi','Apple account synced')
  return {ok:true,created,user:d.name}
 }catch(e){
  return {ok:false,created:false,error:(e as Error).message}
 }
}
export function logout(){
 if(cloud.busy||localStorage.getItem(saveKey+'-dirty'))throw Error(L('Önce son kaydı eşitle.','Sync your latest save first.'))
 localStorage.removeItem(prefix+'key');localStorage.removeItem(prefix+'me')
 location.reload()
}
export function clearLocalAccount(){
 try{
  localStorage.removeItem(prefix+'key')
  localStorage.removeItem(prefix+'me')
  localStorage.removeItem(prefix+'apple-key')
  localStorage.removeItem('tf-apple-user')
  localStorage.removeItem(saveKey+'-dirty')
 }catch{}
 cloud.user='';cloud.uid='';cloud.team='';cloud.version=0;cloud.conflict=false;cloud.error=false
 token=''
}
export async function deleteCloudAccount():Promise<{ok:boolean,deleted:boolean,error?:string}>{
 const activeKey=token||localStorage.getItem(prefix+'apple-key')||''
 let deleted=false
 let errMsg=''
 if(activeKey&&/^[a-f0-9]{48}$/i.test(activeKey)){
  try{
   const r=await post('deleteAccount',{},activeKey.toLowerCase())
   deleted=Boolean(r?.deleted||r?.ok)
  }catch(e){
   errMsg=(e as Error).message
  }
 }
 clearLocalAccount()
 return errMsg?{ok:false,deleted,error:errMsg}:{ok:true,deleted}
}
function profile(d:any){
 cloud.user=d.name;cloud.uid=d.uid;cloud.team=d.team||'';cloud.version=d.version;saveKey=prefix+d.uid
}
export async function initCloud(){
 try{
  cloud.open=!!cloud.invite||!!sessionStorage.getItem('hall22')
  sessionStorage.removeItem('hall22')
 }catch{}
 if(!token){
  // Preserve an existing authenticated 0.21 browser save without requiring sign-in.
  if(here&&!localStorage.getItem(prefix+'imported')){
   const ctrl=typeof AbortController!=='undefined'?new AbortController():null
   const t=ctrl?setTimeout(()=>ctrl.abort(),3000):0
   try{
    const r=await fetch('/api/sefer',{cache:'no-store',signal:ctrl?.signal})
    const old=await r.json()
    if(old?.player&&old.state){
     const own=localStorage.getItem('akin-'+old.player)||old.state
     localStorage.setItem(prefix+'previous',own)
     if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,own)
     localStorage.setItem(prefix+'imported','1')
    }
   }catch{}finally{if(t)clearTimeout(t)}
  }
  return
 }
 let info:any=null
 try{info=JSON.parse(localStorage.getItem(prefix+'me')||'null')}catch{}
 if(info)profile({...info,version:Number(localStorage.getItem(prefix+info.uid+'-version'))})
 if(info&&navigator.onLine===false){cloud.error=true;cloud.message=L('Çevrim dışı · Bu cihazda kayıtlı','Offline · Saved on this device');return}
 try{
  const d=await post('load')
  const previous=cloud.version
  profile(d)
  if(localStorage.getItem(saveKey+'-dirty')){
   if(previous!==d.version){cloud.conflict=true;cloud.open=true;cloud.error=true}
   else remember(localStorage.getItem(saveKey)!)
  }else deviceCopy(d.uid,d.version,JSON.stringify(d.state))
  cloud.message=L('Hesap eşitlendi','Account synced')
 }catch{cloud.error=true;cloud.message=L('Çevrim dışı · Bu cihazda kayıtlı','Offline · Saved on this device')}
}
let timer=0
let sending:Promise<void>|null=null
let locked=false
function noteError(e:unknown){cloud.message=(e as Error).message;cloud.error=true}
export function remember(raw:string){
 localStorage.setItem(saveKey,raw)
 if(!token||!cloud.user)return
 localStorage.setItem(saveKey+'-dirty','1')
 clearTimeout(timer);timer=window.setTimeout(()=>sync().catch(noteError),550)
}
function setVersion(n:number){cloud.version=n;localStorage.setItem(saveKey+'-version',String(n))}
export async function sync(){
 if(!cloud.user||locked)return
 if(sending)return sending
 if(cloud.conflict)throw Error(L('İki kayıt farklı. Kullanacağın kaydı seç.','Two saves differ. Choose which save to keep.'))
 sending=(async()=>{
  cloud.busy=true
  while(localStorage.getItem(saveKey+'-dirty')){
   const raw=localStorage.getItem(saveKey)!
   const r=await post('save',{state:JSON.parse(raw),version:cloud.version})
   setVersion(r.version)
   if(raw===localStorage.getItem(saveKey))localStorage.removeItem(saveKey+'-dirty')
  }
  cloud.message=L('Hesap eşitlendi','Account synced');cloud.error=false
 })()
 try{await sending}catch(e){noteError(e);throw e}finally{cloud.busy=false;sending=null}
}
export async function resolveSave(local:boolean){
 if(cloud.busy||locked)return
 const d=await post('load')
 if(!local){
  localStorage.setItem(saveKey+'-previous',localStorage.getItem(saveKey)||'')
  localStorage.removeItem(saveKey+'-dirty');location.reload();return
 }
 setVersion(d.version);cloud.conflict=false
 remember(localStorage.getItem(saveKey)!);await sync()
}
export interface OnlineRankingsBoard {
  rows: any[]
  me: any | null
  total: number
  limit: number
}

export async function fetchOnlineRankingsBoard(uid = cloud.uid): Promise<OnlineRankingsBoard> {
  const safeUid = typeof uid === 'string' && /^[a-f0-9]{16}$/i.test(uid.trim()) ? uid.trim() : ''
  try {
    if (native?.gameRequest || iosCloud) {
      const d = await post('rankings', safeUid ? { uid: safeUid } : {}, '')
      const rows = Array.isArray(d?.rows) ? d.rows : []
      return {
        rows,
        me: d?.me || null,
        total: Number(d?.total) || rows.length,
        limit: Number(d?.limit) || 100,
      }
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : 0
    try {
      const qs = safeUid ? `?uid=${encodeURIComponent(safeUid)}` : ''
      const r = await fetch(HOST + '/api/akin/rankings' + qs, { cache: 'no-store', signal: ctrl?.signal })
      if (!r.ok) return { rows: [], me: null, total: 0, limit: 100 }
      const d = await r.json()
      const rows = Array.isArray(d?.rows) ? d.rows : []
      return {
        rows,
        me: d?.me || null,
        total: Number(d?.total) || rows.length,
        limit: Number(d?.limit) || 100,
      }
    } finally {
      if (timer) clearTimeout(timer)
    }
  } catch {
    return { rows: [], me: null, total: 0, limit: 100 }
  }
}

export async function fetchOnlineRankings(): Promise<any[]> {
  const board = await fetchOnlineRankingsBoard()
  return board.rows
}

export async function action(op:string,data:any={},s?:any){
 if(!cloud.user)throw Error(L('Komutan profili gerekli.','Commander profile required.'))
 if(op==='friends'||op==='view'||op==='ping'||op==='hit'||op==='start'){
  const d=await post(op,data)
  if('team' in d)cloud.team=d.team||''
  if(op==='view'){cloud.notice='';cloud.waiting=false;localStorage.setItem(saveKey+'-seen',String(d.now))}
  return d
 }
 if(locked)throw Error(L('İşlem sürüyor.','Action already in progress.'))
 await sync()
 if(locked)throw Error(L('İşlem sürüyor.','Action already in progress.'))
 locked=true
 try{
  const r=await post(op,{...data,team:data.team||cloud.team,version:cloud.version})
  cloud.team=r.team||''
  if(r.delta&&s){
   setVersion(r.version)
   r.delta.bag.forEach((v:number,i:number)=>s.bag[i]+=v)
   r.delta.troops.forEach((v:number,i:number)=>s.troops[i]+=v)
   s.chests+=r.delta.chests
   if(op==='redeem')s.claimedRef=true
   if(op==='collectFriends')s.invitedCount+=r.delta.chests/2
   if(r.delta.shield)s.allyShield=r.delta.shield
   remember(JSON.stringify(s))
  }
  return r
 }finally{locked=false}
}
export async function alerts(){
 if(document.hidden||!cloud.team)return
 try{
  const r=await action('ping')
  cloud.waiting=!!r.waiting
  if(r.latest>Number(localStorage.getItem(saveKey+'-seen')))cloud.notice=r.notice
 }catch{}
}
export async function share(team=''){
 const url=HOST+(team?'/?ittifak='+encodeURIComponent(team):'/')
 if(native?.shareInvite)return native.shareInvite(team)
 if(navigator.share)return navigator.share({title:L('Türkiye Fethi','Conquest of Türkiye'),url})
 try{await navigator.clipboard.writeText(url);return L('Bağlantı kopyalandı.','Invite link copied.')}catch{prompt(L('Bağlantıyı kopyala','Copy invite link'),url)}
}
window.addEventListener('online',()=>sync().catch(noteError))
document.addEventListener('visibilitychange',()=>{if(document.hidden)sync().catch(noteError)})