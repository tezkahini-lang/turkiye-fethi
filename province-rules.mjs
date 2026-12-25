import fs from 'node:fs'
const map=JSON.parse(fs.readFileSync('public/atlas/index.json','utf8'))
// Game objectives only. These choices do not define official administrative centres.
const seats={1:'Seyhan',6:'Çankaya',7:'Muratpaşa',9:'Efeler',10:'Altıeylül',16:'Osmangazi',20:'Merkezefendi',21:'Sur',25:'Yakutiye',26:'Odunpazarı',27:'Şahinbey',31:'Antakya',33:'Akdeniz',34:'Fatih',35:'Konak',38:'Melikgazi',41:'İzmit',42:'Karatay',44:'Battalgazi',45:'Şehzadeler',46:'Dulkadiroğlu',47:'Artuklu',48:'Menteşe',52:'Altınordu',54:'Adapazarı',55:'İlkadım',59:'Süleymanpaşa',61:'Ortahisar',63:'Haliliye',65:'İpekyolu'}
const rules={}
for(const p of map.regions){
  const group=map.districts.filter(d=>d.province_id===p.id)
  const center=group.find(d=>seats[p.id]?d.name===seats[p.id]:d.name.endsWith(' Merkez'))
  if(!center) throw Error(p.name+' '+group.map(d=>d.name))
  const degree=d=>map.edges.filter(e=>e.includes(d.id)).length
  const choices=group.filter(d=>d!==center&&degree(d)>0).sort((a,b)=>degree(b)-degree(a)||b.area-a.area)
  rules[p.id]=[center.id,...(p.id===28?[1835989,1835992]:choices.slice(0,group.length<5?1:2).map(d=>d.id))]
}
fs.writeFileSync('database/seeders/provinces.json',JSON.stringify(rules,null,2))
console.log(Object.keys(rules).length,rules[28])

