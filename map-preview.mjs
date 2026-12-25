import fs from 'node:fs'
// Natural Earth 1:10m, Admin 1. Preview only, never used for game adjacency.
const geo = JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const areas = geo.features.filter(f=>f.properties.adm0_a3==='TUR').map(f=>{
  const polygons = f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates
  const d = polygons.flat().map(ring=>'M'+ring.map(([x,y])=>
    Math.round((x-25)*50)+','+Math.round((42.5-y)*65)).join(' ')+'Z').join('')
  return {name:f.properties.name_tr,d}
})
if(new Set(areas.map(a=>a.name)).size!==81) throw Error('İl verisi eksik')
fs.writeFileSync('resources/js/map.json', JSON.stringify(areas))
