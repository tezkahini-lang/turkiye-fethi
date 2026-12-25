import { readFileSync, writeFileSync } from 'node:fs'
import {feature,neighbors} from 'topojson-client'
import polylabel from 'polylabel'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const dir='public/atlas/'
const hash=createHash('sha256')
function read(id){
  const bytes=readFileSync(dir+id+'.json')
  hash.update(bytes)
  return JSON.parse(bytes)
}
const meta=read('ozet')
const provinces=read('il-sade')
const country=read('ilce-sade')
const geoms=country.objects.ilce.geometries
const ids=geoms.map(g=>g.properties.osm_id)
const graph=neighbors(geoms)
const edges=[]
const centers={}
const districts=[]
const regions=[]
function center(shape){
  const parts=shape.type==='Polygon'?[shape.coordinates]:shape.coordinates
  for(const polygon of parts) for(const ring of polygon){
    assert(ring.length>=4)
    assert.deepEqual(ring[0],ring.at(-1))
    for(const [x,y] of ring) assert(x>25 && x<46 && y>35 && y<43)
  }
  const best=parts.map(p=>polylabel(p,0.001)).sort((a,b)=>b.distance-a.distance)[0]
  assert(best.distance>0)
  return best.slice(0,2).map(x=>+x.toFixed(5))
}
for(const p of feature(provinces,provinces.objects.il).features){
  const {il_kodu:code,il_adi:name,ilce_sayisi}=p.properties
  regions.push({id:+code,name})
  centers[code]=center(p.geometry)
  const detail=read(code)
  const items=detail.objects.ilce.geometries
  assert.equal(items.length,ilce_sayisi)
  const local=neighbors(items)
  for(const [index,g] of items.entries()){
    const {osm_id:id,ilce_adi:name,alan_km2:area,il_kodu}=g.properties
    const i=ids.indexOf(id)
    assert.equal(code,il_kodu)
    assert.equal(geoms[i].properties.ilce_adi,name)
    assert.equal(geoms[i].properties.il_kodu,code)
    assert.deepEqual(local[index].map(j=>items[j].properties.osm_id).sort(),
      graph[i].filter(j=>geoms[j].properties.il_kodu===code).map(j=>ids[j]).sort())
    centers[id]=center(feature(detail,g).geometry)
    districts.push({id,name,province_id:+code,area})
    for(const j of graph[i]){
      assert(graph[j].includes(i) && j!==i)
      if(id<ids[j]) edges.push([id,ids[j]])
    }
  }
}
assert.equal(new Set(regions.map(x=>x.id)).size,81)
assert.equal(new Set(districts.map(x=>x.id)).size,973)
assert.equal(ids.length,973)
assert.equal(meta.ilce_sayisi,districts.length)
const isolated=geoms.filter((g,i)=>!graph[i].length).map(g=>g.properties.ilce_adi)
const data={date:meta.veri_tarihi,version:'v2026.12.0',sha256:hash.digest('hex'),regions,districts,edges,centers}
writeFileSync(dir+'index.json',JSON.stringify(data))
console.log(data.date,regions.length,districts.length,edges.length,isolated)

