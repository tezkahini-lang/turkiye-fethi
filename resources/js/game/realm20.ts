import data from '../../../public/atlas/index.json'
export const all=data.districts
const byID=new Map(all.map(d=>[d.id,d]))
export const district=(id:number)=>byID.get(id)!
export const province=(id:number)=>data.regions.find(p=>p.id===id)?.name
export const groups=data.regions.map(p=>({...p,ids:all.filter(d=>d.province_id===p.id).map(d=>d.id)}))
const METRO_CENTER:Record<number,string>={
 1:'Seyhan',6:'Çankaya',7:'Muratpaşa',9:'Efeler',10:'Karesi',16:'Osmangazi',20:'Merkezefendi',
 21:'Sur',25:'Yakutiye',26:'Odunpazarı',27:'Şahinbey',31:'Antakya',33:'Akdeniz',34:'Fatih',
 35:'Konak',38:'Melikgazi',41:'İzmit',42:'Selçuklu',44:'Battalgazi',45:'Şehzadeler',46:'Dulkadiroğlu',
 47:'Artuklu',48:'Menteşe',52:'Altınordu',54:'Adapazarı',55:'İlkadım',59:'Süleymanpaşa',61:'Ortahisar',
 63:'Haliliye',65:'İpekyolu'
}
export const provinceCenterByProvince=new Map<number,number>(
 groups.map(g=>{
  const ds=all.filter(d=>d.province_id===g.id)
  const wanted=METRO_CENTER[g.id]
  const found=
   (wanted?ds.find(d=>d.name===wanted):undefined)||
   ds.find(d=>/merkez/i.test(d.name)||d.name===g.name)||
   ds[0]
  return [g.id,found?.id||g.ids[0]] as const
 })
)
export const provinceCenterSet=new Set<number>(provinceCenterByProvince.values())
export const home=1249249

// Sea-only islands (NO land passage — strictly require intact warships!)
const SEA_ONLY_NAMES=['Adalar','Marmara','Bozcaada','Gökçeada']
export const seaOnlyIds=new Set<number>(all.filter(d=>SEA_ONLY_NAMES.includes(d.name)).map(d=>d.id))
export const isSeaOnly=(id:number)=>seaOnlyIds.has(id)

export const edges=data.edges.slice()
for(const pair of [['Adalar','Kadıköy'],['Üsküdar','Beşiktaş'],['Marmara','Erdek'],['Bozcaada','Ezine'],['Gökçeada','Eceabat']])edges.push(pair.map(n=>all.find(d=>d.name===n)!.id))
export const around=new Map<number,number[]>(all.map(d=>[d.id,[]]))
for(const [a,b] of edges){around.get(a)!.push(b);around.get(b)!.push(a)}
export const center=(id:number)=>(data.centers as Record<string,number[]>)[String(id)]
export function distance(a:number,b:number){
 const [x,y]=center(a),[u,v]=center(b)
 return Math.round(Math.hypot((x-u)*111.2*Math.cos((y+v)*Math.PI/360),(y-v)*111.2))
}
export function position(id:number){
 const [x,y]=center(id)
 return {x:34*(x-25.1),y:44*(42.6-y)}
}
export const factions=[
 {name:'Kızıl Börü',color:'#ff735a',base:22},
 {name:'Gökdoğan',color:'#65c1ff',base:16},
 {name:'Mor Hilal',color:'#d29aff',base:41},
 {name:'Kehribar',color:'#ffb934',base:6},
]
export const RAID_INTERVAL_MS=3600000
export const RAID_JOIN_WINDOW_MS=5*60*1000
export type Raid={bot:number,id:number,end:number,strength:number,sourceName?:string,startedAt?:number}
export type Realm={lands:number[][],next:number,turn:number,attackAt:number,raid:Raid|null,log:string[],botIdleCapScore?:number,lastActiveAt?:number,eliminated?:number[]}
export type PlayerActivity={active:boolean,playerScore:number,lastActiveAt:number,firstProvinceConquered?:boolean}
export function nextHourMark(ms:number){
 // Align attacks to the hour.
 return (Math.floor(ms/RAID_INTERVAL_MS)+1)*RAID_INTERVAL_MS
}
export const nextRaidMark=nextHourMark
export function nextTwoHourMark(ms:number){
 return nextHourMark(ms)
}
export function newRealm(owned:number[],time:number):Realm{
 const taken=new Set(owned)
 const lands=factions.map(f=>{
  const seed=all.find(d=>!taken.has(d.id)&&d.province_id===f.base)??all.find(d=>!taken.has(d.id))
  if(!seed)return []
  taken.add(seed.id);return [seed.id]
 })
 return {lands,next:time+120000,turn:0,attackAt:nextHourMark(time),raid:null,log:[],botIdleCapScore:-1,lastActiveAt:time}
}
export const istanbulId=all.find(d=>d.name==='Fatih'&&d.province_id===34)!.id
export const rumeliDistrictId=all.find(d=>d.name==='Sarıyer'&&d.province_id===34)?.id||istanbulId
const istanbul=istanbulId
export function eventLog(r:Realm,message:string){
 r.log.unshift(message)
 if(r.log.length>12)r.log.pop()
}

// Check if marching corridor from `fromId` to `targetId` passes through or strikes rival-held territory
export function routeCrossesEnemy(fromId:number,targetId:number,lands:number[][]):{crosses:boolean,bot:number,entry:number}{
 const enemySet=new Map<number,number>()
 lands.forEach((ids,bot)=>ids.forEach(id=>enemySet.set(id,bot)))
 let entry=Infinity,first=-1
 // Check if any neighbor of target or midpoint corridor is held by a rival
 const a=position(fromId),b=position(targetId)
 const len=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
 for(const [eid,bot] of enemySet.entries()){
  const p=position(eid)
  // Project onto segment AB
  const t=((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(len*len)
  if(t>=0.08&&t<=1.02){
   const px=a.x+(b.x-a.x)*t,py=a.y+(b.y-a.y)*t
   const d=Math.hypot(p.x-px,p.y-py)
   if(d<=16){
    const at=Math.max(t/2,t-Math.sqrt(256-d*d)/len)
    if(at<=1&&at<entry){first=bot;entry=at}
   }
  }
 }
 return {crosses:first>=0,bot:first,entry}
}

function botConquestScore(ids:number[]){
 if(!ids.length)return 0
 const set=new Set(ids)
 let provs=0
 for(const g of groups){
  if(g.ids.length>0&&g.ids.every(id=>set.has(id)))provs++
 }
 return ids.length*30+provs*250+(set.has(istanbul)?1200:0)
}

export function advance(r:Realm,owned:number[],now:number,reserved:number,level:number,capital=owned[0]||home,activity?:PlayerActivity){
 // Bounded catch-up. No repeated player losses while the phone is asleep.
 if(now<r.next&&(now<r.attackAt||r.raid))return
 const turns=now<r.next?0:Math.min(8,1+Math.floor((now-r.next)/180000))
 const player=new Set(owned)
 const avoid=new Set([...owned,reserved])
 const holders=new Map<number,number>()
 r.lands.forEach((ids,i)=>ids.forEach(id=>holders.set(id,i)))

 // Silent offline/idle pacing for bots: while the player is inactive, bots may expand
 // only up to +10% ahead of the player and then hold until the player is active and
 // advances their conquest score. Hourly raids below always continue normally.
 const playerScore=Math.max(0,Number(activity?.playerScore)||0)
 const lastActive=Number(activity?.lastActiveAt||r.lastActiveAt||0)
 const playerActiveNow=activity?activity.active:true
 const idleOffline=lastActive>0&&(now-lastActive)>180000
 const capLock=typeof r.botIdleCapScore==='number'&&r.botIdleCapScore>=0?r.botIdleCapScore:-1

 // Unlock all bots as soon as the player is active again and has raised their conquest score
 if(capLock>=0&&playerActiveNow&&playerScore>capLock){
  r.botIdleCapScore=-1
 }
 const isLocked=typeof r.botIdleCapScore==='number'&&r.botIdleCapScore>=0
 const isIdleCapped=!playerActiveNow||idleOffline||isLocked
 const maxBotCastles=Math.max(1,Math.ceil(Math.max(1,owned.length)*1.10))
 const maxBotScore=Math.max(60,Math.ceil(Math.max(playerScore,Math.max(1,owned.length)*30)*1.10))

 let anyBotCapped=false
 for(let n=0;n<turns;n++){
  r.turn++
  r.lands.forEach((ids,i)=>{
   if(!ids.length)return
   if(isIdleCapped&&(ids.length>=maxBotCastles||botConquestScore(ids)>=maxBotScore)){
    anyBotCapped=true
    return
   }
   const unclaimed:number[]=[]
   const rivalBorder:number[]=[]
   for(const id of ids){
    for(const t of around.get(id)!){
     if(avoid.has(t))continue
     const holder=holders.get(t)
     if(holder===undefined)unclaimed.push(t)
     else if(holder!==i)rivalBorder.push(t)
    }
   }
   // Dynamic bot-vs-bot warfare: claim unclaimed castles first; once none border (or on strategic war turns), contest rival castles!
   const strategicWarTurn=unclaimed.length===0||(r.turn%2===i%2&&rivalBorder.length>0)
   const seekTarget=(i===3&&r.turn%2===1&&capital)?capital:istanbul
   const scoreUnclaimed=(id:number)=>distance(id,seekTarget)+(seekTarget===istanbul&&district(id).province_id===34?-150:0)
   const scoreRival=(id:number)=>{
    const owner=holders.get(id)!
    const ownerSize=r.lands[owner]?.length||1
    // Prefer weaker rival beyliks, smaller border districts, and castles closer to strategic target
    return distance(id,seekTarget)*0.6+Math.min(180,ownerSize*1.2)+(district(id).area*0.02)+(seekTarget===istanbul&&district(id).province_id===34?-140:0)
   }
   const pool=strategicWarTurn&&rivalBorder.length?(unclaimed.length&&r.turn%3!==i%3?unclaimed:rivalBorder):unclaimed
   if(!pool.length)return
   let best=Infinity,target=0
   for(const t of pool){
    const v=holders.has(t)?scoreRival(t):scoreUnclaimed(t)
    if(v<best){best=v;target=t}
   }
   if(!target)return
   const owner=holders.get(target)
   if(owner!==undefined){
    const owArr=r.lands[owner]
    const rmIdx=owArr.indexOf(target)
    if(rmIdx>=0)owArr.splice(rmIdx,1)
    if(owArr.length===0){
     if(!Array.isArray(r.eliminated))r.eliminated=[]
     if(!r.eliminated.includes(owner)){
      r.eliminated.push(owner)
      eventLog(r,'⚔️ '+factions[owner].name+' Beyliği tarihten silindi! ('+factions[i].name+' son kalesi '+district(target).name+'’i ele geçirdi)')
     }
    }else if(n===turns-1){
     eventLog(r,factions[i].name+' • '+factions[owner].name+' elinden '+district(target).name+' aldı')
    }
   }else if(n===turns-1&&i===r.turn%4){
    eventLog(r,factions[i].name+' • '+district(target).name+' alındı')
   }
   ids.push(target);holders.set(target,i)
   if(isIdleCapped&&(ids.length>=maxBotCastles||botConquestScore(ids)>=maxBotScore)){
    anyBotCapped=true
   }
  })
 }
 if(isIdleCapped&&anyBotCapped){
  r.botIdleCapScore=Math.max(capLock,playerScore)
 }
 if(turns)r.next=now+180000

 // Hourly raid window.
 // Player has exactly 5 minutes from the scheduled attack time to join manually.
 // If the player opens the game after those 5 minutes have elapsed, Offline.vue auto-resolves
 // the raid immediately according to actual castle defenses and stationed garrison strength.
 // Priority 1: Bot Beylik bordering or within 220 km of any player castle (if breached, castle transfers to that bot!).
 // Priority 2: Game-driven local frontier raiders ("Sınır Akıncıları") from an adjacent unconquered district when no bot is nearby yet!
 if(!r.raid&&now>=r.attackAt){
  const scheduledAt=r.attackAt
  // Always align next raid check strictly to the next hour
  r.attackAt=nextHourMark(now)
  if(!owned.length||owned.length>=all.length)return
  // Non-aggression pact: rival bot states & frontier raiders do NOT attack until the player conquers their 1st province!
  if(activity?.firstProvinceConquered===false)return
  const slot=Math.floor(scheduledAt/RAID_INTERVAL_MS)

  const closeTargets:{bot:number,targetId:number,landCount:number,hasIst:boolean}[]=[]
  for(let bot=0;bot<r.lands.length;bot++){
   const land=r.lands[bot]
   if(!land.length)continue
   let hitId=0
   // 1. Direct shared border with any player castle
   for(const tid of land){
    const adjPlayer=(around.get(tid)||[]).find(n=>player.has(n)&&!isSeaOnly(n))
    if(adjPlayer){hitId=adjPlayer;break}
   }
   // 2. Close proximity (<= 220 km)
   if(!hitId){
    let bestKm=221
    for(const pid of owned){
     if(isSeaOnly(pid))continue
     for(const tid of land){
      const km=distance(pid,tid)
      if(km<bestKm){bestKm=km;hitId=pid}
     }
    }
   }
   if(hitId){
    closeTargets.push({bot,targetId:hitId,landCount:land.length,hasIst:land.includes(istanbul)})
   }
  }

  if(closeTargets.length){
   const chosen=closeTargets[slot%closeTargets.length]
   r.raid={
    bot:chosen.bot,
    id:chosen.targetId,
    startedAt:scheduledAt,
    end:scheduledAt+RAID_JOIN_WINDOW_MS,
    strength:Math.max(5,Math.min(145,6+Math.floor(level*1.45)+Math.min(level,Math.floor(chosen.landCount/18))+Number(chosen.hasIst)*3))
   }
   eventLog(r,factions[chosen.bot].name+' → '+district(chosen.targetId).name+' sınır kuşatması!')
   return
  }

  // Fallback: Game-driven hourly Frontier Raiders attacking a bordering player castle (prefer non-capital border castle if player owns >1)
  const landOwned=owned.filter(id=>!isSeaOnly(id))
  if(!landOwned.length)return
  const borderOwned=landOwned.filter(id=>(around.get(id)||[]).some(n=>!player.has(n)))
  const pool=borderOwned.length?borderOwned:landOwned
  const nonCapPool=pool.filter(id=>id!==capital)
  const targetPool=nonCapPool.length?nonCapPool:pool
  const targetId=targetPool[slot%targetPool.length]
  const hostileNbr=(around.get(targetId)||[]).find(n=>!player.has(n))
  const sourceName=hostileNbr?district(hostileNbr)?.name:undefined
  r.raid={
   bot:-1,
   id:targetId,
   startedAt:scheduledAt,
   end:scheduledAt+RAID_JOIN_WINDOW_MS,
   strength:Math.max(4,Math.min(145,5+Math.floor(level*1.35)+Math.min(level,Math.floor(owned.length/22)))),
   sourceName,
  }
  eventLog(r,(sourceName?sourceName+' ':'')+'Sınır Akıncıları → '+district(targetId).name+' saat başı kuşatması!')
 }
}

export function fort(id:number,level:number,territory:number){
 const area=district(id).area
 // Smooth early-game ramp + sturdier outer fences (~2.2x) so fences meaningfully hold before falling!
 const early=territory<=10?0.44+(territory-1)*0.055:1
 const land=Math.round((4*Math.sqrt(area)+Math.sqrt(territory)*27)*early)
 const tower=Math.round((105+Math.min(level,15)*19+Math.max(level-15,0)*9+Math.floor(land*.12))*early)
 const keep=Math.round((850+Math.min(15,level)*135+Math.max(0,level-15)*65)*early)+land
 const fence=territory<=1?Math.round(130*early):Math.round((310+46*Math.min(15,level)+Math.max(0,level-15)*22+Math.floor(land*.28))*early)
 return {level,keep,fence,tower,sortie:level>=5&&territory>10}
}
