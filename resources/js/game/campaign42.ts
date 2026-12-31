import {all,groups,edges,district,provinceCenterByProvince,provinceCenterSet} from './realm20'
import {metro44} from './cities44'
export const metros=new Set(metro44)

// Dynamic province-center cap relative to Inner Keep level:
// - Keep 0: 1 province (can conquer starting province to unlock Keep 0 -> 1)
// - Keep 1..60: up to +5 provinces ahead of Keep level
// - Keep 61..79: tapers +4 -> +3 -> +2 -> +1 so 80th/81st province (İstanbul) aligns cleanly with Keep Lv. 80!
export function maxProvinceLead(keepLv:number):number{
 const k=Math.max(0,Math.trunc(Number(keepLv)||0))
 if(k<=0)return 1
 if(k<60)return 5
 return Math.max(1,5-Math.floor((k-56)/5))
}
export function maxAllowedProvinces(keepLv:number):number{
 const k=Math.max(0,Math.trunc(Number(keepLv)||0))
 if(k<=0)return 1
 return Math.min(80,k+maxProvinceLead(k))
}
export function requiredKeepForProvince(targetProvinceNum:number):number{
 const t=Math.max(1,Math.trunc(Number(targetProvinceNum)||1))
 if(t<=1)return 0
 if(t>=81)return 80
 for(let k=1;k<=80;k++)if(maxAllowedProvinces(k)>=t)return k
 return 80
}
// Extra defensive resistance on NEW province centers when conquering provinces ahead of Keep level
export function keepGapDefensePct(conqueredNonIst:number,keepLv:number):number{
 const excess=Math.max(0,Math.trunc(conqueredNonIst)-Math.max(0,Math.trunc(keepLv)))
 if(excess<=0)return 0
 return [0,12,25,40,58,80][Math.min(5,excess)]
}

// Build province-level adjacency graph once for fast hop-distance checks (0=owned, 1=border, 2=2nd hop beyond border)
const PROV_ADJ=new Map<number,Set<number>>(groups.map(g=>[g.id,new Set<number>()]))
for(const [a,b] of edges){
 const pa=district(a)?.province_id,pb=district(b)?.province_id
 if(pa&&pb&&pa!==pb){PROV_ADJ.get(pa)?.add(pb);PROV_ADJ.get(pb)?.add(pa)}
}
export function provinceHopDistance(targetProvId:number,ownedSet:Set<number>):number{
 if(!targetProvId)return 99
 const ownedProvs=new Set<number>()
 for(const id of ownedSet){const pid=district(id)?.province_id;if(pid)ownedProvs.add(pid)}
 if(ownedProvs.has(targetProvId))return 0
 const q:[number,number][]=[...ownedProvs].map(p=>[p,0])
 const seen=new Set<number>(ownedProvs)
 while(q.length){
  const [cur,dist]=q.shift()!
  for(const nxt of PROV_ADJ.get(cur)||[]){
   if(seen.has(nxt))continue
   if(nxt===targetProvId)return dist+1
   if(dist+1<4){seen.add(nxt);q.push([nxt,dist+1])}
  }
 }
 return 99
}

export function campaign(owned:Set<number>,origin:number,crowned:number[],ready:boolean,firstCrowned=crowned){
 const progress=groups.map(g=>({...g,have:g.ids.filter(x=>owned.has(x)).length}))
 const first=progress.find(p=>p.id===origin)!
 const closed=!firstCrowned.includes(origin)&&first.have<first.ids.length
 const completed=progress.filter(p=>p.id!==34&&p.have===p.ids.length).length
 const bases=progress.filter(p=>p.have===p.ids.length).map(p=>p.id)
 // Preserve access to the home province even after losing a district.
 if(!bases.includes(origin))bases.push(origin)
 const anchors=new Set(bases.map(id=>provinceCenterByProvince.get(id)!))
 const hops=new Map<number,number>()
 const allowed=new Set<number>()
 const remaining=new Map<number,number[]>()
 for(const p of progress){
  const center=provinceCenterByProvince.get(p.id)!
  const missing=p.ids.filter(id=>!owned.has(id)&&id!==center)
  remaining.set(p.id,missing)
  if(p.id===34&&completed<80)continue
  if(closed&&p.id!==origin)continue
  const hop=provinceHopDistance(p.id,anchors)
  hops.set(p.id,hop)
  if(hop>2&&!firstCrowned.includes(p.id))continue
  if(missing.length){
   for(const id of missing)allowed.add(id)
   if(p.id!==34&&!owned.has(center))allowed.add(center)
  }else if(!owned.has(center)&&(p.id!==34||ready))allowed.add(center)
 }
 return {hops,progress,completed,closed,remaining,first,front:all.filter(d=>allowed.has(d.id))}
}
export function theater(id:number){
 const pid=district(id).province_id
 if(pid===34)return provinceCenterSet.has(id)?'fatih':'strait'
 if(!provinceCenterSet.has(id))return 'field'
 if([1,7,16,35,41,55,61].includes(pid))return 'port'
 return metros.has(pid)?'citadel':'gate'
}
export const fronts={
 field:['Sınır kalesi','Çitleri aş, kuleleri sustur.'],
 gate:['İl merkezi','İki kule düştüğünde iç kapı savunmasız kalır.'],
 port:['Liman kuşatması','İkinci emirde kuleler onarılır. Kule emri ikmali keser.'],
 citadel:['Çifte burç','İlk iki emirde kuleler zırhlı. Kule emri zırhı deler.'],
 strait:['Boğaz geçidi','Hilal baskını kıyı ateşini bir emir boyunca yarıya indirir.'],
 fatih:['Haliç ve kara surları','Topçu barajı dış hattı deler. Hilal baskını son savunmayı zayıflatır.']
}
