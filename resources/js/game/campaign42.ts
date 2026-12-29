import {all,groups,edges,district,provinceCenterByProvince,provinceCenterSet} from './realm20'
import {metro44} from './cities44'
export const metros=new Set(metro44)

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

export function campaign(owned:Set<number>,origin:number,crowned:number[],ready:boolean){
 const progress=groups.map(g=>({...g,have:g.ids.filter(x=>owned.has(x)).length}))
 const first=progress.find(p=>p.id===origin)!
 const closed=!crowned.includes(origin)&&first.have<first.ids.length
 const completed=progress.filter(p=>p.id!==34&&p.have===p.ids.length).length
 const neighboring=new Set<number>()
 for(const [a,b] of edges){
   if(owned.has(a)&&!owned.has(b))neighboring.add(b)
   if(owned.has(b)&&!owned.has(a))neighboring.add(a)
 }
 const allowed=new Set<number>()
 const remaining=new Map<number,number[]>()
 for(const p of progress){
  const center=provinceCenterByProvince.get(p.id)!
  const missing=p.ids.filter(id=>!owned.has(id)&&id!==center)
  remaining.set(p.id,missing)
  if(p.id===34&&completed<80)continue
  const hop=p.have>0?0:provinceHopDistance(p.id,owned)
  // Unlock own province, bordering provinces (hop 1), AND 2nd-hop provinces (deep raid -> 70% ambush!)
  if(closed&&p.id!==origin&&hop>1)continue
  if(hop>2)continue
  // Every unowned district in reachable provinces (hop <= 2) is open for envoys & attacks!
  if(missing.length){
   for(const id of missing)allowed.add(id)
   if(p.id!==34&&!owned.has(center))allowed.add(center)
  }else if(!owned.has(center)&&(p.id!==34||ready))allowed.add(center)
 }
 return {progress,completed,closed,remaining,first,front:all.filter(d=>allowed.has(d.id))}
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
