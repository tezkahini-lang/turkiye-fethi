import {all,groups,edges,district,provinceCenterByProvince,provinceCenterSet} from './realm20'
import {metro44} from './cities44'
export const metros=new Set(metro44)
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
  if(closed&&p.id!==origin||p.id===34&&completed<80)continue
  if(!p.have&&!p.ids.some(id=>neighboring.has(id)))continue
  // A provincial capital may isolate other districts. A local road still reaches them.
  if(missing.length){
   const entry=missing.filter(x=>neighboring.has(x))
   for(const id of p.have||!entry.length?missing:entry)allowed.add(id)
   // Non-Istanbul province centers can now be besieged directly (remaining sub-districts grant proportional defense bonus!)
   if(p.id!==34&&!owned.has(center)&&(p.have>0||neighboring.has(center)||entry.length>0))allowed.add(center)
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
