import {reactive} from 'vue'
import {L} from './i18n'
export const HOST='https://turkiye-fethi-cloud.turkiye-fethi-api.workers.dev'
const native=(window as any).Akin
const iosCloud=(window as any).webkit?.messageHandlers?.akinCloud
export const here=!native&&!iosCloud
const prefix='tf22-'
let token=localStorage.getItem(prefix+'key')||''
export let saveKey=here?'akin21-guest':'akin19'
export const cloud=reactive({storeVerification:{ios:false,android:false},remoteVersion:0,remoteSummary:'',localSummary:'',missing:false,invalid:false,pending:false,lastSync:0,user:'',uid:'',team:'',invite:new URLSearchParams(location.search).get('ittifak')||'',open:false,message:'',error:false,conflict:false,busy:false,switching:false,deleting:false,version:0,notice:'',waiting:false})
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
 if(d._status===401&&key===token&&key&&op!=='deleteAccount'){
  cloud.missing=d.code==="COMMANDER_MISSING"&&/^[a-f0-9]{48}$/.test(token);cloud.invalid=true;cloud.error=true;clearTimeout(timer);timer=0
  cloud.message=L('Komutan anahtarı doğrulanamadı. Yerel kayıt korunuyor.','Commander key not recognized. Your local save is preserved.')
  throw Error(cloud.message)
 }
 if(d._status===409&&key===token&&op!=='load'){
  cloud.conflict=true;cloud.error=true
  try{const snapshot=await post('load');if(snapshot.uid===cloud.uid)compare93(snapshot)}catch{}
 }
 if(d.error||d._status>=400)throw Error(d.error||L('İşlem gerçekleşmedi.','Action could not be completed.'))
 return d
}
export async function checkStore93(platform:string,items:any[]){
 if(!cloud.user||cloud.invalid||cloud.deleting||cloud.switching||!Array.isArray(items)||!items.length)return
 if(platform==='android'?cloud.storeVerification.android:platform==='ios'&&cloud.storeVerification.ios)
  return post('store93',{platform,items})
}
export function rewardRequest93(mode:'hold'|'finish'|'cancel',kind:string,ticket:string,day:number,used:number){
 if(!token||cloud.invalid||cloud.switching||cloud.deleting||cloud.conflict)throw Error('Bulut hesabını doğrula.')
 return post('reward93',{mode,kind,ticket,day,used})
}
export const secret=()=>token.match(/.{1,6}/g)?.join('-')||''
function deviceCopy(uid:string,version:number,raw:string){
 localStorage.setItem(prefix+uid,raw);localStorage.setItem(prefix+uid+'-version',String(version))
}
export async function enter(name:string,key:string,game:any,reconnect=false){
 if(cloud.switching||cloud.deleting||cloud.busy||locked)throw Error(L('Hesap işlemi sürüyor.','Account operation in progress.'))
 const fresh=!key
 const access=reconnect&&cloud.missing&&token?token:fresh?Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join(''):key.replace(/[\s-]/g,'').toLowerCase()
 if(!/^[a-f0-9]{48}$/.test(access))throw Error(L('Kurtarma anahtarı 48 karakter olmalı.','Recovery key must be 48 characters.'))
 const d=await post(fresh?'register':'load',fresh?{name:cleanCommanderName(name),state:{...game,bell:false}}:{},access)
 if(cloud.invalid){
  const raw=localStorage.getItem(saveKey)
  if(raw)localStorage.setItem(saveKey+'-before-recovery',raw)
 }
 if(!localStorage.getItem(prefix+d.uid+'-dirty'))deviceCopy(d.uid,d.version,JSON.stringify(d.state))
 localStorage.setItem(prefix+'me',JSON.stringify({uid:d.uid,name:d.name,team:d.team}))
 localStorage.setItem(prefix+'key',access)
 cloud.switching=true;clearTimeout(timer)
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
 if(cloud.switching||cloud.deleting||cloud.busy||locked)return {ok:false,created:false,error:L('Hesap işlemi sürüyor. Lütfen tekrar dene.','An account operation is in progress. Please retry.')}
 if(cloud.user)return {ok:token===access,created:false,user:cloud.user,error:token===access?undefined:L('Mevcut bulut hesabın korunuyor. Hesap değiştirmek için önce çıkış yap.','Your current cloud account is retained. Sign out before switching accounts.')}
 const previousKey=localStorage.getItem(prefix+'key'),previousMe=localStorage.getItem(prefix+'me')
 cloud.switching=true
 clearTimeout(timer);timer=0
 let committed=false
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
  // Keep the running game's save key unchanged until reload. Its watcher may still run.
  const localRaw=localStorage.getItem(saveKey)||JSON.stringify(game)
  if(localRaw)localStorage.setItem(saveKey+'-before-apple',localRaw)
  if(!localStorage.getItem(prefix+d.uid+'-dirty'))deviceCopy(d.uid,d.version,JSON.stringify(d.state))
  localStorage.setItem(prefix+'key',access)
  localStorage.setItem(prefix+'me',JSON.stringify({uid:d.uid,name:d.name,team:d.team}))
  sessionStorage.setItem('hall22','1')
  committed=true
  location.reload()
  return {ok:true,created,user:d.name}
 }catch(e){
  if(!committed){
   if(previousKey===null)localStorage.removeItem(prefix+'key');else localStorage.setItem(prefix+'key',previousKey)
   if(previousMe===null)localStorage.removeItem(prefix+'me');else localStorage.setItem(prefix+'me',previousMe)
  }
  return {ok:false,created:false,error:(e as Error).message}
 }finally{if(!committed)cloud.switching=false}
}
export async function logout(){
 if(locked||cloud.switching||cloud.deleting)throw Error(L('İşlem sürüyor.','Operation in progress.'))
 await sync()
 if(cloud.busy||locked||cloud.invalid||cloud.conflict||cloud.switching||cloud.deleting)throw Error(L('Önce son kaydı eşitle.','Sync your latest save first.'))
 cloud.switching=true;clearTimeout(timer);timer=0
 localStorage.removeItem(prefix+'key');localStorage.removeItem(prefix+'me')
 location.reload()
}
export function clearLocalAccount(){
 const localKey=here?'akin21-guest':'akin19'
 const raw=localStorage.getItem(saveKey)
 // Continue the same offline campaign after unlinking, without retaining an active account.
 if(raw&&saveKey!==localKey)localStorage.setItem(localKey,raw)
 try{
  localStorage.removeItem(prefix+'key')
  localStorage.removeItem(prefix+'me')
  localStorage.removeItem(prefix+'apple-key')
  localStorage.removeItem('tf-apple-user')
  localStorage.removeItem(saveKey+'-dirty')
 }catch{}
 cloud.missing=false;cloud.invalid=false;cloud.pending=false;cloud.lastSync=0;cloud.user='';cloud.uid='';cloud.team='';cloud.version=0;cloud.conflict=false;cloud.error=false
 token=''
 saveKey=localKey
}
export async function deleteCloudAccount(expectedAppleKey?:string):Promise<{ok:boolean,deleted:boolean,error?:string}>{
 if(cloud.switching||cloud.deleting||locked)return {ok:false,deleted:false,error:L('Başka bir hesap işlemi sürüyor.','Another account operation is in progress.')}
 const activeKey=token||localStorage.getItem(prefix+'apple-key')||''
 if(expectedAppleKey!==undefined&&(!expectedAppleKey||activeKey!==expectedAppleKey||cloud.invalid)){
  return {ok:false,deleted:false,error:L('Apple ile bağlı komutan doğrulanamadı. Doğru hesaba tekrar giriş yap. Hiçbir kayıt silinmedi.','Sign into the matching Apple-linked commander. No save was deleted.')}
 }
 cloud.deleting=true
 clearTimeout(timer);timer=0
 try{
  if(sending)try{await sending}catch{}
  let deleted=false
  if(activeKey){
   if(!/^[a-f0-9]{48}$/i.test(activeKey))throw Error(L('Hesap anahtarı geçersiz. Silme tamamlanmadı.','Invalid account key. Deletion was not completed.'))
   const r=await post('deleteAccount',{},activeKey.toLowerCase())
   if(r?.ok!==true)throw Error(L('Sunucu silme işlemini doğrulamadı.','The server did not confirm account deletion.'))
   deleted=r.deleted===true
  }
  clearLocalAccount()
  return {ok:true,deleted}
 }catch(e){
  return {ok:false,deleted:false,error:(e as Error).message}
 }finally{cloud.deleting=false;if(cloud.pending)scheduleSync()}
}
function profile(d:any){
 cloud.storeVerification=d.storeVerification||{ios:false,android:false}
 cloud.user=d.name;cloud.uid=d.uid;cloud.team=d.team||'';cloud.version=d.version;saveKey=prefix+d.uid
}
function summary93(v:any,at:number){
 return [new Date(at||v?.last||Date.now()).toLocaleString(),L('Kale Sv.','Keep Lv.')+(v?.levels?.keep??1),String(v?.owned?.length||0)+L(' ilçe',' districts'),String(v?.chests||0)+L(' sandık',' chests')].join(' · ')
}
function compare93(d:any){
 cloud.remoteVersion=Number(d.version)||0
 cloud.remoteSummary=summary93(d.state,d.updated)+` · v${cloud.remoteVersion}`
 try{const local=JSON.parse(localStorage.getItem(saveKey)||'{}');cloud.localSummary=summary93(local,local.last)+` · v${cloud.version}`}catch{}
}
export async function initCloud(offline?:Promise<null>){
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
 cloud.pending=!!localStorage.getItem(saveKey+'-dirty')
 if(info&&navigator.onLine===false){cloud.error=true;cloud.message=L('Çevrim dışı · Bu cihazda kayıtlı','Offline · Saved on this device');return}
 try{
  const d=await (offline&&info&&localStorage.getItem(saveKey)?Promise.race([post('load'),offline]):post('load'))
  if(!d){cloud.error=true;cloud.message=L('Çevrim dışı · Bu cihazda kayıtlı','Offline · Saved on this device');return}
  const previous=cloud.version
  if(info&&info.uid!==d.uid){cloud.invalid=true;cloud.error=true;cloud.message=L('Komutan profili eşleşmedi.','Commander mismatch.');return}
  profile(d)
  cloud.lastSync=Number(d.updated)||0
  if(localStorage.getItem(saveKey+'-dirty')){
   if(previous!==d.version){
    if(JSON.stringify(d.state)===localStorage.getItem(saveKey)){
     setVersion(d.version);localStorage.removeItem(saveKey+'-dirty');cloud.pending=false
    }else{compare93(d);cloud.conflict=true;cloud.open=true;cloud.error=true;cloud.message=L('İki kayıt farklı.','Two saves differ.');return}
   }
   else remember(localStorage.getItem(saveKey)!)
  }else deviceCopy(d.uid,d.version,JSON.stringify(d.state))
  cloud.message=cloud.pending?'':L('Hesap eşitlendi','Account synced')
 }catch{if(cloud.invalid)return;cloud.error=true;cloud.message=L('Çevrim dışı · Bu cihazda kayıtlı','Offline · Saved on this device')}
}
let timer=0
let sending:Promise<void>|null=null
let locked=false
function noteError(e:unknown){cloud.message=(e as Error).message;cloud.error=true}
export function remember(raw:string){
 localStorage.setItem(saveKey,raw)
 if(!token||!cloud.user||cloud.switching)return
 localStorage.setItem(saveKey+'-dirty','1')
 cloud.pending=true
 scheduleSync()
}
function scheduleSync(delay=30000){
 if(timer||cloud.invalid||cloud.conflict||cloud.switching||cloud.deleting)return
 timer=window.setTimeout(()=>{timer=0;sync().catch(noteError)},delay)
}
function setVersion(n:number){cloud.version=n;localStorage.setItem(saveKey+'-version',String(n))}
export async function sync(away=false){
 if(cloud.invalid)throw Error(cloud.message)
 if(!cloud.user||locked||cloud.switching||cloud.deleting)return
 if(sending)return sending
 if(cloud.conflict)throw Error(L('İki kayıt farklı. Kullanacağın kaydı seç.','Two saves differ. Choose which save to keep.'))
 clearTimeout(timer);timer=0
 if(!localStorage.getItem(saveKey+'-dirty')){cloud.pending=false;return}
 sending=(async()=>{
  cloud.busy=true
  if(localStorage.getItem(saveKey+'-dirty')&&!cloud.switching&&!cloud.deleting){
   const raw=localStorage.getItem(saveKey)!
   const r=await post('save',{state:JSON.parse(raw),version:cloud.version,away:away||document.hidden})
   setVersion(r.version);cloud.lastSync=Number(r.updated)||Date.now()
   if(raw===localStorage.getItem(saveKey))localStorage.removeItem(saveKey+'-dirty')
  }
  cloud.message=L('Hesap eşitlendi','Account synced');cloud.error=false
 })()
 try{await sending}catch(e){noteError(e);throw e}finally{
  cloud.busy=false;sending=null
  cloud.pending=!!localStorage.getItem(saveKey+'-dirty')
  if(cloud.pending)scheduleSync()
 }
}
export async function resolveSave(local:boolean){
 if(cloud.busy||locked)return
 const d=await post('load')
 if(d.uid!==cloud.uid)throw Error(L('Komutan profili eşleşmedi.','Commander mismatch.'))
 // Strictly compare the server version number so same-summary/same-second updates always force re-confirmation!
 if((cloud.remoteVersion>0&&Number(d.version)!==cloud.remoteVersion)||(cloud.remoteSummary&&summary93(d.state,d.updated)+` · v${Number(d.version)||0}`!==cloud.remoteSummary)){
  compare93(d)
  throw Error(L('Bulut kaydı değişti. Tekrar karşılaştır.','Cloud save changed. Compare again.'))
 }
 if(local)localStorage.setItem(saveKey+'-previous-cloud',JSON.stringify(d.state))
 if(!local){
  localStorage.setItem(saveKey+'-previous',localStorage.getItem(saveKey)||'')
  deviceCopy(d.uid,d.version,JSON.stringify(d.state))
  cloud.switching=true;localStorage.removeItem(saveKey+'-dirty');location.reload();return
 }
 setVersion(d.version);cloud.remoteVersion=0;cloud.conflict=false
 remember(localStorage.getItem(saveKey)!);await sync()
}
export interface OnlineRankingsBoard {
  rows: any[]
  me: any | null
  total: number
  limit: number
  now: number
}

export async function fetchOnlineRankingsBoard(uid = cloud.uid, board = 'points'): Promise<OnlineRankingsBoard> {
  const safeUid = typeof uid === 'string' && /^[a-f0-9]{16}$/i.test(uid.trim()) ? uid.trim() : ''
  const safeBoard = typeof board === 'string' && board.trim() ? board.trim() : 'points'
  try {
    if (native?.gameRequest || iosCloud) {
      const body: Record<string, any> = { board: safeBoard }
      if (safeUid) body.uid = safeUid
      const d = await post('rankings', body, '')
      const rows = Array.isArray(d?.rows) ? d.rows : []
      return {
        rows,
        me: d?.me || null,
        total: Number(d?.total) || rows.length,
        limit: Number(d?.limit) || 100,
        now: Number(d?.now) || Date.now(),
      }
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : 0
    try {
      const params = new URLSearchParams()
      if (safeUid) params.set('uid', safeUid)
      if (safeBoard && safeBoard !== 'points') params.set('board', safeBoard)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const r = await fetch(HOST + '/api/akin/rankings' + qs, { cache: 'no-store', signal: ctrl?.signal })
      if (!r.ok) return { rows: [], me: null, total: 0, limit: 100, now: Date.now() }
      const d = await r.json()
      const rows = Array.isArray(d?.rows) ? d.rows : []
      return {
        rows,
        me: d?.me || null,
        total: Number(d?.total) || rows.length,
        limit: Number(d?.limit) || 100,
        now: Number(d?.now) || Date.now(),
      }
    } finally {
      if (timer) clearTimeout(timer)
    }
  } catch {
    return { rows: [], me: null, total: 0, limit: 100, now: Date.now() }
  }
}

export async function fetchOnlineRankings(): Promise<any[]> {
  const board = await fetchOnlineRankingsBoard()
  return board.rows
}

export interface AllianceRankingRow {
  rank: number
  id: string
  name: string
  hall: number
  fund: number
  memberCount: number
  totalPoints: number
  totalCastles: number
  totalProvinces: number
  totalWins: number
  maxKeep: number
}

export async function fetchAllianceRankings(): Promise<{ rows: AllianceRankingRow[]; total: number }> {
  try {
    if (native?.gameRequest || iosCloud) {
      const d = await post('allianceRankings', {}, '')
      const rows = Array.isArray(d?.rows) ? d.rows : []
      return { rows, total: Number(d?.total) || rows.length }
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : 0
    try {
      const r = await fetch(HOST + '/api/akin/alliance-rankings', { cache: 'no-store', signal: ctrl?.signal })
      if (!r.ok) return { rows: [], total: 0 }
      const d = await r.json()
      const rows = Array.isArray(d?.rows) ? d.rows : []
      return { rows, total: Number(d?.total) || rows.length }
    } finally {
      if (timer) clearTimeout(timer)
    }
  } catch {
    return { rows: [], total: 0 }
  }
}

export interface MemberSummary {
  uid: string
  name: string
  hanlik: string
  isLeader: boolean
  given: number
  online: boolean
  lastSeen: number
  keepLevel: number
  ownedCount: number
  ownedIds: number[]
  capital: number
  provinceCount: number
  wins: number
  istanbul: boolean
  points: number
  armyCount: number
  troops: number[]
}

export async function fetchMemberInfo(targetUid: string): Promise<MemberSummary> {
  const d = await post('memberInfo', { to: targetUid })
  return d.member as MemberSummary
}

export async function action(op:string,data:any={},s?:any){
 if(cloud.switching||cloud.deleting)throw Error(L('Hesap işlemi sürüyor.','An account operation is in progress.'))
 if(cloud.invalid)throw Error(cloud.message)
 if(!cloud.user)throw Error(L('Komutan profili gerekli.','Commander profile required.'))
 if(op==='friends'||op==='view'||op==='ping'||op==='hit'||op==='start'||op==='memberInfo'){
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
 }finally{locked=false;if(cloud.pending)scheduleSync()}
}
let lastUserActivityAt = Date.now()
if (typeof document !== 'undefined') {
  const markAct = () => { if (!document.hidden) lastUserActivityAt = Date.now() }
  document.addEventListener('pointerdown', markAct, { passive: true })
  document.addEventListener('keydown', markAct, { passive: true })
}
export async function alerts(){
 if(document.hidden||cloud.invalid||!cloud.uid)return
 // Only report active presence if the player interacted within the last 2 minutes!
 const active = Date.now() - lastUserActivityAt < 120000
 if (!active && !cloud.team) return
 try{
  const r=await action('ping',{active})
  if(cloud.team){
   cloud.waiting=!!r.waiting
   if(r.latest>Number(localStorage.getItem(saveKey+'-seen')))cloud.notice=r.notice
  }
 }catch{}
}
export async function share(team=''){
 const url=HOST+(team?'/?ittifak='+encodeURIComponent(team):'/')
 if(native?.shareInvite)return native.shareInvite(team)
 if(navigator.share)return navigator.share({title:L('Türkiye Fethi','Conquest of Türkiye'),url})
 try{await navigator.clipboard.writeText(url);return L('Bağlantı kopyalandı.','Invite link copied.')}catch{prompt(L('Bağlantıyı kopyala','Copy invite link'),url)}
}
window.addEventListener('online',()=>sync().catch(noteError))
document.addEventListener('visibilitychange',()=>{if(document.hidden)sync(true).catch(noteError)})
